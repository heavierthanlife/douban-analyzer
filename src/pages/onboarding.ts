/**
 * 三分钟上手向导。
 *
 * 存在的理由：这个扩展第一次打开时是「一个空设置页 + 49 家供应商」。
 * 会用 AI 的人觉得没什么，没用过 API 的人到这一步就走了 —— 而他们才是
 * 「小范围给熟人用」时最需要照顾的那批人。
 *
 * 设计约束（用户明确要求过）：
 *  - 显眼，但别占地方：入口是一条 40px 高的横条，向导本体是浮层，点开才有
 *  - 可以回放：横条一直在，随时能重看；自动弹出只发生在「真没看过」的时候
 *
 * 这里只放**静态**文案，不接受任何运行时拼接的用户输入，所以直接写 innerHTML 是安全的。
 */

/** 看过就不再自动弹；横条永远留着，方便回放 */
export const ONBOARDING_SEEN_KEY = 'onboardingSeenAt';

export interface OnboardingStep {
  /** 步骤标题 */
  title: string;
  /** 一句话说明这一步要干什么 */
  lead: string;
  /** 具体条目（已排版好的 HTML，均为静态常量） */
  body: string;
}

export const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    title: '选一个 AI 供应商',
    lead: '分析用的「大脑」。选一家、填个 Key，就这么多。',
    body: `
      <ul class="ob-list">
        <li><b>现在就能跑</b>：设置里已经内置了一个<b>免费预设</b>，不填 Key 也能分析 ——
            但它是多人共用的免费额度、<b>效果一般</b>，下面第 2 步会说明怎么"轻蹬"。</li>
        <li><b>想正经用就换便宜的</b>：DeepSeek、智谱 GLM、Kimi、通义 —— 一个长帖通常几分钱。</li>
        <li>手里有别的 Key 也行：49 家里挑，或者填任意 <b>OpenAI 兼容地址</b>。</li>
        <li>列表里的 <i>plan</i> 标记表示这家有套餐/包月，跑量大更划算。</li>
      </ul>
      <div class="ob-tip">点下面的「去选供应商」，我在设置页左边把列表点亮给你看。</div>`,
  },
  {
    title: '填 API Key',
    lead: 'Key 相当于你的钱包密码，只存在这台电脑上。',
    body: `
      <ol class="ob-list ob-num">
        <li>到供应商官网后台申请一个 Key（形如 <code>sk-...</code>）。</li>
        <li>粘进右侧「API Key」输入框，点 <b>保存并使用</b>。</li>
        <li>顺手点一下 <b>测试连接</b> —— 绿字就是通了，红字会把原因说清楚。</li>
      </ol>
      <div class="ob-tip">Key 只写在浏览器本地存储里，不会上传到任何「我这边的服务器」——
      这个扩展没有服务器。分析时是浏览器<b>直接</b>把帖子发给你选的那家 AI。</div>`,
  },
  {
    title: '回豆瓣开始分析',
    lead: '真正干活的地方在豆瓣页面上，不在这个设置页。',
    body: `
      <ul class="ob-list">
        <li>打开任意<b>小组帖子</b>，右下角点 <b>🤖 AI 分析</b>；快捷键 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd>（Mac 是 ⌘）。</li>
        <li>在<b>小组列表页</b>，右下角是 <b>🎵 批量分析</b>，可以一次跑多帖。</li>
        <li>手机上整屏抽屉，<b>从顶部抓手往下滑</b>就能收起面板。</li>
      </ul>
      <div class="ob-tip">第一次跑建议挑个 100 层以内的小帖 —— 便宜、快，能立刻看出它靠不靠谱。</div>`,
  },
  {
    title: '结果怎么用',
    lead: '分析完不是读一段总结就结束了。',
    body: `
      <ul class="ob-list">
        <li>点正文里的 <b>#123</b> 楼层号，直接把那一层原文调出来看。</li>
        <li>结果底部 <b>「有疑问？来问我！」</b> 可以追问，不会再花一次全量分析的钱。</li>
        <li>顶部 <b>📜 历史</b> 存着所有跑过的帖；<b>📖 词典</b> 记本组黑话（🐭 → 某某）。</li>
        <li>分析前会先给一个 <b>预估费用</b>；设置页里的 <b>单次预算上限</b> 能兜住手滑。</li>
      </ul>
      <div class="ob-tip">全部记录都在本地，换电脑请用「设置 → 数据 → 导出 JSON」带走，没有云同步。</div>`,
  },
];

/** 给测试用的纯函数：走到第几步，以及按钮该叫什么 */
export function stepLabel(index: number, total = ONBOARDING_STEPS.length): {
  primary: string;
  isLast: boolean;
  prev: boolean;
} {
  const isLast = index >= total - 1;
  return {
    primary: isLast ? '知道了，开始用' : '下一步',
    isLast,
    prev: index > 0,
  };
}

/**
 * 「你现在用的是免费预设」这条提示。
 *
 * 单独拎出来是因为它有三个必须说清楚的点，而这三个点最容易让人踩坑：
 *  - 效果一般（比付费模型糙，别把它的结论当准）
 *  - 是多人共用的额度（RPM 100 / TPM 200 万），猛跑会被限流
 *  - 所以只能"轻蹬"：小帖试手、别开批量、被限流就歇一会儿
 *
 * 只在当前真的在用免费预设时注入 —— 已经换了自己 Key 的人不该再看到这段话。
 */
