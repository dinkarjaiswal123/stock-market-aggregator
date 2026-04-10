# Deployment Guide

Complete guide to deploying the Stock Market News Aggregator on Vercel.

## Prerequisites

1. **Node.js 18+** - Download from https://nodejs.org/
2. **Vercel Account** - Sign up at https://vercel.com/
3. **Git** - Already initialized
4. **API Keys** - Obtain from:
   - **NewsAPI**: https://newsapi.org/ (free: 100 req/day)
   - **Alpha Vantage**: https://www.alphavantage.co/ (free: 5 req/min)
   - **Finnhub**: https://finnhub.io/ (free: 60 req/min)
   - **Financial Modeling Prep**: https://financialmodelingprep.com/ (free: 250 req/day)

5. **Google Cloud Service Account**:
   - Go to https://console.cloud.google.com/
   - Create a new project
   - Enable "Google Sheets API" and "Google Drive API"
   - Create a Service Account with JSON key
   - Extract the following:
     - `client_email` → `GOOGLE_SERVICE_ACCOUNT_EMAIL`
     - `private_key` → `GOOGLE_PRIVATE_KEY`

## Step 1: Local Setup

```bash
# Install dependencies
npm install

# Create .env file
cp .env.example .env

# Edit .env and add your API keys
```

### .env Configuration

```bash
# News APIs
NEWSAPI_KEY=your_newsapi_key_here
NEWSDATA_KEY=your_newsdata_key_here

# Market Data APIs
ALPHA_VANTAGE_KEY=your_alpha_vantage_key_here
FINNHUB_KEY=your_finnhub_key_here
FINANCIAL_MODELING_PREP_KEY=your_financial_modeling_prep_key_here

# Google Sheets
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-service-account@your-project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
GOOGLE_DRIVE_FOLDER_ID=your_google_drive_folder_id
```

## Step 2: Google Sheets Setup

1. Create a Google Drive folder where daily sheets will be stored
   - Go to https://drive.google.com/
   - Create a folder named "Stock Market Reports"
   - Copy the folder ID from the URL: `https://drive.google.com/drive/folders/{FOLDER_ID}`

2. Configure the service account:
   - Copy the service account email from Google Cloud Console
   - Right-click the folder > Share
   - Paste the service account email
   - Give "Editor" permissions
   - Click Share (don't send notification)

## Step 3: Build & Test Locally

```bash
# Build TypeScript
npm run build

# Test the aggregator (optional)
npm start
```

## Step 4: Deploy to Vercel

### Option A: Using Vercel CLI

```bash
# Install Vercel CLI
npm install -g vercel

# Login to Vercel
vercel login

# Deploy
vercel --prod

# Follow the prompts:
# - Link to existing project or create new
# - Set project name: "stock-market-aggregator"
# - Set environment variables when prompted
```

### Option B: Using GitHub

1. Push to GitHub:
```bash
git remote add origin https://github.com/your-username/stock-market-aggregator.git
git push -u origin main
```

2. Go to https://vercel.com/new
3. Import the GitHub repository
4. Set environment variables in the "Environment Variables" section
5. Click Deploy

## Step 5: Configure Environment Variables in Vercel

In your Vercel project settings:
1. Go to Settings → Environment Variables
2. Add all variables from your `.env` file
3. Make them available for production

**Important**: When adding `GOOGLE_PRIVATE_KEY`, ensure you preserve the newline characters:
- Replace `\n` with actual line breaks OR
- Use the escaped version: `-----BEGIN PRIVATE KEY-----\nMIIEvQIBADANB...`

## Step 6: Verify Cron Configuration

Check that `vercel.json` is correct:
```json
{
  "crons": [
    {
      "path": "/api/cron/news-aggregator",
      "schedule": "0 3:30 * * *"
    }
  ]
}
```

**Schedule Explanation**:
- `0` = minute 0
- `3:30` = 3:30 AM UTC (9:00 AM IST)
- `*` = every day

To change the time, modify the schedule. Common examples:
- `0 9 * * *` = 9:00 AM UTC
- `0 18 * * *` = 6:00 PM UTC
- `30 8 * * *` = 8:30 AM UTC

## Step 7: Monitor Execution

### View Logs in Vercel Dashboard

1. Go to https://vercel.com/dashboard
2. Select your project
3. Go to "Deployments" → "Functions"
4. Check the cron execution logs

### Manual Test

To manually test the cron before waiting for 9 AM:

```bash
# Create a test endpoint (optional)
curl https://your-project.vercel.app/api/cron/news-aggregator
```

## Troubleshooting

### "API Key Invalid" Error
- Verify API key is correct in environment variables
- Check API key hasn't exceeded daily limits
- Some APIs take time to activate (wait 5-10 minutes)

### "Google Sheets API Error"
- Verify service account email has access to the folder
- Check that APIs are enabled in Google Cloud Console
- Ensure `GOOGLE_PRIVATE_KEY` has correct newline formatting

### "Rate Limit Exceeded"
- Alpha Vantage: 5 requests per minute (built-in delay)
- NewsAPI: 100 requests per day (sufficient for daily run)
- If rate limited, upgrade to paid tier or reduce request volume

### "No Articles Found"
- Verify NewsAPI key is active
- Check keyword queries are returning results
- Try a broader search term

### Cron Not Running
- Check vercel.json is in root directory
- Verify schedule is in correct cron format
- Check that project is deployed (not just built locally)
- Wait 24 hours - new cron jobs take time to activate

## Production Checklist

- [ ] All API keys obtained and verified working
- [ ] Google Drive folder created and shared
- [ ] Environment variables configured in Vercel
- [ ] Project deployed and accessible
- [ ] Cron execution verified in logs
- [ ] First manual test successful
- [ ] Sheet created and formatted correctly
- [ ] Share settings allow viewing the generated sheets

## Next Steps

Once deployed:

1. **Monitor first week**: Check logs daily to ensure consistent execution
2. **Verify quality**: Review generated sheets for accuracy
3. **Adjust filters**: If news is too broad/narrow, modify keywords in `newsProcessor.ts`
4. **Add alerts** (optional): Set up email notifications when sheet is created
5. **Scale** (optional): Upgrade to paid API tiers for more detailed data

## Support

For issues:
1. Check Vercel logs for error messages
2. Review environment variables are set correctly
3. Verify API keys are still active
4. Test APIs manually using Postman or curl
5. Check Google Cloud Console for service account permissions

## Cost Monitoring

Monitor your API usage:
- **NewsAPI**: https://newsapi.org/account/usage
- **Alpha Vantage**: No dashboard (5 req/min limit)
- **Finnhub**: https://finnhub.io/dashboard/usage
- **Financial Modeling Prep**: No dashboard (250 req/day limit)
- **Vercel**: Free tier sufficient for this use case
- **Google Sheets API**: Free tier sufficient

**Current monthly cost: $0** (all free tiers used)

## Rollback

If deployment causes issues:

```bash
# Rollback to previous deployment
vercel rollback

# Or from Vercel Dashboard:
# 1. Go to Deployments
# 2. Right-click on previous deployment
# 3. Click "Promote to Production"
```
