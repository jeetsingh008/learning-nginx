// proxy.js
const net = require('net');
const path = require('path');
const fs = require('fs');
const { parseConfig } = require('./configParser');
const { parseRequest } = require('./parseRequest');
const { getMimeType } = require('./mimeTypes');

const config = parseConfig(path.join(__dirname, 'nginx-clone.conf'));
console.log('Loaded config:', JSON.stringify(config, null, 2));

// Round-robin index per upstream group, e.g. { backend: 0 }
const upstreamIndex = {};

function pickUpstream(groupName) {
  const servers = config.upstreams[groupName];
  if (!servers || servers.length === 0) return null;
  const index = upstreamIndex[groupName] || 0;
  upstreamIndex[groupName] = (index + 1) % servers.length;
  return servers[index];
}

function matchLocation(requestPath) {
  // Longest-prefix match, so "/api" beats "/" for an "/api/..." request
  const matches = config.locations.filter(loc => requestPath.startsWith(loc.path));
  matches.sort((a, b) => b.path.length - a.path.length);
  return matches[0];
}

const proxy = net.createServer((clientSocket) => {
  let clientBuffered = '';
  let busy = false;

  const forwardNextRequest = () => {
    if (busy) return;
    const headerEnd = clientBuffered.indexOf('\r\n\r\n');
    if (headerEnd === -1) return;

    const requestData = clientBuffered.slice(0, headerEnd + 4);
    clientBuffered = clientBuffered.slice(headerEnd + 4);
    busy = true;

    const request = parseRequest(requestData);
    const location = matchLocation(request.path);

    if (!location) {
      sendResponse(clientSocket, 404, 'text/plain', 'No matching location');
      busy = false;
      return;
    }

    if (location.proxyPass) {
      const target = pickUpstream(location.proxyPass);
      if (!target) {
        sendResponse(clientSocket, 502, 'text/plain', 'No upstream available');
        busy = false;
        return;
      }
      forwardToUpstream(target, requestData, clientSocket, () => {
        busy = false;
        forwardNextRequest();
      });
    } else if (location.root) {
      serveStatic(location.root, request, clientSocket);
      busy = false;
      forwardNextRequest();
    }
  };

  clientSocket.on('data', (chunk) => {
    clientBuffered += chunk.toString();
    forwardNextRequest();
  });

  clientSocket.on('error', (err) => console.error('Client socket error:', err.message));
});

function forwardToUpstream(target, requestData, clientSocket, onDone) {
  const upstreamSocket = net.connect(target.port, target.host, () => {
    upstreamSocket.write(requestData);
  });
  upstreamSocket.on('data', (chunk) => clientSocket.write(chunk));
  upstreamSocket.on('close', onDone);
  upstreamSocket.on('error', (err) => {
    console.error(`Upstream ${target.host}:${target.port} error:`, err.message);
    sendResponse(clientSocket, 502, 'text/plain', 'Bad Gateway');
    onDone();
  });
}

function serveStatic(root, request, socket) {
  const publicDir = path.resolve(__dirname, root);
  let requestedPath = request.path === '/' ? '/index.html' : request.path;
  const resolvedPath = path.resolve(path.join(publicDir, requestedPath));

  if (!resolvedPath.startsWith(publicDir)) return sendResponse(socket, 403, 'text/plain', 'Forbidden');

  fs.readFile(resolvedPath, (err, data) => {
    if (err) return sendResponse(socket, 404, 'text/plain', 'Not Found');
    sendResponse(socket, 200, getMimeType(resolvedPath), data);
  });
}

function sendResponse(socket, statusCode, contentType, body) {
  const statusText = { 200: 'OK', 403: 'Forbidden', 404: 'Not Found', 502: 'Bad Gateway' }[statusCode];
  const bodyBuffer = Buffer.isBuffer(body) ? body : Buffer.from(body);
  socket.write(`HTTP/1.1 ${statusCode} ${statusText}\r\nContent-Type: ${contentType}\r\nContent-Length: ${bodyBuffer.length}\r\n\r\n`);
  socket.write(bodyBuffer);
  socket.end();
}

proxy.listen(config.port, () => console.log(`Proxy listening on port ${config.port} (from config)...`));