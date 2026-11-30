import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const srcDir = path.join(root, 'plugins', 'feifei');
const distDir = path.join(root, 'dist-plugins', 'feifei');

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const src = path.join(from, entry.name);
    const dst = path.join(to, entry.name);
    if (entry.isDirectory()) {
      copyDir(src, dst);
    } else if (entry.isFile()) {
      fs.copyFileSync(src, dst);
    }
  }
}

function resolveCompanionsDir() {
  if (process.env.KUROCAT_COMPANIONS_DIR && process.env.KUROCAT_COMPANIONS_DIR.trim()) {
    return path.resolve(process.env.KUROCAT_COMPANIONS_DIR.trim());
  }
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', 'kuro-cat-pet', 'companions');
  }
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
    return path.join(appData, 'kuro-cat-pet', 'companions');
  }
  return path.join(os.homedir(), '.config', 'kuro-cat-pet', 'companions');
}

fs.mkdirSync(distDir, { recursive: true });
fs.copyFileSync(path.join(srcDir, 'manifest.json'), path.join(distDir, 'manifest.json'));
copyDir(path.join(srcDir, 'assets'), path.join(distDir, 'assets'));

const entryFile = path.join(distDir, 'renderer.mjs');
if (!fs.existsSync(entryFile)) {
  console.error(`[pack-feifei-plugin] Missing built entry: ${entryFile}`);
  process.exit(1);
}

console.log(`[pack-feifei-plugin] Packed plugin at ${distDir}`);

if (process.argv.includes('--install')) {
  const targetDir = path.join(resolveCompanionsDir(), 'feifei');
  copyDir(distDir, targetDir);
  console.log(`[pack-feifei-plugin] Installed plugin to ${targetDir}`);
}
