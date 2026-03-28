import { FastifyInstance } from 'fastify';
import { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';

import { searchHistoryResponseSchema } from './searches.schema';
import { searchesService } from './searches.service';

export async function searchesRoutes(app: FastifyInstance): Promise<void> {
  app.withTypeProvider<ZodTypeProvider>().route({
    method: 'GET',
    url: '/api/searches',
    schema: {
      tags: ['searches'],
      querystring: z.object({
        limit: z.coerce.number().int().min(1).max(20).default(10)
      }),
      response: {
        200: searchHistoryResponseSchema
      }
    },
    handler: async (request) => {
      const query = request.query as { limit: number };
      const searches = await searchesService.listRecent(query.limit);
      return { searches };
    }
  });
}
