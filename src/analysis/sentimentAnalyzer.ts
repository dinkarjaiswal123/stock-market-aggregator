import Sentiment from 'sentiment';
import { NewsArticle, ProcessedArticle } from '../types.js';
import { logger } from '../utils/logger.js';

export class SentimentAnalyzer {
  private sentiment: Sentiment;

  constructor() {
    this.sentiment = new Sentiment();
  }

  analyzeArticle(article: NewsArticle): ProcessedArticle {
    const text = `${article.title} ${article.description || ''}`;
    const result = this.sentiment.analyze(text);

    const score = Math.max(-1, Math.min(1, result.score / 10)); // Normalize to -1 to 1

    return {
      ...article,
      sentiment: {
        score,
        label:
          score > 0.1
            ? 'positive'
            : score < -0.1
              ? 'negative'
              : 'neutral',
      },
      relevance: this.calculateRelevance(text),
      tags: this.extractTags(text),
    };
  }

  analyzeArticles(articles: NewsArticle[]): ProcessedArticle[] {
    return articles.map((article) => this.analyzeArticle(article));
  }

  calculateOverallSentiment(articles: ProcessedArticle[]): {
    positive: number;
    neutral: number;
    negative: number;
    average: number;
  } {
    if (articles.length === 0) {
      return { positive: 0, neutral: 0, negative: 0, average: 0 };
    }

    let positive = 0;
    let neutral = 0;
    let negative = 0;
    let totalScore = 0;

    for (const article of articles) {
      totalScore += article.sentiment.score;
      if (article.sentiment.label === 'positive') {
        positive++;
      } else if (article.sentiment.label === 'neutral') {
        neutral++;
      } else {
        negative++;
      }
    }

    const total = articles.length;

    return {
      positive: (positive / total) * 100,
      neutral: (neutral / total) * 100,
      negative: (negative / total) * 100,
      average: totalScore / total,
    };
  }

  private calculateRelevance(text: string): number {
    // Simple relevance scoring based on text length and keyword presence
    const length = text.length;
    const hasPrice = /\$?[0-9,]+(\.[0-9]{2})?/.test(text);
    const hasAction = /surge|jump|fall|crash|bull|bear|up|down|gain|loss/i.test(
      text,
    );
    const hasCompany = /[A-Z]{2,}/g.test(text);

    let score = Math.min(length / 500, 0.5); // Max 0.5 from length
    if (hasPrice) score += 0.2;
    if (hasAction) score += 0.15;
    if (hasCompany) score += 0.15;

    return Math.min(1, score);
  }

  private extractTags(text: string): string[] {
    const tags: Set<string> = new Set();

    // Market action tags
    if (/surge|jump|gain|rally|up/i.test(text)) tags.add('bullish');
    if (/fall|crash|loss|down|decline/i.test(text)) tags.add('bearish');
    if (/volatile|swing|swung/i.test(text)) tags.add('volatile');

    // Market segment tags
    if (/nifty|sensex|bse|nse|india/i.test(text)) tags.add('india');
    if (/s&p|nasdaq|dow|wall.*street|us|america/i.test(text)) tags.add('us');

    // Sector tags
    if (/tech|it|software|semiconductor/i.test(text)) tags.add('tech');
    if (/bank|financial|credit/i.test(text)) tags.add('banking');
    if (/auto|automotive|car|vehicle/i.test(text)) tags.add('auto');
    if (/pharma|healthcare|drug/i.test(text)) tags.add('pharma');

    // Event tags
    if (/earnings|result|ipo|listing/i.test(text)) tags.add('corporate-event');
    if (/rbi|fed|central.*bank|rate|monetary/i.test(text))
      tags.add('macro-event');
    if (/fii|foreign.*investor|bulk.*deal/i.test(text)) tags.add('fii');

    return Array.from(tags);
  }
}
