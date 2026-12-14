"use strict";
(() => {
  // src/ui/panel/styles.css
  var styles_default = `:host {
  all: initial;
}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u4E3B\u9898\u53D8\u91CF\uFF08\u552F\u4E00\u771F\u6E90\uFF09\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
   \u9762\u677F\u91CC\u6240\u6709\u989C\u8272\u90FD\u8D70\u53D8\u91CF\uFF1A.da-root \u662F\u4EAE\u8272\uFF0C.da-root.dark \u662F\u6697\u8272\u3002
   \u4E0D\u518D\u4F7F\u7528 @media (prefers-color-scheme)\uFF1A\u5426\u5219\u7CFB\u7EDF\u662F\u6697\u8272\u65F6\uFF0C
   \u7528\u6237\u624B\u52A8\u5207\u4EAE\u8272\u4F1A\u88AB\u5A92\u4F53\u67E5\u8BE2again\u538B\u56DE\u6697\u8272\uFF0C\u51FA\u6765\u5C31\u662F\u300C\u70B9\u660E\u6697\u90FD\u662F\u6697\u300D\u3002 */
.da-root {
  color-scheme: light;
  --da-bg: #ffffff;
  --da-fg: #1f2328;
  --da-fg-2: #3d444d;
  --da-muted: #6e7781;
  --da-head-bg: #f6f7f9;
  --da-border: #e6e8eb;
  --da-card: rgba(0, 0, 0, 0.035);
  --da-card-2: rgba(127, 127, 127, 0.07);
  --da-accent: #2e7d32;
  --da-accent-soft: rgba(46, 125, 50, 0.1);
  --da-accent-border: rgba(46, 125, 50, 0.45);
  --da-on-accent: #ffffff;
  --da-btn-bg: linear-gradient(135deg, #ffffff, #f1f6f1);
  --da-btn-fg: #1c6b28;
  --da-btn-border: rgba(46, 125, 50, 0.28);
  --da-btn-shadow: 0 6px 20px rgba(23, 53, 30, 0.16);
  --da-input-bg: #ffffff;
  --da-danger: #b3261e;
  --da-danger-bg: rgba(179, 38, 30, 0.08);
  --da-warn: #8a6d3b;
  --da-warn-bg: rgba(255, 193, 7, 0.12);
  --da-heat: #a5d6a7;
  /*
   * \u5305\u542B\u5757\uFF1A.da-root \u672C\u8EAB\u4E0D\u6E32\u67D3\u76D2\u5B50\uFF08\u5B83\u53EA\u662F\u6302\u8F7D\u70B9\uFF09\uFF0C\u4F46\u5FC5\u987B\u4E3A\u5185\u90E8\u7684
   * \u5F15\u7528\u6D6E\u5C42\u63D0\u4F9B\u5B9A\u4F4D\u53C2\u8003 \u2014\u2014 \u5426\u5219 position:absolute \u4F1A\u4EE5\u6574\u4E2A\u9875\u9762\u4E3A\u53C2\u7167\uFF0C
   * \u6D6E\u5C42\u5C31\u8DD1\u5230\u7F51\u9875\u9876\u7AEF\u53BB\u4E86\uFF08\u7528\u6237\u5B9E\u6D4B\u5230\u7684 bug\uFF09\u3002
   */
  position: fixed;
  inset: 0;
  z-index: 2147483002;
  pointer-events: none;
}
.da-root.dark {
  color-scheme: dark;
  --da-bg: #22262b;
  --da-fg: #e9ecef;
  --da-fg-2: #c3c9d1;
  --da-muted: #9aa4af;
  --da-head-bg: #2b3036;
  --da-border: #3a4048;
  --da-card: rgba(255, 255, 255, 0.055);
  --da-card-2: rgba(255, 255, 255, 0.075);
  --da-accent: #6fdc8c;
  --da-accent-soft: rgba(111, 220, 140, 0.14);
  --da-accent-border: rgba(111, 220, 140, 0.42);
  --da-on-accent: #10241a;
  --da-btn-bg: linear-gradient(135deg, #2b323a, #1d2228);
  --da-btn-fg: #8ee6a5;
  --da-btn-border: rgba(142, 230, 165, 0.28);
  --da-btn-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);
  --da-input-bg: #1b1f24;
  --da-danger: #f08a84;
  --da-danger-bg: rgba(240, 138, 132, 0.12);
  --da-warn: #e0b872;
  --da-warn-bg: rgba(224, 184, 114, 0.12);
  --da-heat: #3f7d52;
}
/* \u516D\u5957\u4E3B\u9898\uFF1A\u548C\u51C6\u539F\u751F\u89C6\u56FE\u5171\u7528 da_theme_v1\uFF08light / dark / mint / sepia / ocean / night\uFF09 */
.da-root[data-theme="mint"] {
  color-scheme: light;
  --da-bg: #eaf5ec;
  --da-fg: #1c2b21;
  --da-fg-2: #2f4637;
  --da-muted: #5f7266;
  --da-head-bg: #dff0e2;
  --da-border: #d6e8da;
  --da-card: #ffffff;
  --da-card-2: #e7f4ea;
  --da-accent: #2e963d;
  --da-accent-soft: rgba(46, 150, 61, 0.12);
  --da-accent-border: rgba(46, 150, 61, 0.45);
  --da-on-accent: #ffffff;
  --da-btn-bg: linear-gradient(135deg, #ffffff, #eaf5ec);
  --da-btn-fg: #1f7a34;
  --da-btn-border: rgba(46, 150, 61, 0.3);
  --da-input-bg: #ffffff;
  --da-heat: #93d6a1;
}
.da-root[data-theme="sepia"] {
  color-scheme: light;
  --da-bg: #f4ecdd;
  --da-fg: #3a3125;
  --da-fg-2: #524535;
  --da-muted: #7c6f5c;
  --da-head-bg: #ece1cc;
  --da-border: #e2d5bf;
  --da-card: #fffcf4;
  --da-card-2: #f0e7d5;
  --da-accent: #2f7d43;
  --da-accent-soft: rgba(47, 125, 67, 0.12);
  --da-accent-border: rgba(47, 125, 67, 0.45);
  --da-on-accent: #ffffff;
  --da-btn-bg: linear-gradient(135deg, #fffcf4, #f0e7d5);
  --da-btn-fg: #1f6b36;
  --da-btn-border: rgba(47, 125, 67, 0.3);
  --da-input-bg: #fffcf4;
  --da-heat: #9ac9a6;
}
.da-root[data-theme="ocean"] {
  color-scheme: light;
  --da-bg: #e9f2f9;
  --da-fg: #1a2a35;
  --da-fg-2: #2d4252;
  --da-muted: #5c7284;
  --da-head-bg: #ddebf6;
  --da-border: #d3e2ee;
  --da-card: #ffffff;
  --da-card-2: #e5f0f8;
  --da-accent: #1f7bb0;
  --da-accent-soft: rgba(31, 123, 176, 0.12);
  --da-accent-border: rgba(31, 123, 176, 0.45);
  --da-on-accent: #ffffff;
  --da-btn-bg: linear-gradient(135deg, #ffffff, #e9f2f9);
  --da-btn-fg: #166189;
  --da-btn-border: rgba(31, 123, 176, 0.3);
  --da-input-bg: #ffffff;
  --da-heat: #86c3e6;
}
.da-root[data-theme="night"] {
  color-scheme: dark;
  --da-bg: #0f1724;
  --da-fg: #e4ebf5;
  --da-fg-2: #c5d2e3;
  --da-muted: #93a5bb;
  --da-head-bg: #162133;
  --da-border: #29374a;
  --da-card: #182231;
  --da-card-2: #1e2a3b;
  --da-accent: #5aa9e6;
  --da-accent-soft: rgba(90, 169, 230, 0.18);
  --da-accent-border: rgba(90, 169, 230, 0.45);
  --da-on-accent: #0b1522;
  --da-btn-bg: linear-gradient(135deg, #1e2a3b, #141d2b);
  --da-btn-fg: #7cc0f5;
  --da-btn-border: rgba(90, 169, 230, 0.32);
  --da-btn-shadow: 0 6px 20px rgba(0, 0, 0, 0.5);
  --da-input-bg: #131c29;
  --da-danger: #f08a84;
  --da-danger-bg: rgba(240, 138, 132, 0.12);
  --da-warn: #e0b872;
  --da-warn-bg: rgba(224, 184, 114, 0.12);
  --da-heat: #2f6c9a;
}

.da-btn {
  position: fixed;
  right: 20px;
  bottom: 20px;
  z-index: 2147483000;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 16px;
  border: none;
  border-radius: 20px;
  background: var(--da-btn-bg);
  color: var(--da-btn-fg);
  border: 1px solid var(--da-btn-border);
  font: 500 14px/1.2 system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
  cursor: pointer;
  box-shadow: var(--da-btn-shadow);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}
.da-btn:hover {
  transform: translateY(-1px);
  box-shadow: var(--da-btn-shadow);
}
.da-btn[disabled] {
  opacity: 0.6;
  cursor: default;
  transform: none;
}

.da-panel {
  position: fixed;
  right: 20px;
  bottom: 76px;
  z-index: 2147483001;
  width: 440px;
  max-height: min(72vh, 720px);
  display: none;
  flex-direction: column;
  border-radius: 14px;
  background: var(--da-bg);
  color: var(--da-fg);
  font: 14px/1.6 system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.22), 0 0 0 1px var(--da-border);
  overflow: hidden;
}
.da-panel.open {
  display: flex;
}

/* \u6839\u8282\u70B9\u6574\u4F53\u4E0D\u62E6\u622A\u70B9\u51FB\uFF0C\u53EA\u6709\u771F\u7684\u63A7\u4EF6\u53EF\u70B9 */
.da-root > * {
  pointer-events: auto;
}
.da-root.dark .da-cite-card,
.da-root.dark .da-cite-backdrop {
  pointer-events: auto;
}
.da-cite-backdrop {
  pointer-events: auto;
}

/* \u53F3\u4E0B\u89D2\u62D6\u62FD\u628A\u624B\uFF1A\u8C03\u6574\u9762\u677F\u5BBD\u9AD8\uFF08\u5C3A\u5BF8\u4F1A\u8BB0\u4F4F\uFF0C\u4F4D\u7F6E\u53E6\u6709\u4E00\u5957\u8BB0\u5FC6\uFF09 */
.da-resize {
  position: absolute;
  right: 0;
  bottom: 0;
  width: 16px;
  height: 16px;
  z-index: 3;
  cursor: nwse-resize;
  opacity: 0.55;
  background: linear-gradient(135deg, transparent 48%, var(--da-border) 48%, var(--da-border) 62%, transparent 62%);
}
.da-resize:hover {
  opacity: 1;
}


.da-head {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
  padding: 9px 12px 8px;
  background: var(--da-head-bg);
  border-bottom: 1px solid var(--da-border);
  cursor: grab;
  user-select: none;
}

.da-title {
  display: flex;
  align-items: baseline;
  gap: 6px;
  width: 100%;
  min-width: 0;
  font-weight: 600;
  font-size: 13.5px;
  line-height: 1.4;
}

.da-title-text {
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.da-title-date {
  flex-shrink: 0;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 500;
  color: var(--da-muted);
  font-variant-numeric: tabular-nums;
}

.da-title-date[hidden] {
  display: none;
}

.da-head-actions {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  flex-wrap: wrap;
}
.da-icon {
  border: none;
  background: transparent;
  cursor: pointer;
  font-size: 15px;
  line-height: 1;
  padding: 4px 6px;
  border-radius: 6px;
  color: inherit;
  opacity: 0.7;
}
.da-icon:hover {
  opacity: 1;
  background: rgba(127, 127, 127, 0.12);
}
/* \u5386\u53F2\u6309\u94AE\uFF1A\u6709\u5386\u53F2\u65F6\u63CF\u8FB9\uFF0C\u672C\u5E16\u5206\u6790\u8FC7\u518D\u52A0\u4E00\u5708\u5185\u9634\u5F71\uFF08\u4E24\u6863\uFF0C\u4E00\u773C\u5206\u6E05\uFF09 */
.da-icon.wide.has-data {
  opacity: 1;
  color: var(--da-accent);
  background: var(--da-accent-soft);
  box-shadow: inset 0 0 0 1px var(--da-accent-border);
}
.da-icon.wide.has-current {
  box-shadow: inset 0 0 0 1.5px var(--da-accent);
}
.da-count {
  font-size: 10px;
  font-style: normal;
  margin-left: 3px;
  padding: 0 4px;
  border-radius: 6px;
  background: var(--da-accent);
  color: var(--da-on-accent);
  vertical-align: 1px;
}

.da-body {
  padding: 12px 14px 16px;
  overflow-y: auto;
  overscroll-behavior: contain;
  flex: 1;
}

.da-progress-label {
  font-size: 13px;
  color: var(--da-muted);
  margin-bottom: 8px;
}
.da-bar {
  height: 6px;
  border-radius: 3px;
  background: rgba(127, 127, 127, 0.2);
  overflow: hidden;
}
.da-bar > i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, var(--da-accent), var(--da-accent));
  transition: width 0.3s ease;
}
.da-stages {
  margin-top: 10px;
  font-size: 12px;
  color: var(--da-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.da-headline {
  font-size: 15px;
  font-weight: 600;
  line-height: 1.5;
  margin: 2px 0 10px;
}

.da-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 12px;
}
.da-chip {
  display: inline-block;
  font-size: 12px;
  padding: 3px 9px;
  border-radius: 10px;
  background: var(--da-accent-soft);
  color: var(--da-accent);
  white-space: nowrap;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  vertical-align: middle;
}


.da-heat {
  display: flex;
  align-items: flex-end;
  gap: 2px;
  height: 36px;
  margin-bottom: 14px;
}
.da-heat span {
  flex: 1;
  min-width: 2px;
  background: var(--da-heat);
  border-radius: 2px 2px 0 0;
}

.da-section-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--da-muted);
  letter-spacing: 0.04em;
  margin: 14px 0 6px;
  text-transform: uppercase;
}

.da-topic {
  padding: 8px 0;
  border-bottom: 1px dashed rgba(127, 127, 127, 0.25);
}
.da-topic:last-child {
  border-bottom: none;
}
.da-topic-head {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-bottom: 2px;
}
.da-topic-entity {
  font-weight: 600;
}
.da-topic-desc {
  font-size: 13px;
  color: var(--da-fg-2);
}

.da-cite {
  display: inline-block;
  font-size: 11px;
  margin: 4px 4px 0 0;
  padding: 1px 6px;
  border-radius: 8px;
  border: 1px solid var(--da-accent-border);
  color: var(--da-accent);
  cursor: pointer;
  background: transparent;
}

.da-cite:hover {
  background: var(--da-accent-soft);
}

.da-comment {
  padding: 7px 10px;
  margin-bottom: 6px;
  border-radius: 8px;
  background: rgba(127, 127, 127, 0.08);
  font-size: 13px;
}
.da-comment .da-why {
  color: var(--da-muted);
  font-size: 12px;
  margin-top: 2px;
}
.da-quote {
  border-left: 3px solid var(--da-accent);
  padding-left: 10px;
  margin: 6px 0;
  font-size: 13px;
  color: var(--da-fg-2);
}


.da-caveat {
  font-size: 12px;
  color: var(--da-warn);
  background: var(--da-warn-bg);
  border-radius: 8px;
  padding: 7px 10px;
  margin-top: 8px;
}
.da-warn {
  font-size: 12px;
  color: var(--da-warn);
  margin-top: 6px;
  opacity: 0.9;
}

.da-error {
  color: var(--da-danger);
  font-size: 13px;
  padding: 8px 10px;
  background: var(--da-danger-bg);
  border-radius: 8px;
}

.da-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 14px;
}
.da-action {
  font: inherit;
  font-size: 13px;
  padding: 6px 14px;
  border-radius: 16px;
  border: 1px solid var(--da-accent-border);
  background: transparent;
  color: var(--da-accent);
  cursor: pointer;
}
.da-action:hover {
  background: var(--da-accent-soft);
}
.da-action.ghost {
  border-color: rgba(127, 127, 127, 0.4);
  color: inherit;
  opacity: 0.8;
}


.da-foot {
  margin-top: 12px;
  font-size: 11px;
  color: var(--da-muted);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}

.da-muted {
  color: var(--da-muted);
  font-size: 13px;
}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u4EE3\u53F7\u8BCD\u5178\u62BD\u5C49 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.da-drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 2147483002;
  background: rgba(0, 0, 0, 0.42);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.da-drawer {
  width: min(760px, 100%);
  max-height: min(86vh, 900px);
  display: flex;
  flex-direction: column;
  background: var(--da-bg);
  color: var(--da-fg);
  border-radius: 14px;
  overflow: hidden;
  box-shadow: 0 18px 60px rgba(0, 0, 0, 0.35);
  font: 14px/1.6 system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
}

.da-drawer-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid var(--da-border);
}
.da-drawer-title {
  font-weight: 650;
  font-size: 15px;
}
.da-lex-pending {
  padding: 8px 16px 8px;
  font-size: 12px;
  color: var(--da-muted);
}
.da-lex-pending:empty {
  display: none;
}
.da-drawer-sub {
  font-size: 12px;
  opacity: 0.65;
  margin-top: 2px;
}
.da-drawer-body {
  padding: 14px 16px 20px;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.da-lex-toolbar {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
  margin-bottom: 12px;
}
.da-lex-toolbar .da-input {
  flex: 1;
  min-width: 140px;
}
.da-lex-section {
  margin-bottom: 14px;
}
.da-lex-section-title {
  display: flex;
  gap: 8px;
  align-items: baseline;
  font-size: 12px;
  font-weight: 650;
  color: var(--da-accent);
  padding-bottom: 4px;
  border-bottom: 1px solid var(--da-border);
  margin-bottom: 8px;
}
.da-lex-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background: var(--da-card-2);
  margin-bottom: 6px;
}
.da-lex-row.suggested {
  border: 1px dashed rgba(201, 162, 39, 0.5);
  background: rgba(201, 162, 39, 0.08);
}
.da-lex-row.archived {
  opacity: 0.6;
}
.da-lex-main {
  flex: 1;
  min-width: 0;
}
.da-lex-name {
  font-weight: 600;
}
.da-lex-aliases {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 4px;
}
.da-alias {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 12px;
  padding: 1px 8px;
  border-radius: 10px;
  background: var(--da-card-2);
}
.da-alias-x {
  border: none;
  background: transparent;
  cursor: pointer;
  color: inherit;
  opacity: 0.55;
  font-size: 12px;
  padding: 0 0 0 2px;
  line-height: 1;
}
.da-alias-x:hover {
  opacity: 1;
  color: var(--da-danger);
}
.da-lex-actions {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  justify-content: flex-end;
  max-width: 260px;
}
.da-mini {
  font: inherit;
  font-size: 12px;
  padding: 3px 9px;
  border-radius: 8px;
  border: 1px solid var(--da-border);
  background: transparent;
  color: var(--da-fg);
  cursor: pointer;
  white-space: nowrap;
}
.da-mini:hover {
  border-color: var(--da-accent);
}
.da-mini.primary {
  border-color: var(--da-accent-border);
  background: var(--da-accent-soft);
  color: var(--da-accent);
}
/* \u6E05\u7A7A/\u5371\u9669\u4F46\u53EF\u6062\u590D\u7684\u64CD\u4F5C\uFF1A\u67D4\u548C\u9AD8\u4EAE\uFF08warn \u8272\uFF0C\u6DF1\u6D45\u4E3B\u9898\u5171\u7528\u53D8\u91CF\uFF09 */
.da-mini.soft-warn {
  border-color: rgba(138, 109, 59, 0.4);
  background: var(--da-warn-bg);
  color: var(--da-warn);
}
.da-mini.soft-warn:hover {
  border-color: var(--da-warn);
}
.da-chip-provider {
  border-color: var(--da-accent-border);
  color: var(--da-accent);
}

.da-badge {
  display: inline-block;
  white-space: nowrap;
  vertical-align: middle;
  font-size: 10px;
  font-style: normal;
  padding: 1px 6px;
  border-radius: 8px;
  border: 1px solid rgba(127, 127, 127, 0.35);
  opacity: 0.85;
  margin-left: 4px;
}
.da-badge.manual {
  border-color: var(--da-accent-border);
  color: var(--da-accent);
}
.da-badge.ai {
  border-color: var(--da-warn);
  color: var(--da-warn);
}
.da-input {
  width: 100%;
  padding: 8px 10px;
  border-radius: 8px;
  border: 1px solid var(--da-border);
  background: transparent;
  color: var(--da-fg);
  font: inherit;
  margin-bottom: 8px;
  resize: vertical;
}
.da-input:focus {
  outline: 2px solid rgba(46, 125, 50, 0.35);
  outline-offset: 1px;
}
.da-lex-form-title {
  font-weight: 600;
  margin-bottom: 8px;
}
/* \u8BED\u6599 \u2192 \u5019\u9009\u8BCD / \u5F52\u5E76\u5EFA\u8BAE */
.da-lex-candidates {
  max-height: 320px;
  overflow-y: auto;
  border: 1px solid var(--da-border);
  border-radius: 8px;
  padding: 4px 8px;
  margin-bottom: 8px;
}
.da-candidate {
  display: flex;
  gap: 6px;
  align-items: baseline;
  padding: 3px 4px;
  border-radius: 6px;
  font-size: 12px;
  cursor: pointer;
}
.da-candidate.on {
  background: var(--da-accent-soft);
}
.da-candidate input {
  margin: 0;
}
.da-candidate-term {
  font-weight: 600;
  white-space: nowrap;
}
.da-manual-row {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  padding: 4px 2px;
  border-bottom: 1px dashed var(--da-border);
}
.da-manual-row .da-input {
  flex: 1;
  min-width: 160px;
  margin: 0;
}
.da-candidate-sample {
  color: var(--da-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
}

.da-toast {
  position: fixed;
  left: 50%;
  bottom: 28px;
  transform: translateX(-50%);
  z-index: 2147483003;
  background: var(--da-fg);
  color: var(--da-bg);
  padding: 9px 18px;
  border-radius: 20px;
  font: 13px/1.4 system-ui, -apple-system, "PingFang SC", sans-serif;
  box-shadow: var(--da-btn-shadow);
}

.da-undo-toast {
  position: fixed;
  left: 50%;
  bottom: 28px;
  transform: translateX(-50%);
  z-index: 2147483003;
  display: flex;
  align-items: center;
  gap: 10px;
  background: var(--da-fg);
  color: var(--da-bg);
  padding: 8px 10px 8px 16px;
  border-radius: 12px;
  font: 13px/1.4 system-ui, -apple-system, "PingFang SC", sans-serif;
  box-shadow: var(--da-btn-shadow);
}
.da-undo-toast .da-mini {
  background: transparent;
  color: var(--da-bg);
  border-color: currentColor;
}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u624B\u52A8\u6DF1\u8272\uFF08\u8DDF v2 \u4E00\u6837\u53EF\u5207\uFF0C\u4E0D\u5FC5\u4F9D\u8D56\u7CFB\u7EDF\u4E3B\u9898\uFF09 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */


/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u6279\u91CF\u5206\u6790\uFF08\u5C0F\u7EC4\u4E3B\u9898\u5217\u8868\u9875\uFF09 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.da-btn.busy {
  background: var(--da-accent-soft);
  color: var(--da-accent);
  border-color: var(--da-accent-border);
}
.da-btn.error {
  background: var(--da-bg);
  color: var(--da-fg);
  border-color: #d92d20;
}

.da-batch-loading {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 14px 4px;
  color: var(--da-muted);
  font-size: 13px;
}
.da-spinner {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  border: 2px solid rgba(127, 127, 127, 0.3);
  border-top-color: var(--da-accent);
  animation: da-spin 0.8s linear infinite;
}
@keyframes da-spin {
  to {
    transform: rotate(360deg);
  }
}

.da-batch-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 13px;
}
.da-batch-quick,
.da-batch-kw,
.da-batch-actions,
.da-history-actions,
.da-drawer-toolbar {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 8px;
}
.da-batch-kw .da-input {
  flex: 1;
  min-width: 120px;
}
.da-batch-summary {
  font-size: 12px;
  color: var(--da-muted);
  margin-bottom: 6px;
}
.da-batch-status {
  font-size: 13px;
  color: var(--da-fg);
  margin: 8px 0;
  min-height: 20px;
  word-break: break-all;
}
.da-batch-new {
  color: var(--da-warn);
  font-weight: 600;
}
.da-batch-fresh {
  font-size: 12px;
  color: var(--da-accent);
  margin-bottom: 6px;
}
.da-batch-list {
  max-height: 260px;
  overflow-y: auto;
  border: 1px solid var(--da-border);
  border-radius: 10px;
  padding: 4px;
  margin-bottom: 8px;
}
.da-batch-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 7px 6px;
  border-radius: 8px;
  border-bottom: 1px dashed var(--da-border);
  font-size: 12.5px;
  cursor: pointer;
}
.da-batch-row:last-child {
  border-bottom: none;
}
.da-batch-row .da-batch-check {
  margin-top: 3px;
  flex: 0 0 auto;
}
.da-batch-row:hover {
  background: var(--da-accent-soft);
}
.da-batch-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 3px;
}
.da-batch-title {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.4;
  font-weight: 500;
  word-break: break-word;
}
.da-batch-sub {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px 6px;
}
.da-batch-meta {
  color: var(--da-muted);
  font-size: 11px;
  white-space: nowrap;
}
.da-root.mobile .da-batch-list {
  max-height: 52vh;
}
.da-batch-confirm {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 8px;
}
.da-batch-confirm-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 5px 8px;
  border: 1px solid var(--da-border);
  border-left: 3px solid var(--da-accent);
  border-radius: 8px;
  background: transparent;
  font: inherit;
  font-size: 12px;
  color: inherit;
  text-align: left;
  cursor: pointer;
}
.da-batch-confirm-row.off {
  border-left-color: #f59e0b;
  opacity: 0.75;
}
.da-batch-toggle {
  font-size: 11px;
  white-space: nowrap;
  padding: 1px 8px;
  border-radius: 10px;
  border: 1px solid rgba(127, 127, 127, 0.35);
}
.da-batch-prog {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 200px;
  overflow-y: auto;
  margin: 8px 0;
}
.da-batch-prog-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  font-size: 12px;
  padding: 2px 4px;
  border-radius: 6px;
}
.da-batch-prog-row.done {
  color: var(--da-accent);
}
.da-batch-prog-row.failed {
  color: var(--da-danger);
}
.da-batch-prog-row.running {
  background: var(--da-accent-soft);
  font-weight: 600;
}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u5386\u53F2 / \u65E5\u5FD7 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.da-history-row {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  padding: 8px;
  border-radius: 10px;
  border: 1px solid var(--da-border);
  margin-bottom: 6px;
}
.da-history-row:hover {
  background: var(--da-accent-soft);
}
.da-check {
  margin-top: 4px;
  accent-color: var(--da-accent);
}
.da-log-row {
  display: grid;
  grid-template-columns: 82px 84px 1fr;
  gap: 6px;
  font-size: 12px;
  padding: 3px 4px;
  border-bottom: 1px solid var(--da-border);
}
.da-log-row.error .da-log-step {
  color: var(--da-danger);
}
.da-log-row.warn .da-log-step {
  color: var(--da-warn);
}
.da-log-time {
  color: var(--da-muted);
  font-variant-numeric: tabular-nums;
}
.da-log-step {
  color: var(--da-accent);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.da-log-title,
.da-log-detail {
  color: var(--da-fg-2);
  overflow: hidden;
  text-overflow: ellipsis;
}
.da-log-title {
  grid-column: 3;
}
.da-log-detail {
  grid-column: 1 / -1;
  color: var(--da-muted);
  font-size: 11px;
  word-break: break-all;
}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u6697\u8272 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */




/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u9762\u677F\u7A7A\u6001\u7684\u5165\u53E3\u5361\u7247\uFF08\u8BCD\u5178/\u5386\u53F2/\u8BED\u6599\uFF09 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */

.da-idle-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 12px;
}
.da-idle-link {
  display: flex;
  flex-direction: column;
  gap: 2px;
  text-align: left;
  padding: 10px 12px;
  border-radius: 10px;
  border: 1px solid var(--da-border);
  background: var(--da-card);
  color: var(--da-fg);
  font: inherit;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.da-idle-link:hover {
  border-color: var(--da-accent-border);
  background: var(--da-accent-soft);
}
.da-idle-title {
  font-size: 13px;
  font-weight: 600;
}
.da-idle-desc {
  font-size: 11.5px;
  color: var(--da-muted);
  line-height: 1.45;
}
.da-icon.wide {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 12px;
  padding: 3px 6px;
}

.da-lex-empty {
  margin: 8px 0;
  padding: 12px;
  border: 1px dashed var(--da-border);
  border-radius: 10px;
  background: var(--da-card);
}
.da-lex-empty .da-muted {
  font-size: 12.5px;
  line-height: 1.55;
}

/* \u9AD8\u8D5E Top5 \u539F\u6587 */
.da-top-liked {
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.da-top-liked-head {
  display: flex;
  align-items: center;
  gap: 6px;
}
.da-top-liked-text {
  font-size: 13px;
  line-height: 1.55;
  color: var(--da-fg-2);
  white-space: pre-wrap;
  word-break: break-word;
}

/* \u53EF\u6298\u53E0\u533A\u5757\uFF08\u4EE3\u53F7\u5BF9\u7167\u7B49\u957F\u5217\u8868\uFF09 */
.da-fold {
  margin: 14px 0 6px;
  border: 1px solid var(--da-border);
  border-radius: 10px;
  background: var(--da-card);
  overflow: hidden;
}
.da-fold-summary {
  cursor: pointer;
  padding: 8px 12px;
  font-size: 12px;
  font-weight: 600;
  color: var(--da-muted);
  letter-spacing: 0.04em;
  user-select: none;
  list-style: none;
}
.da-fold-summary::-webkit-details-marker {
  display: none;
}
.da-fold-summary::before {
  content: '\u25B8';
  display: inline-block;
  margin-right: 6px;
  transition: transform 0.15s ease;
  color: var(--da-accent);
}
.da-fold[open] > .da-fold-summary::before {
  transform: rotate(90deg);
}
.da-fold-summary:hover {
  color: var(--da-fg);
}
.da-fold-body {
  padding: 2px 12px 10px;
  border-top: 1px solid var(--da-border);
}

/* \u6279\u91CF\uFF1A\u5F00\u59CB\u5206\u6790\u56FA\u5B9A\u5728\u5E95\u680F\uFF0C\u5217\u8868\u518D\u957F\u4E5F\u70B9\u5F97\u5230 */
.da-batch-sticky {
  position: sticky;
  bottom: -16px;
  margin: 8px -14px -16px;
  padding: 10px 14px;
  background: var(--da-bg);
  border-top: 1px solid var(--da-border);
  z-index: 2;
}
.da-batch-quick {
  margin-bottom: 6px;
}

/* \u7ACB\u573A\u5206\u5E03\uFF1A\u6BD4\u4F8B\u6761 + \u8BBA\u70B9 + \u89C2\u70B9\u7C07 */
.da-stances { display: flex; flex-direction: column; gap: 10px; margin-bottom: 10px; }
.da-stance { border: 1px solid var(--da-border); border-radius: 10px; padding: 8px 10px; }
.da-stance-head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }
.da-stance-side {
  font-size: 12px; padding: 1px 7px; border-radius: 8px;
  background: var(--da-head-bg); color: var(--da-fg-2);
}
.da-stance-bar {
  height: 6px; border-radius: 3px; overflow: hidden;
  background: var(--da-card-2); margin: 6px 0 4px;
}
.da-stance-bar i { display: block; height: 100%; background: var(--da-accent); }
.da-stance-point { font-size: 13px; margin-top: 4px; }
.da-cluster {
  border-left: 3px solid var(--da-accent-border);
  padding: 2px 8px 6px; margin-bottom: 8px;
}

/* \u8FFD\u95EE\uFF1A\u7ED3\u679C\u533A\u5E95\u90E8\u7684\u5E38\u9A7B\u6761\uFF08sticky\uFF09\uFF0C\u6EDA\u5230\u54EA\u90FD\u80FD\u95EE */
.da-followup-bar {
  position: sticky;
  bottom: -12px;
  z-index: 12;
  margin: 14px -14px 0;
  padding: 8px 14px 10px;
  background: linear-gradient(to bottom, transparent, var(--da-bg) 18%);
  border-top: 1px solid var(--da-border);
  pointer-events: auto;
}
/* \u5165\u53E3\u6309\u94AE\uFF1A\u540C\u8272\u8C03\u4F46\u66F4\u4EAE\u3001\u66F4\u7C97\u3001\u5B57\u53F7\u66F4\u5927\uFF0C\u4E00\u773C\u80FD\u770B\u5230 */
.da-followup-toggle {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  justify-content: flex-start;
  border: 1px solid var(--da-accent-border);
  background: var(--da-accent-soft);
  color: var(--da-accent);
  border-radius: 10px;
  padding: 9px 12px;
  font: inherit;
  font-weight: 700;
  font-size: 15px;
  letter-spacing: 0.2px;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease, transform 0.1s ease;
}
.da-root.dark .da-followup-toggle {
  background: var(--da-accent-soft);
  color: var(--da-accent);
}
.da-followup-toggle:hover {
  border-color: var(--da-accent);
  background: var(--da-accent-soft);
  transform: translateY(-1px);
}
.da-followup-toggle:active { transform: none; }
.da-followup-toggle:focus-visible {
  outline: 2px solid var(--da-accent);
  outline-offset: 2px;
}
/* \u6807\u8BED\uFF1A\u548C\u6309\u94AE\u540C\u8272\u7CFB\uFF0C\u7A0D\u5FAE\u5F31\u4E00\u6863\uFF0C\u4E0D\u8DDF\u4E3B\u6309\u94AE\u62A2 */
.da-followup-hint {
  font-size: 13px;
  font-weight: 600;
  color: var(--da-accent);
  opacity: 0.85;
}
.da-followup-bar.open .da-followup-hint { display: none; }
/*
 * \u9996\u6B21\u5C55\u793A\u7684\u300C\u6781\u8F7B\u547C\u5438\u300D\uFF1A\u53EA\u63D0\u793A\u8FD9\u91CC\u6709\u4E1C\u897F\u53EF\u70B9\uFF0C\u4E0D\u62A2\u9605\u8BFB\u3002
 * \u53EA\u5728 .breathe \u5B58\u5728\u65F6\u751F\u6548\uFF08\u6E32\u67D3\u65F6\u6309 storage \u5224\u65AD\uFF09\uFF0C\u51E0\u79D2\u540E\u81EA\u52A8\u79FB\u9664\u3002
 */
.da-followup-toggle.breathe {
  animation: da-breathe 1.9s ease-in-out 3;
}
@keyframes da-breathe {
  0%, 100% {
    box-shadow: 0 0 0 0 var(--da-accent-soft);
    border-color: var(--da-accent-border);
  }
  50% {
    box-shadow: 0 0 0 4px var(--da-accent-soft);
    border-color: var(--da-accent);
  }
}
/* \u7528\u6237\u504F\u597D\u51CF\u5C11\u52A8\u6548\u65F6\u5B8C\u5168\u4E0D\u52A8 */
@media (prefers-reduced-motion: reduce) {
  .da-followup-toggle.breathe { animation: none; }
}

/* \u5C55\u5F00\u540E\u7684\u7BAD\u5934\u671D\u5411 */
.da-followup-chevron { margin-left: auto; font-size: 12px; opacity: 0.8; }
.da-followup-bar.open .da-followup-chevron { transform: rotate(180deg); }
.da-followup-panel { display: none; margin-top: 8px; }
.da-followup-bar.open .da-followup-panel { display: block; }
.da-followup-q {
  width: 100%; box-sizing: border-box; min-height: 52px; resize: vertical;
  border: 1px solid var(--da-border); border-radius: 10px; padding: 8px 10px;
  background: var(--da-input-bg); color: var(--da-fg); font: inherit;
}
.da-followup-row { display: flex; align-items: center; gap: 8px; margin-top: 8px; flex-wrap: wrap; }
.da-followup-status { font-size: 12px; color: var(--da-muted); margin-top: 6px; }
.da-followup-answer {
  margin-top: 8px; font-size: 13px; line-height: 1.65;
  max-height: 34vh; overflow-y: auto;   /* \u7B54\u6848\u81EA\u5DF1\u6EDA\uFF0C\u4E0D\u628A\u6574\u4E2A\u7ED3\u679C\u9875\u9876\u8DD1 */
}
.da-followup-cites { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
.da-followup-cites .da-cite { cursor: pointer; }

/* \u5386\u53F2\u8FFD\u95EE */
.da-saved-followup { border-left: 3px solid var(--da-border); padding: 2px 8px 6px; margin-bottom: 8px; }
.da-saved-q { font-weight: 600; font-size: 13px; }
.da-saved-a { font-size: 13px; white-space: pre-wrap; color: var(--da-fg-2); }

/* \u88AB\u9690\u85CF\u7684\u8BDD\u9898\uFF1A\u7559\u4E2A\u53EF\u6062\u590D\u7684\u5165\u53E3 */
.da-hidden-topics {
  display: flex; align-items: center; gap: 8px; margin: 6px 0;
  font-size: 12px;
}

/* \u5F15\u7528\u539F\u6587\u5F39\u5C42\uFF1A\u76D6\u5728\u9762\u677F\u4E0E\u5386\u53F2\u62BD\u5C49\u4E4B\u4E0A\uFF0C\u5173\u6389\u5C31\u56DE\u5230\u539F\u6765\u7684\u7ED3\u679C\u4F4D\u7F6E */
.da-cite-backdrop {
  /* \u53EA\u8D1F\u8D23"\u70B9\u5916\u9762\u5173\u95ED"\u7684\u906E\u7F69\uFF1B\u5361\u7247\u81EA\u5DF1\u7684\u4F4D\u7F6E\u7531 JS \u6309\u4E3B\u9762\u677F\u7B97 */
  position: fixed;
  inset: 0;
  z-index: 2147483005;
  background: transparent;   /* \u9ED8\u8BA4\u4E0D\u538B\u6697\uFF1A\u5F39\u5C42\u8D34\u5728\u9762\u677F\u5916\u4FA7\uFF0C\u906E\u4F4F\u9605\u8BFB\u4E0D\u5408\u9002 */
  animation: da-fade-in 0.12s ease;
}
/* \u8D34\u5728\u9762\u677F\u5185\u4FA7\u65F6\uFF08\u7A97\u53E3\u592A\u7A84\u653E\u4E0D\u4E0B\u5DE6\u4FA7\uFF09\u624D\u538B\u6697\uFF0C\u660E\u786E"\u8FD9\u662F\u4E2A\u6D6E\u5C42" */
.da-cite-backdrop.inside {
  background: rgba(0, 0, 0, 0.35);
}
.da-cite-card {
  position: fixed;
  width: 360px;
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  background: var(--da-bg);
  color: var(--da-fg);
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.28), 0 0 0 1px var(--da-border);
  overflow: hidden;
}
.da-cite-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  background: var(--da-head-bg);
  border-bottom: 1px solid var(--da-border);
}
.da-cite-floor { font-weight: 600; color: var(--da-accent); }
.da-cite-author { font-size: 12px; color: var(--da-muted); }
.da-cite-body {
  padding: 12px;
  font-size: 13px;
  line-height: 1.7;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.da-cite-foot {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-top: 1px solid var(--da-border);
}
@keyframes da-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u79FB\u52A8\u7AEF\uFF08Quetta / Android \u6269\u5C55\uFF09 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
/*
 * \u624B\u673A\u4E0A\u4E3B\u9762\u677F\u6539\u6210\u6574\u5C4F\u62BD\u5C49\uFF1A
 *  - 440px \u7684\u60AC\u6D6E\u7A97\u5728 360~430 \u7684\u7AD6\u5C4F\u91CC\u6839\u672C\u653E\u4E0D\u4E0B\uFF0C\u4F1A\u6A2A\u6EA2\u51FA\u5C4F\u5E55
 *  - \u5168\u5C4F\u540E\u9605\u8BFB\u533A\u66F4\u5927\uFF0C\u4E5F\u66F4\u7B26\u5408\u624B\u673A"\u4ECE\u4E0B\u5F80\u4E0A\u62BD"\u7684\u5FC3\u7406\u6A21\u578B
 *  - \u4E00\u5207\u53EF\u70B9\u533A\u57DF \u226544px\uFF08Material/HIG \u7684\u89E6\u63A7\u6700\u5C0F\u5C3A\u5BF8\uFF09
 */
.da-root.mobile .da-panel {
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  width: auto;
  height: auto;
  max-height: none;
  border-radius: 0;
  box-shadow: none;
}

/* \u9762\u677F\u9876\u90E8\u7559\u51FA\u72B6\u6001\u680F\uFF1A\u5145\u7535\u3001\u4FE1\u53F7\u90A3\u4E00\u884C\u4E0D\u8BE5\u88AB\u6807\u9898\u538B\u4F4F */
.da-root.mobile .da-head {
  padding-top: calc(10px + env(safe-area-inset-top, 0px));
  cursor: default;
  /* \u4E0B\u62C9\u5173\u95ED\u9700\u8981\u6D4F\u89C8\u5668\u628A\u624B\u52BF\u4EA4\u7ED9\u6211\u4EEC\uFF0C\u5426\u5219\u4F1A\u89E6\u53D1\u9875\u9762\u7684\u4E0B\u62C9\u5237\u65B0 */
  touch-action: pan-x;
}

.da-root.mobile .da-title {
  font-size: 15px;
}

/*
 * \u624B\u673A\u7AEF\u5FC5\u987B\u6709\u4E00\u4E2A"\u4E00\u773C\u5C31\u80FD\u770B\u89C1\u7684\u51FA\u53E3"\u3002
 *
 * \u684C\u9762\u7AEF\u628A \u2715 \u6392\u5728\u6309\u94AE\u6761\u6700\u540E\u6CA1\u95EE\u9898\uFF08\u4E00\u884C\u653E\u5F97\u4E0B\uFF09\uFF1B\u624B\u673A\u7AEF\u6309\u94AE\u6761\u662F\u6A2A\u5411\u6EDA\u52A8\u7684\uFF0C
 * \u2715 \u4E00\u5F00\u59CB\u5C31\u6EDA\u5728\u5C4F\u5E55\u5916\u9762 \u2014\u2014 \u7528\u6237\u627E\u4E0D\u5230\u5173\u95ED\uFF0C\u53EA\u80FD\u9000\u6D4F\u89C8\u5668\uFF0C\u6574\u4E2A\u9875\u9762\u90FD\u4E22\u4E86\u3002
 * \u6240\u4EE5\u628A \u2715 \u9489\u5728\u6807\u9898\u884C\u53F3\u7AEF\uFF1A\u6807\u9898\u884C\u4E0D\u5728\u6A2A\u5411\u6EDA\u52A8\u533A\u91CC\uFF0C\u6C38\u8FDC\u53EF\u89C1\u3002
 */
.da-title-close {
  display: none;
}

/* \u5B57\u5F62\u8D70\u4F2A\u5143\u7D20\uFF1A\u6309\u94AE\u91CC\u4E0D\u653E\u6587\u672C\u8282\u70B9\uFF0C\u522B\u628A .da-title \u7684 textContent \u5F04\u810F */
.da-root.mobile .da-title-close::before {
  content: '\u2715';
}

.da-root.mobile .da-title-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-left: auto;
  flex: 0 0 auto;
  min-width: 40px;
  min-height: 40px;
  margin-top: -8px;
  margin-bottom: -8px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: var(--da-fg);
  font-size: 17px;
  line-height: 1;
  cursor: pointer;
}

.da-root.mobile .da-title-close:active {
  background: var(--da-accent-soft);
}

/* \u9876\u90E8\u6293\u624B\uFF1A\u544A\u8BC9\u7528\u6237"\u8FD9\u91CC\u53EF\u4EE5\u5F80\u4E0B\u62D6"\uFF0C\u4E5F\u662F\u624B\u52BF\u6700\u7A33\u7684\u843D\u70B9 */
.da-grab {
  display: none;
}

.da-root.mobile .da-grab {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 14px;
  flex: 0 0 auto;
  touch-action: pan-x;
}

.da-root.mobile .da-grab > span {
  width: 40px;
  height: 4px;
  border-radius: 2px;
  background: var(--da-muted);
  opacity: 0.5;
}

/* \u64CD\u4F5C\u6309\u94AE\u6574\u6392\u53EF\u6EDA\u52A8\uFF0C\u4E0D\u518D\u6298\u884C\u628A\u6807\u9898\u6324\u6CA1 */
.da-root.mobile .da-head-actions {
  flex-wrap: nowrap;
  overflow-x: auto;
  justify-content: flex-start;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.da-root.mobile .da-head-actions::-webkit-scrollbar {
  display: none;
}

.da-icon[hidden] {
  display: none !important;
}

.da-root.mobile .da-icon {
  min-width: 44px;
  min-height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 17px;
  flex: 0 0 auto;
}

.da-root.mobile .da-body {
  padding: 12px 14px calc(20px + env(safe-area-inset-bottom, 0px));
  -webkit-overflow-scrolling: touch;
}

/* \u51C6\u539F\u751F\u89C6\u56FE\u63A5\u7BA1\u65F6\uFF0CAI \u5165\u53E3\u5DF2\u7ECF\u878D\u8FDB\u754C\u9762\u680F\uFF0C\u85CF\u6389\u53F3\u4E0B\u89D2\u6D6E\u52A8\u5706\u724C\u4E0D\u518D\u906E\u6321\u6587\u5B57 */
:host(.da-hide-trigger) .da-btn {
  display: none !important;
}

/* \u6D6E\u52A8\u6309\u94AE\uFF1A\u7D27\u8D34\u53F3\u4E0B\u89D2\uFF0C\u7D27\u51D1\u4E0D\u906E\u6321\u6B63\u6587 */
.da-root.mobile .da-btn {
  right: 12px;
  padding: 7px 12px;
  font-size: 13px;
  border-radius: 18px;
  transition: opacity 0.15s ease;
}

/* \u624B\u673A\u4E0A\u4E0D\u9700\u8981\u62D6\u62FD\u6539\u5C3A\u5BF8\u7684\u628A\u624B\uFF08\u9762\u677F\u5DF2\u7ECF\u662F\u5168\u5C4F\uFF09 */
.da-root.mobile .da-resize {
  display: none;
}

/* \u5F15\u7528\u5F39\u5C42\uFF1A\u6574\u5C4F\u8986\u76D6\uFF0C\u5B57\u53F7\u653E\u5927\u4FBF\u4E8E\u5C0F\u5C4F\u9605\u8BFB */
.da-root.mobile .da-cite-card {
  position: fixed;
  left: 0 !important;
  top: 0 !important;
  width: 100% !important;
  height: 100% !important;
  max-height: none;
  border-radius: 0;
}
.da-root.mobile .da-cite-body {
  font-size: 16px;
  line-height: 1.75;
  -webkit-overflow-scrolling: touch;
}

/* \u62BD\u5C49\uFF08\u5386\u53F2 / \u8BCD\u5178 / \u7EC4\u5185\u6C47\u603B\uFF09\uFF1A\u5E95\u90E8\u5F39\u51FA\u66F4\u65B9\u4FBF\u5355\u624B\u591F\u5230 */
.da-root.mobile .da-drawer-backdrop {
  padding: 0;
  align-items: flex-end;
}
.da-root.mobile .da-drawer {
  width: 100%;
  max-height: 88vh;
  border-radius: 16px 16px 0 0;
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.da-root.mobile .da-drawer-head {
  padding: 12px 14px;
  position: sticky;
  top: 0;
  background: var(--da-bg);
  z-index: 2;
}
.da-root.mobile .da-drawer-body {
  padding: 12px 14px 20px;
  -webkit-overflow-scrolling: touch;
}

/* \u62BD\u5C49\u91CC\u7684\u6B21\u8981\u6309\u94AE\uFF1A\u517C\u987E\u70B9\u6309\u624B\u611F\u548C\u6392\u5E03\u7D27\u51D1 */
.da-root.mobile .da-mini {
  min-height: 36px;
  padding: 5px 11px;
  font-size: 12.5px;
}
.da-root.mobile .da-batch-quick {
  gap: 5px;
  margin-bottom: 6px;
}
.da-root.mobile .da-batch-quick .da-mini,
.da-root.mobile .da-batch-kw .da-mini,
.da-root.mobile .da-lex-toolbar .da-mini {
  min-height: 28px;
  padding: 4px 9px;
  font-size: 12px;
  border-radius: 14px;
}
.da-root.mobile .da-batch-list {
  max-height: 50vh;
  overscroll-behavior: contain;
}
.da-root.mobile .da-history-list {
  max-height: none;
}
.da-root.mobile .da-lex-candidates {
  max-height: 45vh;
  overscroll-behavior: contain;
}
.da-root.mobile .da-drawer {
  max-height: 92vh;
}
.da-root.mobile .da-drawer-toolbar {
  gap: 5px;
}
.da-root.mobile .da-drawer-toolbar .da-input,
.da-root.mobile .da-lex-toolbar .da-input {
  flex: 1 1 100%;
  min-width: 0;
  font-size: 15px;
  min-height: 36px;
}
.da-root.mobile .da-history-actions .da-mini {
  min-height: 30px;
  padding: 4px 8px;
  font-size: 12px;
}
.da-root.mobile .da-history-row,
.da-root.mobile .da-lex-row {
  flex-wrap: wrap;
}
.da-root.mobile .da-history-row > .da-check {
  flex: 0 0 auto;
}
.da-root.mobile .da-history-row > .da-lex-main,
.da-root.mobile .da-lex-row > .da-lex-main {
  flex: 1 1 200px;
  min-width: 0;
}
.da-root.mobile .da-lex-actions {
  flex: 0 0 100%;
  width: 100%;
  max-width: none;
  justify-content: flex-end;
  margin-top: 4px;
  padding-top: 6px;
  border-top: 1px dashed var(--da-border);
}
.da-root.mobile .da-lex-actions .da-mini {
  min-height: 30px;
  padding: 4px 10px;
  font-size: 12px;
}
.da-root.mobile .da-manual-row {
  flex-wrap: wrap;
}
.da-root.mobile .da-manual-row .da-input {
  width: 100%;
  min-width: 0;
}
.da-root.mobile .da-action {
  min-height: 40px;
  padding: 7px 14px;
}

/* \u65B9\u6848 A\uFF1A\u7ED3\u679C\u9875\u62AC\u5934 Meta \u6781\u7B80 1 \u884C\u6298\u53E0\u6761\uFF08\u9ED8\u8BA4\u6536\u8D77\uFF09 */
.da-meta-fold {
  margin: 2px 0 10px;
  border: none;
  background: transparent;
}
.da-meta-fold > .da-fold-summary {
  padding: 3px 2px;
  font-size: 11.5px;
  font-weight: 500;
  letter-spacing: 0.01em;
  color: var(--da-muted);
}
.da-meta-fold > .da-fold-body {
  padding: 8px 10px;
  margin-top: 4px;
  border: 1px solid var(--da-border);
  border-radius: 8px;
  background: var(--da-card);
}

/* \u7EC4\u5185\u6C47\u603B\u5BCC\u6587\u672C\u5361\u7247\u6392\u7248\uFF08\u4FDD\u7559\u5BFC\u51FA Markdown \u6E90\u7801\uFF0C\u9605\u8BFB\u66F4\u7F8E\u89C2\uFF09 */
.da-digest-rich {
  font-size: 13.5px;
  line-height: 1.6;
  color: var(--da-fg);
}
.da-digest-rich h3 {
  margin: 12px 0 6px;
  font-size: 14px;
  font-weight: 700;
  color: var(--da-accent);
  display: flex;
  align-items: center;
  gap: 6px;
}
.da-digest-rich h4 {
  margin: 10px 0 6px;
  font-size: 13px;
  font-weight: 650;
  color: var(--da-fg);
}
.da-digest-rich blockquote {
  margin: 6px 0;
  padding: 8px 10px;
  border-left: 3px solid var(--da-accent);
  border-radius: 6px;
  background: var(--da-card);
  color: var(--da-fg-2);
  font-size: 12.5px;
}
.da-digest-rich ul,
.da-digest-rich ol {
  margin: 0 0 8px;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.da-digest-rich li {
  background: var(--da-card);
  border: 1px solid var(--da-border);
  border-radius: 8px;
  padding: 8px 10px;
  word-break: break-word;
}
.da-digest-rich .da-md-sub {
  margin-top: 4px;
  font-size: 12.5px;
  color: var(--da-fg-2);
  line-height: 1.5;
}
.da-digest-rich hr {
  border: none;
  border-top: 1px solid var(--da-border);
  margin: 12px 0 8px;
}
.da-digest-rich p {
  margin: 6px 0;
  font-size: 12.5px;
  color: var(--da-muted);
}

/* \u590D\u9009\u6846\u5728\u5C0F\u5C4F\u4E0A\u672C\u8EAB\u5F88\u5C0F\uFF0C\u7ED9\u5B83\u4E00\u5708\u547D\u4E2D\u533A */
.da-root.mobile .da-check {
  width: 18px;
  height: 18px;
}

/* \u8FFD\u95EE\u6761\uFF1A\u907F\u5F00\u5E95\u90E8\u5B89\u5168\u533A\uFF0C\u522B\u88AB\u624B\u52BF\u6761\u76D6\u4F4F */
.da-root.mobile .da-followup-bar {
  bottom: 0;
  padding-bottom: calc(10px + env(safe-area-inset-bottom, 0px));
}
.da-root.mobile .da-followup-q {
  font-size: 16px; /* iOS \u4E0A\u5C0F\u4E8E 16px \u4F1A\u89E6\u53D1\u81EA\u52A8\u653E\u5927 */
  min-height: 64px;
}
.da-root.mobile .da-followup-answer {
  max-height: 40vh;
}
.da-root.mobile .da-followup-cites .da-cite {
  min-height: 36px;
  padding: 4px 10px;
}

/* \u6B63\u6587\u91CC\u7684\u5F15\u7528\u6309\u94AE\u4E5F\u653E\u5927\uFF0C\u624B\u6307\u70B9\u5F97\u4E2D */
.da-root.mobile .da-cite {
  min-height: 34px;
  padding: 4px 10px;
  font-size: 12px;
}

/* \u5386\u53F2\u5217\u8868\u884C\uFF1A\u7ED9\u6574\u884C\u7559\u8DB3\u591F\u9AD8\u5EA6\uFF0C\u907F\u514D\u8BEF\u70B9\u5230\u5220\u9664 */
.da-root.mobile .da-history-row {
  padding: 10px;
  gap: 10px;
}

/* \u8F93\u5165\u6846\u7EDF\u4E00 16px \u9632\u81EA\u52A8\u7F29\u653E */
.da-root.mobile .da-input,
.da-root.mobile textarea {
  font-size: 16px;
}
`;

  // src/shared/text.ts
  function truncateWithEllipsis(s, max) {
    if (max <= 0) return "";
    const chars = [...s];
    if (chars.length <= max) return s;
    return chars.slice(0, Math.max(1, max - 1)).join("") + "\u2026";
  }
  function escapeHtml(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  // src/app/overlay-lock.ts
  var LOCK_SET_KEY = "__daOverlayLocks";
  var LOCK_CLOSERS_KEY = "__daOverlayClosers";
  var BACK_FN_KEY = "__daBack";
  function stateOf(win) {
    const keys = win[LOCK_SET_KEY] ?? (win[LOCK_SET_KEY] = /* @__PURE__ */ new Set());
    const closers = win[LOCK_CLOSERS_KEY] ?? (win[LOCK_CLOSERS_KEY] = /* @__PURE__ */ new Map());
    return { keys, closers };
  }
  function syncBridge(win, keys) {
    try {
      win.__DA_ANDROID__?.setOverlayOpen?.(keys.size > 0);
    } catch {
    }
  }
  function setNativeOverlayLock(key, open, closer) {
    const win = window;
    const { keys, closers } = stateOf(win);
    if (open) {
      keys.add(key);
      closers.delete(key);
      closers.set(key, closer);
    } else {
      keys.delete(key);
      closers.delete(key);
    }
    syncBridge(win, keys);
  }
  function runBack() {
    const win = window;
    const { closers } = stateOf(win);
    const entries = [...closers.entries()].reverse();
    for (const [key, closer] of entries) {
      if (!closer) continue;
      try {
        closer();
      } catch {
      }
      setNativeOverlayLock(key, false);
      return true;
    }
    return false;
  }
  function installBackHandler() {
    const win = window;
    if (win[BACK_FN_KEY]) return;
    win[BACK_FN_KEY] = () => runBack();
  }

  // src/analysis/aliases.ts
  var MIN_LATIN_COUNT = 2;
  var MAX_CANDIDATES = 72;
  var MAX_LATIN_CANDIDATES = 24;
  var MAX_CJK_CANDIDATES = 36;
  var MAX_EMOJI_CANDIDATES = 12;
  var MIN_EMOJI_COUNT = 3;
  var TONE_EMOJI = /* @__PURE__ */ new Set([
    "\u{1F602}",
    "\u{1F923}",
    "\u{1F605}",
    "\u{1F62D}",
    "\u{1F97A}",
    "\u{1FAE0}",
    "\u{1F914}",
    "\u{1F921}",
    "\u{1F6AC}",
    "\u{1F349}",
    "\u{1F642}",
    "\u{1F60A}",
    "\u{1F60D}",
    "\u{1F621}",
    "\u{1F44D}",
    "\u2764",
    "\u{1F525}",
    "\u2728",
    "\u{1F389}",
    "\u{1F480}",
    "\u{1F979}",
    "\u{1F62E}",
    "\u{1F634}",
    "\u{1F644}",
    "\u{1F611}",
    "\u{1F636}",
    "\u{1FAE1}",
    "\u{1F92A}"
  ]);
  var EMOJI_ONE = new RegExp("^\\p{Extended_Pictographic}\\uFE0F?$", "u");
  function isEmoji(term) {
    return EMOJI_ONE.test(term);
  }
  var MAX_SAMPLES = 2;
  var FUNCTION_CHARS = new Set(
    "\u7684\u4E86\u662F\u4E0D\u4E5F\u90FD\u5F88\u5C31\u8FD8\u5728\u6709\u6211\u4F60\u4ED6\u5979\u5B83\u8FD9\u90A3\u4E48\u5417\u5427\u554A\u5440\u5462\u7740\u8FC7\u628A\u88AB\u7ED9\u8BA9\u4ECE\u5230\u548C\u4E0E\u6216\u4F46\u800C\u4E14\u53EA\u53C8\u518D\u624D\u5DF2\u7ECF\u5982\u679C\u56E0\u4E3A\u6240\u4EE5\u7136\u800C\u4E8E\u662F\u5374\u5012\u7ADF\u7136\u5C45\u7136\u51E0\u4E4E\u5DEE\u4E0D\u591A\u591A\u5C11\u4E0A\u4E0B\u91CC\u5916\u524D\u540E\u4E2D\u95F4\u4E00\u4E2A\u4E9B\u70B9\u6837\u79CD\u6B21\u70B9\u513F\u5417\u561B\u5462".split("")
  );
  var BLACKLIST_TERMS = /* @__PURE__ */ new Set([
    "\u5237\u5230",
    "\u770B\u4E86",
    "\u770B\u5230",
    "\u542C\u7684",
    "\u89C9\u5F97",
    "\u611F\u89C9",
    "\u77E5\u9053",
    "\u95EE\u9898",
    "\u7C89\u4E1D",
    "\u6709\u4EBA",
    "\u51FA\u6765",
    "\u8D77\u6765",
    "\u4E0B\u6765",
    "\u4E0A\u6765",
    "\u8FC7\u6765",
    "\u56DE\u6765",
    "https",
    "http",
    "www",
    "com",
    "html",
    "repo",
    "\u89C9\u5F97",
    "\u4EE5\u4E3A",
    "\u4E4B\u524D",
    "\u4E4B\u540E",
    "\u4EE5\u540E",
    "\u4EE5\u524D",
    "\u65F6\u5019",
    "\u73B0\u5728",
    "\u771F\u7684",
    "\u597D\u50CF"
  ]);
  var URLISH = /^(https?|www|com|cn|net|html|htm|jpe?g|png|gif)$/i;
  var PROSE_TERMS = /* @__PURE__ */ new Set([
    "\u53EF\u80FD",
    "\u5F00\u59CB",
    "\u7B2C\u4E09",
    "\u76F4\u63A5",
    "\u5927\u6982",
    "\u5174\u8DA3",
    "\u8BA1\u5212",
    "\u8BA8\u8BBA",
    "\u6CA1\u770B",
    "\u611F\u89C9",
    "\u77E5\u9053",
    "\u73B0\u5728",
    "\u8BC4\u8BBA",
    "\u56E0\u4E3A",
    "\u6240\u4EE5",
    "\u4F46\u662F",
    "\u6216\u8005",
    "\u800C\u4E14",
    "\u867D\u7136",
    "\u4E8E\u662F",
    "\u7136\u540E",
    "\u5982\u679C",
    "\u4E5F\u8BB8",
    "\u5E94\u8BE5",
    "\u9700\u8981",
    "\u51C6\u5907",
    "\u53D1\u73B0",
    "\u8868\u793A",
    "\u786E\u5B9E",
    "\u5B8C\u5168",
    "\u57FA\u672C",
    "\u4E00\u822C",
    "\u5E73\u65F6",
    "\u7ECF\u5E38",
    "\u5076\u5C14",
    "\u7A81\u7136",
    "\u5C45\u7136",
    "\u7ADF\u7136",
    "\u679C\u7136",
    "\u4E00\u76F4",
    "\u7EC8\u4E8E",
    "\u91CD\u65B0",
    "\u7EE7\u7EED",
    "\u5176\u4ED6",
    "\u522B\u7684",
    "\u67D0\u4E9B",
    "\u5404\u79CD",
    "\u5168\u90E8",
    "\u6240\u6709",
    "\u6BCF\u4E2A",
    "\u8BC4\u8BBA",
    "\u8BC4\u8BBA\u533A",
    "\u5C0F\u7EA2\u4E66",
    "\u6296\u97F3",
    "\u5FAE\u535A",
    "\u76F4\u64AD",
    "\u89C6\u9891",
    "\u5B57\u5E55",
    "\u94FE\u63A5",
    "\u5730\u5740",
    "\u56FE\u7247",
    "\u5C01\u9762",
    "\u6807\u9898",
    "\u5185\u5BB9",
    "\u6D88\u606F",
    "\u901A\u77E5",
    "\u8BB0\u5F97",
    "\u751A\u81F3",
    "\u5C0F\u65F6",
    "\u672C\u6765",
    "\u610F\u601D",
    "\u53CD\u6B63",
    "\u5F53\u5E74",
    "\u624B\u673A",
    "\u5F53\u65F6",
    "\u722C\u697C",
    "\u4E0A\u9762",
    "\u4E0B\u9762",
    "\u524D\u9762",
    "\u540E\u9762",
    "\u5DE6\u53F3",
    "\u597D\u50CF",
    "\u4E00\u5B9A",
    "\u53EA\u662F",
    "\u5C31\u8FD9",
    "\u8FD9\u4E0D",
    "\u8FD9\u79CD",
    "\u90A3\u79CD"
  ]);
  function isFragmentOfCommonWord(term) {
    for (const word of [...PROSE_TERMS, ...STOP_TERMS]) {
      if (word.length > term.length && word.includes(term)) return true;
    }
    return false;
  }
  var LINK_CONTEXT = /https?:\/\/|www\.|xhslink|b23\.tv|bilibili|小红书|抖音/;
  var STOP_TERMS = /* @__PURE__ */ new Set([
    "\u54C8\u54C8",
    "\u54C8\u54C8\u54C8",
    "\u7B11\u6B7B",
    "\u771F\u7684",
    "\u4F46\u662F",
    "\u6240\u4EE5",
    "\u7136\u540E",
    "\u89C9\u5F97",
    "\u5176\u5B9E",
    "\u611F\u89C9",
    "\u4ECA\u5929",
    "\u6628\u5929",
    "\u660E\u5929",
    "\u521A\u624D",
    "\u73B0\u5728",
    "\u4EE5\u540E",
    "\u4EE5\u524D",
    "\u65F6\u5019",
    "\u4E1C\u897F",
    "\u4E8B\u60C5",
    "\u4E00\u4E2A",
    "\u8FD9\u4E2A",
    "\u90A3\u4E2A",
    "\u4EC0\u4E48",
    "\u600E\u4E48",
    "\u4E3A\u4EC0\u4E48",
    "\u6709\u6CA1\u6709",
    "\u662F\u4E0D\u662F",
    "\u53EF\u4EE5",
    "\u4E0D\u884C",
    "\u6CA1\u6709",
    "\u6211\u4EEC",
    "\u4F60\u4EEC",
    "\u4ED6\u4EEC",
    "\u5979\u4EEC",
    "\u5927\u5BB6",
    "\u81EA\u5DF1",
    "\u522B\u4EBA",
    "\u4EBA\u5BB6",
    "\u697C\u4E3B",
    "\u6C99\u53D1",
    "\u524D\u6392",
    "\u652F\u6301",
    "\u8C22\u8C22",
    "\u62B1\u6B49",
    "\u559C\u6B22",
    "\u8BA8\u538C",
    "\u597D\u770B",
    "\u96BE\u770B",
    "\u4E00\u6837",
    "\u4E00\u6837",
    "\u4E0D\u662F",
    "\u5C31\u662F",
    "\u8FD8\u6709",
    "\u4E5F\u662F",
    "\u90FD\u662F",
    "\u771F\u662F",
    "\u597D\u50CF",
    "\u5E94\u8BE5",
    "\u77E5\u9053",
    "\u4E0D\u77E5",
    "\u4E0D\u77E5\u9053",
    "\u770B\u5230",
    "\u542C\u8BF4",
    "\u5BF9\u554A",
    "\u662F\u7684",
    "\u5BF9\u7684",
    "\u786E\u5B9E",
    "\u5B8C\u5168",
    "\u8282\u76EE",
    "\u7EFC\u827A",
    "\u97F3\u7EFC",
    "\u8C46\u74E3",
    "\u5C0F\u7EC4",
    "\u5E16\u5B50",
    "\u697C\u5C42",
    "\u8BC4\u8BBA",
    "\u56DE\u590D",
    "\u697C\u4E0A",
    "\u7B2C\u4E00",
    "\u7B2C\u4E8C",
    "\u6700\u540E",
    "\u975E\u5E38",
    "\u7279\u522B",
    "\u6709\u70B9",
    "\u4E00\u70B9",
    "\u4E00\u4E9B",
    "\u8FD9\u6837",
    "\u90A3\u6837",
    "\u5982\u679C",
    "\u56E0\u4E3A",
    "\u867D\u7136",
    "\u800C\u4E14",
    "\u6216\u8005",
    "\u4E0D\u8FC7",
    "\u53EA\u662F",
    "\u5DF2\u7ECF",
    "\u8FD8\u5728",
    "\u8FD8\u662F"
  ]);
  function isLatin(s) {
    return /^[A-Za-z][A-Za-z0-9]*$/.test(s);
  }
  function looksLikeName(term) {
    if (/^[\d\s]+$/.test(term)) return false;
    if (isEmoji(term)) return !TONE_EMOJI.has(term.replace(/\uFE0F/g, ""));
    if (STOP_TERMS.has(term)) return false;
    if (BLACKLIST_TERMS.has(term.toLowerCase())) return false;
    if (PROSE_TERMS.has(term)) return false;
    if (URLISH.test(term)) return false;
    if (/^(.)\1+$/u.test(term)) return false;
    if (/^[\u4e00-\u9fff]+$/.test(term) && isFragmentOfCommonWord(term)) return false;
    if (/^[\u4e00-\u9fff]+$/.test(term)) {
      for (const ch of term) if (FUNCTION_CHARS.has(ch)) return false;
    }
    if (/^[\u4e00-\u9fff]{2,4}$/.test(term)) return true;
    if (/^[A-Za-z][A-Za-z0-9]{1,4}$/.test(term)) return true;
    return false;
  }
  function bump(map, term, context) {
    if (!looksLikeName(term)) return;
    if (LINK_CONTEXT.test(context)) return;
    const key = isLatin(term) ? term.toLowerCase() : term;
    const found = map.get(key);
    if (found) {
      found.count += 1;
      if (found.samples.length < MAX_SAMPLES && !found.samples.includes(context)) {
        found.samples.push(context);
      }
      return;
    }
    map.set(key, { count: 1, samples: [context], display: term });
  }
  function collectAliasCandidates(comments, ipLocations = []) {
    const map = /* @__PURE__ */ new Map();
    const banned = /* @__PURE__ */ new Set([...STOP_TERMS, ...ipLocations.filter((x) => x.length <= 3)]);
    for (const rawComment of comments) {
      const text = rawComment.text.replace(/https?:\/\/\S+|www\.\S+/gi, " ");
      if (!text.trim()) continue;
      const context = truncateWithEllipsis(text.replace(/\s+/g, " "), 40);
      for (const run of text.match(/[\u4e00-\u9fff]{2,}/g) ?? []) {
        const maxN = Math.min(4, run.length);
        for (let n = 2; n <= maxN; n += 1) {
          for (let i = 0; i + n <= run.length; i += 1) {
            const term = run.slice(i, i + n);
            if (banned.has(term)) continue;
            bump(map, term, context);
          }
        }
      }
      for (const token of text.match(/[A-Za-z][A-Za-z0-9]{1,4}/g) ?? []) {
        const upper = token.toUpperCase();
        const lower = token.toLowerCase();
        if (["the", "and", "you", "for", "not", "but", "all", "can", "get", "one", "are"].includes(lower)) {
          continue;
        }
        if (STOP_TERMS.has(token)) continue;
        if (token.length >= 2) bump(map, token, context);
        if (upper !== token && upper.length >= 2) bump(map, upper, context);
      }
      for (const m of text.matchAll(new RegExp("(\\p{Extended_Pictographic}\\uFE0F?)", "gu"))) {
        bump(map, m[1], context);
      }
      for (const m of text.matchAll(/[「“《]([^」”》]{2,8})[」”》]/g)) {
        const quoted = m[1];
        if (quoted) bump(map, quoted, context);
      }
    }
    const entries = [...map.entries()].filter(([term, bucket]) => {
      const th = isEmoji(term) ? MIN_EMOJI_COUNT : isLatin(term) ? MIN_LATIN_COUNT : term.length >= 3 ? 4 : 8;
      return bucket.count >= th;
    });
    const terms = entries.map(([term, bucket]) => ({ key: term, display: bucket.display }));
    const pruned = entries.filter(([term, bucket]) => {
      for (const other of terms) {
        if (other.key === term || other.key.length <= term.length) continue;
        if (!other.key.includes(term)) continue;
        const otherCount = map.get(other.key)?.count ?? 0;
        if (otherCount >= bucket.count) return false;
      }
      return true;
    });
    const ranked = pruned.map(([, bucket]) => ({ term: bucket.display, count: bucket.count, samples: bucket.samples })).sort((a, b) => b.count - a.count || b.term.length - a.term.length);
    const emojiRanked = ranked.filter((c) => isEmoji(c.term));
    const latinRanked = ranked.filter((c) => isLatin(c.term));
    const cjkRanked = ranked.filter((c) => !isLatin(c.term) && !isEmoji(c.term));
    const picked = [
      ...latinRanked.slice(0, MAX_LATIN_CANDIDATES),
      ...emojiRanked.slice(0, MAX_EMOJI_CANDIDATES),
      ...cjkRanked.slice(0, MAX_CJK_CANDIDATES)
    ];
    return picked.sort((a, b) => b.count - a.count || b.term.length - a.term.length).slice(0, MAX_CANDIDATES);
  }

  // src/ui/panel/harvest.ts
  var API = "https://m.douban.com/rexxar/api/v2";
  var PAGE = 100;
  var sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  async function getJson(url, signal, fetchImpl = fetch) {
    const resp = await fetchImpl(url, { credentials: "include", signal });
    if (!resp.ok) throw new Error(`HTTP ${resp.status}\uFF08${url.slice(-40)}\uFF09`);
    return await resp.json();
  }
  async function harvestGroup(opts) {
    const { groupId, groupName, maxTopics, titleFilter, onProgress, signal } = opts;
    const doFetch = opts.fetchImpl ?? fetch;
    const picked = [];
    let start = 0;
    while (picked.length < maxTopics && start < 600) {
      if (signal?.aborted) throw new Error("\u5DF2\u53D6\u6D88");
      const page = await getJson(
        `${API}/group/${groupId}/topics?start=${start}&count=50`,
        signal,
        doFetch
      );
      const rows = page.topics ?? [];
      if (rows.length === 0) break;
      for (const row of rows) {
        const title = String(row.title ?? "");
        const count = Number(row.comments_count ?? 0);
        if (title.includes(titleFilter) && count >= 50) picked.push(row);
        if (picked.length >= maxTopics) break;
      }
      start += rows.length;
      onProgress(`\u626B\u63CF\u5E16\u5B50\u5217\u8868\u2026 \u5DF2\u9009\u4E2D ${picked.length}/${maxTopics}`);
      await sleep(250);
    }
    if (picked.length === 0) throw new Error(`\u6CA1\u627E\u5230\u6807\u9898\u5305\u542B\u300C${titleFilter}\u300D\u7684\u5E16\u5B50`);
    const topics = [];
    let totalComments = 0;
    for (const [index, row] of picked.entries()) {
      if (signal?.aborted) throw new Error("\u5DF2\u53D6\u6D88");
      const topicId = String(row.id);
      const title = String(row.title ?? "");
      const out = { id: topicId, title, commentsCount: 0, c: [] };
      let offset = 0;
      try {
        while (true) {
          const page = await getJson(
            `${API}/group/topic/${topicId}/comments?start=${offset}&count=${PAGE}`,
            signal,
            doFetch
          );
          const list = page.comments ?? [];
          out.commentsCount = Number(page.total ?? 0);
          for (const c of list) {
            const text = String(c.text ?? "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
            if (!text) continue;
            out.c.push({
              t: text,
              v: Number(c.vote_count ?? 0) || 0,
              c: String(c.create_time ?? ""),
              n: String(c.author?.name ?? ""),
              i: String(c.ip_location ?? "")
            });
          }
          if (list.length === 0) break;
          offset += list.length;
          if (offset >= out.commentsCount) break;
          await sleep(300);
        }
      } catch (err) {
        onProgress(
          `\u8DF3\u8FC7\u300C${title.slice(0, 12)}\u300D\uFF1A${err instanceof Error ? err.message : String(err)}`
        );
        await sleep(800);
      }
      topics.push(out);
      totalComments += out.c.length;
      onProgress(
        `\u6293\u53D6\u4E2D ${index + 1}/${picked.length}\uFF1A${title.slice(0, 14)}\u2026 \u7D2F\u8BA1 ${totalComments} \u5C42`
      );
      await sleep(300);
    }
    const payload = {
      source: "douban-rexxar",
      groupId,
      groupName,
      titleFilter,
      harvestedAt: (/* @__PURE__ */ new Date()).toISOString(),
      topics
    };
    return {
      json: JSON.stringify(payload),
      filename: `douban-corpus-${groupId}-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`,
      topics: topics.length,
      comments: totalComments,
      corpus: topics
    };
  }
  function commentsFromCorpus(corpus) {
    const out = [];
    let floor = 0;
    for (const topic of corpus) {
      for (const c of topic.c ?? []) {
        floor += 1;
        out.push({
          id: `${topic.id}-${floor}`,
          floor,
          authorId: "",
          authorName: c.n,
          authorIsManager: false,
          text: c.t,
          likes: c.v,
          createdAt: c.c,
          ipLocation: c.i ?? "",
          folded: false,
          deleted: false,
          photos: 0,
          tags: []
        });
      }
    }
    return out;
  }
  function corpusFromJson(text) {
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed.topics)) throw new Error("\u4E0D\u662F\u672C\u63D2\u4EF6\u5BFC\u51FA\u7684\u8BED\u6599 JSON");
    return parsed.topics;
  }
  function downloadJson(filename, json) {
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1e4);
  }

  // src/ui/panel/lexicon-drawer.ts
  async function send(msg) {
    const res = await chrome.runtime.sendMessage(msg);
    if (res && typeof res === "object" && res.ok === false) {
      throw new Error(res.error ?? "\u64CD\u4F5C\u5931\u8D25");
    }
    return res;
  }
  function openLexiconDrawer(deps) {
    const state = {
      lexicon: null,
      seedPreset: null,
      loading: true,
      error: "",
      mode: { kind: deps.initialMode ?? "list" },
      filter: "",
      harvesting: false,
      harvestMsg: "",
      busy: false,
      busyText: "",
      actionError: ""
    };
    let groupId = deps.groupId ?? "";
    let groupName = deps.groupName ?? "";
    const backdrop = document.createElement("div");
    backdrop.className = "da-drawer-backdrop";
    backdrop.innerHTML = `<section class="da-drawer" role="dialog" aria-label="\u4EE3\u53F7\u8BCD\u5178">
    <header class="da-drawer-head">
      <div>
        <div class="da-drawer-title">\u{1F4D6} \u672C\u7EC4\u4EE3\u53F7\u8BCD\u5178</div>
        <div class="da-drawer-sub" data-role="sub"></div>
      </div>
      <button class="da-icon" data-act="close" title="\u5173\u95ED">\u2715</button>
    </header>
    <div class="da-lex-pending" data-role="pending"></div>
    <div class="da-drawer-body" data-role="body"></div>
  </section>`;
    (deps.container ?? deps.shadow).appendChild(backdrop);
    setNativeOverlayLock("lexicon", true, close);
    const body = backdrop.querySelector('[data-role="body"]');
    const sub = backdrop.querySelector('[data-role="sub"]');
    const pendingEl = backdrop.querySelector('[data-role="pending"]');
    function close() {
      setNativeOverlayLock("lexicon", false);
      backdrop.remove();
      deps.shadow.removeEventListener("keydown", onKey, true);
    }
    function onKey(ev) {
      const e = ev;
      if (e.key === "Escape") {
        e.stopPropagation();
        close();
      }
    }
    deps.shadow.addEventListener("keydown", onKey, true);
    async function ensureGroup() {
      if (groupId) return true;
      if (!deps.resolveGroup) return false;
      try {
        const info = await deps.resolveGroup();
        groupId = info.groupId;
        groupName = info.groupName || groupName;
        return Boolean(groupId);
      } catch {
        return false;
      }
    }
    async function reload() {
      state.loading = true;
      paint();
      if (!await ensureGroup()) {
        state.loading = false;
        state.error = "\u62FF\u4E0D\u5230\u8FD9\u4E2A\u5C0F\u7EC4\u7684\u4FE1\u606F\uFF08\u8C46\u74E3\u63A5\u53E3\u9700\u8981\u767B\u5F55\uFF0C\u6216\u6682\u65F6\u88AB\u9650\u6D41\uFF09\u3002\u70B9\u4E0A\u9762\u7684\u300C\u91CD\u8BD5\u300D\uFF0C\u6216\u5148\u5728\u8FD9\u4E2A\u9875\u9762\u4E0A\u5206\u6790\u4E00\u6B21\u518D\u6765\u3002";
        paint();
        return;
      }
      try {
        const res = await send({
          type: "lexicon:get",
          groupId,
          ...groupName ? { groupName } : {}
        });
        state.lexicon = res.lexicon;
        state.seedPreset = res.seedPreset ?? null;
        state.error = "";
      } catch (err) {
        state.error = err instanceof Error ? err.message : String(err);
      } finally {
        state.loading = false;
        paint();
      }
    }
    async function mutate(msg, okText) {
      try {
        const res = await send(msg);
        state.lexicon = res.lexicon;
        state.mode = { kind: "list" };
        deps.toast(okText);
      } catch (err) {
        deps.toast(err instanceof Error ? err.message : String(err));
      }
      paint();
    }
    function candidateRank(term) {
      if (/^[A-Za-z][A-Za-z0-9]*$/.test(term)) return 0;
      if (new RegExp("^\\p{Extended_Pictographic}", "u").test(term)) return 1;
      if (/^[\u4e00-\u9fff]+$/.test(term)) return 2;
      return 3;
    }
    function candidateType(term) {
      return ["\u7F29\u5199", "emoji", "\u4E2D\u6587", "\u5176\u5B83"][candidateRank(term)] ?? "\u5176\u5B83";
    }
    function shortText(s) {
      return s.length > 30 ? `${s.slice(0, 30)}\u2026` : s;
    }
    function sortPending(items) {
      return [...items].sort(
        (a, b) => candidateRank(a.term) - candidateRank(b.term) || b.topicIds.length - a.topicIds.length || a.term.localeCompare(b.term, "zh")
      );
    }
    function candidatesFromCorpus(corpus) {
      const comments = commentsFromCorpus(corpus);
      const locations = [
        ...new Set(corpus.flatMap((t) => (t.c ?? []).map((c) => c.i ?? "")).filter(Boolean))
      ];
      return collectAliasCandidates(comments, locations);
    }
    function showCandidates(items) {
      state.actionError = "";
      if (items.length === 0) {
        deps.toast("\u8BED\u6599\u91CC\u6CA1\u62BD\u51FA\u5019\u9009\u8BCD\uFF08\u697C\u5C42\u592A\u5C11\u6216\u5168\u662F\u8BED\u6C14\u8BCD\uFF09");
        return;
      }
      const sorted = [...items].sort(
        (a, b) => candidateRank(a.term) - candidateRank(b.term) || a.term.localeCompare(b.term, "zh")
      );
      state.mode = { kind: "candidates", items: sorted, picked: new Set(sorted.map((i) => i.term)) };
      paint();
    }
    function syncPickButtons(size) {
      const set = (act, text) => {
        const el = body?.querySelector(`[data-act="${act}"]`);
        if (el) el.textContent = text;
      };
      set("propose", `\u8BA9 AI \u5F52\u5E76\u6240\u9009\uFF08${size}\uFF09`);
      set("manual-open", `\u624B\u52A8\u586B\u5199\u6240\u9009\uFF08${size}\uFF09`);
    }
    async function proposeSelected() {
      const mode = state.mode;
      let picked;
      let origin;
      if (mode.kind === "candidates") {
        picked = mode.items.filter((c) => mode.picked.has(c.term));
        origin = "candidates";
      } else if (mode.kind === "pending") {
        picked = mode.items.filter((p) => mode.picked.has(p.term)).map((p) => ({ term: p.term, count: p.count, samples: p.samples ?? [] }));
        origin = "pending";
      } else {
        return;
      }
      if (picked.length === 0) {
        deps.toast("\u5148\u52FE\u9009\u5019\u9009\u8BCD");
        return;
      }
      state.busy = true;
      state.busyText = `AI \u5F52\u5E76\u4E2D\u2026\uFF08\u53EA\u53D1 ${picked.length} \u4E2A\u5019\u9009\u8BCD\uFF0C\u4E0D\u53D1\u6574\u4EFD\u8BED\u6599\uFF09`;
      state.actionError = "";
      paint();
      try {
        const res = await send({
          type: "lexicon:propose",
          groupId,
          groupName,
          candidates: picked.map((c) => ({ term: c.term, count: c.count, samples: c.samples }))
        });
        state.busy = false;
        if (!res.groups || res.groups.length === 0) {
          state.actionError = "\u6A21\u578B\u6CA1\u6709\u7ED9\u51FA\u53EF\u5F52\u5E76\u7684\u7EC4\uFF1A\u53EF\u80FD\u5019\u9009\u8BCD\u4E92\u4E0D\u76F8\u5173\uFF0C\u6216\u5C11\u9009\u4E86\u5173\u952E\u53EB\u6CD5\u3002";
          paint();
          return;
        }
        state.mode = {
          kind: "proposals",
          groups: res.groups,
          picked: new Set(res.groups.map((_, i) => i)),
          candidates: picked,
          origin
        };
        paint();
      } catch (err) {
        state.busy = false;
        state.actionError = err instanceof Error ? err.message : String(err);
        paint();
      }
    }
    async function applyProposals() {
      const mode = state.mode;
      if (mode.kind !== "proposals") return;
      const groups = [...mode.picked].sort((a, b) => a - b).map((i) => mode.groups[i]).filter((g) => Boolean(g));
      if (groups.length === 0) {
        deps.toast("\u5148\u52FE\u9009\u8981\u52A0\u5165\u7684\u7EC4");
        return;
      }
      state.busy = true;
      state.busyText = `\u5199\u5165\u672C\u7EC4\u8BCD\u8868\u2026\uFF08${groups.length} \u7EC4\uFF09`;
      state.actionError = "";
      paint();
      const owner = /* @__PURE__ */ new Map();
      for (const e of state.lexicon?.entries ?? []) {
        for (const a of e.aliases) owner.set(a, e.canonical);
      }
      let added = 0;
      let skipped = 0;
      try {
        for (const g of groups) {
          const existing = state.lexicon?.entries.some((e) => e.canonical === g.canonical && !e.archived);
          const aliases = g.aliases.filter((a) => !owner.has(a) || owner.get(a) === g.canonical);
          if (!existing && aliases.length === 0) {
            skipped += 1;
            continue;
          }
          const res = await send({
            type: "lexicon:add",
            groupId,
            groupName,
            canonical: g.canonical,
            aliases
          });
          state.lexicon = res.lexicon;
          for (const a of aliases) owner.set(a, g.canonical);
          added += 1;
        }
        deps.toast(`\u5DF2\u52A0\u5165 ${added} \u7EC4${skipped ? `\uFF0C\u8DF3\u8FC7 ${skipped} \u7EC4\uFF08\u53EB\u6CD5\u51B2\u7A81\uFF09` : ""}`);
        state.mode = added > 0 ? { kind: "save-preset", count: added, name: `${groupName || "\u672C\u7EC4"}\u9884\u8BBE` } : { kind: "list" };
      } catch (err) {
        state.actionError = err instanceof Error ? err.message : String(err);
      } finally {
        state.busy = false;
        paint();
      }
    }
    function rowHtml(entry, kind) {
      const chips2 = entry.aliases.map(
        (a) => `<span class="da-alias">${escapeHtml(a)}${kind === "confirmed" ? `<button class="da-alias-x" data-act="drop-alias" data-name="${escapeHtml(
          entry.canonical
        )}" data-alias="${escapeHtml(a)}" title="\u79FB\u9664\u8FD9\u4E2A\u53EB\u6CD5">\xD7</button>` : ""}</span>`
      ).join("");
      const actions = kind === "suggested" ? `<button class="da-mini primary" data-act="confirm" data-name="${escapeHtml(entry.canonical)}">\u786E\u8BA4</button>
           <button class="da-mini" data-act="delete" data-name="${escapeHtml(entry.canonical)}">\u4E0D\u8981</button>` : kind === "archived" ? `<button class="da-mini" data-act="unarchive" data-name="${escapeHtml(entry.canonical)}">\u6062\u590D</button>
             <button class="da-mini" data-act="delete" data-name="${escapeHtml(entry.canonical)}">\u5220\u9664</button>` : `<button class="da-mini" data-act="rename" data-name="${escapeHtml(entry.canonical)}">\u6539\u540D</button>
             <button class="da-mini" data-act="merge" data-name="${escapeHtml(entry.canonical)}">\u5E76\u5165\u2026</button>
             <button class="da-mini" data-act="add-alias" data-name="${escapeHtml(entry.canonical)}">\uFF0B\u53EB\u6CD5</button>
             <button class="da-mini" data-act="archive" data-name="${escapeHtml(entry.canonical)}">\u5F52\u6863</button>`;
      const badge = entry.source === "manual" ? '<i class="da-badge manual">\u624B\u52A8</i>' : entry.source === "import" ? '<i class="da-badge">\u5BFC\u5165</i>' : '<i class="da-badge ai">AI \u5EFA\u8BAE</i>';
      return `<div class="da-lex-row ${kind}">
      <div class="da-lex-main">
        <span class="da-lex-name">${escapeHtml(entry.canonical)}</span>
        ${badge}
        ${entry.usedIn > 0 ? `<i class="da-badge">\u7528\u8FC7 ${entry.usedIn} \u6B21</i>` : ""}
        <div class="da-lex-aliases">${chips2 || '<span class="da-muted" style="font-size:12px">\u8FD8\u6CA1\u6709\u5176\u5B83\u53EB\u6CD5</span>'}</div>
      </div>
      <div class="da-lex-actions">${actions}</div>
    </div>`;
    }
    function section(title, hint, rows) {
      if (!rows) return "";
      return `<div class="da-lex-section">
      <div class="da-lex-section-title">${title}<span class="da-muted">${hint}</span></div>
      ${rows}
    </div>`;
    }
    function bodyHtml() {
      if (state.loading) return '<div class="da-muted">\u8BFB\u53D6\u4E2D\u2026</div>';
      if (state.error)
        return `<div class="da-error">${escapeHtml(state.error)}</div>
        <div class="da-actions"><button class="da-action" data-act="retry">\u91CD\u8BD5</button></div>`;
      if (state.busy) {
        return `<div class="da-lex-form">
        <div class="da-muted">${escapeHtml(state.busyText || "\u5904\u7406\u4E2D\u2026")}</div>
      </div>`;
      }
      const lexicon = state.lexicon;
      const entries = lexicon?.entries ?? [];
      const filter = state.filter.trim();
      if (state.mode.kind === "add") {
        return `<div class="da-lex-form">
        <div class="da-lex-form-title">\u6DFB\u52A0\u4E00\u4E2A\u65B0\u6761\u76EE</div>
        <input class="da-input" data-role="add-name" placeholder="\u6B63\u5F0F\u540D\u79F0\uFF0C\u5982 \u5389\u5A1C" />
        <input class="da-input" data-role="add-aliases" placeholder="\u5176\u5B83\u53EB\u6CD5\uFF0C\u7528\u987F\u53F7\u6216\u9017\u53F7\u5206\u9694\uFF0C\u5982 ln\u3001\u5A1C\u5A1C" />
        <div class="da-actions">
          <button class="da-action" data-act="save-add">\u4FDD\u5B58</button>
          <button class="da-action ghost" data-act="cancel">\u53D6\u6D88</button>
        </div>
      </div>`;
      }
      if (state.mode.kind === "rename") {
        return `<div class="da-lex-form">
        <div class="da-lex-form-title">\u628A\u300C${escapeHtml(state.mode.canonical)}\u300D\u6539\u6210</div>
        <input class="da-input" data-role="rename-value" value="${escapeHtml(state.mode.value)}" />
        <div class="da-actions">
          <button class="da-action" data-act="save-rename" data-name="${escapeHtml(state.mode.canonical)}">\u4FDD\u5B58</button>
          <button class="da-action ghost" data-act="cancel">\u53D6\u6D88</button>
        </div>
      </div>`;
      }
      if (state.mode.kind === "merge") {
        const others = entries.filter(
          (e) => e.canonical !== state.mode.kind && !e.archived
        );
        const options = others.map((e) => `<option value="${escapeHtml(e.canonical)}">${escapeHtml(e.canonical)}</option>`).join("");
        return `<div class="da-lex-form">
        <div class="da-lex-form-title">\u300C${escapeHtml(state.mode.canonical)}\u300D\u5176\u5B9E\u662F\u540C\u4E00\u4E2A\u4EBA\uFF1F\u5E76\u5165\u5230\uFF1A</div>
        <select class="da-input" data-role="merge-target">${options || '<option value="">\u6CA1\u6709\u5176\u5B83\u6761\u76EE</option>'}</select>
        <div class="da-actions">
          <button class="da-action" data-act="save-merge" data-name="${escapeHtml(state.mode.canonical)}">\u5E76\u5165</button>
          <button class="da-action ghost" data-act="cancel">\u53D6\u6D88</button>
        </div>
      </div>`;
      }
      if (state.mode.kind === "alias") {
        return `<div class="da-lex-form">
        <div class="da-lex-form-title">\u7ED9\u300C${escapeHtml(state.mode.canonical)}\u300D\u518D\u52A0\u4E00\u4E2A\u53EB\u6CD5</div>
        <input class="da-input" data-role="alias-value" placeholder="\u5982 zxz\u3001\u5468\u53EF\u3001\u53EF\u53EF" />
        <div class="da-actions">
          <button class="da-action" data-act="save-alias" data-name="${escapeHtml(state.mode.canonical)}">\u4FDD\u5B58</button>
          <button class="da-action ghost" data-act="cancel">\u53D6\u6D88</button>
        </div>
      </div>`;
      }
      if (state.mode.kind === "harvest") {
        return `<div class="da-lex-form">
        <div class="da-lex-form-title">\u5BFC\u51FA\u672C\u7EC4\u8BED\u6599\uFF08\u7ED9\u6211\u7B97\u8BCD\u5178\u7528\uFF09</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          \u5728\u9875\u9762\u4E0A\u4E0B\u6587\u91CC\u6293\u53D6\uFF0C\u81EA\u52A8\u5E26\u4F60\u7684\u8C46\u74E3\u767B\u5F55\u6001\u3002\u5BFC\u51FA\u7684\u662F\u7D27\u51D1 JSON\uFF0C\u53EA\u542B\u697C\u5C42\u6B63\u6587/\u8D5E\u6570/\u65F6\u95F4/\u6635\u79F0/\u5C5E\u5730\u3002
        </p>
        <div class="row" style="display:flex;gap:8px">
          <input class="da-input" data-role="harvest-count" type="number" min="1" max="60" value="20" style="max-width:90px" />
          <input class="da-input" data-role="harvest-filter" value="\u95F2\u804A\u697C" style="flex:1" placeholder="\u6807\u9898\u5305\u542B\u2026" />
        </div>
        <label class="da-mini" style="display:flex;align-items:center;gap:4px;margin:8px 0">
          <input type="checkbox" data-role="harvest-dict" checked />
          \u987A\u4FBF\u62BD\u8BCD\u5178\u5019\u9009\uFF08\u672C\u5730\u7EDF\u8BA1\uFF0C\u4E0D\u4E0A\u4F20\uFF09
        </label>
        <div class="da-actions">
          <button class="da-action" data-act="start-harvest">\u5F00\u59CB\u5BFC\u51FA</button>
          <button class="da-action ghost" data-act="import-corpus">\u5BFC\u5165\u4E4B\u524D\u7684\u8BED\u6599</button>
          <button class="da-action ghost" data-act="cancel">\u53D6\u6D88</button>
        </div>
        <div data-role="harvest-status" class="da-muted" style="font-size:12px;margin-top:8px"></div>
      </div>`;
      }
      if (state.mode.kind === "import") {
        return `<div class="da-lex-form">
        <div class="da-lex-form-title">\u6279\u91CF\u5BFC\u5165\uFF08\u4E00\u884C\u4E00\u6761\uFF1A<code>\u6B63\u5F0F\u540D = \u53EB\u6CD51\u3001\u53EB\u6CD52</code>\uFF09</div>
        <textarea class="da-input" data-role="import-text" rows="8" placeholder="\u5389\u5A1C = ln\u3001\u5A1C\u5A1C&#10;\u8BB8\u98DE = xf\u3001\u98DE\u98DE"></textarea>
        <div class="da-actions">
          <button class="da-action" data-act="save-import">\u5BFC\u5165</button>
          <button class="da-action ghost" data-act="cancel">\u53D6\u6D88</button>
        </div>
      </div>`;
      }
      if (state.mode.kind === "export") {
        return `<div class="da-lex-form">
        <div class="da-lex-form-title">\u590D\u5236\u4E0B\u9762\u8FD9\u6BB5\u5C31\u80FD\u5907\u4EFD\u6216\u5206\u4EAB\u7ED9\u540C\u597D</div>
        <textarea class="da-input" data-role="export-text" rows="8" readonly></textarea>
        <div class="da-actions">
          <button class="da-action" data-act="copy-export">\u590D\u5236</button>
          <button class="da-action ghost" data-act="cancel">\u8FD4\u56DE</button>
        </div>
      </div>`;
      }
      if (state.mode.kind === "manual") {
        const m = state.mode;
        const canonicals = [
          ...new Set(
            (state.lexicon?.entries ?? []).filter((e) => !e.archived).map((e) => e.canonical)
          )
        ];
        return `<div class="da-lex-form">
        <div class="da-lex-form-title">\u624B\u52A8\u6536\u5F55 ${m.items.length} \u4E2A\u5019\u9009\u8BCD</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          \u6BCF\u884C\u586B\u5B83\u5BF9\u5E94\u7684\u6B63\u5F0F\u540D\uFF08\u4F8B\u5982 \u{1F41F} \u2192 \u865E\u4E66\u6B23\uFF09\u3002\u7559\u7A7A\u7684\u4E0D\u6536\u5F55\uFF1B\u5DF2\u6709\u8BCD\u6761\u4F1A\u81EA\u52A8\u5408\u5E76\u53EB\u6CD5\u3002
        </p>
        <datalist id="da-canonicals">${canonicals.map((c) => `<option value="${escapeHtml(c)}"></option>`).join("")}</datalist>
        <div class="da-lex-candidates">
          ${m.items.map(
          (p) => `<div class="da-manual-row">
                <span class="da-candidate-term">${escapeHtml(p.term)}</span>
                <span class="da-muted">${candidateType(p.term)} \xB7 ${p.count} \u6B21${p.topicIds.length ? ` \xB7 ${p.topicIds.length} \u4E2A\u5E16\u5B50` : ""}</span>
                <input class="da-input" data-role="manual-value" data-term="${escapeHtml(
            p.term
          )}" list="da-canonicals" placeholder="\u5BF9\u5E94\u6B63\u5F0F\u540D\uFF0C\u5982 \u865E\u4E66\u6B23" />
              </div>`
        ).join("")}
        </div>
        <div class="da-actions">
          <button class="da-action" data-act="manual-save">\u4FDD\u5B58\u5E76\u52A0\u5165\u8BCD\u8868</button>
          <button class="da-action ghost" data-act="cancel">\u53D6\u6D88</button>
        </div>
        ${state.actionError ? `<div class="da-error">${escapeHtml(state.actionError)}</div>` : ""}
      </div>`;
      }
      if (state.mode.kind === "pending") {
        const m = state.mode;
        return `<div class="da-lex-form">
        <div class="da-lex-form-title">\u6512\u8BC1\u636E\u7684\u5019\u9009\u8BCD\uFF1A${m.items.length} \u4E2A</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          \u8FD9\u91CC\u53EA\u662F\u672C\u5730\u7EDF\u8BA1\uFF08\u51FA\u73B0\u6B21\u6570 / \u51FA\u73B0\u8FC7\u7684\u5E16\u5B50\u6570\uFF09\uFF0C\u8FD8\u4E0D\u662F\u7ED3\u8BBA\u3002
          \u52FE\u9009\u540E\u4EA4\u7ED9 AI \u5F52\u5E76\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u5199\u8FDB\u8BCD\u8868\uFF1B\u4E0D\u7528\u7B49\u5230\u8FBE\u5230\u81EA\u52A8\u9608\u503C\u3002
        </p>
        <div class="da-lex-candidates">
          ${m.items.map(
          (p) => `<label class="da-candidate ${m.picked.has(p.term) ? "on" : ""}">
                <input type="checkbox" data-act="pick-pending" data-term="${escapeHtml(p.term)}" ${m.picked.has(p.term) ? "checked" : ""} />
                <span class="da-candidate-term">${escapeHtml(p.term)}</span>
                <span class="da-muted">${candidateType(p.term)} \xB7 ${p.count} \u6B21 \xB7 ${p.topicIds.length} \u4E2A\u5E16\u5B50</span>
                ${p.samples?.[0] ? `<span class="da-candidate-sample">${escapeHtml(shortText(p.samples[0]))}</span>` : ""}
              </label>`
        ).join("")}
        </div>
        <div class="da-actions">
          <button class="da-mini" data-act="pick-all-pending">\u5168\u9009</button>
          <button class="da-mini" data-act="pick-none-pending">\u6E05\u7A7A</button>
          <button class="da-action" data-act="manual-open" data-source="pending">\u624B\u52A8\u586B\u5199\u6240\u9009\uFF08${m.picked.size}\uFF09</button>
          <button class="da-action ghost" data-act="propose">\u8BA9 AI \u5F52\u5E76\u6240\u9009\uFF08${m.picked.size}\uFF09</button>
          <button class="da-action ghost" data-act="cancel">\u8FD4\u56DE</button>
        </div>
        ${state.actionError ? `<div class="da-error">${escapeHtml(state.actionError)}</div>` : ""}
      </div>`;
      }
      if (state.mode.kind === "candidates") {
        const m = state.mode;
        return `<div class="da-lex-form">
        <div class="da-lex-form-title">\u4ECE\u8BED\u6599\u91CC\u62BD\u5230 ${m.items.length} \u4E2A\u5019\u9009\u8BCD</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          \u7EAF\u672C\u5730\u7EDF\u8BA1\uFF0C\u6CA1\u6709\u82B1\u6A21\u578B\u94B1\u3002\u52FE\u9009\u8981\u4EA4\u7ED9 AI \u5F52\u5E76\u7684\u8BCD\uFF1B\u62FF\u4E0D\u51C6\u7684\u53EF\u4EE5\u4E0D\u9009\u3002
        </p>
        <div class="da-lex-candidates">
          ${m.items.map(
          (c) => `<label class="da-candidate ${m.picked.has(c.term) ? "on" : ""}">
                <input type="checkbox" data-act="pick-term" data-term="${escapeHtml(c.term)}" ${m.picked.has(c.term) ? "checked" : ""} />
                <span class="da-candidate-term">${escapeHtml(c.term)}</span>
                <span class="da-muted">${candidateType(c.term)} \xB7 ${c.count} \u6B21</span>
                ${c.samples[0] ? `<span class="da-candidate-sample">${escapeHtml(shortText(c.samples[0]))}</span>` : ""}
              </label>`
        ).join("")}
        </div>
        <div class="da-actions">
          <button class="da-mini" data-act="pick-all-candidates">\u5168\u9009</button>
          <button class="da-mini" data-act="pick-none-candidates">\u6E05\u7A7A</button>
          <button class="da-action" data-act="manual-open" data-source="candidates">\u624B\u52A8\u586B\u5199\u6240\u9009\uFF08${m.picked.size}\uFF09</button>
          <button class="da-action ghost" data-act="propose">\u8BA9 AI \u5F52\u5E76\u6240\u9009\uFF08${m.picked.size}\uFF09</button>
          <button class="da-action ghost" data-act="cancel">\u8FD4\u56DE</button>
        </div>
        ${state.actionError ? `<div class="da-error">${escapeHtml(state.actionError)}</div>` : ""}
      </div>`;
      }
      if (state.mode.kind === "save-preset") {
        const m = state.mode;
        return `<div class="da-lex-form">
        <div class="da-lex-form-title">\u5DF2\u52A0\u5165 ${m.count} \u7EC4\uFF0C\u8981\u4E0D\u8981\u5B58\u4E3A\u9884\u8BBE\uFF1F</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          \u4FDD\u5B58\u540E\u7ED1\u5B9A\u672C\u7EC4\uFF1A\u4EE5\u540E\u8FDB\u8FD9\u4E2A\u7EC4\u4F1A\u81EA\u52A8\u5E26\u8FD9\u5957\u8BCD\u8868\uFF0C\u4E0D\u5F71\u54CD\u5176\u5B83\u7EC4\u3002
          \u9884\u8BBE\u53EF\u4EE5\u6539\u540D/\u5220\u9664\uFF0C\u4E5F\u80FD\u5728\u8BBE\u7F6E\u9875\u7ED1\u7ED9\u522B\u7684\u5C0F\u7EC4\u3002
        </p>
        <input class="da-input" data-role="preset-name" value="${escapeHtml(m.name)}" placeholder="\u9884\u8BBE\u540D\u79F0" />
        <div class="da-actions">
          <button class="da-action" data-act="save-preset-bind">\u4FDD\u5B58\u5E76\u7ED1\u5B9A\u672C\u7EC4</button>
          <button class="da-action ghost" data-act="skip-save-preset">\u5148\u4E0D\u5B58</button>
        </div>
        ${state.actionError ? `<div class="da-error">${escapeHtml(state.actionError)}</div>` : ""}
      </div>`;
      }
      if (state.mode.kind === "proposals") {
        const m = state.mode;
        return `<div class="da-lex-form">
        <div class="da-lex-form-title">AI \u5F52\u5E76\u5EFA\u8BAE\uFF1A${m.groups.length} \u7EC4</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          \u6A21\u578B\u5224\u65AD\uFF0C\u9700\u4F60\u786E\u8BA4\u3002\u52FE\u9009\u7684\u7EC4\u4F1A\u5199\u5165\u672C\u7EC4\u8BCD\u8868\uFF08\u786E\u8BA4\u72B6\u6001\uFF09\uFF1B\u62FF\u4E0D\u51C6\u7684\u522B\u52FE\u3002
        </p>
        <div class="da-lex-candidates">
          ${m.groups.map(
          (g, index) => `<label class="da-candidate ${m.picked.has(index) ? "on" : ""}">
                <input type="checkbox" data-act="pick-proposal" data-index="${index}" ${m.picked.has(index) ? "checked" : ""} />
                <span class="da-candidate-term">${escapeHtml(g.canonical)}</span>
                <span class="da-muted">\u2190 ${escapeHtml(g.aliases.join("\u3001"))}</span>
              </label>`
        ).join("")}
        </div>
        <div class="da-actions">
          <button class="da-mini" data-act="pick-all-proposals">\u5168\u9009</button>
          <button class="da-mini" data-act="pick-none-proposals">\u6E05\u7A7A</button>
          <button class="da-action" data-act="apply-proposals">\u52A0\u5165\u672C\u7EC4\u8BCD\u8868\uFF08${m.picked.size} \u7EC4\uFF09</button>
          <button class="da-action ghost" data-act="back-candidates">\u8FD4\u56DE\u5019\u9009\u8BCD</button>
        </div>
        ${state.actionError ? `<div class="da-error">${escapeHtml(state.actionError)}</div>` : ""}
      </div>`;
      }
      if (state.mode.kind === "copy-group") {
        const m = state.mode;
        const options = m.sources.map(
          (g) => `<option value="${escapeHtml(g.groupId)}">${escapeHtml(
            g.groupName || g.groupId
          )}\uFF08${g.confirmed} \u6761\uFF09</option>`
        ).join("");
        return `<div class="da-lex-form">
        <div class="da-lex-form-title">\u4ECE\u5176\u5B83\u5C0F\u7EC4\u590D\u5236\u8BCD\u5178</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          \u6BCF\u4E2A\u5C0F\u7EC4\u7684\u8BCD\u5178\u5404\u81EA\u72EC\u7ACB\uFF1B\u590D\u5236\u524D\u4F1A\u81EA\u52A8\u7ED9\u672C\u7EC4\u7559\u5FEB\u7167\uFF0C\u6539\u574F\u968F\u65F6\u53EF\u56DE\u6EDA\u3002
        </p>
        ${m.sources.length === 0 ? '<div class="da-muted">\u5176\u5B83\u5C0F\u7EC4\u8FD8\u6CA1\u6709\u53EF\u590D\u5236\u7684\u5DF2\u786E\u8BA4\u8BCD\u5178\u3002</div><div class="da-actions"><button class="da-action ghost" data-act="cancel">\u8FD4\u56DE</button></div>' : `<select class="da-input" data-role="copy-source">${options}</select>
               <div class="da-actions" style="margin-top:8px">
                 <button class="da-action" data-act="do-copy" data-mode="merge">\u5408\u5E76\u52A0\u5165\uFF08\u4FDD\u7559\u73B0\u6709\uFF09</button>
                 <button class="da-action ghost" data-act="do-copy" data-mode="replace">\u8986\u76D6\u66FF\u6362\u672C\u7EC4</button>
                 <button class="da-action ghost" data-act="cancel">\u53D6\u6D88</button>
               </div>`}
      </div>`;
      }
      if (state.mode.kind === "rollback") {
        const m = state.mode;
        const fmtAt = (ts) => {
          const d = new Date(ts);
          const pad3 = (n) => String(n).padStart(2, "0");
          return `${pad3(d.getMonth() + 1)}-${pad3(d.getDate())} ${pad3(d.getHours())}:${pad3(d.getMinutes())}`;
        };
        return `<div class="da-lex-form">
        <div class="da-lex-form-title">\u21A9\uFE0F \u8BCD\u5178\u5FEB\u7167\u56DE\u6EDA</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          \u6BCF\u6B21\u589E\u5220\u6539\u3001\u5BFC\u5165\u3001\u590D\u5236\u6216\u6E05\u8868\u524D\u90FD\u4F1A\u81EA\u52A8\u7559\u4E00\u4EFD\u5FEB\u7167\uFF08\u6700\u591A 8 \u4EFD\uFF09\u3002\u56DE\u6EDA\u672C\u8EAB\u4E5F\u4F1A\u5148\u7559\u5F53\u524D\u5FEB\u7167\uFF0C\u4E0D\u6015\u8BEF\u70B9\u3002
        </p>
        ${m.snapshots.length === 0 ? '<div class="da-muted">\u8FD8\u6CA1\u6709\u5386\u53F2\u5FEB\u7167\uFF08\u4EE5\u540E\u6539\u52A8\u524D\u4F1A\u81EA\u52A8\u4FDD\u5B58\uFF09\u3002</div>' : `<div class="da-lex-candidates">
                ${m.snapshots.map(
          (s) => `<div class="da-manual-row" style="align-items:center;justify-content:space-between;gap:8px">
                      <div style="min-width:0">
                        <div style="font-size:13px;font-weight:600">${escapeHtml(s.reason)}</div>
                        <div class="da-muted" style="font-size:11.5px">${fmtAt(s.at)} \xB7 ${s.count} \u6761</div>
                      </div>
                      <button class="da-mini primary" data-act="do-rollback" data-snap="${escapeHtml(s.id)}">\u6062\u590D</button>
                    </div>`
        ).join("")}
              </div>`}
        <div class="da-actions" style="margin-top:8px">
          <button class="da-action ghost" data-act="cancel">\u8FD4\u56DE</button>
        </div>
      </div>`;
      }
      const pendingCount = Object.keys(lexicon?.pending ?? {}).length;
      const matched = filter ? entries.filter(
        (e) => e.canonical.includes(filter) || e.aliases.some((a) => a.includes(filter))
      ) : entries;
      const confirmed = matched.filter((e) => e.status === "confirmed" && !e.archived);
      const suggested = matched.filter((e) => e.status === "suggested" && !e.archived);
      const archived = matched.filter((e) => e.archived);
      return `
      <div class="da-lex-toolbar">
        <input class="da-input" data-role="filter" placeholder="\u641C\u7D22\u4EE3\u53F7\u6216\u53EB\u6CD5" value="${escapeHtml(filter)}" />
        <button class="da-mini primary" data-act="open-add">\uFF0B \u6DFB\u52A0</button>
        <button class="da-mini" data-act="open-import">\u5BFC\u5165</button>
        <button class="da-mini" data-act="open-export">\u5BFC\u51FA</button>
        <button class="da-mini" data-act="open-copy">\u{1F4CB} \u590D\u5236\u522B\u7EC4</button>
        <button class="da-mini" data-act="open-rollback">\u21A9\uFE0F \u56DE\u6EDA</button>
        <button class="da-mini" data-act="extract">\u4ECE\u5386\u53F2\u8865\u9F50</button>
        <button class="da-mini" data-act="open-harvest">\u5BFC\u51FA\u8BED\u6599</button>
        ${pendingCount > 0 ? `<button class="da-mini" data-act="open-pending">\u5019\u9009\u8BCD\uFF08${pendingCount}\uFF09</button>` : ""}
        <button class="da-mini" data-act="apply-seed">${escapeHtml(
        state.seedPreset ? `${state.seedPreset.name}\uFF08${state.seedPreset.count} \u6761\uFF09` : "\u5185\u7F6E\u9884\u8BBE"
      )}</button>
      </div>
      ${section("\u2705 \u5DF2\u786E\u8BA4", `\u53C2\u4E0E\u5206\u6790 \xB7 ${confirmed.length} \u6761`, confirmed.map((e) => rowHtml(e, "confirmed")).join(""))}
      ${section("\u{1F7E1} \u5F85\u786E\u8BA4", `AI \u7684\u5EFA\u8BAE\uFF0C\u4E0D\u786E\u8BA4\u5C31\u4E0D\u4F1A\u751F\u6548 \xB7 ${suggested.length} \u6761`, suggested.map((e) => rowHtml(e, "suggested")).join(""))}
      ${archived.length ? section("\u{1F5C4} \u5DF2\u5F52\u6863", `\u4E0D\u53C2\u4E0E\u5206\u6790 \xB7 ${archived.length} \u6761`, archived.map((e) => rowHtml(e, "archived")).join("")) : ""}
      ${confirmed.length + suggested.length === 0 ? `<div class="da-lex-empty">
               <div class="da-muted">\u8FD9\u4E2A\u8BCD\u8868\u8FD8\u662F\u7A7A\u7684\u3002${state.seedPreset ? `\u672C\u7EC4\u7ED1\u5B9A\u4E86\u300C${escapeHtml(state.seedPreset.name)}\u300D\uFF08${state.seedPreset.count} \u6761\uFF09\uFF0C\u70B9\u4E00\u4E0B\u8F7D\u5165` : "\u672C\u7EC4\u6CA1\u6709\u7ED1\u5B9A\u9884\u8BBE\uFF0C\u53EF\u4EE5\u8F7D\u5165\u5185\u7F6E\u97F3\u7EFC\u9884\u8BBE\uFF08\u4E5F\u53EF\u4EE5\u5728\u8BBE\u7F6E\u9875\u7ED1\u5B9A\u4E13\u7528\u9884\u8BBE\uFF09"}\uFF1B\u4E0D\u540C\u5C0F\u7EC4\u5404\u81EA\u72EC\u7ACB\uFF0C\u4E0D\u4F1A\u4E92\u76F8\u4E32\u3002</div>
               <div class="da-actions"><button class="da-action" data-act="apply-seed">\u8F7D\u5165${state.seedPreset ? `\u300C${escapeHtml(state.seedPreset.name)}\u300D` : "\u5185\u7F6E\u9884\u8BBE"}</button></div>
             </div>` : ""}
    `;
    }
    function paint() {
      if (!body) return;
      if (sub) {
        const lexicon = state.lexicon;
        const counts = lexicon ? `\u5DF2\u786E\u8BA4 ${lexicon.entries.filter((e) => e.status === "confirmed" && !e.archived).length} \xB7 \u5F85\u786E\u8BA4 ${lexicon.entries.filter((e) => e.status === "suggested" && !e.archived).length}` : "";
        sub.textContent = `${groupName || groupId || "\uFF08\u672A\u8BC6\u522B\u5C0F\u7EC4\uFF09"}${counts ? ` \xB7 ${counts}` : ""}`;
      }
      if (pendingEl) {
        const pending = Object.keys(state.lexicon?.pending ?? {}).length;
        pendingEl.textContent = pending > 0 ? `\u53E6\u6709 ${pending} \u4E2A\u5019\u9009\u8BCD\u8FD8\u5728\u6512\u8BC1\u636E\uFF08\u81EA\u52A8\u63D0\u4EA4\u9700 \u22652 \u4E2A\u5E16\u5B50\u4E14\u7D2F\u8BA1 \u22655 \u6B21\uFF09\uFF1B\u70B9\u300C\u5019\u9009\u8BCD\u300D\u53EF\u4EE5\u81EA\u5DF1\u6311\u5BA1\u9605\u3002` : "";
      }
      body.innerHTML = bodyHtml();
      if (state.mode.kind === "export") {
        const ta = body.querySelector('[data-role="export-text"]');
        if (ta) {
          void send({ type: "lexicon:exportText", groupId }).then((r) => {
            ta.value = r.text ?? "";
          });
        }
      }
      if (state.mode.kind === "add") {
        body.querySelector('[data-role="add-name"]')?.focus();
      }
      if (state.mode.kind === "rename") {
        body.querySelector('[data-role="rename-value"]')?.focus();
      }
      if (state.mode.kind === "alias") {
        body.querySelector('[data-role="alias-value"]')?.focus();
      }
    }
    backdrop.addEventListener("click", (ev) => {
      const target = ev.target.closest("[data-act]");
      if (!target) {
        if (ev.target === backdrop) close();
        return;
      }
      const act = target.dataset["act"];
      const modeName = "canonical" in state.mode ? state.mode.canonical : "";
      const name = target.dataset["name"] || modeName;
      const alias = target.dataset["alias"] ?? "";
      const entry = state.lexicon?.entries.find((e) => e.canonical === name);
      switch (act) {
        case "close":
          close();
          break;
        case "open-add":
          state.mode = { kind: "add" };
          paint();
          break;
        case "open-import":
          state.mode = { kind: "import" };
          paint();
          break;
        case "open-export":
          state.mode = { kind: "export" };
          paint();
          break;
        case "cancel":
          state.mode = { kind: "list" };
          state.actionError = "";
          paint();
          break;
        case "pick-term": {
          const mode = state.mode;
          if (mode.kind !== "candidates") break;
          const box = target;
          const term = box.dataset["term"] ?? "";
          if (box.checked) mode.picked.add(term);
          else mode.picked.delete(term);
          target.closest(".da-candidate")?.classList.toggle("on", box.checked);
          syncPickButtons(mode.picked.size);
          break;
        }
        case "pick-all-candidates": {
          const mode = state.mode;
          if (mode.kind !== "candidates") break;
          mode.picked = new Set(mode.items.map((i) => i.term));
          paint();
          break;
        }
        case "pick-none-candidates": {
          const mode = state.mode;
          if (mode.kind !== "candidates") break;
          mode.picked.clear();
          paint();
          break;
        }
        case "propose":
          void proposeSelected();
          break;
        case "manual-open": {
          const mode = state.mode;
          let items = [];
          if (mode.kind === "pending") {
            items = mode.items.filter((p) => mode.picked.has(p.term));
          } else if (mode.kind === "candidates") {
            items = mode.items.filter((c) => mode.picked.has(c.term)).map((c) => ({ term: c.term, count: c.count, topicIds: [] }));
          }
          if (items.length === 0) {
            deps.toast("\u5148\u52FE\u9009\u5019\u9009\u8BCD");
            break;
          }
          state.actionError = "";
          state.mode = { kind: "manual", items: sortPending(items) };
          paint();
          break;
        }
        case "manual-save": {
          const values = Array.from(
            body?.querySelectorAll('[data-role="manual-value"]') ?? []
          ).map((el) => ({ term: el.dataset["term"] ?? "", canonical: el.value.trim() })).filter((v) => v.term && v.canonical);
          if (values.length === 0) {
            deps.toast("\u81F3\u5C11\u586B\u4E00\u4E2A\u5BF9\u5E94\u7684\u6B63\u5F0F\u540D");
            break;
          }
          state.busy = true;
          state.busyText = `\u5199\u5165\u8BCD\u8868\u2026\uFF08${values.length} \u4E2A\uFF09`;
          state.actionError = "";
          paint();
          void (async () => {
            let added = 0;
            try {
              for (const v of values) {
                const res = await send({
                  type: "lexicon:add",
                  groupId,
                  groupName,
                  canonical: v.canonical,
                  aliases: [v.term]
                });
                state.lexicon = res.lexicon;
                added += 1;
              }
              deps.toast(`\u5DF2\u6536\u5F55 ${added} \u4E2A\u5019\u9009\u8BCD`);
              state.mode = { kind: "list" };
            } catch (err) {
              state.actionError = err instanceof Error ? err.message : String(err);
            } finally {
              state.busy = false;
              paint();
            }
          })();
          break;
        }
        case "open-pending": {
          const items = sortPending(Object.values(state.lexicon?.pending ?? {}));
          if (items.length === 0) {
            deps.toast("\u8FD8\u6CA1\u6709\u6512\u591F\u7684\u5019\u9009\u8BCD");
            break;
          }
          state.actionError = "";
          state.mode = {
            kind: "pending",
            items,
            picked: new Set(items.filter((p) => p.topicIds.length >= 2).map((p) => p.term))
          };
          paint();
          break;
        }
        case "pick-pending": {
          const mode = state.mode;
          if (mode.kind !== "pending") break;
          const box = target;
          const term = box.dataset["term"] ?? "";
          if (box.checked) mode.picked.add(term);
          else mode.picked.delete(term);
          target.closest(".da-candidate")?.classList.toggle("on", box.checked);
          syncPickButtons(mode.picked.size);
          break;
        }
        case "pick-all-pending": {
          const mode = state.mode;
          if (mode.kind !== "pending") break;
          mode.picked = new Set(mode.items.map((p) => p.term));
          paint();
          break;
        }
        case "pick-none-pending": {
          const mode = state.mode;
          if (mode.kind !== "pending") break;
          mode.picked.clear();
          paint();
          break;
        }
        case "pick-proposal": {
          const mode = state.mode;
          if (mode.kind !== "proposals") break;
          const box = target;
          const index = Number(box.dataset["index"] ?? -1);
          if (box.checked) mode.picked.add(index);
          else mode.picked.delete(index);
          target.closest(".da-candidate")?.classList.toggle("on", box.checked);
          const btn = body?.querySelector('[data-act="apply-proposals"]');
          if (btn) btn.textContent = `\u52A0\u5165\u672C\u7EC4\u8BCD\u8868\uFF08${mode.picked.size} \u7EC4\uFF09`;
          break;
        }
        case "pick-all-proposals": {
          const mode = state.mode;
          if (mode.kind !== "proposals") break;
          mode.picked = new Set(mode.groups.map((_, i) => i));
          paint();
          break;
        }
        case "pick-none-proposals": {
          const mode = state.mode;
          if (mode.kind !== "proposals") break;
          mode.picked.clear();
          paint();
          break;
        }
        case "apply-proposals":
          void applyProposals();
          break;
        case "save-preset-bind": {
          const name2 = body?.querySelector('[data-role="preset-name"]')?.value.trim() ?? "";
          if (!name2) {
            deps.toast("\u5148\u586B\u4E00\u4E2A\u9884\u8BBE\u540D\u79F0");
            return;
          }
          state.actionError = "";
          void (async () => {
            try {
              const res = await send({
                type: "preset:createFromGroup",
                groupId,
                groupName,
                name: name2,
                bind: true
              });
              deps.toast(`\u5DF2\u4FDD\u5B58\u300C${res.preset.name}\u300D\u5E76\u7ED1\u5B9A\u672C\u7EC4`);
              state.mode = { kind: "list" };
              await reload();
            } catch (err) {
              state.actionError = err instanceof Error ? err.message : String(err);
              paint();
            }
          })();
          break;
        }
        case "skip-save-preset":
          state.mode = { kind: "list" };
          paint();
          break;
        case "back-candidates": {
          const mode = state.mode;
          if (mode.kind !== "proposals") break;
          state.actionError = "";
          if (mode.origin === "pending") {
            const items = sortPending(Object.values(state.lexicon?.pending ?? {}));
            const keep = new Set(mode.candidates.map((c) => c.term));
            state.mode = { kind: "pending", items, picked: keep };
          } else {
            state.mode = {
              kind: "candidates",
              items: mode.candidates,
              picked: new Set(mode.candidates.map((c) => c.term))
            };
          }
          paint();
          break;
        }
        case "import-corpus": {
          const input = document.createElement("input");
          input.type = "file";
          input.accept = ".json,application/json";
          input.onchange = () => {
            const file = input.files?.[0];
            if (!file) return;
            void (async () => {
              try {
                const corpus = corpusFromJson(await file.text());
                showCandidates(candidatesFromCorpus(corpus));
              } catch (err) {
                deps.toast(`\u5BFC\u5165\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
              }
            })();
          };
          input.click();
          break;
        }
        case "retry":
          state.error = "";
          void reload();
          break;
        case "save-add": {
          const canonical = body?.querySelector('[data-role="add-name"]')?.value ?? "";
          const aliasesRaw = body?.querySelector('[data-role="add-aliases"]')?.value ?? "";
          const aliases = aliasesRaw.split(/[、,，\s]+/).map((s) => s.trim()).filter(Boolean);
          if (!canonical.trim()) {
            deps.toast("\u5148\u586B\u6B63\u5F0F\u540D\u79F0");
            return;
          }
          void mutate(
            { type: "lexicon:add", groupId, groupName, canonical, aliases },
            "\u5DF2\u6DFB\u52A0"
          );
          break;
        }
        case "confirm":
          void mutate({ type: "lexicon:confirm", groupId, canonical: name }, "\u5DF2\u786E\u8BA4\uFF0C\u53C2\u4E0E\u5206\u6790");
          break;
        case "delete":
          void mutate({ type: "lexicon:delete", groupId, canonical: name }, "\u5DF2\u5220\u9664");
          break;
        case "archive":
          void mutate(
            { type: "lexicon:archive", groupId, canonical: name, archived: true },
            "\u5DF2\u5F52\u6863"
          );
          break;
        case "unarchive":
          void mutate(
            { type: "lexicon:archive", groupId, canonical: name, archived: false },
            "\u5DF2\u6062\u590D"
          );
          break;
        case "rename":
          state.mode = { kind: "rename", canonical: name, value: name };
          paint();
          break;
        case "save-rename": {
          const to = body?.querySelector('[data-role="rename-value"]')?.value ?? "";
          if (!name) {
            deps.toast("\u627E\u4E0D\u5230\u8981\u6539\u540D\u7684\u6761\u76EE");
            return;
          }
          void mutate({ type: "lexicon:rename", groupId, from: name, to }, "\u5DF2\u6539\u540D");
          break;
        }
        case "merge":
          state.mode = { kind: "merge", canonical: name };
          paint();
          break;
        case "save-merge": {
          const keep = body?.querySelector('[data-role="merge-target"]')?.value ?? "";
          if (!name) {
            deps.toast("\u627E\u4E0D\u5230\u8981\u5408\u5E76\u7684\u6761\u76EE");
            return;
          }
          if (!keep) {
            deps.toast("\u6CA1\u6709\u53EF\u5E76\u5165\u7684\u6761\u76EE");
            return;
          }
          void mutate({ type: "lexicon:merge", groupId, keep, merge: name }, "\u5DF2\u5408\u5E76");
          break;
        }
        case "add-alias":
          state.mode = { kind: "alias", canonical: name };
          paint();
          break;
        case "save-alias": {
          const term = body?.querySelector('[data-role="alias-value"]')?.value.trim() ?? "";
          if (!term) {
            deps.toast("\u5148\u586B\u4E00\u4E2A\u53EB\u6CD5");
            return;
          }
          if (!entry) {
            deps.toast(`\u627E\u4E0D\u5230\u300C${name || "???"}\u300D\u8FD9\u4E00\u6761\uFF0C\u5237\u65B0\u540E\u91CD\u8BD5`);
            return;
          }
          void mutate(
            {
              type: "lexicon:setAliases",
              groupId,
              canonical: name,
              aliases: [...entry.aliases, term]
            },
            "\u5DF2\u6DFB\u52A0\u53EB\u6CD5"
          );
          break;
        }
        case "drop-alias": {
          if (!entry) return;
          void mutate(
            {
              type: "lexicon:setAliases",
              groupId,
              canonical: name,
              aliases: entry.aliases.filter((a) => a !== alias)
            },
            `\u5DF2\u79FB\u9664\u300C${alias}\u300D`
          );
          break;
        }
        case "save-import": {
          const text = body?.querySelector('[data-role="import-text"]')?.value ?? "";
          void mutate(
            { type: "lexicon:importText", groupId, groupName, text },
            "\u5DF2\u5BFC\u5165"
          );
          break;
        }
        case "copy-export": {
          const ta = body?.querySelector('[data-role="export-text"]');
          if (ta) void navigator.clipboard.writeText(ta.value).then(() => deps.toast("\u5DF2\u590D\u5236"));
          break;
        }
        case "apply-seed": {
          void send({
            type: "lexicon:applySeed",
            groupId,
            groupName
          }).then((r) => {
            state.lexicon = r.lexicon;
            deps.toast(`\u5DF2\u8F7D\u5165 ${r.added} \u6761\u5185\u7F6E\u6761\u76EE${r.skipped ? `\uFF0C\u8DF3\u8FC7 ${r.skipped} \u6761\u5DF2\u5B58\u5728/\u51B2\u7A81` : ""}`);
            paint();
          });
          break;
        }
        case "open-harvest":
          state.mode = { kind: "harvest" };
          paint();
          break;
        case "start-harvest": {
          const count = Number(
            body?.querySelector('[data-role="harvest-count"]')?.value ?? "20"
          );
          const filter = body?.querySelector('[data-role="harvest-filter"]')?.value ?? "\u95F2\u804A\u697C";
          const statusEl = body?.querySelector('[data-role="harvest-status"]');
          const wantDict = body?.querySelector('[data-role="harvest-dict"]')?.checked ?? true;
          const startBtn = target;
          state.harvesting = true;
          startBtn.disabled = true;
          startBtn.textContent = "\u6293\u53D6\u4E2D\u2026";
          void harvestGroup({
            groupId,
            groupName,
            maxTopics: Math.min(60, Math.max(1, count || 20)),
            titleFilter: filter.trim() || "\u95F2\u804A\u697C",
            onProgress: (message) => {
              state.harvestMsg = message;
              if (statusEl) statusEl.textContent = message;
            }
          }).then((result) => {
            downloadJson(result.filename, result.json);
            deps.toast(`\u5DF2\u5BFC\u51FA ${result.topics} \u4E2A\u697C / ${result.comments} \u5C42`);
            if (statusEl) statusEl.textContent = `\u5B8C\u6210\uFF1A${result.filename}\uFF08${result.topics} \u697C / ${result.comments} \u5C42\uFF09`;
            if (wantDict) showCandidates(candidatesFromCorpus(result.corpus));
          }).catch((err) => {
            const message = err instanceof Error ? err.message : String(err);
            if (statusEl) statusEl.textContent = `\u5931\u8D25\uFF1A${message}`;
            deps.toast(`\u5BFC\u51FA\u5931\u8D25\uFF1A${message}`);
          }).finally(() => {
            state.harvesting = false;
            startBtn.disabled = false;
            startBtn.textContent = "\u5F00\u59CB\u5BFC\u51FA";
          });
          break;
        }
        case "extract": {
          void send({
            type: "lexicon:extract",
            groupId,
            groupName
          }).then((r) => {
            deps.toast(`\u626B\u4E86 ${r.scanned} \u4E2A\u5386\u53F2\u5E16\u5B50\uFF0C${r.promoted.length} \u4E2A\u8BCD\u591F\u683C\u5F85\u5F52\u5E76`);
            void reload();
          });
          break;
        }
        case "open-copy": {
          void send({ type: "lexicon:list" }).then((res) => {
            const sources = (res.groups ?? []).filter(
              (g) => g.groupId !== groupId && g.confirmed > 0
            );
            state.mode = { kind: "copy-group", sources };
            paint();
          }).catch((err) => deps.toast(err instanceof Error ? err.message : String(err)));
          break;
        }
        case "do-copy": {
          const sourceGroupId = body?.querySelector('[data-role="copy-source"]')?.value ?? "";
          const mode = target.dataset["mode"] === "replace" ? "replace" : "merge";
          if (!sourceGroupId) {
            deps.toast("\u5148\u9009\u62E9\u6765\u6E90\u5C0F\u7EC4");
            break;
          }
          void send({
            type: "lexicon:copyFromGroup",
            sourceGroupId,
            targetGroupId: groupId,
            targetGroupName: groupName,
            mode
          }).then((res) => {
            state.lexicon = res.lexicon;
            state.mode = { kind: "list" };
            deps.toast(
              mode === "replace" ? `\u5DF2\u8986\u76D6\u590D\u5236 ${res.added} \u6761` : `\u5DF2\u5408\u5E76\u52A0\u5165 ${res.added} \u6761${res.skipped ? `\uFF08\u8DF3\u8FC7 ${res.skipped} \u6761\u51B2\u7A81\uFF09` : ""}`
            );
            paint();
          }).catch((err) => deps.toast(err instanceof Error ? err.message : String(err)));
          break;
        }
        case "open-rollback": {
          void send({ type: "lexicon:snapshots", groupId }).then((res) => {
            state.mode = { kind: "rollback", snapshots: res.snapshots ?? [] };
            paint();
          }).catch((err) => deps.toast(err instanceof Error ? err.message : String(err)));
          break;
        }
        case "do-rollback": {
          const snapshotId = target.dataset["snap"] ?? "";
          void send({ type: "lexicon:rollback", groupId, snapshotId }).then((res) => {
            state.lexicon = res.lexicon;
            state.mode = { kind: "list" };
            deps.toast(
              `\u5DF2\u56DE\u6EDA\u5230\u300C${res.restoredFrom?.reason ?? "\u5FEB\u7167"}\u300D\uFF08${res.restoredFrom?.count ?? 0} \u6761\uFF09`
            );
            paint();
          }).catch((err) => deps.toast(err instanceof Error ? err.message : String(err)));
          break;
        }
      }
    });
    backdrop.addEventListener("input", (ev) => {
      const target = ev.target;
      if (target.dataset["role"] === "filter") {
        state.filter = target.value;
        paint();
      }
    });
    void reload();
    return { close };
  }

  // src/shared/pinyin-table.ts
  var PINYIN_START = 19968;
  var PINYIN_INITIALS = "ydkqsxhwzssxqbymgcczqpssqbycdscdqldylybsgjgypzjjfgcclzzbwdwzjljpfyynwjjtmyyzwzhflyppqhgccyhynjqyxxgjx\0sdsjnjjsmhml\0rxyfsnqsyzzqzgqllyjlgyzssecykyyhqwjssggyxyqyjtwkdjhychmyxjtlxjyqbyxdldwrrjjwysrldzjpcbzjjbrcfjlbczstzfxxthtrqgybdlyccscymmrfcyqzpwwjjyfcrwfdfzqpyddwyxkyjawjffxjpdftzyhhycyswccyqsclcxxwzcxnbgnnxbxlzsqsbsjpysyzdhmdzbqbzcwdzzyytzhbtsyyfzgntnxqywqykbphglxgybfmjebjhhgqtjcysxstkzglyckglysmzxyalmeldccxgzyrjxsdltjzcqkcnnjwhjczzcqljststbnxbtyxceqxgkwjyflzqlyhjqspsfxlfpbysxxxydcczylllsjxfhjxpjbcffyabyxbhczbjyclwlczggbtssmdtjcxpthyqtgljscjfzkjzjqnlzwlslhdzbwjncjzyzsqnycqyrzcjjwybrtwpyftwexcskdzctbxhyzcayjxzcfbzzmjyxxcdczottbzljwfckszsxfyrlnygmbdthjxsqqccsbxrytsyfbjdztgbcnclcyzzpsacyzqscjcshzqydxlbpjllmqxtydzxsqjtzpxlcglqdcwjbhctdjjsfxyejjtlbgxsxjmyjjqpfzasyjncydjxkjcdjszcbartcclnjqmwnqnclllkbybzzsyhqcltwlccrshllzntylnewyzyxczxxgdkdmtcedeqtsyys\0d\0d\0\0sd\0j\0hrwnqlybglxhlgtgxbqjdz\0yjsjyjcjmrnymgrcjczgjmzmgxmmryxkjnymsgmzzymklfxmbdtgfbhcjykylpfmdxlqjjsmtqgzsjlqdldgjycalcmzcsdjllnxdjffffjczfmzffpfkhkgdpkxktacjdhhzdddrrcfqyjkqccwjdxhwjlyllzgcfcqdsmlzpbjjplsbcjggdckkdezsqcckjgcgkdjtjllzycxklqccgjcltfpcqczgwbjdqydjjbyjhsjddwgfsjgdkccctllpspkjgqjhzzljplgjgjjthjjyjzczmlzlyqbgjwmljkxzdznjqsyzmljlljkywxmkjlhskjgbmclyymkxjqlbmclkmdxxkwyxwslmlpsjqjjqxyqfjtjdxmxxllcrqbsyjbgwy\0xggbcyxpjtgpepfgdjgbhbncfjyzjkjkhxqfgqzkfhygkhdkllsdjjxpqykybnqsxqnszswhbsxwhxwbzzxdmndjbsbkbbzklylxgwxjjwaqzmywsjqlcjxxjqwjeqxscwetlzhlyyysdzpyqyzcmtlshtzcfycyxyljsdcjjagyslcllyyysglqqq\0ldxzsccccadycjysfsgbfrlszqsbxjpsjwsdrckgjlgdkzjzbdktcsyqpyhstcldj\0hmxmcgxyzhjdctmhltxzxylamohyjcltyfbqqjbfbdfehtksqhzywwcnxxcdwhhwgyjlegwdmcwgfjhcsntfydolbyghqwesjpwnmlrydzsztxyqpzgcwhhnxpyhshmdqzxztdppbfyhzhhjyfdzwkgkzbldntsxhqeegzxylzmmzyjzgszxhhkhtxexxwylyapsthxdwhzydpxagkydxbynhxkd\0jnmyhylpmgocslnzhkxxlbzzlbmlsfbhhgcgyyggbhscyajtywlxtzqcwzydqdqm\0gd\0llszhlsjzwfyhqswscelqajynytlsxthazgkzzsdhlacqtwwcdgqqtddyzbcchyqzflxpslzygpzsznglydqtbdlxjtctajdkywnsyzljhhdzcwnxyzywmhychhhxhjkzwsxhdyxlyscqydpclyzwmyp\0kxyjlkzhtyhaxqsysgxasmchkdscrswjpwxsgzjlwwschs\0hsqnhzsngndaqtbaalzzmsstdqjcjktscjaxplggjhhgoxzcxpdmmhldgtybysjmxhmrzplxjzckzxshflqxctdhxezfchzccdjtcjyxqhlxdhypjqxnlsyydzozjnyxqezysjyayjkypdgxddxsppyzndlthrhhydxzjjhtcxmctlhbynyhmhzllxnamylllpdcppxhmxdkycyrdltxjchhznxzlcclylnzsxzjzzlnn\0lwhyqsnjhxyntttkyjpychhyegkcwtwlgqrlggtgtygyhpyhylqyqgcwyqkpyyyttttlhyhlltyttsplkyzxgtwgpydqqzzdqxskcqnmjjzzbxyqmjrtffbtkhzkbjdjjkdjjtlbwfzpptkqtztgpdwntpjyfalqmkgxfdclzfhzclllladpmxdjhlcclgyhdzfgyddgcyyfgydxkssebdhykdkdkhnaxxybpbyyhxccgabdqyjxdmljcsqzllpchbsxgjyndybyqspqwjlzktddtaccbkzdyzypjzqsjnkktknjdjgyepgtlfyqkasdntcyhblgdzhbbydmjragkzyheyybjmcdtyfzjjhgcjpljhldwxjjkytcyksssmtwcttqzlpbszdtwzxgzagyxtywxlhlcpbclloqmmzsslcmbjqsdzkydczxgqjdsmcytzqqlwzqzxssfpktfqmddzdsddtdwfhtdyzjaqjqkypbdjyyxtljhdrqxlxhaydhrjlklytwhllrllrcxylbwsrszzsymkzzhhkyhxksmcsyzgcjpbzbsqlfcxxxnxkxwwmsddyq\0ggqmmyhcdcttfgyyhgstttybykjdhkyjbelhdypjqnfxfdqkzhqkzbyjtzbxhfdxbdaswhawajldyjsfhbldnndnqjtjnchxfjsrfwhzfmdrfjyhwzpdjkzyjymfcyznynxfbytfwfwygdbnzzzdnytxzemmqbsqehxfzmbmflzzsrsymjgsxwzjsprydjsjgxhjjgljjynzzjxhgjkymlpeyycxysgqzswhwlyrjlpxslcxmfswwkcctnxnynpnjszhdzeptmmwywxyysywlxjqzqxzdclaeelmcpjpclwbxsqhfwwtffjtnqjhjqdxhwlbyzcfjlnlhyyjldxhhycstdywnrjtxywdrmdrqhwqcmfjdyzmhmayxjwmyzqtxdlmrspwwchajbxtgcypxyyrrclmpamgkqjszyjrmyjsnxtplnbappypylxmyzkynldgyjzczhnlmzhhanqmpgwqtzmxxmllhgdzxyhxkrxycjmffxyhjfsbssqlqxndycannmtcjcyprrnytyqnyymbmsxndlylysljnlqysxhmllyzlzjjjkymzcsfbzxxmstbjgnxyzhlsnmcqscyznfzlxbrnnnylmnrtgzqysatswryhyjzmzdhzgzdwybsscskxsyhytsxgcqgxzzbhyxjscrhmkkbscjjyjymkqhzjfnbhmqhysnjnzybknqmclgqhwlsnzswxkhljhyybqcbfcdsxdldspfzfskjjzwzxsddxjseeegjscssmgclxxhwwyllymwwwgydkzjgggtggsycknjwnjpcxbjjtqtjwdsspjxzxnzxwmelbtfsxtllxcljxjjljsxctnswxlahhhyqrwhsycsqrybyaywjejqfwqcqqcjqgxaldbzzyjgkgxpltqyfxjltpadkyqhpmatldpdzkxmtxybhblefxdleegqdymsawhzmlftwyqxlyqzljeeyxbqqffnlyxrdsctgjgxywlkllxqkcctlhjlqmkkzgcyygllljdzgydhzwxpysjbzjdzgyzzhywyfqytyzszyezklymhjjhtsmqwyzlkyywzcsrkqyqltcxwcdrjalwskzwbdcqyncjsrszjlkcdcdtlzzzacqqwzddxyplxcbqjylzlllqdtzjjyjyjzyxnyyynxjxkgdazwyrdljyyyrjlxlldyxjcykywnqcclddnyyykyckczhjxcclgzqjgjwggcqqjysbzzxyjxj\0xjfzbsbdsfnsfpzxhdwztdmpptflzzbzdmyypqjrsdzsqzsqxbdgcpzjwdwcsqzgmzhzzmwwfybpdgphtmjthzsmmbgzmbzjcfzhfzbbzmqcfmbcmcjxlgpnjbbxgyhyyjgptzgzmqbqdcgybjxlwzkydpdymgcftpfxyztzxdzxtgkmtybbclbjaskytssqyymscxfjeglsllszbqjjjaklyldlycctsxmcwfgkkbqxlllljyxtyltyxytdpjhnhgnkbyqnfjyyzbyyessessgdyhfhwtcjbsdzjtfdmxhcnjzymqwsrxjdzjqptqbbsdjggfbkjbxdgqhmgwjjjgdllthzhhyyyyyhsxwtyyyccbdbpypzyccztjpzywcbdlfwzcwjdxxhyhlhwczxjtcclcdpxdjczczlyxjjsjbhfxwpywxzptdzzbdccjhjhmlxbqxxbylrddgjrrctttgytczwmxfytmmzcwjwxjywcskybzqccttqnhxnkxxkhkfhtswoccjybcmpzzykbnnzpbthhcdlsyddytyfjpxyngfxbyqxcbhxcbsxtyzdm\0ysnxsxlhkmzxlthdhkghxxsshqyhhcjyxglhzxcsnhekdtgqxqypkdheqtykcnymyyypkqyytjxzlthhqtbyqhxbmyhsqckwwyllhcyylnneqxqwmcfbdccmljggxdqktlxkgnqcdgzjwyjjlyhhqdttnwchhxcxwheszjydjccdbqcdgdnyxzdhcqrxcbmztqcbxwgqwyybxhmbymykdyecmkkyaqyngycslfykkqgyssqyshjgjcnxkzycxsbkyxhyylctycxqthysmgscpmmgcccccmtztasmgqzjhklosjylswtmqsyqkdzljqqyplcycztcqqpbbqjzclpkhqcyyxxdtdddsjcxffllchqxmjlwcjcxtspycxndtjshjwxdqqjckxyamylsjhmlalygxcyydmamdqmlmcznnyybzkkyflmchcmlhxrcjjhsylnmtjggzgywjxsrxcwjgjqhqzdqjdzjjzkjkgdzqgjjyjylxzhxcdqhhhestmhlfsbdjsyyshfyssczqlpbdrfrztzdkyyhsctgkwdqzrkmsynbcrxqbjyfbxpzzedzcjykbcjwhyjbqdzywnyszptdkzpfpbaztklqyhbbzpnbptyzzybhnydcpjmmcycqmzjfzzdcmnlfpbplngqjtbttajzpzbbdnjkljqylnbzqhksjznggqsczkyxchpzsnbcgzkddzqanzgjkdntlzldwjljzlywtxndjzjhxyatncbgtzcsskmnjbjytsrwxcpjwjjtkhtzplbhsnjzsyjbwbzyzlstlsbjhdwwqpslmmfbjdlajyzccjtbnnrzwqxcdslqgdsdpdzhjtqqpsqlyyjzlgnhyzlctcbjtktyczjtqkbpjlgmjzdmcsgpynjzjjyyknhrpwszxmtncszzyxhbyhyzaxywkcjdllckjjtjhgcxdxyjyczbywblwqcglzgjgqrqcczssbcrpcskydznljsqgxssjmecnstjtpbdlthzwhqwqtzexnqczgwesgssbybstscsjccgbfsdqszlccglllzghzqthcnmjgyzaznmckcstjmmzckbjygqljyjppldxrgzyxccsnhshhdznlchzjjcddcbcjxlbfqbczzwpqdnhxljcthqzjgylnlszzpcjdscqqhjqkdxkpbajyemsmjtzdxlcjyryynhjbngzzkmjxltbsllrtpylcsznxjhllhyllqqzqlxymrcwcxsljmczltzldwdjjllnzggjxppskygyggbfzpdkmwghcxmcgdxjmcjsdycabxjdlnbcddygskydqtxdjjyxmsaqazdcfslqxyjsjzylblxxwxqqzbjzlfbblylwdsljhxjyzjwtdjcyfqzqzzdzsxzzqlzcdzfchwspympqzmlpplffxjjnzzylsj\0yqzfpfzksywjjjhrdjzzxtxxglghtdxcskyswmmtcwybazbjkshfhgcxmhfqhyxxyzftsjyzbxyxpzlchmzmbxhzzssyfymncwdabazlxktcshhxkxjjzjsthygxsxyyhhhjwxkzxssbzzwwhhcwtzzzpjxsnxqqjgzyzawllcwxzfxgyxyhxmkyydwsqmnjnaycyspmjkhwcqhylajjmzxhmmcnzhbhxclxtjpltxyjhdyylttxfszhyxxsjbjyayrsmxyplckdlyhlxrlnllstyzyyqygyhhsccsmzctzcxhyqfbyyrpbflfqtntszlljmhwtcjqyzwtllmlm\0wmbzzs\0zrbpdddlgjjbxccsrzqqygwcsxfwzlxccrstdzmcyggdyqsgtjmwljmymmsyhbbjdgyxccpshxnzcsbsjwjgjmppwaffyfnxhydxzylremzgzcyhsszdlljcsqfzxxkptxzgxjjgbmyyysnbtylbnlhpfzdcyfbmgqrrmsszxysgtznnyddzcdgbjafjbdknzblcsszbsgcycjszlmlrszbzzldl\0llysxsqcqlyxzlsgkbrxbrbzcycxzjzeeyfgklzlyyhgzsgzlfjhgtgwkraajyzkzqtsshjjxdcyz\0yjlzyrzdqqhgjzxsscbtgjbbfrtjxllfqwjgslqtymblpzdxtzagbdhzzrbgjhwnjtjxlksqfsmwlldqysjtxkzscfwjlbxftzlljzllqblcqmqqcgcdfpbbhzczjlpyygjdtgwdcfczqyyyqysrclqzfklzzzgffcqnwglhjycjjszlqzzyjbjzzbpdccmhjgxdqdgdlzq\0fgpsytsdyfwwdjzhysxyycjcyhzwpbygxrylybhkjksfxtjjmmckhlltnyymsyxyzpdjjycdycwmdjjkqyrhllqxpsgtlwycljscbxjyzfnmlrgjjtyzbsyzmsjyjhgfzqmsyxrszcwtlrtqzsstkxgqggsptgcdnjsgcqcqhmxggztqydjkzdlbzsxjlhrqgggthqscpyhjhhgnygkggcmjdzllcclxqsftgzslllmlcskccbljzzszmmnytpzsxqhjcjyqxyexzqzcpshgzzysxcdfgmwqrllqxrfztlystctmjcsjjthjnxtnrztzfqrhqgllgcxszzjdjlxcytsjtlnyxhszxcgjzyqpylfhdjsbpcczgjjjqzjqdybssllcmyttmqtbhjqnnygjynqyqmzgcjkpdcgmyzhqllsllclmholzgdylfzsljcqzlylzcjeshnyllqxgjxlyjyyyxnbcljsswcqqcjyllcldqyllzllbnylgqchxyyqoxccqkyjxxhyklksxaqqccqkkkkcsgyxxyqxygwtjohthxpxxxxslcyeychzzcbwqbbwjqzscszsslzylgdesjzwmymcytsdsxxscjpqqsqylyfzychdjdzywcbtjsycjkcyddjlbdjjsodzyqysqkyxdhhgqjyohdyxwgmmmajdybbbppbcmhcbljzsmtxerxjmhqdstpjdcbssmsssthjtslmmtrcplzszmlqdsdmjmqpnqdxcfynnfsdqqyxhyaykqyddlqyyysszbydslntfgtzqbzmchdhczcwfdxtmqqsphqwwxsrgjcwtjtzzqmgwjjrjhttjbbgwzfxjhnqfxxqywyyhyscdydhhqmnmtmmchbszppzzgpmzfollcfwhmmsjzttdhlmyffytzzgzyskjjxqyjzqbhmbzclyghgfmshpcfzsnclpbqsnjyzslxjfpmtyjygbxlldlxpzjypjyhhzcywhjylsjexfsszywxkzjlladyslymqjpwxxhxsktqjezrpxxzghmhwqpwqlyjjqjjzszcfhjlchhnxjlqwzjhbmzyxbdhhypylhlhlgfwlcfyytlhjjcjmscpxstkpnhjxsntyxxtestjctlsslstdlllwwyhdhrjzsfgxssyczykwhtdhwjslhtzdqdjzxxqggyltzphcsqfzlnjtclzpfstpdynylgmjllycqhynsbchylhqyqtmzybbywrfqykjsyslzdyjmpxyyssrhzjnyqtqdfzbwwdwwrxcwhgyhxmkmyyyhmsmzhngcepmlqqmtcwctmhpxjpjjhfxyyzsjzhtybmstsyjdtqqqytlhynbyqzlcxcnzwsmylkfjxlwgbypjytysylymzcktdwlgsmzsylmpwlzwxwqzssazsyxyrhssntsrapccpwcmgdhhqzdzxfjhgzttsbjhgyzlzysmyclllybtyxhbbzjkssdmalhhycfygmqypjycqxjllljgclzgqlycjcctotyxmtmshllwcgfxymzmklpszzcxhhjyslctyjcyhxsgyxckxlzwpyjpdhjwpjpwsqqxlxxdhmrslzcyzwttcxkystzshbsccstplwsscjchjlcgcjssphylhfhhxjsxallnylmzdhzxylsxlwzykcldyahzcmgdyspjtqjzlngjpsjshctsdszlblmssmnyymjqbjhrcwtyydchqljapzwbgqybkfcmjwlzllyylszydwhxpsbcmljpscgbhxlqhyrljxyswxhxzlldfhlslymjlzyflyjycdrjlfsyzfsllcqyqfgjyhyszlylmstdjcyhbzllnwlxxygyyhhmgdhxxhhlzzjzxczzzcyqzfnjwpylcpkpyypmclqkdgxzggwqbdxzzkzfbxxlzxjtpjpttbytszzdwslchzhsltjxhqlhyxxxywzyswtmzkhlxzxzpyhgchkjfsyh\0tjrlxfjxptztwhplyxfcrhxshhkjxxyhzjdxjwylhyhmjtbflkhtxcwhcfwjzfpqrxqxcyyyjygrpxgscsxngqchkzdxhflxxhjjbyzwtqxxncyjjymswyjqrmhxzwfqsylzjzgbhynshbgttcsebhxxwxyhhxyxxsqyxmlywrgyqlxbbcljsylfcytjzyhyzawlhorjmksczjxxxyxchcytryxqjddsjfslyltsffyxlmtyjmzjyyyxltzcsxqzlhzxlwyxzhdnlxxhxjcdyhlbrlmbrllaxksllljlyxxlycrylcjcgqcmtlzllcyzzpzpcyawhjjfybdyyzsepckzdqyqpbpcjpdcyzbdbbcyydycnnpjmtmlrmfmmgwygbsjgyksmdqqqztxmkqwgxllpjgtbqcdjjjfpkjkcxbljmswmdtqjxldlppbxcwkcqqbfqjczagzgmykphyyfzykndkzmbpjyxpxthlfpnyygxjdbkxnhhjhzjxstrstldxskzysybmxjlxyslbzyslhxjpfxbqnbylljqkygzmcyzzymccsl\0lhzgwfwyxzmwcxtynhjhbyymcysbmhysmhdyshqyzchmjjmzcaahcfjbbhplxtylsxsdjgjdhkxxtxxnbhnmlngsltxmrhnlxqjxmzllyswqgdlbjhdcgjyqyymhwfmjybbbyjmjwjmdpwhxqldyapdfxxbcgjspckrssyzjmslbzzjfljjjlgxzgyxyxlszqyxbexyxhgcxbpldyhwecdwwcjmbtxchxyqxllxflyxlljlssfwdbzcmyjclmsytczbchqekcqbwlcgydblqppqzqfjqdjhymmcxtxdrmjwrhxcjzclqxdyynhyyhrslsrsywwzjymtltllgtqcjzyabtckzcjyccqljzqxalmzyyyzlwdxzxqdlljshgpjfjljhjabcqzdjgthhsstcyjlbswzlxjxrwgldlzrlzqtgsllllzlymxqgdzhgbdbhzpbrlw\0x\0bpfdwo\0\0\0hlypc\0jcc\0dwbzpbzz\0cyqxldomzblzwpdwyygdstthcsqsccrsssyslfybbntyjsydfndpthtzzmbbmxlcmyffgtjjqwftmdpjwdnlbzcmmczgbdzlqlfyfhssmjylsdchdzjwjcctljcldtljjcpddpjdssdynndbjlggjzxsxnlycybjjqycbylzcfzppgkcxzdzfztjjfgsjxzbnzyjqttyjwhtyczhymdjxttmpxsplzcdwslshxybzgtfmmcjtacbbmgdkwycyzcdszzyhflyctygwhkjyylsjcxgywjcbllcsnddbtzbsclyzczzssqdllmqyyhfllqllxfdyhabxggnywyypllsdldllbjcyxjzmlhljdxyyqytdlllbbgbfdfbbbjzzmdpjhgclgmjjpgaehhbwcqxaxhhhzchxyphjaxhlphjpgpzjqcqzgjjzzgzdmqyybdzphyhybwhazyjhykfgdpfqsdlzmljxjpgalxzdaglmdgxmmzqytxdxxpfdmmssympfmdmmkxksyzyshdzkjsysmmzzzmsydnzzczxbplstmddnmxckjmztyymzmzzmsqhhdccjemxxkljstgwlsqlyjzllsjssdbpmhnlyjczyhmxxhhzcjmdhxtkgrmxfwmcgmwkdcksxqmmmfzzydkmsclcmpcgmwspxqpzdsslcjkyxtwlgjyahzjgzqwcsnxyhmmpmlkjxmhlmlgmxctkzmjjyszjsyszhsyjzjcdajzybsdqjzgwzkgxfkdmsdjlfmehkzqkjpeypzyszcdwyjffmzjylttdzzefmzlbnpplplpbpszalltylkckqzkgenqlhagyxydpxlgsxqqwq\0kxqclhyxxmlyccwlymqysky\0hlcjnszkpyzkcqzqljbdhdjhlasqlbydwqlwdnbqcryddztjybkbwszdxdtnpjdtctqdfxqqmgnseclstbhpwslctxxlpwydzklzygzcqapllkccylbqmqczqcljslqzdjxldthpjqdljjxzqdjyzhkzljcyqdyjppypeakjyrmpcbymcxkllzllfqpylllmbsgjcysslrsysqtmxyxqqzbdzrysyztffbzzsmzqhzssccmlyxwtpzgxzjgzgsjsgkddhtqggzllbjdzlcbchyxyzhzfyxxyzymsdbzzyjgtsmtfxqyxjssdgslnmdlrytzlryylxqhtxsrtzcgzxbnqqzfhykmzjbzymkbpnlyzpblmcnqyzzdsjzhjctshhyzzjrdyzhnfxglfxslkgjtctssyllgzrzbbjzzklpkbczyslxyxbjfpnjzzxcdwxzyjxzzdjjgggrsrjkmsmzjlsjywqs\0yhqjsxpjztzlsnshrnypjtwchklbsrzlcxwjqxqkysjycztlqzybbybwkjqdwwyzcytjcjxckcwdkkzhsgkdzxwwyyjqyytcytdjlxwkcckklcclzcqqdzlqlcsfqchqhsfsmqzzllbjjzbsjhtsjdysjqjpdlzcdcwjkjzzlpycgmzwdjjbsjqzsyzyhhxcbbjydssddzncglqmbtsfcbfdzdlznfgfjgfsmptjqlmblgqcyyxbqkdjjqsrfkztjdhczklbsdzcfytplljgjhtxzcsszzxstcygkgckgyoqxjplzpbbgtgyjzgczjszlbjlsjfzgkqqjcgyczpzqtldxrjxbsxxpzxhszyclwdxjjhxmfczpfzhqhqmqgkylyhtycgfrzgnqxcgpdlbzcsczqlljblhbdcypzzppdymtzsgyhckcpzjgslclnscdsldzxbmsdlddfjmkdjdhslzxlszqpqpgjllybdszgqlbzlslkyyhzttncjyqtzzfszqztlljtyyllqllqyzqlbdzlslyyzymdfszsnhlxznczqzbbwskrfbcyzmthblgjpycnzcstlxshtzcyzlzblfeqhlxflcjlyljqcbzlzjghsstbrmhxzhjzclxfnbgxgtqjcztmsfzkjmssnxljkbhszxntnlzdntlmsjxgzjgjczxyhyhwrwwqnztnfjscpzshzjfyrdjsfscjzhjfzqzchzlxfxsbzqlzsgyfttdcszxzjbqmszkjrhxjzcgbjkhcggtjkjqglxbxfgtrtylxjxgdtsjxhjzjjcwzlcqsbtxhqgxtxxhxftsdkfjhzyjfjxrzcdlljcqsqqzjwqxswqtwgwbzcgcllqzbclmqjtzgzxzxljfrmyzflxyszxxjkxrmjdzdmmyxbsqbhgzmwfwtgmxlzbyytgzyccdxyzxswg\0yjyznbgpzjcqsyxcxrtfyzgrhztxszzthcbfclsyxzlzqmzlmplmxzjssflbysmyqsxjzxrxsqzzzssljflczjrcrxhhzxqwdshxsjjhqcxjbdynsysxjbqlpxzzpymlxzkyxlxcjlcycrxzzlldlllsjyhzxhyjwkjrwyhcpsgnrzlfzwfzznsxgxflzsxzzzbfcsyjdbrjkrdhhgxjljjtgxjxxstjtjxlyxqfcsgswmsbctlqzzwlzzkxjmltmjwhsddbxgzhdlbmyjfrzfsgclyjbpmlysmsxlszjqqhjzfxgfqfqbpxzgyyqxgztcqwyltlgwwwwhwlfsfgzjmgmgbgtjfsyzzgzyzaflsspmlbflcwbjzcljjmzlpjjlymqdmylyfbgygqzmlyzdxqyxrqqqhsxyyqqygjtyxfsfsllgnqcyhycwfhcccfxbylypllzqxxxxxkqhhxshjzcfdsczjxcpzwhhhhhapylhalpqafyhxdyllkmzqgggddesrenzltzgchyppcsqjjhclljtolnjpzljlhymheydydsqycddhgzpndzclzywllznteytgxlhslpjjbdgwxpcdntjcklkclwkllcasstknzdnqnttlyyzssysszzryljqkcgbhhcrxrzydgrgcwcgzhffbppjfzynakrgywyqpqxxfkjtszzxswzddfbbqtbgtffznpzfpzxzpjszbmqhqcyxyldkljnypkygggdcjxxeahpnzgztzcmxcxmmjxnkszqnmnlwbwwxjjrhclstmcsjdzcxxtpcnpdtnnpglllzcjlspblpgjcdtnjnlyyrszffjfqwdpgzdwmrzcclodaxnssnyzrestyjwjyjdbcfxnmwttbqlwstszgybljpxglboclgpcbjftmxzljylzxcltpnclckxtfzjswcrxsfyszdkntlbyjcyjllstgqcbxnwzxbxklylhzlqzlnzcqwgzlgzjncjgcmnzzgjdzxtzjxycyycxxjyyxjjxsssjstssttppghtcsxwzdcsyfptfbchfbblzjclzzdbxgcxlqpxkfzflsyltywbmnjhskbmddbcysccldxycddqlyjjhmqllcsgljjsyfpyycayldjantqjpwycmmgqyysxdhqmzhszxpftwwzqswqrfkjlxjqqyfbrxjhlfwjgzyqacmyfrhccybyqwlpexcczsdyrlttdmqlykmbbgmyyjprkznpbsxyxbhyzdjdnghpmfsgbwfzmfqmmbzmzzcjjlcnyxyqgmlrygqccyhzlwjgcjchgmcjjfyzzjhycfrrcmtzqzxhfqgdjxccjeaqcrjyhpljlszdjrbcqhqdzrhylyqjsymhzydwldfryhbbydtssccwbxglpzmlzztqsscpjmmxjcsjytycwhycjwynsxlpemwjnmkllswtxhyyy\0cmmcwjdqdjzglljwjnkhpzggflccsczmcbltbhbqjxqdjpdjqtghglfqawbzyzjltstdhqhctcbchflqmpwdshyytqwcnztjtlbypbpdyyyxsqkxwyyflxxncwcsybmaelykkjmzzzbrxyaqjfljpfhhhxtzzxsgqqmhspgdzqwbwpjhzjdyjcqwzkthxsqlzyymysdzgrxckkhjlwpysyscsyzlrmlqsyljxbcxtlhdqzpcycykpppnsxfyzjjrcemhszmsxlxglrwgcstlrsxbygbzgztcpldjlslylymdtmtzpalcxpxjcjwtcyyzlblxbzlqmyljpghdslssdmhmbdczsxwhamlczcpjmcnhjyjnsygchskqmzzqdllkablwjqsfmocdxjrrlyqzhjmybyqlrhetfjzfrfksryxfjdwdsxxswsqjyslyxwjhsnlxyyxhbhawhhjcxwmyljcsqlkydttxbzsxfdxgxsjkhsxxybssxdpynzwrptjzczenygcxqfjykjbdmljcmqqxloxslyxxlylljdzbtymhbfsttqqwlhogyblscalzxqlhtwrrqhlstmypyxjjxmqsjpnbryxyjllyqylthylqyfmlgljdmllhfzwkzhljmlhljklj\0tlqxylmbhhlnlsxqchxcfxxlhyhjjgbyzzkbxscqdjqdsxjzsygzhhmgsxcsymxfebcqwwrbpyyjqtyqcyjhqqzyhmwffhgzfrjfcdbxndqyzpcykhjlfrzgpbxzdbbgzqstlgdtylcqmgchhmfywlzyxkjlypjhsywmqqgqzmlzjnsqxjqsyjtcbehsxfssfxzwfllbcyyjdytdthwzzfjmqqyjlmqsxlldttkhhybfpwdyysqqrnqwlgwdebdwcyygcdlkjxtmxmyjsxhybrwfymwfrxyymxysctzzdfykmldhqdlwyqnlcryjblpsxcxywlsbrrjwxhqybhtydnhhgmmywytzcsqmdssccdalwztcpqpyjllqzyjswxwzzmmglmxclmxczmxmzsqtzppjqblpgxjzhbljjhycjsnxwcxsccdlxsyjdcqcxslqyclzxlzzxmxqrjmhrhzjphmfljlmlclqnldxzlllfypngjysxcqqdcmqjzzxhnpnxzmekmxxykyqlxsxtxjxyhwdcwdzhqyybgybcyscfgfsjnzdrzzjzxrzrqjjymcanhrjtldbpyzbstjhxxzypfdwfgzzrpymtngxzqbyxmbbfcckrpjjbjegrzgyclkhzdxkknsjkcljspjyyzlqqjybzssqlllkjbcbktylccddblsppfylgydtzjyqggkqttfcxbdkdxxhybbfytyhbclpdytgdhryrnjsbtcsnyjqhklllzslydxxwbcjqsbxbfjzjcjdzfbxxbrmlazgcsnclbjdstblfrz\0swsbxbcllxxlzdjzsjpylyxyyfqf\0fbhjjjgbygjpmmmpssczjmtlyzjxswxtyledqpjmygqzjgdjlqjwjqllsdgjgygmscljjxdtygjqjqjcjzcjgdzdshqgsjggcjhqxsnjjzzbxhsgzxcxyljxyxyydfqqjhjfxdhctxjdrxysqtjxyefyyssyxjxncyzxfxcsyszxyyschshxzzzgzzzgfjdldylnpzgyjyztyqzpbxqbdztzczyxxyhhscxshcggqhjhgxwsctmzmlhyxgebdylzkkwytjzrclekestdbcykqqsayxcjxwwgsbhjszydhcsjkqcxswxfctynydpzcczjqtzwjqdzzzqzljchlsbhbydxpsxshhezdxfptjqyzzxhyaxncfzyyhxgnxmywxtzsjbkhhgymxmxqcxtsbcqsjyxhtyylybcqlmmszmjzjllcogxzaajzyhjmchhcxzsxzdznleyjjzjbhzwzzsqtjpsxztdsxjjjznyazphhyysrrqdthzhayjyjhdzjzlswclybzyecwcycrylcxnhzydzydyjdfrjjhtrsqtxyxjrjhojynxelxsfsfjzghpzsxzszdzcqzbyyklsgsjhczshdgqgxyzgxchxzjwyqwgyhksseqzzndzfkwysstclzstsymcdhjxxyweyxczaydmpxmdsxybsqmjmzjmtzqlpjyqzcgqhxjhhhxxhlhdldjqcldwbsxfzzyyschtytyjbhecxhjkgjfxbhyzjfxhwhbdzfyzbcapnpgnydmsxhkmmmamlnbyjtmpxyjmcthjbzyfcgdyhwphftgzzezsbzegpbmdskftycmhbllhgpzjxzjgzjyjzsbbqsczzlzccstpgxmjsfdcczjzdjxcybzlfcjsazfgszlybcwzzbyzdzypswyjgxzbdsysxlgzbzfygczxbzhzftpbgzgejbstgkdmfhyzzjhzllzzgjqzlsfdjsscbzgpdlfzfzszyzyzsygcxsntxchczxtzzljfzgqsqyxzjqccccdjcdxzjyqjqcgxztdlgscxzsyjjqtcclqdqztqchqqjzyezzzpbkkdgfcjfztypqyqttyjlmbdktjcpqzjdzfpjsbnjlgyjdxjdzqkzgqkxdlbzjtcjdqbxdjjjstcjnxbxcmslyjcqmtjjwwcjjnjnlllhjcwqtbzqyczczpzzdzyddcyzdzccjgtjfcdprntctjdcqtqndtjnplzbcllctdsxkjzqdpzlbznbtjdcxfczdbccjjltqqpldcgztbbzjcqdcjwynllzlzccdwllxwzlxrxntqjczxkjlsgdfqtddglrlajjtklymkqlldzytdyyjygjwyxdxfrskstcdenqmrkqzhhqkdldazfkypbggpzrebzzykyqspegjjglkqzzzslysywyzwfqznlzhlzhwcgkypqgnpgblplrrjyxcccgyhsfzfwfzywtgzxyljczwhxzjzblfflgskhyjdeyjhlpllllcygxdrzelrhgklzzyhzlyqszzjzqljzflnbhgwlczcfjwspyxnlzlxgccpzbllcxbbbbxbbcbbcrnnzccyrbdsyldcgqyyqxygmqzwtzydyjhyfwdehzdjywlccctzyjjcdedpzdztsy\0jhdymbjnyjzlxtsstphndjxxbyxqtzqddtjtdyztgwscszqflshlglbczbhdlyzjyckwtydylbnydsdsycctyszyyebgexhqddwnygyclxtdcystqmygzasccszzddlcclzrqxyyeljsbymxshztembbllyyllytdqyshymrqxkfkbfxnxsbychxbwjyhtqbpbsbwdzylkgzskyghxzjhhxjxgnljkzlyycdclfwfghljgjybxblybxqpqgztzplncybxdjyqydymrbesjyyhkxxstmxrczzywxyhybmcflyzhqyzmqxdbxbzwzmslpdmyckfmzklzcyqyczlhxfzlydqzpzygyjyzmdxdzfyfyttqtchgsfczmlccytzxjcytjmkslpzhysnwllytpzctzzcktxdhxxtqcypksmqccyyazhtjpcylzlyjbjxtpnyljyynrxcylmmnxjsmybcsysslzylljjgyldzdpqhfzzblfndsqkczfyhhgqmrdsxycstxnqqrpyjbfcxdyqfbnxejdgyqbsrcnfyyqpghyjdyzxgrhtkyleqdzntsmgklbsgbpyszbydjzsstjzstxzbhbscsbzczptqfzmqflypybbjgszmxxdjmtsyskkbjtxhjcegbsmhyjzcxtmljyxrzzqscxxqptzhmkdxxxjcljprmyygadyskqlsadhrskqxzxztcxhztlmlwxybwsyctbhjhjfcwzsjwwtkzlxqshlyczjxemplprcgltbzztlzjcyjgdtslklpllqpjmzpapxyzlaktkdnczzbncctdqqzjyjgmctxldgcszlmlhbglkfbnwzhdxphlfmkyclgxdtwzfrjejctzhydxykshwfzcqshknmqqhtchymjdjskhxzjzbzzxympajqmcdbxlsklyynwrtsqgscbpdbsgzwyhtlkssswgzzlyytnxjgmjszsxfwnlsoztxgxlsammlbwldqcylakqcqstmycfjbslxclzjclxxksbzqzlhjphqplsxscgslnhpsfqqxtxjjzlqldxzjjzdyydjnzptfcdskjfsljhylzqjzlbthydgdjfdbyazxdzhzjnhhqbygnxjjqczmlljzkspldsclbblxklelxjlbjycxjxgcnlcqplzlznjtzljgyzdzpltqcssfdmnycxgbtjdcznbgbqyqjwgkfhtnbyqzqgbkpbbyzmtjdytblsqmbsxtbnpdxklemyycjynzdtldykzzxtdxhqshygmzsjycctayrzlpwltlkxslzcggexclfxlkjrtlqjaqzncmbqdkkcxglczjzxjhptdjjmzqykqsecqzdshhadmlzfmmzbgntjnnlhbyjbrbtmlbyjdzxltjlpldlpcqdhlhzlycblcxccjadjlmcmmsshmybhbskkbhrsxxjmxsdznzpxlbbrhgghfchgmsklltsjyycqlcskywyehywhbhqywbawykqldq\0tntkhqcgdqktgpkxhcpdhtwtmssyhbwcrwxhjmkmzngwtmlkfghkjyldyycxwhyeclqhkqhttqkhffldxqwytyydesbpkyrzpjfyyzjceqdzzylattbbfjllcxdlmjsdxegygsjqxcwbxsszpdyzcxdnyxpfzqdlyjccpltxlsxyzyrxcyyydylwwndsahjsygyhgywwaxtjzdaxysrltdpssyxfnejdxyzhlxlllzhzsjnyqyqjxyjghzgjcyjchzlycdshhsgczyjgcllnyzcjyyxnfsmwfpylcyllabwddhwdxjmcxztzpmlqzhsfhzynstlldywlslxhymmylmbwwkyxyadtxylldjpybpwfxjmmmllhafdllaflbhhhbqqltzjcqjjdjtffkmmmpymhygdcqrddwrqjxnbysnmzdbxytbjhpybygtjxaahgqdqtmbstqjkbtspkjlxrbeqqhqmjjbdjwtgtbxpgbktlgqxjjjcdhxqdwjlwrfmqgwqhckryswgbtgygbwsdwdwrfhwytjjxxxjyzyslphyypayxhydqqxshxyxeskqhywbdddpplcjlhqeewjksyykdyplfjthkjltcyjhhjttbltzzcdlthqkcjqysteeywkyzyxxyysddjkllpwmcyhqgxyhcrmbxpllnqydqhxsxxwgdqbshyllpjjjthyjkyphthyyktyezyenmdshlcrpqfbgfxzbsbtlgxxjbswyysksflxlpplbbblbsfxfyzbsjssylpbbffffsscjdstzsxtryycyffsyzyzbjtbctsbsdhrtjhbytcxyjeylxcbnebjdsysyhgsjcbxbydfzwgenyhhthjhaxfwgcstbgxklstywmtmbyxjskzsxdyjrcytwxzfhmymcxlznsdjtttxrycfyjsbsdyerxhgjxbbdeynjghxgckgscymblxjmsznskgxfbnbbthfjaafxyxfpxmyfhdttcxzzpxrsywzdlybbktyqwqjpzypzjznjpzjlztfysbttslmptzrtdxqsjehbzylzdhljsqmlhtxtjecxslzzspktlzkqqyfsygywpcpqfhqhytqxzkrsgtgsqczlptxcdyyzssqzslxlzmacpcqbzyxhbsxlzdltcdjtylzjyytpzylltxjsjxhlbmytxcqrblzssfjzztnjydxmyjhlhpblcyxqjqqkzzscpzkswalqsplcczjsxgwwwygyatjbbctdkhxhkgtgpbkqyslbxbbckbmllxdzstbklggqkqlsbkkdfxrmdkbftpzfrtbbmfeeqgxkjpzsstlbztpszqzsjthljqlzbpmsmmsxlqqnhknblrddnhxdkddjcyygyfxgzlgsygmjqgkhbpmxyxlytqwlwgcpbmjxcyzydrjbhtdjyejshtmjsbyplwhlzffnypmhxqhpltbqpfbjwjdbygpnxtbfzjgsdctjshxeawzzylltyybwjkgxghlfkxtjtmszsqynzggswqsphtlsskmclzxyszqqxncjdqgzdlfnykljcjllzlmzznhydsshthxzlzjbbhqzwwycrdhlyqqjbeyfsjxthsrxwjhwpslmssgzttyeyqqwrslalhmjtqjsmxqbjjzjxzyzkxbyqxbjxshzssfglxyxzxfghkzszggylclsarjxhslllmzxelglxydjytlfbhbpnlyzfbbhptgjkwetzhkjjxzxxglljlstgshjjyqlqzfkcgnndjsszfdbctwwseqfhqjbsaqtgypjlbxbmmywxjslzhglzgnyfljbyfdjfrgsfmbyzhqfbwjsyfyjjphzbyyzffwodjrlmftmlbzgycqxcdjygzyyyydytydwegazyhxjlzyyhlrmgrjxzclhneljjthtbwjybjjbxjjtjteekhwslzplpsfazpqqbdlqjjtyyqlyzkdksqjyyjzldqcgjqyzjsycmraqthtejmfctyhypkmhycwjdcfhyyxwshctxrljgjshccyyyjltkttytmxgtcjtzayyoczlylbszywjytsjyhbyshfjlygjxxtmzyyltxxypzlxyjzyzyypnhmymdyylblhlsyygqllnjjymsoycbzgdlyxylcqyxtszegxhzglhwbljheyxtwqmakbpqcgyshhehqcmwyywljyjhyyzlljjylhzyhmgsljljxcjjyclycjbcpzjzjmmylcjlnqljjjlxxjmlszljqlycmmhcfmmfpqqmfxlqmcffqmmmmhmz\0fhhjgtthhkhslnchhyqdxtmmqdcydyxyqmyqylddcyyydazdcymdydlzfffmmycqcwzzmabtbyctdmndzggdftypcgcyttssffwbdtzqssystwjjhjytsxxylbyqhwwhxezxwznnqzjzjjqjccchyyxbzxzcyjtllcqxynjycyycynzzqyyyewyczdcjycchyjlbtzyycqwlpgpyllgkdldlgkgqbgychjx\0";

  // src/shared/pinyin.ts
  var PINYIN_END = PINYIN_START + PINYIN_INITIALS.length - 1;
  var HAN = /[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u{20000}-\u{2fa1f}]/u;
  var ASCII_ALNUM_ALL = /^[a-z0-9]+$/;
  var HAS_ALNUM = /[a-z0-9]/;
  var WHITESPACE_ALL = /\s+/g;
  var WHITESPACE_ONE = /\s+/;
  function initialsOf(text) {
    if (!text) return "";
    let out = "";
    for (let i = 0; i < text.length; i += 1) {
      const cp = text.codePointAt(i);
      if (cp === void 0) break;
      if (cp > 65535) i += 1;
      if (cp >= PINYIN_START && cp <= PINYIN_END) {
        const initial = PINYIN_INITIALS[cp - PINYIN_START];
        if (initial && initial !== "\0") out += initial;
        continue;
      }
      if (cp >= 65 && cp <= 90) {
        out += String.fromCharCode(cp + 32);
      } else if (cp >= 97 && cp <= 122 || cp >= 48 && cp <= 57) {
        out += String.fromCharCode(cp);
      }
    }
    return out;
  }
  function expandAbbr(query, abbr) {
    const trimmed = query.trim();
    if (!trimmed) return "";
    const words = trimmed.split(WHITESPACE_ONE);
    if (!abbr) return words.join(" ");
    return words.map((word) => {
      const key = word.toLowerCase();
      if (!Object.prototype.hasOwnProperty.call(abbr, key)) return word;
      return abbr[key] ?? word;
    }).join(" ");
  }
  function matchesSearch(haystack, query, abbr) {
    const expanded = expandAbbr(query, abbr);
    if (!expanded) return true;
    let lowerHaystack;
    let compactHaystack;
    let haystackInitials;
    const lowerHay = () => lowerHaystack ??= haystack.toLowerCase();
    const compactHay = () => compactHaystack ??= lowerHay().replace(WHITESPACE_ALL, "");
    const initialsHay = () => haystackInitials ??= initialsOf(haystack);
    for (const word of expanded.split(WHITESPACE_ONE)) {
      if (!word) continue;
      const lower = word.toLowerCase();
      const compact = lower.replace(WHITESPACE_ALL, "");
      if (compactHay().includes(compact)) continue;
      const pureAsciiAlnum = ASCII_ALNUM_ALL.test(lower);
      const hasHan = HAN.test(word);
      if (pureAsciiAlnum && initialsHay().includes(lower)) continue;
      if (hasHan && !pureAsciiAlnum && HAS_ALNUM.test(lower)) {
        const needle = initialsOf(lower);
        if (needle && initialsHay().includes(needle)) continue;
      }
      return false;
    }
    return true;
  }

  // src/ui/panel/task-client.ts
  var PING_INTERVAL = 2e4;
  async function sendMsg(msg) {
    const res = await chrome.runtime.sendMessage(msg);
    if (res && typeof res === "object" && res.ok === false) {
      throw new Error(res.error ?? "\u64CD\u4F5C\u5931\u8D25");
    }
    return res;
  }
  function createTaskWatcher(opts) {
    let port = null;
    let closed = false;
    let everConnected = false;
    let retryTimer = null;
    let pingTimer = null;
    function stopPing() {
      if (pingTimer !== null) {
        window.clearInterval(pingTimer);
        pingTimer = null;
      }
    }
    function startPing() {
      stopPing();
      pingTimer = window.setInterval(() => {
        try {
          port?.postMessage({ action: "ping" });
        } catch {
        }
      }, PING_INTERVAL);
    }
    function connect() {
      if (closed) return;
      try {
        port = chrome.runtime.connect({ name: "task-watch" });
      } catch {
        scheduleReconnect();
        return;
      }
      port.onMessage.addListener((msg) => {
        if (msg?.type === "task" && msg.task) opts.onTask(msg.task);
        else if (msg?.type === "batch" && msg.batch) opts.onBatch(msg.batch);
      });
      port.onDisconnect.addListener(() => {
        void chrome.runtime.lastError;
        port = null;
        stopPing();
        if (closed) return;
        scheduleReconnect();
      });
      try {
        port.postMessage({ action: "watch", topicId: opts.topicId, groupId: opts.groupId });
      } catch {
      }
      startPing();
      if (everConnected) opts.onReconnect?.();
      everConnected = true;
    }
    function scheduleReconnect() {
      if (closed || retryTimer !== null) return;
      retryTimer = window.setTimeout(() => {
        retryTimer = null;
        connect();
      }, 1500);
    }
    connect();
    return {
      close: () => {
        closed = true;
        stopPing();
        if (retryTimer !== null) window.clearTimeout(retryTimer);
        try {
          port?.disconnect();
        } catch {
        }
        port = null;
      },
      rewatch: (next) => {
        opts.topicId = next.topicId;
        opts.groupId = next.groupId;
        try {
          port?.postMessage({ action: "watch", topicId: next.topicId, groupId: next.groupId });
        } catch {
        }
      }
    };
  }
  function isActive(snap) {
    if (!snap) return false;
    return snap.state === "queued" || snap.state === "running" || snap.state === "paused";
  }
  async function payloadFromHistory(topicId) {
    try {
      const res = await sendMsg({ type: "history:get", topicId });
      const e = res.entry;
      if (!e) return null;
      return {
        result: e.result,
        stats: e.stats,
        citations: e.citations ?? [],
        aliases: e.aliases ?? { groups: [] },
        topLiked: e.topLiked ?? [],
        title: e.title,
        url: e.url,
        total: e.total,
        lastCommentId: "",
        incremental: { isIncremental: false, added: 0, note: "\u5386\u53F2\u8BB0\u5F55" },
        mode: { mode: e.result.mode, reason: "\u5386\u53F2\u8BB0\u5F55" },
        warnings: e.warnings ?? [],
        calls: e.calls ?? 0,
        tokens: e.tokens ?? { prompt: 0, completion: 0 },
        analyzedAt: e.analyzedAt,
        postDate: e.postDate,
        note: e.note,
        followups: e.followups ?? [],
        hiddenTopics: e.hiddenTopics ?? [],
        provider: e.provider
      };
    } catch {
      return null;
    }
  }

  // src/ui/panel/history-panel.ts
  var MODE_LABEL = {
    chat: "\u95F2\u804A",
    event: "\u4E8B\u4EF6",
    mixed: "\u6DF7\u5408"
  };
  var ABBR = {
    zj: "\u5F20\u6770",
    zs: "\u5468\u6DF1",
    ych: "\u6F14\u5531\u4F1A",
    yz: "\u97F3\u7EFC",
    lj: "\u6D6A\u59D0",
    pg: "\u62AB\u54E5",
    gs: "\u6B4C\u624B"
  };
  function fmt(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function fmtShort(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
  function cleanKeyword(raw) {
    return raw.split(/[：:]/)[0]?.trim() ?? "";
  }
  function triggerDownload(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }
  var ZERO_STATS = {
    total: 0,
    declaredTotal: 0,
    topicCommentsCount: 0,
    authors: 0,
    topSpeakers: [],
    top5Share: 0,
    startAt: "",
    endAt: "",
    spanHours: 0,
    avgIntervalMinutes: 0,
    charsTotal: 0,
    avgChars: 0,
    medianChars: 0,
    shortCount: 0,
    repeatCount: 0,
    noiseCount: 0,
    questionCount: 0,
    linkCount: 0,
    photoComments: 0,
    foldedCount: 0,
    likesSum: 0,
    withLikes: 0,
    maxLikes: 0,
    p50Likes: 0,
    p90Likes: 0,
    zeroLikeRate: 0,
    ipDistribution: [],
    heat: []
  };
  function safeStats(stats) {
    return { ...ZERO_STATS, ...stats ?? {} };
  }
  function openHistoryPanel(deps) {
    const backdrop = document.createElement("div");
    backdrop.className = "da-drawer-backdrop";
    backdrop.innerHTML = `<section class="da-drawer" role="dialog" aria-label="\u5386\u53F2\u8BB0\u5F55">
    <header class="da-drawer-head">
      <div>
        <div class="da-drawer-title" data-role="title">\u{1F4DC} \u5386\u53F2\u8BB0\u5F55</div>
        <div class="da-drawer-sub" data-role="sub">\u8BFB\u53D6\u4E2D\u2026</div>
      </div>
      <button class="da-icon" data-act="close" title="\u5173\u95ED">\u2715</button>
    </header>
    <div class="da-drawer-toolbar">
      <input class="da-input" data-role="search" placeholder="\u641C\u7D22\u6807\u9898 / \u603B\u7ED3 / \u5173\u952E\u8BCD\uFF0C\u652F\u6301\u62FC\u97F3\u7F29\u5199\uFF08zj\uFF09" />
      <button class="da-mini" data-act="mode-history" data-role="tab-history">\u5386\u53F2</button>
      <button class="da-mini" data-act="mode-logs" data-role="tab-logs">\u{1F4CA} \u65E5\u5FD7</button>
    </div>
    <div class="da-history-actions" data-role="actions">
      <label class="da-mini" style="display:flex;align-items:center;gap:4px">
        <input type="checkbox" class="da-check" data-act="select-all" /> \u5168\u9009
      </label>
      <button class="da-mini" data-act="export-selected">\u{1F4E4} \u5BFC\u51FA\u9009\u4E2D</button>
      <button class="da-mini" data-act="export-all">\u{1F4E4} \u5BFC\u51FA\u5168\u90E8</button>
      <button class="da-mini" data-act="import">\u{1F4E5} \u5BFC\u5165</button>
      <button class="da-mini" data-act="export-json" title="\u5BFC\u51FA\u539F\u59CB JSON">\u{1F9FE} JSON</button>
      <button class="da-mini" data-act="backup-now" title="\u7ACB\u523B\u5907\u4EFD\u5230\u4E0B\u8F7D\u76EE\u5F55">\u{1F4BE} \u5907\u4EFD</button>
    </div>
    <div class="da-drawer-body" data-role="body"></div>
  </section>`;
    (deps.container ?? deps.shadow).appendChild(backdrop);
    setNativeOverlayLock("history", true, close);
    const body = backdrop.querySelector('[data-role="body"]');
    const sub = backdrop.querySelector('[data-role="sub"]');
    const titleEl = backdrop.querySelector('[data-role="title"]');
    const searchEl = backdrop.querySelector('[data-role="search"]');
    const actionsEl = backdrop.querySelector('[data-role="actions"]');
    let mode = "history";
    let rows = [];
    let logs = [];
    let query = "";
    let showLimit = 50;
    const picked = /* @__PURE__ */ new Set();
    const searchCache = /* @__PURE__ */ new WeakMap();
    let pendingDelete = "";
    let pendingTimer = null;
    function close() {
      setNativeOverlayLock("history", false);
      backdrop.remove();
      deps.shadow.removeEventListener("keydown", onKey, true);
    }
    function onKey(ev) {
      if (ev.key === "Escape") {
        ev.stopPropagation();
        close();
      }
    }
    deps.shadow.addEventListener("keydown", onKey, true);
    function searchText(row) {
      const cached = searchCache.get(row);
      if (cached !== void 0) return cached;
      const built = [
        row.title,
        row.headline,
        row.groupName,
        ...row.topEntities,
        ...row.hotComments,
        ...row.highlights,
        initialsOf(row.title)
      ].join(" ");
      searchCache.set(row, built);
      return built;
    }
    function rowActionsHtml(id) {
      return `<button class="da-mini primary" data-act="open" data-id="${escapeHtml(id)}">\u67E5\u770B</button>
        ${pendingDelete === id ? `<button class="da-mini soft-warn" data-act="delete-confirm" data-id="${escapeHtml(id)}">\u786E\u8BA4\u5220\u9664</button>
               <button class="da-mini" data-act="delete-cancel" data-id="${escapeHtml(id)}">\u53D6\u6D88</button>` : `<button class="da-mini" data-act="delete" data-id="${escapeHtml(id)}">\u5220\u9664</button>`}`;
    }
    function findRowEl(id) {
      if (!body || !id) return null;
      for (const el of Array.from(body.querySelectorAll(".da-history-row[data-row-id]"))) {
        if (el.dataset["rowId"] === id) return el;
      }
      return null;
    }
    function syncRowActions(id) {
      const rowEl = findRowEl(id);
      const box = rowEl?.querySelector(".da-lex-actions");
      if (box) box.innerHTML = rowActionsHtml(id);
    }
    function syncHistorySubtitle(shownCount) {
      if (!sub) return;
      sub.textContent = query ? `\u5339\u914D ${shownCount} / ${rows.length} \u6761 \xB7 \u652F\u6301\u62FC\u97F3\u7F29\u5199` : `\u5171 ${rows.length} \u6761 \xB7 \u52FE\u9009\u540E\u53EF\u6279\u91CF\u5BFC\u51FA`;
    }
    function historyRowHtml(row) {
      const entities = row.topEntities.map(cleanKeyword).filter(Boolean).slice(0, 5).map((e) => `<i class="da-badge">${escapeHtml(e)}</i>`).join("");
      const here = row.topicId === deps.currentTopicId;
      const isNew = Date.now() - row.analyzedAt < 36e5;
      const checked = picked.has(row.topicId) ? "checked" : "";
      return `<div class="da-history-row" data-row-id="${escapeHtml(row.topicId)}" data-search="${escapeHtml(searchText(row))}">
      <input type="checkbox" class="da-check" data-act="pick" data-id="${escapeHtml(row.topicId)}" ${checked} />
      <div class="da-lex-main">
        <div class="da-lex-name">${escapeHtml(row.title || row.topicId)}
          <i class="da-badge ai">${MODE_LABEL[row.mode] ?? row.mode}</i>
          ${isNew ? '<i class="da-badge manual">\u65B0</i>' : ""}
          ${here ? '<i class="da-badge">\u5F53\u524D\u9875</i>' : ""}
        </div>
        <div class="da-muted" style="font-size:12px">
          ${row.postDate ? `\u5E16\u5B50 ${escapeHtml(row.postDate.slice(0, 10))} \xB7 ` : ""}\u5206\u6790\u4E8E ${escapeHtml(fmt(row.analyzedAt))} \xB7 ${row.total} \u5C42 \xB7 ${row.topicCount} \u4E2A\u8BDD\u9898
        </div>
        <div class="da-topic-desc" style="font-size:12px">${escapeHtml(row.headline || "")}</div>
        ${entities ? `<div style="margin-top:4px">${entities}</div>` : ""}
      </div>
      <div class="da-lex-actions">${rowActionsHtml(row.topicId)}</div>
    </div>`;
    }
    function clearPendingDelete() {
      const prev = pendingDelete;
      pendingDelete = "";
      if (pendingTimer !== null) {
        window.clearTimeout(pendingTimer);
        pendingTimer = null;
      }
      if (prev) syncRowActions(prev);
    }
    function askDelete(id) {
      clearPendingDelete();
      pendingDelete = id;
      syncRowActions(id);
      pendingTimer = window.setTimeout(() => {
        pendingDelete = "";
        pendingTimer = null;
        syncRowActions(id);
      }, 3e3);
    }
    function showUndoToast(message, undo) {
      const el = document.createElement("div");
      el.className = "da-undo-toast";
      el.innerHTML = `<span>${escapeHtml(message)}</span><button class="da-mini" data-act="undo">\u64A4\u9500</button>`;
      const timer = window.setTimeout(() => el.remove(), 5e3);
      el.querySelector('[data-act="undo"]')?.addEventListener("click", () => {
        window.clearTimeout(timer);
        el.remove();
        undo();
      });
      backdrop.appendChild(el);
    }
    function renderHistory() {
      if (!body) return;
      const shown = rows.filter((row) => query ? matchesSearch(searchText(row), query, ABBR) : true);
      const visible = query ? shown : shown.slice(0, showLimit);
      const hasMore = !query && shown.length > visible.length;
      body.innerHTML = rows.length === 0 ? '<div class="da-muted">\u8FD8\u6CA1\u6709\u5386\u53F2\u8BB0\u5F55\u3002\u5206\u6790\u8FC7\u7684\u5E16\u5B50\u4F1A\u81EA\u52A8\u5B58\u5728\u8FD9\u91CC\u3002</div>' : shown.length === 0 ? `<div class="da-muted">\u672A\u627E\u5230\u5339\u914D\u8BB0\u5F55${query ? `\uFF1A\u300C${escapeHtml(query)}\u300D` : ""}</div>` : `${visible.map(historyRowHtml).join("")}${hasMore ? `<div style="text-align:center;padding:8px 0"><button class="da-mini" data-act="show-all">\u663E\u793A\u5168\u90E8 ${shown.length} \u6761\uFF08\u5F53\u524D ${visible.length} \u6761\uFF09</button></div>` : ""}`;
      syncHistorySubtitle(shown.length);
    }
    async function loadHistory() {
      if (!body) return;
      body.innerHTML = '<div class="da-muted">\u8BFB\u53D6\u4E2D\u2026</div>';
      try {
        const res = await sendMsg({ type: "history:list" });
        rows = res.entries ?? [];
        showLimit = 50;
        picked.clear();
        renderHistory();
      } catch (err) {
        body.innerHTML = `<div class="da-error">${escapeHtml(
          err instanceof Error ? err.message : String(err)
        )}</div>`;
      }
    }
    async function openEntry(topicId, btn) {
      const origText = btn?.textContent ?? "";
      if (btn) {
        btn.textContent = "\u8F7D\u5165\u4E2D\u2026";
        btn.disabled = true;
      }
      try {
        const res = await sendMsg({
          type: "history:get",
          topicId
        });
        const entry = res.entry;
        if (!entry) {
          deps.toast("\u8FD9\u6761\u8BB0\u5F55\u8BFB\u4E0D\u51FA\u6765");
          return;
        }
        deps.onOpen({
          result: { ...entry.result, topics: entry.result?.topics ?? [], hotComments: entry.result?.hotComments ?? [], highlights: entry.result?.highlights ?? [], caveats: entry.result?.caveats ?? [] },
          stats: safeStats(entry.stats),
          citations: entry.citations ?? [],
          aliases: entry.aliases ?? { groups: [] },
          topLiked: entry.topLiked ?? [],
          title: entry.title,
          url: entry.url,
          total: entry.total,
          lastCommentId: "",
          incremental: { isIncremental: false, added: 0, note: "\u5386\u53F2\u8BB0\u5F55" },
          mode: { mode: entry.result.mode, reason: "\u5386\u53F2\u8BB0\u5F55" },
          warnings: entry.warnings ?? [],
          calls: entry.calls ?? 0,
          tokens: entry.tokens ?? { prompt: 0, completion: 0 },
          ...entry.costCny !== void 0 ? { costCny: entry.costCny } : {},
          analyzedAt: entry.analyzedAt,
          postDate: entry.postDate,
          provider: entry.provider
        });
        close();
      } catch (err) {
        deps.toast(`\u8F7D\u5165\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
      } finally {
        if (btn && btn.isConnected) {
          btn.textContent = origText || "\u67E5\u770B";
          btn.disabled = false;
        }
      }
    }
    async function exportHistory(ids) {
      try {
        const res = await sendMsg({
          type: "history:exportHtml",
          topicIds: ids.length ? ids : void 0
        });
        if (!res.count) {
          deps.toast("\u6CA1\u6709\u53EF\u5BFC\u51FA\u7684\u8BB0\u5F55");
          return;
        }
        const name = `douban-history-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.html`;
        triggerDownload(name, res.html, "text/html;charset=utf-8");
        deps.toast(`\u5DF2\u5BFC\u51FA ${res.count} \u6761`);
      } catch (err) {
        deps.toast(`\u5BFC\u51FA\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
      }
    }
    async function exportJson(ids) {
      try {
        const res = await sendMsg({
          type: "history:export",
          topicIds: ids.length ? ids : void 0
        });
        if (!res.entries?.length) {
          deps.toast("\u6CA1\u6709\u53EF\u5BFC\u51FA\u7684\u8BB0\u5F55");
          return;
        }
        triggerDownload(
          `douban-history-${(/* @__PURE__ */ new Date()).toISOString().slice(0, 10)}.json`,
          JSON.stringify(res.entries, null, 2),
          "application/json"
        );
        deps.toast(`\u5DF2\u5BFC\u51FA ${res.entries.length} \u6761 JSON`);
      } catch (err) {
        deps.toast(`\u5BFC\u51FA\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
      }
    }
    function importHistory() {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = ".html,.htm,.json";
      input.onchange = () => {
        void (async () => {
          const file = input.files?.[0];
          if (!file) return;
          try {
            const text = await file.text();
            let entries = [];
            if (file.name.endsWith(".json")) {
              const parsed = JSON.parse(text);
              entries = Array.isArray(parsed) ? parsed : [];
            } else {
              const parsed = await sendMsg({
                type: "history:parseHtml",
                text
              });
              entries = parsed.entries ?? [];
            }
            if (entries.length === 0) {
              deps.toast("\u6587\u4EF6\u91CC\u6CA1\u6709\u6709\u6548\u7684\u5386\u53F2\u8BB0\u5F55");
              return;
            }
            const res = await sendMsg({
              type: "history:import",
              entries
            });
            deps.toast(`\u5DF2\u5BFC\u5165 ${res.imported} \u6761\uFF08\u5DF2\u5B58\u5728\u7684\u4E0D\u8986\u76D6\uFF09`);
            await loadHistory();
            deps.onDataChanged?.();
          } catch (err) {
            deps.toast(`\u5BFC\u5165\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
          }
        })();
      };
      input.click();
    }
    function renderLogs() {
      if (!body) return;
      const shown = logs.filter((log) => {
        if (!query) return true;
        const hay = [log.step, log.title ?? "", log.topicId ?? "", log.detail ?? "", log.level].join(" ");
        return matchesSearch(hay, query, ABBR);
      });
      body.innerHTML = logs.length === 0 ? '<div class="da-muted">\u8FD8\u6CA1\u6709\u5206\u6790\u65E5\u5FD7\u3002\u8DD1\u4E00\u6B21\u5206\u6790\u5C31\u4F1A\u8BB0\u5F55\u6293\u53D6\u3001\u6A21\u578B\u8C03\u7528\u548C\u9519\u8BEF\u3002</div>' : shown.length === 0 ? `<div class="da-muted">\u672A\u627E\u5230\u5339\u914D\u65E5\u5FD7${query ? `\uFF1A\u300C${escapeHtml(query)}\u300D` : ""}</div>` : shown.map(
        (log) => `<div class="da-log-row ${log.level}">
                <span class="da-log-time">${escapeHtml(fmtShort(log.time))}</span>
                <span class="da-log-step">${escapeHtml(log.step)}</span>
                <span class="da-log-title">${escapeHtml(log.title ?? "")}</span>
                <span class="da-log-detail">${escapeHtml(log.detail ?? "")}</span>
              </div>`
      ).join("");
      if (sub) sub.textContent = query ? `\u5339\u914D ${shown.length} / ${logs.length} \u6761\u65E5\u5FD7` : `\u5171 ${logs.length} \u6761\u65E5\u5FD7\uFF08\u6309\u6708\u5B58\u50A8\uFF0C\u81EA\u52A8\u6E05\u7406\u65E7\u6708\u4EFD\uFF09`;
    }
    async function loadLogs() {
      if (!body) return;
      body.innerHTML = '<div class="da-muted">\u8BFB\u53D6\u65E5\u5FD7\u2026</div>';
      try {
        const res = await sendMsg({ type: "logs:list", limit: 300 });
        logs = res.logs ?? [];
        renderLogs();
      } catch (err) {
        body.innerHTML = `<div class="da-error">${escapeHtml(
          err instanceof Error ? err.message : String(err)
        )}</div>`;
      }
    }
    function setMode(next) {
      mode = next;
      if (titleEl) titleEl.textContent = next === "history" ? "\u{1F4DC} \u5386\u53F2\u8BB0\u5F55" : "\u{1F4CA} \u5206\u6790\u65E5\u5FD7";
      if (actionsEl) actionsEl.style.display = next === "history" ? "" : "none";
      backdrop.querySelectorAll('[data-role^="tab-"]').forEach((el) => {
        el.classList.toggle("primary", el.dataset["role"] === `tab-${next}`);
      });
      if (searchEl) {
        searchEl.placeholder = next === "history" ? "\u641C\u7D22\u6807\u9898 / \u603B\u7ED3 / \u5173\u952E\u8BCD\uFF0C\u652F\u6301\u62FC\u97F3\u7F29\u5199\uFF08zj\uFF09" : "\u641C\u7D22\u65E5\u5FD7\uFF1A\u9636\u6BB5 / \u6807\u9898 / \u9519\u8BEF\u4FE1\u606F\uFF0C\u652F\u6301\u62FC\u97F3\u7F29\u5199";
        searchEl.value = query;
      }
      if (next === "history") void loadHistory();
      else void loadLogs();
    }
    backdrop.addEventListener("click", (ev) => {
      const target = ev.target.closest("[data-act]");
      if (!target) {
        if (ev.target === backdrop) close();
        return;
      }
      const act = target.dataset["act"];
      const id = target.dataset["id"] ?? "";
      switch (act) {
        case "close":
          close();
          break;
        case "mode-history":
          setMode("history");
          break;
        case "mode-logs":
          setMode("logs");
          break;
        case "open":
          void openEntry(id, target);
          break;
        case "show-all":
          showLimit = rows.length;
          renderHistory();
          break;
        case "delete":
          askDelete(id);
          break;
        case "delete-cancel":
          clearPendingDelete();
          break;
        case "delete-confirm":
          void (async () => {
            clearPendingDelete();
            try {
              const removed = await sendMsg({
                type: "history:remove",
                topicId: id
              });
              rows = rows.filter((r) => r.topicId !== id);
              picked.delete(id);
              deps.toast("\u5DF2\u5220\u9664");
              deps.onEntryDeleted?.(id);
              const rowEl = findRowEl(id);
              if (rowEl && rows.length > 0) {
                rowEl.remove();
                syncHistorySubtitle(rows.length);
              } else {
                renderHistory();
              }
              deps.onDataChanged?.();
              const entry = removed?.entry;
              showUndoToast("\u5DF2\u5220\u9664 1 \u6761\u5386\u53F2", () => {
                void (async () => {
                  try {
                    await sendMsg({ type: "history:import", entries: entry ? [entry] : [] });
                    await loadHistory();
                    deps.onDataChanged?.();
                    deps.toast("\u5DF2\u64A4\u9500\u5220\u9664");
                  } catch (err) {
                    deps.toast(`\u64A4\u9500\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
                  }
                })();
              });
            } catch (err) {
              deps.toast(`\u5220\u9664\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
            }
          })();
          break;
        case "pick": {
          const box = target;
          if (box.checked) picked.add(id);
          else picked.delete(id);
          break;
        }
        case "select-all": {
          const box = target;
          if (box.checked) rows.forEach((r) => picked.add(r.topicId));
          else picked.clear();
          renderHistory();
          break;
        }
        case "export-selected":
          if (picked.size === 0) {
            deps.toast("\u5148\u52FE\u9009\u8981\u5BFC\u51FA\u7684\u8BB0\u5F55");
            break;
          }
          void exportHistory([...picked]);
          break;
        case "export-all":
          void exportHistory([]);
          break;
        case "export-json":
          void exportJson([]);
          break;
        case "import":
          importHistory();
          break;
        case "backup-now":
          void (async () => {
            try {
              const res = await sendMsg({
                type: "backup:now"
              });
              deps.toast(res.ok ? `\u5DF2\u5907\u4EFD ${res.count} \u6761\u5230\u4E0B\u8F7D\u76EE\u5F55` : res.skipped ?? "\u5907\u4EFD\u5931\u8D25");
            } catch (err) {
              deps.toast(`\u5907\u4EFD\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
            }
          })();
          break;
      }
    });
    let searchTimer = null;
    searchEl?.addEventListener("input", () => {
      if (searchTimer !== null) window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        query = searchEl.value.trim();
        if (mode === "history") renderHistory();
        else renderLogs();
      }, 120);
    });
    setMode("history");
    return { close };
  }

  // src/shared/tutorial.ts
  var TOUR_SEEN_KEY = "tutorialSeen";
  var LEGACY_SEEN_KEY = "onboardingSeenAt";
  async function readTourSeen() {
    try {
      const got = await chrome.storage.local.get(TOUR_SEEN_KEY);
      const raw = got[TOUR_SEEN_KEY];
      return raw && typeof raw === "object" ? raw : {};
    } catch {
      return {};
    }
  }
  async function hasSeenTour(scope) {
    const seen = await readTourSeen();
    if (typeof seen[scope] === "number") return true;
    if (scope !== "options") return false;
    try {
      const got = await chrome.storage.local.get(LEGACY_SEEN_KEY);
      return typeof got[LEGACY_SEEN_KEY] === "number";
    } catch {
      return false;
    }
  }
  async function markTourSeen(scope) {
    try {
      const seen = await readTourSeen();
      await chrome.storage.local.set({ [TOUR_SEEN_KEY]: { ...seen, [scope]: Date.now() } });
    } catch {
    }
  }
  var CARD_MAX_W = 460;
  var CARD_MARGIN = 12;
  var GAP = 14;
  function styleBlock() {
    return `
    .tour-root, .tour-root * { box-sizing: border-box; }
    .tour-root {
      position: fixed; inset: 0; z-index: 2147483006;
      pointer-events: auto;
      font: 14px/1.65 system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;
    }
    .tour-scrim { position: absolute; inset: 0; background: rgba(12, 16, 20, 0.42); }
    .tour-scrim.cut { background: transparent; box-shadow: 0 0 0 9999px rgba(12, 16, 20, 0.42); }
    .tour-spot {
      position: absolute; border-radius: 10px;
      border: 2px solid #2e7d32;
      box-shadow: 0 0 0 4px rgba(46, 125, 50, 0.22);
      transition: all 0.12s ease;
    }
    .tour-card {
      position: absolute; width: ${CARD_MAX_W}px; max-width: calc(100vw - ${CARD_MARGIN * 2}px);
      max-height: calc(100vh - ${CARD_MARGIN * 2}px);
      overflow-y: auto;
      background: #fff; color: #1f2328;
      border: 1px solid #e3e6ea; border-radius: 14px;
      padding: 16px 18px 14px;
      box-shadow: 0 18px 50px rgba(0, 0, 0, 0.26);
      pointer-events: auto;
    }
    .tour-root.dark .tour-card { background: #22262b; color: #e6e8eb; border-color: #3a4048; }
    .tour-head { display: flex; align-items: flex-start; gap: 10px; }
    .tour-title { flex: 1; font-size: 15.5px; font-weight: 650; line-height: 1.45; }
    .tour-x {
      border: none; background: transparent; cursor: pointer;
      color: #6e7781; font-size: 15px; line-height: 1; padding: 4px;
    }
    .tour-root.dark .tour-x { color: #9aa4af; }
    .tour-dots { display: flex; gap: 5px; margin: 10px 0 12px; flex-wrap: wrap; }
    .tour-dots i { width: 20px; height: 3px; border-radius: 2px; background: #e3e6ea; }
    .tour-dots i.on { background: #2e7d32; }
    .tour-root.dark .tour-dots i { background: #3a4048; }
    .tour-root.dark .tour-dots i.on { background: #81c784; }
    .tour-body { font-size: 13px; }
    .tour-body ul, .tour-body ol { margin: 0 0 8px; padding-left: 20px; }
    .tour-body li { margin-bottom: 4px; }
    .tour-body code {
      background: rgba(127, 127, 127, 0.14); border-radius: 4px;
      padding: 1px 5px; font: 12px/1 ui-monospace, monospace;
    }
    .tour-body kbd {
      border: 1px solid #d5d9dd; border-radius: 4px; padding: 1px 5px;
      font: 11px/1 ui-monospace, monospace; background: #f3f5f7;
    }
    .tour-root.dark .tour-body kbd { border-color: #3a4048; background: #2b3036; }
    .tour-tip {
      font-size: 12.5px; line-height: 1.7; margin-top: 6px;
      border: 1px dashed #d5d9dd; border-radius: 9px; padding: 9px 11px; color: #4a535c;
    }
    .tour-root.dark .tour-tip { border-color: #3a4048; color: #b6bfc8; }
    .tour-warn {
      font-size: 12.5px; line-height: 1.7; margin-bottom: 8px;
      border: 1px solid rgba(179, 38, 30, 0.35); background: rgba(179, 38, 30, 0.07);
      border-radius: 9px; padding: 9px 11px;
    }
    .tour-warn > b { color: #b3261e; }
    .tour-root.dark .tour-warn { border-color: rgba(240, 138, 132, 0.4); background: rgba(240, 138, 132, 0.1); }
    .tour-root.dark .tour-warn > b { color: #f08a84; }
    .tour-foot { display: flex; align-items: center; gap: 8px; margin-top: 14px; }
    .tour-foot .tour-count { flex: 1; text-align: center; font-size: 12px; color: #6e7781; }
    .tour-root.dark .tour-foot .tour-count { color: #9aa4af; }
    .tour-foot button {
      font: inherit; padding: 7px 14px; border-radius: 9px; cursor: pointer;
      border: 1px solid #d5d9dd; background: transparent; color: inherit;
    }
    .tour-root.dark .tour-foot button { border-color: #3a4048; }
    .tour-foot button.primary { background: #2e7d32; border-color: #2e7d32; color: #fff; }
    .tour-root.dark .tour-foot button.primary { background: #4caf50; border-color: #4caf50; color: #10230f; }
    .tour-foot button[disabled] { opacity: 0.45; cursor: default; }
    .tour-hint { margin-top: 8px; font-size: 11.5px; color: #8a939b; text-align: center; }
  `;
  }
  function openTour(opts) {
    opts.mount.querySelector(".tour-root")?.remove();
    let index = 0;
    let closed = false;
    const root = document.createElement("div");
    root.className = "tour-root";
    if (opts.dark) root.classList.add("dark");
    root.innerHTML = `
    <style>${styleBlock()}</style>
    <div class="tour-scrim"></div>
    <div class="tour-spot" hidden></div>
    <section class="tour-card" role="dialog" aria-modal="true" aria-label="\u6559\u7A0B">
      <div class="tour-head">
        <strong class="tour-title"></strong>
        <button class="tour-x" data-tour="close" aria-label="\u5173\u95ED\u6559\u7A0B">\u2715</button>
      </div>
      <div class="tour-dots" data-tour="dots"></div>
      <div class="tour-body"></div>
      <div class="tour-foot">
        <button data-tour="prev">\u4E0A\u4E00\u6B65</button>
        <span class="tour-count"></span>
        <button class="primary" data-tour="next"></button>
      </div>
      <div class="tour-hint">\u5173\u6389\u4E4B\u540E\u4E0D\u518D\u81EA\u52A8\u51FA\u73B0\uFF0C\u8BBE\u7F6E\u9875\u300C\u6559\u7A0B\u300D\u91CC\u968F\u65F6\u80FD\u91CD\u770B</div>
    </section>`;
    const q = (sel) => root.querySelector(sel);
    const close = () => {
      if (closed) return;
      closed = true;
      root.remove();
      document.removeEventListener("keydown", onKey, true);
      opts.onClose?.();
    };
    const place = () => {
      const card = q(".tour-card");
      const spot = q(".tour-spot");
      const scrim = q(".tour-scrim");
      const step = opts.steps[index];
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const cardW = Math.min(CARD_MAX_W, vw - CARD_MARGIN * 2);
      const anchor = step?.anchor;
      const target = anchor ? opts.queryRoot.querySelector(anchor) : null;
      if (!target) {
        spot.hidden = true;
        scrim.classList.remove("cut");
        card.style.left = `${Math.round((vw - cardW) / 2)}px`;
        card.style.top = "";
        card.style.bottom = "";
        const h = card.offsetHeight;
        card.style.top = `${Math.max(CARD_MARGIN, Math.round((vh - h) / 2))}px`;
        return;
      }
      const rect = target.getBoundingClientRect();
      spot.hidden = false;
      spot.style.left = `${Math.round(rect.left - 6)}px`;
      spot.style.top = `${Math.round(rect.top - 6)}px`;
      spot.style.width = `${Math.round(rect.width + 12)}px`;
      spot.style.height = `${Math.round(rect.height + 12)}px`;
      const cardH = card.offsetHeight;
      const spaceBelow = vh - rect.bottom;
      const spaceAbove = rect.top;
      const prefer = step?.place ?? "auto";
      const below = prefer === "bottom" || prefer === "auto" && (spaceBelow >= cardH + GAP + CARD_MARGIN || spaceBelow >= spaceAbove);
      let top = below ? rect.bottom + GAP : rect.top - cardH - GAP;
      top = Math.max(CARD_MARGIN, Math.min(top, vh - cardH - CARD_MARGIN));
      let left = rect.left + rect.width / 2 - cardW / 2;
      left = Math.max(CARD_MARGIN, Math.min(left, vw - cardW - CARD_MARGIN));
      card.style.left = `${Math.round(left)}px`;
      card.style.top = `${Math.round(top)}px`;
      card.style.bottom = "";
    };
    const render = () => {
      const step = opts.steps[index];
      if (!step) {
        close();
        return;
      }
      q(".tour-title").textContent = step.title;
      q(".tour-body").innerHTML = step.body;
      const isLast = index >= opts.steps.length - 1;
      q('[data-tour="next"]').textContent = isLast ? "\u77E5\u9053\u4E86" : "\u4E0B\u4E00\u6B65";
      q('[data-tour="prev"]').disabled = index === 0;
      q(".tour-count").textContent = `${index + 1} / ${opts.steps.length}`;
      q('[data-tour="dots"]').innerHTML = opts.steps.map((_, i) => `<i class="${i === index ? "on" : ""}"></i>`).join("");
      if (step.anchor) {
        const target = opts.queryRoot.querySelector(step.anchor);
        target?.scrollIntoView?.({ block: "center", behavior: "auto" });
      }
      place();
    };
    const onKey = (ev) => {
      if (ev.key === "Escape") {
        ev.stopPropagation();
        close();
      } else if (ev.key === "ArrowRight" && index < opts.steps.length - 1) {
        index += 1;
        render();
      } else if (ev.key === "ArrowLeft" && index > 0) {
        index -= 1;
        render();
      }
    };
    root.addEventListener("click", (ev) => {
      const target = ev.target;
      const act = target.closest("[data-tour]")?.dataset["tour"];
      if (act === "close") close();
      else if (act === "prev" && index > 0) {
        index -= 1;
        render();
      } else if (act === "next") {
        if (index >= opts.steps.length - 1) close();
        else {
          index += 1;
          render();
        }
      }
    });
    root.querySelector(".tour-scrim")?.addEventListener("click", close);
    document.addEventListener("keydown", onKey, true);
    opts.mount.appendChild(root);
    render();
    if (typeof globalThis.requestAnimationFrame === "function") {
      globalThis.requestAnimationFrame(() => !closed && place());
    }
    return { close, index: () => index };
  }

  // src/shared/tutorial-steps.ts
  var OPTIONS_TOUR = [
    {
      title: "\u5148\u770B\u6E05\u4E00\u4EF6\u4E8B\uFF1A\u4F60\u73B0\u5728\u5C31\u80FD\u8DD1",
      body: `
      <ul>
        <li>\u8BBE\u7F6E\u91CC<b>\u5DF2\u7ECF\u5185\u7F6E\u4E86\u4E00\u4E2A\u514D\u8D39\u9884\u8BBE</b>\uFF0C\u4E0D\u586B\u4EFB\u4F55 Key \u4E5F\u80FD\u5206\u6790 \u2014\u2014 \u5E95\u4E0B\u7B2C 2 \u6B65\u4F1A\u8BF4\u6E05\u5B83\u7684\u8FB9\u754C\u3002</li>
        <li>\u60F3\u6B63\u7ECF\u7528\u5C31\u6362\u6210\u81EA\u5DF1\u7684\uFF1A<b>DeepSeek / \u667A\u8C31 GLM / Kimi / \u901A\u4E49</b>\uFF0C\u4E00\u4E2A\u957F\u5E16\u901A\u5E38\u51E0\u5206\u94B1\u3002</li>
        <li>\u8FD9\u4E2A\u6269\u5C55<b>\u6CA1\u6709\u670D\u52A1\u5668</b>\uFF1A\u5E16\u6587\u4ECE\u4F60\u7684\u6D4F\u89C8\u5668\u76F4\u8FDE\u4F60\u9009\u7684 AI\uFF0CKey \u53EA\u5B58\u5728\u672C\u673A\u3002</li>
      </ul>
      <div class="tour-tip">\u4E0B\u9762\u6309\u9875\u9762\u4ECE\u4E0A\u5230\u4E0B\u8D70\u4E00\u904D\uFF0C\u4E03\u6B65\uFF0C\u6BCF\u6761\u90FD\u5BF9\u5E94\u754C\u9762\u4E0A\u771F\u5B9E\u5B58\u5728\u7684\u4E1C\u897F\u3002</div>`
    },
    {
      title: "\u300C\u6211\u7684\u4F9B\u5E94\u5546\u300D\uFF1A\u4E00\u952E\u5207\u56DE\u4E0A\u6B21\u7528\u7684",
      anchor: "#saved-list",
      body: `
      <ul>
        <li>\u5206\u6790\u8FC7\u7684\u7AEF\u70B9\u4F1A\u5B58\u5728\u8FD9\u91CC\uFF0C<b>\u70B9\u4E00\u4E0B\u5C31\u5207\u56DE\u53BB</b>\uFF0C\u4E0D\u7528\u6BCF\u6B21\u91CD\u586B\u3002</li>
        <li>\u5207\u6362<b>\u4ECE\u4E0B\u4E00\u6B21\u5206\u6790\u5F00\u59CB\u751F\u6548</b>\uFF0C\u6B63\u5728\u8DD1\u7684\u4EFB\u52A1\u4E0D\u53D7\u5F71\u54CD\u3002</li>
        <li>\u6BCF\u4E2A\u5C0F\u5757\u7684\u53F3\u8FB9\u7F18\u6709 \u2715\uFF0C\u5220\u6389\u4E0D\u7528\u7684\u914D\u7F6E\uFF1B\u5220\u9519\u91CD\u65B0\u52A0\u4E00\u6B21\u5C31\u884C\uFF0C\u4E0D\u4F1A\u52A8\u5386\u53F2\u8BB0\u5F55\u3002</li>
      </ul>`
    },
    {
      title: "\u6311\u4F9B\u5E94\u5546 + \u586B Key",
      anchor: ".grid2",
      body: `
      <ul>
        <li><b>\u5DE6\u8FB9\u662F\u5217\u8868</b>\uFF1A\u641C\u7D22\u6846\u652F\u6301\u540D\u79F0\u3001\u62FC\u97F3\u3001\u7F29\u5199\uFF08\u6BD4\u5982 <code>kimi</code>\u3001<code>zp</code>\u3001<code>mimo</code>\uFF09\uFF0C
            \u6309 <kbd>/</kbd> \u76F4\u63A5\u805A\u7126\uFF0C<kbd>\u2191</kbd><kbd>\u2193</kbd> \u9009\u3001<kbd>Enter</kbd> \u786E\u8BA4\u3002</li>
        <li>\u5217\u8868\u91CC\u7684 <b>plan</b> \u5FBD\u6807\u8868\u793A\u8FD9\u5BB6\u6709\u5957\u9910/\u5305\u6708 \u2014\u2014 \u8DD1\u91CF\u5927\u66F4\u5212\u7B97\uFF1B<b>verified</b> \u8868\u793A\u9A8C\u8BC1\u8FC7\u80FD\u7528\u3002</li>
        <li><b>\u53F3\u8FB9\u586B Key</b>\uFF1A\u7C98\u8FDB\u53BB \u2192 \u70B9\u300C\u4FDD\u5B58\u5E76\u4F7F\u7528\u300D\u2192 \u987A\u624B\u70B9\u300C\u6D4B\u8BD5\u8FDE\u63A5\u300D\uFF0C\u7EFF\u5B57\u662F\u901A\u4E86\uFF0C\u7EA2\u5B57\u4F1A\u8BF4\u539F\u56E0\u3002</li>
        <li>\u624B\u91CC\u6709\u522B\u7684 Key \u4E5F\u884C\uFF1A\u586B\u4EFB\u610F <b>OpenAI \u517C\u5BB9\u5730\u5740</b>\u3002</li>
      </ul>`
    },
    {
      title: "\u82B1\u94B1\uFF1A\u9884\u7B97\u6863\u4F4D + \u5355\u6B21\u4E0A\u9650",
      anchor: "#set-maxspend",
      body: `
      <ul>
        <li><b>\u9884\u7B97\u6863\u4F4D</b>\u51B3\u5B9A\u5207\u51E0\u6BB5\u3001\u5582\u591A\u5C11\u4E0A\u4E0B\u6587\uFF1A\u7ECF\u6D4E\uFF08\u7701 token\uFF09/ \u5747\u8861 / \u6DF1\u5EA6\uFF08\u5403\u6EE1\u7A97\u53E3\uFF09\u3002</li>
        <li><b>\u5355\u6B21\u9884\u7B97\u4E0A\u9650</b>\uFF08\u5143\uFF0C0 = \u4E0D\u9650\uFF09\uFF1A\u8D85\u4E86\u5C31\u505C\u5728\u90A3\u4E00\u8C03\u7528\uFF0C<b>\u660E\u786E\u62A5\u9519</b>\uFF0C\u4E0D\u4F1A\u9759\u9ED8\u5C11\u8DD1\u51E0\u6BB5\u3002</li>
        <li><b>\u5355\u4EF7</b>\u4E24\u4E2A\u90FD\u586B\u624D\u751F\u6548\uFF08\u5143 / \u767E\u4E07 token\uFF09\u3002\u4E0D\u586B\u5C31\u7528\u5185\u7F6E\u53C2\u8003\u4EF7\uFF1B\u672C\u5730\u6A21\u578B\u4E00\u5F8B\u7B97 0\u3002</li>
        <li>\u5206\u6790<b>\u5F00\u8DD1\u524D</b>\u9762\u677F\u4F1A\u5148\u62A5\u300CN \u6BB5 \xB7 \u9884\u8BA1\u8F93\u5165/\u8F93\u51FA \u2248 \xA5x\u300D\uFF1B\u7ED3\u679C\u9875\u811A\u663E\u793A\u5B9E\u9645\u7528\u91CF\u4E0E\u91D1\u989D\u3002</li>
      </ul>`
    },
    {
      title: "\u8D28\u91CF\u4E0E\u901F\u5EA6\uFF1A\u6162\u5728\u54EA\u3001\u8D35\u5728\u54EA",
      anchor: "#set-concurrency",
      body: `
      <ul>
        <li><b>\u601D\u8003\u6863\u4F4D</b>\uFF1A\u5173\u95ED\u6700\u5FEB\u6700\u7701\uFF1B\u5F00\u9AD8\u66F4\u51C6\u4F46\u6162\u4E14\u8D35\u3002\u53EA\u5BF9\u8BA4\u8BC6\u8FD9\u4E2A\u53C2\u6570\u7684\u5382\u5546\u751F\u6548\uFF0C\u5176\u4F59\u5FFD\u7565\u4E0D\u62A5\u9519\u3002</li>
        <li><b>\u5355\u6B21\u8F93\u51FA\u4E0A\u9650</b>\u8C03\u5C0F\u80FD\u660E\u663E\u51CF\u5C11\u8D85\u65F6\uFF1B<b>\u5206\u6BB5\u5927\u5C0F</b>\u5C0F\u6BB5 = \u8BF7\u6C42\u591A\u4F46\u6BCF\u6B21\u5C0F\uFF0C\u9002\u5408\u6162\u6A21\u578B\u3002</li>
        <li><b>\u5206\u6BB5\u5E76\u53D1\u6570</b>\uFF1A4 \u662F\u63A8\u8350\u503C\uFF1B\u7F51\u7EDC\u6162\u6216\u6709 429 \u5C31\u964D\u5230 1\u20132\uFF08\u5E76\u53D1\u8D8A\u9AD8\u8D8A\u5BB9\u6613\u649E\u9650\u6D41\uFF09\u3002</li>
        <li><b>\u5355\u6B21\u8BF7\u6C42\u8D85\u65F6</b>\u522B\u4E00\u5473\u8C03\u5927\uFF1A\u6D4F\u89C8\u5668\u5BF9\u540E\u53F0\u8BF7\u6C42\u7EA6 5 \u5206\u949F\u5C31\u56DE\u6536\uFF0C\u8C03\u592A\u5927\u4F1A\u53D8\u6210\u300C\u8BF7\u6C42\u88AB\u4E2D\u65AD\u300D\u3002</li>
        <li><b>\u6E29\u5EA6</b>\uFF1A\u62BD\u53D6\u578B\u4EFB\u52A1 0.2 \u5C31\u591F\uFF0C0.5 \u4EE5\u4E0A\u5BB9\u6613\u7F16\u5185\u5BB9\u3002</li>
      </ul>`
    },
    {
      title: "\u9690\u79C1\u4E0E\u7701 token\uFF08\u8FD9\u51E0\u4E2A\u5F00\u5173\u771F\u7684\u82B1\u94B1\uFF09",
      anchor: "#set-mask",
      body: `
      <ul>
        <li><b>\u6635\u79F0\u8131\u654F</b>\uFF1A\u53D1\u9001\u524D\u628A\u7528\u6237\u6635\u79F0\u6362\u6210\u300C\u7528\u62371\u300D\uFF0C\u5750\u6807\u4ECD\u80FD\u5BF9\u56DE\u771F\u5B9E\u697C\u5C42\u3002</li>
        <li><b>\u538B\u7F29\u7EAF\u8BED\u6C14\u8BCD/\u7EAF\u56FE</b>\uFF1A\u805A\u5408\u6210\u4E00\u884C\uFF0C\u4E0D\u5220\u6570\u636E\uFF1B\u73A9\u6897\u3001\u77ED\u53E5\u3001\u91D1\u53E5\u4E00\u6982\u4E0D\u52A8\u3002</li>
        <li><b>\u4EE3\u53F7\u6D88\u6B67</b>\uFF1A\u5148\u628A \u{1F42D} / \u4E09\u963F\u54E5 \u8FD9\u7C7B\u53EB\u6CD5\u5F52\u5E76\uFF0C\u591A\u82B1\u4E00\u6B21\u5C0F\u8C03\u7528\uFF0C\u6362\u6765\u4E0D\u8BA4\u9519\u4EBA\u3002</li>
        <li><b>\u7ACB\u573A/\u4E89\u8BAE\u5206\u5E03</b>\uFF1A\u4E8B\u4EF6\u697C\u989D\u5916\u505A\u4E00\u6B21\u89C2\u70B9\u805A\u7C7B\uFF1B\u95F2\u804A\u697C\u4E0D\u751F\u6210\uFF0C\u4E5F\u4E0D\u591A\u82B1\u3002</li>
        <li><b>\u8FFD\u95EE</b>\uFF1A\u5173\u6389\u540E\u7ED3\u679C\u9875\u4E0D\u663E\u793A\u8FFD\u95EE\u6846\uFF0C<b>\u4E0D\u4F1A\u6709\u4EFB\u4F55\u989D\u5916\u8C03\u7528</b>\uFF1B\u95EE\u8FC7\u7684\u95EE\u9898\u4ECD\u7559\u5728\u5386\u53F2\u91CC\u3002</li>
      </ul>`
    },
    {
      title: "\u672C\u7EC4\u4EE3\u53F7\u8BCD\u5178\uFF1A\u4E00\u7EC4\u4E00\u5957\u8BCD\u8868",
      anchor: "#lex-groups",
      body: `
      <ul>
        <li>\u70B9\u7EC4\u540D\u5C55\u5F00\u5C31\u80FD<b>\u589E\u5220\u6539\u8BCD\u6761</b>\uFF0C\u4E0D\u7528\u56DE\u9762\u677F\u3002</li>
        <li><b>\u9884\u8BBE\u6309\u7EC4\u7ED1\u5B9A</b>\uFF1A\u7ED1\u5B9A\u54EA\u5957\u704C\u54EA\u5957\uFF0C<b>\u6CA1\u7ED1\u5B9A\u5C31\u4E0D\u704C</b> \u2014\u2014 \u4E0D\u540C\u7EC4\u7684\u9ED1\u8BDD\u4E0D\u4F1A\u4E92\u76F8\u6C61\u67D3\u3002</li>
        <li>\u628A\u8C03\u597D\u7684\u7EC4\u300C<b>\u5B58\u4E3A\u9884\u8BBE</b>\u300D\uFF0C\u5C31\u80FD\u7ED1\u7ED9\u522B\u7684\u7EC4\uFF08\u4F8B\u5982\u4E50\u5B50\u7EC4\u7684 \u{1F41F} = \u865E\u4E66\u6B23\uFF09\u3002</li>
        <li>\u81EA\u5B9A\u4E49\u9884\u8BBE\u662F<b>\u5FEB\u7167</b>\uFF0C\u6E90\u7EC4\u6539\u4E86\u4E0D\u4F1A\u81EA\u5DF1\u540C\u6B65\uFF1B\u8981\u66F4\u65B0\u70B9\u300C\u7528\u672C\u7EC4\u8BCD\u8868\u66F4\u65B0\u300D\u3002</li>
      </ul>`
    },
    {
      title: "\u6570\u636E\u4E0E\u62A5\u969C\uFF1A\u4E1C\u897F\u90FD\u5728\u4F60\u81EA\u5DF1\u673A\u5668\u4E0A",
      anchor: "#diag-export",
      body: `
      <ul>
        <li>\u5386\u53F2\u4E0A\u9650\u3001\u7D2F\u8BA1\u697C\u5C42\u3001\u8986\u76D6\u5C0F\u7EC4\u90FD\u5728\u4E0A\u9762\uFF1B<b>\u5BFC\u51FA JSON / HTML</b> \u81EA\u5DF1\u5E26\u8D70\uFF0C<b>\u5BFC\u5165</b>\u6362\u673A\u5668\u63A5\u7740\u7528\u3002</li>
        <li>\u300C<b>\u7ACB\u5373\u5907\u4EFD</b>\u300D\u4F1A\u628A\u5386\u53F2\u5199\u5230\u4F60\u6307\u5B9A\u7684\u4E0B\u8F7D\u4F4D\u7F6E\uFF1B<b>\u5BFC\u51FA\u8BBE\u7F6E</b>\u4E0D\u542B Key\u3002</li>
        <li>\u9047\u5230\u95EE\u9898\u62A5\u7ED9\u522B\u4EBA\u65F6\u70B9\u300C<b>\u5BFC\u51FA\u8BCA\u65AD\u5305</b>\u300D\uFF1A\u7248\u672C\u3001\u4F9B\u5E94\u5546\u578B\u53F7\u3001\u8BBE\u7F6E\u3001\u6700\u8FD1\u544A\u8B66 \u2014\u2014
            <b>\u4E0D\u542B Key\u3001\u4E0D\u542B\u5E16\u5B50\u6807\u9898\u548C\u6B63\u6587</b>\uFF0C\u5BFC\u51FA\u524D\u53EF\u4EE5\u81EA\u5DF1\u6253\u5F00\u770B\u3002</li>
        <li>\u4E0B\u9762\u8FD8\u6709\u5206\u6790\u65E5\u5FD7\uFF0C\u6392\u67E5\u5931\u8D25\u539F\u56E0\u65F6\u5148\u770B\u90A3\u91CC\u3002</li>
      </ul>`
    }
  ];
  var GROUP_TOUR = [
    {
      title: "\u8BBA\u575B\u9875\uFF08\u5C0F\u7EC4\u5217\u8868\uFF09\uFF1A\u6279\u91CF\u5206\u6790\u5165\u53E3",
      anchor: '[data-action="toggle"]',
      body: `
      <ul>
        <li>\u53F3\u4E0B\u89D2\u8FD9\u4E2A <b>\u{1F3B5} \u6279\u91CF\u5206\u6790</b> \u6309\u94AE\u53EA\u5728\u5C0F<b>\u7EC4\u5217\u8868\u9875</b>\u51FA\u73B0\uFF0C\u5E16\u5B50\u9875\u90A3\u8FB9\u662F\u300C\u{1F916} AI \u5206\u6790\u300D\u3002</li>
        <li>\u70B9\u5F00\u9762\u677F\u540E\uFF0C<b>\u6B63\u6587\u533A\u5C31\u53D8\u6210\u6279\u91CF\u9762\u677F</b> \u2014\u2014 \u52FE\u5E16\u5B50\u3001\u8DD1\u3001\u770B\u8FDB\u5EA6\uFF0C\u90FD\u5728\u8FD9\u513F\u3002</li>
        <li>\u53F3\u4E0A\u89D2\u7684 <b>\u2014</b> / <b>\u2715</b> \u53EA\u662F\u6536\u8D77\u9762\u677F\uFF0C<b>\u4E0D\u4F1A\u4E2D\u65AD\u6B63\u5728\u8DD1\u7684\u4EFB\u52A1</b>\u3002</li>
      </ul>`
    },
    {
      title: "\u6279\u91CF\u600E\u4E48\u8DD1",
      anchor: '[data-role="body"]',
      body: `
      <ul>
        <li>\u5148<b>\u52FE\u9009\u8981\u8DD1\u7684\u5E16\u5B50</b>\uFF08\u53EF\u4EE5\u5168\u9009\u5F53\u524D\u9875\uFF09\uFF0C\u518D\u70B9\u5F00\u59CB\uFF1B\u4EFB\u52A1\u6392\u961F\u8DD1\uFF0C<b>\u540C\u65F6\u53EA\u8DD1 1 \u4E2A</b> \u2014\u2014
            \u5E76\u884C\u53EA\u4F1A\u4E92\u76F8 429\u3002</li>
        <li>\u6BCF\u4E2A\u5E16\u5B50\u8DD1\u5B8C\u7ACB\u523B\u843D\u5E93\uFF0C<b>\u4E2D\u9014\u5173\u9762\u677F\u4E0D\u4E22</b>\uFF0C\u56DE\u6765\u8FD8\u662F\u90A3\u4E2A\u8FDB\u5EA6\u3002</li>
        <li>\u6709\u5931\u8D25\u7684\u70B9\u300C<b>\u91CD\u8BD5\u5931\u8D25</b>\u300D\u53EA\u8865\u8DD1\u5931\u8D25\u7684\u90A3\u51E0\u4E2A\uFF0C\u4E0D\u91CD\u8DD1\u5DF2\u5B8C\u6210\u7684\u3002</li>
        <li>\u7528\u514D\u8D39\u9884\u8BBE\u65F6<b>\u522B\u5F00\u6279\u91CF</b>\uFF1A\u4E00\u6B21\u5341\u51E0\u5E16\u5FC5\u7136\u649E\u9650\u6D41\u3002</li>
      </ul>`
    },
    {
      title: "\u6807\u9898\u680F\u8FD9\u6392\u6309\u94AE\u90FD\u5E72\u4EC0\u4E48",
      anchor: ".da-head-actions",
      body: `
      <ul>
        <li><b>\u{1F4DC} \u5386\u53F2</b>\uFF1A\u8DD1\u8FC7\u7684\u5E16\u90FD\u5728\u8FD9\uFF0C\u652F\u6301\u62FC\u97F3\u7F29\u5199\u641C\u7D22\u3001\u5BFC\u51FA/\u5BFC\u5165\u3001\u5220\u9664\u4E0E\u64A4\u9500\u3002</li>
        <li><b>\u{1F4D6} \u8BCD\u5178</b>\uFF1A\u672C\u7EC4\u9ED1\u8BDD\u8868\uFF0C\u53EF\u4EE5\u9010\u6761\u589E\u5220\u6539\uFF0C\u4E5F\u80FD\u628A\u8BED\u6599\u5BFC\u51FA\u53BB\u5EFA\u8BCD\u3002</li>
        <li><b>\u{1F4E4}</b>\uFF1A\u5BFC\u51FA\u672C\u7EC4\u8BED\u6599\uFF08JSON\uFF09\uFF0C\u7528\u6765\u5EFA\u8BCD\u5178\u3002</li>
        <li><b>\u{1F4C5}</b>\uFF1A\u7EC4\u5185\u8FD1\u671F\u6C47\u603B\uFF08<b>\u53EA\u6C47\u603B\u5DF2\u6709\u5206\u6790\uFF0C\u4E0D\u8C03\u7528\u6A21\u578B</b>\uFF0C\u6240\u4EE5\u4E0D\u82B1\u94B1\uFF09\u3002</li>
        <li><b>\u{1F4A4}</b> \u601D\u8003\u6863\u4F4D \xB7 <b>\u{1F319}</b> \u6DF1\u6D45\u8272 \xB7 <b>\u2014</b> \u6700\u5C0F\u5316 \xB7 <b>\u2715</b> \u5173\u95ED\u3002</li>
      </ul>`
    },
    {
      title: "\u7EC4\u5185\u6C47\u603B\uFF1A\u4E0D\u82B1\u94B1\u770B\u5168\u7EC4\u52A8\u6001",
      anchor: '[data-action="digest"]',
      body: `
      <ul>
        <li>\u9009\u65F6\u95F4\u7A97\uFF087 / 30 / 90 \u5929\uFF09\u548C\u5E16\u6570\u4E0A\u9650\uFF0810 / 20 / 50\uFF09\uFF0C\u770B\u8FD9\u6BB5\u65F6\u95F4\u91CC\u54EA\u4E9B\u8BDD\u9898\u53CD\u590D\u51FA\u73B0\u3002</li>
        <li>\u5B83<b>\u4E0D\u8C03\u7528\u6A21\u578B</b>\uFF1A\u53EA\u7EDF\u8BA1\u4F60\u5DF2\u7ECF\u5206\u6790\u8FC7\u7684\u7ED3\u679C\uFF0C\u6240\u4EE5\u968F\u4FBF\u70B9\u3002</li>
        <li>\u5982\u679C\u63D0\u793A\u8986\u76D6\u4E0D\u8DB3\uFF0C\u8BF4\u660E\u4F60\u5728\u90A3\u4E2A\u65F6\u95F4\u7A97\u91CC\u5206\u6790\u5F97\u592A\u5C11\uFF0C\u5148\u8DD1\u51E0\u5E16\u518D\u770B\u3002</li>
      </ul>`
    },
    {
      title: "\u9762\u677F\u600E\u4E48\u6446\uFF1A\u4F4D\u7F6E\u548C\u5927\u5C0F\u662F\u8BB0\u7740\u7684",
      anchor: ".da-head",
      body: `
      <ul>
        <li>\u6309\u4F4F<b>\u6807\u9898\u680F</b>\u62D6\u5230\u522B\u5904\uFF1B\u53F3\u4E0B\u89D2\u90A3\u6761<b>\u659C\u7EB9</b>\u62D6\u62FD\u6539\u5927\u5C0F\uFF08\u6700\u5C0F 320\xD7220\uFF09\u3002</li>
        <li><b>\u53CC\u51FB\u6807\u9898\u680F</b>\u590D\u4F4D\u5230\u53F3\u4E0B\u89D2\u5E76\u6E05\u6389\u8BB0\u5FC6\u3002</li>
        <li>\u5C3A\u5BF8\u548C\u4F4D\u7F6E<b>\u5168\u7AD9\u5171\u4EAB</b>\uFF1A\u5728\u5E16\u5B50\u9875\u8C03\u597D\u7684\uFF0C\u56DE\u5230\u5217\u8868\u9875\u8FD8\u662F\u8FD9\u4E2A\u5927\u5C0F\u3002</li>
        <li>\u624B\u673A\u4E0A\u4E0D\u7528\u8C03\uFF1A\u9762\u677F\u662F\u6574\u5C4F\u62BD\u5C49\uFF0C<b>\u4ECE\u9876\u90E8\u6293\u624B\u5F80\u4E0B\u6ED1</b>\u6536\u8D77\uFF0C\u6807\u9898\u884C\u53F3\u7AEF\u8FD8\u6709\u5E38\u9A7B \u2715\u3002</li>
      </ul>`
    }
  ];
  var TOPIC_TOUR = [
    {
      title: "\u697C\u5185\u9875\uFF08\u5E16\u5B50\uFF09\uFF1A\u4ECE\u8FD9\u91CC\u5F00\u59CB\u5206\u6790",
      anchor: '[data-action="toggle"]',
      body: `
      <ul>
        <li>\u53F3\u4E0B\u89D2 <b>\u{1F916} AI \u5206\u6790</b>\uFF0C\u6216\u8005 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd>\uFF08Mac \u7528 \u2318\uFF09\u3002</li>
        <li>\u70B9\u5F00\u9762\u677F\u4F1A\u5148\u67E5\u8FD9\u5E16<b>\u6709\u6CA1\u6709\u5206\u6790\u8FC7</b> \u2014\u2014 \u5206\u6790\u8FC7\u5C31\u63D0\u793A\u300C\u589E\u91CF\u5206\u6790\u300D\uFF0C\u53EA\u628A\u65B0\u697C\u5C42\u9001\u8FDB\u6A21\u578B\u3002</li>
        <li>\u7B2C\u4E00\u6B21\u8BD5\u624B\u5EFA\u8BAE\u6311 <b>100 \u5C42\u4EE5\u5185</b>\u7684\u5C0F\u5E16\uFF1A\u4FBF\u5B9C\u3001\u5FEB\uFF0C\u80FD\u7ACB\u523B\u770B\u51FA\u5B83\u9760\u4E0D\u9760\u8C31\u3002</li>
      </ul>`
    },
    {
      title: "\u8DD1\u8D77\u6765\u4E4B\u540E\uFF1A\u8FDB\u5EA6\u3001\u6682\u505C\u3001\u522B\u6015\u5173\u7A97",
      anchor: '[data-role="body"]',
      body: `
      <ul>
        <li>\u5F00\u8DD1\u524D\u4F1A\u5148\u62A5\u4E00\u884C<b>\u9884\u4F30</b>\uFF1A\u51E0\u6BB5\u3001\u8F93\u5165\u8F93\u51FA token\u3001\u5927\u6982\u591A\u5C11\u94B1\u3002</li>
        <li>\u957F\u697C\u4F1A\u5207\u6210\u591A\u6BB5\u5E76\u53D1\u8DD1\uFF0C\u5408\u5E76\u9636\u6BB5\u80FD\u770B\u5230\u300C\u5408\u5E76\u4E2D\u2026\u5DF2\u751F\u6210 N \u5B57\u300D\u7684\u5FC3\u8DF3\u3002</li>
        <li><b>\u6682\u505C / \u7EE7\u7EED / \u53D6\u6D88</b>\u90FD\u5728\u9762\u677F\u91CC\uFF1B<b>\u5173\u6389\u9762\u677F\u4E0D\u4F1A\u4E2D\u65AD\u4EFB\u52A1</b>\uFF0C\u4EFB\u52A1\u5728\u540E\u53F0\u7EE7\u7EED\u3002</li>
        <li>\u88AB\u6D4F\u89C8\u5668\u56DE\u6536\uFF08Service Worker \u4F11\u7720\uFF09\u7684\u4EFB\u52A1\u4F1A\u6807\u6210\u300C\u5DF2\u4E2D\u65AD\u300D\uFF0C\u70B9<b>\u91CD\u8BD5</b>\u63A5\u7740\u8DD1\uFF0C\u5386\u53F2\u4E0D\u4F1A\u4E22\u3002</li>
      </ul>`
    },
    {
      title: "\u7ED3\u679C\u600E\u4E48\u8BFB",
      body: `
      <ul>
        <li>\u9876\u90E8\u662F<b>\u4E00\u53E5\u8BDD\u603B\u7ED3</b>\u548C<b>\u8BDD\u9898\u5217\u8868</b>\uFF1A\u6BCF\u4E2A\u8BDD\u9898\u5E26\u70ED\u5EA6\u3001\u60C5\u7EEA\u503E\u5411\u548C\u5F15\u7528\u697C\u5C42\u53F7\u3002</li>
        <li><b>\u70ED\u8BC4</b>\u662F\u503C\u5F97\u5355\u770B\u7684\u697C\u5C42\uFF0C<b>\u9AD8\u4EAE</b>\u662F\u91D1\u53E5\uFF08\u5F15\u6587\u5FC5\u987B\u548C\u539F\u6587\u5BF9\u5F97\u4E0A\uFF0C\u5BF9\u4E0D\u4E0A\u4F1A\u88AB\u4E22\u6389\u5E76\u8BB0\u4E00\u6761\u544A\u8B66\uFF09\u3002</li>
        <li>\u4E8B\u4EF6\u697C\u4F1A\u591A\u4E00\u5757<b>\u7ACB\u573A/\u4E89\u8BAE\u5206\u5E03</b>\uFF08\u6B63\u53CD\u65B9\u6BD4\u4F8B + \u89C2\u70B9\u805A\u7C7B\uFF09\uFF1B\u95F2\u804A\u697C\u4E0D\u751F\u6210\u3002</li>
        <li>\u5E95\u90E8\u300C<b>\u6CE8\u610F\u4E8B\u9879</b>\u300D\u5199\u7684\u662F\u8FD9\u6B21\u5206\u6790\u7684\u5C40\u9650\uFF0C\u522B\u8DF3\u8FC7\u5B83\u3002</li>
      </ul>`
    },
    {
      title: "\u770B\u5230\u5F15\u7528\u60F3\u6838\u5BF9\uFF1A\u70B9\u697C\u5C42\u53F7\u770B\u539F\u6587",
      body: `
      <ul>
        <li>\u70B9\u6B63\u6587\u91CC\u7684 <b>#123</b> \u8FD9\u7C7B\u697C\u5C42\u53F7\uFF0C\u76F4\u63A5\u5F39\u51FA\u90A3\u4E00\u5C42\u7684\u539F\u6587\uFF0C<b>\u4E0D\u7528\u79BB\u5F00\u5F53\u524D\u9875</b>\u3002</li>
        <li>\u5F39\u5C42\u8D34\u7740\u9762\u677F\u5F39\u51FA\uFF08\u5DE6\u4FA7\u6709\u7A7A\u95F4\u5C31\u653E\u5DE6\u8FB9\uFF0C\u6CA1\u6709\u5C31\u76D6\u5728\u9762\u677F\u5185\u90E8\u5E76\u538B\u6697\uFF09\uFF1B\u624B\u673A\u4E0A\u6574\u5C4F\u94FA\u6EE1\u3002</li>
        <li><b>Esc</b> \u6216\u70B9\u7A7A\u767D\u5904\u5173\u95ED\uFF0C\u5173\u6389\u8FD8\u662F\u56DE\u5230\u4F60\u521A\u624D\u7684\u4F4D\u7F6E\u3002</li>
      </ul>`
    },
    {
      title: "\u8FFD\u95EE\uFF1A\u5B83\u56DE\u7B54\u67D0\u4E2A\u5177\u4F53\u95EE\u9898",
      body: `
      <ul>
        <li>\u7ED3\u679C\u5E95\u90E8\u7684 <b>\u300C\u6709\u7591\u95EE\uFF1F\u6765\u95EE\u6211\uFF01\u300D</b> \u662F\u5E38\u9A7B\u6761\uFF0C\u968F\u6EDA\u52A8\u4E00\u76F4\u5728\u3002</li>
        <li>\u8FFD\u95EE<b>\u4E0D\u4F1A\u91CD\u8DD1\u5168\u91CF\u5206\u6790</b>\uFF1A\u53EA\u6311\u76F8\u5173\u697C\u5C42\u9001\u8FDB\u6A21\u578B\uFF0C\u6240\u4EE5\u4FBF\u5B9C\u5F88\u591A\u3002</li>
        <li>\u95EE\u8FC7\u7684\u95EE\u9898\u4F1A\u5B58\u5728\u8FD9\u6761\u5386\u53F2\u91CC\uFF08\u6700\u591A 20 \u6761\uFF09\uFF0C\u4E0B\u6B21\u6253\u5F00\u8FD8\u5728\u3002</li>
        <li>\u8BBE\u7F6E\u91CC\u5173\u6389\u8FFD\u95EE\u540E\uFF0C\u8FD9\u91CC\u6574\u5757\u90FD\u4E0D\u51FA\u73B0\uFF0C\u4E5F\u4E0D\u4F1A\u6709\u4EFB\u4F55\u989D\u5916\u8C03\u7528\u3002</li>
      </ul>`
    },
    {
      title: "\u7ED3\u679C\u8FD8\u80FD\u600E\u4E48\u7528",
      body: `
      <ul>
        <li><b>\u91CD\u65B0\u5206\u6790</b>\uFF1A\u60F3\u6362\u6A21\u578B\u518D\u8DD1\u4E00\u904D\u3002</li>
        <li><b>\u590D\u5236\u7ED3\u8BBA\u6587\u672C</b> / <b>\u590D\u5236 Markdown</b>\uFF1A\u540E\u8005\u5E26\u6807\u9898\u3001\u8BDD\u9898\u548C\u5F15\u7528\u697C\u5C42\uFF0C\u9002\u5408\u53D1\u7FA4\u6216\u8D34\u8FDB\u7B14\u8BB0\u3002</li>
        <li><b>\u270F\uFE0F \u7F16\u8F91</b>\uFF1A\u6539\u603B\u7ED3\u6216\u5907\u6CE8\uFF08AI \u53EF\u80FD\u5199\u6B6A\uFF09\uFF0C\u6539\u9519\u4E86\u6709<b>\u64A4\u9500</b>\u3002</li>
        <li><b>\u{1F5BC}\uFE0F \u5206\u4EAB\u56FE</b>\uFF1A\u751F\u6210\u4E00\u5F20 1080 \u5BBD\u7684\u5361\u7247 PNG\u3002</li>
        <li>\u6807\u9898\u680F <b>\u{1F4DC} \u5386\u53F2</b> / <b>\u{1F4D6} \u8BCD\u5178</b> \u8DDF\u8BBA\u575B\u9875\u662F\u540C\u4E00\u5957\u3002</li>
      </ul>`
    }
  ];
  function tourFor(scope) {
    if (scope === "options") return OPTIONS_TOUR;
    if (scope === "group") return GROUP_TOUR;
    return TOPIC_TOUR;
  }

  // src/ui/panel/group-scan.ts
  var SKIP_TITLE = /^(置顶|组规|举报|公告|申删|返回|更多|下一页|上一页)/;
  function scrapeThreadsFromDom(limit = 60) {
    const out = [];
    const seen = /* @__PURE__ */ new Set();
    const anchors = document.querySelectorAll('a[href*="/topic/"]');
    for (const a of Array.from(anchors)) {
      const href = a.href || a.getAttribute("href") || "";
      const m = href.match(/\/topic\/(\d+)/);
      if (!m?.[1]) continue;
      const topicId = m[1];
      if (seen.has(topicId)) continue;
      const title = (a.textContent ?? "").trim();
      if (!title || title.length < 2) continue;
      if (SKIP_TITLE.test(title)) continue;
      seen.add(topicId);
      let replies = 0;
      let lastReply = "";
      const row = a.closest("tr, li, .topic-item, .article, .title") ?? a.parentElement;
      if (row) {
        const text = (row.textContent ?? "").replace(/\s+/g, " ");
        const cells = row.querySelectorAll("td");
        for (const cell of Array.from(cells)) {
          const n = Number.parseInt((cell.textContent ?? "").trim(), 10);
          if (!Number.isNaN(n) && n > 0) {
            replies = n;
            break;
          }
        }
        if (!replies) {
          const mm = text.match(/(\d+)\s*(?:条回应|条回复|回复|回应)/);
          if (mm?.[1]) replies = Number.parseInt(mm[1], 10);
        }
        const tm = text.match(/\d{1,2}-\d{1,2}\s+\d{1,2}:\d{2}/);
        if (tm) lastReply = tm[0];
      }
      out.push({
        topicId,
        url: `https://www.douban.com/group/topic/${topicId}/`,
        title,
        replies,
        lastReply
      });
      if (out.length >= limit) break;
    }
    return out;
  }
  function normalizePostDate(raw) {
    const m = String(raw ?? "").match(/(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return "";
    const month = Number(m[2]);
    const day = Number(m[3]);
    if (month < 1 || month > 12 || day < 1 || day > 31) return "";
    return `${m[1]}-${m[2]}-${m[3]}`;
  }
  function extractTopicPostDate(doc = document) {
    const inComments = (el) => Boolean(el.closest("#comments, .topic-reply, .comment-item, .comment-list, #douban-ai-analyzer-host"));
    const matchDateTime = (text) => {
      const m = text.match(/(\d{4}-\d{2}-\d{2})\s+\d{2}:\d{2}/);
      return m?.[1] ? normalizePostDate(m[1]) : "";
    };
    const timeSelectors = [
      ".topic-doc .create-time",
      ".topic-doc .color-green",
      ".topic-doc time",
      ".topic-content .create-time",
      ".topic-meta time",
      ".topic-meta .timestamp",
      ".note-header .pubtime",
      "article header time"
    ];
    for (const sel of timeSelectors) {
      const el = doc.querySelector(sel);
      if (!el || inComments(el)) continue;
      const raw = el.getAttribute("datetime") || el.textContent || "";
      const got = matchDateTime(raw) || normalizePostDate(raw);
      if (got) return got;
    }
    const metaSelectors = [
      ".topic-doc h3",
      ".topic-doc",
      ".topic-meta",
      ".topic-header",
      ".author-info",
      ".note-header"
    ];
    for (const sel of metaSelectors) {
      const el = doc.querySelector(sel);
      if (!el || inComments(el)) continue;
      const got = matchDateTime(el.textContent ?? "");
      if (got) return got;
    }
    for (const sel of ['meta[property="article:published_time"]', 'meta[name="pubdate"]', 'meta[itemprop="datePublished"]']) {
      const content = doc.querySelector(sel)?.getAttribute("content");
      const got = normalizePostDate(content ?? "");
      if (got) return got;
    }
    const h1 = doc.querySelector("h1");
    if (h1 && !inComments(h1)) {
      let cur = h1.nextElementSibling;
      for (let i = 0; i < 4 && cur; i += 1, cur = cur.nextElementSibling) {
        if (inComments(cur)) break;
        const got2 = matchDateTime(cur.textContent ?? "");
        if (got2) return got2;
      }
      const parentText = h1.parentElement?.textContent ?? "";
      const got = matchDateTime(parentText);
      if (got) return got;
    }
    return "";
  }
  var RESERVED_GROUP_PATHS = /* @__PURE__ */ new Set([
    "topic",
    "search",
    "mine",
    "explore",
    "people",
    "all",
    "new_topic",
    "invitation",
    "join",
    "about",
    "manage",
    "rec",
    "rss"
  ]);
  function matchGroupSlug(urlOrPath) {
    let pathname = urlOrPath;
    try {
      if (/^https?:\/\//i.test(urlOrPath)) pathname = new URL(urlOrPath).pathname;
    } catch {
    }
    const m = pathname.match(/^\/group\/([a-zA-Z0-9_-]+)(?:\/(?:discussion)?)?(?:\/|$)/);
    const slug = m?.[1] ?? "";
    if (!slug || RESERVED_GROUP_PATHS.has(slug.toLowerCase())) return "";
    return slug;
  }
  function currentGroupId(doc = document, pathname = window.location.pathname) {
    const numeric = pathname.match(/^\/group\/(\d+)/);
    if (numeric?.[1]) return numeric[1];
    const slug = matchGroupSlug(pathname);
    if (!slug) return "";
    const mobileAgent = doc.querySelector('meta[name="mobile-agent"]')?.getAttribute("content") ?? "";
    const ma = mobileAgent.match(/\/group\/(\d+)/);
    if (ma?.[1]) return ma[1];
    const alt = doc.querySelector('link[rel="alternate"]')?.getAttribute("href") ?? "";
    const altMatch = alt.match(/\/group\/(\d+)/);
    if (altMatch?.[1]) return altMatch[1];
    const gidAttr = doc.querySelector("[data-gid], [data-group-id]");
    const attrVal = gidAttr?.getAttribute("data-gid") ?? gidAttr?.getAttribute("data-group-id") ?? "";
    if (/^\d+$/.test(attrVal)) return attrVal;
    const groupLinks = doc.querySelectorAll('a[href*="/group/"]');
    for (const a of Array.from(groupLinks)) {
      const href = a.getAttribute("href") ?? "";
      const gm = href.match(/\/group\/(\d+)(?:\/(?:discussion|join|members|new_topic|search))?(?:\/|$|\?)/);
      if (gm?.[1]) return gm[1];
    }
    return slug;
  }
  function currentGroupName() {
    const el = document.querySelector("#group-info h1") ?? document.querySelector(".group-item .title a") ?? document.querySelector("h1");
    const text = (el?.textContent ?? "").trim();
    if (text) return text;
    return document.title.replace(/\s*\(豆瓣\)\s*$/, "").replace(/小组.*$/, "").trim() || "\u5F53\u524D\u5C0F\u7EC4";
  }
  function findGroupFromTopicDom(doc = document) {
    const prioritySelectors = [
      '.aside .group-item .title a[href*="/group/"]',
      '#group-info a[href*="/group/"]',
      '.group-info a[href*="/group/"]',
      '.aside a[href*="/group/"]',
      '.crumb a[href*="/group/"]',
      'a[href*="/group/"]'
    ];
    let fallbackSlug = null;
    const seen = /* @__PURE__ */ new Set();
    for (const sel of prioritySelectors) {
      for (const a of Array.from(doc.querySelectorAll(sel))) {
        if (seen.has(a)) continue;
        seen.add(a);
        if (a.closest("#douban-ai-analyzer-host")) continue;
        const rawHref = a.getAttribute("href") ?? a.href ?? "";
        const slug = matchGroupSlug(rawHref);
        if (!slug) continue;
        const text = (a.textContent ?? "").replace(/^(?:来自：?|小组：?)/, "").trim();
        if (/^\d+$/.test(slug)) {
          return { groupId: slug, groupName: text };
        }
        if (!fallbackSlug) {
          fallbackSlug = { groupId: slug, groupName: text };
        }
      }
    }
    return fallbackSlug;
  }

  // src/ui/panel/batch-panel.ts
  var SEL_KEY = "douban_batch_selected";
  var ICON = {
    pending: "\u23F3",
    running: "\u{1F504}",
    done: "\u2705",
    skipped: "\u23ED\uFE0F",
    failed: "\u274C"
  };
  function shortTitle(title, max = 30) {
    const t = title.trim();
    return t.length > max ? `${t.slice(0, max)}\u2026` : t;
  }
  function createBatchPanel(deps) {
    const { container } = deps;
    let view = { kind: "loading", message: "\u6B63\u5728\u8BFB\u53D6\u672C\u7EC4\u5E16\u5B50\u2026" };
    let selected = /* @__PURE__ */ new Set();
    let keyword = "";
    let destroyed = false;
    function loadSelection() {
      try {
        const raw = sessionStorage.getItem(SEL_KEY);
        const arr = raw ? JSON.parse(raw) : [];
        return new Set(Array.isArray(arr) ? arr.map(String) : []);
      } catch {
        return /* @__PURE__ */ new Set();
      }
    }
    function saveSelection() {
      try {
        sessionStorage.setItem(SEL_KEY, JSON.stringify([...selected]));
      } catch {
      }
    }
    selected = loadSelection();
    let ticker = null;
    function syncTicker() {
      const running = view.kind === "progress" && view.snap.phase === "running";
      if (running && ticker === null) {
        ticker = window.setInterval(() => {
          if (!destroyed && view.kind === "progress" && view.snap.phase === "running") {
            renderProgress(view.snap);
          }
        }, 1e3);
      } else if (!running && ticker !== null) {
        window.clearInterval(ticker);
        ticker = null;
      }
    }
    function render() {
      if (destroyed) return;
      syncTicker();
      switch (view.kind) {
        case "loading":
          container.innerHTML = `<div class="da-batch-loading"><div class="da-spinner"></div>${escapeHtml(view.message)}</div>`;
          return;
        case "error":
          container.innerHTML = `
          <div class="da-error">${escapeHtml(view.message)}</div>
          <div class="da-actions">
            ${view.canRetry ? '<button class="da-action" data-batch-action="refresh">\u91CD\u65B0\u8BFB\u53D6</button>' : ""}
            <button class="da-action ghost" data-batch-action="open-history">\u770B\u5386\u53F2</button>
          </div>`;
          return;
        case "picker":
          renderPicker(view);
          return;
        case "confirm":
          renderConfirm(view);
          return;
        case "progress":
          renderProgress(view.snap);
          return;
        case "summary":
          renderSummary(view.snap);
          return;
      }
      syncTicker();
    }
    function itemRow(item, checked) {
      const analyzed = item.prevTotal === null ? '<i class="da-badge ai">\u672A\u5206\u6790</i>' : `<i class="da-badge">\u5DF2\u5206\u6790 ${item.prevTotal}\u5C42</i>`;
      const diff = item.prevTotal !== null && item.diff > 0 ? `<i class="da-badge manual">+${item.diff}</i>` : item.prevTotal !== null ? '<i class="da-badge">\u65E0\u65B0\u56DE\u590D</i>' : "";
      const compactTime = item.lastReply ? item.lastReply.replace(/^\d{4}-/, "") : "";
      return `<label class="da-batch-row">
      <input type="checkbox" class="da-batch-check" data-id="${escapeHtml(item.topicId)}" ${checked ? "checked" : ""} />
      <span class="da-batch-main">
        <span class="da-batch-title" title="${escapeHtml(item.title)}">${escapeHtml(shortTitle(item.title, 54))}</span>
        <span class="da-batch-sub">
          <span class="da-batch-meta">${item.replies ? `${item.replies}\u56DE\u590D` : ""}${compactTime ? `${item.replies ? " \xB7 " : ""}${escapeHtml(compactTime)}` : ""}</span>
          ${analyzed}${diff}
        </span>
      </span>
    </label>`;
    }
    function renderPicker(v) {
      const items = v.items;
      const selCount = items.filter((i) => selected.has(i.topicId)).length;
      const unchanged = items.filter((i) => i.prevTotal !== null && i.diff <= 0).length;
      const changed = items.filter((i) => i.prevTotal !== null && i.diff > 0).length;
      const analyzedCount = items.filter((i) => i.prevTotal !== null).length;
      container.innerHTML = `
      <div class="da-batch-head">
        <strong>\u{1F3B5} \u975E\u5E38\u597D\u97F3\u7EFC\u7EC4\uFF0C\u4F7F\u6211\u6478\u9C7C\u4E4B\u9B42\u65CB\u8F6C</strong>
        <span class="da-muted">${items.length} \u6761 \xB7 \u6765\u6E90\uFF1A${v.source === "api" ? "\u8C46\u74E3\u63A5\u53E3" : "\u9875\u9762\u6293\u53D6"}</span>
      </div>
      <div class="da-batch-quick">
        <button class="da-mini" data-batch-action="all">\u5168\u9009</button>
        <button class="da-mini" data-batch-action="recent5">\u6700\u65B0 5</button>
        <button class="da-mini" data-batch-action="recent10">\u6700\u65B0 10</button>
        <button class="da-mini" data-batch-action="hot5">\u70ED\u8BAE 5</button>
        <button class="da-mini" data-batch-action="hot10">\u70ED\u8BAE 10</button>
        <!-- \u53EA\u628A\u300C\u5DF2\u5206\u6790\u8FC7\u3001\u53C8\u6709\u65B0\u56DE\u590D\u300D\u7684\u697C\u52FE\u4E0A\uFF1A\u8DD1\u7684\u65F6\u5019\u53EA\u628A\u65B0\u697C\u5C42\u9001\u8FDB\u6A21\u578B -->
        <button class="da-mini" data-batch-action="incremental" ${changed ? "" : "disabled"}>\u{1F501} \u53EA\u589E\u91CF${changed ? ` ${changed}` : ""}</button>
        <!-- \u6E05\u7A7A\u8DDF\u5FEB\u6377\u9009\u62E9\u653E\u4E00\u8D77\uFF1A\u4EE5\u524D\u538B\u5728\u957F\u5217\u8868\u5E95\u4E0B\uFF0C\u8981\u6EDA\u5230\u5E95\u624D\u591F\u5F97\u7740 -->
        <button class="da-mini soft-warn" data-batch-action="clear">\u6E05\u7A7A</button>
      </div>
      <div class="da-batch-kw">
        <input class="da-input" data-role="kw" placeholder="\u5173\u952E\u8BCD\uFF0C\u5982 \u95F2\u804A\u697C / \u76F4\u64AD\u697C" value="${escapeHtml(keyword)}" />
        <button class="da-mini" data-batch-action="kw5">\u9009 5</button>
        <button class="da-mini" data-batch-action="kw10">\u9009 10</button>
      </div>
      ${v.note ? `<div class="da-caveat">${escapeHtml(v.note)}</div>` : ""}
      <div class="da-batch-summary da-muted">
        \u5DF2\u9009 <strong data-role="sel-count">${selCount}</strong> / ${items.length}
        ${analyzedCount ? ` \xB7 ${analyzedCount} \u6761\u5DF2\u5206\u6790\u8FC7` : ""}
        ${changed ? ` \xB7 <span class="da-batch-new">${changed} \u6761\u6709\u65B0\u56DE\u590D\uFF08\u53EA\u589E\u91CF\u8DD1\u65B0\u697C\u5C42\uFF09</span>` : ""}
        ${unchanged ? ` \xB7 ${unchanged} \u6761\u65E0\u65B0\u56DE\u590D\uFF08\u81EA\u52A8\u8DF3\u8FC7\uFF09` : ""}
      </div>
      <div class="da-batch-list">${items.map((i) => itemRow(i, selected.has(i.topicId))).join("")}</div>
      <div class="da-batch-actions da-batch-sticky">
        <span class="da-batch-summary da-muted" style="margin:0">\u5DF2\u9009 <strong data-role="sel-count">${selCount}</strong> / ${items.length}</span>
        <span style="flex:1"></span>
        <button class="da-action" data-batch-action="start">\u{1F680} \u5F00\u59CB\u5206\u6790</button>
      </div>`;
    }
    function renderConfirm(v) {
      const list = v.items;
      const fresh = list.filter((i) => i.prevTotal === null);
      const changed = list.filter((i) => i.prevTotal !== null && i.diff > 0);
      const toRun = fresh.length + changed.filter((i) => selected.has(i.topicId)).length;
      container.innerHTML = `
      <div class="da-batch-head">
        <strong>\u{1F4CA} \u786E\u8BA4\u5206\u6790\u8303\u56F4</strong>
        <span class="da-muted">\u70B9\u4E00\u884C\u53EF\u5207\u300C\u91CD\u5206\u6790 / \u8DF3\u8FC7\u300D</span>
      </div>
      ${fresh.length ? `<div class="da-batch-fresh">\u{1F195} ${fresh.length} \u6761\u4ECE\u6CA1\u5206\u6790\u8FC7\uFF0C\u76F4\u63A5\u5206\u6790</div>` : ""}
      <div class="da-batch-confirm">
        ${changed.map(
        (i) => `<button class="da-batch-confirm-row ${selected.has(i.topicId) ? "on" : "off"}" data-batch-action="toggle" data-id="${escapeHtml(i.topicId)}">
              <span class="da-batch-title">${escapeHtml(shortTitle(i.title, 26))}</span>
              <span class="da-batch-new">+${i.diff} \u65B0\u56DE\u590D</span>
              <span class="da-batch-toggle">${selected.has(i.topicId) ? `\u{1F501} \u589E\u91CF +${i.diff}` : "\u23ED\uFE0F \u8DF3\u8FC7"}</span>
            </button>`
      ).join("")}
      </div>
      <div class="da-caveat">
        \u6709\u65B0\u56DE\u590D\u7684\u697C\u8D70<b>\u589E\u91CF</b>\uFF1A\u53EA\u628A\u4E0A\u6B21\u5206\u6790\u4E4B\u540E\u7684\u65B0\u697C\u5C42\u9001\u8FDB\u6A21\u578B\uFF0C\u4E0D\u662F\u4ECE\u5934\u91CD\u8DD1\u3002
      </div>
      <div class="da-batch-actions">
        <button class="da-mini" data-batch-action="back">\u2190 \u8FD4\u56DE</button>
        <span style="flex:1"></span>
        <button class="da-action" data-batch-action="confirm-start" ${toRun ? "" : "disabled"}>\u{1F680} \u5206\u6790 ${toRun} \u6761</button>
      </div>`;
    }
    function renderProgress(snap) {
      const elapsed = snap.currentSince && snap.phase === "running" ? Math.max(0, Math.round((Date.now() - snap.currentSince) / 1e3)) : 0;
      const total = snap.items.length;
      const finished = snap.doneCount + snap.failedCount + snap.skippedCount;
      const pct = total ? Math.round(finished / total * 100) : 0;
      const running = snap.items.find((i) => i.state === "running");
      const rows = snap.items.filter((i) => i.state !== "pending" || i === running).slice(-14).map(
        (i) => `<div class="da-batch-prog-row ${i.state}">
          <span>${ICON[i.state]} ${escapeHtml(shortTitle(i.title, 24))}</span>
          <span class="da-muted">${i.state === "done" ? `${i.total ?? ""} \u5C42` : i.state === "failed" ? escapeHtml(i.error ?? "") : ""}</span>
        </div>`
      ).join("");
      container.innerHTML = `
      <div class="da-batch-head">
        <strong>\u{1F3B5} \u975E\u5E38\u597D\u97F3\u7EFC\u7EC4\uFF0C\u4F7F\u6211\u6478\u9C7C\u4E4B\u9B42\u65CB\u8F6C</strong>
        <span class="da-muted">${snap.phase === "paused" ? "\u5DF2\u6682\u505C" : snap.phase === "running" ? "\u8FDB\u884C\u4E2D" : snap.phase}</span>
      </div>
      <div class="da-bar"><i style="width:${pct}%"></i></div>
      <div class="da-batch-summary">
        <strong>${finished}</strong> / ${total} \xB7 \u6210\u529F ${snap.doneCount} \xB7 \u5931\u8D25 ${snap.failedCount} \xB7 \u8DF3\u8FC7 ${snap.skippedCount}
      </div>
      <div class="da-batch-status">${escapeHtml(snap.message)}${elapsed > 0 ? ` <span class="da-muted">\xB7 \u8FD9\u4E00\u5E16\u5DF2\u7528 ${elapsed}s</span>` : ""}</div>
      <div class="da-batch-prog">${rows}</div>
      <div class="da-batch-actions">
        ${snap.phase === "paused" ? '<button class="da-mini" data-batch-action="resume">\u25B6\uFE0F \u7EE7\u7EED</button>' : '<button class="da-mini" data-batch-action="pause">\u23F8\uFE0F \u6682\u505C</button>'}
        <button class="da-mini" data-batch-action="stop">\u23F9\uFE0F \u5B8C\u5168\u505C\u6B62</button>
        <span style="flex:1"></span>
        <button class="da-mini" data-batch-action="open-history">\u{1F4DC} \u5386\u53F2</button>
      </div>
      <div class="da-caveat">\u5173\u6389\u8FD9\u4E2A\u5C0F\u7A97\u4E5F\u6CA1\u5173\u7CFB\uFF1A\u4EFB\u52A1\u5728\u540E\u53F0\u8DD1\uFF0C\u518D\u70B9\u5F00\u8FD8\u5728\uFF08\u53EA\u6709\u300C\u23F9\uFE0F \u5B8C\u5168\u505C\u6B62\u300D\u4F1A\u771F\u7684\u505C\uFF09\u3002</div>`;
    }
    function renderSummary(snap) {
      const failed = snap.items.filter((i) => i.state === "failed");
      container.innerHTML = `
      <div class="da-batch-head">
        <strong>${snap.phase === "done" ? "\u{1F389} \u6279\u91CF\u5B8C\u6210" : "\u23F9\uFE0F \u5DF2\u505C\u6B62"}</strong>
        <span class="da-muted">${snap.groupName || ""}</span>
      </div>
      <div class="da-batch-summary">
        \u6210\u529F <strong>${snap.doneCount}</strong> \xB7 \u5931\u8D25 ${snap.failedCount} \xB7 \u8DF3\u8FC7 ${snap.skippedCount} \xB7 \u5171 ${snap.items.length}
      </div>
      ${failed.length ? `<div class="da-batch-prog">${failed.slice(0, 8).map(
        (i) => `<div class="da-batch-prog-row failed"><span>\u274C ${escapeHtml(shortTitle(i.title, 24))}</span><span class="da-muted">${escapeHtml(i.error ?? "")}</span></div>`
      ).join("")}</div>` : ""}
      <div class="da-batch-actions">
        <button class="da-action" data-batch-action="open-history">\u{1F4DC} \u67E5\u770B\u5386\u53F2</button>
        ${failed.length ? '<button class="da-mini" data-batch-action="retry">\u{1F504} \u91CD\u8BD5\u5931\u8D25\u9879</button>' : ""}
        <button class="da-mini" data-batch-action="refresh">\u{1F504} \u8FD4\u56DE\u9009\u62E9</button>
      </div>`;
    }
    async function refresh() {
      view = { kind: "loading", message: "\u6B63\u5728\u8BFB\u53D6\u672C\u7EC4\u5E16\u5B50\u2026" };
      render();
      const groupId = currentGroupId();
      let threads = [];
      let source = "dom";
      let note = "";
      if (groupId) {
        try {
          const res = await sendMsg({
            type: "batch:threads",
            groupId,
            limit: 100
          });
          if (res.threads?.length) {
            threads = res.threads.map((t) => ({
              ...t,
              url: t.url || `https://www.douban.com/group/topic/${t.topicId}/`
            }));
            source = "api";
          } else if (res.error) {
            note = `\u63A5\u53E3\u8BFB\u53D6\u5931\u8D25\uFF08${res.error}\uFF09\uFF0C\u5DF2\u6539\u7528\u9875\u9762\u6293\u53D6`;
          }
        } catch (err) {
          note = `\u63A5\u53E3\u8BFB\u53D6\u5931\u8D25\uFF08${err instanceof Error ? err.message : String(err)}\uFF09\uFF0C\u5DF2\u6539\u7528\u9875\u9762\u6293\u53D6`;
        }
      }
      if (threads.length < 3) {
        const dom = scrapeThreadsFromDom(60);
        if (dom.length > threads.length) {
          threads = dom;
          source = "dom";
        }
      }
      if (threads.length === 0) {
        view = {
          kind: "error",
          message: "\u6CA1\u6709\u5728\u8FD9\u4E2A\u9875\u9762\u4E0A\u627E\u5230\u5E16\u5B50\u94FE\u63A5\u3002\u8BF7\u786E\u8BA4\u4F60\u5728\u5C0F\u7EC4\u7684\u4E3B\u9898\u5217\u8868\u9875\uFF08\u4E0D\u662F\u5E16\u5B50\u8BE6\u60C5\u9875\uFF09\uFF0C\u5FC5\u8981\u65F6\u5237\u65B0\u4E00\u4E0B\u3002",
          canRetry: true
        };
        render();
        return;
      }
      try {
        const plan = await sendMsg({
          type: "batch:plan",
          groupId: groupId || "unknown",
          threads
        });
        const items = plan.items ?? [];
        for (const item of items) {
          if (item.prevTotal === null || item.diff > 0) selected.add(item.topicId);
        }
        selected = new Set([...selected].filter((id) => items.some((i) => i.topicId === id)));
        saveSelection();
        view = { kind: "picker", items, source, note: note || void 0 };
        render();
      } catch (err) {
        view = {
          kind: "error",
          message: `\u8BFB\u53D6\u5386\u53F2\u5BF9\u7167\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`,
          canRetry: true
        };
        render();
      }
    }
    async function restore() {
      try {
        const res = await sendMsg({ type: "batch:state" });
        const snap = res.batch;
        if (!snap) return;
        if (snap.phase === "running" || snap.phase === "paused") {
          view = { kind: "progress", snap };
          render();
        } else if (snap.phase === "done" || snap.phase === "stopped") {
          view = { kind: "summary", snap };
          render();
        }
      } catch {
      }
    }
    async function startSelected() {
      const items = view.kind === "picker" || view.kind === "confirm" ? view.items : [];
      const chosen = items.filter((i) => selected.has(i.topicId));
      if (chosen.length === 0) {
        deps.toast("\u5148\u52FE\u9009\u8981\u5206\u6790\u7684\u5E16\u5B50");
        return;
      }
      try {
        const res = await sendMsg({
          type: "batch:start",
          groupId: currentGroupId() || "unknown",
          groupName: currentGroupName(),
          threads: chosen.map(({ topicId, url, title, replies, lastReply }) => ({
            topicId,
            url,
            title,
            replies,
            lastReply
          }))
        });
        view = { kind: "progress", snap: res.batch };
        render();
      } catch (err) {
        deps.toast(err instanceof Error ? err.message : String(err));
      }
    }
    const onClick = (ev) => {
      const target = ev.target?.closest("[data-batch-action]");
      if (!target) return;
      const action = target.dataset["batchAction"];
      const id = target.dataset["id"] ?? "";
      if (action) ev.stopPropagation();
      switch (action) {
        case "refresh":
          void refresh();
          break;
        case "open-history":
          deps.onOpenHistory();
          break;
        case "all": {
          const items = view.kind === "picker" ? view.items : [];
          selected = new Set(items.map((i) => i.topicId));
          saveSelection();
          render();
          break;
        }
        case "recent5":
        case "recent10": {
          const items = view.kind === "picker" ? view.items : [];
          const n = action === "recent5" ? 5 : 10;
          const sorted = [...items].sort((a, b) => (b.lastReply ?? "").localeCompare(a.lastReply ?? ""));
          selected = new Set(sorted.slice(0, n).map((i) => i.topicId));
          saveSelection();
          render();
          break;
        }
        case "hot5":
        case "hot10": {
          const items = view.kind === "picker" ? view.items : [];
          const n = action === "hot5" ? 5 : 10;
          const sorted = [...items].sort((a, b) => b.replies - a.replies);
          selected = new Set(sorted.slice(0, n).map((i) => i.topicId));
          saveSelection();
          render();
          break;
        }
        case "kw5":
        case "kw10": {
          const items = view.kind === "picker" ? view.items : [];
          const n = action === "kw5" ? 5 : 10;
          const kw = keyword.trim();
          if (!kw) {
            deps.toast("\u5148\u8F93\u5165\u5173\u952E\u8BCD");
            break;
          }
          const hits = items.filter((i) => i.title.includes(kw));
          if (hits.length === 0) {
            deps.toast(`\u6CA1\u6709\u6807\u9898\u542B\u300C${kw}\u300D\u7684\u5E16\u5B50`);
            break;
          }
          selected = new Set(hits.slice(0, n).map((i) => i.topicId));
          saveSelection();
          render();
          break;
        }
        case "incremental": {
          const items = view.kind === "picker" ? view.items : [];
          const picked = items.filter((i) => i.prevTotal !== null && i.diff > 0);
          if (picked.length === 0) {
            deps.toast("\u6CA1\u6709\u300C\u5DF2\u5206\u6790 + \u6709\u65B0\u56DE\u590D\u300D\u7684\u697C\uFF1B\u6CA1\u5206\u6790\u8FC7\u7684\u8BF7\u7528\u300C\u6700\u65B0 5 / \u5168\u9009\u300D");
            break;
          }
          selected = new Set(picked.map((i) => i.topicId));
          saveSelection();
          render();
          break;
        }
        case "clear":
          selected = /* @__PURE__ */ new Set();
          saveSelection();
          render();
          break;
        case "start": {
          const items = view.kind === "picker" ? view.items : [];
          const chosen = items.filter((i) => selected.has(i.topicId));
          if (chosen.length === 0) {
            deps.toast("\u5148\u52FE\u9009\u8981\u5206\u6790\u7684\u5E16\u5B50");
            return;
          }
          const changed = chosen.filter((i) => i.prevTotal !== null && i.diff > 0);
          if (changed.length > 0) {
            view = { kind: "confirm", items };
            render();
            return;
          }
          void startSelected();
          break;
        }
        case "toggle": {
          if (selected.has(id)) selected.delete(id);
          else selected.add(id);
          saveSelection();
          render();
          break;
        }
        case "confirm-start":
          void startSelected();
          break;
        case "back": {
          const items = view.kind === "confirm" ? view.items : [];
          view = { kind: "picker", items, source: "api" };
          render();
          break;
        }
        case "pause":
          void sendMsg({ type: "batch:pause" }).then(() => void 0, () => void 0);
          break;
        case "resume":
          void sendMsg({ type: "batch:resume" }).then(() => void 0, () => void 0);
          break;
        case "stop":
          void sendMsg({ type: "batch:stop" }).then(() => void 0, () => void 0);
          break;
        case "retry":
          void sendMsg({ type: "batch:retryFailed" }).then(
            (res) => {
              if (res.batch) {
                view = { kind: "progress", snap: res.batch };
                render();
              }
            },
            (err) => deps.toast(err instanceof Error ? err.message : String(err))
          );
          break;
      }
    };
    const onInput = (ev) => {
      const el = ev.target;
      if (el?.getAttribute("data-role") === "kw") {
        keyword = el.value;
      }
    };
    const onChange = (ev) => {
      const el = ev.target;
      if (!el?.classList.contains("da-batch-check")) return;
      const id = el.dataset["id"] ?? "";
      if (!id) return;
      if (el.checked) selected.add(id);
      else selected.delete(id);
      saveSelection();
      container.querySelectorAll('[data-role="sel-count"]').forEach((el2) => {
        el2.textContent = String(selected.size);
      });
    };
    container.addEventListener("click", onClick);
    container.addEventListener("input", onInput);
    container.addEventListener("change", onChange);
    void restore().then(() => {
      if (view.kind === "loading") return refresh();
      return void 0;
    });
    return {
      refresh,
      sync: async () => {
        try {
          const res = await sendMsg({ type: "batch:state" });
          const snap = res.batch;
          if (snap && (snap.phase === "running" || snap.phase === "paused")) {
            view = { kind: "progress", snap };
            render();
            return;
          }
          if (snap && (snap.phase === "done" || snap.phase === "stopped") && (view.kind === "progress" || view.kind === "loading")) {
            view = { kind: "summary", snap };
            render();
            return;
          }
        } catch {
        }
        if (view.kind === "loading" || view.kind === "error") {
          await refresh();
        }
      },
      apply: (snap) => {
        if (snap.phase === "running" || snap.phase === "paused") {
          view = { kind: "progress", snap };
        } else if (snap.phase === "done" || snap.phase === "stopped") {
          view = { kind: "summary", snap };
        }
        render();
      },
      destroy: () => {
        destroyed = true;
        if (ticker !== null) window.clearInterval(ticker);
        container.removeEventListener("click", onClick);
        container.removeEventListener("input", onInput);
        container.removeEventListener("change", onChange);
      }
    };
  }

  // src/shared/cost.ts
  function formatCny(value) {
    if (!Number.isFinite(value) || value < 0) return "\u2014";
    if (value === 0) return "\xA50";
    if (value < 0.01) return "\u4E0D\u5230 \xA50.01";
    if (value < 1) return `\xA5${value.toFixed(3)}`;
    if (value < 100) return `\xA5${value.toFixed(2)}`;
    return `\xA5${Math.round(value)}`;
  }
  function formatTokens(n) {
    if (!Number.isFinite(n) || n < 0) return "\u2014";
    if (n < 1e3) return String(Math.round(n));
    if (n < 1e6) return `${(n / 1e3).toFixed(n < 1e4 ? 1 : 0)}k`;
    return `${(n / 1e6).toFixed(1)}M`;
  }

  // src/ui/panel/render.ts
  var pad = (n) => String(n).padStart(2, "0");
  function stripLongIds(text) {
    return text.replace(/(?:#\s*)?\b\d{12,}\b/g, "").replace(/[ \t]{2,}/g, " ").replace(/[（(]\s*[)）]/g, "").trim();
  }
  function fmtTime(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  }
  function chips(stats) {
    const items = [
      `${stats.total} \u5C42`,
      `${stats.authors} \u4EBA`,
      `\u5747 ${stats.avgChars} \u5B57`,
      `\u96F6\u8D5E ${(stats.zeroLikeRate * 100).toFixed(0)}%`,
      `\u6700\u9AD8\u8D5E ${stats.maxLikes}`,
      `\u8DE8\u5EA6 ${stats.spanHours}h`
    ];
    return `<div class="da-chips">${items.map((t) => `<span class="da-chip">${escapeHtml(t)}</span>`).join("")}</div>`;
  }
  function heatBar(stats) {
    if (stats.heat.length === 0) return "";
    const max = Math.max(...stats.heat.map((h) => h.count), 1);
    const bars = stats.heat.map((h) => `<span style="height:${Math.max(8, Math.round(h.count / max * 100))}%" title="${escapeHtml(h.slot)} ${h.count} \u5C42"></span>`).join("");
    return `<div class="da-heat" aria-label="\u53D1\u5E16\u65F6\u6BB5\u5206\u5E03">${bars}</div>`;
  }
  function citationChips(t, jumps) {
    if (t.citations.length === 0) {
      return '<span class="da-muted" style="font-size:12px">\uFF08\u65E0\u53EF\u9A8C\u8BC1\u5F15\u7528\uFF09</span>';
    }
    return t.citations.slice(0, 6).map((id) => {
      const floor = jumps.get(id);
      const label = floor ? `#${floor}` : "\u5F15\u7528";
      return `<button class="da-cite" data-action="cite" data-id="${escapeHtml(id)}">${escapeHtml(label)}</button>`;
    }).join("");
  }
  var STANCE_SIDE_LABEL = { pro: "\u652F\u6301", con: "\u53CD\u5BF9", mixed: "\u6DF7\u5408" };
  function stanceSection(stances, clusters, jumps) {
    const cite = (id) => `<button class="da-cite" data-action="cite" data-id="${escapeHtml(id)}">#${jumps.get(id) ?? ""}</button>`;
    const rows = stances.map((s) => {
      const pct = Math.max(0, Math.min(100, Math.round(s.share ?? 0)));
      const points = s.points.map(
        (p) => `<div class="da-stance-point">${escapeHtml(stripLongIds(p.claim))} ${p.citations.slice(0, 4).map(cite).join(" ")}</div>`
      ).join("");
      return `<div class="da-stance">
        <div class="da-stance-head">
          <span class="da-stance-side">${escapeHtml(STANCE_SIDE_LABEL[s.side] ?? s.side)}</span>
          <strong>${escapeHtml(s.label)}</strong>
          <span class="da-muted">${pct}%</span>
        </div>
        <div class="da-stance-bar"><i style="width:${pct}%"></i></div>
        ${points}
      </div>`;
    }).join("");
    const clusterHtml = clusters.length ? `<div class="da-section-title">\u89C2\u70B9\u805A\u7C7B\uFF08${clusters.length}\uFF09</div>${clusters.map(
      (c) => `<div class="da-cluster">
            <span class="da-chip">${escapeHtml(STANCE_SIDE_LABEL[c.side] ?? c.side)}</span>
            <strong>${escapeHtml(c.label)}</strong>
            <div class="da-muted">${escapeHtml(stripLongIds(c.summary))}</div>
            <div>${c.citations.slice(0, 4).map(cite).join(" ")}</div>
          </div>`
    ).join("")}` : "";
    if (stances.length === 0 && clusters.length === 0) return "";
    return `<div class="da-section-title">\u7ACB\u573A\u5206\u5E03</div>
    <div class="da-stances">${rows}</div>
    ${clusterHtml}`;
  }
  function topicBlock(t, jumps) {
    return `<div class="da-topic">
    <div class="da-topic-head">
      <span class="da-topic-entity">${escapeHtml(stripLongIds(t.entity))}</span>
      <span>${escapeHtml(t.hotness)}</span>
    </div>
    <div class="da-topic-desc">${escapeHtml(stripLongIds(t.description))}</div>
    <div>${citationChips(t, jumps)}</div>
  </div>`;
  }
  function resultBody(p, editing = false) {
    const jumps = new Map(p.citations.map((c) => [c.id, c.floor]));
    const modeLabel = p.mode.mode === "chat" ? "\u95F2\u804A\u697C" : p.mode.mode === "event" ? "\u4E8B\u4EF6\u697C" : "\u6DF7\u5408";
    const topics = p.result.topics.length ? `<div class="da-section-title">\u70ED\u8BAE\u8BDD\u9898\uFF08${p.result.topics.length}\uFF09</div>${p.result.topics.map((t) => topicBlock(t, jumps)).join("")}` : '<div class="da-muted">\u6CA1\u6709\u8BC6\u522B\u51FA\u660E\u786E\u8BDD\u9898</div>';
    const noteBlock = p.note ? `<div class="da-note">\u{1F4DD} ${escapeHtml(p.note)}</div>` : "";
    const editForm = editing ? `<div class="da-edit" data-role="edit">
        <div class="da-section-title">\u7F16\u8F91\u7ED3\u679C</div>
        <label class="hint">\u7ED3\u8BBA</label>
        <input class="da-input" data-role="edit-headline" maxlength="200" value="${escapeHtml(
      p.result.headline
    )}" />
        <label class="hint">\u5907\u6CE8\uFF08\u53EA\u7ED9\u81EA\u5DF1\u770B\uFF0C\u4E0D\u53C2\u4E0E\u5206\u6790\uFF09</label>
        <textarea class="da-input" data-role="edit-note" rows="2" maxlength="500" placeholder="\u4F8B\u5982\uFF1A\u8FD9\u662F\u7B2C 7 \u671F\u9996\u64AD\uFF0C\u4E0B\u6B21\u770B\u7B2C 8 \u671F">${escapeHtml(
      p.note ?? ""
    )}</textarea>
        ${p.result.topics.length > 0 ? `<div class="hint">\u52FE\u9009\u8981\u9690\u85CF\u7684\u8BDD\u9898\uFF08\u4FDD\u5B58\u540E\u4ECE\u7ED3\u679C\u91CC\u79FB\u9664\uFF09</div>
               <div class="da-edit-topics">${p.result.topics.map(
      (t, i) => `<label><input type="checkbox" data-role="edit-hide" data-index="${i}" /> ${escapeHtml(
        t.entity
      )}</label>`
    ).join("")}</div>` : ""}
        <div class="da-actions">
          <button class="da-action" data-action="edit-save">\u4FDD\u5B58</button>
          <button class="da-action ghost" data-action="edit-cancel">\u53D6\u6D88</button>
        </div>
      </div>` : "";
    const followupBlock = p.followupEnabled === false ? "" : `<div class="da-followup-bar" data-role="followup">
        <button class="da-followup-toggle" data-action="followup-toggle" data-role="followup-toggle" title="\u5C55\u5F00/\u6536\u8D77\u8FFD\u95EE">
          <span>\u{1F4AC} \u8FFD\u95EE</span><span class="da-followup-hint" data-role="followup-hint">\u6709\u7591\u95EE\uFF1F\u6765\u95EE\u6211\uFF01</span>
          <span class="da-followup-chevron" aria-hidden="true">\u25B2</span>
        </button>
        <div class="da-followup-panel" data-role="followup-panel">
          <textarea class="da-followup-q" data-role="followup-q" rows="2" placeholder="\u95EE\u8FD9\u697C\u91CC\u7684\u4EFB\u4F55\u4E8B\uFF0C\u6BD4\u5982\uFF1A\u7B2C 812 \u697C\u8BF4\u7684\u90A3\u4EF6\u4E8B\u524D\u56E0\u662F\u4EC0\u4E48\uFF1F"></textarea>
          <div class="da-followup-row">
            <label class="hint"><input type="checkbox" data-role="followup-cross" /> \u540C\u65F6\u67E5\u76F8\u5173\u5386\u53F2\u5E16</label>
            <span style="flex: 1"></span>
            <button class="da-action ghost" data-action="followup-stop" data-role="followup-stop" style="display: none">\u505C\u6B62</button>
            <button class="da-action" data-action="followup-send">\u8FFD\u95EE</button>
          </div>
          <div class="da-followup-status" data-role="followup-status"></div>
          <div class="da-followup-error" data-role="followup-error" style="display: none"></div>
          <div class="da-followup-answer" data-role="followup-answer"></div>
        </div>
      </div>`;
    const saved = p.followups ?? [];
    const savedFollowupsBlock = saved.length > 0 ? `<details class="da-fold" data-role="saved-followups">
           <summary class="da-fold-summary">\u{1F4AC} \u95EE\u8FC7\u7684\u95EE\u9898\uFF08${saved.length}\uFF09
             <span class="da-muted">\xB7 \u70B9\u5F00\u67E5\u770B</span>
           </summary>
           <div class="da-fold-body">${saved.map(
      (f) => `<div class="da-saved-followup">
                 <div class="da-saved-q">Q\uFF1A${escapeHtml(f.q)}</div>
                 <div class="da-saved-a">${escapeHtml(f.a.length > 600 ? `${f.a.slice(0, 600)}\u2026` : f.a)}</div>
               </div>`
    ).join("")}</div>
         </details>` : "";
    const hidden = p.hiddenTopics ?? [];
    const hiddenTopicsBlock = hidden.length > 0 ? `<div class="da-hidden-topics" data-role="hidden-topics">
           <span class="da-muted">\u5DF2\u9690\u85CF ${hidden.length} \u4E2A\u8BDD\u9898</span>
           <button class="da-mini" data-action="restore-topics">\u6062\u590D\u5168\u90E8</button>
         </div>` : "";
    const stanceBlock = stanceSection(
      p.result.stances ?? [],
      p.result.opinionClusters ?? [],
      jumps
    );
    const hot = p.result.hotComments.length ? `<div class="da-section-title">\u503C\u5F97\u5355\u770B</div>${p.result.hotComments.map(
      (h) => `<div class="da-comment">
            <button class="da-cite" data-action="cite" data-id="${escapeHtml(h.commentId)}">#${h.floor}</button>
            <span>${escapeHtml(stripLongIds(h.why || ""))}</span>
          </div>`
    ).join("")}` : "";
    const highlights = p.result.highlights.length ? `<div class="da-section-title">\u540D\u573A\u9762</div>${p.result.highlights.map(
      (h) => `<div class="da-quote">${escapeHtml(h.quote)}
            <button class="da-cite" data-action="cite" data-id="${escapeHtml(h.commentId)}">\u67E5\u770B #${jumps.get(h.commentId) ?? ""}</button>
          </div>`
    ).join("")}` : "";
    const topLiked = p.topLiked && p.topLiked.length > 0 ? `<div class="da-section-title">\u697C\u5185\u6700\u9AD8\u8D5E Top${p.topLiked.length}</div>` + p.topLiked.map(
      (c) => `<div class="da-comment da-top-liked">
               <div class="da-top-liked-head">
                 <span class="da-chip">\u{1F44D} ${c.likes}</span>
                 <button class="da-cite" data-action="cite" data-floor="${c.floor}" title="\u770B\u539F\u6587">#${c.floor}</button>
                 <span class="da-muted">${escapeHtml(c.authorName)}</span>
               </div>
               <div class="da-top-liked-text">${escapeHtml(stripLongIds(c.text.slice(0, 180)))}</div>
             </div>`
    ).join("") : p.stats.likesSum > 0 ? '<div class="da-section-title">\u697C\u5185\u6700\u9AD8\u8D5E</div><div class="da-muted">\u8FD9\u6761\u8BB0\u5F55\u6765\u81EA\u65E7\u7248\u672C\uFF0C\u5F53\u65F6\u6CA1\u5B58\u9AD8\u8D5E\u5FEB\u7167\uFF1B\u91CD\u65B0\u5206\u6790\u4E00\u6B21\u5C31\u4F1A\u51FA\u73B0\u3002</div>' : '<div class="da-section-title">\u697C\u5185\u6700\u9AD8\u8D5E</div><div class="da-muted">\u8FD9\u4E2A\u697C\u8FD8\u6CA1\u6709\u4EBA\u70B9\u8FC7\u8D5E\uFF0C\u6CA1\u6709\u53EF\u6392\u7684\u697C\u5C42\u3002</div>';
    const aliasSection = p.aliases && p.aliases.groups.length > 0 ? `<details class="da-fold" data-role="alias-fold">
           <summary class="da-fold-summary">\u4EE3\u53F7\u5BF9\u7167\uFF08${p.aliases.groups.length}\uFF09
             <span class="da-muted">\xB7 \u70B9\u5F00\u67E5\u770B</span>
           </summary>
           <div class="da-fold-body">
             ${p.aliases.groups.map(
      (g) => `<div class="da-comment"><strong>${escapeHtml(g.canonical)}</strong> \u2190 ${escapeHtml(
        g.aliases.join("\u3001")
      )}</div>`
    ).join("")}
           </div>
         </details>` : "";
    const caveats = p.result.caveats.length ? `<details class="da-fold" data-role="caveat-fold">
         <summary class="da-fold-summary">\u26A0\uFE0F \u672A\u5B9A\u8BBA\u7684 ${p.result.caveats.length} \u4E2A\u95EE\u9898
           <span class="da-muted">\xB7 \u70B9\u5F00\u67E5\u770B</span>
         </summary>
         <div class="da-fold-body">
           <div class="da-caveat">${p.result.caveats.map((c) => escapeHtml(stripLongIds(c))).join("\uFF1B")}</div>
         </div>
       </details>` : "";
    const warnings = p.warnings.length ? `<div class="da-warn">${p.warnings.slice(0, 4).map((w) => escapeHtml(w)).join("<br>")}</div>` : "";
    const providerChip = p.provider && p.provider.model ? `<span class="da-chip da-chip-provider" title="\u672C\u6B21\u5206\u6790\u4F7F\u7528\u7684\u4F9B\u5E94\u5546 / \u6A21\u578B">\u{1F9E0} ${escapeHtml(
      p.provider.label || p.provider.id
    )} / ${escapeHtml(p.provider.model)}</span>` : "";
    const inc = p.incremental.isIncremental ? `<span class="da-chip">\u589E\u91CF +${p.incremental.added} \u5C42</span>` : "";
    const postDate = p.postDate ? `<span class="da-chip">\u{1F4C5} \u5E16\u5B50 ${escapeHtml(p.postDate.slice(0, 10))}</span>` : "";
    const declared = p.stats.declaredTotal || p.stats.topicCommentsCount;
    const rawNote = declared > p.stats.total ? ` \xB7 \u63A5\u53E3\u58F0\u660E ${declared} \u5C42\uFF08\u542B\u5DF2\u5220/\u4E0D\u53EF\u89C1\uFF09` : "";
    const summaryParts = [
      modeLabel,
      `${p.stats.total}\u5C42`,
      p.incremental.isIncremental ? `\u589E\u91CF+${p.incremental.added}` : "",
      fmtTime(p.analyzedAt).replace(/^\d{4}-/, "")
    ].filter(Boolean);
    return `
    <div class="da-headline">${escapeHtml(stripLongIds(p.result.headline) || "\uFF08\u65E0\u7ED3\u8BBA\uFF09")}</div>
    <details class="da-fold da-meta-fold" data-role="meta-fold">
      <summary class="da-fold-summary">${escapeHtml(summaryParts.join(" \xB7 "))}</summary>
      <div class="da-fold-body">
        <div class="da-chips">
          <span class="da-chip">${modeLabel}</span>
          ${providerChip}
          ${inc}
          ${postDate}
          <span class="da-chip">${escapeHtml(fmtTime(p.analyzedAt))}</span>
        </div>
        ${chips(p.stats)}
        ${heatBar(p.stats)}
      </div>
    </details>
    ${savedFollowupsBlock}
    ${hiddenTopicsBlock}
    ${topics}
    ${stanceBlock}
    ${hot}
    ${highlights}
    ${topLiked}
    ${aliasSection}
    ${caveats}
    ${warnings}
    ${followupBlock}
    <div class="da-actions">
      <button class="da-action" data-action="again">\u91CD\u65B0\u5206\u6790</button>
      <button class="da-action ghost" data-action="copy">\u590D\u5236\u7ED3\u8BBA\u6587\u672C</button>
      <button class="da-action ghost" data-action="copy-md" title="\u5E26\u6807\u9898/\u8BDD\u9898/\u5F15\u7528\u697C\u5C42\u7684 Markdown\uFF0C\u9002\u5408\u53D1\u7FA4\u6216\u8D34\u8FDB\u7B14\u8BB0">\u590D\u5236 Markdown</button>
      ${editing ? "" : '<button class="da-action ghost" data-action="edit">\u270F\uFE0F \u7F16\u8F91</button>'}
      <button class="da-action ghost" data-action="edit-undo" data-role="undo" style="display: none">\u64A4\u9500\u7F16\u8F91</button>
      <button class="da-action ghost" data-action="share-card" title="\u751F\u6210\u4E00\u5F20 1080 \u5BBD\u7684\u5206\u6790\u5361\u7247 PNG">\u{1F5BC}\uFE0F \u5206\u4EAB\u56FE</button>
      <button class="da-action ghost" data-action="history">\u5386\u53F2</button>
      <button class="da-action ghost" data-action="lexicon">\u{1F4D6} \u8BCD\u5178</button>
    </div>
    ${noteBlock}
    ${editForm}
    <div class="da-foot">\u7ED3\u679C\u5DF2\u5B58\u5728\u6269\u5C55\u5185\u90E8\uFF08\u5386\u53F2\u8BB0\u5F55\uFF09\uFF0C\u4E0D\u4F1A\u81EA\u52A8\u4E0B\u8F7D\u4EFB\u4F55\u6587\u4EF6 \xB7 \u5171 ${p.stats.total} \u5C42\u6709\u6548\u8BC4\u8BBA${escapeHtml(rawNote)} \xB7 ${p.calls} \u6B21\u8C03\u7528 \xB7 \u8F93\u5165 ${formatTokens(p.tokens.prompt)} / \u8F93\u51FA ${formatTokens(p.tokens.completion)} tokens${// 单价未知就干脆不提钱：一个瞎猜的金额比没有金额更糟
    p.costCny !== void 0 ? ` \xB7 \u7EA6 ${formatCny(p.costCny)}` : ""}${p.lexiconSuggestions ? ` \xB7 \u{1F4D6} ${p.lexiconSuggestions} \u6761\u8BCD\u5178\u5F85\u786E\u8BA4` : ""}</div>
  `;
  }
  function runningBody(state) {
    const pct = Math.max(3, Math.min(99, state.stage.percent ?? 5));
    const trail = state.trail.slice(-4).reverse();
    return `
    <div class="da-progress-label">${escapeHtml(state.stage.message)}</div>
    <div class="da-bar"><i style="width:${pct}%"></i></div>
    <div class="da-stages">${trail.map((t) => escapeHtml(t)).join("<br>")}</div>
    <div class="da-actions">
      ${state.paused ? '<button class="da-action" data-action="resume">\u25B6\uFE0F \u7EE7\u7EED</button>' : '<button class="da-action ghost" data-action="pause">\u23F8\uFE0F \u6682\u505C</button>'}
      <button class="da-action ghost" data-action="cancel">\u23F9\uFE0F \u4E2D\u6B62</button>
    </div>
    <div class="da-caveat">\u5173\u6389\u8FD9\u4E2A\u5C0F\u7A97\u3001\u70B9\u9875\u9762\u522B\u5904\u3001\u53BB\u770B\u5386\u53F2\u90FD\u4E0D\u4F1A\u4E2D\u65AD\u5206\u6790\uFF08\u4EFB\u52A1\u5728\u540E\u53F0\u8DD1\uFF09\uFF0C\u53EA\u6709\u70B9\u300C\u23F9\uFE0F \u4E2D\u6B62\u300D\u624D\u4F1A\u505C\u3002</div>
    ${state.staleHint ? `<div class="da-caveat">${escapeHtml(state.staleHint)}</div>` : ""}
  `;
  }
  function renderBody(state) {
    switch (state.status) {
      case "idle":
        return `
        <div class="da-idle-actions">
          <button class="da-idle-link" data-action="lexicon">
            <span class="da-idle-title">\u{1F4D6} \u672C\u7EC4\u4EE3\u53F7\u8BCD\u5178</span>
            <span class="da-idle-desc">\u628A\u300C\u{1F42D} / \u4E09\u963F\u54E5 \u2192 \u5218\u5B87\u5B81\u300D\u8FD9\u7C7B\u53EB\u6CD5\u8BB0\u4E0B\u6765\uFF0C\u5206\u6790\u65F6\u81EA\u52A8\u5F52\u4E00 \xB7 <b data-role="lex-count">\u8BFB\u53D6\u4E2D\u2026</b></span>
          </button>
          <button class="da-idle-link" data-action="history">
            <span class="da-idle-title">\u{1F4DC} \u5386\u53F2\u8BB0\u5F55</span>
            <span class="da-idle-desc">\u5206\u6790\u8FC7\u7684\u5E16\u5B50\u90FD\u5728\u8FD9\uFF0C\u652F\u6301\u62FC\u97F3\u7F29\u5199\u641C\u7D22\u3001\u5BFC\u51FA/\u5BFC\u5165</span>
          </button>
          <button class="da-idle-link" data-action="export-corpus">
            <span class="da-idle-title">\u{1F4E4} \u5BFC\u51FA\u8BED\u6599</span>
            <span class="da-idle-desc">\u628A\u672C\u7EC4\u5E16\u5B50\u5BFC\u6210 JSON\uFF0C\u7ED9\u5EFA\u8BCD\u5178\u7528</span>
          </button>
          <button class="da-idle-link" data-action="open-onboarding">
            <span class="da-idle-title">\u{1F4D6} \u6559\u7A0B</span>
            <span class="da-idle-desc">\u8BBE\u7F6E\u9875 / \u8BBA\u575B\u9875 / \u697C\u5185\u9875\u5404\u6709\u4E00\u5957\uFF0C\u5404\u5728\u5404\u7684\u9875\u9762\u51FA\u73B0\u4E00\u6B21 \xB7 \u968F\u65F6\u53EF\u91CD\u770B</span>
          </button>
        </div>
        <div class="da-actions">
          <button class="da-action" data-action="start">\u{1F680} \u5F00\u59CB\u5206\u6790</button>
        </div>
        <div class="da-muted">\u5206\u6790\u4F1A\u628A\u8BC4\u8BBA\u53D1\u9001\u5230\u4F60\u914D\u7F6E\u7684 AI \u4F9B\u5E94\u5546\uFF1B\u70B9\u4E0A\u9762\u4EFB\u4F55\u5165\u53E3\u90FD\u4E0D\u4F1A\u767D\u8DD1 token\u3002</div>`;
      case "prompt-history": {
        const when = fmtTime(state.peek.analyzedAt);
        return `
        <div class="da-muted">\u8FD9\u4E2A\u5E16\u5B50\u5728 ${escapeHtml(when)} \u5206\u6790\u8FC7\uFF0C\u5F53\u65F6 ${state.peek.total} \u5C42\uFF08\u7EA6 ${Math.max(1, Math.ceil(state.peek.total / 100))} \u9875\uFF09\u3002</div>
        <div class="da-muted" style="font-size:12px">\u300C\u589E\u91CF\u5206\u6790\u300D\u53EA\u628A\u65B0\u697C\u5C42\u9001\u8FDB\u6A21\u578B\uFF0C\u7701 token \u4E5F\u66F4\u5FEB\u3002</div>
        <div class="da-actions">
          <button class="da-action" data-action="again">\u589E\u91CF\u5206\u6790\uFF08\u53EA\u8DD1\u65B0\u589E\uFF09</button>
          <button class="da-action ghost" data-action="view-last">\u770B\u4E0A\u6B21\u7ED3\u679C</button>
        </div>
      `;
      }
      case "running":
        return runningBody(state);
      case "result":
        return resultBody(state.payload, state.editing === true);
      case "error":
        return `
        <div class="da-error">${escapeHtml(state.message)}</div>
        <div class="da-actions">
          ${state.kind === "config" ? '<button class="da-action" data-action="open-options">\u6253\u5F00\u8BBE\u7F6E</button>' : ""}
          <button class="da-action ghost" data-action="again">\u91CD\u8BD5</button>
        </div>
      `;
    }
  }
  function stripCategoryPrefix(title) {
    const trimmed = title.trim();
    const m = trimmed.match(/^([^｜|\n]{1,12}?)\s*[｜|]\s*(.+)$/);
    if (!m) return trimmed;
    const prefix = m[1].trim();
    const rest = m[2].trim();
    if (!prefix || rest.length < 2) return trimmed;
    if (/[，。！？?!,.;；]/.test(prefix)) return trimmed;
    return rest;
  }
  function renderShell(ctx) {
    const group = ctx.mode === "group";
    const displayTitle = ctx.mode === "topic" ? stripCategoryPrefix(ctx.title) : ctx.title;
    const dateMatch = String(ctx.postDate ?? "").match(/^(\d{4}-\d{2}-\d{2})/);
    const date = dateMatch?.[1] ?? "";
    const fullTitle = date ? `${displayTitle} \xB7 ${date}` : displayTitle;
    return `
    <button class="da-btn" data-action="toggle" title="${group ? "\u6279\u91CF\u5206\u6790\u672C\u7EC4\u5E16\u5B50" : "\u5206\u6790\u5F53\u524D\u5E16\u5B50 (Ctrl+Shift+A)"}">${group ? "\u{1F3B5} \u6279\u91CF\u5206\u6790" : "\u{1F916} AI \u5206\u6790"}</button>
    <section class="da-panel" role="dialog" aria-label="\u8BA8\u8BBA\u5206\u6790">
      <header class="da-head">
        <div class="da-grab" data-role="grab" aria-hidden="true"><span></span></div>
        <div class="da-title" data-role="title" title="${escapeHtml(fullTitle)}"><span class="da-title-text" data-role="title-text">${escapeHtml(displayTitle)}</span><span class="da-title-date" data-role="title-date"${date ? "" : " hidden"}>${escapeHtml(date)}</span><button class="da-title-close" data-action="minimize" data-role="title-close" title="\u6536\u8D77\u9762\u677F" aria-label="\u6536\u8D77\u9762\u677F"></button></div>
        <div class="da-head-actions">
          <button class="da-icon wide" data-action="history-back" data-role="history-back" title="\u8FD4\u56DE\u5386\u53F2\u5217\u8868" hidden>\u2190 \u5386\u53F2</button>
          <button class="da-icon wide" data-action="history" title="\u5386\u53F2\u8BB0\u5F55">\u{1F4DC} \u5386\u53F2</button>
          <button class="da-icon wide" data-action="lexicon" title="\u672C\u7EC4\u4EE3\u53F7\u8BCD\u5178">\u{1F4D6} \u8BCD\u5178</button>
          <button class="da-icon" data-action="export-corpus" title="\u5BFC\u51FA\u672C\u7EC4\u8BED\u6599\uFF08\u5EFA\u8BCD\u5178\u7528\uFF09">\u{1F4E4}</button>
          ${group ? '<button class="da-icon" data-action="digest" title="\u7EC4\u5185\u8FD1\u671F\u6C47\u603B\uFF08\u53EA\u6C47\u603B\u5DF2\u6709\u5206\u6790\uFF0C\u4E0D\u8C03\u7528\u6A21\u578B\uFF09">\u{1F4C5}</button>' : ""}
          <button class="da-icon" data-action="thinking" title="\u601D\u8003\u6863\u4F4D\uFF1A\u{1F4A4} \u5173\u95ED / \u{1F4A1} \u4F4E / \u{1F9E0} \u9AD8\uFF08\u8D8A\u9AD8\u8D8A\u51C6\u4E5F\u8D8A\u8D35\uFF09">\u{1F4A4}</button>
          <button class="da-icon" data-action="dark" title="\u5207\u6362\u6DF1/\u6D45\u8272">\u{1F319}</button>
          <button class="da-icon" data-action="tutorial" title="\u8FD9\u4E00\u9875\u600E\u4E48\u7528\uFF08\u6559\u7A0B\uFF09">\u2753</button>
          <button class="da-icon" data-action="minimize" title="\u6700\u5C0F\u5316">\u2014</button>
          <button class="da-icon" data-action="close" title="\u5173\u95ED">\u2715</button>
        </div>
      </header>
      <div class="da-body" data-role="body"></div>
      <div class="da-resize" data-role="resize" title="\u62D6\u52A8\u8C03\u6574\u9762\u677F\u5927\u5C0F"></div>
    </section>
  `;
  }
  function renderCitationCard(ref, topicUrl) {
    const start = Math.floor((ref.floor - 1) / 100) * 100;
    const link = `${topicUrl.split("?")[0]}?start=${start}`;
    const text = ref.text.length > 300 ? `${ref.text.slice(0, 300)}\u2026` : ref.text;
    const inNativeApp = typeof window !== "undefined" && Boolean(window.__DA_ANDROID__);
    return `<div class="da-cite-backdrop" data-role="citation-card">
    <div class="da-cite-card" data-role="cite-card" role="dialog" aria-label="\u7B2C ${ref.floor} \u5C42\u539F\u6587">
      <div class="da-cite-head">
        <span class="da-cite-floor">#${ref.floor}</span>
        <span class="da-cite-author">${escapeHtml(ref.authorName || "")}</span>
        <span style="flex: 1"></span>
        <button class="da-icon" data-action="close-cite" title="\u5173\u95ED\uFF08Esc\uFF09">\u2715</button>
      </div>
      <div class="da-cite-body">${escapeHtml(text)}</div>
      <div class="da-cite-foot">
        ${inNativeApp ? "" : `<a class="da-mini" href="${escapeHtml(link)}" target="_blank" rel="noreferrer">\u5728\u8C46\u74E3\u6253\u5F00\u8FD9\u4E00\u9875</a>`}
        <span style="flex: 1"></span>
        <button class="da-mini" data-action="close-cite">\u5173\u95ED</button>
      </div>
    </div>
  </div>`;
  }
  function renderPlainText(p) {
    const lines = [];
    lines.push(`\u300A${p.title}\u300B`);
    lines.push(`${p.total} \u5C42 \xB7 ${p.stats.authors} \u4EBA \xB7 ${fmtTime(p.analyzedAt)}`);
    lines.push("");
    lines.push(p.result.headline);
    for (const t of p.result.topics) {
      lines.push(`- ${t.entity}\uFF08${t.hotness}\uFF09\uFF1A${t.description}`);
    }
    if (p.result.highlights.length) {
      lines.push("");
      lines.push("\u540D\u573A\u9762\uFF1A");
      for (const h of p.result.highlights) lines.push(`\u300C${h.quote}\u300D`);
    }
    return lines.join("\n");
  }

  // src/shared/export-markdown.ts
  var SENTIMENT_LABEL = {
    pos: "\u6B63\u9762",
    neg: "\u8D1F\u9762",
    neutral: "\u4E2D\u6027",
    mixed: "\u6709\u4E89\u8BAE"
  };
  var SIDE_LABEL = { pro: "\u652F\u6301", con: "\u53CD\u5BF9", mixed: "\u6DF7\u5408" };
  function inline(text) {
    return (text ?? "").replace(/\s+/g, " ").trim();
  }
  function pad2(n) {
    return String(n).padStart(2, "0");
  }
  function fmtTime2(ms) {
    if (!ms || !Number.isFinite(ms)) return "";
    const d = new Date(ms);
    return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())} ${pad2(d.getHours())}:${pad2(
      d.getMinutes()
    )}`;
  }
  function floorsOf(ids, floors) {
    const out = [];
    for (const id of ids) {
      const floor = floors.get(id);
      if (floor !== void 0 && !out.includes(`#${floor}`)) out.push(`#${floor}`);
    }
    return out.join("\u3001");
  }
  function resultToMarkdown(source) {
    const { result, stats } = source;
    const floors = new Map((source.citations ?? []).map((c) => [c.id, c.floor]));
    const lines = [];
    lines.push(`# ${inline(source.title) || "\uFF08\u65E0\u6807\u9898\uFF09"}`, "");
    const meta = [];
    if (source.url) meta.push(inline(source.url));
    meta.push(`${stats.total} \u5C42\u6709\u6548\u8BC4\u8BBA`);
    if (stats.authors > 0) meta.push(`${stats.authors} \u4EBA\u53C2\u4E0E`);
    if (stats.likesSum > 0) meta.push(`\u{1F44D} ${stats.likesSum}`);
    if (source.postDate) meta.push(`\u5E16\u5B50 ${inline(source.postDate).slice(0, 10)}`);
    if (source.analyzedAt) meta.push(`\u5206\u6790\u4E8E ${fmtTime2(source.analyzedAt)}`);
    if (source.provider?.model) {
      meta.push(`\u672C\u6B21\u4F7F\u7528 ${inline(source.provider.label || source.provider.id)} / ${inline(source.provider.model)}`);
    }
    lines.push(`> ${meta.filter(Boolean).join(" \xB7 ")}`, "");
    if (inline(result.headline)) {
      lines.push("## \u603B\u7ED3", "", inline(result.headline), "");
    }
    if (result.topics.length > 0) {
      lines.push(`## \u70ED\u8BAE\u8BDD\u9898\uFF08${result.topics.length}\uFF09`, "");
      result.topics.forEach((t, i) => {
        const sentiment = SENTIMENT_LABEL[t.sentiment] ?? t.sentiment;
        const head = [`${i + 1}. **${inline(t.entity)}**`, inline(t.hotness), sentiment].filter(Boolean).join(" \xB7 ");
        lines.push(head);
        if (inline(t.description)) lines.push(`   ${inline(t.description)}`);
        const cited = floorsOf(t.citations, floors);
        if (cited) lines.push(`   \u5F15\u7528\uFF1A${cited}`);
      });
      lines.push("");
    }
    const stances = result.stances ?? [];
    if (stances.length > 0) {
      lines.push("## \u7ACB\u573A\u5206\u5E03", "");
      for (const s of stances) {
        const pct = Math.round(s.share ?? 0);
        lines.push(`- **${SIDE_LABEL[s.side] ?? s.side} \xB7 ${inline(s.label)}**${pct > 0 ? `\uFF08${pct}%\uFF09` : ""}`);
        for (const p of s.points) {
          const cited = floorsOf(p.citations, floors);
          lines.push(`  - ${inline(p.claim)}${cited ? `\uFF08${cited}\uFF09` : ""}`);
        }
      }
      lines.push("");
    }
    const clusters = result.opinionClusters ?? [];
    if (clusters.length > 0) {
      lines.push("## \u89C2\u70B9\u805A\u7C7B", "");
      for (const c of clusters) {
        const cited = floorsOf(c.citations, floors);
        lines.push(
          `- **${SIDE_LABEL[c.side] ?? c.side} \xB7 ${inline(c.label)}**\uFF1A${inline(c.summary)}${cited ? `\uFF08${cited}\uFF09` : ""}`
        );
      }
      lines.push("");
    }
    if (result.hotComments.length > 0) {
      lines.push("## \u503C\u5F97\u5355\u770B", "");
      for (const h of result.hotComments) {
        lines.push(`- #${h.floor} ${inline(h.why)}`);
      }
      lines.push("");
    }
    if (result.highlights.length > 0) {
      lines.push("## \u540D\u573A\u9762", "");
      for (const h of result.highlights) {
        const floor = floors.get(h.commentId);
        const tail = floor !== void 0 ? ` \u2014 #${floor}` : "";
        lines.push(`- \u300C${inline(h.quote)}\u300D${tail}`);
      }
      lines.push("");
    }
    const topLiked = source.topLiked ?? [];
    if (topLiked.length > 0) {
      lines.push(`## \u697C\u5185\u6700\u9AD8\u8D5E Top${topLiked.length}`, "");
      for (const c of topLiked) {
        lines.push(`- \u{1F44D} ${c.likes} \xB7 #${c.floor} \xB7 ${inline(c.authorName)}\uFF1A${inline(c.text)}`);
      }
      lines.push("");
    }
    const aliasGroups = source.aliases?.groups ?? [];
    if (aliasGroups.length > 0) {
      lines.push("## \u4EE3\u53F7\u5BF9\u7167", "");
      for (const g of aliasGroups) {
        lines.push(`- ${inline(g.canonical)} \u2190 ${inline(g.aliases.join("\u3001"))}`);
      }
      lines.push("");
    }
    if (result.caveats.length > 0) {
      lines.push("## \u672A\u5B9A\u8BBA\u7684\u95EE\u9898", "");
      for (const c of result.caveats) lines.push(`- ${inline(c)}`);
      lines.push("");
    }
    if (source.warnings && source.warnings.length > 0) {
      lines.push("## \u63D0\u793A", "");
      for (const w of source.warnings) lines.push(`- ${inline(w)}`);
      lines.push("");
    }
    lines.push("---", "\u7531\u300C\u8C46\u74E3AI\u5206\u6790\u52A9\u624B\u300D\u751F\u6210");
    return lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() + "\n";
  }

  // src/ui/panel/clipboard.ts
  async function copyTextToClipboard(text) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
    }
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }

  // src/shared/markdown-render.ts
  function inlineFormat(text, opts) {
    let out = escapeHtml(text);
    out = out.replace(/`([^`\n]+)`/g, "<code>$1</code>");
    out = out.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/(^|[\s(（])\*([^*\n]+)\*/g, "$1<em>$2</em>");
    if (opts.floorLink) {
      out = out.replace(/(?:#|第\s*)(\d{1,6})(?:\s*(?:楼|层))?/g, (whole, digits) => {
        const floor = Number(digits);
        if (!Number.isFinite(floor) || !opts.floorLink(floor)) return whole;
        return `<button class="da-cite" data-action="cite" data-floor="${floor}">${whole.trim()}</button>`;
      });
    }
    return out;
  }
  function renderFollowupMarkdown(markdown, opts = {}) {
    const lines = String(markdown ?? "").replace(/\r/g, "").split("\n");
    const html = [];
    let list = null;
    const flushList = () => {
      if (!list) return;
      html.push(
        `<${list.type}>${list.items.map((i) => `<li>${i}</li>`).join("")}</${list.type}>`
      );
      list = null;
    };
    for (const raw of lines) {
      const line = raw.trimEnd();
      if (!line.trim()) {
        flushList();
        continue;
      }
      const heading = /^(#{1,4})\s+(.*)$/.exec(line);
      if (heading) {
        flushList();
        const level = heading[1].length <= 2 ? 3 : 4;
        html.push(`<h${level}>${inlineFormat(heading[2].trim(), opts)}</h${level}>`);
        continue;
      }
      if (/^-{3,}$/.test(line.trim())) {
        flushList();
        html.push("<hr />");
        continue;
      }
      const bq = /^>\s?(.*)$/.exec(line);
      if (bq) {
        flushList();
        html.push(`<blockquote>${inlineFormat(bq[1].trim(), opts)}</blockquote>`);
        continue;
      }
      const ul = /^\s*[-*+]\s+(.*)$/.exec(line);
      if (ul) {
        if (!list || list.type !== "ul") {
          flushList();
          list = { type: "ul", items: [] };
        }
        list.items.push(inlineFormat(ul[1].trim(), opts));
        continue;
      }
      const ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
      if (ol) {
        if (!list || list.type !== "ol") {
          flushList();
          list = { type: "ol", items: [] };
        }
        list.items.push(inlineFormat(ol[1].trim(), opts));
        continue;
      }
      if (list && list.items.length > 0 && /^\s{2,}\S/.test(raw)) {
        const idx = list.items.length - 1;
        list.items[idx] = `${list.items[idx]}<div class="da-md-sub">${inlineFormat(line.trim(), opts)}</div>`;
        continue;
      }
      flushList();
      html.push(`<p>${inlineFormat(line.trim(), opts)}</p>`);
    }
    flushList();
    return html.join("");
  }

  // src/ui/panel/digest-drawer.ts
  function openDigestDrawer(deps) {
    const backdrop = document.createElement("div");
    backdrop.className = "da-drawer-backdrop";
    backdrop.innerHTML = `<section class="da-drawer" role="dialog" aria-label="\u7EC4\u5185\u6C47\u603B">
    <header class="da-drawer-head">
      <div>
        <div class="da-drawer-title">\u{1F4C5} \u7EC4\u5185\u6C47\u603B</div>
        <div class="da-drawer-sub" data-role="sub">\u53EA\u6C47\u603B\u5DF2\u6709\u5206\u6790\u7ED3\u679C\uFF0C\u4E0D\u8C03\u7528\u6A21\u578B</div>
      </div>
      <button class="da-icon" data-act="close" title="\u5173\u95ED">\u2715</button>
    </header>
    <div class="da-drawer-toolbar">
      <select class="da-input" data-role="days" aria-label="\u6C47\u603B\u8303\u56F4">
        <option value="7">\u6700\u8FD1 7 \u5929</option>
        <option value="30">\u6700\u8FD1 30 \u5929</option>
        <option value="90">\u6700\u8FD1 90 \u5929</option>
        <option value="limit:10">\u6700\u8FD1 10 \u5E16</option>
        <option value="limit:20">\u6700\u8FD1 20 \u5E16</option>
        <option value="limit:50">\u6700\u8FD1 50 \u5E16</option>
      </select>
      <button class="da-mini" data-act="refresh">\u91CD\u65B0\u751F\u6210</button>
      <button class="da-mini" data-act="copy">\u{1F4CB} \u590D\u5236 Markdown</button>
    </div>
    <div class="da-drawer-body" data-role="body">
      <div class="da-muted">\u8BFB\u53D6\u4E2D\u2026</div>
    </div>
  </section>`;
    const body = backdrop.querySelector('[data-role="body"]');
    const sub = backdrop.querySelector('[data-role="sub"]');
    const daysSel = backdrop.querySelector('[data-role="days"]');
    let markdown = "";
    const close = () => {
      setNativeOverlayLock("digest", false);
      backdrop.remove();
    };
    async function load() {
      if (body) body.innerHTML = '<div class="da-muted">\u8BFB\u53D6\u4E2D\u2026</div>';
      try {
        const raw = daysSel?.value ?? "7";
        const limitMode = raw.startsWith("limit:");
        const limit = limitMode ? Number(raw.slice(6)) || 20 : void 0;
        const res = await deps.send({
          type: "digest:group",
          groupId: deps.groupId,
          groupName: deps.groupName,
          ...limitMode ? { limit } : { days: Number(raw) || 7 }
        });
        if (res.ok === false) throw new Error(res.error ?? "\u751F\u6210\u5931\u8D25");
        markdown = res.markdown ?? "";
        if (body) {
          body.innerHTML = `<div class="da-digest-rich" data-role="md">${renderFollowupMarkdown(markdown)}</div>`;
        }
        if (sub) {
          const gap = res.missing && res.missing > 0 ? ` \xB7 \u26A0\uFE0F \u8FD8\u6709 ${res.missing} \u5E16\u6CA1\u5206\u6790` : "";
          sub.textContent = `\u8986\u76D6 ${res.posts ?? 0} \u4E2A\u5E16\u5B50 \xB7 ${res.floors ?? 0} \u5C42 \xB7 \u53EA\u6C47\u603B\u5DF2\u6709\u5206\u6790\u7ED3\u679C\uFF0C\u4E0D\u8C03\u7528\u6A21\u578B${gap}`;
        }
      } catch (err) {
        if (body) {
          body.innerHTML = `<div class="da-muted">\u751F\u6210\u5931\u8D25\uFF1A${escapeHtml(
            err instanceof Error ? err.message : String(err)
          )}</div>`;
        }
      }
    }
    backdrop.addEventListener("click", (ev) => {
      const el = ev.target.closest("[data-act]");
      const act = el?.dataset["act"];
      if (act === "close") {
        close();
        return;
      }
      if (act === "refresh") {
        void load();
        return;
      }
      if (act === "copy") {
        if (!markdown) {
          deps.toast("\u8FD8\u6CA1\u6709\u53EF\u590D\u5236\u7684\u5185\u5BB9");
          return;
        }
        void copyTextToClipboard(markdown).then(
          (ok) => deps.toast(ok ? "\u5DF2\u590D\u5236\u6C47\u603B Markdown" : "\u590D\u5236\u5931\u8D25\uFF1A\u8BF7\u624B\u52A8\u9009\u62E9\u6587\u672C")
        );
      }
    });
    backdrop.addEventListener("click", (ev) => {
      if (ev.target === backdrop) close();
    });
    daysSel?.addEventListener("change", () => void load());
    deps.container.appendChild(backdrop);
    setNativeOverlayLock("digest", true, close);
    void load();
    return { close };
  }

  // src/shared/share-card.ts
  var CARD_FONT_STACK = '"PingFang SC", "Microsoft YaHei", system-ui, -apple-system, sans-serif';
  var COLOR_TITLE = "#111827";
  var COLOR_TEXT = "#1f2937";
  var COLOR_MUTED = "#6b7280";
  var COLOR_SECTION = "#111827";
  var COLOR_FOOT = "#9ca3af";
  var COLOR_QUOTE = "#4b5563";
  function estimateTextWidth(text, size) {
    let width = 0;
    for (const ch of text) {
      if (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch)) width += size;
      else if (new RegExp("\\p{Extended_Pictographic}", "u").test(ch)) width += size * 1.15;
      else width += size * 0.56;
    }
    return width;
  }
  function wrapByWidth(text, maxWidth, size) {
    const out = [];
    let line = "";
    for (const ch of text) {
      const next = line + ch;
      if (line && estimateTextWidth(next, size) > maxWidth) {
        out.push(line);
        line = ch;
      } else {
        line = next;
      }
    }
    if (line) out.push(line);
    return out.length > 0 ? out : [""];
  }
  function buildShareCard(source, opts = {}) {
    const width = Math.min(1600, Math.max(720, Math.round(opts.width ?? 1080)));
    const pad3 = Math.max(24, Math.min(120, Math.round(opts.padding ?? 56)));
    const inner = width - pad3 * 2;
    const blocks = [];
    let y = pad3;
    function push(text, size, weight, color, gapBefore = 0) {
      if (!text) return;
      y += gapBefore;
      for (const line of wrapByWidth(text, inner, size)) {
        y += Math.round(size * 1.45);
        blocks.push({ text: line, x: pad3, y, size, weight, color });
      }
    }
    const total = source.stats?.total ?? 0;
    const likes = source.stats?.likesSum ?? 0;
    const date = source.analyzedAt ? new Date(source.analyzedAt).toISOString().slice(0, 10) : "";
    const provider = source.provider?.model ? `${source.provider.label || source.provider.id} / ${source.provider.model}` : "";
    push(source.title || "\u8C46\u74E3\u5C0F\u7EC4\u8BA8\u8BBA", 46, 700, COLOR_TITLE);
    const meta = [
      total > 0 ? `${total} \u5C42\u6709\u6548\u8BC4\u8BBA` : "",
      likes > 0 ? `\u{1F44D} ${likes}` : "",
      provider,
      date
    ].filter(Boolean).join(" \xB7 ");
    push(meta, 22, 400, COLOR_MUTED, 14);
    push(source.result.headline || "", 34, 600, COLOR_TEXT, 26);
    const citations = source.citations ?? [];
    const topics = (source.result.topics ?? []).slice(0, 4);
    if (topics.length > 0) {
      push(`\u70ED\u8BAE\u8BDD\u9898\uFF08${source.result.topics.length}\uFF09`, 26, 700, COLOR_SECTION, 30);
      for (const t of topics) {
        push(`${t.hotness ?? ""} ${t.entity}`.trim(), 28, 600, COLOR_TEXT, 18);
        push(t.description ?? "", 22, 400, COLOR_MUTED, 2);
        const quoted = citations.find((c) => (t.citations ?? []).includes(c.id));
        const raw = quoted?.text ? quoted.text.replace(/\s+/g, " ").trim() : "";
        if (raw) {
          const excerpt = raw.length > 60 ? `${raw.slice(0, 60)}\u2026` : raw;
          push(`\u300C${excerpt}\u300D`, 20, 400, COLOR_QUOTE, 3);
        }
      }
    }
    const stances = (source.result.stances ?? []).slice(0, 3);
    if (stances.length > 0) {
      push("\u7ACB\u573A\u5206\u5E03", 26, 700, COLOR_SECTION, 30);
      for (const s of stances) {
        const pct = Math.round(s.share ?? 0);
        const side = s.side === "pro" ? "\u652F\u6301" : s.side === "con" ? "\u53CD\u5BF9" : "\u6DF7\u5408";
        push(`${side} \xB7 ${s.label}${pct > 0 ? `\uFF08${pct}%\uFF09` : ""}`, 26, 600, COLOR_TEXT, 14);
        const point = s.points?.[0]?.claim;
        if (point) push(point, 21, 400, COLOR_MUTED, 2);
      }
    }
    push(
      `\u7531\u300C\u8C46\u74E3AI\u5206\u6790\u52A9\u624B\u300D\u751F\u6210${source.url ? ` \xB7 ${source.url.replace(/^https?:\/\//, "").slice(0, 60)}` : ""}`,
      18,
      400,
      COLOR_FOOT,
      28
    );
    return { width, height: y + pad3, blocks };
  }

  // src/ui/panel/share-card-render.ts
  async function waitForFonts(timeoutMs = 3e3) {
    const fonts = document.fonts;
    if (!fonts?.ready) return;
    await Promise.race([
      fonts.ready,
      new Promise((resolve) => setTimeout(resolve, timeoutMs))
    ]);
  }
  function renderCardToCanvas(layout) {
    const canvas = document.createElement("canvas");
    canvas.width = layout.width;
    canvas.height = layout.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301\u751F\u6210\u56FE\u7247\uFF08\u9700\u8981\u6D4F\u89C8\u5668 canvas\uFF09");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, layout.width, layout.height);
    ctx.fillStyle = "#2e7d32";
    ctx.fillRect(0, 0, 10, layout.height);
    for (const block of layout.blocks) {
      ctx.font = `${block.weight} ${block.size}px ${CARD_FONT_STACK}`;
      ctx.fillStyle = block.color;
      ctx.fillText(block.text, block.x, block.y);
    }
    return canvas;
  }
  function canvasToBlob(canvas) {
    return new Promise((resolve, reject) => {
      if (typeof canvas.toBlob !== "function") {
        reject(new Error("\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301\u751F\u6210\u56FE\u7247\uFF08\u7F3A\u5C11 toBlob\uFF09"));
        return;
      }
      canvas.toBlob(
        (blob) => blob ? resolve(blob) : reject(new Error("\u751F\u6210\u56FE\u7247\u5931\u8D25\uFF1Acanvas \u6CA1\u6709\u8FD4\u56DE\u6570\u636E")),
        "image/png"
      );
    });
  }

  // src/ui/panel/panel-position.ts
  var POS_MARGIN = 8;
  function clamp(n, min, max) {
    if (!Number.isFinite(n)) return min;
    if (max < min) return min;
    return Math.min(Math.max(min, n), max);
  }
  function spanOf(panel, viewport, margin) {
    return {
      width: viewport.width - panel.width - margin * 2,
      height: viewport.height - panel.height - margin * 2
    };
  }
  function clampPanelPos(pos, panel, viewport, margin = POS_MARGIN) {
    const maxLeft = viewport.width - panel.width - margin;
    const maxTop = viewport.height - panel.height - margin;
    return {
      left: Math.round(clamp(pos.left, margin, maxLeft)),
      top: Math.round(clamp(pos.top, margin, maxTop))
    };
  }
  function toPosRatio(pos, panel, viewport, margin = POS_MARGIN) {
    const span = spanOf(panel, viewport, margin);
    if (span.width <= 0 || span.height <= 0) return null;
    const fixed = clampPanelPos(pos, panel, viewport, margin);
    return {
      x: Number(((fixed.left - margin) / span.width).toFixed(3)),
      y: Number(((fixed.top - margin) / span.height).toFixed(3))
    };
  }
  function fromPosRatio(ratio, panel, viewport, margin = POS_MARGIN) {
    if (!ratio || !Number.isFinite(ratio.x) || !Number.isFinite(ratio.y)) return null;
    const span = spanOf(panel, viewport, margin);
    const left = margin + clamp(ratio.x, 0, 1) * Math.max(0, span.width);
    const top = margin + clamp(ratio.y, 0, 1) * Math.max(0, span.height);
    return clampPanelPos({ left, top }, panel, viewport, margin);
  }
  function normalizePosRatio(raw) {
    if (!raw || typeof raw !== "object") return null;
    const obj = raw;
    const x = obj["x"];
    const y = obj["y"];
    if (typeof x !== "number" || typeof y !== "number") return null;
    if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
    return { x: clamp(x, 0, 1), y: clamp(y, 0, 1) };
  }
  var MIN_PANEL_WIDTH = 320;
  var MIN_PANEL_HEIGHT = 220;
  function clampPanelSize(size, viewport, margin = POS_MARGIN) {
    const maxW = Math.max(MIN_PANEL_WIDTH, viewport.width - margin * 2);
    const maxH = Math.max(MIN_PANEL_HEIGHT, viewport.height - margin * 2);
    return {
      width: Math.round(clamp(size.width, MIN_PANEL_WIDTH, maxW)),
      height: Math.round(clamp(size.height, MIN_PANEL_HEIGHT, maxH))
    };
  }
  function normalizePanelSize(raw) {
    if (!raw || typeof raw !== "object") return null;
    const obj = raw;
    const width = obj["width"];
    const height = obj["height"];
    if (typeof width !== "number" || typeof height !== "number") return null;
    if (!Number.isFinite(width) || !Number.isFinite(height)) return null;
    return { width, height };
  }
  function fromPanelSize(raw, viewport, margin = POS_MARGIN) {
    const size = normalizePanelSize(raw);
    if (!size) return null;
    return clampPanelSize(size, viewport, margin);
  }
  var CITE_GAP = 12;
  function layoutCiteCard(input) {
    const margin = input.margin ?? CITE_GAP;
    const { panel, viewport } = input;
    const spaceLeft = panel.left - margin * 2;
    const wantWidth = Math.max(240, input.cardWidth);
    const height = Math.max(
      160,
      Math.min(viewport.height - margin * 2, panel.height > 0 ? panel.height : viewport.height - margin * 2)
    );
    const top = Math.max(
      margin,
      Math.min(panel.top + (panel.height - height) / 2, viewport.height - height - margin)
    );
    if (spaceLeft >= Math.min(wantWidth, 280)) {
      const width2 = Math.min(wantWidth, spaceLeft);
      return {
        side: "left",
        width: width2,
        // 弹层右边缘 = 主面板左边缘 - 间距
        left: Math.max(margin, panel.left - margin - width2),
        top,
        height
      };
    }
    const width = Math.min(wantWidth, Math.max(240, panel.width - margin * 2));
    return {
      side: "inside",
      width,
      left: Math.round(panel.left + (panel.width - width) / 2),
      top,
      height
    };
  }

  // src/ui/panel/viewport.ts
  var MOBILE_MAX_WIDTH = 480;
  var TOUCH_SLOP = 8;
  function isMobileViewport(info) {
    if (!(info.width > 0)) return false;
    return info.width <= MOBILE_MAX_WIDTH;
  }
  function mobileButtonInset(viewport) {
    return viewport.height < 420 ? 12 : 18;
  }
  function isSwipeDownDismiss(input, slop = TOUCH_SLOP * 6) {
    const dx = input.endX - input.startX;
    const dy = input.endY - input.startY;
    return dy > slop && dy > Math.abs(dx) * 1.5;
  }
  function exceedsTouchSlop(dx, dy, slop = TOUCH_SLOP) {
    return Math.abs(dx) > slop || Math.abs(dy) > slop;
  }
  function viewportSizeFrom(win) {
    const vv = win.visualViewport;
    const doc = win.document?.documentElement;
    const width = Math.round(vv?.width || win.innerWidth || doc?.clientWidth || 0);
    const height = Math.round(vv?.height || win.innerHeight || doc?.clientHeight || 0);
    return { width, height };
  }

  // src/ui/panel/mount.ts
  var HOST_ID = "douban-ai-analyzer-host";
  function mountPanel(opts) {
    const existing = document.getElementById(HOST_ID);
    if (existing) existing.remove();
    const host = document.createElement("div");
    host.id = HOST_ID;
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = styles_default;
    shadow.appendChild(style);
    const root = document.createElement("div");
    root.className = "da-root";
    let currentTopicPostDate = opts.mode === "topic" ? normalizePostDate(opts.postDate) || extractTopicPostDate() : "";
    root.innerHTML = renderShell({ title: opts.title, postDate: currentTopicPostDate, mode: opts.mode });
    shadow.appendChild(root);
    if (document.getElementById("da-native-root") || document.getElementById("da-native-hide-orig")) {
      host.classList.add("da-hide-trigger");
    }
    document.body.appendChild(host);
    const panel = root.querySelector(".da-panel");
    const body = root.querySelector('[data-role="body"]');
    const triggerBtn = root.querySelector(".da-btn");
    let mobile = false;
    function syncMobileMode() {
      const vp = viewportSize();
      const inNativeApp = Boolean(window.__DA_ANDROID__);
      const next = inNativeApp || isMobileViewport({ width: vp.width, height: vp.height });
      if (next === mobile) return false;
      mobile = next;
      root.classList.toggle("mobile", mobile);
      if (!panel) return true;
      if (mobile) {
        panel.style.removeProperty("left");
        panel.style.removeProperty("top");
        panel.style.right = "";
        panel.style.bottom = "";
        panel.style.removeProperty("width");
        panel.style.removeProperty("height");
        panel.style.maxHeight = "none";
      } else {
        applySavedSize();
        applySavedPos();
      }
      return true;
    }
    syncMobileMode();
    const isGroup = opts.mode === "group";
    const topicId = opts.topicId ?? "";
    const groupId = isGroup ? currentGroupId() : "";
    let state = { status: "idle" };
    let currentPayload = null;
    let openedFromHistory = false;
    let shownTopicId = topicId;
    let followupEnabled = true;
    const BREATHE_KEY = "followupBreatheShown";
    let breathePending = false;
    let breatheTimer = 0;
    function startBreathe(btn) {
      if (!breathePending) return;
      breathePending = false;
      btn.classList.add("breathe");
      window.clearTimeout(breatheTimer);
      breatheTimer = window.setTimeout(() => btn.classList.remove("breathe"), 6e3);
      void chrome.storage.local.set({ [BREATHE_KEY]: true }).catch(() => void 0);
    }
    function setShownTopic(id) {
      shownTopicId = id;
    }
    function topicIdOf(payload) {
      return payload?.url.match(/\/topic\/(\d+)/)?.[1] ?? "";
    }
    let trail = [];
    let disposed = false;
    let watcher = null;
    let batch = null;
    let bodyOwnedByBatch = false;
    const POS_KEY = "panelPosRatio";
    let savedRatio = null;
    function panelSize() {
      const rect = panel?.getBoundingClientRect();
      if (!rect || !(rect.width > 0) || !(rect.height > 0)) return null;
      return { width: rect.width, height: rect.height };
    }
    function viewportSize() {
      return viewportSizeFrom(window);
    }
    function applyInlinePos(pos) {
      if (!panel) return;
      panel.style.left = `${pos.left}px`;
      panel.style.top = `${pos.top}px`;
      panel.style.right = "auto";
      panel.style.bottom = "auto";
    }
    function currentInlinePos() {
      if (!panel || !panel.style.left || !panel.style.top) return null;
      const left = Number.parseFloat(panel.style.left);
      const top = Number.parseFloat(panel.style.top);
      if (!Number.isFinite(left) || !Number.isFinite(top)) return null;
      return { left, top };
    }
    function clampIntoView() {
      const pos = currentInlinePos();
      const size = panelSize();
      if (!pos || !size) return false;
      const fixed = clampPanelPos(pos, size, viewportSize());
      if (fixed.left === pos.left && fixed.top === pos.top) return false;
      applyInlinePos(fixed);
      return true;
    }
    function applySavedPos() {
      if (mobile || !savedRatio) return;
      const size = panelSize();
      if (!size) return;
      const pos = fromPosRatio(savedRatio, size, viewportSize());
      if (pos) applyInlinePos(pos);
    }
    function savePosRatio() {
      if (mobile) return;
      const pos = currentInlinePos();
      const size = panelSize();
      if (!pos || !size) return;
      const ratio = toPosRatio(pos, size, viewportSize());
      if (!ratio) return;
      savedRatio = ratio;
      void chrome.storage.local.set({ [POS_KEY]: ratio }).catch(() => void 0);
    }
    function resetPos() {
      if (!panel) return;
      panel.style.left = "";
      panel.style.top = "";
      panel.style.right = "";
      panel.style.bottom = "";
      savedRatio = null;
      void chrome.storage.local.remove(POS_KEY).catch(() => void 0);
    }
    const SIZE_KEY = "panelSizePx";
    let savedSize = null;
    function currentPanelSize() {
      const w = panel?.style.width ? Number.parseFloat(panel.style.width) : 0;
      const h = panel?.style.height ? Number.parseFloat(panel.style.height) : 0;
      if (w > 0 && h > 0) return { width: w, height: h };
      return panelSize();
    }
    function applySavedSize() {
      if (mobile || !savedSize || !panel) return;
      const size = fromPanelSize(savedSize, viewportSize());
      if (!size) return;
      panel.style.width = `${size.width}px`;
      panel.style.height = `${size.height}px`;
      panel.style.maxHeight = "none";
    }
    function savePanelSize() {
      if (mobile) return;
      const size = currentPanelSize();
      if (!panel || !size) return;
      savedSize = size;
      void chrome.storage.local.set({ [SIZE_KEY]: size }).catch(() => void 0);
    }
    function clampSizeIntoView() {
      if (mobile) return false;
      const size = currentPanelSize();
      if (!size) return false;
      const fixed = clampPanelSize(size, viewportSize());
      if (fixed.width === size.width && fixed.height === size.height) return false;
      if (panel) {
        panel.style.width = `${fixed.width}px`;
        panel.style.height = `${fixed.height}px`;
      }
      return true;
    }
    void chrome.storage.local.get([BREATHE_KEY]).then((r) => {
      breathePending = r[BREATHE_KEY] !== true;
      if (breathePending && state.status === "result") {
        paint();
      }
    }).catch(() => void 0);
    void chrome.storage.local.get([POS_KEY, SIZE_KEY]).then((r) => {
      savedRatio = normalizePosRatio(r[POS_KEY]);
      savedSize = normalizePanelSize(r[SIZE_KEY]);
      if (isPanelOpen()) {
        applySavedSize();
        applySavedPos();
      }
    }).catch(() => void 0);
    let badgeAt = 0;
    function refreshHistoryBadge(force = false) {
      const btn = root.querySelector('[data-action="history"]');
      if (!btn) return;
      if (!force && Date.now() - badgeAt < 5e3) return;
      badgeAt = Date.now();
      void (async () => {
        try {
          const [countRes, peek] = await Promise.all([
            chrome.runtime.sendMessage({ type: "history:count" }),
            topicId ? chrome.runtime.sendMessage({ type: "history:peek", topicId }) : Promise.resolve({ exists: false })
          ]);
          const count = Number(countRes?.count ?? 0);
          const hasCurrent = Boolean(peek?.exists);
          btn.classList.toggle("has-data", count > 0);
          btn.classList.toggle("has-current", hasCurrent);
          const label = count > 0 ? `\u{1F4DC} \u5386\u53F2<i class="da-count">${count > 99 ? "99+" : count}</i>` : "\u{1F4DC} \u5386\u53F2";
          if (btn.innerHTML !== label) btn.innerHTML = label;
          btn.title = count > 0 ? `\u5386\u53F2\u8BB0\u5F55\uFF1A\u5171 ${count} \u6761${hasCurrent ? " \xB7 \u672C\u5E16\u5DF2\u5206\u6790\u8FC7" : ""}` : "\u5386\u53F2\u8BB0\u5F55";
        } catch {
        }
      })();
    }
    function showToast(message) {
      const el = document.createElement("div");
      el.className = "da-toast";
      el.textContent = message;
      root.appendChild(el);
      window.setTimeout(() => el.remove(), 2400);
    }
    async function copyText(text) {
      const ok = await copyTextToClipboard(text);
      showToast(ok ? "\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F" : "\u590D\u5236\u5931\u8D25\uFF1A\u8BF7\u624B\u52A8\u9009\u62E9\u6587\u672C");
    }
    let digestDrawer = null;
    function showUndoFor(seconds) {
      const btn = root.querySelector('[data-role="undo"]');
      if (!btn) return;
      btn.style.display = "";
      window.setTimeout(() => {
        if (btn.isConnected) btn.style.display = "none";
      }, seconds * 1e3);
    }
    async function reloadResult() {
      if (!shownTopicId) return;
      const payload = await payloadFromHistory(shownTopicId);
      if (!payload) return;
      currentPayload = payload;
      state = { status: "result", payload };
      paint();
    }
    async function shareCard() {
      if (!currentPayload) return;
      try {
        const layout = buildShareCard(currentPayload);
        await waitForFonts();
        const canvas = renderCardToCanvas(layout);
        const blob = await canvasToBlob(canvas);
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `douban-ai-${shownTopicId || topicIdOf(currentPayload) || "analysis"}.png`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 3e3);
        showToast(`\u5206\u4EAB\u56FE\u5DF2\u751F\u6210\uFF08${layout.width}\xD7${layout.height}\uFF09`);
      } catch (err) {
        showToast(`\u751F\u6210\u56FE\u7247\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
      }
    }
    async function restoreHiddenTopics() {
      const target = shownTopicId || topicIdOf(currentPayload);
      const count = currentPayload?.hiddenTopics?.length ?? 0;
      if (!target || count === 0) return;
      try {
        await sendMsg({
          type: "history:update",
          topicId: target,
          patch: { restoreTopics: Array.from({ length: count }, (_, i) => i) }
        });
        await reloadResult();
        showToast(`\u5DF2\u6062\u590D ${count} \u4E2A\u8BDD\u9898`);
      } catch (err) {
        showToast(`\u6062\u590D\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
      }
    }
    async function saveEdit() {
      const target = shownTopicId || topicIdOf(currentPayload);
      if (!target) return;
      const headline = root.querySelector('[data-role="edit-headline"]')?.value ?? "";
      const note = root.querySelector('[data-role="edit-note"]')?.value ?? "";
      const hide = [];
      root.querySelectorAll('[data-role="edit-hide"]').forEach((el) => {
        if (el.checked) hide.push(Number(el.dataset["index"] ?? -1));
      });
      try {
        await sendMsg({
          type: "history:update",
          topicId: target,
          patch: { headline, note, hideTopics: hide }
        });
        await reloadResult();
        showToast("\u5DF2\u4FDD\u5B58\uFF0830 \u79D2\u5185\u53EF\u64A4\u9500\uFF09");
        showUndoFor(30);
      } catch (err) {
        showToast(`\u4FDD\u5B58\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
      }
    }
    async function undoEdit() {
      const target = shownTopicId || topicIdOf(currentPayload);
      if (!target) return;
      try {
        await sendMsg({ type: "history:undoEdit", topicId: target });
        await reloadResult();
        showToast("\u5DF2\u64A4\u9500\u7F16\u8F91");
      } catch (err) {
        showToast(`\u64A4\u9500\u5931\u8D25\uFF1A${err instanceof Error ? err.message : String(err)}`);
      }
    }
    function openDigest() {
      if (!isGroup) {
        showToast("\u7EC4\u5185\u6C47\u603B\u53EA\u5728\u5C0F\u7EC4\u9875\u53EF\u7528");
        return;
      }
      const groupId2 = currentGroupId();
      if (!groupId2) {
        showToast("\u6CA1\u80FD\u8BC6\u522B\u5F53\u524D\u5C0F\u7EC4");
        return;
      }
      digestDrawer?.close();
      digestDrawer = openDigestDrawer({
        groupId: groupId2,
        groupName: currentGroupName(),
        container: root,
        send: (msg) => sendMsg(msg),
        toast: showToast
      });
    }
    let followupPort = null;
    function setFollowupBusy(busy) {
      const stop = root.querySelector('[data-role="followup-stop"]');
      const send2 = root.querySelector('[data-action="followup-send"]');
      if (stop) stop.style.display = busy ? "" : "none";
      if (send2) send2.disabled = busy;
    }
    function askFollowup() {
      const targetTopicId = shownTopicId || topicIdOf(currentPayload);
      if (!targetTopicId) {
        showToast(
          isGroup ? "\u5148\u5728\u5C0F\u7EC4\u91CC\u70B9\u5F00\u4E00\u4E2A\u5E16\u5B50\u5206\u6790\uFF0C\u6216\u4ECE\u300C\u5386\u53F2\u300D\u91CC\u6253\u5F00\u67D0\u5E16\u7684\u7ED3\u679C\uFF0C\u518D\u8FFD\u95EE" : "\u6CA1\u6709\u53EF\u8FFD\u95EE\u7684\u5E16\u5B50\uFF1A\u8FD9\u5E16\u8FD8\u6CA1\u5206\u6790\u8FC7\uFF0C\u5148\u70B9\u300C\u5F00\u59CB\u5206\u6790\u300D"
        );
        return;
      }
      setShownTopic(targetTopicId);
      const q = root.querySelector('[data-role="followup-q"]')?.value.trim() ?? "";
      if (!q) {
        showToast("\u5148\u5199\u4E2A\u95EE\u9898");
        return;
      }
      const cross = root.querySelector('[data-role="followup-cross"]')?.checked ?? false;
      const answerEl = root.querySelector('[data-role="followup-answer"]');
      const statusEl = root.querySelector('[data-role="followup-status"]');
      followupPort?.disconnect();
      const port = chrome.runtime.connect({ name: "followup" });
      followupPort = port;
      if (answerEl) answerEl.textContent = "";
      const errorEl = root.querySelector('[data-role="followup-error"]');
      if (errorEl) {
        errorEl.style.display = "none";
        errorEl.textContent = "";
      }
      if (statusEl) statusEl.textContent = "\u51C6\u5907\u4E2D\u2026";
      setFollowupBusy(true);
      let finished = false;
      port.onMessage.addListener(
        (msg) => {
          if (msg?.type === "status") {
            if (statusEl) statusEl.textContent = msg.message ?? "";
            return;
          }
          if (msg?.type === "token") {
            if (answerEl) answerEl.textContent += msg.text ?? "";
            return;
          }
          if (msg?.type === "done") {
            finished = true;
            setFollowupBusy(false);
            if (statusEl) {
              const scope = msg.scope ? `\u68C0\u7D22 ${msg.scope.threads} \u4E2A\u5E16\u5B50 \xB7 ${msg.scope.floors} \u5C42` : "";
              const notes = msg.notes && msg.notes.length > 0 ? ` \xB7 ${msg.notes.join("\uFF1B")}` : "";
              statusEl.textContent = `${scope}${notes}`;
            }
            const floors = new Set((msg.citations ?? []).map((c) => c.floor));
            const full = msg.answer ?? answerEl?.textContent ?? "";
            if (answerEl) {
              answerEl.innerHTML = renderFollowupMarkdown(full, {
                floorLink: (floor) => floors.has(floor)
              });
            }
            void sendMsg({
              type: "followup:save",
              topicId: targetTopicId,
              q,
              a: full,
              citations: msg.citations ?? []
            }).catch(() => void 0);
            root.querySelector('[data-role="followup-cites"]')?.remove();
            if (msg.citations && msg.citations.length > 0 && answerEl) {
              const box = document.createElement("div");
              box.className = "da-followup-cites";
              box.dataset["role"] = "followup-cites";
              for (const c of msg.citations) {
                const chip = document.createElement("button");
                chip.className = "da-cite";
                chip.dataset["action"] = "cite";
                chip.dataset["floor"] = String(c.floor);
                chip.textContent = `#${c.floor}`;
                chip.title = c.excerpt;
                box.appendChild(chip);
              }
              answerEl.after(box);
            }
            return;
          }
          if (msg?.type === "error") {
            finished = true;
            setFollowupBusy(false);
            if (statusEl) statusEl.textContent = "\u8FFD\u95EE\u6CA1\u6709\u6267\u884C";
            const box = root.querySelector('[data-role="followup-error"]');
            if (box) {
              const reason = msg.error ?? "\u672A\u77E5\u9519\u8BEF";
              box.textContent = msg.canAnalyze ? `${reason}\u2014\u2014\u5148\u5206\u6790\u4E00\u6B21\uFF0C\u4E4B\u540E\u5C31\u80FD\u8FFD\u95EE\u3002` : reason;
              box.style.display = "";
            }
          }
        }
      );
      port.onDisconnect.addListener(() => {
        void chrome.runtime.lastError;
        followupPort = null;
        setFollowupBusy(false);
        if (!finished && statusEl?.textContent && !statusEl.textContent.startsWith("\u8FFD\u95EE\u5931\u8D25")) {
          statusEl.textContent = "\u8FFD\u95EE\u8FDE\u63A5\u5DF2\u65AD\u5F00";
        }
      });
      port.postMessage({
        action: "ask",
        topicId: targetTopicId,
        question: q,
        scope: cross ? "group" : "thread"
      });
    }
    function stopFollowup() {
      try {
        followupPort?.postMessage({ action: "cancel" });
      } catch {
      }
      followupPort?.disconnect();
      followupPort = null;
      setFollowupBusy(false);
    }
    const applyPanelThemeName = (theme) => {
      const valid = theme === "light" || theme === "dark" || theme === "mint" || theme === "sepia" || theme === "ocean" || theme === "night";
      if (!valid || root.dataset["theme"] === theme) return;
      root.dataset["theme"] = theme;
      root.classList.toggle("dark", theme === "dark" || theme === "night");
      syncDarkIcon();
    };
    try {
      const localTheme = window.localStorage?.getItem("da_theme_v1");
      if (localTheme) applyPanelThemeName(localTheme);
    } catch {
    }
    void chrome.storage.local.get(["da_theme_v1", "darkMode"]).then((r) => {
      const sharedTheme = typeof r["da_theme_v1"] === "string" ? r["da_theme_v1"] : "";
      if (sharedTheme === "light" || sharedTheme === "dark" || sharedTheme === "mint" || sharedTheme === "sepia" || sharedTheme === "ocean" || sharedTheme === "night") {
        applyPanelThemeName(sharedTheme);
        return;
      }
      const dark = r["darkMode"] === true;
      root.classList.toggle("dark", dark);
      syncDarkIcon();
      window.__daSetNativeDark?.(dark);
    });
    chrome.storage.onChanged?.addListener((changes, area) => {
      if (area !== "local") return;
      const nextTheme = changes["da_theme_v1"]?.newValue;
      if (typeof nextTheme === "string") {
        applyPanelThemeName(nextTheme);
        return;
      }
      if ("darkMode" in changes && !root.dataset["theme"]) {
        root.classList.toggle("dark", changes["darkMode"]?.newValue === true);
        syncDarkIcon();
      }
    });
    const THINKING_ORDER = ["off", "low", "high"];
    const THINKING_ICON = { off: "\u{1F4A4}", low: "\u{1F4A1}", high: "\u{1F9E0}" };
    let thinking = "off";
    function syncPanelConfig() {
      void chrome.runtime.sendMessage({ type: "config:get" }).then((res) => {
        if (disposed) return;
        const conf = res?.config;
        const cur = conf?.analysis?.thinking;
        if (cur && THINKING_ORDER.includes(cur)) thinking = cur;
        syncThinkingIcon();
        const nextFollowup = conf?.analysis?.followupEnabled !== false;
        const followupChanged = nextFollowup !== followupEnabled;
        followupEnabled = nextFollowup;
        if (followupChanged && state.status === "result") paint();
      }).catch(() => void 0);
    }
    syncPanelConfig();
    function syncThinkingIcon() {
      const btn = root.querySelector('[data-action="thinking"]');
      if (btn) btn.textContent = THINKING_ICON[thinking];
    }
    function cycleThinking() {
      const idx = THINKING_ORDER.indexOf(thinking);
      thinking = THINKING_ORDER[(idx + 1) % THINKING_ORDER.length] ?? "off";
      syncThinkingIcon();
      void chrome.runtime.sendMessage({ type: "config:set", patch: { analysis: { thinking } } }).then(() => showToast(`\u601D\u8003\u6863\u4F4D\uFF1A${thinking === "off" ? "\u5173\u95ED\uFF08\u6700\u7701\uFF09" : thinking === "low" ? "\u4F4E" : "\u9AD8\uFF08\u6700\u51C6\uFF09"}`)).catch(() => showToast("\u8BBE\u7F6E\u6CA1\u4FDD\u5B58\u6210\u529F"));
    }
    function syncDarkIcon() {
      const btn = root.querySelector('[data-action="dark"]');
      if (btn) btn.textContent = root.classList.contains("dark") ? "\u2600\uFE0F" : "\u{1F319}";
    }
    function toggleDark() {
      const next = !root.classList.contains("dark");
      root.classList.toggle("dark", next);
      syncDarkIcon();
      void chrome.storage.local.set({ darkMode: next });
      window.__DA_ANDROID__?.setDarkMode?.(next);
      window.__daSetNativeDark?.(next);
    }
    window.__daSyncPanelDark = (dark) => {
      root.classList.toggle("dark", dark);
      syncDarkIcon();
      void chrome.storage.local.set({ darkMode: dark });
    };
    window.__daSyncPanelTheme = (theme) => {
      applyPanelThemeName(theme);
    };
    function open() {
      panel?.classList.add("open");
      syncPanelConfig();
      setNativeOverlayLock("panel", true, minimize);
      if (mobile && triggerBtn) {
        triggerBtn.style.bottom = `${mobileButtonInset(viewportSize())}px`;
      }
      if (opts.mode === "topic" && !currentTopicPostDate) {
        const probed = extractTopicPostDate();
        if (probed) {
          currentTopicPostDate = probed;
          syncPanelTitle();
        }
      }
      applySavedSize();
      applySavedPos();
      refreshHistoryBadge();
    }
    function isPanelOpen() {
      return Boolean(panel?.classList.contains("open"));
    }
    function minimize() {
      panel?.classList.remove("open");
      setNativeOverlayLock("panel", false);
    }
    function openHistory() {
      openHistoryPanel({
        shadow,
        container: root,
        currentTopicId: topicId,
        toast: showToast,
        onDataChanged: () => refreshHistoryBadge(true),
        onEntryDeleted: (deletedId) => {
          const shownId = currentPayload ? currentPayload.url.match(/\/topic\/(\d+)/)?.[1] ?? "" : "";
          if (!shownId || shownId !== deletedId) return;
          currentPayload = null;
          state = { status: "idle" };
          if (isGroup) {
            batch?.destroy();
            batch = null;
            bodyOwnedByBatch = false;
            openBatch();
            const fresh = batch;
            void fresh?.refresh();
          }
          paint();
        },
        onOpen: (payload) => {
          if (bodyOwnedByBatch) {
            batch?.destroy();
            batch = null;
            bodyOwnedByBatch = false;
          }
          state = { status: "result", payload };
          currentPayload = payload;
          openedFromHistory = true;
          setShownTopic(topicIdOf(payload));
          paint();
          open();
        }
      });
    }
    function openDrawer(mode = "list") {
      openLexiconDrawer({
        shadow,
        container: root,
        groupName: isGroup ? currentGroupName() : opts.title,
        toast: showToast,
        initialMode: mode,
        resolveGroup: async () => {
          if (isGroup && groupId) return { groupId, groupName: currentGroupName() };
          try {
            const info = await chrome.runtime.sendMessage({
              type: "topic:group",
              topicId
            });
            if (info?.ok && info.groupId) {
              return { groupId: info.groupId, groupName: info.groupName || opts.title };
            }
          } catch {
          }
          const domGroup = findGroupFromTopicDom(document);
          if (!domGroup?.groupId) throw new Error("\u62FF\u4E0D\u5230\u5C0F\u7EC4\u4FE1\u606F\uFF08\u9875\u9762\u91CC\u4E5F\u6CA1\u627E\u5230\u5C0F\u7EC4\u94FE\u63A5\uFF09");
          return { groupId: domGroup.groupId, groupName: domGroup.groupName || opts.title };
        }
      });
    }
    function openBatch() {
      if (!body) return;
      if (!batch) {
        bodyOwnedByBatch = true;
        batch = createBatchPanel({
          container: body,
          toast: showToast,
          onOpenHistory: () => openHistory()
        });
      }
    }
    function triggerLabel() {
      if (!triggerBtn) return;
      const groupLabel = isGroup ? "\u{1F3B5} \u6279\u91CF\u5206\u6790" : "\u{1F916} AI \u5206\u6790";
      const batchSnap = batchStateFromWatcher;
      const batchActive = isGroup && batchSnap && (batchSnap.phase === "running" || batchSnap.phase === "paused");
      if (batchActive && batchSnap) {
        const total = batchSnap.items.length;
        const finished = batchSnap.doneCount + batchSnap.failedCount + batchSnap.skippedCount;
        triggerBtn.textContent = batchSnap.phase === "paused" ? "\u23F8\uFE0F \u6279\u91CF\u5DF2\u6682\u505C" : `\u23F3 \u6279\u91CF ${finished}/${total}`;
        triggerBtn.classList.add("busy");
        triggerBtn.classList.remove("error");
        return;
      }
      triggerBtn.classList.toggle("busy", state.status === "running");
      triggerBtn.classList.toggle("error", state.status === "error");
      if (state.status === "running") {
        triggerBtn.textContent = state.paused ? "\u23F8\uFE0F \u5DF2\u6682\u505C" : `\u23F3 ${Math.max(1, Math.round(state.stage.percent ?? 5))}%`;
        return;
      }
      if (state.status === "result") triggerBtn.textContent = "\u2705 \u770B\u7ED3\u679C";
      else if (state.status === "error") triggerBtn.textContent = "\u26A0\uFE0F \u91CD\u8BD5";
      else triggerBtn.textContent = groupLabel;
    }
    let lexHintLoaded = false;
    let lexHintLoading = false;
    function groupForLexicon() {
      if (isGroup && groupId) return { groupId, groupName: currentGroupName() };
      return findGroupFromTopicDom(document);
    }
    async function refreshLexiconHint() {
      if (lexHintLoaded || lexHintLoading) return;
      lexHintLoading = true;
      try {
        const hint = root.querySelector('[data-role="lex-count"]');
        let group = null;
        if (topicId) {
          try {
            const resolved = await sendMsg({
              type: "topic:group",
              topicId
            });
            if (resolved.postDate && !currentTopicPostDate) {
              currentTopicPostDate = normalizePostDate(resolved.postDate);
              syncPanelTitle();
            }
            if (resolved.groupId) {
              group = { groupId: resolved.groupId, groupName: resolved.groupName ?? "" };
            }
          } catch {
          }
        }
        group ??= groupForLexicon();
        if (group) {
          const lex = await sendMsg({
            type: "lexicon:get",
            groupId: group.groupId,
            ...group.groupName ? { groupName: group.groupName } : {}
          });
          const count = lex.lexicon.entries.filter((entry) => entry.status === "confirmed" && !entry.archived).length;
          if (hint) {
            hint.textContent = count > 0 ? `\u672C\u7EC4\u8BCD\u5178 ${count} \u6761` : "\u672C\u7EC4\u8BCD\u5178 0 \u6761 \xB7 \u70B9\u5F00\u53EF\u8F7D\u5165\u9884\u8BBE";
          }
        } else {
          const lex = await sendMsg({
            type: "lexicon:list"
          });
          const list = lex.groups ?? [];
          const total = list.reduce((sum, g) => sum + g.confirmed + g.suggested, 0);
          if (hint) hint.textContent = total > 0 ? `${list.length} \u4E2A\u7EC4\u3001\u5171 ${total} \u6761` : "\u8FD8\u6CA1\u6709\u8BB0\u5F55";
        }
        lexHintLoaded = Boolean(hint);
      } catch {
      } finally {
        lexHintLoading = false;
      }
    }
    function syncPanelTitle() {
      const titleEl = root.querySelector('[data-role="title"]');
      if (!titleEl) return;
      const textEl = root.querySelector('[data-role="title-text"]');
      const dateEl = root.querySelector('[data-role="title-date"]');
      const rawTitle = state.status === "result" && state.payload.title.trim() ? state.payload.title.trim() : opts.title;
      const isTopicView = opts.mode === "topic" || state.status === "result";
      const nextTitle = isTopicView ? stripCategoryPrefix(rawTitle) : rawTitle;
      const nextDate = state.status === "result" ? normalizePostDate(state.payload.postDate) || (opts.mode === "topic" ? currentTopicPostDate : "") : opts.mode === "topic" ? currentTopicPostDate : "";
      if (textEl) textEl.textContent = nextTitle;
      else titleEl.textContent = nextTitle;
      if (dateEl) {
        dateEl.textContent = nextDate;
        dateEl.hidden = !nextDate;
      }
      titleEl.title = nextDate ? `${nextTitle} \xB7 ${nextDate}` : nextTitle;
    }
    function paint() {
      syncPanelTitle();
      if (!body) return;
      const backBtn = root.querySelector('[data-role="history-back"]');
      if (backBtn) backBtn.hidden = !(openedFromHistory && state.status === "result");
      if (!bodyOwnedByBatch) {
        const view = state.status === "result" ? { ...state, payload: { ...state.payload, followupEnabled } } : state;
        body.innerHTML = renderBody(view);
        const breatheBtn = body.querySelector('[data-role="followup-toggle"]');
        if (breatheBtn) startBreathe(breatheBtn);
      }
      if (state.status === "idle" && !bodyOwnedByBatch && !lexHintLoaded) void refreshLexiconHint();
      if (state.status === "result") {
        currentPayload = state.payload;
        refreshHistoryBadge();
      }
      triggerLabel();
    }
    async function applyTask(snap) {
      if (disposed) return;
      if (isActive(snap)) {
        if (!snap) return;
        if (bodyOwnedByBatch) return;
        state = {
          status: "running",
          taskId: snap.id,
          paused: snap.state === "paused",
          stage: {
            stage: snap.stage === "queued" ? "fetch-topic" : snap.stage,
            message: snap.message,
            percent: snap.percent
          },
          trail: snap.trail.slice(),
          detached: true
        };
        paint();
        return;
      }
      if (snap.state === "done") {
        const payload = snap.payload ?? await payloadFromHistory(snap.topicId).then((p) => p ?? void 0);
        if (payload) {
          state = { status: "result", payload };
          paint();
          return;
        }
        state = { status: "error", message: "\u5206\u6790\u5B8C\u6210\u4E86\uFF0C\u4F46\u7ED3\u679C\u6CA1\u8BFB\u51FA\u6765\uFF08\u5386\u53F2\u53EF\u80FD\u88AB\u6E05\u7406\uFF09\u3002\u70B9\u91CD\u8BD5\u53EF\u4EE5\u518D\u8DD1\u4E00\u6B21\u3002", canRetry: true };
        paint();
        return;
      }
      if (snap.state === "cancelled") {
        state = { status: "error", message: "\u5206\u6790\u5DF2\u4E2D\u6B62\u3002", canRetry: true };
        paint();
        return;
      }
      if (snap.state === "interrupted") {
        state = { status: "error", message: snap.message || "\u4EFB\u52A1\u88AB\u6D4F\u89C8\u5668\u56DE\u6536\u4E86\uFF0C\u70B9\u91CD\u8BD5\u53EF\u4EE5\u518D\u8DD1\u4E00\u6B21\u3002", canRetry: true };
        paint();
        return;
      }
      if (snap.state === "error") {
        state = { status: "error", message: snap.error ?? snap.message ?? "\u5206\u6790\u5931\u8D25", canRetry: true };
        paint();
      }
    }
    async function startAnalysis() {
      openedFromHistory = false;
      if (isGroup) {
        openBatch();
        open();
        return;
      }
      trail = [];
      state = {
        status: "running",
        paused: false,
        stage: { stage: "fetch-topic", message: "\u5DF2\u63D0\u4EA4\uFF0C\u7B49\u5F85\u540E\u53F0\u5F00\u59CB\u2026", percent: 2 },
        trail,
        detached: true
      };
      paint();
      open();
      try {
        const res = await sendMsg({
          type: "task:start",
          topicId,
          url: opts.url,
          title: opts.title
        });
        if (res.task) await applyTask(res.task);
      } catch (err) {
        state = {
          status: "error",
          message: err instanceof Error ? err.message : String(err),
          canRetry: true
        };
        paint();
      }
    }
    async function peekHistory() {
      try {
        const peek = await chrome.runtime.sendMessage({
          type: "history:peek",
          topicId
        });
        if (peek?.ok && peek.exists) {
          state = {
            status: "prompt-history",
            peek: { total: peek.total, analyzedAt: peek.analyzedAt, title: peek.title }
          };
          paint();
          return true;
        }
      } catch {
      }
      return false;
    }
    async function askHistory() {
      const has = await peekHistory();
      if (!has) await startAnalysis();
    }
    const tourScope = isGroup ? "group" : "topic";
    function openPageTour() {
      openTour({
        scope: tourScope,
        steps: tourFor(tourScope),
        mount: root,
        queryRoot: root,
        dark: root.classList.contains("dark"),
        onClose: () => {
          void markTourSeen(tourScope);
        }
      });
    }
    let tutorialChecked = false;
    function maybeAutoTour() {
      if (tutorialChecked) return;
      tutorialChecked = true;
      void hasSeenTour(tourScope).then((seen) => {
        if (seen || disposed) return;
        setTimeout(() => {
          if (!disposed && isPanelOpen()) openPageTour();
        }, 260);
      });
    }
    function openFromButton() {
      open();
      maybeAutoTour();
      open();
      if (isGroup) {
        openBatch();
        return;
      }
      if (state.status === "idle") void peekHistory().then(() => paint());
    }
    async function restore() {
      if (isGroup) {
        openBatch();
        const snap = batchStateFromWatcher;
        if (snap) batch?.apply(snap);
        return;
      }
      try {
        const res = await sendMsg({ type: "task:state", topicId });
        if (res.task) {
          await applyTask(res.task);
          return;
        }
        const payload = await payloadFromHistory(topicId);
        if (payload) {
          state = { status: "result", payload };
          paint();
        }
      } catch {
      }
    }
    let batchStateFromWatcher = null;
    function onBatchUpdate(snap) {
      batchStateFromWatcher = snap;
      batch?.apply(snap);
      triggerLabel();
    }
    watcher = createTaskWatcher({
      topicId: isGroup ? void 0 : topicId,
      groupId: isGroup ? groupId : void 0,
      onTask: (snap) => void applyTask(snap),
      onBatch: onBatchUpdate,
      onReconnect: () => {
        void restore();
      }
    });
    const onClick = (ev) => {
      const target = ev.target?.closest("[data-action]");
      if (!target) return;
      const action = target.dataset["action"];
      switch (action) {
        case "toggle":
          if (isPanelOpen()) minimize();
          else openFromButton();
          break;
        case "start":
          void startAnalysis();
          break;
        case "lexicon":
          openDrawer("list");
          break;
        case "export-corpus":
          openDrawer("harvest");
          break;
        case "history":
          openHistory();
          break;
        case "history-back":
          openHistory();
          break;
        case "thinking":
          cycleThinking();
          break;
        case "dark":
          toggleDark();
          break;
        case "minimize":
          minimize();
          break;
        case "close":
          if (state.status === "running") minimize();
          else minimize();
          break;
        case "again":
          void startAnalysis();
          break;
        case "pause":
          if (state.status === "running" && state.taskId) {
            void sendMsg({ type: "task:pause", id: state.taskId }).then(
              () => void 0,
              (err) => showToast(err instanceof Error ? err.message : String(err))
            );
          }
          break;
        case "resume":
          if (state.status === "running" && state.taskId) {
            void sendMsg({ type: "task:resume", id: state.taskId }).then(
              () => void 0,
              (err) => showToast(err instanceof Error ? err.message : String(err))
            );
          }
          break;
        case "cancel":
          if (state.status === "running" && state.taskId) {
            void sendMsg({ type: "task:cancel", id: state.taskId }).then(
              () => showToast("\u5DF2\u4E2D\u6B62"),
              (err) => showToast(err instanceof Error ? err.message : String(err))
            );
          }
          break;
        case "cite": {
          const id = target.dataset["id"];
          const floor = target.dataset["floor"];
          if (id) showCitation(id);
          else if (floor) showCitation(`#floor:${floor}`);
          break;
        }
        case "close-cite":
          closeCitation();
          break;
        case "view-last":
          void viewLast();
          break;
        case "open-options":
          void chrome.runtime.openOptionsPage();
          break;
        case "tutorial":
          openPageTour();
          break;
        case "open-onboarding":
          void sendMsg({ type: "options:open", hash: "tutorial" });
          break;
        case "copy": {
          if (currentPayload) void copyText(renderPlainText(currentPayload));
          break;
        }
        case "copy-md": {
          if (currentPayload) void copyText(resultToMarkdown(currentPayload));
          break;
        }
        case "edit": {
          if (currentPayload) {
            state = { status: "result", payload: currentPayload, editing: true };
            paint();
          }
          break;
        }
        case "edit-cancel": {
          if (currentPayload) {
            state = { status: "result", payload: currentPayload };
            paint();
          }
          break;
        }
        case "restore-topics": {
          void restoreHiddenTopics();
          break;
        }
        case "share-card":
          void shareCard();
          break;
        case "edit-save":
          void saveEdit();
          break;
        case "edit-undo":
          void undoEdit();
          break;
        case "digest":
          openDigest();
          break;
        case "followup-toggle": {
          target.classList.remove("breathe");
          breathePending = false;
          window.clearTimeout(breatheTimer);
          const bar = root.querySelector('[data-role="followup"]');
          if (bar) {
            bar.classList.toggle("open");
            if (bar.classList.contains("open")) {
              root.querySelector('[data-role="followup-q"]')?.focus();
            }
          }
          break;
        }
        case "followup-send":
          askFollowup();
          break;
        case "followup-stop":
          stopFollowup();
          break;
      }
    };
    shadow.addEventListener("click", onClick);
    shadow.addEventListener(
      "click",
      (ev) => {
        const target = ev.target;
        if (target.dataset?.["role"] !== "citation-card") return;
        ev.stopPropagation();
        closeCitation();
      },
      true
    );
    function findByFloor(token) {
      const floor = Number(token.replace("#floor:", ""));
      if (!Number.isFinite(floor)) return null;
      const hit = currentPayload?.citations.find((c) => c.floor === floor);
      if (hit) return hit;
      const excerpt = root.querySelector(`[data-floor="${floor}"]`)?.getAttribute("title") ?? "";
      if (!excerpt) return null;
      return { id: `floor-${floor}`, floor, authorName: "", text: excerpt };
    }
    function positionCiteCard() {
      const card = root.querySelector('[data-role="cite-card"]');
      const backdrop = root.querySelector('[data-role="citation-card"]');
      if (!card || !backdrop) return;
      if (mobile) {
        card.style.left = "";
        card.style.top = "";
        card.style.width = "";
        card.style.height = "";
        backdrop.classList.add("inside");
        return;
      }
      if (!panel) return;
      const rect = panel.getBoundingClientRect();
      const layout = layoutCiteCard({
        panel: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
        viewport: viewportSize(),
        cardWidth: 360
      });
      card.style.left = `${Math.round(layout.left)}px`;
      card.style.top = `${Math.round(layout.top)}px`;
      card.style.width = `${Math.round(layout.width)}px`;
      card.style.height = `${Math.round(layout.height)}px`;
      backdrop.classList.toggle("inside", layout.side === "inside");
    }
    function closeCitation() {
      root.querySelector('[data-role="citation-card"]')?.remove();
      setNativeOverlayLock("cite", false);
    }
    function showCitation(id) {
      const payload = currentPayload;
      if (!payload) return;
      const ref = payload.citations.find((c) => c.id === id) ?? findByFloor(id);
      if (!ref) {
        showToast("\u8FD9\u4E00\u5C42\u7684\u539F\u6587\u4E0D\u5728\u5FEB\u7167\u91CC\uFF08\u91CD\u65B0\u5206\u6790\u4E00\u6B21\u5C31\u4F1A\u6709\uFF09");
        return;
      }
      closeCitation();
      root.insertAdjacentHTML("beforeend", renderCitationCard(ref, opts.url));
      positionCiteCard();
      setNativeOverlayLock("cite", true, closeCitation);
    }
    async function viewLast() {
      const payload = await payloadFromHistory(topicId);
      if (!payload) {
        state = { status: "error", message: "\u6CA1\u6709\u627E\u5230\u5386\u53F2\u8BB0\u5F55", canRetry: true };
        paint();
        return;
      }
      state = { status: "result", payload };
      paint();
    }
    const onKey = (ev) => {
      if (ev.key !== "Escape") return;
      if (root.querySelector('[data-role="citation-card"]')) {
        closeCitation();
        ev.stopPropagation();
        return;
      }
      if (isPanelOpen()) {
        minimize();
        ev.stopPropagation();
      }
    };
    shadow.addEventListener("keydown", onKey);
    document.addEventListener("keydown", onKey, true);
    const onDocClick = (ev) => {
      if (!isPanelOpen()) return;
      const path = ev.composedPath();
      if (path.includes(host)) return;
      minimize();
    };
    document.addEventListener("click", onDocClick, true);
    let dragX = 0;
    let dragY = 0;
    let dragging = false;
    let hasDragged = false;
    const head = root.querySelector(".da-head");
    let touchStart = { x: 0, y: 0, at: 0 };
    const onPointerDown = (ev) => {
      if (mobile) {
        touchStart = { x: ev.clientX, y: ev.clientY, at: Date.now() };
        return;
      }
      if (ev.target.closest("[data-action]")) return;
      dragging = true;
      hasDragged = false;
      const rect = panel?.getBoundingClientRect();
      dragX = ev.clientX - (rect?.left ?? 0);
      dragY = ev.clientY - (rect?.top ?? 0);
      head?.setPointerCapture?.(ev.pointerId);
    };
    const onPointerMove = (ev) => {
      if (mobile) return;
      if (!dragging || !panel) return;
      hasDragged = true;
      const raw = { left: ev.clientX - dragX, top: ev.clientY - dragY };
      const size = panelSize();
      applyInlinePos(size ? clampPanelPos(raw, size, viewportSize()) : raw);
    };
    const onPointerUp = (ev) => {
      if (mobile) {
        const dx = ev.clientX - touchStart.x;
        const dy = ev.clientY - touchStart.y;
        const fresh = touchStart.at > 0 && Date.now() - touchStart.at < 1500;
        if (fresh && isSwipeDownDismiss({ startX: touchStart.x, startY: touchStart.y, endX: ev.clientX, endY: ev.clientY })) {
          minimize();
        } else if (exceedsTouchSlop(dx, dy)) {
        }
        touchStart = { x: 0, y: 0, at: 0 };
        return;
      }
      const wasDragging = dragging;
      dragging = false;
      head?.releasePointerCapture?.(ev.pointerId);
      if (wasDragging && hasDragged) savePosRatio();
    };
    head?.addEventListener("pointerdown", onPointerDown);
    head?.addEventListener("pointermove", onPointerMove);
    head?.addEventListener("pointerup", onPointerUp);
    head?.addEventListener("pointercancel", () => {
      touchStart = { x: 0, y: 0, at: 0 };
    });
    head?.addEventListener("dblclick", (ev) => {
      if (ev.target.closest("[data-action]")) return;
      resetPos();
      showToast("\u9762\u677F\u4F4D\u7F6E\u5DF2\u590D\u4F4D");
    });
    let resizeTimer = 0;
    const onWindowResize = () => {
      syncMobileMode();
      positionCiteCard();
      clampSizeIntoView();
      const moved = clampIntoView();
      if (!moved) return;
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => savePosRatio(), 250);
    };
    window.addEventListener("resize", onWindowResize);
    window.visualViewport?.addEventListener("resize", onWindowResize);
    window.visualViewport?.addEventListener("scroll", onWindowResize);
    const resizeHandle = root.querySelector('[data-role="resize"]');
    let resizing = false;
    let resizeStart = { x: 0, y: 0, width: 0, height: 0 };
    const onResizeDown = (ev) => {
      if (!panel) return;
      ev.stopPropagation();
      const size = currentPanelSize() ?? { width: 440, height: 300 };
      resizing = true;
      resizeStart = { x: ev.clientX, y: ev.clientY, width: size.width, height: size.height };
      resizeHandle?.setPointerCapture?.(ev.pointerId);
    };
    const onResizeMove = (ev) => {
      if (!resizing || !panel) return;
      const next = clampPanelSize(
        {
          width: resizeStart.width + (ev.clientX - resizeStart.x),
          height: resizeStart.height + (ev.clientY - resizeStart.y)
        },
        viewportSize()
      );
      panel.style.width = `${next.width}px`;
      panel.style.height = `${next.height}px`;
      panel.style.maxHeight = "none";
      clampIntoView();
    };
    const onResizeUp = (ev) => {
      if (!resizing) return;
      resizing = false;
      resizeHandle?.releasePointerCapture?.(ev.pointerId);
      savePanelSize();
      savePosRatio();
    };
    resizeHandle?.addEventListener("pointerdown", onResizeDown);
    resizeHandle?.addEventListener("pointermove", onResizeMove);
    resizeHandle?.addEventListener("pointerup", onResizeUp);
    const resizeObserver = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => {
      if (dragging) return;
      clampIntoView();
    });
    if (resizeObserver && panel) resizeObserver.observe(panel);
    paint();
    refreshHistoryBadge(true);
    return {
      trigger: () => {
        if (isGroup) {
          open();
          openBatch();
          if (batchStateFromWatcher && (batchStateFromWatcher.phase === "running" || batchStateFromWatcher.phase === "paused")) {
            batch?.apply(batchStateFromWatcher);
          }
          void batch?.sync();
          return;
        }
        if (state.status === "idle") {
          open();
          void askHistory();
        } else if (state.status === "prompt-history") {
          open();
        } else if (state.status === "result" || state.status === "error") {
          open();
        } else {
          open();
        }
      },
      open: (target) => {
        open();
        if (target === "history") openHistory();
        else if (target === "batch") {
          if (isGroup) {
            openBatch();
            if (batchStateFromWatcher && (batchStateFromWatcher.phase === "running" || batchStateFromWatcher.phase === "paused")) {
              batch?.apply(batchStateFromWatcher);
            }
            void batch?.sync();
          }
        } else if (target === "lexicon") openDrawer("list");
        else if (state.status === "idle" && !isGroup) void peekHistory().then(() => paint());
      },
      toast: (message) => showToast(message),
      destroy: () => {
        disposed = true;
        setNativeOverlayLock("panel", false);
        setNativeOverlayLock("cite", false);
        document.removeEventListener("keydown", onKey, true);
        document.removeEventListener("click", onDocClick, true);
        window.removeEventListener("resize", onWindowResize);
        window.visualViewport?.removeEventListener("resize", onWindowResize);
        window.visualViewport?.removeEventListener("scroll", onWindowResize);
        window.clearTimeout(resizeTimer);
        resizeObserver?.disconnect();
        followupPort?.disconnect();
        digestDrawer?.close();
        watcher?.close();
        batch?.destroy();
        host.remove();
      }
    };
  }

  // src/app/native-ui/third-party-links.ts
  var PROMPT_ROLE = "third-party-link";
  function openInDefaultBrowser(url) {
    const bridge = window.__DA_ANDROID__;
    if (bridge?.openExternal) {
      try {
        bridge.openExternal(url);
        return;
      } catch {
      }
    }
    try {
      window.open(url, "_blank", "noopener,noreferrer");
    } catch {
    }
  }
  function isDoubanHost(host) {
    return host === "douban.com" || host.endsWith(".douban.com");
  }
  function unwrapDoubanExternal(href) {
    try {
      const u = new URL(href, typeof location !== "undefined" ? location.href : "https://www.douban.com/");
      if (!isDoubanHost(u.host.toLowerCase())) return null;
      const path = u.pathname.toLowerCase();
      const redirector = path.startsWith("/link2") || path.startsWith("/link/") || path.startsWith("/j/url") || path.startsWith("/redirect");
      if (!redirector) return null;
      const raw = u.searchParams.get("url") ?? u.searchParams.get("target") ?? u.searchParams.get("to");
      if (!raw) return null;
      let target = raw;
      try {
        target = decodeURIComponent(raw);
      } catch {
      }
      target = target.trim();
      if (!/^https?:\/\//i.test(target)) return null;
      const inner = new URL(target);
      if (isDoubanHost(inner.host.toLowerCase())) return null;
      return target;
    } catch {
      return null;
    }
  }
  function hostOf(url) {
    try {
      return new URL(url).host;
    } catch {
      return url;
    }
  }
  function showThirdPartyPrompt(url) {
    document.querySelector(`[data-da="${PROMPT_ROLE}"]`)?.remove();
    return new Promise((resolve) => {
      const backdrop = document.createElement("div");
      backdrop.dataset["da"] = PROMPT_ROLE;
      backdrop.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.42);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;font:14px/1.5 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif';
      backdrop.innerHTML = `
      <div role="dialog" aria-modal="true" style="
        width:100%;max-width:360px;background:#fff;color:#1f2328;border-radius:14px;
        box-shadow:0 16px 48px rgba(0,0,0,.32);padding:16px;box-sizing:border-box">
        <div style="font-weight:700;font-size:15px;margin-bottom:6px">\u63A2\u6D4B\u5230\u7B2C\u4E09\u65B9\u94FE\u63A5</div>
        <div style="color:#6b7770;font-size:12.5px;word-break:break-all;margin-bottom:14px">${hostOf(url)}</div>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button data-act="cancel" style="
            flex:0 0 auto;padding:9px 16px;border-radius:9px;border:1px solid #e3e6ea;
            background:transparent;color:#6b7770;font:600 13px/1 system-ui,sans-serif">\u53D6\u6D88</button>
          <button data-act="open" style="
            flex:0 0 auto;padding:9px 16px;border-radius:9px;border:1px solid #00b51d;
            background:#00b51d;color:#fff;font:700 13px/1 system-ui,sans-serif">\u7528\u6D4F\u89C8\u5668\u6253\u5F00</button>
        </div>
      </div>`;
      const dark = document.documentElement.classList.contains("da-app-dark");
      const card = backdrop.firstElementChild;
      if (card && dark) {
        card.style.background = "#1b1f24";
        card.style.color = "#e6e8eb";
        const sub = card.children[1];
        if (sub) sub.style.color = "#9aa4af";
      }
      const finish = (ok) => {
        backdrop.remove();
        document.removeEventListener("keydown", onKey, true);
        resolve(ok);
      };
      const onKey = (ev) => {
        const key = ev.key;
        if (key === "Escape") {
          ev.stopPropagation();
          finish(false);
        }
      };
      backdrop.addEventListener("click", (ev) => {
        const target = ev.target;
        if (target === backdrop) {
          finish(false);
          return;
        }
        const act = target.closest("[data-act]")?.dataset["act"];
        if (act === "cancel") finish(false);
        else if (act === "open") finish(true);
      });
      document.addEventListener("keydown", onKey, true);
      (document.body || document.documentElement).appendChild(backdrop);
    });
  }
  function installThirdPartyLinkPrompt() {
    const win = window;
    if (win.__daThirdPartyLink) return;
    win.__daThirdPartyLink = (url) => {
      const target = (url ?? "").trim();
      if (!/^https?:\/\//i.test(target)) return;
      void showThirdPartyPrompt(target).then((ok) => {
        if (ok) openInDefaultBrowser(target);
      });
    };
  }
  function installThirdPartyLinkInterceptor() {
    const win = window;
    if (win.__daThirdPartyIntercepted) return;
    win.__daThirdPartyIntercepted = true;
    document.addEventListener(
      "click",
      (ev) => {
        if (ev.defaultPrevented) return;
        const targetEl = ev.target;
        if (!targetEl) return;
        if (targetEl.closest("#douban-ai-analyzer-host, #da-native-root, #da-quick-nav-host")) return;
        const link = targetEl.closest("a[href]");
        if (!link) return;
        const href = link.getAttribute("href") ?? "";
        if (!/^https?:\/\//i.test(href)) return;
        const unwrapped = unwrapDoubanExternal(href);
        const target = unwrapped ?? href;
        if (!unwrapped) {
          try {
            if (isDoubanHost(new URL(href).host.toLowerCase())) return;
          } catch {
            return;
          }
        }
        ev.preventDefault();
        ev.stopPropagation();
        void showThirdPartyPrompt(target).then((ok) => {
          if (ok) openInDefaultBrowser(target);
        });
      },
      true
    );
  }

  // src/content.ts
  var TOPIC_RE = /douban\.com\/group\/topic\/(\d+)/;
  function currentPage() {
    const href = window.location.href;
    const topic = href.match(TOPIC_RE);
    if (topic?.[1]) {
      return { mode: "topic", topicId: topic[1], url: `https://www.douban.com/group/topic/${topic[1]}/` };
    }
    if (/douban\.com\/group\//i.test(href) && matchGroupSlug(href)) {
      return { mode: "group", url: href };
    }
    return null;
  }
  function pageTitle() {
    const raw = document.title.replace(/\s*\(豆瓣\)\s*$/, "").trim();
    return raw || "\u8C46\u74E3\u8BDD\u9898";
  }
  var handle = null;
  var mountedFor = "";
  function ensureMounted() {
    const page = currentPage();
    if (!page) {
      handle?.destroy();
      handle = null;
      mountedFor = "";
      return;
    }
    const key = page.mode === "topic" ? `topic:${page.topicId}` : `group:${window.location.pathname}`;
    if (handle && mountedFor === key) return;
    handle?.destroy();
    handle = mountPanel({
      mode: page.mode,
      topicId: page.mode === "topic" ? page.topicId : void 0,
      url: page.url,
      title: pageTitle(),
      postDate: page.mode === "topic" ? extractTopicPostDate() : ""
    });
    mountedFor = key;
  }
  ensureMounted();
  installBackHandler();
  if (typeof window.__DA_ANDROID__ === "undefined") {
    installThirdPartyLinkPrompt();
    installThirdPartyLinkInterceptor();
  }
  window.__daOpenPanel = (tab = "panel") => {
    ensureMounted();
    handle?.open(tab);
  };
  window.__daTriggerAnalysis = () => {
    ensureMounted();
    handle?.trigger();
  };
  var observer = new MutationObserver(() => {
    if (!document.getElementById("douban-ai-analyzer-host")) ensureMounted();
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
  var lastHref = window.location.href;
  window.setInterval(() => {
    if (window.location.href === lastHref) return;
    lastHref = window.location.href;
    ensureMounted();
  }, 1500);
  async function resolveSelectionGroup() {
    const page = currentPage();
    if (!page) return null;
    if (page.mode === "group") {
      const groupId = currentGroupId();
      return groupId ? { groupId, groupName: currentGroupName() } : null;
    }
    try {
      const res = await sendMsg({
        type: "topic:group",
        topicId: page.topicId
      });
      const groupId = res?.groupId ?? "";
      return groupId ? { groupId, groupName: res?.groupName ?? "" } : null;
    } catch {
      return null;
    }
  }
  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === "trigger-analysis") {
      ensureMounted();
      handle?.trigger();
      sendResponse({ ok: true });
      return;
    }
    if (msg?.type === "da:selection-add") {
      const text = String(msg.text ?? "").trim().slice(0, 20);
      if (!text) {
        sendResponse({ ok: false, error: "\u6CA1\u6709\u9009\u4E2D\u6587\u5B57" });
        return;
      }
      void (async () => {
        ensureMounted();
        const group = await resolveSelectionGroup();
        if (!group) {
          handle?.toast("\u52A0\u5165\u8BCD\u5178\u5931\u8D25\uFF1A\u53EA\u5728\u5C0F\u7EC4\u9875\u6216\u8BDD\u9898\u9875\u53EF\u7528");
          sendResponse({ ok: false, error: "not a group page" });
          return;
        }
        try {
          await sendMsg({
            type: "lexicon:add",
            groupId: group.groupId,
            groupName: group.groupName,
            canonical: text,
            aliases: []
          });
          handle?.toast(`\u5DF2\u52A0\u5165\u672C\u7EC4\u8BCD\u5178\uFF1A${text}`);
          sendResponse({ ok: true });
        } catch (err) {
          const reason = err instanceof Error ? err.message : String(err);
          handle?.toast(`\u52A0\u5165\u8BCD\u5178\u5931\u8D25\uFF1A${reason}`);
          sendResponse({ ok: false, error: reason });
        }
      })();
      return true;
    }
    const openTarget = msg?.type === "panel:open" ? msg.target ?? "panel" : null;
    if (openTarget) {
      ensureMounted();
      handle?.open(openTarget);
      sendResponse({ ok: true });
      return;
    }
    if (msg?.type === "douban:fetch" && msg.url) {
      void (async () => {
        try {
          const resp = await fetch(msg.url, {
            credentials: "include",
            signal: AbortSignal.timeout(3e4)
          });
          sendResponse({ ok: true, status: resp.status, body: await resp.text() });
        } catch (err) {
          sendResponse({ ok: false, error: err instanceof Error ? err.message : String(err) });
        }
      })();
      return true;
    }
  });
})();
