// configParser.js
const fs = require('fs');

function parseConfig(filePath) {
  const raw = fs.readFileSync(filePath, 'utf-8');
  const lines = raw.split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('#'));

  const config = {
    port: 8080,
    upstreams: {},    // { backend: [{host, port}, ...] }
    locations: [],    // [{ path, root }] or [{ path, proxyPass }]
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    if (line.startsWith('port ')) {
      config.port = parseInt(line.split(' ')[1]);
      i++;
      continue;
    }

    if (line.startsWith('upstream ')) {
      const name = line.split(' ')[1]; // "backend" from "upstream backend {"
      const servers = [];
      i++; // move past the "upstream backend {" line

      while (lines[i] !== '}') {
        // line looks like: "server 127.0.0.1:9090"
        const [, address] = lines[i].split(' ');
        const [host, port] = address.split(':');
        servers.push({ host, port: parseInt(port) });
        i++;
      }
      config.upstreams[name] = servers;
      i++; // move past the closing "}"
      continue;
    }

    if (line.startsWith('location ')) {
      const locPath = line.split(' ')[1]; // "/" or "/api"
      const block = {};
      i++; // move past "location / {"

      while (lines[i] !== '}') {
        const [key, value] = lines[i].split(' ');
        if (key === 'root') block.root = value;
        if (key === 'proxy_pass') block.proxyPass = value;
        i++;
      }
      config.locations.push({ path: locPath, ...block });
      i++; // move past closing "}"
      continue;
    }

    i++; // skip anything unrecognized
  }

  return config;
}

module.exports = { parseConfig };