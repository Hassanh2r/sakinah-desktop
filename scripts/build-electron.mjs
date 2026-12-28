import esbuild from 'esbuild';
import path from 'path';
import fs from 'fs';

const rootDir = process.cwd();
const outDir = path.join(rootDir, 'dist-electron');

fs.mkdirSync(path.join(outDir, 'main'), { recursive: true });
fs.mkdirSync(path.join(outDir, 'preload'), { recursive: true });

const common = {
  bundle: true,
  platform: 'node',
  target: 'node20',
  format: 'cjs',
  sourcemap: true,
  external: ['electron', 'sql.js'],
  alias: {
    '@shared': path.join(rootDir, 'src/shared'),
    '@main': path.join(rootDir, 'src/main'),
  },
};

async function build() {
  await esbuild.build({
    ...common,
    entryPoints: [path.join(rootDir, 'src/main/index.ts')],
    outfile: path.join(outDir, 'main/index.js'),
  });

  await esbuild.build({
    ...common,
    entryPoints: [path.join(rootDir, 'src/preload/index.ts')],
    outfile: path.join(outDir, 'preload/index.js'),
  });

  console.log('[build-electron] Built main and preload successfully.');
}

build().catch((err) => {
  console.error('[build-electron] Failed:', err);
  process.exit(1);
});

