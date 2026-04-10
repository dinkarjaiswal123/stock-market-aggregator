import { NewsArticle } from '../types.js';
import { logger } from '../utils/logger.js';

export class NewsProcessor {
  private marketKeywords = {
    india: [
      'nifty',
      'sensex',
      'bse',
      'nse',
      'stock',
      'market',
      'index',
      'share',
      'trading',
      'banking',
      'it sector',
      'auto sector',
      'rupee',
      'rbi',
      'reserve bank',
      'bull',
      'bear',
      'rally',
      'crash',
      'fell',
      'gains',
      'loss',
    ],
    us: [
      's&p 500',
      'nasdaq',
      'dow jones',
      'fed',
      'federal reserve',
      'stock',
      'market',
      'wall street',
      'trading',
      'bull',
      'bear',
      'tech stocks',
      'earnings',
      'ipo',
      'volatility',
    ],
  };

  deduplicateArticles(articles: NewsArticle[]): NewsArticle[] {
    const seen = new Map<string, boolean>();
    const deduplicated: NewsArticle[] = [];

    for (const article of articles) {
      const key = this.generateDedupeKey(article);
      if (!seen.has(key)) {
        seen.set(key, true);
        deduplicated.push(article);
      }
    }

    logger.info(
      `Deduplicated articles: ${articles.length} -> ${deduplicated.length}`,
    );
    return deduplicated;
  }

  filterRelevantArticles(articles: NewsArticle[]): NewsArticle[] {
    const filtered = articles.filter((article) => {
      const text = `${article.title} ${article.description || ''}`.toLowerCase();
      const keywords = this.marketKeywords[article.category];

      const isRelevant = keywords.some((keyword) => text.includes(keyword));
      return isRelevant;
    });

    logger.info(
      `Filtered articles: ${articles.length} -> ${filtered.length} (relevant)`,
    );
    return filtered;
  }

  sortByPublishedDate(articles: NewsArticle[]): NewsArticle[] {
    return articles.sort(
      (a, b) => b.publishedAt.getTime() - a.publishedAt.getTime(),
    );
  }

  private generateDedupeKey(article: NewsArticle): string {
    // Normalize title: lowercase, remove special chars, trim whitespace
    const normalizedTitle = article.title
      .toLowerCase()
      .replace(/[^\w\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();

    // Use title + source for deduplication
    return `${normalizedTitle}|${article.source}`.substring(0, 100);
  }
}
