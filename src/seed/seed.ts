import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module.js';
import { SeedService } from './seed.service.js';

// jalankan: npm run seed
async function runSeed() {
  const app = await NestFactory.createApplicationContext(AppModule, { logger: ['log', 'warn', 'error'] });
  try {
    await app.get(SeedService).run();
  } finally {
    await app.close();
  }
}
await runSeed();