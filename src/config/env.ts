import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  FRONTEND_ORIGIN: z.string().url().default('http://localhost:5173'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  NEWS_API_KEY: z.string().min(1, 'NEWS_API_KEY is required'),
  NEWS_API_BASE_URL: z.string().url().default('https://newsapi.org/v2'),
  OPENAI_API_KEY: z.string().min(1, 'OPENAI_API_KEY is required'),
  OPENAI_IMAGE_MODEL: z.string().default('gpt-image-1'),
  OPENAI_IMAGE_SIZE: z.enum(['1024x1024', '1536x1024', '1024x1536']).default('1024x1024'),
  OPENAI_IMAGE_QUALITY: z.enum(['low', 'medium', 'high']).default('low'),
  OPENAI_SUMMARY_MODEL: z.string().default('gpt-4.1')
});

export const env = envSchema.parse(process.env);
