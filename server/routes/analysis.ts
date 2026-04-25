import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import { analyzeNewsContent, analyzeAdvertisements, validateDatelines } from '../services/geminiService.js';
import { findDuplicateNews } from '../services/duplicateDetector.js';
import { categorizeAdvertisement } from '../services/adCategorizer.js';

const router = express.Router();

// Analyze news content for duplicates
router.post('/news-duplicates', async (req, res) => {
  try {
    const { articles, threshold = 0.85 } = req.body;

    if (!articles || !Array.isArray(articles)) {
      return res.status(400).json({ error: 'Articles array is required' });
    }

    console.log(`🔍 Analyzing ${articles.length} articles for duplicates...`);

    // First, use Gemini for semantic analysis
    const semanticAnalysis = await analyzeNewsContent(articles);

    // Then find duplicates using multiple methods
    const duplicates = await findDuplicateNews(articles, semanticAnalysis, threshold);

    res.json({
      success: true,
      totalArticles: articles.length,
      duplicatesFound: duplicates.length,
      duplicates,
      semanticAnalysis
    });

  } catch (error: any) {
    console.error('News analysis error:', error);
    res.status(500).json({
      error: 'Failed to analyze news content',
      message: error.message
    });
  }
});

// Analyze advertisements
router.post('/advertisements', async (req, res) => {
  try {
    const { advertisements } = req.body;

    if (!advertisements || !Array.isArray(advertisements)) {
      return res.status(400).json({ error: 'Advertisements array is required' });
    }

    console.log(`📢 Analyzing ${advertisements.length} advertisements...`);

    // Use Gemini for ad analysis
    const geminiAnalysis = await analyzeAdvertisements(advertisements);

    // Categorize each advertisement
    const categorizedAds = await Promise.all(
      advertisements.map(async (ad, index) => {
        const category = await categorizeAdvertisement(ad, geminiAnalysis[index]);
        return {
          id: ad.id || uuidv4(),
          pageNumber: ad.pageNumber,
          content: ad.content,
          boundingBox: ad.boundingBox,
          category: category.primary,
          subCategory: category.secondary,
          confidence: category.confidence,
          advertiser: category.advertiser,
          size: ad.size || 'unknown',
          geminiAnalysis: geminiAnalysis[index]
        };
      })
    );

    // Group by category
    const categorySummary = categorizedAds.reduce((acc, ad) => {
      const cat = ad.category || 'Uncategorized';
      if (!acc[cat]) {
        acc[cat] = { count: 0, ads: [] };
      }
      acc[cat].count++;
      acc[cat].ads.push(ad);
      return acc;
    }, {} as Record<string, { count: number; ads: any[] }>);

    res.json({
      success: true,
      totalAdvertisements: advertisements.length,
      categorizedAdvertisements: categorizedAds,
      categorySummary
    });

  } catch (error: any) {
    console.error('Advertisement analysis error:', error);
    res.status(500).json({
      error: 'Failed to analyze advertisements',
      message: error.message
    });
  }
});

// Validate datelines
router.post('/datelines', async (req, res) => {
  try {
    const { pages, issueDate, nextDayDate } = req.body;

    if (!pages || !Array.isArray(pages)) {
      return res.status(400).json({ error: 'Pages array is required' });
    }

    if (!issueDate) {
      return res.status(400).json({ error: 'Issue date is required' });
    }

    console.log(`📅 Validating datelines for ${pages.length} pages...`);

    const datelineValidation = await validateDatelines(pages, {
      issueDate: new Date(issueDate),
      nextDayDate: nextDayDate ? new Date(nextDayDate) : undefined
    });

    res.json({
      success: true,
      totalPages: pages.length,
      datelineValidation
    });

  } catch (error: any) {
    console.error('Dateline validation error:', error);
    res.status(500).json({
      error: 'Failed to validate datelines',
      message: error.message
    });
  }
});

// Compare two articles for similarity
router.post('/compare', async (req, res) => {
  try {
    const { article1, article2 } = req.body;

    if (!article1 || !article2) {
      return res.status(400).json({ error: 'Both articles are required for comparison' });
    }

    const comparison = await analyzeNewsContent([article1, article2], true);

    res.json({
      success: true,
      similarity: comparison.similarity,
      analysis: comparison
    });

  } catch (error: any) {
    res.status(500).json({
      error: 'Failed to compare articles',
      message: error.message
    });
  }
});

export { router as analysisRouter };
