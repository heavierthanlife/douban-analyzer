import { describe, expect, it } from 'vitest';
import { PINYIN_INITIALS, PINYIN_START } from '../src/shared/pinyin-table.js';
import { expandAbbr, initialOf, initialsOf, matchesSearch } from '../src/shared/pinyin.js';
import type { AbbrMap } from '../src/shared/pinyin.js';

const SPOT_CHECKS: Array<[string, string]> = [
  ['张', 'z'],
  ['杰', 'j'],
  ['周', 'z'],
  ['深', 's'],
  ['王', 'w'],
  ['一', 'y'],
  ['博', 'b'],
  ['肖', 'x'],
  ['战', 'z'],
  ['成', 'c'],
  ['毅', 'y'],
  ['刘', 'l'],
  ['宇', 'y'],
  ['宁', 'n'],
  ['郁', 'y'],
  ['可', 'k'],
  ['唯', 'w'],
  ['谢', 'x'],
  ['娜', 'n'],
  ['虞', 'y'],
  ['书', 's'],
  ['欣', 'x'],
  ['陈', 'c'],
  ['楚', 'c'],
  ['生', 's'],
];

describe('拼音数据表', () => {
  it('覆盖 CJK 基本区全部码位', () => {
    expect(PINYIN_START).toBe(0x4e00);
    expect(PINYIN_INITIALS).toHaveLength(0x9fa5 - 0x4e00 + 1);
    expect(PINYIN_INITIALS).toHaveLength(20902);
  });

  it('只包含 a-z 与 \\0，且没有换行', () => {
    expect(PINYIN_INITIALS).toMatch(/^[a-z\0]*$/);
    expect(PINYIN_INITIALS).not.toMatch(/[\r\n]/);
  });

  it('抽查常用字首字母（以 pinyin-pro 默认读音为准）', () => {
    for (const [ch, expected] of SPOT_CHECKS) {
      const cp = ch.codePointAt(0) ?? 0;
      expect(PINYIN_INITIALS[cp - PINYIN_START], `${ch} 应为 ${expected}`).toBe(expected);
    }
  });
});

describe('initialOf', () => {
  it('汉字返回拼音首字母', () => {
    expect(initialOf('张')).toBe('z');
    expect(initialOf('杰')).toBe('j');
    expect(initialOf('周')).toBe('z');
    expect(initialOf('深')).toBe('s');
    expect(initialOf('一')).toBe('y');
  });

  it('ASCII 字母转小写，数字原样', () => {
    expect(initialOf('A')).toBe('a');
    expect(initialOf('z')).toBe('z');
    expect(initialOf('0')).toBe('0');
    expect(initialOf('9')).toBe('9');
  });

  it('非字母数字返回空串', () => {
    expect(initialOf('')).toBe('');
    expect(initialOf(' ')).toBe('');
    expect(initialOf('，')).toBe('');
    expect(initialOf('！')).toBe('');
    expect(initialOf('🙂')).toBe('');
  });
});

describe('initialsOf', () => {
  it('中文转首字母串', () => {
    expect(initialsOf('张杰 演唱会')).toBe('zjych');
    expect(initialsOf('周深和周可可')).toBe('zshzkk');
    expect(initialsOf('张杰')).toBe('zj');
  });

  it('字母转小写、数字保留、其它字符丢弃', () => {
    expect(initialsOf('ABC-123_x')).toBe('abc123x');
    expect(initialsOf('张A杰1')).toBe('zaj1');
    expect(initialsOf('，。！？')).toBe('');
    expect(initialsOf('')).toBe('');
  });
});

