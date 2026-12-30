import { afterEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { JSDOM } from 'jsdom';
import { build } from 'esbuild';
import {
  collectTopicGallery,
  computeTopicInsights,
  highlightSearchText,
  matchesTopicSearch,
  splitSearchTerms,
} from '../src/app/native-ui/topic-stats.js';
import {
  buildTopicExportFilename,
  exportTopicHtml,
  exportTopicMarkdown,
} from '../src/app/native-ui/topic-export.js';
import { installNativeViews } from '../src/app/native-ui/native-views.js';
import type { ParsedTopicComment, ParsedTopicPost } from '../src/app/native-ui/topic-parser.js';

const origWindow = globalThis.window;
const origDocument = globalThis.document;
const origFetch = globalThis.fetch;

afterEach(() => {
  (globalThis as unknown as { window: unknown }).window = origWindow;
  (globalThis as unknown as { document: unknown }).document = origDocument;
  globalThis.fetch = origFetch;
});

function samplePost(): ParsedTopicPost {
  return {
    topicId: '88888',
    url: 'https://www.douban.com/group/topic/88888/',
    title: '纯浏览器<测试>讨论楼',
    authorName: '楼主A',
    authorId: 'op1',
    authorAvatar: '',
    createTime: '2026-12-15 10:00:00',
    ipLocation: '上海',
    contentHtml: '<p>主楼正文内容</p><img src="https://img9.doubanio.com/op.jpg" />',
    images: ['https://img9.doubanio.com/op.jpg'],
    likeCount: 12,
    isLiked: false,
    collectCount: 3,
    isCollected: false,
    groupName: '我离不开音综',
    groupUrl: 'https://www.douban.com/group/728481/',
    ck: 'ck88',
    replyAction: 'https://www.douban.com/group/topic/88888/add_comment',
    hasCaptcha: false,
    canReply: true,
    captchaImage: '',
    captchaId: '',
  };
}

function sampleComments(): ParsedTopicComment[] {
  return [
    {
      cid: 'c1',
      floor: 1,
      authorName: '水王甲',
      authorId: 'u1',
      authorAvatar: '',
      isOp: false,
      createdAt: '2026-12-15 10:05:00',
      ipLocation: '北京',
      contentHtml: '<p>第一条发言，聊一下音综舞台</p><img src="https://img9.doubanio.com/p1.jpg" />',
      images: ['https://img9.doubanio.com/p1.jpg'],
      likes: 15,
      isLiked: false,
      quoteAuthor: '',
      quoteText: '',
    },
    {
      cid: 'c2',
      floor: 2,
      authorName: '楼主A',
      authorId: 'op1',
      authorAvatar: '',
      isOp: true,
      createdAt: '2026-12-15 11:20:00',
      ipLocation: '上海',
      contentHtml: `<p>${'长评补充说明'.repeat(45)}</p>`,
      images: [],
      likes: 6,
      isLiked: false,
      quoteAuthor: '水王甲',
      quoteText: '第一条发言',
    },
    {
      cid: 'c3',
      floor: 3,
      authorName: '水王甲',
      authorId: 'u1',
      authorAvatar: '',
      isOp: false,
      createdAt: '2026-12-15 11:40:00',
      ipLocation: '北京',
      contentHtml: '<p>再补一张现场截图</p><img src="https://img9.doubanio.com/p3.jpg" />',
      images: ['https://img9.doubanio.com/p3.jpg'],
      likes: 0,
      isLiked: false,
      quoteAuthor: '',
      quoteText: '',
    },
  ];
}

describe('纯豆瓣浏览器：离线统计引擎 topic-stats', () => {
  it('准确计算概览指标、水王榜、按小时热度与 IP 属地分布', () => {
    const ins = computeTopicInsights(samplePost(), sampleComments(), { loadedPages: 1, totalPages: 2 });
    expect(ins.loadedFloors).toBe(3);
    expect(ins.uniqueSpeakers).toBe(2);
    expect(ins.opFloors).toBe(1);
    expect(ins.imageFloors).toBe(2);
    expect(ins.totalImages).toBe(3); // 主楼 1 + 评论 2
    expect(ins.longFloors).toBe(1);
    expect(ins.totalLikes).toBe(21);
    expect(ins.maxLikes).toBe(15);
    expect(ins.topSpeakers[0]).toMatchObject({ authorName: '水王甲', count: 2, totalLikes: 15 });
    expect(ins.heatGranularity).toBe('hour');
    expect(ins.heatBuckets).toHaveLength(2);
    expect(ins.ipLocations[0]).toMatchObject({ location: '北京', count: 2 });
  });

  it('跨度超过 48 小时自动切为按天热度桶', () => {
    const cs = sampleComments();
    cs[2] = { ...cs[2]!, createdAt: '2026-12-19 09:00:00' };
    const ins = computeTopicInsights(samplePost(), cs, { loadedPages: 1, totalPages: 1 });
    expect(ins.heatGranularity).toBe('day');
    expect(ins.spanLabel).toContain('天');
  });

  it('图墙汇总包含主楼(floor=0)与各楼层图片，多词检索与安全高亮不引入 XSS', () => {
    const gallery = collectTopicGallery(samplePost(), sampleComments());
    expect(gallery.map((g) => g.floor)).toEqual([0, 1, 3]);

    const terms = splitSearchTerms('水王甲 舞台');
    expect(matchesTopicSearch(sampleComments()[0]!, '第一条发言，聊一下音综舞台', terms)).toBe(true);
    expect(matchesTopicSearch(sampleComments()[1]!, '长评补充', terms)).toBe(false);

    const hl = highlightSearchText('<script>水王甲</script>聊舞台', '水王甲 舞台');
    expect(hl).not.toContain('<script>');
    expect(hl).toContain('&lt;script&gt;<mark class="nu-hl">水王甲</mark>');
    expect(hl).toContain('<mark class="nu-hl">舞台</mark>');
  });
});

describe('纯豆瓣浏览器：离线导出引擎 topic-export', () => {
  it('导出 Markdown 包含元信息、统计摘要、主楼与引用回复', () => {
    const md = exportTopicMarkdown(samplePost(), sampleComments(), { loadedPages: 1, totalPages: 2, exportedAt: 1797300000000 });
    expect(md).toContain('# 纯浏览器&lt;测试&gt;讨论楼');
    expect(md).toContain('## 本楼统计');
    expect(md).toContain('水王甲(2层/66.7%)');
    expect(md).toContain('### #1 水王甲');
    expect(md).toContain('> 引用 水王甲：第一条发言');
    expect(md).toContain('![#1配图1](https://img9.doubanio.com/p1.jpg)');
    expect(buildTopicExportFilename(samplePost(), 'md')).toBe('豆瓣-纯浏览器 测试 讨论楼-88888.md');
  });

  it('导出单文件离线 HTML 自动转义标题并带离线筛选脚本', () => {
    const html = exportTopicHtml(samplePost(), sampleComments(), { loadedPages: 1, totalPages: 2, exportedAt: 1797300000000 });
    expect(html).toContain('<!doctype html>');
    expect(html).toContain('纯浏览器&lt;测试&gt;讨论楼');
    expect(html).toContain('id="floor-1"');
    expect(html).toContain('只看含图');
  });
});

describe('纯豆瓣浏览器模式（__DA_READER_ONLY__=true）：零 AI 入口 + 统计/图墙/只看TA/导出', () => {
  const topicHtml = `<!doctype html><html><body><div id="content">
    <h1>纯浏览实测帖</h1>
    <div class="topic-content"><div class="topic-doc">
      <h3><span class="from">来自: <a href="/people/op1/">楼主A</a></span><span class="create-time">2026-12-15 10:00:00</span></h3>
      <div class="topic-richtext"><p>主楼正文</p><img src="https://img9.doubanio.com/op.jpg" /></div>
    </div></div>
    <ul id="comments">
      <li class="comment-item" data-cid="c1">
        <div class="reply-doc"><h4><a href="/people/u1/">水王甲</a><span class="pubtime">2026-12-15 10:05:00 北京</span></h4>
        <p class="reply-content">第一条聊舞台 <img src="https://img9.doubanio.com/p1.jpg" /></p>
        <div class="operation_div"><a class="comment-vote" data-cid="c1">赞 (12)</a></div></div>
      </li>
      <li class="comment-item" data-cid="c2">
        <div class="reply-doc"><h4><a href="/people/u2/">路人乙</a><span class="pubtime">2026-12-15 10:15:00 上海</span></h4>
        <p class="reply-content">普通回复没有图</p></div>
      </li>
      <li class="comment-item" data-cid="c3">
        <div class="reply-doc"><h4><a href="/people/u1/">水王甲</a><span class="pubtime">2026-12-15 11:05:00 北京</span></h4>
        <p class="reply-content">第二条发言</p></div>
      </li>
    </ul>
    <div class="paginator"><span class="thispage" data-total-page="1">1</span></div>
    <form name="comment_form" action="/group/topic/888/add_comment"><input type="hidden" name="ck" value="k"></form>
  </div></body></html>`;

  const groupHtml = `<!doctype html><html><body>
    <div id="group-info"><h1>我离不开音综</h1></div>
    <table class="olt">
      <tr><td class="title"><a href="https://www.douban.com/group/topic/888/">纯浏览实测帖</a></td><td><a href="/people/op1/">楼主A</a></td><td>3</td><td class="time">12-15 11:05</td></tr>
    </table>
  </body></html>`;

  function boot(html: string, url: string, readerOnly: boolean) {
    const dom = new JSDOM(html, { url });
    (globalThis as unknown as { window: unknown }).window = dom.window;
    (globalThis as unknown as { document: unknown }).document = dom.window.document;
    const downloads: Array<{ name: string; mime: string; b64: string }> = [];
    (dom.window as unknown as { __DA_READER_ONLY__?: boolean; __DA_ANDROID__?: unknown }).__DA_READER_ONLY__ = readerOnly;
    (dom.window as unknown as { __DA_ANDROID__?: unknown }).__DA_ANDROID__ = {
      getNativeUiMode: () => true,
      saveDownload: (name: string, mime: string, b64: string) => downloads.push({ name, mime, b64 }),
    };
    globalThis.fetch = (async () => new Response(html, { status: 200 })) as typeof fetch;
    installNativeViews();
    return { dom, shadow: dom.window.document.getElementById('da-native-root')!.shadowRoot!, downloads };
  }

  it('reader 模式下帖子页与小组页彻底无 AI 按钮，顶栏直接给「📊 统计」；full 模式保持 AI 入口不变', () => {
    const rTopic = boot(topicHtml, 'https://www.douban.com/group/topic/888/', true);
    expect(rTopic.shadow.querySelector('[data-act="ai"]')).toBeNull();
    expect(rTopic.shadow.querySelector('[data-act="stats"]')?.textContent).toContain('统计');

    const rGroup = boot(groupHtml, 'https://www.douban.com/group/728481/', true);
    expect(rGroup.shadow.querySelector('[data-gact="batch"]')).toBeNull();
    expect(rGroup.shadow.querySelector('[data-gact="lexicon"]')).toBeNull();
    expect(rGroup.shadow.querySelector('[data-gact="elite"]')).toBeTruthy();

    const fTopic = boot(topicHtml, 'https://www.douban.com/group/topic/888/', false);
    expect(fTopic.shadow.querySelector('[data-act="ai"]')?.textContent).toContain('AI 总结');
    const fGroup = boot(groupHtml, 'https://www.douban.com/group/728481/', false);
    expect(fGroup.shadow.querySelector('[data-gact="batch"]')).toBeTruthy();
    expect(fGroup.shadow.querySelector('[data-gact="lexicon"]')).toBeTruthy();
  });

  it('点「📊 统计」打开仪表盘，点作者一键「只看 TA」，并可用图墙/含图筛选/高亮搜索/离线导出', () => {
    const { dom, shadow, downloads } = boot(topicHtml, 'https://www.douban.com/group/topic/888/', true);

    // 1) 统计仪表盘 + 点击水王甲 → 只看 TA
    shadow.querySelector<HTMLElement>('[data-act="stats"]')!.click();
    const sheet = shadow.querySelector('.nu-sheet')!;
    expect(sheet.textContent).toContain('水王甲');
    expect(sheet.textContent).toContain('北京');
    sheet.querySelector<HTMLElement>('[data-stat-name="水王甲"]')!.click();
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(2);
    expect(shadow.querySelector('.nu-filter-bar')?.textContent).toContain('只看 水王甲');

    // 恢复全楼
    shadow.querySelector<HTMLElement>('.nu-filter-bar [data-act="f-all"]')!.click();
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(3);

    // 2) 只看含图筛选
    shadow.querySelector<HTMLElement>('[data-act="more"]')!.click();
    shadow.querySelector<HTMLElement>('[data-more="filter"][data-filter="images"]')!.click();
    expect(shadow.querySelectorAll('.nu-comment')).toHaveLength(1);
    shadow.querySelector<HTMLElement>('.nu-filter-bar [data-act="f-all"]')!.click();

    // 3) 图墙展示全楼 2 张图（主楼 + 1 楼）
    shadow.querySelector<HTMLElement>('[data-act="more"]')!.click();
    shadow.querySelector<HTMLElement>('[data-more="gallery"]')!.click();
    expect(shadow.querySelectorAll('.nu-gallery-tile')).toHaveLength(2);
    shadow.querySelector<HTMLElement>('[data-sheet="close"]')!.click();

    // 4) 多关键词搜索高亮
    const input = shadow.querySelector<HTMLInputElement>('[data-role="inline-search"]')!;
    input.value = '水王甲 舞台';
    input.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
    shadow.querySelector<HTMLElement>('[data-act="search-run"]')!.click();
    expect(shadow.querySelectorAll('.nu-search-hit')).toHaveLength(1);
    expect(shadow.querySelectorAll('.nu-search-panel mark.nu-hl').length).toBeGreaterThanOrEqual(2);

    // 5) 离线导出 Markdown & HTML
    shadow.querySelector<HTMLElement>('[data-act="more"]')!.click();
    shadow.querySelector<HTMLElement>('[data-more="export"]')!.click();
    shadow.querySelector<HTMLElement>('[data-exp="md"]')!.click();
    expect(downloads).toHaveLength(1);
    expect(downloads[0]?.name).toMatch(/\.md$/);
    expect(Buffer.from(downloads[0]!.b64, 'base64').toString('utf8')).toContain('纯浏览实测帖');

    shadow.querySelector<HTMLElement>('[data-act="more"]')!.click();
    shadow.querySelector<HTMLElement>('[data-more="export"]')!.click();
    shadow.querySelector<HTMLElement>('[data-exp="html"]')!.click();
    expect(downloads).toHaveLength(2);
    expect(downloads[1]?.name).toMatch(/\.html$/);
  });
});

describe('纯浏览器构建与变体隔离契约', () => {
  const ROOT = process.cwd();

  it('Gradle 变体配置独立包名 com.douban.reader 与 ENABLE_AI=false，且 reader 清单移除保活服务与通知权限', () => {
    const gradle = readFileSync(join(ROOT, 'android/app/build.gradle.kts'), 'utf8');
    expect(gradle).toContain('create("reader")');
    expect(gradle).toContain('applicationId = "com.douban.reader"');
    expect(gradle).toContain('buildConfigField("boolean", "ENABLE_AI", "false")');

    const manifest = readFileSync(join(ROOT, 'android/app/src/reader/AndroidManifest.xml'), 'utf8');
    expect(manifest).toContain('KeepAliveService');
    expect(manifest).toContain('tools:node="remove"');
    expect(manifest).toContain('FOREGROUND_SERVICE');
  });

  it('client-reader.ts 彻底不引用任何 AI 面板/引擎/供应商模块，且 reader 构建产物不含 AI 入口与依赖', async () => {
    const entry = readFileSync(join(ROOT, 'src/app/client-reader.ts'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\/\/.*$/gm, '');
    expect(entry).not.toMatch(/content-panel|ui\/panel|background|analysis|providers|__daOpenPanel/);

    // 直接按 reader 构建参数在现场打一份产物（不依赖已被 .gitignore 的目录，
    // 避免 CI 未先构建 assets 时整段断言被 existsSync 静默跳过）
    const result = await build({
      entryPoints: [join(ROOT, 'src/app/client-reader.ts')],
      bundle: true,
      write: false,
      format: 'iife',
      minify: true,
      target: ['chrome116'],
      charset: 'utf8',
      define: { __DA_READER_ONLY__: 'true' },
      loader: { '.css': 'text' },
      metafile: true,
      logLevel: 'silent',
    });
    const outFile = result.outputFiles[0];
    expect(outFile).toBeTruthy();
    const code = outFile!.text;
    for (const marker of [
      'AI 总结',
      '批量分析',
      '词典',
      'data-act="ai"',
      'data-gact="batch"',
      'data-gact="lexicon"',
      '__daOpenPanel',
      '__daTriggerAnalysis',
      'content-panel.js',
      'app-engine.js',
    ]) {
      expect(code, `reader 产物不应包含 AI 入口标记：${marker}`).not.toContain(marker);
    }
    const inputPaths = Object.keys(result.metafile?.inputs ?? {});
    const aiModule = inputPaths.find((p) =>
      /src\/(?:ui\/panel|background|analysis|providers)\//.test(p.replace(/\\/g, '/')),
    );
    expect(aiModule).toBeUndefined();
  });
});
