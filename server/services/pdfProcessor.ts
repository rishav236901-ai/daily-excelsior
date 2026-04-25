import pdfParse from 'pdf-parse';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs-extra';
import path from 'path';
import { fromPath } from 'pdf2pic';
import { geminiService } from './geminiService';
import { PDFData, PageData, NewsArticle, Advertisement } from '../types/index';

interface ProcessingOptions {
  issueDate: Date;
  expectedPages?: number;
}

export async function processPDF(
  pdfPath: string,
  options: ProcessingOptions
): Promise<PDFData> {
  const startTime = Date.now();
  const fileId = uuidv4();

  try {
    // Read PDF file
    const dataBuffer = await fs.readFile(pdfPath);
    
    // Parse PDF to extract text
    const pdfData = await pdfParse(dataBuffer);
    
    // Get total pages
    const totalPages = pdfData.numpages || options.expectedPages || 12;
    
    console.log(`📄 PDF has ${totalPages} pages`);
    console.log(`📝 Extracted ${pdfData.text.length} characters of text`);

    // Convert PDF pages to images for visual analysis
    const pageImages = await convertPDFToImages(pdfPath, fileId, totalPages);

    // Process each page
    const pages: PageData[] = [];
    
    for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
      const pageText = extractPageText(pdfData.text, pageNum, totalPages);
      const pageImage = pageImages.find(p => p.pageNumber === pageNum);
      
      // Perform OCR for better text extraction
      const ocrText = pageImage ? await performOCR(pageImage.path) : '';
      
      // Extract news articles and advertisements
      const newsArticles = extractNewsArticles(pageText, ocrText, pageNum, options.issueDate);
      const advertisements = extractAdvertisements(pageText, ocrText, pageNum);
      
      // Extract dateline information
      const dateline = extractDateline(pageText, ocrText, pageNum);

      pages.push({
        pageNumber: pageNum,
        text: pageText,
        ocrText,
        imagePath: pageImage?.path,
        newsArticles,
        advertisements,
        dateline,
        hasDateMention: checkDateMention(pageText + ' ' + ocrText, options.issueDate),
        hasNextDayDate: checkNextDayDate(pageText + ' ' + ocrText, options.issueDate)
      });
    }

    const processingTime = Date.now() - startTime;

    return {
      fileId,
      filename: path.basename(pdfPath),
      totalPages,
      issueDate: options.issueDate,
      pages,
      processingTime,
      rawText: pdfData.text,
      metadata: {
        author: pdfData.info?.Author || 'Unknown',
        title: pdfData.info?.Title || 'Daily Excelsior',
        creationDate: pdfData.info?.CreationDate,
        producer: pdfData.info?.Producer
      }
    };

  } catch (error) {
    console.error('Error processing PDF:', error);
    throw error;
  }
}

async function convertPDFToImages(
  pdfPath: string,
  fileId: string,
  totalPages: number
): Promise<Array<{ pageNumber: number; path: string }>> {
  const imagesDir = path.join(process.cwd(), 'temp', 'images', fileId);
  await fs.ensureDir(imagesDir);

  const images: Array<{ pageNumber: number; path: string }> = [];

  try {
    const convert = fromPath(pdfPath, {
      density: 150,
      saveFilename: 'page',
      savePath: imagesDir,
      format: 'png',
      width: 1200,
      height: 1600
    });

    for (let page = 1; page <= Math.min(totalPages, 20); page++) {
      try {
        const result = await convert(page);
        if (result.path) {
          images.push({
            pageNumber: page,
            path: result.path
          });
        }
      } catch (err) {
        console.warn(`Failed to convert page ${page}:`, err);
      }
    }
  } catch (error) {
    console.error('PDF to image conversion error:', error);
  }

  return images;
}

async function performOCR(imagePath: string): Promise<string> {
  try {
    const result = await Tesseract.recognize(imagePath, 'eng', {
      logger: m => {
        if (m.status === 'recognizing text') {
          process.stdout.write(`\r📝 OCR Progress: ${Math.round(m.progress * 100)}%`);
        }
      }
    });
    process.stdout.write('\n');
    return result.data.text;
  } catch (error) {
    console.error('OCR error:', error);
    return '';
  }
}

function extractPageText(fullText: string, pageNum: number, totalPages: number): string {
  // Simple heuristic: divide text roughly by pages
  const avgCharsPerPage = Math.ceil(fullText.length / totalPages);
  const start = (pageNum - 1) * avgCharsPerPage;
  const end = pageNum * avgCharsPerPage;
  return fullText.substring(start, end);
}

