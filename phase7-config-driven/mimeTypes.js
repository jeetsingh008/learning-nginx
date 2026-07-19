const path = require('path');

const getMimeTypes = (filepath) => {
  const ext = path.extname(filepath);
  const types = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'application/javascript',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
  }
  return types[ext] || 'application/octet-stream';
}

module.exports = { getMimeTypes };