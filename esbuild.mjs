import { build, context } from 'esbuild';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { watch as fsWatch } from 'node:fs';

const watchMode = process.argv.includes('--watch');
const appMode = process.argv.includes('--app');
const outdirs = ['dist', '.'];
const appOutdir = 'android/app/src/main/assets/web';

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

async function buildApp() {
  rmSync(appOutdir, { recursive: true, force: true });
  mkdirSync(appOutdir, { recursive: true });
  await build({
    ...common,
    entryPoints: [
      { in: 'src/app/client.ts', out: 'content-app' },
      { in: 'src/content.ts', out: 'content-panel' },
      { in: 'src/app/engine.ts', out: 'app-engine' },
      { in: 'src/app/options.ts', out: 'options-app' },
    ],
    outdir: appOutdir,
    format: 'iife',
    splitting: false,
    loader: { '.css': 'text' },
  });
  const optionsHtml = readFileSync('src/pages/options.html', 'utf8').replace(
    '<script type="module" src="options.js"></script>',
    '<script src="options-app.js"></script>',
  );
  writeFileSync(`${appOutdir}/options.html`, optionsHtml);
  writeFileSync(
    `${appOutdir}/app-engine.html`,
    '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>Engine</title></head><body><script src="app-engine.js"></script></body></html>\n',
  );
  try {
    cpSync('icons', `${appOutdir}/icons`, { recursive: true });
  } catch {
    /* icons 可选 */
  }
  console.log(`[build:app] Android WebView 资源就绪 -> ${appOutdir}`);
}

async function run() {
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
