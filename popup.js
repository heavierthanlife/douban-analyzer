// src/pages/popup.ts
var $ = (id) => document.getElementById(id);
async function initTheme() {
  let current = false;
  try {
    const stored = (await chrome.storage.local.get(["darkMode"]))["darkMode"];
    if (typeof stored === "boolean") current = stored;
  } catch {
  }
  document.body.classList.toggle("dark", current);
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local" || !("darkMode" in changes)) return;
    document.body.classList.toggle("dark", changes["darkMode"]?.newValue === true);
  });
}
void initTheme();
function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}
async function send(msg) {
  return await chrome.runtime.sendMessage(msg);
}
function download(filename, content, mime) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1e3);
}
async function activeTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}
function pageKindOf(url) {
  if (!url) return "other";
  if (/douban\.com\/group\/topic\/\d+/.test(url)) return "topic";
  if (/douban\.com\/group\/\d+/.test(url)) return "group";
  return "other";
}
async function refresh() {
  try {
    const info = await send({ type: "providers:info" });
    setText("p-name", info.providerName ?? "\u2014");
    setText("p-model", info.model || "\uFF08\u672A\u9009\uFF09");
    setText("p-key", info.hasKey ? "\u5DF2\u914D\u7F6E" : "\u672A\u914D\u7F6E");
    setText("p-perm", info.permission ? "\u5DF2\u6388\u6743" : "\u672A\u6388\u6743");
    const tab = await activeTab();
    const kind = pageKindOf(tab?.url);
    setText(
      "page-kind",
      kind === "topic" ? "\u5E16\u5B50\u8BE6\u60C5" : kind === "group" ? "\u5C0F\u7EC4\u5217\u8868" : "\u4E0D\u662F\u8C46\u74E3\u5C0F\u7EC4\u9875"
    );
    setText("p-ver", `v${chrome.runtime.getManifest().version}`);
    const analyzeBtn = $("act-analyze");
    const batchBtn = $("act-batch");
    const panelBtn = $("act-panel");
    analyzeBtn.disabled = kind !== "topic" || !info.hasKey || !info.model;
    analyzeBtn.textContent = kind === "group" ? "\u5C0F\u7EC4\u9875\uFF1A\u7528\u300C\u6279\u91CF\u5206\u6790\u300D" : "\u5206\u6790\u5F53\u524D\u5E16\u5B50";
    batchBtn.hidden = kind !== "group";
    batchBtn.disabled = kind !== "group";
    panelBtn.disabled = kind === "other";
    let taskLabel = "\u7A7A\u95F2";
    let busy = false;
    if (kind === "topic" && tab?.url) {
      const topicId = tab.url.match(/\/topic\/(\d+)/)?.[1] ?? "";
      if (topicId) {
        const res = await send({ type: "task:state", topicId });
        const task = res.task;
        if (task?.state === "running" || task?.state === "queued") {
          taskLabel = `\u8FD0\u884C\u4E2D ${task.percent}%`;
          busy = true;
        } else if (task?.state === "paused") {
          taskLabel = "\u5DF2\u6682\u505C\uFF08\u70B9\u9762\u677F\u7EE7\u7EED\uFF09";
          busy = true;
        } else if (task?.state === "done") {
          taskLabel = "\u5DF2\u5B8C\u6210\uFF08\u53EF\u770B\u7ED3\u679C\uFF09";
        } else if (task?.state === "error" || task?.state === "interrupted") {
          taskLabel = "\u4E0A\u6B21\u5931\u8D25\uFF0C\u53EF\u91CD\u8BD5";
        }
      }
    } else if (kind === "group") {
      const res = await send({ type: "batch:state" });
      const batch = res.batch;
      if (batch?.phase === "running") {
        taskLabel = `\u6279\u91CF\u8FD0\u884C\u4E2D ${batch.doneCount}/${batch.items.length}`;
        busy = true;
      } else if (batch?.phase === "paused") {
        taskLabel = "\u6279\u91CF\u5DF2\u6682\u505C";
        busy = true;
      } else if (batch?.phase === "done") {
        taskLabel = "\u6279\u91CF\u5DF2\u5B8C\u6210";
      }
    }
    const stateEl = $("task-state");
    stateEl.innerHTML = `<span class="pill${busy ? " busy" : ""}">${taskLabel}</span>`;
    const stats = await send({ type: "history:stats" });
    setText("h-count", `${stats.count} \u6761`);
    setText(
      "h-backup",
      stats.lastExportTime ? new Date(stats.lastExportTime).toLocaleString("zh-CN") : "\u8FD8\u6CA1\u6709\u5907\u4EFD"
    );
    setText(
      "hint",
      !info.hasKey ? "\u8FD8\u6CA1\u914D\u7F6E API Key\uFF0C\u5148\u6253\u5F00\u8BBE\u7F6E\u9875" : !info.model ? "\u8FD8\u6CA1\u9009\u62E9\u6A21\u578B\uFF0C\u5148\u6253\u5F00\u8BBE\u7F6E\u9875" : !info.permission ? `\u672A\u6388\u6743\u8BBF\u95EE ${info.originPattern}\uFF0C\u8BF7\u5728\u8BBE\u7F6E\u9875\u70B9\u4FDD\u5B58\u5E76\u6388\u6743` : ""
    );
  } catch (err) {
    setText("hint", `\u8BFB\u53D6\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
  }
}
async function openInPanel(target) {
  const tab = await activeTab();
  if (!tab?.id) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "panel:open", target });
    window.close();
  } catch {
    setText("hint", "\u9875\u9762\u8FD8\u6CA1\u52A0\u8F7D\u6269\u5C55\u811A\u672C\uFF0C\u5237\u65B0\u4E00\u4E0B\u8BD5\u8BD5");
  }
}
$("act-analyze").addEventListener("click", () => {
  void (async () => {
    const tab = await activeTab();
    if (!tab?.id) return;
    try {
      await chrome.tabs.sendMessage(tab.id, { type: "panel:open", target: "panel" });
      await chrome.tabs.sendMessage(tab.id, { type: "trigger-analysis" });
      window.close();
    } catch {
      setText("hint", "\u9875\u9762\u8FD8\u6CA1\u52A0\u8F7D\u6269\u5C55\u811A\u672C\uFF0C\u5237\u65B0\u4E00\u4E0B\u8BD5\u8BD5");
    }
  })();
});
$("act-batch").addEventListener("click", () => void openInPanel("batch"));
$("act-panel").addEventListener("click", () => void openInPanel("panel"));
$("act-history").addEventListener("click", () => void openInPanel("history"));
$("act-lexicon").addEventListener("click", () => void openInPanel("lexicon"));
$("act-export").addEventListener("click", () => {
  void (async () => {
    try {
      const res = await send({ type: "history:exportHtml" });
      if (!res.count) {
        setText("hint", "\u8FD8\u6CA1\u6709\u5386\u53F2\u8BB0\u5F55");
        return;
      }
      download(`douban-ai-history-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.html`, res.html, "text/html;charset=utf-8");
      setText("hint", `\u5DF2\u5BFC\u51FA ${res.count} \u6761\u5230\u4E0B\u8F7D\u76EE\u5F55`);
      await refresh();
    } catch (err) {
      setText("hint", `\u5BFC\u51FA\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
    }
  })();
});
$("act-backup").addEventListener("click", () => {
  void (async () => {
    try {
      const res = await send({ type: "backup:now" });
      setText("hint", res.ok ? `\u5DF2\u5907\u4EFD ${res.count} \u6761` : res.skipped ?? "\u5907\u4EFD\u5931\u8D25");
      await refresh();
    } catch (err) {
      setText("hint", `\u5907\u4EFD\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
    }
  })();
});
$("act-import").addEventListener("click", () => $("import-file").click());
$("import-file").addEventListener("change", () => {
  void (async () => {
    const input = $("import-file");
    const file = input.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      let entries = [];
      if (/\.html?$/i.test(file.name)) {
        const parsed = await send({ type: "history:parseHtml", text });
        entries = parsed.entries ?? [];
      } else {
        const parsed = JSON.parse(text);
        entries = Array.isArray(parsed) ? parsed : parsed.entries ?? [];
      }
      if (entries.length === 0) {
        setText("hint", "\u6587\u4EF6\u91CC\u6CA1\u6709\u53EF\u5BFC\u5165\u7684\u8BB0\u5F55");
        return;
      }
      const res = await send({ type: "history:import", entries });
      setText("hint", `\u5DF2\u5BFC\u5165 ${res.imported} \u6761\uFF08\u5DF2\u5B58\u5728\u7684\u4E0D\u8986\u76D6\uFF09`);
      await refresh();
    } catch (err) {
      setText("hint", `\u5BFC\u5165\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
    } finally {
      input.value = "";
    }
  })();
});
$("act-options").addEventListener("click", () => {
  void chrome.runtime.openOptionsPage();
});
void refresh();
