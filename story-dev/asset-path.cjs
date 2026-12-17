const path = require('node:path');

module.exports = function assetPath(root, address) {
  const url = new URL(address);
  if (url.origin !== 'null' && url.origin !== 'leaf://game') return null;
  if (url.protocol !== 'leaf:' || url.host !== 'game' || url.username || url.password) return null;
  const name = decodeURIComponent(url.pathname);
  if (/[\\:\x00]/.test(name) || name.split('/').includes('..')) return null;
  return path.join(root, name === '/' ? 'index.html' : name.slice(1));
};
