const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const port = Number(process.env.PORT || 8080);
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ttl': 'text/turtle; charset=utf-8'
};

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new RangeError(`Port HTTP invalide : ${process.env.PORT}`);
}

const server = http.createServer((request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' });
    response.end('Méthode non autorisée');
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://127.0.0.1').pathname);
  } catch (error) {
    response.writeHead(400);
    response.end('URL invalide');
    return;
  }

  const requestedFile = path.resolve(root, `.${pathname}`);
  if (requestedFile !== root && !requestedFile.startsWith(`${root}${path.sep}`)) {
    response.writeHead(403);
    response.end('Accès refusé');
    return;
  }
  const file = pathname.endsWith('/') ? path.join(requestedFile, 'index.html') : requestedFile;

  fs.stat(file, (statError, details) => {
    if (statError || !details.isFile()) {
      response.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      response.end('Fichier introuvable');
      return;
    }

    response.writeHead(200, {
      'Content-Length': details.size,
      'Content-Type': mimeTypes[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-store'
    });
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    fs.createReadStream(file)
      .on('error', (error) => {
        console.error(`Erreur de lecture ${file}:`, error);
        if (!response.headersSent) response.writeHead(500);
        response.end('Erreur de lecture du fichier');
      })
      .pipe(response);
  });
});

server.on('error', (error) => {
  console.error(`NOVA: impossible de démarrer le serveur sur le port ${port}: ${error.message}`);
  process.exitCode = 1;
});

server.listen(port, '127.0.0.1', () => {
  console.log(`NOVA: serveur prêt sur http://127.0.0.1:${port}/`);
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close((error) => {
      if (error) {
        console.error(`NOVA: erreur lors de l’arrêt: ${error.message}`);
        process.exitCode = 1;
        return;
      }
      console.log('NOVA: serveur arrêté');
    });
  });
}
