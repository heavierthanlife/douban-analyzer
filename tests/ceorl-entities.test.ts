import { describe, expect, it } from 'vitest';
import { JSDOM } from 'jsdom';
import {
  fetchPoll,
  fetchQuiz,
  parsePoll,
  parseQuiz,
  quizVerdict,
  submitPoll,
  submitQuiz,
} from '../src/app/native-ui/ceorl.js';
import { collectPostEntities, parseTopicFromDoc } from '../src/app/native-ui/topic-parser.js';

const TOPIC = `<!doctype html><html><body><div id="content">
  <h1>有空题和投票的楼</h1>
  <div class="topic-content"><div class="topic-doc">
    <h3><span class="from">来自: <a href="/people/op1/">楼主</a></span><span class="create-time">2026-12-13 09:00</span></h3>
    <div class="topic-richtext">
      <p>先答题再看</p>
      <div data-entity-type="question" data-id="11561595"><div class="question-wrapper"><div class="question-title"><span>《歌手》冠军是谁</span></div></div></div>
      <p>顺手投个票</p>
      <div data-entity-type="poll" data-id="11570643"><div class="poll-wrapper"><div class="poll-title"><span>下期你看谁</span></div></div></div>
    </div>
  </div></div>
  <ul id="comments"></ul>
</div></body></html>`;

describe('主楼互动挂件：识别与清洗', () => {
  it('填空/投票的壳会被记下来，并且从正文 HTML 里剔除（不留空壳）', () => {
    const dom = new JSDOM(TOPIC, { url: 'https://www.douban.com/group/topic/9/' });
    const parsed = parseTopicFromDoc(dom.window.document, 'https://www.douban.com/group/topic/9/')!;
    expect(parsed.post.entities).toEqual([
      { type: 'question', id: '11561595', title: '《歌手》冠军是谁' },
      { type: 'poll', id: '11570643', title: '下期你看谁' },
    ]);
    expect(parsed.post.contentHtml).toContain('先答题再看');
    expect(parsed.post.contentHtml).not.toContain('data-entity-type');
    expect(parsed.post.contentHtml).not.toContain('question-wrapper');
  });

  it('只认 question / poll，别的实体类型忽略', () => {
    const dom = new JSDOM(
      '<html><body><div class="topic-richtext"><div data-entity-type="song" data-id="1"></div><div data-entity-type="question" data-id="2"><div class="question-title">题目</div></div></div></body></html>',
    );
    const els = collectPostEntities(dom.window.document.querySelector('.topic-richtext'));
    expect(els).toEqual([{ type: 'question', id: '2', title: '题目' }]);
  });
});

describe('ceorl 接口：填空答题与投票', () => {
  const quizJson = {
    id: '11561595',
    title: '《歌手》冠军是谁',
    input_type: 'text',
    posted_user_count: 6925,
    posted_answer: '',
    correct_answer: '',
    user_stat: { correct: { user_total: 0 }, wrong: { user_total: 0 } },
  };

  it('parseQuiz / quizVerdict：答完才比出对错', () => {
    const before = parseQuiz(quizJson)!;
    expect(before.postedUserCount).toBe(6925);
    expect(quizVerdict(before)).toBe('unknown');
    const right = parseQuiz({ ...quizJson, posted_answer: '那英', correct_answer: '那英' })!;
    expect(quizVerdict(right)).toBe('correct');
    const wrong = parseQuiz({ ...quizJson, posted_answer: '别人', correct_answer: '那英' })!;
    expect(quizVerdict(wrong)).toBe('wrong');
  });

  it('我的答案回来是 URL 编码的：展示要还原成汉字，判对也要按还原后的比', () => {
    const encoded = parseQuiz({ ...quizJson, posted_answer: '%E5%91%B5%E5%91%B5', correct_answer: '呵呵' })!;
    expect(encoded.postedAnswer).toBe('呵呵');
    expect(quizVerdict(encoded)).toBe('correct');
    // 没有 %xx 的老数据原样返回
    expect(parseQuiz({ ...quizJson, posted_answer: '那英' })!.postedAnswer).toBe('那英');
  });

  it('提交答案走 /ceorl/poll/question/<id>/answer，且 answer 要 encodeURIComponent', async () => {
    const calls: Array<{ url: string; body: string; contentType: string }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({
        url: String(input),
        body: String(init?.body ?? ''),
        contentType: String((init?.headers as Record<string, string>)?.['Content-Type'] ?? ''),
      });
      if ((init?.method ?? 'GET') === 'POST') {
        return new Response(JSON.stringify({ ...quizJson, posted_answer: '那英', correct_answer: '那英' }), { status: 200 });
      }
      return new Response(JSON.stringify(quizJson), { status: 200 });
    }) as typeof fetch;

    const state = await fetchQuiz('11561595', 'ck12');
    expect(calls[0]?.url).toContain('/ceorl/poll/question/11561595');
    expect(calls[0]?.url).toContain('ck=ck12');
    expect(state?.title).toContain('冠军');

    const after = await submitQuiz('11561595', '那 英', 'ck12');
    expect(calls[1]?.url).toContain('/ceorl/poll/question/11561595/answer');
    // 提交必须是表单编码（JSON 会触发跨域 preflight，实测直接被挡）
    expect(calls[1]?.contentType).toContain('application/x-www-form-urlencoded');
    expect(new URLSearchParams(calls[1]!.body).get('answer')).toBe(encodeURIComponent('那 英'));
    expect(after.ok).toBe(true);
    expect(after.state?.postedAnswer).toBe('那英');
  });

  it('投票：选项与票数解析得出来，投票传逗号分隔的 option_ids', async () => {
    const pollJson = {
      id: '11570643',
      title: '下期你看谁',
      vote_limit: 2,
      voted_user_count: 10,
      options: [
        { id: '1', title: 'A', voted_user_count: 6, is_voted: false },
        { id: '2', title: 'B', voted_user_count: 4, is_voted: true },
      ],
    };
    const parsed = parsePoll(pollJson)!;
    expect(parsed.voteLimit).toBe(2);
    expect(parsed.options.map((o) => o.title)).toEqual(['A', 'B']);

    const calls: Array<{ url: string; body: string }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      calls.push({ url: String(input), body: String(init?.body ?? '') });
      return new Response(JSON.stringify({ ...pollJson, options: pollJson.options.map((o) => ({ ...o, is_voted: o.id === '1' })) }), {
        status: 200,
      });
    }) as typeof fetch;

    const after = await submitPoll('11570643', ['1', '2'], 'ck12');
    expect(calls[0]?.url).toContain('/ceorl/poll/11570643/vote');
    const form = new URLSearchParams(calls[0]!.body);
    expect(form.get('option_ids')).toBe('1,2');
    expect(form.get('ck')).toBe('ck12');
    expect(after.ok).toBe(true);
    expect(after.state?.options[0]?.isVoted).toBe(true);
  });

  it('接口 500 时老实返回 null，不假装成功', async () => {
    globalThis.fetch = (async () => new Response('boom', { status: 500 })) as typeof fetch;
    expect(await fetchQuiz('1', 'ck')).toBeNull();
    expect(await fetchPoll('1', 'ck')).toBeNull();
  });
});
