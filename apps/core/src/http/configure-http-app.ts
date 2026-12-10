import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { HttpExceptionFilter } from './http-exception.filter';
import { HttpLoggingInterceptor } from './http-logging.interceptor';

export function configureHttpApp(app: INestApplication): void {
  app.use(helmet());
  app.use(cookieParser());
  app.enableCors({
    origin: process.env.CLIENT_URL || 'http://localhost:3000',
    credentials: true,
  });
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
    .setDescription('Authentication, users, profiles, posts, and media API.')
    .setVersion('4.0')
    .addCookieAuth('access_token')
    .build();
  SwaggerModule.setup('api', app, SwaggerModule.createDocument(app, config));
}
