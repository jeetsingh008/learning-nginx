// backendA.js  (copy this pattern for B and C, changing PORT and LABEL)
const net = require('net');
const fs = require('fs');
const path = require('path');
const { parseRequest } = require('./parseRequest');
const { getMimeTypes } = require('./mimeTypes');

const PORT = 9092;
const LABEL = 'Server C';
const PUBLIC_DIR = path.join(__dirname, 'public');

const server = net.createServer((socket) => {
  let buffered = '';
  socket.on('data', (chunk) => {
    buffered += chunk.toString();
    if (!buffered.includes('\r\n\r\n')) return;
    handleRequest(parseRequest(buffered), socket);
  }); 
});

function handleRequest(request, socket) {
  let requestedPath = request.path === '/' ? '/index.html' : request.path;
  const resolvedPath = path.resolve(path.join(PUBLIC_DIR, requestedPath));
  if (!resolvedPath.startsWith(PUBLIC_DIR)) return sendResponse(socket, 403, 'text/plain', 'Forbidden');

  fs.readFile(resolvedPath, (err, data) => {
    if (err) return sendResponse(socket, 404, 'text/plain', 'Not Found');
    sendResponse(socket, 200, getMimeTypes(resolvedPath), data);
  });
}

function sendResponse(socket, statusCode, contentType, body) {
  const statusText = { 200: 'OK', 404: 'Not Found', 403: 'Forbidden' }[statusCode];
  const bodyBuffer = Buffer.isBuffer(body) ? body : Buffer.from(body);
  // Custom header so you can SEE which backend actually served the request
  socket.write(
    `HTTP/1.1 ${statusCode} ${statusText}\r\nContent-Type: ${contentType}\r\nContent-Length: ${bodyBuffer.length}\r\nX-Served-By: ${LABEL}\r\n\r\n`
  );
  socket.write(bodyBuffer);
  socket.end();
}

server.listen(PORT, () => console.log(`${LABEL} listening on port ${PORT}...`));