import { VercelRequest, VercelResponse } from '@vercel/node';
import { handler } from '../../../src/index.js';

export default async (req: VercelRequest, res: VercelResponse) => {
  // Verify cron secret if set
  if (process.env.CRON_SECRET) {
    const secret = req.headers['x-vercel-cron-secret'];
    if (secret !== process.env.CRON_SECRET) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
  }

  try {
    const result = await handler();
    return res.status(result.statusCode).json(JSON.parse(result.body));
  } catch (error) {
    console.error('Cron execution error:', error);
    return res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
};
