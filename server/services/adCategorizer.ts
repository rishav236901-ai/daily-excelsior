import { Advertisement } from '../types/index';
import { geminiService } from './geminiService';

interface CategorizationResult {
  primary: string;
  secondary: string;
  confidence: number;
  advertiser: string | null;
  keywords: string[];
}

const AD_CATEGORIES = {
  REAL_ESTATE: {
    name: 'Real Estate',
    subCategories: ['For Sale', 'For Rent', 'Land', 'Commercial Property', 'Residential'],
    keywords: ['sale', 'rent', 'property', 'house', 'land', 'plot', 'building', 'flat', 'apartment', 'shop', 'office', 'commercial', 'residential', 'accommodation']
  },
  JOBS_EMPLOYMENT: {
    name: 'Jobs & Employment',
    subCategories: ['Recruitment', 'Wanted', 'Career', 'Placement'],
    keywords: ['job', 'vacancy', 'required', 'wanted', 'hiring', 'staff', 'employee', 'career', 'post', 'position', 'apply', 'qualification', 'experience', 'salary', 'appointment']
  },
  EDUCATION: {
    name: 'Education',
    subCategories: ['Admissions', 'Courses', 'Institutes', 'Results'],
    keywords: ['admission', 'school', 'college', 'university', 'course', 'study', 'exam', 'result', 'student', 'education', 'institute', 'coaching', 'training', 'scholarship', 'academic']
  },
  HEALTH_MEDICAL: {
    name: 'Health & Medical',
    subCategories: ['Hospitals', 'Clinics', 'Pharmacy', 'Doctors'],
    keywords: ['hospital', 'clinic', 'medical', 'doctor', 'health', 'medicine', 'treatment', 'patient', 'dental', 'nursing', 'pharmacy', 'diagnostic', 'ambulance', 'emergency']
  },
  AUTOMOBILE: {
    name: 'Automobile',
    subCategories: ['Vehicle Sale', 'Vehicle Service', 'Spare Parts'],
    keywords: ['car', 'bike', 'scooter', 'vehicle', 'automobile', 'motor', 'driving', 'repair', 'service', 'sale', 'purchase', 'second hand', 'new', 'dealer']
  },
  BUSINESS_SERVICES: {
    name: 'Business Services',
    subCategories: ['Office', 'Commercial', 'Professional Services'],
    keywords: ['business', 'service', 'consultant', 'office', 'commercial', 'professional', 'agency', 'company', 'firm', 'corporate', 'industrial', 'manufacturing']
  },
  PERSONAL_ANNOUNCEMENTS: {
    name: 'Personal Announcements',
    subCategories: ['Obituary', 'Remembrance', 'Birthday', 'Wedding', 'Anniversary'],
    keywords: ['obituary', 'death', 'remembrance', 'memory', 'condolence', 'cremation', 'birthday', 'wedding', 'marriage', 'anniversary', 'blessed', 'sad', 'demise', 'late', 'kriya', 'tenth day']
  },
  GOVERNMENT_TENDERS: {
    name: 'Government & Tenders',
    subCategories: ['Tender Notice', 'Public Notice', 'Official'],
    keywords: ['notice', 'tender', 'government', 'public', 'official', 'notification', 'inviting', 'sealed', 'bid', 'quotation', 'department', 'authority', 'municipal', 'corporation', 'board']
  },
  MATRIMONIAL: {
    name: 'Matrimonial',
    subCategories: ['Bride Wanted', 'Groom Wanted'],
    keywords: ['matrimonial', 'bride', 'groom', 'marriage', 'match', 'alliance', 'wedding', 'proposals', 'suitable', 'family', 'caste', 'religion']
  },
  LOST_FOUND: {
    name: 'Lost & Found',
    subCategories: ['Lost', 'Found', 'Missing'],
    keywords: ['lost', 'found', 'missing', 'misplaced', 'left', 'discovered', ' belonging', 'article', 'item', 'document', 'certificate', 'card', 'mobile', 'phone']
  },
  PUBLIC_NOTICE: {
    name: 'Public Notice',
    subCategories: ['Legal', 'General'],
    keywords: ['public notice', 'legal', 'court', 'advocate', 'lawyer', 'petition', 'suit', 'case', 'hearing', 'judge', 'magistrate', 'civil', 'criminal']
  },
  TRAVEL_TOURISM: {
    name: 'Travel & Tourism',
    subCategories: ['Tour Packages', 'Hotels', 'Transport'],
    keywords: ['travel', 'tour', 'trip', 'visit', 'holiday', 'vacation', 'package', 'hotel', 'resort', 'booking', 'ticket', 'flight', 'bus', 'train', 'taxi']
  },
  CLASSIFIED_GENERAL: {
    name: 'Classified General',
    subCategories: ['Miscellaneous'],
    keywords: ['available', 'wanted', 'for sale', 'purchase', 'buy', 'sell', 'exchange', 'urgent', 'contact', 'phone', 'mobile', 'call']
  }
};

