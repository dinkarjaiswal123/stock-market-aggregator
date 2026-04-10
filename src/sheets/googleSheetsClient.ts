import { google } from 'googleapis';
import { DailySummary } from '../types.js';
import { logger } from '../utils/logger.js';
import { formatDateForSheet, formatTimeIST } from '../utils/dateUtils.js';

export class GoogleSheetsClient {
  private sheets: any;
  private drive: any;
  private auth: any;
  private folderId: string;

  constructor(folderId: string = process.env.GOOGLE_DRIVE_FOLDER_ID || '') {
    if (!folderId) {
      throw new Error('GOOGLE_DRIVE_FOLDER_ID is not set');
    }
    this.folderId = folderId;
    this.initializeAuth();
  }

  private initializeAuth() {
    const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
    const privateKey = process.env.GOOGLE_PRIVATE_KEY;

    if (!email || !privateKey) {
      throw new Error(
        'Google Service Account credentials not properly set in environment',
      );
    }

    this.auth = new google.auth.JWT({
      email,
      key: privateKey,
      scopes: [
        'https://www.googleapis.com/auth/spreadsheets',
        'https://www.googleapis.com/auth/drive',
      ],
    });

    this.sheets = google.sheets({ version: 'v4', auth: this.auth });
    this.drive = google.drive({ version: 'v3', auth: this.auth });
  }

  async createDailyReport(summary: DailySummary): Promise<string> {
    try {
      const sheetTitle = `Stock Market Report - ${summary.date}`;

      // Create new spreadsheet
      const spreadsheet = await this.sheets.spreadsheets.create({
        requestBody: {
          properties: { title: sheetTitle },
          sheets: [
            {
              properties: {
                sheetId: 0,
                title: 'Daily Report',
                gridProperties: { rowCount: 500, columnCount: 12 },
              },
            },
          ],
        },
      });

      const spreadsheetId = spreadsheet.data.id!;
      logger.info(`Created spreadsheet: ${spreadsheetId}`);

      // Move to folder
      await this.drive.files.update({
        fileId: spreadsheetId,
        addParents: this.folderId,
        removeParents: 'root',
      });

      // Share with view permissions
      await this.drive.permissions.create({
        fileId: spreadsheetId,
        requestBody: {
          role: 'reader',
          type: 'anyone',
        },
      });

      // Populate the sheet
      await this.populateSheet(spreadsheetId, summary);

      const sheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
      logger.info(`Sheet created and populated: ${sheetUrl}`);

      return sheetUrl;
    } catch (error) {
      logger.error('Failed to create daily report', error);
      throw error;
    }
  }

