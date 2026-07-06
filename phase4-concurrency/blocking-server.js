const net = require('net');
const fs = require('fs');
const path = require('path');
const { parseRequest } = require('./parseRequest');
const { getMimeTypes } = require('./mimeTypes');

const PUBLIC_DIR = path.join(__dirname, 'public');

function blockFor(ms) {
    const end = Date.now() + ms;
    while(Date.now() < end) {};
}

const server = net.createServer((socket) => {
    let buffered = '';
  
    socket.on('data', (chunk) => {
      buffered += chunk.toString();
      if (!buffered.includes('\r\n\r\n')) return;
  
      const request = parseRequest(buffered);
      handleRequest(request, socket);
    });
});

function handleRequest(request, socket) {
    let requestedPath = request.path === '/' ? '/index.html' : request.path;
    const resolvedPath = path.resolve(path.join(PUBLIC_DIR, requestedPath));
    console.log("Trying to access:::::::::: ", resolvedPath);
    if (!resolvedPath.startsWith(PUBLIC_DIR)) {
      return sendResponse(socket, 403, 'text/plain', 'Forbidden');
    }
  
    blockFor(3000); // simulate 3 seconds of "slow processing" — this is the only real change
  
    // fs.readFileSync also blocks, compounding the problem
    try {
      const data = fs.readFileSync(resolvedPath);
      sendResponse(socket, 200, getMimeTypes  (resolvedPath), data);
    } catch(err) {
      console.log('readFileSync failed:', err.message);
      sendResponse(socket, 404, 'text/plain', 'Not Found');
    }
}

function sendResponse(socket, statusCode, contentType, body) {
    const statusText = { 200: 'OK', 404: 'Not Found', 403: 'Forbidden' }[statusCode];
    const bodyBuffer = Buffer.isBuffer(body) ? body : Buffer.from(body);
    socket.write(
      `HTTP/1.1 ${statusCode} ${statusText}\r\nContent-Type: ${contentType}\r\nContent-Length: ${bodyBuffer.length}\r\n\r\n`
    );
    socket.write(bodyBuffer);
    socket.end();
}
  
server.listen(8080, () => console.log('Blocking server on port 8080...'));