describe('expandAbbr', () => {
  const abbr: AbbrMap = { ych: '演唱会', zj: '张杰' };

  it('按词替换缩写，键不区分大小写', () => {
    expect(expandAbbr('ych', abbr)).toBe('演唱会');
    expect(expandAbbr('YCH', abbr)).toBe('演唱会');
    expect(expandAbbr('zj ych', abbr)).toBe('张杰 演唱会');
    expect(expandAbbr('  ych   复盘  ', abbr)).toBe('演唱会 复盘');
  });

  it('未命中或没有映射时保留原词', () => {
    expect(expandAbbr('unknown', abbr)).toBe('unknown');
    expect(expandAbbr('ych')).toBe('ych');
    expect(expandAbbr('', abbr)).toBe('');
    expect(expandAbbr('   ', abbr)).toBe('');
  });

  it('不会误取原型链上的键', () => {
    expect(expandAbbr('toString', {})).toBe('toString');
    expect(expandAbbr('constructor', abbr)).toBe('constructor');
  });
});

describe('matchesSearch', () => {
  it('纯 ASCII 查询命中拼音首字母', () => {
    expect(matchesSearch('张杰 演唱会 复盘', 'zj')).toBe(true);
    expect(matchesSearch('周深和周可可', 'zs')).toBe(true);
    expect(matchesSearch('张杰', 'ZJ')).toBe(true);
  });

  it('中文查询走直接子串匹配', () => {
    expect(matchesSearch('张杰', '张杰')).toBe(true);
    expect(matchesSearch('张杰 演唱会 复盘', '演唱会')).toBe(true);
    expect(matchesSearch('周深', '张杰')).toBe(false);
  });

  it('直接子串忽略大小写与空格', () => {
    expect(matchesSearch('张 杰 演 唱 会', '张杰演唱会')).toBe(true);
    expect(matchesSearch('Netflix 剧集', 'NETFLIX')).toBe(true);
    expect(matchesSearch('张杰', '张 杰')).toBe(true);
  });

  it('首字母不匹配时返回 false', () => {
    expect(matchesSearch('张杰', 'wyb')).toBe(false);
    expect(matchesSearch('张杰', 'zjx')).toBe(false);
    expect(matchesSearch('张杰', 'zhangjie')).toBe(false);
  });

  it('空查询返回 true', () => {
    expect(matchesSearch('anything', '')).toBe(true);
    expect(matchesSearch('anything', '   ')).toBe(true);
    expect(matchesSearch('', '')).toBe(true);
  });

  it('abbr 映射生效', () => {
    expect(matchesSearch('某某演唱会', 'ych', { ych: '演唱会' })).toBe(true);
    expect(matchesSearch('张杰 演唱会 复盘', 'zj ych', { ych: '演唱会' })).toBe(true);
    expect(matchesSearch('张杰 演唱会 复盘', 'zj ych', { ych: '音乐节' })).toBe(false);
    expect(matchesSearch('某某音乐节', 'jj', { jj: '音乐节' })).toBe(true);
    expect(matchesSearch('某某音乐节', 'jj')).toBe(false);
  });

  it('混合与多词查询逐词 AND 匹配', () => {
    expect(matchesSearch('张杰 综艺 复盘', 'zj 综艺')).toBe(true);
    expect(matchesSearch('张杰 综艺 复盘', 'zj综艺')).toBe(true);
    expect(matchesSearch('张杰 综艺 复盘', 'wyb 综艺')).toBe(false);
    expect(matchesSearch('张杰 综艺 复盘', 'zj 电影')).toBe(false);
  });

  it('只含数字或标点的查询', () => {
    expect(matchesSearch('第 123 期 张杰', '123')).toBe(true);
    expect(matchesSearch('张杰，', '，')).toBe(true);
    expect(matchesSearch('张杰', '，')).toBe(false);
  });

  it('长文本不会因正则状态出错', () => {
    const haystack = '张杰演唱会复盘啊'.repeat(2500);
    expect(haystack).toHaveLength(20000);
    for (let i = 0; i < 100; i += 1) {
      expect(matchesSearch(haystack, 'zjychfp')).toBe(true);
      expect(matchesSearch(haystack, 'wyb')).toBe(false);
    }
  });
});
