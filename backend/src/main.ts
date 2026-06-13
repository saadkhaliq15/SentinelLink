import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import * as express from 'express';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Increase JSON body size limit to support encrypted file uploads (up to 10MB)
  app.use(
    express.json({
      limit: '10mb',
    }),
  );
  app.use(
    express.urlencoded({
      limit: '10mb',
      extended: true,
    }),
  );

  // Enable CORS for frontend communication (allow all origins in dev)
  app.enableCors({
    origin: true, // Allow all origins in development
    credentials: true,
  });

  // Enable global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false, // Allow extra properties for now
      transform: true,
      transformOptions: {
        enableImplicitConversion: true,
      },
      exceptionFactory: (errors) => {
        return new ValidationPipe().createExceptionFactory()(errors);
      },
    }),
  );

  const port = process.env.PORT || 3001;
  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}`);
}
bootstrap();
