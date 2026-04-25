import { GoogleGenerativeAI } from '@google/generative-ai';
import { NewsArticle, PageData } from '../types/index.js';

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');

interface SemanticAnalysis {
  embeddings?: number[][];
  similarities?: number[][];
  duplicatePairs?: Array<{ article1: number; article2: number; similarity: number }>;
}

export async function analyzeNewsContent(
  articles: NewsArticle[],
  detailed: boolean = false
): Promise<SemanticAnalysis> {
  if (!process.env.GEMINI_API_KEY) {
    console.warn('⚠️ GEMINI_API_KEY not set - using fallback analysis');
    return fallbackAnalysis(articles);
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    // Prepare article summaries for analysis
    const articleSummaries = articles.map((article, index) => ({
      index,
      headline: article.headline,
      content: article.content.substring(0, 300),
      byline: article.byline,
      category: article.category
    }));

    const prompt = `
Analyze these ${articles.length} news articles for semantic similarity and potential duplication.
For each article pair, determine if they are:
1. Exact duplicates (same story, same details)
2. Near duplicates (same story, different presentation)
3. Related stories (same topic, different aspects)
4. Different stories

Articles to analyze:
${JSON.stringify(articleSummaries, null, 2)}

Provide a JSON response with:
{
  "duplicatePairs": [
    {"article1": 0, "article2": 1, "similarity": 0.95, "type": "exact|near|related|different"}
  ],
  "analysis": "Brief analysis of findings"
}

Similarity scores should be 0.0 to 1.0.
`;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    
    // Extract JSON from response
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const analysis = JSON.parse(jsonMatch[0]);
      return {
        duplicatePairs: analysis.duplicatePairs || [],
        ...analysis
      };
    }

    return fallbackAnalysis(articles);

  } catch (error) {
    console.error('Gemini analysis error:', error);
    return fallbackAnalysis(articles);
  }
}

export async function analyzeAdvertisements(advertisements: any[]): Promise<any[]> {
  if (!process.env.GEMINI_API_KEY || advertisements.length === 0) {
    return advertisements.map(() => ({ category: 'unknown', confidence: 0 }));
  }

  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const prompt = `
Analyze these ${advertisements.length} newspaper advertisements and classify each into categories:

Categories:
- REAL_ESTATE (property sales, rentals, land)
- JOBS_EMPLOYMENT (recruitment, hiring, careers)
- EDUCATION (admissions, courses, institutes)
- HEALTH_MEDICAL (hospitals, clinics, medicines)
- AUTOMOBILE (vehicles, sales, services)
- BUSINESS_SERVICES (offices, commercial)
- PERSONAL_ANNOUNCEMENTS (obituaries, birthdays, weddings)
- GOVERNMENT_TENDERS (official notices, tenders)
- CLASSIFIED_GENERAL (miscellaneous classifieds)
- DISPLAY_ADS (commercial advertisements)

Advertisements:
${JSON.stringify(advertisements.map((ad, i) => ({ index: i, content: ad.content?.substring(0, 200) })), null, 2)}

Return JSON array with classification for each ad:
[
  {"index": 0, "primaryCategory": "CATEGORY_NAME", "subCategory": "specific type", "advertiser": "company name if identifiable", "confidence": 0.9}
]
`;

    const result = await model.generateContent(prompt);
    const response = result.response.text();
    
    const jsonMatch = response.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      return JSON.parse(jsonMatch[0]);
    }

    return advertisements.map(() => ({ category: 'unknown', confidence: 0 }));

  } catch (error) {
    console.error('Gemini ad analysis error:', error);
    return advertisements.map(() => ({ category: 'unknown', confidence: 0 }));
  }
}

export async function validateDatelines(
  pages: PageData[],
  options: { issueDate: Date; nextDayDate?: Date }
): Promise<any> {
  const { issueDate, nextDayDate } = options;
  
  const issues: Array<{
    pageNumber: number;
    type: 'wrong_date' | 'missing_date' | 'next_day_missing';
    found?: string;
    expected: string;
    severity: 'high' | 'medium' | 'low';
  }> = [];

  const expectedDateStr = issueDate.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  const expectedNextDayStr = nextDayDate 
    ? nextDayDate.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric'
      })
    : new Date(issueDate.getTime() + 86400000).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric'
      });

  for (const page of pages) {
    const pageText = (page.text + ' ' + page.ocrText).toUpperCase();
    const pageNum = page.pageNumber;

    // Check page folio (typically has page number and date)
    const hasDateInFolio = pageText.includes(issueDate.getDate().toString()) &&
                           pageText.includes(issueDate.toLocaleDateString('en-US', { month: 'long' }).toUpperCase());

    const hasNextDayRef = pageText.includes('TOMORROW') || 
                          pageText.includes(expectedNextDayStr.toUpperCase().split(',')[0]);

    // First few pages should have current date
    if (pageNum <= 2 && !hasDateInFolio) {
      issues.push({
        pageNumber: pageNum,
        type: 'missing_date',
        expected: expectedDateStr,
        severity: 'high'
      });
    }

    // Check for dateline issues in news articles
    for (const article of page.newsArticles) {
      if (article.dateline) {
        const articleDate = extractDateFromDateline(article.dateline);
        if (articleDate && !isSameDay(articleDate, issueDate)) {
          issues.push({
            pageNumber: pageNum,
            type: 'wrong_date',
            found: article.dateline,
            expected: expectedDateStr,
            severity: 'medium'
          });
        }
      }
    }
  }

  return {
    totalPages: pages.length,
    issues,
    issueCount: issues.length,
    expectedDate: expectedDateStr,
    expectedNextDay: expectedNextDayStr,
    hasCriticalIssues: issues.some(i => i.severity === 'high')
  };
}

function fallbackAnalysis(articles: NewsArticle[]): SemanticAnalysis {
  // Simple fallback using text similarity
  const similarities: number[][] = [];
  const duplicatePairs: Array<{ article1: number; article2: number; similarity: number }> = [];

  for (let i = 0; i < articles.length; i++) {
    similarities[i] = [];
    for (let j = i + 1; j < articles.length; j++) {
      const sim = calculateTextSimilarity(
        articles[i].content,
        articles[j].content
      );
      similarities[i][j] = sim;
      
      if (sim > 0.8) {
        duplicatePairs.push({ article1: i, article2: j, similarity: sim });
      }
    }
  }

  return { similarities, duplicatePairs };
}

function calculateTextSimilarity(text1: string, text2: string): number {
  // Jaccard similarity for fallback
  const set1 = new Set(text1.toLowerCase().split(/\s+/).slice(0, 50));
  const set2 = new Set(text2.toLowerCase().split(/\s+/).slice(0, 50));
  
  const intersection = new Set([...set1].filter(x => set2.has(x)));
  const union = new Set([...set1, ...set2]);
  
  return intersection.size / union.size;
}

function extractDateFromDateline(dateline: string): Date | null {
  // Try to extract date from dateline string
  const patterns = [
    /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{1,2})/i,
    /(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i
  ];

  for (const pattern of patterns) {
    const match = dateline.match(pattern);
    if (match) {
      try {
        return new Date(match[0] + ' ' + new Date().getFullYear());
      } catch {
        return null;
      }
    }
  }
  return null;
}

function isSameDay(date1: Date, date2: Date): boolean {
  return date1.getDate() === date2.getDate() &&
         date1.getMonth() === date2.getMonth() &&
         date1.getFullYear() === date2.getFullYear();
}
