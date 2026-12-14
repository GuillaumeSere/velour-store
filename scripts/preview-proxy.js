// Forwards the preview gateway port (5432) to the Next.js app on 127.0.0.1:3000.
// The preview target encoded in this workspace's URL points at 5432, so this keeps
// the live preview working while the app itself runs on 3000 (and Postgres on 5433).
const http = require('http');
const net = require('net');

const LISTEN = parseInt(process.env.PROXY_PORT || '5432', 10);
const TARGET_HOST = '127.0.0.1';
const TARGET_PORT = parseInt(process.env.PROXY_TARGET_PORT || '3000', 10);

const server = http.createServer((req, res) => {
  const proxy = http.request(
    {
      host: TARGET_HOST,
      port: TARGET_PORT,
      method: req.method,
      path: req.url,
      headers: { ...req.headers, host: `${TARGET_HOST}:${TARGET_PORT}` },
    },
    (upstream) => {
      res.writeHead(upstream.statusCode || 502, upstream.headers);
      upstream.pipe(res);
    },
  );
  proxy.on('error', (err) => {
    if (!res.headersSent) res.writeHead(502, { 'content-type': 'text/plain' });
    res.end('Upstream unavailable: ' + err.message);
  });
  req.pipe(proxy);
});

// Pass-through for WebSocket / HMR upgrade requests.
server.on('upgrade', (req, socket, head) => {
  const upstream = net.connect(TARGET_PORT, TARGET_HOST, () => {
    let raw = `${req.method} ${req.url} HTTP/1.1\r\n`;
    for (const [k, v] of Object.entries(req.headers)) raw += `${k}: ${v}\r\n`;
    raw += '\r\n';
    upstream.write(raw);
    if (head && head.length) upstream.write(head);
    socket.pipe(upstream).pipe(socket);
  });
  upstream.on('error', () => socket.destroy());
  socket.on('error', () => upstream.destroy());
});

server.listen(LISTEN, '0.0.0.0', () => {
  console.log(`proxy: 0.0.0.0:${LISTEN} -> ${TARGET_HOST}:${TARGET_PORT}`);
});
