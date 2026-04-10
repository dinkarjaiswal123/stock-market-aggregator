export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const currentLevel = (process.env.LOG_LEVEL as LogLevel) || 'info';
const currentLevelValue = LOG_LEVELS[currentLevel];

const formatTimestamp = (): string => {
  return new Date().toISOString();
};

const shouldLog = (level: LogLevel): boolean => {
  return LOG_LEVELS[level] >= currentLevelValue;
};

export const logger = {
  debug: (message: string, data?: any) => {
    if (shouldLog('debug')) {
      console.log(`[${formatTimestamp()}] [DEBUG] ${message}`, data || '');
    }
  },
  info: (message: string, data?: any) => {
    if (shouldLog('info')) {
      console.log(`[${formatTimestamp()}] [INFO] ${message}`, data || '');
    }
  },
  warn: (message: string, data?: any) => {
    if (shouldLog('warn')) {
      console.warn(`[${formatTimestamp()}] [WARN] ${message}`, data || '');
    }
  },
  error: (message: string, error?: any) => {
    if (shouldLog('error')) {
      console.error(`[${formatTimestamp()}] [ERROR] ${message}`, error || '');
    }
  },
};
