import { DailySummary } from '../types.js';
import { logger } from '../utils/logger.js';
import * as fs from 'fs/promises';
import * as path from 'path';

export class GitHubReportWriter {
  private reportsDir = 'reports';

  async createDailyReport(summary: DailySummary): Promise<string> {
    try {
      // Create reports directory if it doesn't exist
      await this.ensureDirectoryExists(this.reportsDir);

      const fileName = `${summary.date}.md`;
      const filePath = path.join(this.reportsDir, fileName);

      const markdownContent = this.generateMarkdown(summary);
      await fs.writeFile(filePath, markdownContent, 'utf-8');

      logger.info(`Report saved to ${filePath}`);
      return filePath;
    } catch (error) {
      logger.error('Failed to create daily report', error);
      throw error;
    }
  }

  private generateMarkdown(summary: DailySummary): string {
    const lines: string[] = [];

    // Header
    lines.push(`# Stock Market Report - ${summary.date}`);
    lines.push(`Generated at: ${summary.generatedAt.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`);
    lines.push('');

    // Table of Contents
    lines.push('## Table of Contents');
    lines.push('1. [Market Overview](#market-overview)');
    lines.push('2. [Technical Analysis](#technical-analysis)');
    lines.push('3. [Options Analysis](#options-analysis)');
    lines.push('4. [FII Activity](#fii-activity)');
    lines.push('5. [Sentiment Analysis](#sentiment-analysis)');
    lines.push('6. [Top Stories](#top-stories)');
    lines.push('7. [All Articles](#all-articles)');
    lines.push('');

    // Market Overview
    lines.push('## Market Overview');
    lines.push('');
    lines.push('### Indian Markets');
    lines.push('| Index | Price | Change % | Open | High | Low |');
    lines.push('|-------|-------|----------|------|------|-----|');

    const indianIndices = summary.indices.filter(
      (i) => i.symbol.includes('^NSE') || i.symbol.includes('NIFTY') || i.symbol.includes('BANK'),
    );

    for (const index of indianIndices) {
      const changeStr = index.percentChange > 0 ? `+${index.percentChange.toFixed(2)}` : index.percentChange.toFixed(2);
      const arrow = index.percentChange > 0 ? '📈' : '📉';
      lines.push(
        `| ${index.name} | ${index.currentPrice.toFixed(2)} | ${changeStr}% ${arrow} | ${index.open.toFixed(2)} | ${index.high.toFixed(2)} | ${index.low.toFixed(2)} |`,
      );
    }
    lines.push('');

    lines.push('### US Markets');
    lines.push('| Index | Price | Change % | Open | High | Low |');
    lines.push('|-------|-------|----------|------|------|-----|');

    const usIndices = summary.indices.filter(
      (i) => !i.symbol.includes('^NSE') && !i.symbol.includes('NIFTY') && !i.symbol.includes('BANK'),
    );

    for (const index of usIndices) {
      const changeStr = index.percentChange > 0 ? `+${index.percentChange.toFixed(2)}` : index.percentChange.toFixed(2);
      const arrow = index.percentChange > 0 ? '📈' : '📉';
      lines.push(
        `| ${index.name} | ${index.currentPrice.toFixed(2)} | ${changeStr}% ${arrow} | ${index.open.toFixed(2)} | ${index.high.toFixed(2)} | ${index.low.toFixed(2)} |`,
      );
    }
    lines.push('');

    // Technical Analysis
    lines.push('## Technical Analysis');
    lines.push('');
    lines.push('| Index | Price | MA20 | MA50 | MA200 | RSI | Trend | Status |');
    lines.push('|-------|-------|------|------|-------|-----|-------|--------|');

    for (const tech of summary.technicalIndicators) {
      const status =
        tech.price > tech.ma20 && tech.price > tech.ma50 ? '✅ Above MAs' : '⚠️ Below MAs';
      const trendEmoji =
        tech.trend === 'bullish' ? '🟢' : tech.trend === 'bearish' ? '🔴' : '🟡';

      lines.push(
        `| ${tech.symbol} | ${tech.price.toFixed(2)} | ${tech.ma20.toFixed(2)} | ${tech.ma50.toFixed(2)} | ${tech.ma200.toFixed(2)} | ${tech.rsi.toFixed(1)} | ${trendEmoji} ${tech.trend.toUpperCase()} | ${status} |`,
      );
    }
    lines.push('');

    // Options Analysis
    lines.push('## Options Analysis');
    lines.push('');
    lines.push('| Index | Call OI | Put OI | Ratio | Pain Point | Sentiment |');
    lines.push('|-------|---------|--------|-------|------------|-----------|');

    for (const option of summary.optionsData) {
      const sentimentEmoji =
        option.sentiment === 'bullish'
          ? '🟢'
          : option.sentiment === 'bearish'
            ? '🔴'
            : '🟡';

      lines.push(
        `| ${option.symbol} | ${option.callOI.toLocaleString()} | ${option.putOI.toLocaleString()} | ${option.callPutRatio.toFixed(2)} | ${option.painPoint.toFixed(0)} | ${sentimentEmoji} ${option.sentiment.toUpperCase()} |`,
      );
    }
    lines.push('');

    // FII Activity
    lines.push('## FII Activity');
    lines.push('');
    lines.push(`**Net FII Flow:** ₹${summary.fiiActivity.netFlow.toFixed(0)} Cr`);
    lines.push(
      `**Buy Value:** ₹${summary.fiiActivity.buyValue.toFixed(0)} Cr | **Sell Value:** ₹${summary.fiiActivity.sellValue.toFixed(0)} Cr`,
    );
    lines.push(`**Bulk Deals Count:** ${summary.fiiActivity.bulkDeals.length}`);
    lines.push('');

    if (summary.fiiActivity.bulkDeals.length > 0) {
      lines.push('### Recent Bulk Deals');
      lines.push('');
      lines.push('| Company | Quantity | Price | Buyer | Seller | Type |');
      lines.push('|---------|----------|-------|-------|--------|------|');

      for (const deal of summary.fiiActivity.bulkDeals.slice(0, 10)) {
        const typeEmoji = deal.type === 'buy' ? '📈' : '📉';
        lines.push(
          `| ${deal.company} | ${deal.quantity.toLocaleString()} | ₹${deal.price.toFixed(2)} | ${deal.buyer} | ${deal.seller} | ${typeEmoji} ${deal.type.toUpperCase()} |`,
        );
      }
      lines.push('');
    }

    // Sentiment Analysis
    lines.push('## Sentiment Analysis');
    lines.push('');
    lines.push(
      `**Overall Sentiment:** ${summary.overallSentiment.positive.toFixed(1)}% Positive | ${summary.overallSentiment.neutral.toFixed(1)}% Neutral | ${summary.overallSentiment.negative.toFixed(1)}% Negative`,
    );
    lines.push('');
    lines.push(
      `**Average Sentiment Score:** ${summary.overallSentiment.average.toFixed(2)} (-1 to +1)`,
    );
    lines.push('');

    // Top Stories
    lines.push('## Top Stories');
    lines.push('');
    for (let i = 0; i < Math.min(5, summary.topStories.length); i++) {
      const article = summary.topStories[i];
      const sentimentEmoji =
        article.sentiment.label === 'positive'
          ? '🟢'
          : article.sentiment.label === 'negative'
            ? '🔴'
            : '🟡';

      lines.push(
        `${i + 1}. **${article.title}** ${sentimentEmoji}`,
      );
      lines.push(`   - Source: ${article.source} | Category: ${article.category.toUpperCase()}`);
      lines.push(`   - Time: ${article.publishedAt.toLocaleTimeString('en-IN')}`);
      lines.push(`   - Sentiment Score: ${article.sentiment.score.toFixed(2)}`);
      lines.push('');
    }

    // All Articles
    lines.push('## All Articles');
    lines.push('');
    lines.push('| # | Headline | Source | Category | Sentiment | Time |');
    lines.push('|---|----------|--------|----------|-----------|------|');

    for (let i = 0; i < Math.min(50, summary.allArticles.length); i++) {
      const article = summary.allArticles[i];
      const sentimentEmoji =
        article.sentiment.label === 'positive'
          ? '🟢'
          : article.sentiment.label === 'negative'
            ? '🔴'
            : '🟡';

      const headline = article.title.substring(0, 70).replace(/\|/g, '');
      lines.push(
        `| ${i + 1} | ${headline} | ${article.source} | ${article.category} | ${sentimentEmoji} ${article.sentiment.label} | ${article.publishedAt.toLocaleTimeString('en-IN')} |`,
      );
    }
    lines.push('');

    // Footer
    lines.push('---');
    lines.push('*Report generated automatically by Stock Market News Aggregator*');

    return lines.join('\n');
  }

  private async ensureDirectoryExists(dirPath: string): Promise<void> {
    try {
      await fs.mkdir(dirPath, { recursive: true });
    } catch (error) {
      logger.warn(`Directory might already exist: ${dirPath}`, error);
    }
  }
}
