import { describe, expect, it } from 'vitest';
import { matchQuoteInText } from '../src/shared/text.js';

describe('名场面引文匹配', () => {
  it('原文子串直接命中', () => {
    expect(matchQuoteInText('今天天气不错', '我觉得今天天气不错啊')).toBe('今天天气不错');
  });

  it('模型改了标点/空格/引号，仍能找回并回填原文片段', () => {
    expect(matchQuoteInText('“今天，天气不错！”', '我觉得今天天气不错啊')).toBe('今天天气不错');
    expect(matchQuoteInText('今天 天气 不错', '我觉得今天天气不错啊')).toBe('今天天气不错');
  });

  it('模型编的句子不会被硬凑成原文', () => {
    expect(matchQuoteInText('今天天气一般般', '我觉得今天天气不错啊')).toBeNull();
  });
});
