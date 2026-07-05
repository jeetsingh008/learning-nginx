const net = require('net');
const fs = require('fs');
const path = require('path');
const {getMimeTypes} = require('./mimeTypes');
const {parseRequest} = require('./parseRequest');

const PUBLIC_DIR = path.join(__dirname, 'public');

const server = net.createServer((socket) => {
    let buffered = '';
  
    socket.on('data', (chunk) => {
      buffered += chunk.toString();
      if (!buffered.includes('\r\n\r\n')) return;
  
      const request = parseRequest(buffered);
      handleRequest(request, socket);
    });
  });

const handleRequest = (request, socket) => {
    let requestedPath = request.path === '/' ? '/index.html' : request.path;

    // Resolve to an absolute path, then verify it's still inside PUBLIC_DIR
    const filePath = path.join(PUBLIC_DIR, requestedPath);
    const resolvedPath = path.resolve(filePath);

    if (!resolvedPath.startsWith(PUBLIC_DIR)) {
        sendResponse(socket, 403, 'text/plain', 'Forbidden');
        return;
    }

    fs.readFile(resolvedPath, (err, data) => {
        if (err) {
          sendResponse(socket, 404, 'text/plain', 'Not Found');
          return;
        }
        const mimeType = getMimeTypes(resolvedPath);
        sendResponse(socket, 200, mimeType, data);
    });
}

function sendResponse(socket, statusCode, contentType, body) {
    const statusText = { 200: 'OK', 404: 'Not Found', 403: 'Forbidden' }[statusCode];
    const bodyBuffer = Buffer.isBuffer(body) ? body : Buffer.from(body);
  
    const headers =
      `HTTP/1.1 ${statusCode} ${statusText}\r\n` +
      `Content-Type: ${contentType}\r\n` +
      `Content-Length: ${bodyBuffer.length}\r\n` +
      `\r\n`;
  
    socket.write(headers);
    socket.write(bodyBuffer);
    socket.end();
  }
  
  server.listen(8080, () => {
    console.log('Listening on port 8080...');
  });