import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';

import { buildIllustrationPrompt } from '../../utils/openai-prompts';
import { createFallbackIllustration } from '../../utils/fallback-image';
import { saveBase64PngImage } from '../../utils/storage';
import { articlesService } from '../articles/articles.service';
import { aiImagesService } from './ai.service';
import {
  apiErrorResponseSchema,
  generateImageBodySchema,
  generateImageResponseSchema
} from './ai.schema';
import { openAiImageService } from '../../services/openai-image.service';

export async function aiRoutes(app: FastifyInstance): Promise<void> {
  app.withTypeProvider<ZodTypeProvider>().route({
    method: 'POST',
    url: '/api/images/generate-from-headline',
    schema: {
      tags: ['ai'],
      body: generateImageBodySchema,
      response: {
        200: generateImageResponseSchema,
        404: apiErrorResponseSchema,
        502: apiErrorResponseSchema
      }
    },
    handler: async (request, reply) => {
      const body = request.body as import('zod').infer<typeof generateImageBodySchema>;
      const article = await articlesService.findById(body.articleId);
      if (!article) {
        return reply.code(404).send({
          message: 'Article not found.'
        });
      }

      const prompt = buildIllustrationPrompt(body.headline);

      try {
        const base64Image = await openAiImageService.generateImage(prompt);
        const storedFile = await saveBase64PngImage(base64Image);
        const origin = `${request.protocol}://${request.headers.host}`;

        const generatedImage = await aiImagesService.createCompletedImage({
          articleId: body.articleId,
          searchId: body.searchId,
          headline: body.headline,
          prompt,
          imageUrl: `${origin}${storedFile.publicUrl}`,
          localPath: storedFile.absolutePath
        });

        return { generatedImage };
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Image generation failed.';

        await aiImagesService.createFailedImageAttempt({
          articleId: body.articleId,
          searchId: body.searchId,
          headline: body.headline,
          prompt,
          errorMessage: message
        });

        const fallbackFile = await createFallbackIllustration(body.headline);
        const origin = `${request.protocol}://${request.headers.host}`;
        const generatedImage = await aiImagesService.createCompletedImage({
          articleId: body.articleId,
          searchId: body.searchId,
          headline: body.headline,
          prompt,
          imageUrl: `${origin}${fallbackFile.publicUrl}`,
          localPath: fallbackFile.absolutePath,
          provider: 'local-fallback',
          status: 'fallback'
        });

        return reply.code(200).send({
          generatedImage
        });
      }
    }
  });
}
