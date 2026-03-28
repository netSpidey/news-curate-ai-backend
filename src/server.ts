import { env } from './config/env';
import { connectToMongo, disconnectMongo } from './db/mongo';
import { buildApp } from './app';

async function startServer() {
  await connectToMongo();

  const app = buildApp();

  const close = async () => {
    await app.close();
    await disconnectMongo();
    process.exit(0);
  };

  process.on('SIGINT', close);
  process.on('SIGTERM', close);

  await app.listen({
    port: env.PORT,
    host: '0.0.0.0'
  });
}

startServer().catch((error) => {
  // eslint-disable-next-line no-console
  console.error(error);
  process.exit(1);
});
