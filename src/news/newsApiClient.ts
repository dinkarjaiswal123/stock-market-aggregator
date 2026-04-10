import axios from 'axios';
import { NewsArticle } from '../types.js';
import { logger } from '../utils/logger.js';
import { getLast24Hours } from '../utils/dateUtils.js';

interface NewsApiResponse {
  articles: Array<{
    title: string;
    description?: string;
    url: string;
    urlToImage?: string;
    publishedAt: string;
    source: { name: string };
    content?: string;
  }>;
  totalResults: number;
  status: string;
}

export class NewsApiClient {
  private apiKey: string;
  private baseUrl = 'https://newsapi.org/v2';

  constructor(apiKey: string = process.env.NEWSAPI_KEY || '') {
    if (!apiKey) {
      throw new Error('NEWSAPI_KEY is not set in environment variables');
    }
    this.apiKey = apiKey;
  }

  async fetchIndianMarketNews(): Promise<NewsArticle[]> {
    const queries = [
      'Nifty 50',
      'Bank Nifty',
      'NSE India',
      'Indian stock market',
      'BSE India',
      'Sensex',
      'IT stocks India',
      'Banking sector India',
      'Auto stocks India',
    ];

    const articles: NewsArticle[] = [];

    for (const query of queries) {
      try {
        const response = await this.searchNews(
          query,
          'en',
          'in',
        );
        articles.push(...response);
        // Rate limiting
        await this.delay(1000);
      } catch (error) {
        logger.warn(`Failed to fetch news for query "${query}"`, error);
      }
    }

    return articles;
  }

  async fetchUSMarketNews(): Promise<NewsArticle[]> {
    const queries = [
      'S&P 500',
      'NASDAQ',
      'Dow Jones',
      'US stock market',
      'Federal Reserve',
      'Tech stocks',
      'Market analysis',
    ];

    const articles: NewsArticle[] = [];

    for (const query of queries) {
      try {
        const response = await this.searchNews(
          query,
          'en',
          'us',
        );
        articles.push(...response);
        // Rate limiting
        await this.delay(1000);
      } catch (error) {
        logger.warn(`Failed to fetch news for query "${query}"`, error);
      }
    }

    return articles;
  }

  private async searchNews(
    query: string,
    language: string,
    country: string,
  ): Promise<NewsArticle[]> {
    const { from, to } = getLast24Hours();

    const params = {
      q: query,
      language,
      sortBy: 'publishedAt',
      pageSize: 100,
      apiKey: this.apiKey,
      from: from.toISOString().split('T')[0],
      to: to.toISOString().split('T')[0],
    };

    try {
      const response = await axios.get<NewsApiResponse>(
        `${this.baseUrl}/everything`,
        { params },
      );

      if (response.data.status !== 'ok') {
        throw new Error(`NewsAPI error: ${response.data.status}`);
      }

      return response.data.articles.map((article, index) => ({
        id: `newsapi-${Date.now()}-${index}`,
        title: article.title,
        description: article.description,
        source: article.source.name,
        url: article.url,
        publishedAt: new Date(article.publishedAt),
        category: country === 'in' ? 'india' : 'us',
        content: article.content,
        imageUrl: article.urlToImage,
      }));
    } catch (error) {
      logger.error(`NewsAPI request failed for query "${query}"`, error);
      return [];
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
