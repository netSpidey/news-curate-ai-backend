import OpenAI from 'openai';

import { env } from '../config/env';

const client = new OpenAI({
  apiKey: env.OPENAI_API_KEY
});

export class OpenAiImageService {
  async generateImage(prompt: string): Promise<string> {
    const response = await client.images.generate({
      model: env.OPENAI_IMAGE_MODEL,
      prompt,
      size: env.OPENAI_IMAGE_SIZE,
      quality: env.OPENAI_IMAGE_QUALITY
    });

    const imageData = response.data?.[0]?.b64_json;
    if (!imageData) {
      throw new Error('OpenAI did not return image data.');
    }

    return imageData;
  }
}

export const openAiImageService = new OpenAiImageService();
