import 'dotenv/config';
import { NewsApiClient } from './news/newsApiClient.js';
import { WebScraper } from './news/webScraper.js';
import { NewsProcessor } from './news/newsProcessor.js';
import { MarketDataClient } from './market/marketDataClient.js';
import { OptionsDataScraper } from './market/optionsDataScraper.js';
import { FIIActivityFetcher } from './fii/fiiActivityFetcher.js';
import { SentimentAnalyzer } from './analysis/sentimentAnalyzer.js';
import { GitHubReportWriter } from './sheets/githubReportWriter.js';
import { logger } from './utils/logger.js';
import { DailySummary, ProcessedArticle } from './types.js';
import { formatDateForSheet } from './utils/dateUtils.js';

async function main() {
  const startTime = Date.now();
  logger.info('Starting daily stock market news aggregator...');

  try {
    // Initialize clients
    const newsApiClient = new NewsApiClient();
    const webScraper = new WebScraper();
    const newsProcessor = new NewsProcessor();
    const marketDataClient = new MarketDataClient();
    const optionsDataScraper = new OptionsDataScraper();
    const fiiActivityFetcher = new FIIActivityFetcher();
    const sentimentAnalyzer = new SentimentAnalyzer();
    const reportWriter = new GitHubReportWriter();

    logger.info('Step 1: Collecting news...');
    const [indianNews, usNews, scrapedNews] = await Promise.all([
      newsApiClient.fetchIndianMarketNews(),
      newsApiClient.fetchUSMarketNews(),
      Promise.all([
        webScraper.scrapeMoneycontrol(),
        webScraper.scrapeETMarkets(),
        webScraper.scrapeYahooFinance(),
      ]).then((results) => results.flat()),
    ]);

    const allArticles = [...indianNews, ...usNews, ...scrapedNews];
    logger.info(
      `Collected ${allArticles.length} articles from all sources`,
    );

    logger.info('Step 2: Processing and deduplicating articles...');
    let processedArticles = newsProcessor.deduplicateArticles(allArticles);
    processedArticles = newsProcessor.filterRelevantArticles(processedArticles);
    processedArticles = newsProcessor.sortByPublishedDate(processedArticles);
    logger.info(`Processing complete: ${processedArticles.length} articles`);

    logger.info('Step 3: Analyzing sentiment...');
    const sentimentArticles: ProcessedArticle[] =
      sentimentAnalyzer.analyzeArticles(processedArticles);
    const overallSentiment =
      sentimentAnalyzer.calculateOverallSentiment(sentimentArticles);
    logger.info(
      `Sentiment: ${overallSentiment.positive.toFixed(1)}% positive, ${overallSentiment.neutral.toFixed(1)}% neutral, ${overallSentiment.negative.toFixed(1)}% negative`,
    );

    logger.info('Step 4: Fetching market data and technical indicators...');
    const [indianIndices, usIndices] = await Promise.all([
      marketDataClient.getIndianMarketIndices(),
      marketDataClient.getUSMarketIndices(),
    ]);
    const allIndices = [...indianIndices, ...usIndices];

    // Get technical indicators for main indices
    const technicalData = await Promise.all([
      marketDataClient.getTechnicalIndicators('^NSEI'),
      marketDataClient.getTechnicalIndicators('^GSPC'),
    ]);

    logger.info('Step 5: Fetching options data...');
    const optionsData = await optionsDataScraper.getOptionsData();

    logger.info('Step 6: Fetching FII activity...');
    const fiiActivity = await fiiActivityFetcher.getFIIActivity();

    logger.info('Step 7: Creating daily summary...');
    const dailySummary: DailySummary = {
      date: formatDateForSheet(),
      generatedAt: new Date(),
      indices: allIndices,
      technicalIndicators: technicalData.filter((t) => t !== null) as any[],
      optionsData,
      fiiActivity,
      topStories: sentimentArticles.slice(0, 5), // Top 5 articles
      allArticles: sentimentArticles,
      overallSentiment,
    };

    logger.info('Step 8: Creating GitHub markdown report...');
    const reportPath = await reportWriter.createDailyReport(dailySummary);

    const elapsed = (Date.now() - startTime) / 1000;
    logger.info(`✓ Successfully generated report: ${reportPath}`);
    logger.info(`Total execution time: ${elapsed.toFixed(2)}s`);
    logger.info('Report saved to GitHub. View it in the reports/ directory');

    return {
      success: true,
      reportPath,
      articlesCount: sentimentArticles.length,
      executionTime: elapsed,
    };
  } catch (error) {
    logger.error('Fatal error in main execution', error);
    throw error;
  }
}

// Export for Vercel serverless
export async function handler() {
  try {
    const result = await main();
    return {
      statusCode: 200,
      body: JSON.stringify(result),
    };
  } catch (error) {
    logger.error('Handler error', error);
    return {
      statusCode: 500,
      body: JSON.stringify({
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
    };
  }
}

// Run if executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}
