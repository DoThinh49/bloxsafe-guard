/**
 * Mini zero-dependency HTTP server for testing BloxSafe Guard safely at http://localhost:8787
 * Run: node demo/serve-demo.js
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = 8787;
const DEMO_DIR = __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png'
};

const server = http.createServer((req, res) => {
  const reqPath = (req.url || '/').split('?')[0];
  const fileName = reqPath === '/' ? 'test-discord.html' : reqPath.replace(/^\/+/, '');
  const fullPath = path.join(DEMO_DIR, path.basename(fileName));

  if (!fs.existsSync(fullPath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('404 Not Found');
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(fullPath).pipe(res);
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`BloxSafe Guard Demo Server đang chạy tại: http://localhost:${PORT}`);
  console.log('Mở đường dẫn trên bằng Chrome/Edge/Cốc Cốc (đã cài BloxSafe Guard) để test cả 3 lớp bảo vệ.');
  console.log('Nhấn Ctrl + C để dừng server.');
});
