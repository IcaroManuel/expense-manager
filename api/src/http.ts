import { INestApplication } from '@nestjs/common';
import { type Application } from 'express';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';

export function configureHttp(app: INestApplication) {
  const express = app.getHttpAdapter().getInstance() as Application;
  express.set('trust proxy', 1);
  app.use(helmet());
  const origins = (process.env.CORS_ORIGINS || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim());
  app.enableCors({
    origin: origins,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  });
  app.use(cookieParser());
}
