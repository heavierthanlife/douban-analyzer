import { describe, expect, it } from 'vitest';
import {
  DIAG_KIND,
  browserFamily,
  buildDiagnosticBundle,
  describeBundle,
  diagnosticFileName,
  hostOnly,
  redactSecrets,
} from '../src/shared/diagnose.js';

/**
 * 诊断包的唯一风险是"把不该带出去的东西带出去了"。
 * 所以这里的用例全部围绕**不该出现的东西不许出现**，而不是格式好不好看。
 */

describe('脱敏：密钥绝不许漏出去', () => {
  const secrets: [string, string][] = [
    ['sk-abcdef1234567890', 'sk-abc'],
    ['sk-proj-AbCdEfGhIjKlMnOp', 'sk-proj'],
    ['github_pat_00FAKEFIXTURENOTAREALTOKEN000000', 'github_pat'],
    ['ghp_abcdefghijklmnopqrstuvwxyz0123456789', 'ghp_'],
    ['Bearer eyJhbGciOiJIUzI1NiJ9.payload.sig', 'eyJhbGci'],
    ['api_key=abcd1234efgh', 'abcd1234efgh'],
    ['apiKey: "super-secret-value"', 'super-secret-value'],
    ['https://api.example.com/v1?key=SECRETVALUE&model=x', 'SECRETVALUE'],
    ['password=hunter2hunter2', 'hunter2hunter2'],
  ];

  for (const [input, forbidden] of secrets) {
    it(`抹掉 ${forbidden.slice(0, 12)}…`, () => {
      const out = redactSecrets(input);
      expect(out).not.toContain(forbidden);
      expect(out).toContain('已抹去');
    });
  }

  it('URL 里只抹值、留键名，方便看出是哪个参数被吃了', () => {
    const out = redactSecrets('https://x.test/v1?key=abcdefgh&model=kimi');
    expect(out).toContain('key=<已抹去>');
    expect(out).toContain('model=kimi');
  });

  it('正常日志原样保留（别把有用的信息也抹掉）', () => {
    const text = 'map 段 3/9 超时：AbortError after 240000ms';
    expect(redactSecrets(text)).toBe(text);
  });

  it('空串和 undefined 不炸', () => {
    expect(redactSecrets('')).toBe('');
  });
});

describe('不装浏览器指纹', () => {
  it('UA 只折成浏览器名 + 主版本', () => {
    expect(
      browserFamily('Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/142.0.0.0 Safari/537.36'),
    ).toBe('Chrome 142');
    expect(
      browserFamily('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36 Edg/120.0.0.0'),
    ).toBe('Edge 120');
    expect(browserFamily('Mozilla/5.0 Firefox/128.0')).toBe('Firefox 128');
    expect(browserFamily('')).toBe('未知');
  });

  it('地址只留主机名（路径里可能有小组名）', () => {
    expect(hostOnly('https://api.deepseek.com/v1/chat/completions')).toBe('api.deepseek.com');
    expect(hostOnly('')).toBe('（空）');
  });
});

describe('打包内容', () => {
  const base = {
    version: '3.8.0',
    userAgent: 'Mozilla/5.0 Chrome/142.0.0.0 Safari/537.36',
    provider: {
      id: 'deepseek',
      name: 'DeepSeek',
      baseUrl: 'https://api.deepseek.com/v1',
      model: 'deepseek-chat',
      hasKey: true,
      permission: true,
      targets: 2,
    },
    settings: {
      budget: 'balanced',
      temperature: 0.2,
      maxSpendCny: 0.5,
      // 万一有人把东西塞进设置里
      providerApiKey: 'sk-leakedshouldneverappear',
    },
    history: { count: 12, floors: 3400, groups: 3 },
    logs: [
      { time: 2, level: 'error', step: 'reduce', detail: 'JSON 解析失败 raw={"a":1}', title: '某个组的帖子标题' },
      { time: 1, level: 'info', step: 'fetch', detail: '正常信息不进来' },
      { time: 3, level: 'warn', step: 'map', detail: '段 2 超时 token=sk-abcdef123456' },
    ],
  };

  it('只有 warn/error 进包，info 不要', () => {
    const b = buildDiagnosticBundle(base, 1_700_000_000_000);
    expect(b.logs).toHaveLength(2);
    expect(b.logs.every((l) => l.level !== 'info')).toBe(true);
    // 由近到远
    expect(b.logs[0]?.step).toBe('map');
  });

  it('日志里的帖子标题和密钥都不出现', () => {
    const json = JSON.stringify(buildDiagnosticBundle(base, 1_700_000_000_000));
    expect(json).not.toContain('某个组的帖子标题');
    expect(json).not.toContain('sk-abcdef123456');
    expect(json).not.toContain('leakedshouldneverappear');
  });

  it('设置里字段名带 key 的整项丢弃', () => {
    const b = buildDiagnosticBundle(base, 1);
    expect(b.settings['providerApiKey']).toBeUndefined();
    expect(b.settings['budget']).toBe('balanced');
    expect(b.settings['maxSpendCny']).toBe(0.5);
  });

  it('供应商只留主机名，不留完整路径', () => {
    const b = buildDiagnosticBundle(base, 1);
    expect(b.provider.host).toBe('api.deepseek.com');
    expect(b.kind).toBe(DIAG_KIND);
    expect(b.app.version).toBe('3.8.0');
    expect(b.browser.family).toBe('Chrome 142');
  });

  it('文件名可排序、不带任何用户信息', () => {
    expect(diagnosticFileName(new Date('2026-12-07T09:05:00').getTime())).toBe(
      'douban-ai-diagnostic-20261207-0905.json',
    );
  });

  it('一行摘要给人看', () => {
    const b = buildDiagnosticBundle(base, 1);
    const line = describeBundle(b);
    expect(line).toContain('3.8.0');
    expect(line).toContain('deepseek');
    expect(line).toContain('2 条告警');
  });
});
