import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/browser', import.meta.url));
const port = Number(process.env.PORT || 3000);
const mime = new Map([
  ['.html', 'text/html; charset=utf-8'], ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'], ['.png', 'image/png'], ['.ico', 'image/x-icon'],
  ['.webmanifest', 'application/manifest+json'], ['.json', 'application/json'],
  ['.svg', 'image/svg+xml'], ['.woff2', 'font/woff2'], ['.woff', 'font/woff'],
]);

const exists = async path => (await stat(path).catch(() => null))?.isFile();
const index = join(root, 'index.html');
if (!await exists(index)) throw new Error('Execute npm run build antes de iniciar o servidor.');

createServer(async (request, response) => {
  let path;
  try {
    path = decodeURIComponent(new URL(request.url || '/', 'http://localhost').pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }

  const candidate = resolve(root, '.' + path);
  if ((candidate !== root && !candidate.startsWith(root + sep)) || path.includes('\0') || path.includes('\\')) {
    response.writeHead(404).end();
    return;
  }
  const file = await exists(candidate) ? candidate : !extname(path) && !path.startsWith('/api') ? index : null;
  if (!file) {
    response.writeHead(404).end();
    return;
  }

  response.setHeader('Content-Type', mime.get(extname(file)) || 'application/octet-stream');
  response.setHeader('Cache-Control', /(?:index\.html|ngsw.*\.(?:js|json)|manifest\.webmanifest)$/.test(file) ? 'no-cache' : 'public, max-age=3600');
  if (request.method === 'HEAD') response.end();
  else createReadStream(file).pipe(response);
}).listen(port, () => process.stdout.write('Frontend disponível na porta ' + port + '\n'));
