// Type definitions for Daily Excelsior Proofing System

export interface NewsArticle {
  id: string;
  pageNumber: number;
  headline: string;
  byline: string;
  content: string;
  fullContent: string;
  dateline: string;
  wordCount: number;
  category: string;
  hasDateReference: boolean;
}

export interface Advertisement {
  id: string;
  pageNumber: number;
  content: string;
  rawText: string;
  type: 'display' | 'classified' | 'notice' | 'obituary' | 'personal' | 'unknown';
  boundingBox?: { x: number; y: number; width: number; height: number };
  detectedSize?: string;
  size?: string;
  position?: string;
  // After categorization
  category?: string;
  subCategory?: string;
  advertiser?: string | null;
  confidence?: number;
  keywords?: string[];
}

export interface PageData {
  pageNumber: number;
  text: string;
  ocrText: string;
  imagePath?: string;
  newsArticles: NewsArticle[];
  advertisements: Advertisement[];
  dateline: {
    text: string;
    isValid: boolean;
    pageNumber: number;
  } | null;
  hasDateMention: boolean;
  hasNextDayDate: boolean;
}

export interface PDFData {
  fileId: string;
  filename: string;
  totalPages: number;
  issueDate: Date;
  pages: PageData[];
  processingTime: number;
  rawText: string;
  metadata: {
    author?: string;
    title?: string;
    creationDate?: string;
    producer?: string;
  };
}

export interface DuplicateResult {
  article1: NewsArticle;
  article2: NewsArticle;
  similarity: number;
  type: 'exact' | 'near' | 'related' | 'headline_match';
  details: {
    headlineSimilarity: number;
    contentSimilarity: number;
    semanticScore: number;
  };
}

export interface DatelineIssue {
  pageNumber: number;
  type: 'wrong_date' | 'missing_date' | 'next_day_missing';
  found?: string;
  expected: string;
  severity: 'high' | 'medium' | 'low';
  description?: string;
}

export interface AnalysisReport {
  fileId: string;
  filename: string;
  issueDate: Date;
  totalPages: number;
  processingTime: number;

  summary: {
    totalNewsTakes: number;
    duplicateNewsTakes: number;
    totalAdvertisements: number;
    adCategories: Record<string, number>;
    datelineIssues: number;
    hasCriticalErrors: boolean;
  };

  newsArticles: NewsArticle[];

  duplicates: Array<{
    article1Id: string;
    article2Id: string;
    article1Headline: string;
    article2Headline: string;
    similarity: number;
    type: string;
    details: any;
    recommendation: string;
  }>;

  advertisements: Advertisement[];
  adStatistics: {
    totalCount: number;
    byCategory: Record<string, number>;
    byPage: Record<number, number>;
    byType: Record<string, number>;
    bySize: Record<string, number>;
  };

  datelineIssues: Array<{
    pageNumber: number;
    type: string;
    description: string;
    severity: string;
    found?: string;
    expected: string;
  }>;

  pageAnalysis: Array<{
    pageNumber: number;
    newsCount: number;
    adCount: number;
    hasDateIssue: boolean;
    datelinePresent: boolean;
  }>;

  metadata: {
    totalWords: number;
    avgWordsPerArticle: number;
    categories: Record<string, number>;
    geminiAnalysisUsed: boolean;
  };
}

export interface UploadResponse {
  success: boolean;
  fileId: string;
  filename: string;
  issueDate: string;
  totalPages: number;
  processingTime: number;
  summary: {
    totalNewsTakes: number;
    duplicateNewsTakes: number;
    totalAdvertisements: number;
    datelineIssues: number;
    adCategories: Record<string, number>;
  };
  report: AnalysisReport;
}

export interface ProcessingOptions {
  issueDate: Date;
  expectedPages?: number;
}

export interface CategorizationResult {
  primary: string;
  secondary: string;
  confidence: number;
  advertiser: string | null;
  keywords: string[];
}
