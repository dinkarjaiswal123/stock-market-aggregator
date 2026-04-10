# Stock Market News Aggregator

Daily automated stock market news aggregator for Indian and US markets with technical analysis and sentiment scoring, deployed on Vercel.

## Features

- **Daily News Collection** (Last 24 hours only)
  - NewsAPI integration for global coverage
  - Web scraping for Indian-specific financial sites
  - Deduplication and relevance filtering

- **Technical Analysis**
  - Moving Averages (20, 50, 200)
  - RSI (Relative Strength Index)
  - Trend identification

- **Options Analysis**
  - Open Interest (OI) tracking
  - Call/Put ratio analysis
  - Pain point calculation
  - Daily OI changes

- **FII Activity Tracking**
  - Bulk deals (last 24 hours)
  - Net FII flows
  - Institutional activity summary

- **Sentiment Analysis**
  - Positive/negative/neutral classification
  - Overall market sentiment percentage

- **Google Sheets Reporting**
  - New sheet created daily (date-based)
  - Executive summary with key stats
  - Technical analysis grid
  - Detailed news articles table

## Setup

### Prerequisites
- Node.js 18+
- TypeScript
- Vercel account (for deployment)
- API keys:
  - NewsAPI.com (free tier: 100 req/day)
  - Alpha Vantage (free tier: 5 req/min)
  - Finnhub (free tier: 60 req/min)
  - Financial Modeling Prep (free tier: 250 req/day)
  - Google Sheets API (service account)

### Installation

1. Clone the repository:
```bash
git clone <repo-url>
cd stock-market-aggregator
```

2. Install dependencies:
```bash
npm install
```

3. Set up environment variables:
```bash
cp .env.example .env
# Edit .env with your API keys and Google credentials
```

4. Create Google Sheets service account:
   - Go to Google Cloud Console
   - Create a service account
   - Download JSON key file
   - Extract `private_key` and `client_email` to .env
   - Create a Google Drive folder and share with service account email

## Development

Run in development mode with hot reload:
```bash
npm run dev
```

Build TypeScript:
```bash
npm run build
```

## Deployment

Deploy to Vercel:
```bash
npm install -g vercel
vercel
```

The cron job runs daily at **9:00 AM IST** (3:30 AM UTC).

## Project Structure

```
stock-market-aggregator/
├── src/
│   ├── news/              # News collection & processing
│   ├── market/            # Market data & technical indicators
│   ├── analysis/          # Sentiment & technical analysis
│   ├── sheets/            # Google Sheets integration
│   ├── fii/               # FII activity tracking
│   ├── storage/           # Database & caching
│   ├── utils/             # Utilities
│   └── types.ts           # TypeScript interfaces
├── functions/
│   └── api/cron/          # Vercel cron handler
├── tests/                 # Test files
├── vercel.json            # Vercel config
└── README.md
```

## Configuration

### Timezone
Default: IST (Asia/Kolkata)
Modify in `.env` if needed.

### API Rate Limits
- NewsAPI: 100 requests/day (free)
- Alpha Vantage: 5 req/min, 500/day
- Finnhub: 60 req/min
- Financial Modeling Prep: 250 req/day

The aggregator is designed to stay within these limits with single daily execution.

## Monitoring

Check Vercel logs for daily runs:
```bash
vercel logs --follow
```

## Cost

Total monthly cost: **$0**

All services used have free tiers sufficient for daily execution.

## License

MIT