  private async populateSheet(spreadsheetId: string, summary: DailySummary) {
    const updates: any[] = [];
    let rowIndex = 0;

    // Title section
    updates.push({
      range: `Daily Report!A${rowIndex + 1}`,
      values: [['STOCK MARKET NEWS SUMMARY']],
    });
    rowIndex += 2;

    // Date and time
    updates.push({
      range: `Daily Report!A${rowIndex + 1}`,
      values: [[`Date: ${summary.date} | Generated: ${formatTimeIST(summary.generatedAt)} IST`]],
    });
    rowIndex += 2;

    // Indian Market Section
    updates.push({
      range: `Daily Report!A${rowIndex + 1}`,
      values: [['INDIAN MARKETS']],
    });
    rowIndex++;

    const indianIndices = summary.indices.filter(
      (i) => i.symbol.includes('^NSE') || i.symbol.includes('NIFTY') || i.symbol.includes('BANK'),
    );
    for (const index of indianIndices) {
      updates.push({
        range: `Daily Report!A${rowIndex + 1}:E${rowIndex + 1}`,
        values: [[
          index.name,
          index.currentPrice.toFixed(2),
          `${index.percentChange > 0 ? '+' : ''}${index.percentChange.toFixed(2)}%`,
          `Open: ${index.open.toFixed(2)}`,
          `High: ${index.high.toFixed(2)}`,
        ]],
      });
      rowIndex++;
    }

    // Technical Analysis for Indian indices
    rowIndex++;
    updates.push({
      range: `Daily Report!A${rowIndex + 1}`,
      values: [['TECHNICAL INDICATORS - INDIAN MARKETS']],
    });
    rowIndex++;

    updates.push({
      range: `Daily Report!A${rowIndex + 1}:H${rowIndex + 1}`,
      values: [[
        'Index',
        'Price',
        'MA20',
        'MA50',
        'MA200',
        'RSI',
        'Trend',
        'Status',
      ]],
    });
    rowIndex++;

    for (const tech of summary.technicalIndicators) {
      if (tech.symbol.includes('NIFTY') || tech.symbol.includes('^NSE')) {
        const status =
          tech.price > tech.ma20 && tech.price > tech.ma50
            ? 'Above MAs'
            : 'Below MAs';
        updates.push({
          range: `Daily Report!A${rowIndex + 1}:H${rowIndex + 1}`,
          values: [[
            tech.symbol,
            tech.price.toFixed(2),
            tech.ma20.toFixed(2),
            tech.ma50.toFixed(2),
            tech.ma200.toFixed(2),
            tech.rsi.toFixed(1),
            tech.trend.toUpperCase(),
            status,
          ]],
        });
        rowIndex++;
      }
    }

    // Options Data Section
    rowIndex++;
    updates.push({
      range: `Daily Report!A${rowIndex + 1}`,
      values: [['OPTIONS ANALYSIS']],
    });
    rowIndex++;

    updates.push({
      range: `Daily Report!A${rowIndex + 1}:F${rowIndex + 1}`,
      values: [[
        'Index',
        'Call OI',
        'Put OI',
        'Call/Put Ratio',
        'Pain Point',
        'Sentiment',
      ]],
    });
    rowIndex++;

    for (const option of summary.optionsData) {
      updates.push({
        range: `Daily Report!A${rowIndex + 1}:F${rowIndex + 1}`,
        values: [[
          option.symbol,
          option.callOI.toLocaleString(),
          option.putOI.toLocaleString(),
          option.callPutRatio.toFixed(2),
          option.painPoint.toFixed(0),
          option.sentiment.toUpperCase(),
        ]],
      });
      rowIndex++;
    }

    // FII Activity
    rowIndex++;
    updates.push({
      range: `Daily Report!A${rowIndex + 1}`,
      values: [['FII ACTIVITY (LAST 24 HOURS)']],
    });
    rowIndex++;

    updates.push({
      range: `Daily Report!A${rowIndex + 1}:D${rowIndex + 1}`,
      values: [[
        'Metric',
        'Value',
        '',
        '',
      ]],
    });
    rowIndex++;

    updates.push({
      range: `Daily Report!A${rowIndex + 1}:B${rowIndex + 1}`,
      values: [['Net FII Flow', `₹${summary.fiiActivity.netFlow.toFixed(0)} Cr`]],
    });
    rowIndex++;

    updates.push({
      range: `Daily Report!A${rowIndex + 1}:B${rowIndex + 1}`,
      values: [['Buy Value', `₹${summary.fiiActivity.buyValue.toFixed(0)} Cr`]],
    });
    rowIndex++;

    updates.push({
      range: `Daily Report!A${rowIndex + 1}:B${rowIndex + 1}`,
      values: [['Sell Value', `₹${summary.fiiActivity.sellValue.toFixed(0)} Cr`]],
    });
    rowIndex++;

    updates.push({
      range: `Daily Report!A${rowIndex + 1}:B${rowIndex + 1}`,
      values: [['Bulk Deals Count', summary.fiiActivity.bulkDeals.length]],
    });
    rowIndex++;

    // Sentiment Analysis
    rowIndex++;
    updates.push({
      range: `Daily Report!A${rowIndex + 1}`,
      values: [['SENTIMENT ANALYSIS']],
    });
    rowIndex++;

    updates.push({
      range: `Daily Report!A${rowIndex + 1}:D${rowIndex + 1}`,
      values: [[
        'Positive',
        'Neutral',
        'Negative',
        'Average Score',
      ]],
    });
    rowIndex++;

    updates.push({
      range: `Daily Report!A${rowIndex + 1}:D${rowIndex + 1}`,
      values: [[
        `${summary.overallSentiment.positive.toFixed(1)}%`,
        `${summary.overallSentiment.neutral.toFixed(1)}%`,
        `${summary.overallSentiment.negative.toFixed(1)}%`,
        summary.overallSentiment.average.toFixed(2),
      ]],
    });
    rowIndex += 3;

    // Top Stories
    updates.push({
      range: `Daily Report!A${rowIndex + 1}`,
      values: [['TOP STORIES']],
    });
    rowIndex++;

    updates.push({
      range: `Daily Report!A${rowIndex + 1}:E${rowIndex + 1}`,
      values: [[
        'Headline',
        'Source',
        'Category',
        'Sentiment',
        'Time',
      ]],
    });
    rowIndex++;

    for (const article of summary.topStories.slice(0, 5)) {
      updates.push({
        range: `Daily Report!A${rowIndex + 1}:E${rowIndex + 1}`,
        values: [[
          article.title.substring(0, 80),
          article.source,
          article.category,
          article.sentiment.label.toUpperCase(),
          article.publishedAt.toLocaleTimeString('en-IN'),
        ]],
      });
      rowIndex++;
    }

    rowIndex += 2;

    // All Articles Section
    updates.push({
      range: `Daily Report!A${rowIndex + 1}`,
      values: [['ALL ARTICLES']],
    });
    rowIndex++;

    updates.push({
      range: `Daily Report!A${rowIndex + 1}:E${rowIndex + 1}`,
      values: [[
        'Headline',
        'Source',
        'Category',
        'Sentiment',
        'Time',
      ]],
    });
    rowIndex++;

    for (const article of summary.allArticles.slice(0, 100)) {
      updates.push({
        range: `Daily Report!A${rowIndex + 1}:E${rowIndex + 1}`,
        values: [[
          article.title.substring(0, 100),
          article.source,
          article.category,
          article.sentiment.label.toUpperCase(),
          article.publishedAt.toLocaleTimeString('en-IN'),
        ]],
      });
      rowIndex++;
    }

    // Batch update
    await this.sheets.spreadsheets.values.batchUpdate({
      spreadsheetId,
      requestBody: {
        data: updates,
        valueInputOption: 'RAW',
      },
    });

    logger.info(`Updated sheet with ${updates.length} updates`);
  }
}
