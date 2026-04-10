import axios from 'axios';
import { MarketIndex, TechnicalIndicators } from '../types.js';
import { logger } from '../utils/logger.js';

interface AlphaVantageResponse {
  'Global Quote'?: {
    '01. symbol': string;
    '05. price': string;
    '09. change': string;
    '10. change percent': string;
  };
  'Time Series (Daily)'?: Record<
    string,
    {
      '1. open': string;
      '2. high': string;
      '3. low': string;
      '4. close': string;
      '5. volume': string;
    }
  >;
  'Technical Analysis: RSI'?: Record<string, { RSI: string }>;
  'Technical Analysis: SMA'?: Record<string, { SMA: string }>;
  Note?: string;
  'Information'?: string;
}

export class MarketDataClient {
  private alphaVantageKey: string;
  private finnhubKey: string;
  private fmpKey: string;
  private alphaVantageUrl = 'https://www.alphavantage.co/query';
  private finnhubUrl = 'https://finnhub.io/api/v1';
  private fmpUrl = 'https://financialmodelingprep.com/api/v3';
  private requestCount = 0;
  private lastRequestTime = Date.now();

  constructor(
    alphaVantageKey: string = process.env.ALPHA_VANTAGE_KEY || '',
    finnhubKey: string = process.env.FINNHUB_KEY || '',
    fmpKey: string = process.env.FINANCIAL_MODELING_PREP_KEY || '',
  ) {
    this.alphaVantageKey = alphaVantageKey;
    this.finnhubKey = finnhubKey;
    this.fmpKey = fmpKey;
  }

  async getIndianMarketIndices(): Promise<MarketIndex[]> {
    const indices = [
      { symbol: '^NSEI', name: 'Nifty 50' },
      { symbol: '^NSEBANK', name: 'Bank Nifty' },
    ];

    const results: MarketIndex[] = [];
    for (const index of indices) {
      try {
        const data = await this.getQuote(index.symbol);
        if (data) {
          results.push({ ...data, name: index.name });
        }
        await this.rateLimitDelay();
      } catch (error) {
        logger.warn(`Failed to fetch data for ${index.symbol}`, error);
      }
    }

    return results;
  }

  async getUSMarketIndices(): Promise<MarketIndex[]> {
    const indices = [
      { symbol: '^GSPC', name: 'S&P 500' },
      { symbol: '^IXIC', name: 'NASDAQ' },
      { symbol: '^DJI', name: 'Dow Jones' },
    ];

    const results: MarketIndex[] = [];
    for (const index of indices) {
      try {
        const data = await this.getQuote(index.symbol);
        if (data) {
          results.push({ ...data, name: index.name });
        }
        await this.rateLimitDelay();
      } catch (error) {
        logger.warn(`Failed to fetch data for ${index.symbol}`, error);
      }
    }

    return results;
  }

  async getTechnicalIndicators(
    symbol: string,
  ): Promise<TechnicalIndicators | null> {
    try {
      // Get current price
      const quote = await this.getQuote(symbol);
      if (!quote) return null;

      // Get RSI
      const rsiData = await this.getRSI(symbol);
      const rsi = rsiData || 50;

      // Get moving averages
      const ma20 = await this.getSMA(symbol, 20);
      const ma50 = await this.getSMA(symbol, 50);
      const ma200 = await this.getSMA(symbol, 200);

      // Determine trend
      const price = quote.currentPrice;
      const ma20Val = ma20 || 0;
      const ma50Val = ma50 || 0;
      const ma200Val = ma200 || 0;

      const trend =
        price > ma20Val && price > ma50Val && price > ma200Val
          ? 'bullish'
          : price < ma20Val && price < ma50Val && price < ma200Val
            ? 'bearish'
            : 'neutral';

      return {
        symbol,
        price,
        ma20: ma20Val,
        ma50: ma50Val,
        ma200: ma200Val,
        rsi: rsi || 50,
        trend,
        timestamp: new Date(),
      };
    } catch (error) {
      logger.error(`Failed to get technical indicators for ${symbol}`, error);
      return null;
    }
  }

  private async getQuote(symbol: string): Promise<MarketIndex | null> {
    try {
      const params = {
        function: 'GLOBAL_QUOTE',
        symbol,
        apikey: this.alphaVantageKey,
      };

      const response = await axios.get<AlphaVantageResponse>(
        this.alphaVantageUrl,
        { params },
      );

      if (
        response.data.Note ||
        response.data.Information ||
        !response.data['Global Quote']
      ) {
        logger.warn(
          `No data for symbol ${symbol}`,
          response.data.Note || response.data.Information,
        );
        return null;
      }

      const quote = response.data['Global Quote'];
      const price = parseFloat(quote['05. price']);
      const change = parseFloat(quote['09. change']);
      const changePercent = parseFloat(quote['10. change percent']);

      if (isNaN(price)) {
        return null;
      }

      return {
        symbol,
        name: symbol,
        currentPrice: price,
        previousClose: price - change,
        open: price,
        high: price,
        low: price,
        volume: 0,
        percentChange: changePercent,
        timestamp: new Date(),
      };
    } catch (error) {
      logger.error(`Error fetching quote for ${symbol}`, error);
      return null;
    }
  }

  private async getRSI(symbol: string): Promise<number | null> {
    try {
      const params = {
        function: 'RSI',
        symbol,
        interval: 'daily',
        time_period: 14,
        apikey: this.alphaVantageKey,
      };

      const response = await axios.get<AlphaVantageResponse>(
        this.alphaVantageUrl,
        { params, timeout: 5000 },
      );

      if (response.data.Note || !response.data['Technical Analysis: RSI']) {
        return null;
      }

      const data = response.data['Technical Analysis: RSI'];
      const latest = Object.values(data)[0];
      return latest ? parseFloat(latest.RSI) : null;
    } catch (error) {
      logger.warn(`Failed to get RSI for ${symbol}`, error);
      return null;
    }
  }

  private async getSMA(
    symbol: string,
    period: number,
  ): Promise<number | null> {
    try {
      const params = {
        function: 'SMA',
        symbol,
        interval: 'daily',
        time_period: period,
        apikey: this.alphaVantageKey,
      };

      const response = await axios.get<AlphaVantageResponse>(
        this.alphaVantageUrl,
        { params, timeout: 5000 },
      );

      if (response.data.Note || !response.data['Technical Analysis: SMA']) {
        return null;
      }

      const data = response.data['Technical Analysis: SMA'];
      const latest = Object.values(data)[0];
      return latest ? parseFloat(latest.SMA) : null;
    } catch (error) {
      logger.warn(`Failed to get SMA for ${symbol}`, error);
      return null;
    }
  }

  private async rateLimitDelay(): Promise<void> {
    // Alpha Vantage: 5 requests per minute
    this.requestCount++;
    if (this.requestCount >= 5) {
      const elapsed = Date.now() - this.lastRequestTime;
      const wait = Math.max(0, 60000 - elapsed);
      if (wait > 0) {
        logger.info(`Rate limit: waiting ${wait}ms`);
        await new Promise((resolve) => setTimeout(resolve, wait));
      }
      this.requestCount = 0;
      this.lastRequestTime = Date.now();
    }
  }
}