export const FREE_PRESET_NOTE = `
  <div class="ob-warn">
    <b>⚠️ 你现在用的是内置免费预设（天翼AI / xing4.1-preview）</b>
    <ul class="ob-list ob-num">
      <li>能跑通，但<b>效果一般</b>：话题分得粗、长楼的细节容易漏，别拿它当定论。</li>
      <li><b>要轻蹬</b>：额度是<b>多人共用</b>的（RPM 100 / TPM 200 万），
          一次别跑几百层的大楼 —— 先拿 <b>100 层以内</b>的小帖试手。</li>
      <li>别开<b>批量分析</b>（一次十几帖必然撞限流）。</li>
      <li>报「请求过于频繁」/ 429 就歇几分钟再试，不用重装卸载。</li>
    </ul>
    想正经用，就在右边换成自己的 Key —— 一个长帖也就几分钱，质量差一大截。
  </div>`;

export interface OnboardingOptions {
  /** 当前激活的是不是内置免费预设；是才注入上面那段提示 */
  freePresetActive?: boolean;
  /** 点「去选供应商」时把设置页滚到供应商卡片 */
  onPickProvider?: () => void;
  /** 关闭时回调（记 seen） */
  onClose?: () => void;
}

/**
 * 打开向导浮层。已存在就先移除，避免连点堆叠。
 */
export function openOnboarding(opts: OnboardingOptions = {}): void {
  document.querySelector('.ob-backdrop')?.remove();

  let index = 0;

  const backdrop = document.createElement('div');
  backdrop.className = 'ob-backdrop';
  backdrop.innerHTML = `
    <section class="ob-card" role="dialog" aria-modal="true" aria-label="三分钟上手">
      <div class="ob-head">
        <strong class="ob-title"></strong>
        <button class="ob-x" data-ob="close" aria-label="关闭">✕</button>
      </div>
      <div class="ob-dots" data-ob="dots"></div>
      <p class="ob-lead"></p>
      <div class="ob-body"></div>
      <div class="ob-foot">
        <button class="ob-ghost" data-ob="prev">上一步</button>
        <span class="ob-count"></span>
        <button class="primary" data-ob="next"></button>
      </div>
    </section>`;

  const q = <T extends HTMLElement>(sel: string): T =>
    backdrop.querySelector<T>(sel) as T;

  const close = (): void => {
    backdrop.remove();
    document.removeEventListener('keydown', onKey, true);
    opts.onClose?.();
  };

  const render = (): void => {
    const step = ONBOARDING_STEPS[index]!;
    q('.ob-title').textContent = step.title;
    q('.ob-lead').textContent = step.lead;
    const freeNote = index === 1 && opts.freePresetActive ? FREE_PRESET_NOTE : '';
    q('.ob-body').innerHTML = freeNote + step.body;
    const { primary, prev } = stepLabel(index);
    const nextBtn = q<HTMLButtonElement>('[data-ob="next"]');
    nextBtn.textContent = primary;
    q<HTMLButtonElement>('[data-ob="prev"]').style.visibility = prev ? 'visible' : 'hidden';
    q('.ob-count').textContent = `${index + 1} / ${ONBOARDING_STEPS.length}`;
    q('[data-ob="dots"]').innerHTML = ONBOARDING_STEPS.map(
      (_, i) => `<i class="${i === index ? 'on' : ''}"></i>`,
    ).join('');
    // 第一步挂「去选供应商」的快捷入口
    if (index === 0 && opts.onPickProvider) {
      const tip = backdrop.querySelector('.ob-tip');
      if (tip) {
        const btn = document.createElement('button');
        btn.className = 'ob-inline';
        btn.textContent = '去选供应商 →';
        btn.addEventListener('click', () => {
          close();
          opts.onPickProvider?.();
        });
        tip.appendChild(document.createElement('br'));
        tip.appendChild(btn);
      }
    }
  };

  const onKey = (ev: KeyboardEvent): void => {
    if (ev.key === 'Escape') {
      ev.stopPropagation();
      close();
    } else if (ev.key === 'ArrowRight' && index < ONBOARDING_STEPS.length - 1) {
      index += 1;
      render();
    } else if (ev.key === 'ArrowLeft' && index > 0) {
      index -= 1;
      render();
    }
  };

  backdrop.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement;
    if (target === backdrop) {
      close();
      return;
    }
    const act = target.closest<HTMLElement>('[data-ob]')?.dataset['ob'];
    if (act === 'close') close();
    else if (act === 'prev' && index > 0) {
      index -= 1;
      render();
    } else if (act === 'next') {
      if (index >= ONBOARDING_STEPS.length - 1) close();
      else {
        index += 1;
        render();
      }
    }
  });

  document.addEventListener('keydown', onKey, true);
  document.body.appendChild(backdrop);
  render();
}

/** 记录"看过了"，只在成功读完（或手动关掉）时写 */
export async function markOnboardingSeen(): Promise<void> {
  try {
    await chrome.storage.local.set({ [ONBOARDING_SEEN_KEY]: Date.now() });
  } catch {
    /* 存不进去不影响使用，下次再弹一次而已 */
  }
}

export async function hasSeenOnboarding(): Promise<boolean> {
  try {
    const got = (await chrome.storage.local.get(ONBOARDING_SEEN_KEY)) as Record<string, unknown>;
    return typeof got[ONBOARDING_SEEN_KEY] === 'number';
  } catch {
    return false;
  }
}
