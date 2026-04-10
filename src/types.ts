// News related types
export interface NewsArticle {
  id: string;
  title: string;
  description?: string;
  source: string;
  url: string;
  publishedAt: Date;
  category: 'india' | 'us';
  content?: string;
  imageUrl?: string;
}

export interface ProcessedArticle extends NewsArticle {
  sentiment: {
    score: number; // -1 to +1
    label: 'negative' | 'neutral' | 'positive';
  };
  relevance: number; // 0 to 1
  tags: string[];
}

// Market Data types
export interface MarketIndex {
  symbol: string;
  name: string;
  currentPrice: number;
  previousClose: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  percentChange: number;
  timestamp: Date;
}

export interface TechnicalIndicators {
  symbol: string;
  price: number;
  ma20: number;
  ma50: number;
  ma200: number;
  rsi: number;
  trend: 'bullish' | 'neutral' | 'bearish';
  timestamp: Date;
}

export interface OptionsData {
  symbol: string;
  callOI: number;
  putOI: number;
  callVolume?: number;
  putVolume?: number;
  painPoint: number;
  callPutRatio: number;
  sentiment: 'bullish' | 'neutral' | 'bearish';
  oiChange: number; // percentage change
  timestamp: Date;
}

// FII related types
export interface BulkDeal {
  date: Date;
  company: string;
  symbol: string;
  quantity: number;
  price: number;
  buyer: string;
  seller: string;
  type: 'buy' | 'sell';
  value: number; // quantity * price
}

export interface FIIActivity {
  date: Date;
  netFlow: number; // in crores
  buyValue: number;
  sellValue: number;
  bulkDeals: BulkDeal[];
}

// Daily Report types
export interface DailySummary {
  date: string;
  generatedAt: Date;
  indices: MarketIndex[];
  technicalIndicators: TechnicalIndicators[];
  optionsData: OptionsData[];
  fiiActivity: FIIActivity;
  topStories: ProcessedArticle[];
  allArticles: ProcessedArticle[];
  overallSentiment: {
    positive: number;
    neutral: number;
    negative: number;
    average: number;
  };
}

// Google Sheet types
export interface SheetData {
  title: string;
  summary: DailySummary;
  articles: ProcessedArticle[];
}