export async function categorizeAdvertisement(
  ad: Advertisement,
  geminiAnalysis?: any
): Promise<CategorizationResult> {
  const content = (ad.content || ad.rawText || '').toLowerCase();
  const type = ad.type || 'unknown';

  // Calculate category scores
  const scores: Record<string, number> = {};

  for (const [categoryKey, category] of Object.entries(AD_CATEGORIES)) {
    let score = 0;

    // Keyword matching
    for (const keyword of category.keywords) {
      if (content.includes(keyword)) {
        score += 1;
        // Bonus for exact phrase matches
        if (content.includes(` ${keyword} `) || content.startsWith(keyword) || content.endsWith(keyword)) {
          score += 0.5;
        }
      }
    }

    // Normalize by keyword count
    scores[categoryKey] = score / category.keywords.length;
  }

  // Boost scores based on type hints
  if (type === 'obituary' || type === 'personal') {
    scores['PERSONAL_ANNOUNCEMENTS'] = (scores['PERSONAL_ANNOUNCEMENTS'] || 0) + 0.5;
  }
  if (type === 'notice' || type === 'tender') {
    scores['GOVERNMENT_TENDERS'] = (scores['GOVERNMENT_TENDERS'] || 0) + 0.5;
    scores['PUBLIC_NOTICE'] = (scores['PUBLIC_NOTICE'] || 0) + 0.3;
  }
  if (type === 'classified') {
    scores['CLASSIFIED_GENERAL'] = (scores['CLASSIFIED_GENERAL'] || 0) + 0.2;
  }

  // Incorporate Gemini analysis if available
  if (geminiAnalysis?.primaryCategory) {
    const geminiCategory = geminiAnalysis.primaryCategory.toUpperCase().replace(/\s+/g, '_');
    if (scores[geminiCategory] !== undefined) {
      scores[geminiCategory] += geminiAnalysis.confidence || 0.3;
    }
  }

  // Find best matching category
  let bestCategory = 'CLASSIFIED_GENERAL';
  let highestScore = 0;

  for (const [cat, score] of Object.entries(scores)) {
    if (score > highestScore) {
      highestScore = score;
      bestCategory = cat;
    }
  }

  // Determine subcategory
  const subCategory = determineSubCategory(content, bestCategory, AD_CATEGORIES[bestCategory as keyof typeof AD_CATEGORIES]);

  // Extract advertiser name
  const advertiser = extractAdvertiser(content);

  // Extract matching keywords
  const matchingKeywords = AD_CATEGORIES[bestCategory as keyof typeof AD_CATEGORIES]?.keywords.filter(k => 
    content.includes(k)
  ) || [];

  const confidence = Math.min(highestScore * 2, 1.0); // Scale confidence

  return {
    primary: AD_CATEGORIES[bestCategory as keyof typeof AD_CATEGORIES]?.name || 'Classified',
    secondary: subCategory,
    confidence,
    advertiser,
    keywords: matchingKeywords.slice(0, 5)
  };
}

