import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const origin = process.env.CORS_ORIGIN ?? 'http://localhost:3848';
  app.enableCors({
    origin: origin.split(',').map((v) => v.trim()),
    credentials: true,
  });
  app.setGlobalPrefix('api');
  const port = Number(process.env.API_PORT ?? 3847);
  await app.listen(port);
  console.log(`UCM API listening on http://localhost:${port}`);
}
bootstrap();
