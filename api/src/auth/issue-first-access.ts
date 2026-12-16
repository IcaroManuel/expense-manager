import 'dotenv/config';
import { BadRequestException } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { AuthService } from './auth.service';

async function main() {
  const email = process.argv[2];
  if (
    !email ||
    !process.env.JWT_SECRET ||
    !process.env.APP_PUBLIC_URL ||
    !process.env.DATABASE_URL
  ) {
    throw new BadRequestException(
      'Informe o e-mail e configure JWT_SECRET, DATABASE_URL e APP_PUBLIC_URL.',
    );
  }

  const url = new URL('/auth-callback', process.env.APP_PUBLIC_URL);
  if (
    url.protocol !== 'https:' &&
    !(
      url.protocol === 'http:' &&
      ['localhost', '127.0.0.1'].includes(url.hostname)
    )
  ) {
    throw new BadRequestException('APP_PUBLIC_URL deve usar HTTPS.');
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
    abortOnError: false,
  });
  try {
    const token = await app.get(AuthService).issueFirstAccess(email);
    url.hash = new URLSearchParams({ token }).toString();
    process.stdout.write(url.href + '\n');
  } finally {
    await app.close();
  }
}

void main().catch((error: unknown) => {
  console.error(
    error instanceof BadRequestException
      ? error.message
      : 'Não foi possível emitir o link de primeiro acesso.',
  );
  process.exitCode = 1;
});
