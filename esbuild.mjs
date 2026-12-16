import { build, context } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { watch as fsWatch } from 'node:fs';

const watchMode = process.argv.includes('--watch');
const appMode = process.argv.includes('--app');
const readerOnlyFlag = process.argv.includes('--reader');
const outdirs = ['dist', '.'];
const legacyMainAppOutdir = 'android/app/src/main/assets/web';
const fullAppOutdir = 'android/app/src/full/assets/web';
const readerAppOutdir = 'android/app/src/reader/assets/web';

const common = {
  bundle: true,
  target: ['chrome116'],
  outdir: 'dist',
  sourcemap: false,
  minify: !watchMode,
  legalComments: 'none',
  logLevel: 'info',
};

// content script 必须是 iife（Chrome 不会把它当模块加载）
const contentOpts = {
  ...common,
  entryPoints: [{ in: 'src/content.ts', out: 'content' }],
  format: 'iife',
  // 面板样式直接内联进 bundle：Shadow DOM 里用 <link> 引 chrome-extension:// 资源
  // 需要 web_accessible_resources，漏声明就整块样式丢失（按钮会掉到页面最底部）
  loader: { '.css': 'text' },
};

// background / popup / options 走 esm，可以共享 chunk
const moduleOpts = {
  ...common,
  entryPoints: [
    { in: 'src/background/index.ts', out: 'background' },
    { in: 'src/pages/popup.ts', out: 'popup' },
    { in: 'src/pages/options.ts', out: 'options' },
  ],
  format: 'esm',
  splitting: false,
};

function copyStatic(outdir) {
  mkdirSync(outdir, { recursive: true });
  cpSync('src/pages/popup.html', `${outdir}/popup.html`);
  cpSync('src/pages/options.html', `${outdir}/options.html`);
  // panel.css 仅供排查参考：实际样式已内联进 content.js
  cpSync('src/ui/panel/styles.css', `${outdir}/panel.css`);
  if (outdir !== '.') {
    try {
      cpSync('icons', `${outdir}/icons`, { recursive: true });
    } catch {
      /* icons 可选 */
    }
  }
  // 源清单叫 manifest.template.json，避免有人误把源码根目录当扩展加载
  // （那里没有 background.js，Chrome 会报"无法加载背景脚本"）
  const manifest = JSON.parse(readFileSync('manifest.template.json', 'utf8'));
  manifest.version = JSON.parse(readFileSync('package.json', 'utf8')).version;
  writeFileSync(`${outdir}/manifest.json`, JSON.stringify(manifest, null, 2));
}

async function buildTarget(outdir) {
  await build({ ...contentOpts, outdir });
  await build({ ...moduleOpts, outdir });
  copyStatic(outdir);
}

async function buildFullApp() {
  rmSync(fullAppOutdir, { recursive: true, force: true });
  mkdirSync(fullAppOutdir, { recursive: true });
  await build({
    ...common,
    entryPoints: [
      { in: 'src/app/client.ts', out: 'content-app' },
      { in: 'src/content.ts', out: 'content-panel' },
      { in: 'src/app/engine.ts', out: 'app-engine' },
      { in: 'src/app/options.ts', out: 'options-app' },
    ],
    outdir: fullAppOutdir,
    format: 'iife',
    splitting: false,
    define: { __DA_READER_ONLY__: 'false' },
    loader: { '.css': 'text' },
  });
  const optionsHtml = readFileSync('src/pages/options.html', 'utf8').replace(
    '<script type="module" src="options.js"></script>',
    '<script src="options-app.js"></script>',
  );
  writeFileSync(`${fullAppOutdir}/options.html`, optionsHtml);
  writeFileSync(
    `${fullAppOutdir}/app-engine.html`,
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>Engine</title></head><body><script src="app-engine.js"></script></body></html>\n',
  );
  try {
    cpSync('icons', `${fullAppOutdir}/icons`, { recursive: true });
  } catch {
    /* icons 可选 */
  }
  console.log(`[build:app:full] Android 含 AI 完整版资源就绪 -> ${fullAppOutdir}`);
}

async function buildReaderApp() {
  rmSync(readerAppOutdir, { recursive: true, force: true });
  mkdirSync(readerAppOutdir, { recursive: true });
  await build({
    ...common,
    entryPoints: [{ in: 'src/app/client-reader.ts', out: 'content-app' }],
    outdir: readerAppOutdir,
    format: 'iife',
    splitting: false,
    define: { __DA_READER_ONLY__: 'true' },
    loader: { '.css': 'text' },
  });
  console.log(`[build:app:reader] Android 纯豆瓣浏览器资源就绪（零 AI 代码） -> ${readerAppOutdir}`);
}

async function buildApp() {
  // 清掉旧版共用 main/assets/web，确保 reader 变体绝不会把任何 AI 资源打包进去
  rmSync(legacyMainAppOutdir, { recursive: true, force: true });
  await buildFullApp();
  await buildReaderApp();
}

async function run() {
  if (readerOnlyFlag) {
    rmSync(legacyMainAppOutdir, { recursive: true, force: true });
    await buildReaderApp();
    return;
  }
  if (appMode) {
    await buildApp();
    return;
  }
  rmSync('dist', { recursive: true, force: true });
  for (const outdir of outdirs) await buildTarget(outdir);
  console.log('[build] 根目录与 dist 就绪');
}

await run();

if (watchMode && !appMode) {
  const contexts = await Promise.all(outdirs.map(async (outdir) => [
    await context({ ...contentOpts, outdir }),
    await context({ ...moduleOpts, outdir }),
  ]));
  await Promise.all(contexts.flat().map((ctx) => ctx.watch()));
  fsWatch('src/ui/panel/styles.css', () => outdirs.forEach(copyStatic));
  fsWatch('manifest.template.json', () => outdirs.forEach(copyStatic));
  console.log('[watch] 等待改动…');
}
