import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const configuration = await readFile(resolve(root, '_headers'), 'utf8');
const headers = Object.fromEntries(configuration.split('\n').filter(line => line.startsWith('  ')).map(line => {
  const split = line.indexOf(':');
  return [line.slice(0, split).trim(), line.slice(split + 1).trim()];
}));
const types = { '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript' };

createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    const type = types[extname(file)];
    if (!['GET', 'HEAD'].includes(request.method)) {
      response.writeHead(405, { ...headers, Allow: 'GET, HEAD' }).end();
      return;
    }
    if (!file.startsWith(resolve(root) + sep) || !type) {
      response.writeHead(404, headers).end('Page not found');
      return;
    }
    const body = await readFile(file);
    response.writeHead(200, { ...headers, 'Content-Type': type + '; charset=utf-8' });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(404, headers).end('Page not found');
  }
}).listen(Number(process.env.PORT ?? 3000), '0.0.0.0', () => {
  process.stdout.write('Home Network Audit preview is running.\n');
});
