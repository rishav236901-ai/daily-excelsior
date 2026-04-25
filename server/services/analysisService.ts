import { PDFData, AnalysisReport, DuplicateResult } from '../types/index';
import { analyzeNewsContent, analyzeAdvertisements, validateDatelines } from './geminiService';
import { pdfProcessor } from './pdfProcessor';
import { duplicateDetector } from './duplicateDetector';
import { adCategorizer } from './adCategorizer';
import { geminiService } from './geminiService';

export async function generateAnalysisReport(pdfData: PDFData): Promise<AnalysisReport> {
  console.log('📊 Generating comprehensive analysis report...');

  // Collect all news articles
  const allArticles = pdfData.pages.flatMap(page => page.newsArticles);
  
  // Collect all advertisements
  const allAdvertisements = pdfData.pages.flatMap(page => page.advertisements);

  console.log(`📰 Found ${allArticles.length} news articles`);
  console.log(`📢 Found ${allAdvertisements.length} advertisements`);

  // 1. Analyze for duplicate news (semantic + text-based)
  const geminiAnalysis = await analyzeNewsContent(allArticles);
  const semanticDuplicates = await findDuplicateNews(allArticles, geminiAnalysis, 0.8);
  const datelineDuplicates = findDatelineDuplicates(allArticles);
  
  // Combine and deduplicate
  const allDuplicates = [...semanticDuplicates, ...datelineDuplicates];
  const uniqueDuplicates = removeDuplicatePairs(allDuplicates);

  // 2. Analyze and categorize advertisements
  const geminiAdAnalysis = await analyzeAdvertisements(allAdvertisements);
  const categorizedAds = await Promise.all(
    allAdvertisements.map(async (ad, index) => {
      const category = await categorizeAdvertisement(ad, geminiAdAnalysis[index]);
      return {
        ...ad,
        category: category.primary,
        subCategory: category.secondary,
        advertiser: category.advertiser,
        confidence: category.confidence,
        keywords: category.keywords
      };
    })
  );

  // Generate ad statistics
  const adCategories = generateAdStatistics(categorizedAds);

  // 3. Validate datelines
  const datelineValidation = await validateDatelines(pdfData.pages, {
    issueDate: pdfData.issueDate,
    nextDayDate: new Date(pdfData.issueDate.getTime() + 86400000)
  });

  // Generate page-by-page analysis
  const pageAnalysis = pdfData.pages.map(page => ({
    pageNumber: page.pageNumber,
    newsCount: page.newsArticles.length,
    adCount: page.advertisements.length,
    hasDateIssue: datelineValidation.issues.some(i => i.pageNumber === page.pageNumber),
    datelinePresent: !!page.dateline
  }));

  // Build the report
  const report: AnalysisReport = {
    fileId: pdfData.fileId,
    filename: pdfData.filename,
    issueDate: pdfData.issueDate,
    totalPages: pdfData.totalPages,
    processingTime: pdfData.processingTime,
    
    summary: {
      totalNewsTakes: allArticles.length,
      duplicateNewsTakes: uniqueDuplicates.length,
      totalAdvertisements: allAdvertisements.length,
      adCategories: adCategories.byCategory,
      datelineIssues: datelineValidation.issues.length,
      hasCriticalErrors: datelineValidation.hasCriticalIssues || uniqueDuplicates.some(d => d.type === 'exact')
    },

    newsArticles: allArticles,
    
    duplicates: uniqueDuplicates.map(d => ({
      article1Id: d.article1.id,
      article2Id: d.article2.id,
      article1Headline: d.article1.headline,
      article2Headline: d.article2.headline,
      similarity: d.similarity,
      type: d.type,
      details: d.details,
      recommendation: getDuplicateRecommendation(d)
    })),

    advertisements: categorizedAds,
    adStatistics: adCategories,

    datelineIssues: datelineValidation.issues.map(issue => ({
      pageNumber: issue.pageNumber,
      type: issue.type,
      description: getDatelineIssueDescription(issue),
      severity: issue.severity,
      found: issue.found,
      expected: issue.expected
    })),

    pageAnalysis,

    metadata: {
      totalWords: allArticles.reduce((sum, a) => sum + a.wordCount, 0),
      avgWordsPerArticle: allArticles.length > 0 
        ? Math.round(allArticles.reduce((sum, a) => sum + a.wordCount, 0) / allArticles.length)
        : 0,
      categories: getCategoryDistribution(allArticles),
      geminiAnalysisUsed: !!process.env.GEMINI_API_KEY
    }
  };

  console.log('✅ Analysis report generated successfully');
  console.log(`   - ${allArticles.length} news articles analyzed`);
  console.log(`   - ${uniqueDuplicates.length} duplicates found`);
  console.log(`   - ${allAdvertisements.length} advertisements categorized`);
  console.log(`   - ${datelineValidation.issues.length} dateline issues detected`);

  return report;
}

