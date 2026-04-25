import { NewsArticle } from '../types/index';
import { geminiService } from './geminiService';
import stringSimilarity from 'string-similarity';

interface DuplicateResult {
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

export async function findDuplicateNews(
  articles: NewsArticle[],
  semanticAnalysis: any,
  threshold: number = 0.85
): Promise<DuplicateResult[]> {
  const duplicates: DuplicateResult[] = [];
  const checked = new Set<string>();

  // Use semantic analysis from Gemini if available
  const geminiPairs = semanticAnalysis?.duplicatePairs || [];

  for (let i = 0; i < articles.length; i++) {
    for (let j = i + 1; j < articles.length; j++) {
      const pairKey = `${i}-${j}`;
      if (checked.has(pairKey)) continue;
      checked.add(pairKey);

      const article1 = articles[i];
      const article2 = articles[j];

      // Calculate similarities using multiple methods
      const headlineSim = calculateHeadlineSimilarity(article1.headline, article2.headline);
      const contentSim = calculateContentSimilarity(article1.content, article2.content);
      const semanticSim = findGeminiSimilarity(geminiPairs, i, j);

      // Combined similarity score (weighted)
      const combinedSim = semanticSim > 0 
        ? (semanticSim * 0.4 + contentSim * 0.35 + headlineSim * 0.25)
        : (contentSim * 0.6 + headlineSim * 0.4);

      if (combinedSim >= threshold) {
        const type = determineDuplicateType(combinedSim, headlineSim, contentSim);
        
        duplicates.push({
          article1,
          article2,
          similarity: combinedSim,
          type,
          details: {
            headlineSimilarity: headlineSim,
            contentSimilarity: contentSim,
            semanticScore: semanticSim
          }
        });
      }
    }
  }

  // Sort by similarity (highest first)
  return duplicates.sort((a, b) => b.similarity - a.similarity);
}

function calculateHeadlineSimilarity(headline1: string, headline2: string): number {
  if (!headline1 || !headline2) return 0;
  
  // Normalize headlines
  const norm1 = normalizeText(headline1);
  const norm2 = normalizeText(headline2);

  // Exact match
  if (norm1 === norm2) return 1.0;

  // Check for significant overlap
  const words1 = new Set(norm1.split(/\s+/));
  const words2 = new Set(norm2.split(/\s+/));
  
  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);
  
  const jaccard = intersection.size / union.size;

  // Use string-similarity for additional check
  const diceSim = stringSimilarity.compareTwoStrings(norm1, norm2);

  // Combine scores
  return Math.max(jaccard, diceSim);
}

function calculateContentSimilarity(content1: string, content2: string): number {
  if (!content1 || !content2) return 0;

  const norm1 = normalizeText(content1);
  const norm2 = normalizeText(content2);

  // For longer content, use n-gram analysis
  if (norm1.length > 100 && norm2.length > 100) {
    return calculateNGramSimilarity(norm1, norm2);
  }

  return stringSimilarity.compareTwoStrings(norm1, norm2);
}

function calculateNGramSimilarity(text1: string, text2: string, n: number = 3): number {
  const ngrams1 = getNGrams(text1, n);
  const ngrams2 = getNGrams(text2, n);

  const intersection = new Set([...ngrams1].filter(x => ngrams2.has(x)));
  const union = new Set([...ngrams1, ...ngrams2]);

  return intersection.size / union.size;
}

function getNGrams(text: string, n: number): Set<string> {
  const ngrams = new Set<string>();
  const words = text.split(/\s+/).filter(w => w.length > 2);
  
  for (let i = 0; i <= words.length - n; i++) {
    ngrams.add(words.slice(i, i + n).join(' '));
  }
  
  return ngrams;
}

function findGeminiSimilarity(geminiPairs: any[], idx1: number, idx2: number): number {
  const pair = geminiPairs.find(
    (p: any) => (p.article1 === idx1 && p.article2 === idx2) ||
                (p.article1 === idx2 && p.article2 === idx1)
  );
  return pair ? (pair.similarity || 0) : 0;
}

function determineDuplicateType(
  combinedSim: number,
  headlineSim: number,
  contentSim: number
): 'exact' | 'near' | 'related' | 'headline_match' {
  if (combinedSim > 0.95 && contentSim > 0.9) {
    return 'exact';
  } else if (combinedSim > 0.85 || (headlineSim > 0.8 && contentSim > 0.7)) {
    return 'near';
  } else if (headlineSim > 0.7 && contentSim < 0.5) {
    return 'headline_match';
  } else {
    return 'related';
  }
}

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// Advanced semantic comparison using embeddings (placeholder for future enhancement)
export async function computeSemanticEmbeddings(articles: NewsArticle[]): Promise<number[][]> {
  // This would use an embedding model in production
  // For now, return empty array as fallback
  return articles.map(() => []);
}

// Check for dateline-based duplicates (same story from different locations)
export function findDatelineDuplicates(articles: NewsArticle[]): DuplicateResult[] {
  const duplicates: DuplicateResult[] [] = [];
  
  const byDateline = articles.reduce((acc, article) => {
    if (article.dateline) {
      const key = article.dateline.toLowerCase().trim();
      if (!acc[key]) acc[key] = [];
      acc[key].push(article);
    }
    return acc;
  }, {} as Record<string, NewsArticle[]>);

  for (const [dateline, articlesWithSameDateline] of Object.entries(byDateline)) {
    if (articlesWithSameDateline.length > 1) {
      // Check if they have similar content
      for (let i = 0; i < articlesWithSameDateline.length; i++) {
        for (let j = i + 1; j < articlesWithSameDateline.length; j++) {
          const contentSim = calculateContentSimilarity(
            articlesWithSameDateline[i].content,
            articlesWithSameDateline[j].content
          );

          if (contentSim > 0.7) {
            duplicates.push({
              article1: articlesWithSameDateline[i],
              article2: articlesWithSameDateline[j],
              similarity: contentSim,
              type: contentSim > 0.9 ? 'exact' : 'near',
              details: {
                headlineSimilarity: calculateHeadlineSimilarity(
                  articlesWithSameDateline[i].headline,
                  articlesWithSameDateline[j].headline
                ),
                contentSimilarity: contentSim,
                semanticScore: 0
              }
            });
          }
        }
      }
    }
  }

  return duplicates;
}