function determineSubCategory(content: string, category: string, categoryData: any): string {
  if (!categoryData?.subCategories) return 'General';

  const contentLower = content.toLowerCase();

  // Special handling for subcategories
  switch (category) {
    case 'PERSONAL_ANNOUNCEMENTS':
      if (contentLower.includes('obituary') || contentLower.includes('death') || 
          contentLower.includes('demise') || contentLower.includes('late')) {
        return 'Obituary';
      }
      if (contentLower.includes('remembrance') || contentLower.includes('memory') ||
          contentLower.includes('condolence')) {
        return 'Remembrance';
      }
      if (contentLower.includes('birthday')) return 'Birthday';
      if (contentLower.includes('wedding') || contentLower.includes('marriage')) return 'Wedding';
      if (contentLower.includes('anniversary')) return 'Anniversary';
      break;

    case 'REAL_ESTATE':
      if (contentLower.includes('sale') || contentLower.includes('selling')) return 'For Sale';
      if (contentLower.includes('rent') || contentLower.includes('rental')) return 'For Rent';
      if (contentLower.includes('land') || contentLower.includes('plot')) return 'Land';
      if (contentLower.includes('shop') || contentLower.includes('office') || 
          contentLower.includes('commercial')) return 'Commercial Property';
      if (contentLower.includes('house') || contentLower.includes('flat') || 
          contentLower.includes('apartment')) return 'Residential';
      break;

    case 'JOBS_EMPLOYMENT':
      if (contentLower.includes('wanted') || contentLower.includes('required')) return 'Wanted';
      if (contentLower.includes('vacancy') || contentLower.includes('post')) return 'Recruitment';
      if (contentLower.includes('career') || contentLower.includes('growth')) return 'Career';
      break;

    case 'GOVERNMENT_TENDERS':
      if (contentLower.includes('tender') || contentLower.includes('bid')) return 'Tender Notice';
      return 'Public Notice';

    case 'MATRIMONIAL':
      if (contentLower.includes('bride')) return 'Bride Wanted';
      if (contentLower.includes('groom')) return 'Groom Wanted';
      break;

    case 'LOST_FOUND':
      if (contentLower.includes('lost') || contentLower.includes('missing')) return 'Lost';
      if (contentLower.includes('found')) return 'Found';
      break;
  }

  return categoryData.subCategories[0] || 'General';
}

function extractAdvertiser(content: string): string | null {
  // Try to extract company/business name
  const patterns = [
    /(?:by|from|contact)\s+([A-Z][A-Za-z\s&]+(?:Pvt\.?\s+Ltd\.?|Ltd\.?|Inc\.?|Company|Corporation|Co\.?)?)/,
    /([A-Z][A-Za-z\s]+(?:Pvt\.?\s+Ltd\.?|Ltd\.?|Hospital|Clinic|Institute|College|School|Services))/,
    /(?:M\/s\.?|Messrs\.?)\s+([A-Z][A-Za-z\s]+)/
  ];

  for (const pattern of patterns) {
    const match = content.match(pattern);
    if (match && match[1].length > 3) {
      return match[1].trim();
    }
  }

  return null;
}

// Generate summary statistics for advertisements
export function generateAdStatistics(advertisements: any[]) {
  const stats = {
    totalCount: advertisements.length,
    byCategory: {} as Record<string, number>,
    byPage: {} as Record<number, number>,
    byType: {
      display: 0,
      classified: 0,
      notice: 0,
      obituary: 0,
      unknown: 0
    } as Record<string, number>,
    bySize: {
      small: 0,
      medium: 0,
      large: 0,
      'full-page': 0,
      unknown: 0
    } as Record<string, number>
  };

  for (const ad of advertisements) {
    // By category
    const category = ad.category || 'Uncategorized';
    stats.byCategory[category] = (stats.byCategory[category] || 0) + 1;

    // By page
    stats.byPage[ad.pageNumber] = (stats.byPage[ad.pageNumber] || 0) + 1;

    // By type
    const type = ad.type || 'unknown';
    stats.byType[type] = (stats.byType[type] || 0) + 1;

    // By size
    const size = ad.detectedSize || ad.size || 'unknown';
    stats.bySize[size] = (stats.bySize[size] || 0) + 1;
  }

  return stats;
}