function removeDuplicatePairs(duplicates: DuplicateResult[]): DuplicateResult[] {
  const seen = new Set<string>();
  return duplicates.filter(d => {
    const key = [d.article1.id, d.article2.id].sort().join('-');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function getDuplicateRecommendation(duplicate: DuplicateResult): string {
  switch (duplicate.type) {
    case 'exact':
      return 'CRITICAL: Exact duplicate detected. Remove one copy.';
    case 'near':
      return 'WARNING: Near-duplicate content. Consider merging or differentiating.';
    case 'related':
      return 'INFO: Related stories. Ensure proper cross-referencing.';
    case 'headline_match':
      return 'WARNING: Similar headlines but different content. Verify intentional.';
    default:
      return 'Review for potential duplication.';
  }
}

function getDatelineIssueDescription(issue: any): string {
  switch (issue.type) {
    case 'wrong_date':
      return `Wrong date found in article. Expected: ${issue.expected}`;
    case 'missing_date':
      return `Missing or incorrect date in page header/ folio`;
    case 'next_day_missing':
      return `Next day reference missing from page folio`;
    default:
      return 'Date inconsistency detected';
  }
}

function getCategoryDistribution(articles: any[]): Record<string, number> {
  return articles.reduce((acc, article) => {
    const cat = article.category || 'general';
    acc[cat] = (acc[cat] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
}

// Export report to different formats
export function exportReportToJSON(report: AnalysisReport): string {
  return JSON.stringify(report, null, 2);
}

export function exportReportToCSV(report: AnalysisReport): string {
  const lines: string[] = [];
  
  // Header
  lines.push('Daily Excelsior Analysis Report');
  lines.push(`Issue Date: ${report.issueDate.toISOString().split('T')[0]}`);
  lines.push(`Generated: ${new Date().toISOString()}`);
  lines.push('');

  // News Articles Summary
  lines.push('NEWS ARTICLES SUMMARY');
  lines.push('Total Articles,' + report.summary.totalNewsTakes);
  lines.push('Duplicates Found,' + report.summary.duplicateNewsTakes);
  lines.push('');

  // Duplicates
  if (report.duplicates.length > 0) {
    lines.push('DUPLICATE ARTICLES');
    lines.push('Article 1,Article 2,Similarity,Type,Recommendation');
    for (const dup of report.duplicates) {
      lines.push(`"${dup.article1Headline}","${dup.article2Headline}",${dup.similarity.toFixed(2)},${dup.type},"${dup.recommendation}"`);
    }
    lines.push('');
  }

  // Advertisements
  lines.push('ADVERTISEMENTS SUMMARY');
  lines.push('Total Advertisements,' + report.summary.totalAdvertisements);
  lines.push('');
  lines.push('By Category:');
  for (const [category, count] of Object.entries(report.summary.adCategories)) {
    lines.push(`${category},${count}`);
  }
  lines.push('');

  // Dateline Issues
  if (report.datelineIssues.length > 0) {
    lines.push('DATELINE ISSUES');
    lines.push('Page,Type,Severity,Description');
    for (const issue of report.datelineIssues) {
      lines.push(`${issue.pageNumber},${issue.type},${issue.severity},"${issue.description}"`);
    }
  }

  return lines.join('\n');
}
