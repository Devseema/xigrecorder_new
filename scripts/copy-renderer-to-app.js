// scripts/copy-renderer-to-app.js
const fs = require('fs-extra');
const path = require('path');

const from = path.join(__dirname, '..', 'renderer', 'dist'); // Vite default
const to = path.join(__dirname, '..', 'renderer-build');

try {
  fs.removeSync(to);
  if (!fs.existsSync(from)) {
    console.error('Renderer build not found at', from);
    process.exit(1);
  }
  fs.copySync(from, to);
  console.log('Renderer built files copied to', to);
} catch (err) {
  console.error('Failed to copy renderer build:', err);
  process.exit(1);
}
