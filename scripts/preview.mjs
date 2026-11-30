import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../public/', import.meta.url));
const configuration = await readFile(resolve(root, '_headers'), 'utf8');
const rules = [];
for (const line of configuration.split('\n')) {
  if (line.startsWith('/')) rules.push({ path: line.trim(), headers: {} });
  else if (line.startsWith('  ')) {
    const split = line.indexOf(':');
    rules.at(-1).headers[line.slice(0, split).trim()] = line.slice(split + 1).trim();
  }
}
const types = {
  '.html': 'text/html', '.css': 'text/css', '.mjs': 'text/javascript', '.js': 'text/javascript',
  '.wasm': 'application/wasm', '.gz': 'application/octet-stream', '.txt': 'text/plain', '.webp': 'image/webp',
};

createServer(async (request, response) => {
  let headers = {};
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    headers = Object.assign({}, ...rules.filter(rule => rule.path === '/*' || rule.path === pathname).map(rule => rule.headers));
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
    response.writeHead(200, { ...headers, 'Content-Type': type });
    response.end(request.method === 'HEAD' ? undefined : body);
  } catch {
    response.writeHead(404, headers).end('Page not found');
  }
}).listen(Number(process.env.PORT ?? 3000), '0.0.0.0', () => {
  process.stdout.write('Home Network Audit preview is running.\n');
});
