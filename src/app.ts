import path from 'node:path';

import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import fastifyStatic from '@fastify/static';
import Fastify from 'fastify';
import {
  serializerCompiler,
  validatorCompiler
} from 'fastify-type-provider-zod';

import { env } from './config/env';
import { newsRoutes } from './modules/news/news.routes';
import { searchesRoutes } from './modules/searches/searches.routes';
import { aiRoutes } from './modules/ai/ai.routes';

export function buildApp() {
  const app = Fastify({
    logger: {
      transport:
        env.NODE_ENV === 'development'
          ? {
              target: 'pino-pretty',
              options: {
                translateTime: 'SYS:standard',
                ignore: 'pid,hostname'
              }
            }
          : undefined
    }
  });

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  app.register(cors, {
    origin: env.FRONTEND_ORIGIN
  });

  app.register(rateLimit, {
    max: 100,
    timeWindow: '1 minute'
  });

  app.register(fastifyStatic, {
    root: path.resolve(process.cwd(), 'uploads'),
    prefix: '/uploads/'
  });

  app.get('/health', async () => ({
    status: 'ok'
  }));

  app.register(newsRoutes);
  app.register(aiRoutes);
  app.register(searchesRoutes);

  app.setErrorHandler((error, request, reply) => {
    request.log.error(
      {
        err: error,
        url: request.url,
        method: request.method
      },
      'request_failed'
    );

    const statusCode = reply.statusCode >= 400 ? reply.statusCode : 500;
    reply.status(statusCode).send({
      message: error instanceof Error ? error.message : 'Unexpected server error.'
    });
  });

  return app;
}