function extractNewsArticles(
  text: string,
  ocrText: string,
  pageNumber: number,
  issueDate: Date
): NewsArticle[] {
  const combinedText = text + ' ' + ocrText;
  const articles: NewsArticle[] = [];

  // Pattern to identify news article headers (typically uppercase, followed by dateline)
  const articlePatterns = [
    /([A-Z][A-Z\s,]{10,100})\s+(?:By\s+)?([A-Z][a-z]+\s+[A-Z][a-z]+)?\s*[-—]?\s*([^]{100,2000})/g,
    /([A-Z][^a-z]{10,80}?)\n\s*(?:Staff\s+Correspondent|Excelsior\s+Correspondent|PTI|ANI)?\s*\n([^]{100,3000})/g
  ];

  let match;
  let articleId = 0;

  for (const pattern of articlePatterns) {
    while ((match = pattern.exec(combinedText)) !== null) {
      articleId++;
      const headline = match[1].trim();
      const byline = match[2] || '';
      const content = match[3] ? match[3].trim() : '';
      
      // Extract dateline from article
      const datelineMatch = content.match(/^([A-Z][a-z]+(?:,\s*[A-Z]{2})?)\s*,?\s*(?:[A-Za-z]+)?\s*\d{1,2}/);
      const dateline = datelineMatch ? datelineMatch[0] : '';

      articles.push({
        id: `article_${pageNumber}_${articleId}`,
        pageNumber,
        headline,
        byline,
        content: content.substring(0, 500), // First 500 chars
        fullContent: content,
        dateline,
        wordCount: content.split(/\s+/).length,
        category: detectCategory(headline + ' ' + content),
        hasDateReference: checkDateMention(content, issueDate)
      });
    }
  }

  return articles.slice(0, 15); // Limit to prevent overload
}

function extractAdvertisements(
  text: string,
  ocrText: string,
  pageNumber: number
): Advertisement[] {
  const combinedText = text + ' ' + ocrText;
  const ads: Advertisement[] = [];

  // Patterns for different ad types
  const adPatterns = [
    // Display ads (typically ALL CAPS with contact info)
    {
      pattern: /([A-Z][A-Z\s&.,'\d-]{20,200})\n\s*(?:Phone|Tel|Contact|Call)?[:\s]*([\d\s-]+)/g,
      type: 'display'
    },
    // Classified ads (FOR SALE, WANTED, etc.)
    {
      pattern: /(?:FOR\s+SALE|WANTED|REQUIRED|AVAILABLE|TO\s+LET|RENT)[\s:]*([^]{50,500})/gi,
      type: 'classified'
    },
    // Notice/Tender ads
    {
      pattern: /(?:NOTICE|TENDER|INVITING\s+TENDERS|APPLICATIONS?\s+INVITED)[\s:]*([^]{100,800})/gi,
      type: 'notice'
    },
    // Obituary/Remembrance
    {
      pattern: /(?:IN\s+LOVING\s+MEMORY|OBITUARY|REMEMBRANCE|CONDOLENCE|CREMATION)[\s:]*([^]{50,400})/gi,
      type: 'obituary'
    }
  ];

  let adId = 0;

  for (const { pattern, type } of adPatterns) {
    let match;
    while ((match = pattern.exec(combinedText)) !== null) {
      adId++;
      const content = match[0].trim();
      
      ads.push({
        id: `ad_${pageNumber}_${adId}`,
        pageNumber,
        content,
        type: type as any,
        rawText: content,
        detectedSize: estimateAdSize(content),
        position: 'unknown'
      });
    }
  }

  return ads;
}

function extractDateline(text: string, ocrText: string, pageNum: number) {
  const combined = text + ' ' + ocrText;
  
  // Look for date patterns
  const datePatterns = [
    /(TUESDAY|WEDNESDAY|THURSDAY|FRIDAY|SATURDAY|SUNDAY|MONDAY),?\s*(APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER|JANUARY|FEBRUARY|MARCH)\s+\d{1,2},?\s*202[4-9]/i,
    /(APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER|JANUARY|FEBRUARY|MARCH)\s+\d{1,2},?\s*202[4-9]/i,
    /PAGE\s*\d+.*(?:APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER|JANUARY|FEBRUARY|MARCH)\s+\d{1,2}/i
  ];

  for (const pattern of datePatterns) {
    const match = combined.match(pattern);
    if (match) {
      return {
        text: match[0],
        isValid: true,
        pageNumber: pageNum
      };
    }
  }

  return null;
}

function checkDateMention(text: string, issueDate: Date): boolean {
  const dateStr = issueDate.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });
  const shortDate = issueDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  });
  
  return text.includes(dateStr) || text.includes(shortDate) || 
         text.includes(issueDate.getDate().toString());
}

function checkNextDayDate(text: string, issueDate: Date): boolean {
  const nextDay = new Date(issueDate);
  nextDay.setDate(nextDay.getDate() + 1);
  
  const nextDayStr = nextDay.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  });
  
  return text.includes(nextDayStr) || text.includes(nextDay.toLocaleDateString());
}

function detectCategory(text: string): string {
  const categories = {
    politics: /(?:politic|government|minister|election|party|MLA|MP|CM|PM|modi|bjp|congress)/i,
    sports: /(?:sport|cricket|football|hockey|match|tournament|player|team|game)/i,
    crime: /(?:police|arrest|crime|criminal|theft|robbery|murder|court|judge| FIR)/i,
    health: /(?:health|hospital|medical|doctor|patient|disease|covid|medicine)/i,
    education: /(?:school|college|university|student|exam|education|board|result)/i,
    business: /(?:business|market|stock|economy|trade|price|rupee|crore|lakh)/i,
    local: /(?:jammu|kashmir|srinagar|udhampur|kathua|rajouri)/i
  };

  for (const [category, pattern] of Object.entries(categories)) {
    if (pattern.test(text)) return category;
  }

  return 'general';
}

function estimateAdSize(content: string): string {
  const length = content.length;
  if (length < 100) return 'small';
  if (length < 300) return 'medium';
  if (length < 600) return 'large';
  return 'full-page';
}
