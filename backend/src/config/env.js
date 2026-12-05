// backend/src/config/env.js
import 'dotenv/config';
import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(5000),
  
  // ✅ Accept pooled & direct postgres URLs (Supabase/Neon/Railway)
  DATABASE_URL: z.string().startsWith('postgres', {
    message: 'DATABASE_URL must start with "postgresql://" or "postgres://"',
  }),
  
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  JWT_ACCESS_EXPIRES: z.string().default('15m'),
  JWT_REFRESH_EXPIRES: z.string().default('7d'),
  
  // ✅ CLIENT_URL must be valid, and HTTPS in production
  CLIENT_URL: z.string().url(),
  
  // ✅ Paystack keys — check format
  PAYSTACK_SECRET_KEY: z.string().startsWith('sk_', {
    message: 'PAYSTACK_SECRET_KEY must start with "sk_test_" or "sk_live_"',
  }),
  PAYSTACK_WEBHOOK_SECRET: z.string().min(1),
  
  STORAGE_DRIVER: z.enum(['local', 's3', 'cloudinary']).default('local'),
  STORAGE_BUCKET: z.string().optional(),
  STORAGE_KEY: z.string().optional(),
  STORAGE_SECRET: z.string().optional(),
  
  EMAIL_HOST: z.string().optional(),
  EMAIL_USER: z.string().optional(),
  EMAIL_PASS: z.string().optional(),
}).superRefine((data, ctx) => {
  // 🚨 Production-only checks
  if (data.NODE_ENV === 'production') {
    // Force HTTPS for frontend
    if (!data.CLIENT_URL.startsWith('https://')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CLIENT_URL'],
        message: 'CLIENT_URL must use HTTPS in production',
      });
    }
    
    // Prevent shipping test keys to production
    if (data.PAYSTACK_SECRET_KEY.startsWith('sk_test_')) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['PAYSTACK_SECRET_KEY'],
        message: 'PAYSTACK_SECRET_KEY is a TEST key. Use sk_live_ in production.',
      });
    }
    
    // Prevent using local storage in production
    if (data.STORAGE_DRIVER === 'local') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['STORAGE_DRIVER'],
        message: 'STORAGE_DRIVER must be s3 or cloudinary in production (local files disappear on deploy)',
      });
    }
  }
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('\n❌ Invalid environment configuration:\n');
  
  const errors = parsed.error.flatten().fieldErrors;
  for (const [field, messages] of Object.entries(errors)) {
    console.error(`   ${field}:`);
    messages.forEach((msg) => console.error(`     → ${msg}`));
  }
  
  console.error('\nCheck your .env file and try again.\n');
  process.exit(1);
}

export const env = parsed.data;
