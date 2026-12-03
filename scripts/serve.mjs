import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.xml': 'application/xml', '.png': 'image/png', '.ttf': 'font/ttf', '.woff2': 'font/woff2' };
export function serve(root, port) {
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      let p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
      if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
      if (!fs.existsSync(p)) { r.writeHead(404); return r.end('404'); }
      const t = TYPES[path.extname(p)] || 'application/octet-stream';
      r.writeHead(200, { 'content-type': t + (t.startsWith('text') ? ';charset=utf-8' : '') });
      fs.createReadStream(p).pipe(r);
    }).listen(port, () => ok(s));
  });
}
