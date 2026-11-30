import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as viteBuild } from 'vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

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

function findPluginEntry(pluginDir) {
  const candidates = [
    path.join(pluginDir, 'src', 'index.ts'),
    path.join(pluginDir, 'src', 'index.js'),
    path.join(pluginDir, 'index.ts'),
    path.join(pluginDir, 'index.js'),
  ];
  for (const file of candidates) {
    if (fs.existsSync(file)) return file;
  }
  return null;
}

async function main() {
  const rawArgs = process.argv.slice(2);
  const install = rawArgs.includes('--install');
  const positional = rawArgs.filter((a) => !a.startsWith('--'));
  const pluginArg = positional[0];

  if (!pluginArg) {
    console.error('Usage: node scripts/build-plugin.mjs <plugin-dir-name> [--install]');
    console.error('Example: npm run build:plugin -- template');
    console.error('         npm run install:plugin -- my-hero');
    process.exit(1);
  }

  const pluginDir = path.isAbsolute(pluginArg)
    ? pluginArg
    : path.resolve(root, 'plugins', pluginArg);
  const manifestPath = path.join(pluginDir, 'manifest.json');

  if (!fs.existsSync(manifestPath)) {
    console.error(`[build-plugin] Missing manifest.json at ${manifestPath}`);
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const pluginId = String(manifest.id || '').trim();
  if (!/^[a-z0-9][a-z0-9_-]{0,35}$/.test(pluginId)) {
    console.error(`[build-plugin] Invalid manifest.id "${pluginId}"`);
    process.exit(1);
  }

  const entryPath = findPluginEntry(pluginDir);
  if (!entryPath) {
    console.error(`[build-plugin] No entry found in ${pluginDir} (expected src/index.ts or index.ts)`);
    process.exit(1);
  }

  const outFileName = path.basename(String(manifest.entry || 'renderer.mjs'));
  const distDir = path.join(root, 'dist-plugins', pluginId);

  await viteBuild({
    configFile: false,
    root,
    clearScreen: false,
    build: {
      outDir: distDir,
      emptyOutDir: true,
      target: ['safari13', 'chrome90'],
      lib: {
        entry: entryPath,
        formats: ['es'],
        fileName: () => outFileName,
      },
      rollupOptions: {
        output: {
          inlineDynamicImports: true,
        },
      },
    },
  });

  fs.copyFileSync(manifestPath, path.join(distDir, 'manifest.json'));
  const assetsDir = path.join(pluginDir, 'assets');
  if (fs.existsSync(assetsDir) && fs.statSync(assetsDir).isDirectory()) {
    copyDir(assetsDir, path.join(distDir, 'assets'));
  }

  console.log(`[build-plugin] Packed "${pluginId}" -> ${distDir}`);

  if (install) {
    const targetDir = path.join(resolveCompanionsDir(), pluginId);
    copyDir(distDir, targetDir);
    console.log(`[build-plugin] Installed "${pluginId}" -> ${targetDir}`);
  }
}

main().catch((err) => {
  console.error('[build-plugin] Build failed:', err);
  process.exit(1);
});
