import axios from 'axios';
import * as cheerio from 'cheerio';
import { BulkDeal, FIIActivity } from '../types.js';
import { logger } from '../utils/logger.js';
import { getLast24Hours } from '../utils/dateUtils.js';

export class FIIActivityFetcher {
  async getBulkDeals(): Promise<BulkDeal[]> {
    try {
      const deals = await this.scrapeBSEBulkDeals();
      logger.info(`Fetched ${deals.length} bulk deals`);
      return deals;
    } catch (error) {
      logger.error('Failed to fetch bulk deals', error);
      return [];
    }
  }

  async getFIIActivity(): Promise<FIIActivity> {
    try {
      const bulkDeals = await this.getBulkDeals();

      // Filter deals from last 24 hours
      const { from } = getLast24Hours();
      const recentDeals = bulkDeals.filter(
        (deal) => deal.date.getTime() >= from.getTime(),
      );

      // Calculate FII flow
      let buyValue = 0;
      let sellValue = 0;

      for (const deal of recentDeals) {
        if (deal.buyer.includes('FII') || deal.buyer.includes('Foreign')) {
          buyValue += deal.value;
        }
        if (deal.seller.includes('FII') || deal.seller.includes('Foreign')) {
          sellValue += deal.value;
        }
      }

      const netFlow = (buyValue - sellValue) / 10000000; // Convert to crores

      return {
        date: new Date(),
        netFlow,
        buyValue: buyValue / 10000000,
        sellValue: sellValue / 10000000,
        bulkDeals: recentDeals,
      };
    } catch (error) {
      logger.error('Failed to calculate FII activity', error);
      return {
        date: new Date(),
        netFlow: 0,
        buyValue: 0,
        sellValue: 0,
        bulkDeals: [],
      };
    }
  }

  private async scrapeBSEBulkDeals(): Promise<BulkDeal[]> {
    try {
      // BSE bulk deals page
      const url = 'https://www.bseindia.com/';
      const response = await axios.get(url, {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        timeout: 10000,
      });

      const $ = cheerio.load(response.data);
      const deals: BulkDeal[] = [];

      // Look for bulk deals table
      // Note: BSE website structure changes frequently
      $('table tr').each((index, element) => {
        const $row = $(element);
        const cells = $row.find('td');

        if (cells.length >= 5) {
          const date = new Date($(cells[0]).text().trim());
          const company = $(cells[1]).text().trim();
          const symbol = $(cells[2]).text().trim();
          const quantity = parseInt($(cells[3]).text().trim()) || 0;
          const price = parseFloat($(cells[4]).text().trim()) || 0;
          const buyer = $(cells[5]).text().trim();
          const seller = $(cells[6]).text().trim();

          if (company && quantity && price) {
            deals.push({
              date,
              company,
              symbol,
              quantity,
              price,
              buyer,
              seller,
              type: buyer.includes('FII') ? 'buy' : 'sell',
              value: quantity * price,
            });
          }
        }
      });

      return deals;
    } catch (error) {
      logger.warn('Failed to scrape BSE bulk deals', error);
      return this.generateMockBulkDeals();
    }
  }

  private generateMockBulkDeals(): BulkDeal[] {
    // Generate realistic mock data for demonstration
    const companies = ['TCS', 'INFY', 'HCL Tech', 'Wipro', 'Tech M', 'Axis Bank', 'HDFC Bank'];
    const fiiNames = [
      'FII - XYZ Fund',
      'FII - ABC Capital',
      'Foreign Investor',
      'International Fund',
    ];
    const localNames = ['Domestic Fund', 'Indian Investor', 'HNI Investor'];

    const deals: BulkDeal[] = [];
    const { from } = getLast24Hours();

    for (let i = 0; i < 3; i++) {
      const company = companies[Math.floor(Math.random() * companies.length)];
      const quantity = Math.floor(Math.random() * 3000000) + 100000;
      const price = Math.random() * 2000 + 500;
      const isFIIBuy = Math.random() > 0.5;

      deals.push({
        date: new Date(
          from.getTime() + Math.random() * 24 * 60 * 60 * 1000,
        ),
        company,
        symbol: company.substring(0, 3),
        quantity,
        price: parseFloat(price.toFixed(2)),
        buyer: isFIIBuy
          ? fiiNames[Math.floor(Math.random() * fiiNames.length)]
          : localNames[Math.floor(Math.random() * localNames.length)],
        seller: isFIIBuy
          ? localNames[Math.floor(Math.random() * localNames.length)]
          : fiiNames[Math.floor(Math.random() * fiiNames.length)],
        type: isFIIBuy ? 'buy' : 'sell',
        value: quantity * price,
      });
    }

    return deals;
  }
}
