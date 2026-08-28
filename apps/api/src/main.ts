// Must be the first import: the Prisma CLI (migrate/generate) auto-loads
// .env on its own, but the running app never did — everything here reads
// process.env directly (auth.config.ts, PrismaService's implicit datasource
// URL), so without this, `npm run dev` throws
// PrismaClientInitializationError unless every var happens to already be
// exported in the shell. dotenv never overwrites a var that is already set,
// so this is a no-op in every environment (CI, Testcontainers) that sets its
// own env vars and has no .env file.
import 'dotenv/config';
import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { FastifyAdapter, NestFastifyApplication } from '@nestjs/platform-fastify';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';

export async function buildApp(): Promise<NestFastifyApplication> {
  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter(),
  );

  app.setGlobalPrefix('api/v1');
  // apps/web calls this API directly from the browser (lib/api.ts) — without
  // this, every fetch from a different origin/port is blocked by the browser
  // before the response body is ever read, regardless of what the server sent.
  app.enableCors({
    origin: (process.env.CORS_ORIGIN ?? 'http://localhost:3000').split(','),
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  const swaggerConfig = new DocumentBuilder()
    .setTitle('rentme API')
    .setDescription('rentme backend API')
    .setVersion('0.0.0')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  return app;
}

async function bootstrap(): Promise<void> {
  const app = await buildApp();
  const port = Number(process.env.PORT ?? 3001);
  await app.listen(port, '0.0.0.0');
}

if (require.main === module) {
  bootstrap();
}
