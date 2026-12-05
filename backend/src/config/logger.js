// backend/src/config/logger.js
import util from 'util';

const isProd = process.env.NODE_ENV === 'production';

// Colors for local development (ignored in production)
const colors = {
  info: '\x1b[36m',  // Cyan
  warn: '\x1b[33m',  // Yellow
  error: '\x1b[31m', // Red
  debug: '\x1b[90m', // Gray
  reset: '\x1b[0m',
};

// Fields we NEVER want to log (passwords, tokens, etc.)
const SENSITIVE_FIELDS = ['password', 'passwordHash', 'token', 'refreshToken', 'accessToken', 'authorization', 'cookie'];

const redact = (obj) => {
  if (!obj || typeof obj !== 'object') return obj;
  const copy = Array.isArray(obj) ? [...obj] : { ...obj };
  
  for (const key in copy) {
    if (SENSITIVE_FIELDS.some(field => key.toLowerCase().includes(field.toLowerCase()))) {
      copy[key] = '[REDACTED]';
    } else if (typeof copy[key] === 'object') {
      copy[key] = redact(copy[key]);
    }
  }
  return copy;
};

const formatLog = (level, message, meta) => {
  const timestamp = new Date().toISOString();
  const color = isProd ? '' : colors[level] || '';
  const reset = isProd ? '' : colors.reset;

  let output = `${color}[${timestamp}] [${level.toUpperCase()}] ${message}${reset}`;

  if (meta) {
    try {
      // Safe stringify (handles circular references)
      const safeMeta = redact(meta);
      const metaString = util.inspect(safeMeta, { depth: 4, colors: !isProd, compact: true });
      output += ` ${metaString}`;
    } catch (err) {
      output += ` [Failed to stringify meta: ${err.message}]`;
    }
  }
  return output;
};

export const logger = {
  info: (message, meta) => console.log(formatLog('info', message, meta)),
  warn: (message, meta) => console.warn(formatLog('warn', message, meta)),
  error: (message, meta) => console.error(formatLog('error', message, meta)),
  debug: (message, meta) => {
    if (!isProd) {
      console.log(formatLog('debug', message, meta));
    }
  },
};
