import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { HttpExceptionFilter } from './http-exception.filter';
import { HttpLoggingInterceptor } from './http-logging.interceptor';

export function configureHttpApp(app: INestApplication): void {
  app.use(helmet());
  app.enableCors({ origin: process.env.CLIENT_URL || 'http://localhost:3000' });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new HttpExceptionFilter());
  app.useGlobalInterceptors(new HttpLoggingInterceptor());

  const config = new DocumentBuilder()
    .setTitle('Innogram Core API')
    .setDescription('Foundation endpoints for users, profiles, and posts.')
    .setVersion('2.3')
    .build();
  SwaggerModule.setup('api', app, SwaggerModule.createDocument(app, config));
}
