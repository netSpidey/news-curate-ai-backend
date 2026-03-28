import { z } from 'zod';

export const generateImageBodySchema = z.object({
  articleId: z.string().min(1),
  headline: z.string().min(5),
  searchId: z.string().optional()
});

export const generatedImageSchema = z.object({
  id: z.string(),
  articleId: z.string(),
  searchId: z.string().nullable(),
  headline: z.string(),
  prompt: z.string(),
  imageUrl: z.string().url(),
  status: z.enum(['completed', 'fallback']),
  createdAt: z.string().datetime(),
  label: z.literal('AI-generated illustration based on headline')
});

export const generateImageResponseSchema = z.object({
  generatedImage: generatedImageSchema
});

export const apiErrorResponseSchema = z.object({
  message: z.string()
});
