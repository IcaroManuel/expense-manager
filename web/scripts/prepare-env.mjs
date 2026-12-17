import { writeFile } from 'node:fs/promises';

function configuredBackend() {
  const raw = process.env.NG_APP_BACKEND_URL || process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:3333';
  const url = new URL(raw);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new Error('Configure NG_APP_BACKEND_URL com a URL HTTP(S) da API.');
  }
  return url.href.replace(/\/+$/, '');
}

const backend = process.argv.includes('--vercel') ? '' : configuredBackend();
await writeFile(
  new URL('../src/app/backend-url.generated.ts', import.meta.url),
  'export const BACKEND_URL = ' + JSON.stringify(backend) + ';\n',
);
