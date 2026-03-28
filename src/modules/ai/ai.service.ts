import { ObjectId } from 'mongodb';

import { mongo } from '../../db/mongo';

export class AiImagesService {
  async createCompletedImage(input: {
    articleId: string;
    searchId?: string;
    headline: string;
    prompt: string;
    imageUrl: string;
    localPath: string;
    provider?: 'openai' | 'local-fallback';
    status?: 'completed' | 'fallback';
  }) {
    const now = new Date();
    const result = await mongo.generatedImages.insertOne({
      articleId: new ObjectId(input.articleId),
      searchId: input.searchId ? new ObjectId(input.searchId) : undefined,
      headline: input.headline,
      prompt: input.prompt,
      provider: input.provider ?? 'openai',
      imageUrl: input.imageUrl,
      localPath: input.localPath,
      status: input.status ?? 'completed',
      createdAt: now,
      updatedAt: now
    });

    return {
      id: result.insertedId.toHexString(),
      articleId: input.articleId,
      searchId: input.searchId ?? null,
      headline: input.headline,
      prompt: input.prompt,
      imageUrl: input.imageUrl,
      status: (input.status ?? 'completed') as 'completed' | 'fallback',
      createdAt: now.toISOString(),
      label: 'AI-generated illustration based on headline' as const
    };
  }

  async createFailedImageAttempt(input: {
    articleId: string;
    searchId?: string;
    headline: string;
    prompt: string;
    errorMessage: string;
  }): Promise<void> {
    const now = new Date();
    await mongo.generatedImages.insertOne({
      articleId: new ObjectId(input.articleId),
      searchId: input.searchId ? new ObjectId(input.searchId) : undefined,
      headline: input.headline,
      prompt: input.prompt,
      provider: 'openai',
      status: 'failed',
      errorMessage: input.errorMessage,
      createdAt: now,
      updatedAt: now
    });
  }
}

export const aiImagesService = new AiImagesService();
