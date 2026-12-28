import { execFileSync, execSync, spawn } from 'child_process';
import fs from 'fs';
import path from 'path';

const rootDir = process.cwd();
const driveRoot = path.parse(rootDir).root; // e.g. D:\
const workTmpRoot = path.join(driveRoot, '.sakinah-win-pkg-tmp');
const stageDir = path.join(workTmpRoot, 'stage');
const cacheDir = path.join(driveRoot, '.sakinah-eb-cache');
const tempDir = path.join(workTmpRoot, 'temp');
const releaseDir = path.join(rootDir, 'release');

function run(cmd, cwd = rootDir) {
  console.log(`[package-win] Running: ${cmd}`);
  execSync(cmd, { cwd, stdio: 'inherit' });
}

function copyRecursive(src, dst) {
  const stat = fs.statSync(src);
  if (stat.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dst, entry));
    }
  } else {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
}

try {
  // 1. Ensure icons, renderer, and electron main/preload are freshly built
  run('node scripts/generate-icons.mjs');
  run('npm.cmd run build');

  // 2. Stage cleanly in an ASCII temp directory on the workspace drive (avoids C: ENOSPC & NSIS non-ASCII quirks)
  console.log(`[package-win] Staging clean production bundle at ${stageDir}`);
  if (fs.existsSync(workTmpRoot)) {
    fs.rmSync(workTmpRoot, { recursive: true, force: true });
  }
  fs.mkdirSync(stageDir, { recursive: true });
  fs.mkdirSync(cacheDir, { recursive: true });
  fs.mkdirSync(tempDir, { recursive: true });

  const copyItems = ['electron-builder.yml', 'dist', 'dist-electron', 'resources', 'build'];
  for (const item of copyItems) {
    const src = path.join(rootDir, item);
    const dst = path.join(stageDir, item);
    if (fs.existsSync(src)) {
      copyRecursive(src, dst);
    }
  }

  // Read exact installed Electron version & dist so electron-builder doesn't re-download Electron
  const electronPkg = JSON.parse(
    fs.readFileSync(path.join(rootDir, 'node_modules', 'electron', 'package.json'), 'utf-8')
  );
  const exactElectronVersion = electronPkg.version;
  const electronDistSrc = path.join(rootDir, 'node_modules', 'electron', 'dist');
  const electronDistStage = path.join(stageDir, '_electron_dist');
  copyRecursive(electronDistSrc, electronDistStage);

  // Write minimal production package.json (main is bundled by esbuild; only sql.js is runtime external)
  const rootPkg = JSON.parse(fs.readFileSync(path.join(rootDir, 'package.json'), 'utf-8'));
  const prodPkg = {
    name: rootPkg.name,
    productName: rootPkg.productName,
    version: rootPkg.version,
    description: rootPkg.description,
    author: rootPkg.author,
    license: rootPkg.license,
    main: rootPkg.main,
    dependencies: {
      'sql.js': rootPkg.dependencies['sql.js'],
    },
    devDependencies: {
      electron: exactElectronVersion,
    },
  };
  fs.writeFileSync(path.join(stageDir, 'package.json'), JSON.stringify(prodPkg, null, 2));

  // Copy only sql.js runtime module into stageDir/node_modules/sql.js
  const sqlJsSrc = path.join(rootDir, 'node_modules', 'sql.js');
  const sqlJsDst = path.join(stageDir, 'node_modules', 'sql.js');
  fs.mkdirSync(path.dirname(sqlJsDst), { recursive: true });
  copyRecursive(sqlJsSrc, sqlJsDst);

  // Invoke electron-builder CLI using workspace drive for cache & temp
  const builderCli = path.join(rootDir, 'node_modules', 'electron-builder', 'cli.js');
  console.log(`[package-win] Building Windows NSIS Installer (.exe) with Electron ${exactElectronVersion}...`);
  execFileSync(
    process.execPath,
    [
      builderCli,
      '--win',
      'nsis',
      '--config',
      'electron-builder.yml',
      `--config.electronVersion=${exactElectronVersion}`,
      `--config.electronDist=${electronDistStage}`,
      '--projectDir',
      stageDir,
    ],
    {
      cwd: stageDir,
      stdio: 'inherit',
      env: {
        ...process.env,
        CSC_IDENTITY_AUTO_DISCOVERY: 'false',
        ELECTRON_BUILDER_CACHE: cacheDir,
        TEMP: tempDir,
        TMP: tempDir,
      },
    }
  );

  // Copy built installer back to workspace release/
  fs.mkdirSync(releaseDir, { recursive: true });
  const stagedRelease = path.join(stageDir, 'release');
  for (const file of fs.readdirSync(stagedRelease)) {
    if (file.endsWith('.exe') || file.endsWith('.blockmap') || file.endsWith('.yml')) {
      fs.copyFileSync(path.join(stagedRelease, file), path.join(releaseDir, file));
      const sizeMb = (fs.statSync(path.join(releaseDir, file)).size / (1024 * 1024)).toFixed(2);
      console.log(`[package-win] Output: release/${file} (${sizeMb} MB)`);
    }
  }

  // Run automated smoke test directly on the packaged SAKINAH.exe!
  const unpackedExe = path.join(stagedRelease, 'win-unpacked', 'SAKINAH.exe');
  if (fs.existsSync(unpackedExe)) {
    console.log('[package-win] Running packaged SAKINAH.exe smoke test...');
    const smokeEnv = { ...process.env, APPDATA: path.join(workTmpRoot, 'appdata') };
    delete smokeEnv.ELECTRON_RUN_AS_NODE;
    await new Promise((resolve, reject) => {
      const child = spawn(unpackedExe, ['--smoke-test', '--hidden'], {
        env: smokeEnv,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
      let passed = false;
      const timer = setTimeout(() => {
        child.kill();
        if (!passed) reject(new Error('Packaged SAKINAH.exe smoke test timed out'));
      }, 25000);
      child.stdout.on('data', (chunk) => {
        const text = chunk.toString();
        process.stdout.write(text);
        if (text.includes('[SMOKE_TEST_PASS]')) {
          passed = true;
          clearTimeout(timer);
          setTimeout(() => {
            child.kill();
            resolve();
          }, 500);
        }
      });
      child.on('exit', () => {
        clearTimeout(timer);
        if (passed) resolve();
      });
    });
  }

  console.log('[package-win] SUCCESS: Windows installer built and verified!');
} catch (err) {
  console.error('[package-win] FAILED:', err);
  process.exit(1);
} finally {
  try {
    if (fs.existsSync(workTmpRoot)) {
      fs.rmSync(workTmpRoot, { recursive: true, force: true });
    }
  } catch {
    // ignore cleanup lock
  }
}
