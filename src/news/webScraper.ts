import axios from 'axios';
import * as cheerio from 'cheerio';
import { NewsArticle } from '../types.js';
import { logger } from '../utils/logger.js';

export class WebScraper {
  async scrapeMoneycontrol(): Promise<NewsArticle[]> {
    try {
      const url = 'https://www.moneycontrol.com/';
      const response = await axios.get(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        timeout: 10000,
      });

      const $ = cheerio.load(response.data);
      const articles: NewsArticle[] = [];

      // Target news articles on Moneycontrol
      $('div.clearfix h2 a, div.eachStory a').each((index, element) => {
        const $element = $(element);
        const title = $element.text().trim();
        const url = $element.attr('href');

        if (title && url) {
          articles.push({
            id: `moneycontrol-${Date.now()}-${index}`,
            title,
            source: 'Moneycontrol',
            url: this.ensureAbsoluteUrl(url, 'https://www.moneycontrol.com'),
            publishedAt: new Date(),
            category: 'india',
          });
        }
      });

      logger.info(
        `Scraped ${articles.length} articles from Moneycontrol`,
      );
      return articles;
    } catch (error) {
      logger.error('Failed to scrape Moneycontrol', error);
      return [];
    }
  }

  async scrapeETMarkets(): Promise<NewsArticle[]> {
    try {
      const url = 'https://economictimes.indiatimes.com/markets';
      const response = await axios.get(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        timeout: 10000,
      });

      const $ = cheerio.load(response.data);
      const articles: NewsArticle[] = [];

      // Target news articles on ET Markets
      $('div.eachStory a, div.clearfix a').each((index, element) => {
        const $element = $(element);
        const title = $element.find('h2, h3, p').text().trim();
        const url = $element.attr('href');

        if (title && url && title.length > 10) {
          articles.push({
            id: `etmarkets-${Date.now()}-${index}`,
            title,
            source: 'ET Markets',
            url: this.ensureAbsoluteUrl(url, 'https://economictimes.indiatimes.com'),
            publishedAt: new Date(),
            category: 'india',
          });
        }
      });

      logger.info(`Scraped ${articles.length} articles from ET Markets`);
      return articles;
    } catch (error) {
      logger.error('Failed to scrape ET Markets', error);
      return [];
    }
  }

  async scrapeYahooFinance(): Promise<NewsArticle[]> {
    try {
      const url = 'https://finance.yahoo.com/';
      const response = await axios.get(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        timeout: 10000,
      });

      const $ = cheerio.load(response.data);
      const articles: NewsArticle[] = [];

      // Yahoo Finance news links
      $('a[data-test-id*="news"], h3 a').each((index, element) => {
        const $element = $(element);
        const title = $element.text().trim();
        const url = $element.attr('href');

        if (title && url && title.length > 10) {
          articles.push({
            id: `yahoofinance-${Date.now()}-${index}`,
            title,
            source: 'Yahoo Finance',
            url: this.ensureAbsoluteUrl(url, 'https://finance.yahoo.com'),
            publishedAt: new Date(),
            category: 'us',
          });
        }
      });

      logger.info(`Scraped ${articles.length} articles from Yahoo Finance`);
      return articles;
    } catch (error) {
      logger.error('Failed to scrape Yahoo Finance', error);
      return [];
    }
  }

  private ensureAbsoluteUrl(url: string, baseUrl: string): string {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    if (url.startsWith('/')) return `${baseUrl}${url}`;
    return `${baseUrl}/${url}`;
  }
}
