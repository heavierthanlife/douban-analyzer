"use strict";(()=>{var Qe=`:host {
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
`;function tn(t,e){if(e<=0)return"";let n=[...t];return n.length<=e?t:n.slice(0,Math.max(1,e-1)).join("")+"\u2026"}function p(t){return t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}var en="__daOverlayLocks",nn="__daOverlayClosers",an="__daBack";function on(t){let e=t[en]??(t[en]=new Set),n=t[nn]??(t[nn]=new Map);return{keys:e,closers:n}}function Ka(t,e){try{t.__DA_ANDROID__?.setOverlayOpen?.(e.size>0)}catch{}}function Q(t,e,n){let o=window,{keys:s,closers:r}=on(o);e?(s.add(t),r.delete(t),r.set(t,n)):(s.delete(t),r.delete(t)),Ka(o,s)}function Ua(){let t=window,{closers:e}=on(t),n=[...e.entries()].reverse();for(let[o,s]of n)if(s){try{s()}catch{}return Q(o,!1),!0}return!1}function sn(){let t=window;t[an]||(t[an]=()=>Ua())}var Ya=2,Ja=72,Va=24,Xa=36,Za=12,Qa=3,to=new Set(["\u{1F602}","\u{1F923}","\u{1F605}","\u{1F62D}","\u{1F97A}","\u{1FAE0}","\u{1F914}","\u{1F921}","\u{1F6AC}","\u{1F349}","\u{1F642}","\u{1F60A}","\u{1F60D}","\u{1F621}","\u{1F44D}","\u2764","\u{1F525}","\u2728","\u{1F389}","\u{1F480}","\u{1F979}","\u{1F62E}","\u{1F634}","\u{1F644}","\u{1F611}","\u{1F636}","\u{1FAE1}","\u{1F92A}"]),eo=new RegExp("^\\p{Extended_Pictographic}\\uFE0F?$","u");function Xt(t){return eo.test(t)}var no=2,ao=new Set("\u7684\u4E86\u662F\u4E0D\u4E5F\u90FD\u5F88\u5C31\u8FD8\u5728\u6709\u6211\u4F60\u4ED6\u5979\u5B83\u8FD9\u90A3\u4E48\u5417\u5427\u554A\u5440\u5462\u7740\u8FC7\u628A\u88AB\u7ED9\u8BA9\u4ECE\u5230\u548C\u4E0E\u6216\u4F46\u800C\u4E14\u53EA\u53C8\u518D\u624D\u5DF2\u7ECF\u5982\u679C\u56E0\u4E3A\u6240\u4EE5\u7136\u800C\u4E8E\u662F\u5374\u5012\u7ADF\u7136\u5C45\u7136\u51E0\u4E4E\u5DEE\u4E0D\u591A\u591A\u5C11\u4E0A\u4E0B\u91CC\u5916\u524D\u540E\u4E2D\u95F4\u4E00\u4E2A\u4E9B\u70B9\u6837\u79CD\u6B21\u70B9\u513F\u5417\u561B\u5462".split("")),oo=new Set(["\u5237\u5230","\u770B\u4E86","\u770B\u5230","\u542C\u7684","\u89C9\u5F97","\u611F\u89C9","\u77E5\u9053","\u95EE\u9898","\u7C89\u4E1D","\u6709\u4EBA","\u51FA\u6765","\u8D77\u6765","\u4E0B\u6765","\u4E0A\u6765","\u8FC7\u6765","\u56DE\u6765","https","http","www","com","html","repo","\u89C9\u5F97","\u4EE5\u4E3A","\u4E4B\u524D","\u4E4B\u540E","\u4EE5\u540E","\u4EE5\u524D","\u65F6\u5019","\u73B0\u5728","\u771F\u7684","\u597D\u50CF"]),so=/^(https?|www|com|cn|net|html|htm|jpe?g|png|gif)$/i,rn=new Set(["\u53EF\u80FD","\u5F00\u59CB","\u7B2C\u4E09","\u76F4\u63A5","\u5927\u6982","\u5174\u8DA3","\u8BA1\u5212","\u8BA8\u8BBA","\u6CA1\u770B","\u611F\u89C9","\u77E5\u9053","\u73B0\u5728","\u8BC4\u8BBA","\u56E0\u4E3A","\u6240\u4EE5","\u4F46\u662F","\u6216\u8005","\u800C\u4E14","\u867D\u7136","\u4E8E\u662F","\u7136\u540E","\u5982\u679C","\u4E5F\u8BB8","\u5E94\u8BE5","\u9700\u8981","\u51C6\u5907","\u53D1\u73B0","\u8868\u793A","\u786E\u5B9E","\u5B8C\u5168","\u57FA\u672C","\u4E00\u822C","\u5E73\u65F6","\u7ECF\u5E38","\u5076\u5C14","\u7A81\u7136","\u5C45\u7136","\u7ADF\u7136","\u679C\u7136","\u4E00\u76F4","\u7EC8\u4E8E","\u91CD\u65B0","\u7EE7\u7EED","\u5176\u4ED6","\u522B\u7684","\u67D0\u4E9B","\u5404\u79CD","\u5168\u90E8","\u6240\u6709","\u6BCF\u4E2A","\u8BC4\u8BBA","\u8BC4\u8BBA\u533A","\u5C0F\u7EA2\u4E66","\u6296\u97F3","\u5FAE\u535A","\u76F4\u64AD","\u89C6\u9891","\u5B57\u5E55","\u94FE\u63A5","\u5730\u5740","\u56FE\u7247","\u5C01\u9762","\u6807\u9898","\u5185\u5BB9","\u6D88\u606F","\u901A\u77E5","\u8BB0\u5F97","\u751A\u81F3","\u5C0F\u65F6","\u672C\u6765","\u610F\u601D","\u53CD\u6B63","\u5F53\u5E74","\u624B\u673A","\u5F53\u65F6","\u722C\u697C","\u4E0A\u9762","\u4E0B\u9762","\u524D\u9762","\u540E\u9762","\u5DE6\u53F3","\u597D\u50CF","\u4E00\u5B9A","\u53EA\u662F","\u5C31\u8FD9","\u8FD9\u4E0D","\u8FD9\u79CD","\u90A3\u79CD"]);function ro(t){for(let e of[...rn,...Qt])if(e.length>t.length&&e.includes(t))return!0;return!1}var io=/https?:\/\/|www\.|xhslink|b23\.tv|bilibili|小红书|抖音/,Qt=new Set(["\u54C8\u54C8","\u54C8\u54C8\u54C8","\u7B11\u6B7B","\u771F\u7684","\u4F46\u662F","\u6240\u4EE5","\u7136\u540E","\u89C9\u5F97","\u5176\u5B9E","\u611F\u89C9","\u4ECA\u5929","\u6628\u5929","\u660E\u5929","\u521A\u624D","\u73B0\u5728","\u4EE5\u540E","\u4EE5\u524D","\u65F6\u5019","\u4E1C\u897F","\u4E8B\u60C5","\u4E00\u4E2A","\u8FD9\u4E2A","\u90A3\u4E2A","\u4EC0\u4E48","\u600E\u4E48","\u4E3A\u4EC0\u4E48","\u6709\u6CA1\u6709","\u662F\u4E0D\u662F","\u53EF\u4EE5","\u4E0D\u884C","\u6CA1\u6709","\u6211\u4EEC","\u4F60\u4EEC","\u4ED6\u4EEC","\u5979\u4EEC","\u5927\u5BB6","\u81EA\u5DF1","\u522B\u4EBA","\u4EBA\u5BB6","\u697C\u4E3B","\u6C99\u53D1","\u524D\u6392","\u652F\u6301","\u8C22\u8C22","\u62B1\u6B49","\u559C\u6B22","\u8BA8\u538C","\u597D\u770B","\u96BE\u770B","\u4E00\u6837","\u4E00\u6837","\u4E0D\u662F","\u5C31\u662F","\u8FD8\u6709","\u4E5F\u662F","\u90FD\u662F","\u771F\u662F","\u597D\u50CF","\u5E94\u8BE5","\u77E5\u9053","\u4E0D\u77E5","\u4E0D\u77E5\u9053","\u770B\u5230","\u542C\u8BF4","\u5BF9\u554A","\u662F\u7684","\u5BF9\u7684","\u786E\u5B9E","\u5B8C\u5168","\u8282\u76EE","\u7EFC\u827A","\u97F3\u7EFC","\u8C46\u74E3","\u5C0F\u7EC4","\u5E16\u5B50","\u697C\u5C42","\u8BC4\u8BBA","\u56DE\u590D","\u697C\u4E0A","\u7B2C\u4E00","\u7B2C\u4E8C","\u6700\u540E","\u975E\u5E38","\u7279\u522B","\u6709\u70B9","\u4E00\u70B9","\u4E00\u4E9B","\u8FD9\u6837","\u90A3\u6837","\u5982\u679C","\u56E0\u4E3A","\u867D\u7136","\u800C\u4E14","\u6216\u8005","\u4E0D\u8FC7","\u53EA\u662F","\u5DF2\u7ECF","\u8FD8\u5728","\u8FD8\u662F"]);function Zt(t){return/^[A-Za-z][A-Za-z0-9]*$/.test(t)}function lo(t){if(/^[\d\s]+$/.test(t))return!1;if(Xt(t))return!to.has(t.replace(/\uFE0F/g,""));if(Qt.has(t)||oo.has(t.toLowerCase())||rn.has(t)||so.test(t)||/^(.)\1+$/u.test(t)||/^[\u4e00-\u9fff]+$/.test(t)&&ro(t))return!1;if(/^[\u4e00-\u9fff]+$/.test(t)){for(let e of t)if(ao.has(e))return!1}return!!(/^[\u4e00-\u9fff]{2,4}$/.test(t)||/^[A-Za-z][A-Za-z0-9]{1,4}$/.test(t))}function Dt(t,e,n){if(!lo(e)||io.test(n))return;let o=Zt(e)?e.toLowerCase():e,s=t.get(o);if(s){s.count+=1,s.samples.length<no&&!s.samples.includes(n)&&s.samples.push(n);return}t.set(o,{count:1,samples:[n],display:e})}function ln(t,e=[]){let n=new Map,o=new Set([...Qt,...e.filter(z=>z.length<=3)]);for(let z of t){let M=z.text.replace(/https?:\/\/\S+|www\.\S+/gi," ");if(!M.trim())continue;let C=tn(M.replace(/\s+/g," "),40);for(let f of M.match(/[\u4e00-\u9fff]{2,}/g)??[]){let T=Math.min(4,f.length);for(let D=2;D<=T;D+=1)for(let H=0;H+D<=f.length;H+=1){let F=f.slice(H,H+D);o.has(F)||Dt(n,F,C)}}for(let f of M.match(/[A-Za-z][A-Za-z0-9]{1,4}/g)??[]){let T=f.toUpperCase(),D=f.toLowerCase();["the","and","you","for","not","but","all","can","get","one","are"].includes(D)||Qt.has(f)||(f.length>=2&&Dt(n,f,C),T!==f&&T.length>=2&&Dt(n,T,C))}for(let f of M.matchAll(new RegExp("(\\p{Extended_Pictographic}\\uFE0F?)","gu")))Dt(n,f[1],C);for(let f of M.matchAll(/[「“《]([^」”》]{2,8})[」”》]/g)){let T=f[1];T&&Dt(n,T,C)}}let s=[...n.entries()].filter(([z,M])=>{let C=Xt(z)?Qa:Zt(z)?Ya:z.length>=3?4:8;return M.count>=C}),r=s.map(([z,M])=>({key:z,display:M.display})),i=s.filter(([z,M])=>{for(let C of r){if(C.key===z||C.key.length<=z.length||!C.key.includes(z))continue;if((n.get(C.key)?.count??0)>=M.count)return!1}return!0}).map(([,z])=>({term:z.display,count:z.count,samples:z.samples})).sort((z,M)=>M.count-z.count||M.term.length-z.term.length),h=i.filter(z=>Xt(z.term)),j=i.filter(z=>Zt(z.term)),l=i.filter(z=>!Zt(z.term)&&!Xt(z.term));return[...j.slice(0,Va),...h.slice(0,Za),...l.slice(0,Xa)].sort((z,M)=>M.count-z.count||M.term.length-z.term.length).slice(0,Ja)}var dn="https://m.douban.com/rexxar/api/v2";var te=t=>new Promise(e=>setTimeout(e,t));async function cn(t,e,n=fetch){let o=await n(t,{credentials:"include",signal:e});if(!o.ok)throw new Error(`HTTP ${o.status}\uFF08${t.slice(-40)}\uFF09`);return await o.json()}async function pn(t){let{groupId:e,groupName:n,maxTopics:o,titleFilter:s,onProgress:r,signal:b}=t,i=t.fetchImpl??fetch,h=[],j=0;for(;h.length<o&&j<600;){if(b?.aborted)throw new Error("\u5DF2\u53D6\u6D88");let C=(await cn(`${dn}/group/${e}/topics?start=${j}&count=50`,b,i)).topics??[];if(C.length===0)break;for(let f of C){let T=String(f.title??""),D=Number(f.comments_count??0);if(T.includes(s)&&D>=50&&h.push(f),h.length>=o)break}j+=C.length,r(`\u626B\u63CF\u5E16\u5B50\u5217\u8868\u2026 \u5DF2\u9009\u4E2D ${h.length}/${o}`),await te(250)}if(h.length===0)throw new Error(`\u6CA1\u627E\u5230\u6807\u9898\u5305\u542B\u300C${s}\u300D\u7684\u5E16\u5B50`);let l=[],L=0;for(let[M,C]of h.entries()){if(b?.aborted)throw new Error("\u5DF2\u53D6\u6D88");let f=String(C.id),T=String(C.title??""),D={id:f,title:T,commentsCount:0,c:[]},H=0;try{for(;;){let F=await cn(`${dn}/group/topic/${f}/comments?start=${H}&count=100`,b,i),V=F.comments??[];D.commentsCount=Number(F.total??0);for(let K of V){let k=String(K.text??"").replace(/<br\s*\/?>/gi,`
`).replace(/<[^>]+>/g,"").replace(/\s+/g," ").trim();k&&D.c.push({t:k,v:Number(K.vote_count??0)||0,c:String(K.create_time??""),n:String(K.author?.name??""),i:String(K.ip_location??"")})}if(V.length===0||(H+=V.length,H>=D.commentsCount))break;await te(300)}}catch(F){r(`\u8DF3\u8FC7\u300C${T.slice(0,12)}\u300D\uFF1A${F instanceof Error?F.message:String(F)}`),await te(800)}l.push(D),L+=D.c.length,r(`\u6293\u53D6\u4E2D ${M+1}/${h.length}\uFF1A${T.slice(0,14)}\u2026 \u7D2F\u8BA1 ${L} \u5C42`),await te(300)}let z={source:"douban-rexxar",groupId:e,groupName:n,titleFilter:s,harvestedAt:new Date().toISOString(),topics:l};return{json:JSON.stringify(z),filename:`douban-corpus-${e}-${new Date().toISOString().slice(0,10)}.json`,topics:l.length,comments:L,corpus:l}}function un(t){let e=[],n=0;for(let o of t)for(let s of o.c??[])n+=1,e.push({id:`${o.id}-${n}`,floor:n,authorId:"",authorName:s.n,authorIsManager:!1,text:s.t,likes:s.v,createdAt:s.c,ipLocation:s.i??"",folded:!1,deleted:!1,photos:0,tags:[]});return e}function mn(t){let e=JSON.parse(t);if(!Array.isArray(e.topics))throw new Error("\u4E0D\u662F\u672C\u63D2\u4EF6\u5BFC\u51FA\u7684\u8BED\u6599 JSON");return e.topics}function gn(t,e){let n=new Blob([e],{type:"application/json"}),o=URL.createObjectURL(n),s=document.createElement("a");s.href=o,s.download=t,document.body.appendChild(s),s.click(),s.remove(),setTimeout(()=>URL.revokeObjectURL(o),1e4)}async function at(t){let e=await chrome.runtime.sendMessage(t);if(e&&typeof e=="object"&&e.ok===!1)throw new Error(e.error??"\u64CD\u4F5C\u5931\u8D25");return e}function hn(t){let e={lexicon:null,seedPreset:null,loading:!0,error:"",mode:{kind:t.initialMode??"list"},filter:"",harvesting:!1,harvestMsg:"",busy:!1,busyText:"",actionError:""},n=t.groupId??"",o=t.groupName??"",s=document.createElement("div");s.className="da-drawer-backdrop",s.innerHTML=`<section class="da-drawer" role="dialog" aria-label="\u4EE3\u53F7\u8BCD\u5178">
    <header class="da-drawer-head">
      <div>
        <div class="da-drawer-title">\u{1F4D6} \u672C\u7EC4\u4EE3\u53F7\u8BCD\u5178</div>
        <div class="da-drawer-sub" data-role="sub"></div>
      </div>
      <button class="da-icon" data-act="close" title="\u5173\u95ED">\u2715</button>
    </header>
    <div class="da-lex-pending" data-role="pending"></div>
    <div class="da-drawer-body" data-role="body"></div>
  </section>`,(t.container??t.shadow).appendChild(s),Q("lexicon",!0,h);let r=s.querySelector('[data-role="body"]'),b=s.querySelector('[data-role="sub"]'),i=s.querySelector('[data-role="pending"]');function h(){Q("lexicon",!1),s.remove(),t.shadow.removeEventListener("keydown",j,!0)}function j(c){let g=c;g.key==="Escape"&&(g.stopPropagation(),h())}t.shadow.addEventListener("keydown",j,!0);async function l(){if(n)return!0;if(!t.resolveGroup)return!1;try{let c=await t.resolveGroup();return n=c.groupId,o=c.groupName||o,!!n}catch{return!1}}async function L(){if(e.loading=!0,x(),!await l()){e.loading=!1,e.error="\u62FF\u4E0D\u5230\u8FD9\u4E2A\u5C0F\u7EC4\u7684\u4FE1\u606F\uFF08\u8C46\u74E3\u63A5\u53E3\u9700\u8981\u767B\u5F55\uFF0C\u6216\u6682\u65F6\u88AB\u9650\u6D41\uFF09\u3002\u70B9\u4E0A\u9762\u7684\u300C\u91CD\u8BD5\u300D\uFF0C\u6216\u5148\u5728\u8FD9\u4E2A\u9875\u9762\u4E0A\u5206\u6790\u4E00\u6B21\u518D\u6765\u3002",x();return}try{let c=await at({type:"lexicon:get",groupId:n,...o?{groupName:o}:{}});e.lexicon=c.lexicon,e.seedPreset=c.seedPreset??null,e.error=""}catch(c){e.error=c instanceof Error?c.message:String(c)}finally{e.loading=!1,x()}}async function z(c,g){try{let q=await at(c);e.lexicon=q.lexicon,e.mode={kind:"list"},t.toast(g)}catch(q){t.toast(q instanceof Error?q.message:String(q))}x()}function M(c){return/^[A-Za-z][A-Za-z0-9]*$/.test(c)?0:new RegExp("^\\p{Extended_Pictographic}","u").test(c)?1:/^[\u4e00-\u9fff]+$/.test(c)?2:3}function C(c){return["\u7F29\u5199","emoji","\u4E2D\u6587","\u5176\u5B83"][M(c)]??"\u5176\u5B83"}function f(c){return c.length>30?`${c.slice(0,30)}\u2026`:c}function T(c){return[...c].sort((g,q)=>M(g.term)-M(q.term)||q.topicIds.length-g.topicIds.length||g.term.localeCompare(q.term,"zh"))}function D(c){let g=un(c),q=[...new Set(c.flatMap($=>($.c??[]).map(P=>P.i??"")).filter(Boolean))];return ln(g,q)}function H(c){if(e.actionError="",c.length===0){t.toast("\u8BED\u6599\u91CC\u6CA1\u62BD\u51FA\u5019\u9009\u8BCD\uFF08\u697C\u5C42\u592A\u5C11\u6216\u5168\u662F\u8BED\u6C14\u8BCD\uFF09");return}let g=[...c].sort((q,$)=>M(q.term)-M($.term)||q.term.localeCompare($.term,"zh"));e.mode={kind:"candidates",items:g,picked:new Set(g.map(q=>q.term))},x()}function F(c){let g=(q,$)=>{let P=r?.querySelector(`[data-act="${q}"]`);P&&(P.textContent=$)};g("propose",`\u8BA9 AI \u5F52\u5E76\u6240\u9009\uFF08${c}\uFF09`),g("manual-open",`\u624B\u52A8\u586B\u5199\u6240\u9009\uFF08${c}\uFF09`)}async function V(){let c=e.mode,g,q;if(c.kind==="candidates")g=c.items.filter($=>c.picked.has($.term)),q="candidates";else if(c.kind==="pending")g=c.items.filter($=>c.picked.has($.term)).map($=>({term:$.term,count:$.count,samples:$.samples??[]})),q="pending";else return;if(g.length===0){t.toast("\u5148\u52FE\u9009\u5019\u9009\u8BCD");return}e.busy=!0,e.busyText=`AI \u5F52\u5E76\u4E2D\u2026\uFF08\u53EA\u53D1 ${g.length} \u4E2A\u5019\u9009\u8BCD\uFF0C\u4E0D\u53D1\u6574\u4EFD\u8BED\u6599\uFF09`,e.actionError="",x();try{let $=await at({type:"lexicon:propose",groupId:n,groupName:o,candidates:g.map(P=>({term:P.term,count:P.count,samples:P.samples}))});if(e.busy=!1,!$.groups||$.groups.length===0){e.actionError="\u6A21\u578B\u6CA1\u6709\u7ED9\u51FA\u53EF\u5F52\u5E76\u7684\u7EC4\uFF1A\u53EF\u80FD\u5019\u9009\u8BCD\u4E92\u4E0D\u76F8\u5173\uFF0C\u6216\u5C11\u9009\u4E86\u5173\u952E\u53EB\u6CD5\u3002",x();return}e.mode={kind:"proposals",groups:$.groups,picked:new Set($.groups.map((P,G)=>G)),candidates:g,origin:q},x()}catch($){e.busy=!1,e.actionError=$ instanceof Error?$.message:String($),x()}}async function K(){let c=e.mode;if(c.kind!=="proposals")return;let g=[...c.picked].sort((G,X)=>G-X).map(G=>c.groups[G]).filter(G=>!!G);if(g.length===0){t.toast("\u5148\u52FE\u9009\u8981\u52A0\u5165\u7684\u7EC4");return}e.busy=!0,e.busyText=`\u5199\u5165\u672C\u7EC4\u8BCD\u8868\u2026\uFF08${g.length} \u7EC4\uFF09`,e.actionError="",x();let q=new Map;for(let G of e.lexicon?.entries??[])for(let X of G.aliases)q.set(X,G.canonical);let $=0,P=0;try{for(let G of g){let X=e.lexicon?.entries.some(w=>w.canonical===G.canonical&&!w.archived),u=G.aliases.filter(w=>!q.has(w)||q.get(w)===G.canonical);if(!X&&u.length===0){P+=1;continue}let m=await at({type:"lexicon:add",groupId:n,groupName:o,canonical:G.canonical,aliases:u});e.lexicon=m.lexicon;for(let w of u)q.set(w,G.canonical);$+=1}t.toast(`\u5DF2\u52A0\u5165 ${$} \u7EC4${P?`\uFF0C\u8DF3\u8FC7 ${P} \u7EC4\uFF08\u53EB\u6CD5\u51B2\u7A81\uFF09`:""}`),e.mode=$>0?{kind:"save-preset",count:$,name:`${o||"\u672C\u7EC4"}\u9884\u8BBE`}:{kind:"list"}}catch(G){e.actionError=G instanceof Error?G.message:String(G)}finally{e.busy=!1,x()}}function k(c,g){let q=c.aliases.map(G=>`<span class="da-alias">${p(G)}${g==="confirmed"?`<button class="da-alias-x" data-act="drop-alias" data-name="${p(c.canonical)}" data-alias="${p(G)}" title="\u79FB\u9664\u8FD9\u4E2A\u53EB\u6CD5">\xD7</button>`:""}</span>`).join(""),$=g==="suggested"?`<button class="da-mini primary" data-act="confirm" data-name="${p(c.canonical)}">\u786E\u8BA4</button>
           <button class="da-mini" data-act="delete" data-name="${p(c.canonical)}">\u4E0D\u8981</button>`:g==="archived"?`<button class="da-mini" data-act="unarchive" data-name="${p(c.canonical)}">\u6062\u590D</button>
             <button class="da-mini" data-act="delete" data-name="${p(c.canonical)}">\u5220\u9664</button>`:`<button class="da-mini" data-act="rename" data-name="${p(c.canonical)}">\u6539\u540D</button>
             <button class="da-mini" data-act="merge" data-name="${p(c.canonical)}">\u5E76\u5165\u2026</button>
             <button class="da-mini" data-act="add-alias" data-name="${p(c.canonical)}">\uFF0B\u53EB\u6CD5</button>
             <button class="da-mini" data-act="archive" data-name="${p(c.canonical)}">\u5F52\u6863</button>`,P=c.source==="manual"?'<i class="da-badge manual">\u624B\u52A8</i>':c.source==="import"?'<i class="da-badge">\u5BFC\u5165</i>':'<i class="da-badge ai">AI \u5EFA\u8BAE</i>';return`<div class="da-lex-row ${g}">
      <div class="da-lex-main">
        <span class="da-lex-name">${p(c.canonical)}</span>
        ${P}
        ${c.usedIn>0?`<i class="da-badge">\u7528\u8FC7 ${c.usedIn} \u6B21</i>`:""}
        <div class="da-lex-aliases">${q||'<span class="da-muted" style="font-size:12px">\u8FD8\u6CA1\u6709\u5176\u5B83\u53EB\u6CD5</span>'}</div>
      </div>
      <div class="da-lex-actions">${$}</div>
    </div>`}function E(c,g,q){return q?`<div class="da-lex-section">
      <div class="da-lex-section-title">${c}<span class="da-muted">${g}</span></div>
      ${q}
    </div>`:""}function A(){if(e.loading)return'<div class="da-muted">\u8BFB\u53D6\u4E2D\u2026</div>';if(e.error)return`<div class="da-error">${p(e.error)}</div>
        <div class="da-actions"><button class="da-action" data-act="retry">\u91CD\u8BD5</button></div>`;if(e.busy)return`<div class="da-lex-form">
        <div class="da-muted">${p(e.busyText||"\u5904\u7406\u4E2D\u2026")}</div>
      </div>`;let c=e.lexicon,g=c?.entries??[],q=e.filter.trim();if(e.mode.kind==="add")return`<div class="da-lex-form">
        <div class="da-lex-form-title">\u6DFB\u52A0\u4E00\u4E2A\u65B0\u6761\u76EE</div>
        <input class="da-input" data-role="add-name" placeholder="\u6B63\u5F0F\u540D\u79F0\uFF0C\u5982 \u5389\u5A1C" />
        <input class="da-input" data-role="add-aliases" placeholder="\u5176\u5B83\u53EB\u6CD5\uFF0C\u7528\u987F\u53F7\u6216\u9017\u53F7\u5206\u9694\uFF0C\u5982 ln\u3001\u5A1C\u5A1C" />
        <div class="da-actions">
          <button class="da-action" data-act="save-add">\u4FDD\u5B58</button>
          <button class="da-action ghost" data-act="cancel">\u53D6\u6D88</button>
        </div>
      </div>`;if(e.mode.kind==="rename")return`<div class="da-lex-form">
        <div class="da-lex-form-title">\u628A\u300C${p(e.mode.canonical)}\u300D\u6539\u6210</div>
        <input class="da-input" data-role="rename-value" value="${p(e.mode.value)}" />
        <div class="da-actions">
          <button class="da-action" data-act="save-rename" data-name="${p(e.mode.canonical)}">\u4FDD\u5B58</button>
          <button class="da-action ghost" data-act="cancel">\u53D6\u6D88</button>
        </div>
      </div>`;if(e.mode.kind==="merge"){let w=g.filter(_=>_.canonical!==e.mode.kind&&!_.archived).map(_=>`<option value="${p(_.canonical)}">${p(_.canonical)}</option>`).join("");return`<div class="da-lex-form">
        <div class="da-lex-form-title">\u300C${p(e.mode.canonical)}\u300D\u5176\u5B9E\u662F\u540C\u4E00\u4E2A\u4EBA\uFF1F\u5E76\u5165\u5230\uFF1A</div>
        <select class="da-input" data-role="merge-target">${w||'<option value="">\u6CA1\u6709\u5176\u5B83\u6761\u76EE</option>'}</select>
        <div class="da-actions">
          <button class="da-action" data-act="save-merge" data-name="${p(e.mode.canonical)}">\u5E76\u5165</button>
          <button class="da-action ghost" data-act="cancel">\u53D6\u6D88</button>
        </div>
      </div>`}if(e.mode.kind==="alias")return`<div class="da-lex-form">
        <div class="da-lex-form-title">\u7ED9\u300C${p(e.mode.canonical)}\u300D\u518D\u52A0\u4E00\u4E2A\u53EB\u6CD5</div>
        <input class="da-input" data-role="alias-value" placeholder="\u5982 zxz\u3001\u5468\u53EF\u3001\u53EF\u53EF" />
        <div class="da-actions">
          <button class="da-action" data-act="save-alias" data-name="${p(e.mode.canonical)}">\u4FDD\u5B58</button>
          <button class="da-action ghost" data-act="cancel">\u53D6\u6D88</button>
        </div>
      </div>`;if(e.mode.kind==="harvest")return`<div class="da-lex-form">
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
      </div>`;if(e.mode.kind==="import")return`<div class="da-lex-form">
        <div class="da-lex-form-title">\u6279\u91CF\u5BFC\u5165\uFF08\u4E00\u884C\u4E00\u6761\uFF1A<code>\u6B63\u5F0F\u540D = \u53EB\u6CD51\u3001\u53EB\u6CD52</code>\uFF09</div>
        <textarea class="da-input" data-role="import-text" rows="8" placeholder="\u5389\u5A1C = ln\u3001\u5A1C\u5A1C&#10;\u8BB8\u98DE = xf\u3001\u98DE\u98DE"></textarea>
        <div class="da-actions">
          <button class="da-action" data-act="save-import">\u5BFC\u5165</button>
          <button class="da-action ghost" data-act="cancel">\u53D6\u6D88</button>
        </div>
      </div>`;if(e.mode.kind==="export")return`<div class="da-lex-form">
        <div class="da-lex-form-title">\u590D\u5236\u4E0B\u9762\u8FD9\u6BB5\u5C31\u80FD\u5907\u4EFD\u6216\u5206\u4EAB\u7ED9\u540C\u597D</div>
        <textarea class="da-input" data-role="export-text" rows="8" readonly></textarea>
        <div class="da-actions">
          <button class="da-action" data-act="copy-export">\u590D\u5236</button>
          <button class="da-action ghost" data-act="cancel">\u8FD4\u56DE</button>
        </div>
      </div>`;if(e.mode.kind==="manual"){let m=e.mode,w=[...new Set((e.lexicon?.entries??[]).filter(_=>!_.archived).map(_=>_.canonical))];return`<div class="da-lex-form">
        <div class="da-lex-form-title">\u624B\u52A8\u6536\u5F55 ${m.items.length} \u4E2A\u5019\u9009\u8BCD</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          \u6BCF\u884C\u586B\u5B83\u5BF9\u5E94\u7684\u6B63\u5F0F\u540D\uFF08\u4F8B\u5982 \u{1F41F} \u2192 \u865E\u4E66\u6B23\uFF09\u3002\u7559\u7A7A\u7684\u4E0D\u6536\u5F55\uFF1B\u5DF2\u6709\u8BCD\u6761\u4F1A\u81EA\u52A8\u5408\u5E76\u53EB\u6CD5\u3002
        </p>
        <datalist id="da-canonicals">${w.map(_=>`<option value="${p(_)}"></option>`).join("")}</datalist>
        <div class="da-lex-candidates">
          ${m.items.map(_=>`<div class="da-manual-row">
                <span class="da-candidate-term">${p(_.term)}</span>
                <span class="da-muted">${C(_.term)} \xB7 ${_.count} \u6B21${_.topicIds.length?` \xB7 ${_.topicIds.length} \u4E2A\u5E16\u5B50`:""}</span>
                <input class="da-input" data-role="manual-value" data-term="${p(_.term)}" list="da-canonicals" placeholder="\u5BF9\u5E94\u6B63\u5F0F\u540D\uFF0C\u5982 \u865E\u4E66\u6B23" />
              </div>`).join("")}
        </div>
        <div class="da-actions">
          <button class="da-action" data-act="manual-save">\u4FDD\u5B58\u5E76\u52A0\u5165\u8BCD\u8868</button>
          <button class="da-action ghost" data-act="cancel">\u53D6\u6D88</button>
        </div>
        ${e.actionError?`<div class="da-error">${p(e.actionError)}</div>`:""}
      </div>`}if(e.mode.kind==="pending"){let m=e.mode;return`<div class="da-lex-form">
        <div class="da-lex-form-title">\u6512\u8BC1\u636E\u7684\u5019\u9009\u8BCD\uFF1A${m.items.length} \u4E2A</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          \u8FD9\u91CC\u53EA\u662F\u672C\u5730\u7EDF\u8BA1\uFF08\u51FA\u73B0\u6B21\u6570 / \u51FA\u73B0\u8FC7\u7684\u5E16\u5B50\u6570\uFF09\uFF0C\u8FD8\u4E0D\u662F\u7ED3\u8BBA\u3002
          \u52FE\u9009\u540E\u4EA4\u7ED9 AI \u5F52\u5E76\uFF0C\u786E\u8BA4\u540E\u624D\u4F1A\u5199\u8FDB\u8BCD\u8868\uFF1B\u4E0D\u7528\u7B49\u5230\u8FBE\u5230\u81EA\u52A8\u9608\u503C\u3002
        </p>
        <div class="da-lex-candidates">
          ${m.items.map(w=>`<label class="da-candidate ${m.picked.has(w.term)?"on":""}">
                <input type="checkbox" data-act="pick-pending" data-term="${p(w.term)}" ${m.picked.has(w.term)?"checked":""} />
                <span class="da-candidate-term">${p(w.term)}</span>
                <span class="da-muted">${C(w.term)} \xB7 ${w.count} \u6B21 \xB7 ${w.topicIds.length} \u4E2A\u5E16\u5B50</span>
                ${w.samples?.[0]?`<span class="da-candidate-sample">${p(f(w.samples[0]))}</span>`:""}
              </label>`).join("")}
        </div>
        <div class="da-actions">
          <button class="da-mini" data-act="pick-all-pending">\u5168\u9009</button>
          <button class="da-mini" data-act="pick-none-pending">\u6E05\u7A7A</button>
          <button class="da-action" data-act="manual-open" data-source="pending">\u624B\u52A8\u586B\u5199\u6240\u9009\uFF08${m.picked.size}\uFF09</button>
          <button class="da-action ghost" data-act="propose">\u8BA9 AI \u5F52\u5E76\u6240\u9009\uFF08${m.picked.size}\uFF09</button>
          <button class="da-action ghost" data-act="cancel">\u8FD4\u56DE</button>
        </div>
        ${e.actionError?`<div class="da-error">${p(e.actionError)}</div>`:""}
      </div>`}if(e.mode.kind==="candidates"){let m=e.mode;return`<div class="da-lex-form">
        <div class="da-lex-form-title">\u4ECE\u8BED\u6599\u91CC\u62BD\u5230 ${m.items.length} \u4E2A\u5019\u9009\u8BCD</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          \u7EAF\u672C\u5730\u7EDF\u8BA1\uFF0C\u6CA1\u6709\u82B1\u6A21\u578B\u94B1\u3002\u52FE\u9009\u8981\u4EA4\u7ED9 AI \u5F52\u5E76\u7684\u8BCD\uFF1B\u62FF\u4E0D\u51C6\u7684\u53EF\u4EE5\u4E0D\u9009\u3002
        </p>
        <div class="da-lex-candidates">
          ${m.items.map(w=>`<label class="da-candidate ${m.picked.has(w.term)?"on":""}">
                <input type="checkbox" data-act="pick-term" data-term="${p(w.term)}" ${m.picked.has(w.term)?"checked":""} />
                <span class="da-candidate-term">${p(w.term)}</span>
                <span class="da-muted">${C(w.term)} \xB7 ${w.count} \u6B21</span>
                ${w.samples[0]?`<span class="da-candidate-sample">${p(f(w.samples[0]))}</span>`:""}
              </label>`).join("")}
        </div>
        <div class="da-actions">
          <button class="da-mini" data-act="pick-all-candidates">\u5168\u9009</button>
          <button class="da-mini" data-act="pick-none-candidates">\u6E05\u7A7A</button>
          <button class="da-action" data-act="manual-open" data-source="candidates">\u624B\u52A8\u586B\u5199\u6240\u9009\uFF08${m.picked.size}\uFF09</button>
          <button class="da-action ghost" data-act="propose">\u8BA9 AI \u5F52\u5E76\u6240\u9009\uFF08${m.picked.size}\uFF09</button>
          <button class="da-action ghost" data-act="cancel">\u8FD4\u56DE</button>
        </div>
        ${e.actionError?`<div class="da-error">${p(e.actionError)}</div>`:""}
      </div>`}if(e.mode.kind==="save-preset"){let m=e.mode;return`<div class="da-lex-form">
        <div class="da-lex-form-title">\u5DF2\u52A0\u5165 ${m.count} \u7EC4\uFF0C\u8981\u4E0D\u8981\u5B58\u4E3A\u9884\u8BBE\uFF1F</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          \u4FDD\u5B58\u540E\u7ED1\u5B9A\u672C\u7EC4\uFF1A\u4EE5\u540E\u8FDB\u8FD9\u4E2A\u7EC4\u4F1A\u81EA\u52A8\u5E26\u8FD9\u5957\u8BCD\u8868\uFF0C\u4E0D\u5F71\u54CD\u5176\u5B83\u7EC4\u3002
          \u9884\u8BBE\u53EF\u4EE5\u6539\u540D/\u5220\u9664\uFF0C\u4E5F\u80FD\u5728\u8BBE\u7F6E\u9875\u7ED1\u7ED9\u522B\u7684\u5C0F\u7EC4\u3002
        </p>
        <input class="da-input" data-role="preset-name" value="${p(m.name)}" placeholder="\u9884\u8BBE\u540D\u79F0" />
        <div class="da-actions">
          <button class="da-action" data-act="save-preset-bind">\u4FDD\u5B58\u5E76\u7ED1\u5B9A\u672C\u7EC4</button>
          <button class="da-action ghost" data-act="skip-save-preset">\u5148\u4E0D\u5B58</button>
        </div>
        ${e.actionError?`<div class="da-error">${p(e.actionError)}</div>`:""}
      </div>`}if(e.mode.kind==="proposals"){let m=e.mode;return`<div class="da-lex-form">
        <div class="da-lex-form-title">AI \u5F52\u5E76\u5EFA\u8BAE\uFF1A${m.groups.length} \u7EC4</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          \u6A21\u578B\u5224\u65AD\uFF0C\u9700\u4F60\u786E\u8BA4\u3002\u52FE\u9009\u7684\u7EC4\u4F1A\u5199\u5165\u672C\u7EC4\u8BCD\u8868\uFF08\u786E\u8BA4\u72B6\u6001\uFF09\uFF1B\u62FF\u4E0D\u51C6\u7684\u522B\u52FE\u3002
        </p>
        <div class="da-lex-candidates">
          ${m.groups.map((w,_)=>`<label class="da-candidate ${m.picked.has(_)?"on":""}">
                <input type="checkbox" data-act="pick-proposal" data-index="${_}" ${m.picked.has(_)?"checked":""} />
                <span class="da-candidate-term">${p(w.canonical)}</span>
                <span class="da-muted">\u2190 ${p(w.aliases.join("\u3001"))}</span>
              </label>`).join("")}
        </div>
        <div class="da-actions">
          <button class="da-mini" data-act="pick-all-proposals">\u5168\u9009</button>
          <button class="da-mini" data-act="pick-none-proposals">\u6E05\u7A7A</button>
          <button class="da-action" data-act="apply-proposals">\u52A0\u5165\u672C\u7EC4\u8BCD\u8868\uFF08${m.picked.size} \u7EC4\uFF09</button>
          <button class="da-action ghost" data-act="back-candidates">\u8FD4\u56DE\u5019\u9009\u8BCD</button>
        </div>
        ${e.actionError?`<div class="da-error">${p(e.actionError)}</div>`:""}
      </div>`}if(e.mode.kind==="copy-group"){let m=e.mode,w=m.sources.map(_=>`<option value="${p(_.groupId)}">${p(_.groupName||_.groupId)}\uFF08${_.confirmed} \u6761\uFF09</option>`).join("");return`<div class="da-lex-form">
        <div class="da-lex-form-title">\u4ECE\u5176\u5B83\u5C0F\u7EC4\u590D\u5236\u8BCD\u5178</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          \u6BCF\u4E2A\u5C0F\u7EC4\u7684\u8BCD\u5178\u5404\u81EA\u72EC\u7ACB\uFF1B\u590D\u5236\u524D\u4F1A\u81EA\u52A8\u7ED9\u672C\u7EC4\u7559\u5FEB\u7167\uFF0C\u6539\u574F\u968F\u65F6\u53EF\u56DE\u6EDA\u3002
        </p>
        ${m.sources.length===0?'<div class="da-muted">\u5176\u5B83\u5C0F\u7EC4\u8FD8\u6CA1\u6709\u53EF\u590D\u5236\u7684\u5DF2\u786E\u8BA4\u8BCD\u5178\u3002</div><div class="da-actions"><button class="da-action ghost" data-act="cancel">\u8FD4\u56DE</button></div>':`<select class="da-input" data-role="copy-source">${w}</select>
               <div class="da-actions" style="margin-top:8px">
                 <button class="da-action" data-act="do-copy" data-mode="merge">\u5408\u5E76\u52A0\u5165\uFF08\u4FDD\u7559\u73B0\u6709\uFF09</button>
                 <button class="da-action ghost" data-act="do-copy" data-mode="replace">\u8986\u76D6\u66FF\u6362\u672C\u7EC4</button>
                 <button class="da-action ghost" data-act="cancel">\u53D6\u6D88</button>
               </div>`}
      </div>`}if(e.mode.kind==="rollback"){let m=e.mode,w=_=>{let y=new Date(_),v=O=>String(O).padStart(2,"0");return`${v(y.getMonth()+1)}-${v(y.getDate())} ${v(y.getHours())}:${v(y.getMinutes())}`};return`<div class="da-lex-form">
        <div class="da-lex-form-title">\u21A9\uFE0F \u8BCD\u5178\u5FEB\u7167\u56DE\u6EDA</div>
        <p class="da-muted" style="font-size:12px;margin:0 0 8px">
          \u6BCF\u6B21\u589E\u5220\u6539\u3001\u5BFC\u5165\u3001\u590D\u5236\u6216\u6E05\u8868\u524D\u90FD\u4F1A\u81EA\u52A8\u7559\u4E00\u4EFD\u5FEB\u7167\uFF08\u6700\u591A 8 \u4EFD\uFF09\u3002\u56DE\u6EDA\u672C\u8EAB\u4E5F\u4F1A\u5148\u7559\u5F53\u524D\u5FEB\u7167\uFF0C\u4E0D\u6015\u8BEF\u70B9\u3002
        </p>
        ${m.snapshots.length===0?'<div class="da-muted">\u8FD8\u6CA1\u6709\u5386\u53F2\u5FEB\u7167\uFF08\u4EE5\u540E\u6539\u52A8\u524D\u4F1A\u81EA\u52A8\u4FDD\u5B58\uFF09\u3002</div>':`<div class="da-lex-candidates">
                ${m.snapshots.map(_=>`<div class="da-manual-row" style="align-items:center;justify-content:space-between;gap:8px">
                      <div style="min-width:0">
                        <div style="font-size:13px;font-weight:600">${p(_.reason)}</div>
                        <div class="da-muted" style="font-size:11.5px">${w(_.at)} \xB7 ${_.count} \u6761</div>
                      </div>
                      <button class="da-mini primary" data-act="do-rollback" data-snap="${p(_.id)}">\u6062\u590D</button>
                    </div>`).join("")}
              </div>`}
        <div class="da-actions" style="margin-top:8px">
          <button class="da-action ghost" data-act="cancel">\u8FD4\u56DE</button>
        </div>
      </div>`}let $=Object.keys(c?.pending??{}).length,P=q?g.filter(m=>m.canonical.includes(q)||m.aliases.some(w=>w.includes(q))):g,G=P.filter(m=>m.status==="confirmed"&&!m.archived),X=P.filter(m=>m.status==="suggested"&&!m.archived),u=P.filter(m=>m.archived);return`
      <div class="da-lex-toolbar">
        <input class="da-input" data-role="filter" placeholder="\u641C\u7D22\u4EE3\u53F7\u6216\u53EB\u6CD5" value="${p(q)}" />
        <button class="da-mini primary" data-act="open-add">\uFF0B \u6DFB\u52A0</button>
        <button class="da-mini" data-act="open-import">\u5BFC\u5165</button>
        <button class="da-mini" data-act="open-export">\u5BFC\u51FA</button>
        <button class="da-mini" data-act="open-copy">\u{1F4CB} \u590D\u5236\u522B\u7EC4</button>
        <button class="da-mini" data-act="open-rollback">\u21A9\uFE0F \u56DE\u6EDA</button>
        <button class="da-mini" data-act="extract">\u4ECE\u5386\u53F2\u8865\u9F50</button>
        <button class="da-mini" data-act="open-harvest">\u5BFC\u51FA\u8BED\u6599</button>
        ${$>0?`<button class="da-mini" data-act="open-pending">\u5019\u9009\u8BCD\uFF08${$}\uFF09</button>`:""}
        <button class="da-mini" data-act="apply-seed">${p(e.seedPreset?`${e.seedPreset.name}\uFF08${e.seedPreset.count} \u6761\uFF09`:"\u5185\u7F6E\u9884\u8BBE")}</button>
      </div>
      ${E("\u2705 \u5DF2\u786E\u8BA4",`\u53C2\u4E0E\u5206\u6790 \xB7 ${G.length} \u6761`,G.map(m=>k(m,"confirmed")).join(""))}
      ${E("\u{1F7E1} \u5F85\u786E\u8BA4",`AI \u7684\u5EFA\u8BAE\uFF0C\u4E0D\u786E\u8BA4\u5C31\u4E0D\u4F1A\u751F\u6548 \xB7 ${X.length} \u6761`,X.map(m=>k(m,"suggested")).join(""))}
      ${u.length?E("\u{1F5C4} \u5DF2\u5F52\u6863",`\u4E0D\u53C2\u4E0E\u5206\u6790 \xB7 ${u.length} \u6761`,u.map(m=>k(m,"archived")).join("")):""}
      ${G.length+X.length===0?`<div class="da-lex-empty">
               <div class="da-muted">\u8FD9\u4E2A\u8BCD\u8868\u8FD8\u662F\u7A7A\u7684\u3002${e.seedPreset?`\u672C\u7EC4\u7ED1\u5B9A\u4E86\u300C${p(e.seedPreset.name)}\u300D\uFF08${e.seedPreset.count} \u6761\uFF09\uFF0C\u70B9\u4E00\u4E0B\u8F7D\u5165`:"\u672C\u7EC4\u6CA1\u6709\u7ED1\u5B9A\u9884\u8BBE\uFF0C\u53EF\u4EE5\u8F7D\u5165\u5185\u7F6E\u97F3\u7EFC\u9884\u8BBE\uFF08\u4E5F\u53EF\u4EE5\u5728\u8BBE\u7F6E\u9875\u7ED1\u5B9A\u4E13\u7528\u9884\u8BBE\uFF09"}\uFF1B\u4E0D\u540C\u5C0F\u7EC4\u5404\u81EA\u72EC\u7ACB\uFF0C\u4E0D\u4F1A\u4E92\u76F8\u4E32\u3002</div>
               <div class="da-actions"><button class="da-action" data-act="apply-seed">\u8F7D\u5165${e.seedPreset?`\u300C${p(e.seedPreset.name)}\u300D`:"\u5185\u7F6E\u9884\u8BBE"}</button></div>
             </div>`:""}
    `}function x(){if(r){if(b){let c=e.lexicon,g=c?`\u5DF2\u786E\u8BA4 ${c.entries.filter(q=>q.status==="confirmed"&&!q.archived).length} \xB7 \u5F85\u786E\u8BA4 ${c.entries.filter(q=>q.status==="suggested"&&!q.archived).length}`:"";b.textContent=`${o||n||"\uFF08\u672A\u8BC6\u522B\u5C0F\u7EC4\uFF09"}${g?` \xB7 ${g}`:""}`}if(i){let c=Object.keys(e.lexicon?.pending??{}).length;i.textContent=c>0?`\u53E6\u6709 ${c} \u4E2A\u5019\u9009\u8BCD\u8FD8\u5728\u6512\u8BC1\u636E\uFF08\u81EA\u52A8\u63D0\u4EA4\u9700 \u22652 \u4E2A\u5E16\u5B50\u4E14\u7D2F\u8BA1 \u22655 \u6B21\uFF09\uFF1B\u70B9\u300C\u5019\u9009\u8BCD\u300D\u53EF\u4EE5\u81EA\u5DF1\u6311\u5BA1\u9605\u3002`:""}if(r.innerHTML=A(),e.mode.kind==="export"){let c=r.querySelector('[data-role="export-text"]');c&&at({type:"lexicon:exportText",groupId:n}).then(g=>{c.value=g.text??""})}e.mode.kind==="add"&&r.querySelector('[data-role="add-name"]')?.focus(),e.mode.kind==="rename"&&r.querySelector('[data-role="rename-value"]')?.focus(),e.mode.kind==="alias"&&r.querySelector('[data-role="alias-value"]')?.focus()}}return s.addEventListener("click",c=>{let g=c.target.closest("[data-act]");if(!g){c.target===s&&h();return}let q=g.dataset.act,$="canonical"in e.mode?e.mode.canonical:"",P=g.dataset.name||$,G=g.dataset.alias??"",X=e.lexicon?.entries.find(u=>u.canonical===P);switch(q){case"close":h();break;case"open-add":e.mode={kind:"add"},x();break;case"open-import":e.mode={kind:"import"},x();break;case"open-export":e.mode={kind:"export"},x();break;case"cancel":e.mode={kind:"list"},e.actionError="",x();break;case"pick-term":{let u=e.mode;if(u.kind!=="candidates")break;let m=g,w=m.dataset.term??"";m.checked?u.picked.add(w):u.picked.delete(w),g.closest(".da-candidate")?.classList.toggle("on",m.checked),F(u.picked.size);break}case"pick-all-candidates":{let u=e.mode;if(u.kind!=="candidates")break;u.picked=new Set(u.items.map(m=>m.term)),x();break}case"pick-none-candidates":{let u=e.mode;if(u.kind!=="candidates")break;u.picked.clear(),x();break}case"propose":V();break;case"manual-open":{let u=e.mode,m=[];if(u.kind==="pending"?m=u.items.filter(w=>u.picked.has(w.term)):u.kind==="candidates"&&(m=u.items.filter(w=>u.picked.has(w.term)).map(w=>({term:w.term,count:w.count,topicIds:[]}))),m.length===0){t.toast("\u5148\u52FE\u9009\u5019\u9009\u8BCD");break}e.actionError="",e.mode={kind:"manual",items:T(m)},x();break}case"manual-save":{let u=Array.from(r?.querySelectorAll('[data-role="manual-value"]')??[]).map(m=>({term:m.dataset.term??"",canonical:m.value.trim()})).filter(m=>m.term&&m.canonical);if(u.length===0){t.toast("\u81F3\u5C11\u586B\u4E00\u4E2A\u5BF9\u5E94\u7684\u6B63\u5F0F\u540D");break}e.busy=!0,e.busyText=`\u5199\u5165\u8BCD\u8868\u2026\uFF08${u.length} \u4E2A\uFF09`,e.actionError="",x(),(async()=>{let m=0;try{for(let w of u){let _=await at({type:"lexicon:add",groupId:n,groupName:o,canonical:w.canonical,aliases:[w.term]});e.lexicon=_.lexicon,m+=1}t.toast(`\u5DF2\u6536\u5F55 ${m} \u4E2A\u5019\u9009\u8BCD`),e.mode={kind:"list"}}catch(w){e.actionError=w instanceof Error?w.message:String(w)}finally{e.busy=!1,x()}})();break}case"open-pending":{let u=T(Object.values(e.lexicon?.pending??{}));if(u.length===0){t.toast("\u8FD8\u6CA1\u6709\u6512\u591F\u7684\u5019\u9009\u8BCD");break}e.actionError="",e.mode={kind:"pending",items:u,picked:new Set(u.filter(m=>m.topicIds.length>=2).map(m=>m.term))},x();break}case"pick-pending":{let u=e.mode;if(u.kind!=="pending")break;let m=g,w=m.dataset.term??"";m.checked?u.picked.add(w):u.picked.delete(w),g.closest(".da-candidate")?.classList.toggle("on",m.checked),F(u.picked.size);break}case"pick-all-pending":{let u=e.mode;if(u.kind!=="pending")break;u.picked=new Set(u.items.map(m=>m.term)),x();break}case"pick-none-pending":{let u=e.mode;if(u.kind!=="pending")break;u.picked.clear(),x();break}case"pick-proposal":{let u=e.mode;if(u.kind!=="proposals")break;let m=g,w=Number(m.dataset.index??-1);m.checked?u.picked.add(w):u.picked.delete(w),g.closest(".da-candidate")?.classList.toggle("on",m.checked);let _=r?.querySelector('[data-act="apply-proposals"]');_&&(_.textContent=`\u52A0\u5165\u672C\u7EC4\u8BCD\u8868\uFF08${u.picked.size} \u7EC4\uFF09`);break}case"pick-all-proposals":{let u=e.mode;if(u.kind!=="proposals")break;u.picked=new Set(u.groups.map((m,w)=>w)),x();break}case"pick-none-proposals":{let u=e.mode;if(u.kind!=="proposals")break;u.picked.clear(),x();break}case"apply-proposals":K();break;case"save-preset-bind":{let u=r?.querySelector('[data-role="preset-name"]')?.value.trim()??"";if(!u){t.toast("\u5148\u586B\u4E00\u4E2A\u9884\u8BBE\u540D\u79F0");return}e.actionError="",(async()=>{try{let m=await at({type:"preset:createFromGroup",groupId:n,groupName:o,name:u,bind:!0});t.toast(`\u5DF2\u4FDD\u5B58\u300C${m.preset.name}\u300D\u5E76\u7ED1\u5B9A\u672C\u7EC4`),e.mode={kind:"list"},await L()}catch(m){e.actionError=m instanceof Error?m.message:String(m),x()}})();break}case"skip-save-preset":e.mode={kind:"list"},x();break;case"back-candidates":{let u=e.mode;if(u.kind!=="proposals")break;if(e.actionError="",u.origin==="pending"){let m=T(Object.values(e.lexicon?.pending??{})),w=new Set(u.candidates.map(_=>_.term));e.mode={kind:"pending",items:m,picked:w}}else e.mode={kind:"candidates",items:u.candidates,picked:new Set(u.candidates.map(m=>m.term))};x();break}case"import-corpus":{let u=document.createElement("input");u.type="file",u.accept=".json,application/json",u.onchange=()=>{let m=u.files?.[0];m&&(async()=>{try{let w=mn(await m.text());H(D(w))}catch(w){t.toast(`\u5BFC\u5165\u5931\u8D25\uFF1A${w instanceof Error?w.message:String(w)}`)}})()},u.click();break}case"retry":e.error="",L();break;case"save-add":{let u=r?.querySelector('[data-role="add-name"]')?.value??"",w=(r?.querySelector('[data-role="add-aliases"]')?.value??"").split(/[、,，\s]+/).map(_=>_.trim()).filter(Boolean);if(!u.trim()){t.toast("\u5148\u586B\u6B63\u5F0F\u540D\u79F0");return}z({type:"lexicon:add",groupId:n,groupName:o,canonical:u,aliases:w},"\u5DF2\u6DFB\u52A0");break}case"confirm":z({type:"lexicon:confirm",groupId:n,canonical:P},"\u5DF2\u786E\u8BA4\uFF0C\u53C2\u4E0E\u5206\u6790");break;case"delete":z({type:"lexicon:delete",groupId:n,canonical:P},"\u5DF2\u5220\u9664");break;case"archive":z({type:"lexicon:archive",groupId:n,canonical:P,archived:!0},"\u5DF2\u5F52\u6863");break;case"unarchive":z({type:"lexicon:archive",groupId:n,canonical:P,archived:!1},"\u5DF2\u6062\u590D");break;case"rename":e.mode={kind:"rename",canonical:P,value:P},x();break;case"save-rename":{let u=r?.querySelector('[data-role="rename-value"]')?.value??"";if(!P){t.toast("\u627E\u4E0D\u5230\u8981\u6539\u540D\u7684\u6761\u76EE");return}z({type:"lexicon:rename",groupId:n,from:P,to:u},"\u5DF2\u6539\u540D");break}case"merge":e.mode={kind:"merge",canonical:P},x();break;case"save-merge":{let u=r?.querySelector('[data-role="merge-target"]')?.value??"";if(!P){t.toast("\u627E\u4E0D\u5230\u8981\u5408\u5E76\u7684\u6761\u76EE");return}if(!u){t.toast("\u6CA1\u6709\u53EF\u5E76\u5165\u7684\u6761\u76EE");return}z({type:"lexicon:merge",groupId:n,keep:u,merge:P},"\u5DF2\u5408\u5E76");break}case"add-alias":e.mode={kind:"alias",canonical:P},x();break;case"save-alias":{let u=r?.querySelector('[data-role="alias-value"]')?.value.trim()??"";if(!u){t.toast("\u5148\u586B\u4E00\u4E2A\u53EB\u6CD5");return}if(!X){t.toast(`\u627E\u4E0D\u5230\u300C${P||"???"}\u300D\u8FD9\u4E00\u6761\uFF0C\u5237\u65B0\u540E\u91CD\u8BD5`);return}z({type:"lexicon:setAliases",groupId:n,canonical:P,aliases:[...X.aliases,u]},"\u5DF2\u6DFB\u52A0\u53EB\u6CD5");break}case"drop-alias":{if(!X)return;z({type:"lexicon:setAliases",groupId:n,canonical:P,aliases:X.aliases.filter(u=>u!==G)},`\u5DF2\u79FB\u9664\u300C${G}\u300D`);break}case"save-import":{let u=r?.querySelector('[data-role="import-text"]')?.value??"";z({type:"lexicon:importText",groupId:n,groupName:o,text:u},"\u5DF2\u5BFC\u5165");break}case"copy-export":{let u=r?.querySelector('[data-role="export-text"]');u&&navigator.clipboard.writeText(u.value).then(()=>t.toast("\u5DF2\u590D\u5236"));break}case"apply-seed":{at({type:"lexicon:applySeed",groupId:n,groupName:o}).then(u=>{e.lexicon=u.lexicon,t.toast(`\u5DF2\u8F7D\u5165 ${u.added} \u6761\u5185\u7F6E\u6761\u76EE${u.skipped?`\uFF0C\u8DF3\u8FC7 ${u.skipped} \u6761\u5DF2\u5B58\u5728/\u51B2\u7A81`:""}`),x()});break}case"open-harvest":e.mode={kind:"harvest"},x();break;case"start-harvest":{let u=Number(r?.querySelector('[data-role="harvest-count"]')?.value??"20"),m=r?.querySelector('[data-role="harvest-filter"]')?.value??"\u95F2\u804A\u697C",w=r?.querySelector('[data-role="harvest-status"]'),_=r?.querySelector('[data-role="harvest-dict"]')?.checked??!0,y=g;e.harvesting=!0,y.disabled=!0,y.textContent="\u6293\u53D6\u4E2D\u2026",pn({groupId:n,groupName:o,maxTopics:Math.min(60,Math.max(1,u||20)),titleFilter:m.trim()||"\u95F2\u804A\u697C",onProgress:v=>{e.harvestMsg=v,w&&(w.textContent=v)}}).then(v=>{gn(v.filename,v.json),t.toast(`\u5DF2\u5BFC\u51FA ${v.topics} \u4E2A\u697C / ${v.comments} \u5C42`),w&&(w.textContent=`\u5B8C\u6210\uFF1A${v.filename}\uFF08${v.topics} \u697C / ${v.comments} \u5C42\uFF09`),_&&H(D(v.corpus))}).catch(v=>{let O=v instanceof Error?v.message:String(v);w&&(w.textContent=`\u5931\u8D25\uFF1A${O}`),t.toast(`\u5BFC\u51FA\u5931\u8D25\uFF1A${O}`)}).finally(()=>{e.harvesting=!1,y.disabled=!1,y.textContent="\u5F00\u59CB\u5BFC\u51FA"});break}case"extract":{at({type:"lexicon:extract",groupId:n,groupName:o}).then(u=>{t.toast(`\u626B\u4E86 ${u.scanned} \u4E2A\u5386\u53F2\u5E16\u5B50\uFF0C${u.promoted.length} \u4E2A\u8BCD\u591F\u683C\u5F85\u5F52\u5E76`),L()});break}case"open-copy":{at({type:"lexicon:list"}).then(u=>{let m=(u.groups??[]).filter(w=>w.groupId!==n&&w.confirmed>0);e.mode={kind:"copy-group",sources:m},x()}).catch(u=>t.toast(u instanceof Error?u.message:String(u)));break}case"do-copy":{let u=r?.querySelector('[data-role="copy-source"]')?.value??"",m=g.dataset.mode==="replace"?"replace":"merge";if(!u){t.toast("\u5148\u9009\u62E9\u6765\u6E90\u5C0F\u7EC4");break}at({type:"lexicon:copyFromGroup",sourceGroupId:u,targetGroupId:n,targetGroupName:o,mode:m}).then(w=>{e.lexicon=w.lexicon,e.mode={kind:"list"},t.toast(m==="replace"?`\u5DF2\u8986\u76D6\u590D\u5236 ${w.added} \u6761`:`\u5DF2\u5408\u5E76\u52A0\u5165 ${w.added} \u6761${w.skipped?`\uFF08\u8DF3\u8FC7 ${w.skipped} \u6761\u51B2\u7A81\uFF09`:""}`),x()}).catch(w=>t.toast(w instanceof Error?w.message:String(w)));break}case"open-rollback":{at({type:"lexicon:snapshots",groupId:n}).then(u=>{e.mode={kind:"rollback",snapshots:u.snapshots??[]},x()}).catch(u=>t.toast(u instanceof Error?u.message:String(u)));break}case"do-rollback":{let u=g.dataset.snap??"";at({type:"lexicon:rollback",groupId:n,snapshotId:u}).then(m=>{e.lexicon=m.lexicon,e.mode={kind:"list"},t.toast(`\u5DF2\u56DE\u6EDA\u5230\u300C${m.restoredFrom?.reason??"\u5FEB\u7167"}\u300D\uFF08${m.restoredFrom?.count??0} \u6761\uFF09`),x()}).catch(m=>t.toast(m instanceof Error?m.message:String(m)));break}}}),s.addEventListener("input",c=>{let g=c.target;g.dataset.role==="filter"&&(e.filter=g.value,x())}),L(),{close:h}}var ve="ydkqsxhwzssxqbymgcczqpssqbycdscdqldylybsgjgypzjjfgcclzzbwdwzjljpfyynwjjtmyyzwzhflyppqhgccyhynjqyxxgjx\0sdsjnjjsmhml\0rxyfsnqsyzzqzgqllyjlgyzssecykyyhqwjssggyxyqyjtwkdjhychmyxjtlxjyqbyxdldwrrjjwysrldzjpcbzjjbrcfjlbczstzfxxthtrqgybdlyccscymmrfcyqzpwwjjyfcrwfdfzqpyddwyxkyjawjffxjpdftzyhhycyswccyqsclcxxwzcxnbgnnxbxlzsqsbsjpysyzdhmdzbqbzcwdzzyytzhbtsyyfzgntnxqywqykbphglxgybfmjebjhhgqtjcysxstkzglyckglysmzxyalmeldccxgzyrjxsdltjzcqkcnnjwhjczzcqljststbnxbtyxceqxgkwjyflzqlyhjqspsfxlfpbysxxxydcczylllsjxfhjxpjbcffyabyxbhczbjyclwlczggbtssmdtjcxpthyqtgljscjfzkjzjqnlzwlslhdzbwjncjzyzsqnycqyrzcjjwybrtwpyftwexcskdzctbxhyzcayjxzcfbzzmjyxxcdczottbzljwfckszsxfyrlnygmbdthjxsqqccsbxrytsyfbjdztgbcnclcyzzpsacyzqscjcshzqydxlbpjllmqxtydzxsqjtzpxlcglqdcwjbhctdjjsfxyejjtlbgxsxjmyjjqpfzasyjncydjxkjcdjszcbartcclnjqmwnqnclllkbybzzsyhqcltwlccrshllzntylnewyzyxczxxgdkdmtcedeqtsyys\0d\0d\0\0sd\0j\0hrwnqlybglxhlgtgxbqjdz\0yjsjyjcjmrnymgrcjczgjmzmgxmmryxkjnymsgmzzymklfxmbdtgfbhcjykylpfmdxlqjjsmtqgzsjlqdldgjycalcmzcsdjllnxdjffffjczfmzffpfkhkgdpkxktacjdhhzdddrrcfqyjkqccwjdxhwjlyllzgcfcqdsmlzpbjjplsbcjggdckkdezsqcckjgcgkdjtjllzycxklqccgjcltfpcqczgwbjdqydjjbyjhsjddwgfsjgdkccctllpspkjgqjhzzljplgjgjjthjjyjzczmlzlyqbgjwmljkxzdznjqsyzmljlljkywxmkjlhskjgbmclyymkxjqlbmclkmdxxkwyxwslmlpsjqjjqxyqfjtjdxmxxllcrqbsyjbgwy\0xggbcyxpjtgpepfgdjgbhbncfjyzjkjkhxqfgqzkfhygkhdkllsdjjxpqykybnqsxqnszswhbsxwhxwbzzxdmndjbsbkbbzklylxgwxjjwaqzmywsjqlcjxxjqwjeqxscwetlzhlyyysdzpyqyzcmtlshtzcfycyxyljsdcjjagyslcllyyysglqqq\0ldxzsccccadycjysfsgbfrlszqsbxjpsjwsdrckgjlgdkzjzbdktcsyqpyhstcldj\0hmxmcgxyzhjdctmhltxzxylamohyjcltyfbqqjbfbdfehtksqhzywwcnxxcdwhhwgyjlegwdmcwgfjhcsntfydolbyghqwesjpwnmlrydzsztxyqpzgcwhhnxpyhshmdqzxztdppbfyhzhhjyfdzwkgkzbldntsxhqeegzxylzmmzyjzgszxhhkhtxexxwylyapsthxdwhzydpxagkydxbynhxkd\0jnmyhylpmgocslnzhkxxlbzzlbmlsfbhhgcgyyggbhscyajtywlxtzqcwzydqdqm\0gd\0llszhlsjzwfyhqswscelqajynytlsxthazgkzzsdhlacqtwwcdgqqtddyzbcchyqzflxpslzygpzsznglydqtbdlxjtctajdkywnsyzljhhdzcwnxyzywmhychhhxhjkzwsxhdyxlyscqydpclyzwmyp\0kxyjlkzhtyhaxqsysgxasmchkdscrswjpwxsgzjlwwschs\0hsqnhzsngndaqtbaalzzmsstdqjcjktscjaxplggjhhgoxzcxpdmmhldgtybysjmxhmrzplxjzckzxshflqxctdhxezfchzccdjtcjyxqhlxdhypjqxnlsyydzozjnyxqezysjyayjkypdgxddxsppyzndlthrhhydxzjjhtcxmctlhbynyhmhzllxnamylllpdcppxhmxdkycyrdltxjchhznxzlcclylnzsxzjzzlnn\0lwhyqsnjhxyntttkyjpychhyegkcwtwlgqrlggtgtygyhpyhylqyqgcwyqkpyyyttttlhyhlltyttsplkyzxgtwgpydqqzzdqxskcqnmjjzzbxyqmjrtffbtkhzkbjdjjkdjjtlbwfzpptkqtztgpdwntpjyfalqmkgxfdclzfhzclllladpmxdjhlcclgyhdzfgyddgcyyfgydxkssebdhykdkdkhnaxxybpbyyhxccgabdqyjxdmljcsqzllpchbsxgjyndybyqspqwjlzktddtaccbkzdyzypjzqsjnkktknjdjgyepgtlfyqkasdntcyhblgdzhbbydmjragkzyheyybjmcdtyfzjjhgcjpljhldwxjjkytcyksssmtwcttqzlpbszdtwzxgzagyxtywxlhlcpbclloqmmzsslcmbjqsdzkydczxgqjdsmcytzqqlwzqzxssfpktfqmddzdsddtdwfhtdyzjaqjqkypbdjyyxtljhdrqxlxhaydhrjlklytwhllrllrcxylbwsrszzsymkzzhhkyhxksmcsyzgcjpbzbsqlfcxxxnxkxwwmsddyq\0ggqmmyhcdcttfgyyhgstttybykjdhkyjbelhdypjqnfxfdqkzhqkzbyjtzbxhfdxbdaswhawajldyjsfhbldnndnqjtjnchxfjsrfwhzfmdrfjyhwzpdjkzyjymfcyznynxfbytfwfwygdbnzzzdnytxzemmqbsqehxfzmbmflzzsrsymjgsxwzjsprydjsjgxhjjgljjynzzjxhgjkymlpeyycxysgqzswhwlyrjlpxslcxmfswwkcctnxnynpnjszhdzeptmmwywxyysywlxjqzqxzdclaeelmcpjpclwbxsqhfwwtffjtnqjhjqdxhwlbyzcfjlnlhyyjldxhhycstdywnrjtxywdrmdrqhwqcmfjdyzmhmayxjwmyzqtxdlmrspwwchajbxtgcypxyyrrclmpamgkqjszyjrmyjsnxtplnbappypylxmyzkynldgyjzczhnlmzhhanqmpgwqtzmxxmllhgdzxyhxkrxycjmffxyhjfsbssqlqxndycannmtcjcyprrnytyqnyymbmsxndlylysljnlqysxhmllyzlzjjjkymzcsfbzxxmstbjgnxyzhlsnmcqscyznfzlxbrnnnylmnrtgzqysatswryhyjzmzdhzgzdwybsscskxsyhytsxgcqgxzzbhyxjscrhmkkbscjjyjymkqhzjfnbhmqhysnjnzybknqmclgqhwlsnzswxkhljhyybqcbfcdsxdldspfzfskjjzwzxsddxjseeegjscssmgclxxhwwyllymwwwgydkzjgggtggsycknjwnjpcxbjjtqtjwdsspjxzxnzxwmelbtfsxtllxcljxjjljsxctnswxlahhhyqrwhsycsqrybyaywjejqfwqcqqcjqgxaldbzzyjgkgxpltqyfxjltpadkyqhpmatldpdzkxmtxybhblefxdleegqdymsawhzmlftwyqxlyqzljeeyxbqqffnlyxrdsctgjgxywlkllxqkcctlhjlqmkkzgcyygllljdzgydhzwxpysjbzjdzgyzzhywyfqytyzszyezklymhjjhtsmqwyzlkyywzcsrkqyqltcxwcdrjalwskzwbdcqyncjsrszjlkcdcdtlzzzacqqwzddxyplxcbqjylzlllqdtzjjyjyjzyxnyyynxjxkgdazwyrdljyyyrjlxlldyxjcykywnqcclddnyyykyckczhjxcclgzqjgjwggcqqjysbzzxyjxj\0xjfzbsbdsfnsfpzxhdwztdmpptflzzbzdmyypqjrsdzsqzsqxbdgcpzjwdwcsqzgmzhzzmwwfybpdgphtmjthzsmmbgzmbzjcfzhfzbbzmqcfmbcmcjxlgpnjbbxgyhyyjgptzgzmqbqdcgybjxlwzkydpdymgcftpfxyztzxdzxtgkmtybbclbjaskytssqyymscxfjeglsllszbqjjjaklyldlycctsxmcwfgkkbqxlllljyxtyltyxytdpjhnhgnkbyqnfjyyzbyyessessgdyhfhwtcjbsdzjtfdmxhcnjzymqwsrxjdzjqptqbbsdjggfbkjbxdgqhmgwjjjgdllthzhhyyyyyhsxwtyyyccbdbpypzyccztjpzywcbdlfwzcwjdxxhyhlhwczxjtcclcdpxdjczczlyxjjsjbhfxwpywxzptdzzbdccjhjhmlxbqxxbylrddgjrrctttgytczwmxfytmmzcwjwxjywcskybzqccttqnhxnkxxkhkfhtswoccjybcmpzzykbnnzpbthhcdlsyddytyfjpxyngfxbyqxcbhxcbsxtyzdm\0ysnxsxlhkmzxlthdhkghxxsshqyhhcjyxglhzxcsnhekdtgqxqypkdheqtykcnymyyypkqyytjxzlthhqtbyqhxbmyhsqckwwyllhcyylnneqxqwmcfbdccmljggxdqktlxkgnqcdgzjwyjjlyhhqdttnwchhxcxwheszjydjccdbqcdgdnyxzdhcqrxcbmztqcbxwgqwyybxhmbymykdyecmkkyaqyngycslfykkqgyssqyshjgjcnxkzycxsbkyxhyylctycxqthysmgscpmmgcccccmtztasmgqzjhklosjylswtmqsyqkdzljqqyplcycztcqqpbbqjzclpkhqcyyxxdtdddsjcxffllchqxmjlwcjcxtspycxndtjshjwxdqqjckxyamylsjhmlalygxcyydmamdqmlmcznnyybzkkyflmchcmlhxrcjjhsylnmtjggzgywjxsrxcwjgjqhqzdqjdzjjzkjkgdzqgjjyjylxzhxcdqhhhestmhlfsbdjsyyshfyssczqlpbdrfrztzdkyyhsctgkwdqzrkmsynbcrxqbjyfbxpzzedzcjykbcjwhyjbqdzywnyszptdkzpfpbaztklqyhbbzpnbptyzzybhnydcpjmmcycqmzjfzzdcmnlfpbplngqjtbttajzpzbbdnjkljqylnbzqhksjznggqsczkyxchpzsnbcgzkddzqanzgjkdntlzldwjljzlywtxndjzjhxyatncbgtzcsskmnjbjytsrwxcpjwjjtkhtzplbhsnjzsyjbwbzyzlstlsbjhdwwqpslmmfbjdlajyzccjtbnnrzwqxcdslqgdsdpdzhjtqqpsqlyyjzlgnhyzlctcbjtktyczjtqkbpjlgmjzdmcsgpynjzjjyyknhrpwszxmtncszzyxhbyhyzaxywkcjdllckjjtjhgcxdxyjyczbywblwqcglzgjgqrqcczssbcrpcskydznljsqgxssjmecnstjtpbdlthzwhqwqtzexnqczgwesgssbybstscsjccgbfsdqszlccglllzghzqthcnmjgyzaznmckcstjmmzckbjygqljyjppldxrgzyxccsnhshhdznlchzjjcddcbcjxlbfqbczzwpqdnhxljcthqzjgylnlszzpcjdscqqhjqkdxkpbajyemsmjtzdxlcjyryynhjbngzzkmjxltbsllrtpylcsznxjhllhyllqqzqlxymrcwcxsljmczltzldwdjjllnzggjxppskygyggbfzpdkmwghcxmcgdxjmcjsdycabxjdlnbcddygskydqtxdjjyxmsaqazdcfslqxyjsjzylblxxwxqqzbjzlfbblylwdsljhxjyzjwtdjcyfqzqzzdzsxzzqlzcdzfchwspympqzmlpplffxjjnzzylsj\0yqzfpfzksywjjjhrdjzzxtxxglghtdxcskyswmmtcwybazbjkshfhgcxmhfqhyxxyzftsjyzbxyxpzlchmzmbxhzzssyfymncwdabazlxktcshhxkxjjzjsthygxsxyyhhhjwxkzxssbzzwwhhcwtzzzpjxsnxqqjgzyzawllcwxzfxgyxyhxmkyydwsqmnjnaycyspmjkhwcqhylajjmzxhmmcnzhbhxclxtjpltxyjhdyylttxfszhyxxsjbjyayrsmxyplckdlyhlxrlnllstyzyyqygyhhsccsmzctzcxhyqfbyyrpbflfqtntszlljmhwtcjqyzwtllmlm\0wmbzzs\0zrbpdddlgjjbxccsrzqqygwcsxfwzlxccrstdzmcyggdyqsgtjmwljmymmsyhbbjdgyxccpshxnzcsbsjwjgjmppwaffyfnxhydxzylremzgzcyhsszdlljcsqfzxxkptxzgxjjgbmyyysnbtylbnlhpfzdcyfbmgqrrmsszxysgtznnyddzcdgbjafjbdknzblcsszbsgcycjszlmlrszbzzldl\0llysxsqcqlyxzlsgkbrxbrbzcycxzjzeeyfgklzlyyhgzsgzlfjhgtgwkraajyzkzqtsshjjxdcyz\0yjlzyrzdqqhgjzxsscbtgjbbfrtjxllfqwjgslqtymblpzdxtzagbdhzzrbgjhwnjtjxlksqfsmwlldqysjtxkzscfwjlbxftzlljzllqblcqmqqcgcdfpbbhzczjlpyygjdtgwdcfczqyyyqysrclqzfklzzzgffcqnwglhjycjjszlqzzyjbjzzbpdccmhjgxdqdgdlzq\0fgpsytsdyfwwdjzhysxyycjcyhzwpbygxrylybhkjksfxtjjmmckhlltnyymsyxyzpdjjycdycwmdjjkqyrhllqxpsgtlwycljscbxjyzfnmlrgjjtyzbsyzmsjyjhgfzqmsyxrszcwtlrtqzsstkxgqggsptgcdnjsgcqcqhmxggztqydjkzdlbzsxjlhrqgggthqscpyhjhhgnygkggcmjdzllcclxqsftgzslllmlcskccbljzzszmmnytpzsxqhjcjyqxyexzqzcpshgzzysxcdfgmwqrllqxrfztlystctmjcsjjthjnxtnrztzfqrhqgllgcxszzjdjlxcytsjtlnyxhszxcgjzyqpylfhdjsbpcczgjjjqzjqdybssllcmyttmqtbhjqnnygjynqyqmzgcjkpdcgmyzhqllsllclmholzgdylfzsljcqzlylzcjeshnyllqxgjxlyjyyyxnbcljsswcqqcjyllcldqyllzllbnylgqchxyyqoxccqkyjxxhyklksxaqqccqkkkkcsgyxxyqxygwtjohthxpxxxxslcyeychzzcbwqbbwjqzscszsslzylgdesjzwmymcytsdsxxscjpqqsqylyfzychdjdzywcbtjsycjkcyddjlbdjjsodzyqysqkyxdhhgqjyohdyxwgmmmajdybbbppbcmhcbljzsmtxerxjmhqdstpjdcbssmsssthjtslmmtrcplzszmlqdsdmjmqpnqdxcfynnfsdqqyxhyaykqyddlqyyysszbydslntfgtzqbzmchdhczcwfdxtmqqsphqwwxsrgjcwtjtzzqmgwjjrjhttjbbgwzfxjhnqfxxqywyyhyscdydhhqmnmtmmchbszppzzgpmzfollcfwhmmsjzttdhlmyffytzzgzyskjjxqyjzqbhmbzclyghgfmshpcfzsnclpbqsnjyzslxjfpmtyjygbxlldlxpzjypjyhhzcywhjylsjexfsszywxkzjlladyslymqjpwxxhxsktqjezrpxxzghmhwqpwqlyjjqjjzszcfhjlchhnxjlqwzjhbmzyxbdhhypylhlhlgfwlcfyytlhjjcjmscpxstkpnhjxsntyxxtestjctlsslstdlllwwyhdhrjzsfgxssyczykwhtdhwjslhtzdqdjzxxqggyltzphcsqfzlnjtclzpfstpdynylgmjllycqhynsbchylhqyqtmzybbywrfqykjsyslzdyjmpxyyssrhzjnyqtqdfzbwwdwwrxcwhgyhxmkmyyyhmsmzhngcepmlqqmtcwctmhpxjpjjhfxyyzsjzhtybmstsyjdtqqqytlhynbyqzlcxcnzwsmylkfjxlwgbypjytysylymzcktdwlgsmzsylmpwlzwxwqzssazsyxyrhssntsrapccpwcmgdhhqzdzxfjhgzttsbjhgyzlzysmyclllybtyxhbbzjkssdmalhhycfygmqypjycqxjllljgclzgqlycjcctotyxmtmshllwcgfxymzmklpszzcxhhjyslctyjcyhxsgyxckxlzwpyjpdhjwpjpwsqqxlxxdhmrslzcyzwttcxkystzshbsccstplwsscjchjlcgcjssphylhfhhxjsxallnylmzdhzxylsxlwzykcldyahzcmgdyspjtqjzlngjpsjshctsdszlblmssmnyymjqbjhrcwtyydchqljapzwbgqybkfcmjwlzllyylszydwhxpsbcmljpscgbhxlqhyrljxyswxhxzlldfhlslymjlzyflyjycdrjlfsyzfsllcqyqfgjyhyszlylmstdjcyhbzllnwlxxygyyhhmgdhxxhhlzzjzxczzzcyqzfnjwpylcpkpyypmclqkdgxzggwqbdxzzkzfbxxlzxjtpjpttbytszzdwslchzhsltjxhqlhyxxxywzyswtmzkhlxzxzpyhgchkjfsyh\0tjrlxfjxptztwhplyxfcrhxshhkjxxyhzjdxjwylhyhmjtbflkhtxcwhcfwjzfpqrxqxcyyyjygrpxgscsxngqchkzdxhflxxhjjbyzwtqxxncyjjymswyjqrmhxzwfqsylzjzgbhynshbgttcsebhxxwxyhhxyxxsqyxmlywrgyqlxbbcljsylfcytjzyhyzawlhorjmksczjxxxyxchcytryxqjddsjfslyltsffyxlmtyjmzjyyyxltzcsxqzlhzxlwyxzhdnlxxhxjcdyhlbrlmbrllaxksllljlyxxlycrylcjcgqcmtlzllcyzzpzpcyawhjjfybdyyzsepckzdqyqpbpcjpdcyzbdbbcyydycnnpjmtmlrmfmmgwygbsjgyksmdqqqztxmkqwgxllpjgtbqcdjjjfpkjkcxbljmswmdtqjxldlppbxcwkcqqbfqjczagzgmykphyyfzykndkzmbpjyxpxthlfpnyygxjdbkxnhhjhzjxstrstldxskzysybmxjlxyslbzyslhxjpfxbqnbylljqkygzmcyzzymccsl\0lhzgwfwyxzmwcxtynhjhbyymcysbmhysmhdyshqyzchmjjmzcaahcfjbbhplxtylsxsdjgjdhkxxtxxnbhnmlngsltxmrhnlxqjxmzllyswqgdlbjhdcgjyqyymhwfmjybbbyjmjwjmdpwhxqldyapdfxxbcgjspckrssyzjmslbzzjfljjjlgxzgyxyxlszqyxbexyxhgcxbpldyhwecdwwcjmbtxchxyqxllxflyxlljlssfwdbzcmyjclmsytczbchqekcqbwlcgydblqppqzqfjqdjhymmcxtxdrmjwrhxcjzclqxdyynhyyhrslsrsywwzjymtltllgtqcjzyabtckzcjyccqljzqxalmzyyyzlwdxzxqdlljshgpjfjljhjabcqzdjgthhsstcyjlbswzlxjxrwgldlzrlzqtgsllllzlymxqgdzhgbdbhzpbrlw\0x\0bpfdwo\0\0\0hlypc\0jcc\0dwbzpbzz\0cyqxldomzblzwpdwyygdstthcsqsccrsssyslfybbntyjsydfndpthtzzmbbmxlcmyffgtjjqwftmdpjwdnlbzcmmczgbdzlqlfyfhssmjylsdchdzjwjcctljcldtljjcpddpjdssdynndbjlggjzxsxnlycybjjqycbylzcfzppgkcxzdzfztjjfgsjxzbnzyjqttyjwhtyczhymdjxttmpxsplzcdwslshxybzgtfmmcjtacbbmgdkwycyzcdszzyhflyctygwhkjyylsjcxgywjcbllcsnddbtzbsclyzczzssqdllmqyyhfllqllxfdyhabxggnywyypllsdldllbjcyxjzmlhljdxyyqytdlllbbgbfdfbbbjzzmdpjhgclgmjjpgaehhbwcqxaxhhhzchxyphjaxhlphjpgpzjqcqzgjjzzgzdmqyybdzphyhybwhazyjhykfgdpfqsdlzmljxjpgalxzdaglmdgxmmzqytxdxxpfdmmssympfmdmmkxksyzyshdzkjsysmmzzzmsydnzzczxbplstmddnmxckjmztyymzmzzmsqhhdccjemxxkljstgwlsqlyjzllsjssdbpmhnlyjczyhmxxhhzcjmdhxtkgrmxfwmcgmwkdcksxqmmmfzzydkmsclcmpcgmwspxqpzdsslcjkyxtwlgjyahzjgzqwcsnxyhmmpmlkjxmhlmlgmxctkzmjjyszjsyszhsyjzjcdajzybsdqjzgwzkgxfkdmsdjlfmehkzqkjpeypzyszcdwyjffmzjylttdzzefmzlbnpplplpbpszalltylkckqzkgenqlhagyxydpxlgsxqqwq\0kxqclhyxxmlyccwlymqysky\0hlcjnszkpyzkcqzqljbdhdjhlasqlbydwqlwdnbqcryddztjybkbwszdxdtnpjdtctqdfxqqmgnseclstbhpwslctxxlpwydzklzygzcqapllkccylbqmqczqcljslqzdjxldthpjqdljjxzqdjyzhkzljcyqdyjppypeakjyrmpcbymcxkllzllfqpylllmbsgjcysslrsysqtmxyxqqzbdzrysyztffbzzsmzqhzssccmlyxwtpzgxzjgzgsjsgkddhtqggzllbjdzlcbchyxyzhzfyxxyzymsdbzzyjgtsmtfxqyxjssdgslnmdlrytzlryylxqhtxsrtzcgzxbnqqzfhykmzjbzymkbpnlyzpblmcnqyzzdsjzhjctshhyzzjrdyzhnfxglfxslkgjtctssyllgzrzbbjzzklpkbczyslxyxbjfpnjzzxcdwxzyjxzzdjjgggrsrjkmsmzjlsjywqs\0yhqjsxpjztzlsnshrnypjtwchklbsrzlcxwjqxqkysjycztlqzybbybwkjqdwwyzcytjcjxckcwdkkzhsgkdzxwwyyjqyytcytdjlxwkcckklcclzcqqdzlqlcsfqchqhsfsmqzzllbjjzbsjhtsjdysjqjpdlzcdcwjkjzzlpycgmzwdjjbsjqzsyzyhhxcbbjydssddzncglqmbtsfcbfdzdlznfgfjgfsmptjqlmblgqcyyxbqkdjjqsrfkztjdhczklbsdzcfytplljgjhtxzcsszzxstcygkgckgyoqxjplzpbbgtgyjzgczjszlbjlsjfzgkqqjcgyczpzqtldxrjxbsxxpzxhszyclwdxjjhxmfczpfzhqhqmqgkylyhtycgfrzgnqxcgpdlbzcsczqlljblhbdcypzzppdymtzsgyhckcpzjgslclnscdsldzxbmsdlddfjmkdjdhslzxlszqpqpgjllybdszgqlbzlslkyyhzttncjyqtzzfszqztlljtyyllqllqyzqlbdzlslyyzymdfszsnhlxznczqzbbwskrfbcyzmthblgjpycnzcstlxshtzcyzlzblfeqhlxflcjlyljqcbzlzjghsstbrmhxzhjzclxfnbgxgtqjcztmsfzkjmssnxljkbhszxntnlzdntlmsjxgzjgjczxyhyhwrwwqnztnfjscpzshzjfyrdjsfscjzhjfzqzchzlxfxsbzqlzsgyfttdcszxzjbqmszkjrhxjzcgbjkhcggtjkjqglxbxfgtrtylxjxgdtsjxhjzjjcwzlcqsbtxhqgxtxxhxftsdkfjhzyjfjxrzcdlljcqsqqzjwqxswqtwgwbzcgcllqzbclmqjtzgzxzxljfrmyzflxyszxxjkxrmjdzdmmyxbsqbhgzmwfwtgmxlzbyytgzyccdxyzxswg\0yjyznbgpzjcqsyxcxrtfyzgrhztxszzthcbfclsyxzlzqmzlmplmxzjssflbysmyqsxjzxrxsqzzzssljflczjrcrxhhzxqwdshxsjjhqcxjbdynsysxjbqlpxzzpymlxzkyxlxcjlcycrxzzlldlllsjyhzxhyjwkjrwyhcpsgnrzlfzwfzznsxgxflzsxzzzbfcsyjdbrjkrdhhgxjljjtgxjxxstjtjxlyxqfcsgswmsbctlqzzwlzzkxjmltmjwhsddbxgzhdlbmyjfrzfsgclyjbpmlysmsxlszjqqhjzfxgfqfqbpxzgyyqxgztcqwyltlgwwwwhwlfsfgzjmgmgbgtjfsyzzgzyzaflsspmlbflcwbjzcljjmzlpjjlymqdmylyfbgygqzmlyzdxqyxrqqqhsxyyqqygjtyxfsfsllgnqcyhycwfhcccfxbylypllzqxxxxxkqhhxshjzcfdsczjxcpzwhhhhhapylhalpqafyhxdyllkmzqgggddesrenzltzgchyppcsqjjhclljtolnjpzljlhymheydydsqycddhgzpndzclzywllznteytgxlhslpjjbdgwxpcdntjcklkclwkllcasstknzdnqnttlyyzssysszzryljqkcgbhhcrxrzydgrgcwcgzhffbppjfzynakrgywyqpqxxfkjtszzxswzddfbbqtbgtffznpzfpzxzpjszbmqhqcyxyldkljnypkygggdcjxxeahpnzgztzcmxcxmmjxnkszqnmnlwbwwxjjrhclstmcsjdzcxxtpcnpdtnnpglllzcjlspblpgjcdtnjnlyyrszffjfqwdpgzdwmrzcclodaxnssnyzrestyjwjyjdbcfxnmwttbqlwstszgybljpxglboclgpcbjftmxzljylzxcltpnclckxtfzjswcrxsfyszdkntlbyjcyjllstgqcbxnwzxbxklylhzlqzlnzcqwgzlgzjncjgcmnzzgjdzxtzjxycyycxxjyyxjjxsssjstssttppghtcsxwzdcsyfptfbchfbblzjclzzdbxgcxlqpxkfzflsyltywbmnjhskbmddbcysccldxycddqlyjjhmqllcsgljjsyfpyycayldjantqjpwycmmgqyysxdhqmzhszxpftwwzqswqrfkjlxjqqyfbrxjhlfwjgzyqacmyfrhccybyqwlpexcczsdyrlttdmqlykmbbgmyyjprkznpbsxyxbhyzdjdnghpmfsgbwfzmfqmmbzmzzcjjlcnyxyqgmlrygqccyhzlwjgcjchgmcjjfyzzjhycfrrcmtzqzxhfqgdjxccjeaqcrjyhpljlszdjrbcqhqdzrhylyqjsymhzydwldfryhbbydtssccwbxglpzmlzztqsscpjmmxjcsjytycwhycjwynsxlpemwjnmkllswtxhyyy\0cmmcwjdqdjzglljwjnkhpzggflccsczmcbltbhbqjxqdjpdjqtghglfqawbzyzjltstdhqhctcbchflqmpwdshyytqwcnztjtlbypbpdyyyxsqkxwyyflxxncwcsybmaelykkjmzzzbrxyaqjfljpfhhhxtzzxsgqqmhspgdzqwbwpjhzjdyjcqwzkthxsqlzyymysdzgrxckkhjlwpysyscsyzlrmlqsyljxbcxtlhdqzpcycykpppnsxfyzjjrcemhszmsxlxglrwgcstlrsxbygbzgztcpldjlslylymdtmtzpalcxpxjcjwtcyyzlblxbzlqmyljpghdslssdmhmbdczsxwhamlczcpjmcnhjyjnsygchskqmzzqdllkablwjqsfmocdxjrrlyqzhjmybyqlrhetfjzfrfksryxfjdwdsxxswsqjyslyxwjhsnlxyyxhbhawhhjcxwmyljcsqlkydttxbzsxfdxgxsjkhsxxybssxdpynzwrptjzczenygcxqfjykjbdmljcmqqxloxslyxxlylljdzbtymhbfsttqqwlhogyblscalzxqlhtwrrqhlstmypyxjjxmqsjpnbryxyjllyqylthylqyfmlgljdmllhfzwkzhljmlhljklj\0tlqxylmbhhlnlsxqchxcfxxlhyhjjgbyzzkbxscqdjqdsxjzsygzhhmgsxcsymxfebcqwwrbpyyjqtyqcyjhqqzyhmwffhgzfrjfcdbxndqyzpcykhjlfrzgpbxzdbbgzqstlgdtylcqmgchhmfywlzyxkjlypjhsywmqqgqzmlzjnsqxjqsyjtcbehsxfssfxzwfllbcyyjdytdthwzzfjmqqyjlmqsxlldttkhhybfpwdyysqqrnqwlgwdebdwcyygcdlkjxtmxmyjsxhybrwfymwfrxyymxysctzzdfykmldhqdlwyqnlcryjblpsxcxywlsbrrjwxhqybhtydnhhgmmywytzcsqmdssccdalwztcpqpyjllqzyjswxwzzmmglmxclmxczmxmzsqtzppjqblpgxjzhbljjhycjsnxwcxsccdlxsyjdcqcxslqyclzxlzzxmxqrjmhrhzjphmfljlmlclqnldxzlllfypngjysxcqqdcmqjzzxhnpnxzmekmxxykyqlxsxtxjxyhwdcwdzhqyybgybcyscfgfsjnzdrzzjzxrzrqjjymcanhrjtldbpyzbstjhxxzypfdwfgzzrpymtngxzqbyxmbbfcckrpjjbjegrzgyclkhzdxkknsjkcljspjyyzlqqjybzssqlllkjbcbktylccddblsppfylgydtzjyqggkqttfcxbdkdxxhybbfytyhbclpdytgdhryrnjsbtcsnyjqhklllzslydxxwbcjqsbxbfjzjcjdzfbxxbrmlazgcsnclbjdstblfrz\0swsbxbcllxxlzdjzsjpylyxyyfqf\0fbhjjjgbygjpmmmpssczjmtlyzjxswxtyledqpjmygqzjgdjlqjwjqllsdgjgygmscljjxdtygjqjqjcjzcjgdzdshqgsjggcjhqxsnjjzzbxhsgzxcxyljxyxyydfqqjhjfxdhctxjdrxysqtjxyefyyssyxjxncyzxfxcsyszxyyschshxzzzgzzzgfjdldylnpzgyjyztyqzpbxqbdztzczyxxyhhscxshcggqhjhgxwsctmzmlhyxgebdylzkkwytjzrclekestdbcykqqsayxcjxwwgsbhjszydhcsjkqcxswxfctynydpzcczjqtzwjqdzzzqzljchlsbhbydxpsxshhezdxfptjqyzzxhyaxncfzyyhxgnxmywxtzsjbkhhgymxmxqcxtsbcqsjyxhtyylybcqlmmszmjzjllcogxzaajzyhjmchhcxzsxzdznleyjjzjbhzwzzsqtjpsxztdsxjjjznyazphhyysrrqdthzhayjyjhdzjzlswclybzyecwcycrylcxnhzydzydyjdfrjjhtrsqtxyxjrjhojynxelxsfsfjzghpzsxzszdzcqzbyyklsgsjhczshdgqgxyzgxchxzjwyqwgyhksseqzzndzfkwysstclzstsymcdhjxxyweyxczaydmpxmdsxybsqmjmzjmtzqlpjyqzcgqhxjhhhxxhlhdldjqcldwbsxfzzyyschtytyjbhecxhjkgjfxbhyzjfxhwhbdzfyzbcapnpgnydmsxhkmmmamlnbyjtmpxyjmcthjbzyfcgdyhwphftgzzezsbzegpbmdskftycmhbllhgpzjxzjgzjyjzsbbqsczzlzccstpgxmjsfdcczjzdjxcybzlfcjsazfgszlybcwzzbyzdzypswyjgxzbdsysxlgzbzfygczxbzhzftpbgzgejbstgkdmfhyzzjhzllzzgjqzlsfdjsscbzgpdlfzfzszyzyzsygcxsntxchczxtzzljfzgqsqyxzjqccccdjcdxzjyqjqcgxztdlgscxzsyjjqtcclqdqztqchqqjzyezzzpbkkdgfcjfztypqyqttyjlmbdktjcpqzjdzfpjsbnjlgyjdxjdzqkzgqkxdlbzjtcjdqbxdjjjstcjnxbxcmslyjcqmtjjwwcjjnjnlllhjcwqtbzqyczczpzzdzyddcyzdzccjgtjfcdprntctjdcqtqndtjnplzbcllctdsxkjzqdpzlbznbtjdcxfczdbccjjltqqpldcgztbbzjcqdcjwynllzlzccdwllxwzlxrxntqjczxkjlsgdfqtddglrlajjtklymkqlldzytdyyjygjwyxdxfrskstcdenqmrkqzhhqkdldazfkypbggpzrebzzykyqspegjjglkqzzzslysywyzwfqznlzhlzhwcgkypqgnpgblplrrjyxcccgyhsfzfwfzywtgzxyljczwhxzjzblfflgskhyjdeyjhlpllllcygxdrzelrhgklzzyhzlyqszzjzqljzflnbhgwlczcfjwspyxnlzlxgccpzbllcxbbbbxbbcbbcrnnzccyrbdsyldcgqyyqxygmqzwtzydyjhyfwdehzdjywlccctzyjjcdedpzdztsy\0jhdymbjnyjzlxtsstphndjxxbyxqtzqddtjtdyztgwscszqflshlglbczbhdlyzjyckwtydylbnydsdsycctyszyyebgexhqddwnygyclxtdcystqmygzasccszzddlcclzrqxyyeljsbymxshztembbllyyllytdqyshymrqxkfkbfxnxsbychxbwjyhtqbpbsbwdzylkgzskyghxzjhhxjxgnljkzlyycdclfwfghljgjybxblybxqpqgztzplncybxdjyqydymrbesjyyhkxxstmxrczzywxyhybmcflyzhqyzmqxdbxbzwzmslpdmyckfmzklzcyqyczlhxfzlydqzpzygyjyzmdxdzfyfyttqtchgsfczmlccytzxjcytjmkslpzhysnwllytpzctzzcktxdhxxtqcypksmqccyyazhtjpcylzlyjbjxtpnyljyynrxcylmmnxjsmybcsysslzylljjgyldzdpqhfzzblfndsqkczfyhhgqmrdsxycstxnqqrpyjbfcxdyqfbnxejdgyqbsrcnfyyqpghyjdyzxgrhtkyleqdzntsmgklbsgbpyszbydjzsstjzstxzbhbscsbzczptqfzmqflypybbjgszmxxdjmtsyskkbjtxhjcegbsmhyjzcxtmljyxrzzqscxxqptzhmkdxxxjcljprmyygadyskqlsadhrskqxzxztcxhztlmlwxybwsyctbhjhjfcwzsjwwtkzlxqshlyczjxemplprcgltbzztlzjcyjgdtslklpllqpjmzpapxyzlaktkdnczzbncctdqqzjyjgmctxldgcszlmlhbglkfbnwzhdxphlfmkyclgxdtwzfrjejctzhydxykshwfzcqshknmqqhtchymjdjskhxzjzbzzxympajqmcdbxlsklyynwrtsqgscbpdbsgzwyhtlkssswgzzlyytnxjgmjszsxfwnlsoztxgxlsammlbwldqcylakqcqstmycfjbslxclzjclxxksbzqzlhjphqplsxscgslnhpsfqqxtxjjzlqldxzjjzdyydjnzptfcdskjfsljhylzqjzlbthydgdjfdbyazxdzhzjnhhqbygnxjjqczmlljzkspldsclbblxklelxjlbjycxjxgcnlcqplzlznjtzljgyzdzpltqcssfdmnycxgbtjdcznbgbqyqjwgkfhtnbyqzqgbkpbbyzmtjdytblsqmbsxtbnpdxklemyycjynzdtldykzzxtdxhqshygmzsjycctayrzlpwltlkxslzcggexclfxlkjrtlqjaqzncmbqdkkcxglczjzxjhptdjjmzqykqsecqzdshhadmlzfmmzbgntjnnlhbyjbrbtmlbyjdzxltjlpldlpcqdhlhzlycblcxccjadjlmcmmsshmybhbskkbhrsxxjmxsdznzpxlbbrhgghfchgmsklltsjyycqlcskywyehywhbhqywbawykqldq\0tntkhqcgdqktgpkxhcpdhtwtmssyhbwcrwxhjmkmzngwtmlkfghkjyldyycxwhyeclqhkqhttqkhffldxqwytyydesbpkyrzpjfyyzjceqdzzylattbbfjllcxdlmjsdxegygsjqxcwbxsszpdyzcxdnyxpfzqdlyjccpltxlsxyzyrxcyyydylwwndsahjsygyhgywwaxtjzdaxysrltdpssyxfnejdxyzhlxlllzhzsjnyqyqjxyjghzgjcyjchzlycdshhsgczyjgcllnyzcjyyxnfsmwfpylcyllabwddhwdxjmcxztzpmlqzhsfhzynstlldywlslxhymmylmbwwkyxyadtxylldjpybpwfxjmmmllhafdllaflbhhhbqqltzjcqjjdjtffkmmmpymhygdcqrddwrqjxnbysnmzdbxytbjhpybygtjxaahgqdqtmbstqjkbtspkjlxrbeqqhqmjjbdjwtgtbxpgbktlgqxjjjcdhxqdwjlwrfmqgwqhckryswgbtgygbwsdwdwrfhwytjjxxxjyzyslphyypayxhydqqxshxyxeskqhywbdddpplcjlhqeewjksyykdyplfjthkjltcyjhhjttbltzzcdlthqkcjqysteeywkyzyxxyysddjkllpwmcyhqgxyhcrmbxpllnqydqhxsxxwgdqbshyllpjjjthyjkyphthyyktyezyenmdshlcrpqfbgfxzbsbtlgxxjbswyysksflxlpplbbblbsfxfyzbsjssylpbbffffsscjdstzsxtryycyffsyzyzbjtbctsbsdhrtjhbytcxyjeylxcbnebjdsysyhgsjcbxbydfzwgenyhhthjhaxfwgcstbgxklstywmtmbyxjskzsxdyjrcytwxzfhmymcxlznsdjtttxrycfyjsbsdyerxhgjxbbdeynjghxgckgscymblxjmsznskgxfbnbbthfjaafxyxfpxmyfhdttcxzzpxrsywzdlybbktyqwqjpzypzjznjpzjlztfysbttslmptzrtdxqsjehbzylzdhljsqmlhtxtjecxslzzspktlzkqqyfsygywpcpqfhqhytqxzkrsgtgsqczlptxcdyyzssqzslxlzmacpcqbzyxhbsxlzdltcdjtylzjyytpzylltxjsjxhlbmytxcqrblzssfjzztnjydxmyjhlhpblcyxqjqqkzzscpzkswalqsplcczjsxgwwwygyatjbbctdkhxhkgtgpbkqyslbxbbckbmllxdzstbklggqkqlsbkkdfxrmdkbftpzfrtbbmfeeqgxkjpzsstlbztpszqzsjthljqlzbpmsmmsxlqqnhknblrddnhxdkddjcyygyfxgzlgsygmjqgkhbpmxyxlytqwlwgcpbmjxcyzydrjbhtdjyejshtmjsbyplwhlzffnypmhxqhpltbqpfbjwjdbygpnxtbfzjgsdctjshxeawzzylltyybwjkgxghlfkxtjtmszsqynzggswqsphtlsskmclzxyszqqxncjdqgzdlfnykljcjllzlmzznhydsshthxzlzjbbhqzwwycrdhlyqqjbeyfsjxthsrxwjhwpslmssgzttyeyqqwrslalhmjtqjsmxqbjjzjxzyzkxbyqxbjxshzssfglxyxzxfghkzszggylclsarjxhslllmzxelglxydjytlfbhbpnlyzfbbhptgjkwetzhkjjxzxxglljlstgshjjyqlqzfkcgnndjsszfdbctwwseqfhqjbsaqtgypjlbxbmmywxjslzhglzgnyfljbyfdjfrgsfmbyzhqfbwjsyfyjjphzbyyzffwodjrlmftmlbzgycqxcdjygzyyyydytydwegazyhxjlzyyhlrmgrjxzclhneljjthtbwjybjjbxjjtjteekhwslzplpsfazpqqbdlqjjtyyqlyzkdksqjyyjzldqcgjqyzjsycmraqthtejmfctyhypkmhycwjdcfhyyxwshctxrljgjshccyyyjltkttytmxgtcjtzayyoczlylbszywjytsjyhbyshfjlygjxxtmzyyltxxypzlxyjzyzyypnhmymdyylblhlsyygqllnjjymsoycbzgdlyxylcqyxtszegxhzglhwbljheyxtwqmakbpqcgyshhehqcmwyywljyjhyyzlljjylhzyhmgsljljxcjjyclycjbcpzjzjmmylcjlnqljjjlxxjmlszljqlycmmhcfmmfpqqmfxlqmcffqmmmmhmz\0fhhjgtthhkhslnchhyqdxtmmqdcydyxyqmyqylddcyyydazdcymdydlzfffmmycqcwzzmabtbyctdmndzggdftypcgcyttssffwbdtzqssystwjjhjytsxxylbyqhwwhxezxwznnqzjzjjqjccchyyxbzxzcyjtllcqxynjycyycynzzqyyyewyczdcjycchyjlbtzyycqwlpgpyllgkdldlgkgqbgychjx\0";var co=19968+ve.length-1,po=/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u{20000}-\u{2fa1f}]/u;var uo=/^[a-z0-9]+$/,mo=/[a-z0-9]/,yn=/\s+/g,fn=/\s+/;function ee(t){if(!t)return"";let e="";for(let n=0;n<t.length;n+=1){let o=t.codePointAt(n);if(o===void 0)break;if(o>65535&&(n+=1),o>=19968&&o<=co){let s=ve[o-19968];s&&s!=="\0"&&(e+=s);continue}o>=65&&o<=90?e+=String.fromCharCode(o+32):(o>=97&&o<=122||o>=48&&o<=57)&&(e+=String.fromCharCode(o))}return e}function go(t,e){let n=t.trim();if(!n)return"";let o=n.split(fn);return e?o.map(s=>{let r=s.toLowerCase();return Object.prototype.hasOwnProperty.call(e,r)?e[r]??s:s}).join(" "):o.join(" ")}function $e(t,e,n){let o=go(e,n);if(!o)return!0;let s,r,b,i=()=>s??=t.toLowerCase(),h=()=>r??=i().replace(yn,""),j=()=>b??=ee(t);for(let l of o.split(fn)){if(!l)continue;let L=l.toLowerCase(),z=L.replace(yn,"");if(h().includes(z))continue;let M=uo.test(L),C=po.test(l);if(!(M&&j().includes(L))){if(C&&!M&&mo.test(L)){let f=ee(L);if(f&&j().includes(f))continue}return!1}}return!0}async function B(t){let e=await chrome.runtime.sendMessage(t);if(e&&typeof e=="object"&&e.ok===!1)throw new Error(e.error??"\u64CD\u4F5C\u5931\u8D25");return e}function bn(t){let e=null,n=!1,o=!1,s=null,r=null;function b(){r!==null&&(window.clearInterval(r),r=null)}function i(){b(),!(typeof window<"u"&&window.__DA_ANDROID__)&&(r=window.setInterval(()=>{try{e?.postMessage({action:"ping"})}catch{}},2e4))}function h(){if(!n){try{e=chrome.runtime.connect({name:"task-watch"})}catch{j();return}e.onMessage.addListener(l=>{l?.type==="task"&&l.task?t.onTask(l.task):l?.type==="batch"&&l.batch&&t.onBatch(l.batch)}),e.onDisconnect.addListener(()=>{chrome.runtime.lastError,e=null,b(),!n&&j()});try{e.postMessage({action:"watch",topicId:t.topicId,groupId:t.groupId})}catch{}i(),o&&t.onReconnect?.(),o=!0}}function j(){n||s!==null||(s=window.setTimeout(()=>{s=null,h()},1500))}return h(),{close:()=>{n=!0,b(),s!==null&&window.clearTimeout(s);try{e?.disconnect()}catch{}e=null},rewatch:l=>{t.topicId=l.topicId,t.groupId=l.groupId;try{e?.postMessage({action:"watch",topicId:l.topicId,groupId:l.groupId})}catch{}}}}function xn(t){return t?t.state==="queued"||t.state==="running"||t.state==="paused":!1}async function Ot(t){try{let n=(await B({type:"history:get",topicId:t})).entry;return n?{result:n.result,stats:n.stats,citations:n.citations??[],aliases:n.aliases??{groups:[]},topLiked:n.topLiked??[],title:n.title,url:n.url,total:n.total,lastCommentId:"",incremental:{isIncremental:!1,added:0,note:"\u5386\u53F2\u8BB0\u5F55"},mode:{mode:n.result.mode,reason:"\u5386\u53F2\u8BB0\u5F55"},warnings:n.warnings??[],calls:n.calls??0,tokens:n.tokens??{prompt:0,completion:0},analyzedAt:n.analyzedAt,postDate:n.postDate,note:n.note,followups:n.followups??[],hiddenTopics:n.hiddenTopics??[],provider:n.provider}:null}catch{return null}}var ho={chat:"\u95F2\u804A",event:"\u4E8B\u4EF6",mixed:"\u6DF7\u5408"},zn={zj:"\u5F20\u6770",zs:"\u5468\u6DF1",ych:"\u6F14\u5531\u4F1A",yz:"\u97F3\u7EFC",lj:"\u6D6A\u59D0",pg:"\u62AB\u54E5",gs:"\u6B4C\u624B"};function yo(t){if(!t)return"";let e=new Date(t),n=o=>String(o).padStart(2,"0");return`${e.getFullYear()}-${n(e.getMonth()+1)}-${n(e.getDate())} ${n(e.getHours())}:${n(e.getMinutes())}`}function fo(t){if(!t)return"";let e=new Date(t);return`${e.getMonth()+1}/${e.getDate()} ${String(e.getHours()).padStart(2,"0")}:${String(e.getMinutes()).padStart(2,"0")}`}function bo(t){return t.split(/[：:]/)[0]?.trim()??""}function wn(t,e,n){let o=new Blob([e],{type:n}),s=URL.createObjectURL(o),r=document.createElement("a");r.href=s,r.download=t,document.body.appendChild(r),r.click(),r.remove(),URL.revokeObjectURL(s)}var xo={total:0,declaredTotal:0,topicCommentsCount:0,authors:0,topSpeakers:[],top5Share:0,startAt:"",endAt:"",spanHours:0,avgIntervalMinutes:0,charsTotal:0,avgChars:0,medianChars:0,shortCount:0,repeatCount:0,noiseCount:0,questionCount:0,linkCount:0,photoComments:0,foldedCount:0,likesSum:0,withLikes:0,maxLikes:0,p50Likes:0,p90Likes:0,zeroLikeRate:0,ipDistribution:[],heat:[]};function zo(t){return{...xo,...t??{}}}function jn(t){let e=document.createElement("div");e.className="da-drawer-backdrop",e.innerHTML=`<section class="da-drawer" role="dialog" aria-label="\u5386\u53F2\u8BB0\u5F55">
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
  </section>`,(t.container??t.shadow).appendChild(e),Q("history",!0,T);let n=e.querySelector('[data-role="body"]'),o=e.querySelector('[data-role="sub"]'),s=e.querySelector('[data-role="title"]'),r=e.querySelector('[data-role="search"]'),b=e.querySelector('[data-role="actions"]'),i="history",h=[],j=[],l="",L=50,z=new Set,M=new WeakMap,C="",f=null;function T(){Q("history",!1),e.remove(),t.shadow.removeEventListener("keydown",D,!0)}function D(y){y.key==="Escape"&&(y.stopPropagation(),T())}t.shadow.addEventListener("keydown",D,!0);function H(y){let v=M.get(y);if(v!==void 0)return v;let O=[y.title,y.headline,y.groupName,...y.topEntities,...y.hotComments,...y.highlights,ee(y.title)].join(" ");return M.set(y,O),O}function F(y){return`<button class="da-mini primary" data-act="open" data-id="${p(y)}">\u67E5\u770B</button>
        ${C===y?`<button class="da-mini soft-warn" data-act="delete-confirm" data-id="${p(y)}">\u786E\u8BA4\u5220\u9664</button>
               <button class="da-mini" data-act="delete-cancel" data-id="${p(y)}">\u53D6\u6D88</button>`:`<button class="da-mini" data-act="delete" data-id="${p(y)}">\u5220\u9664</button>`}`}function V(y){if(!n||!y)return null;for(let v of Array.from(n.querySelectorAll(".da-history-row[data-row-id]")))if(v.dataset.rowId===y)return v;return null}function K(y){let O=V(y)?.querySelector(".da-lex-actions");O&&(O.innerHTML=F(y))}function k(y){o&&(o.textContent=l?`\u5339\u914D ${y} / ${h.length} \u6761 \xB7 \u652F\u6301\u62FC\u97F3\u7F29\u5199`:`\u5171 ${h.length} \u6761 \xB7 \u52FE\u9009\u540E\u53EF\u6279\u91CF\u5BFC\u51FA`)}function E(y){let v=y.topEntities.map(bo).filter(Boolean).slice(0,5).map(et=>`<i class="da-badge">${p(et)}</i>`).join(""),O=y.topicId===t.currentTopicId,W=Date.now()-y.analyzedAt<36e5,N=z.has(y.topicId)?"checked":"";return`<div class="da-history-row" data-row-id="${p(y.topicId)}" data-search="${p(H(y))}">
      <input type="checkbox" class="da-check" data-act="pick" data-id="${p(y.topicId)}" ${N} />
      <div class="da-lex-main">
        <div class="da-lex-name">${p(y.title||y.topicId)}
          <i class="da-badge ai">${ho[y.mode]??y.mode}</i>
          ${W?'<i class="da-badge manual">\u65B0</i>':""}
          ${O?'<i class="da-badge">\u5F53\u524D\u9875</i>':""}
        </div>
        <div class="da-muted" style="font-size:12px">
          ${y.postDate?`\u5E16\u5B50 ${p(y.postDate.slice(0,10))} \xB7 `:""}\u5206\u6790\u4E8E ${p(yo(y.analyzedAt))} \xB7 ${y.total} \u5C42 \xB7 ${y.topicCount} \u4E2A\u8BDD\u9898
        </div>
        <div class="da-topic-desc" style="font-size:12px">${p(y.headline||"")}</div>
        ${v?`<div style="margin-top:4px">${v}</div>`:""}
      </div>
      <div class="da-lex-actions">${F(y.topicId)}</div>
    </div>`}function A(){let y=C;C="",f!==null&&(window.clearTimeout(f),f=null),y&&K(y)}function x(y){A(),C=y,K(y),f=window.setTimeout(()=>{C="",f=null,K(y)},3e3)}function c(y,v){let O=document.createElement("div");O.className="da-undo-toast",O.innerHTML=`<span>${p(y)}</span><button class="da-mini" data-act="undo">\u64A4\u9500</button>`;let W=window.setTimeout(()=>O.remove(),5e3);O.querySelector('[data-act="undo"]')?.addEventListener("click",()=>{window.clearTimeout(W),O.remove(),v()}),e.appendChild(O)}function g(){if(!n)return;let y=h.filter(W=>l?$e(H(W),l,zn):!0),v=l?y:y.slice(0,L),O=!l&&y.length>v.length;n.innerHTML=h.length===0?'<div class="da-muted">\u8FD8\u6CA1\u6709\u5386\u53F2\u8BB0\u5F55\u3002\u5206\u6790\u8FC7\u7684\u5E16\u5B50\u4F1A\u81EA\u52A8\u5B58\u5728\u8FD9\u91CC\u3002</div>':y.length===0?`<div class="da-muted">\u672A\u627E\u5230\u5339\u914D\u8BB0\u5F55${l?`\uFF1A\u300C${p(l)}\u300D`:""}</div>`:`${v.map(E).join("")}${O?`<div style="text-align:center;padding:8px 0"><button class="da-mini" data-act="show-all">\u663E\u793A\u5168\u90E8 ${y.length} \u6761\uFF08\u5F53\u524D ${v.length} \u6761\uFF09</button></div>`:""}`,k(y.length)}async function q(){if(n){n.innerHTML='<div class="da-muted">\u8BFB\u53D6\u4E2D\u2026</div>';try{h=(await B({type:"history:list"})).entries??[],L=50,z.clear(),g()}catch(y){n.innerHTML=`<div class="da-error">${p(y instanceof Error?y.message:String(y))}</div>`}}}async function $(y,v){let O=v?.textContent??"";v&&(v.textContent="\u8F7D\u5165\u4E2D\u2026",v.disabled=!0);try{let N=(await B({type:"history:get",topicId:y})).entry;if(!N){t.toast("\u8FD9\u6761\u8BB0\u5F55\u8BFB\u4E0D\u51FA\u6765");return}t.onOpen({result:{...N.result,topics:N.result?.topics??[],hotComments:N.result?.hotComments??[],highlights:N.result?.highlights??[],caveats:N.result?.caveats??[]},stats:zo(N.stats),citations:N.citations??[],aliases:N.aliases??{groups:[]},topLiked:N.topLiked??[],title:N.title,url:N.url,total:N.total,lastCommentId:"",incremental:{isIncremental:!1,added:0,note:"\u5386\u53F2\u8BB0\u5F55"},mode:{mode:N.result.mode,reason:"\u5386\u53F2\u8BB0\u5F55"},warnings:N.warnings??[],calls:N.calls??0,tokens:N.tokens??{prompt:0,completion:0},...N.costCny!==void 0?{costCny:N.costCny}:{},analyzedAt:N.analyzedAt,postDate:N.postDate,provider:N.provider}),T()}catch(W){t.toast(`\u8F7D\u5165\u5931\u8D25\uFF1A${W instanceof Error?W.message:String(W)}`)}finally{v&&v.isConnected&&(v.textContent=O||"\u67E5\u770B",v.disabled=!1)}}async function P(y){try{let v=await B({type:"history:exportHtml",topicIds:y.length?y:void 0});if(!v.count){t.toast("\u6CA1\u6709\u53EF\u5BFC\u51FA\u7684\u8BB0\u5F55");return}let O=`douban-history-${new Date().toISOString().slice(0,10)}.html`;wn(O,v.html,"text/html;charset=utf-8"),t.toast(`\u5DF2\u5BFC\u51FA ${v.count} \u6761`)}catch(v){t.toast(`\u5BFC\u51FA\u5931\u8D25\uFF1A${v instanceof Error?v.message:String(v)}`)}}async function G(y){try{let v=await B({type:"history:export",topicIds:y.length?y:void 0});if(!v.entries?.length){t.toast("\u6CA1\u6709\u53EF\u5BFC\u51FA\u7684\u8BB0\u5F55");return}wn(`douban-history-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify(v.entries,null,2),"application/json"),t.toast(`\u5DF2\u5BFC\u51FA ${v.entries.length} \u6761 JSON`)}catch(v){t.toast(`\u5BFC\u51FA\u5931\u8D25\uFF1A${v instanceof Error?v.message:String(v)}`)}}function X(){let y=document.createElement("input");y.type="file",y.accept=".html,.htm,.json",y.onchange=()=>{(async()=>{let v=y.files?.[0];if(v)try{let O=await v.text(),W=[];if(v.name.endsWith(".json")){let et=JSON.parse(O);W=Array.isArray(et)?et:[]}else W=(await B({type:"history:parseHtml",text:O})).entries??[];if(W.length===0){t.toast("\u6587\u4EF6\u91CC\u6CA1\u6709\u6709\u6548\u7684\u5386\u53F2\u8BB0\u5F55");return}let N=await B({type:"history:import",entries:W});t.toast(`\u5DF2\u5BFC\u5165 ${N.imported} \u6761\uFF08\u5DF2\u5B58\u5728\u7684\u4E0D\u8986\u76D6\uFF09`),await q(),t.onDataChanged?.()}catch(O){t.toast(`\u5BFC\u5165\u5931\u8D25\uFF1A${O instanceof Error?O.message:String(O)}`)}})()},y.click()}function u(){if(!n)return;let y=j.filter(v=>{if(!l)return!0;let O=[v.step,v.title??"",v.topicId??"",v.detail??"",v.level].join(" ");return $e(O,l,zn)});n.innerHTML=j.length===0?'<div class="da-muted">\u8FD8\u6CA1\u6709\u5206\u6790\u65E5\u5FD7\u3002\u8DD1\u4E00\u6B21\u5206\u6790\u5C31\u4F1A\u8BB0\u5F55\u6293\u53D6\u3001\u6A21\u578B\u8C03\u7528\u548C\u9519\u8BEF\u3002</div>':y.length===0?`<div class="da-muted">\u672A\u627E\u5230\u5339\u914D\u65E5\u5FD7${l?`\uFF1A\u300C${p(l)}\u300D`:""}</div>`:y.map(v=>`<div class="da-log-row ${v.level}">
                <span class="da-log-time">${p(fo(v.time))}</span>
                <span class="da-log-step">${p(v.step)}</span>
                <span class="da-log-title">${p(v.title??"")}</span>
                <span class="da-log-detail">${p(v.detail??"")}</span>
              </div>`).join(""),o&&(o.textContent=l?`\u5339\u914D ${y.length} / ${j.length} \u6761\u65E5\u5FD7`:`\u5171 ${j.length} \u6761\u65E5\u5FD7\uFF08\u6309\u6708\u5B58\u50A8\uFF0C\u81EA\u52A8\u6E05\u7406\u65E7\u6708\u4EFD\uFF09`)}async function m(){if(n){n.innerHTML='<div class="da-muted">\u8BFB\u53D6\u65E5\u5FD7\u2026</div>';try{j=(await B({type:"logs:list",limit:300})).logs??[],u()}catch(y){n.innerHTML=`<div class="da-error">${p(y instanceof Error?y.message:String(y))}</div>`}}}function w(y){i=y,s&&(s.textContent=y==="history"?"\u{1F4DC} \u5386\u53F2\u8BB0\u5F55":"\u{1F4CA} \u5206\u6790\u65E5\u5FD7"),b&&(b.style.display=y==="history"?"":"none"),e.querySelectorAll('[data-role^="tab-"]').forEach(v=>{v.classList.toggle("primary",v.dataset.role===`tab-${y}`)}),r&&(r.placeholder=y==="history"?"\u641C\u7D22\u6807\u9898 / \u603B\u7ED3 / \u5173\u952E\u8BCD\uFF0C\u652F\u6301\u62FC\u97F3\u7F29\u5199\uFF08zj\uFF09":"\u641C\u7D22\u65E5\u5FD7\uFF1A\u9636\u6BB5 / \u6807\u9898 / \u9519\u8BEF\u4FE1\u606F\uFF0C\u652F\u6301\u62FC\u97F3\u7F29\u5199",r.value=l),y==="history"?q():m()}e.addEventListener("click",y=>{let v=y.target.closest("[data-act]");if(!v){y.target===e&&T();return}let O=v.dataset.act,W=v.dataset.id??"";switch(O){case"close":T();break;case"mode-history":w("history");break;case"mode-logs":w("logs");break;case"open":$(W,v);break;case"show-all":L=h.length,g();break;case"delete":x(W);break;case"delete-cancel":A();break;case"delete-confirm":(async()=>{A();try{let N=await B({type:"history:remove",topicId:W});h=h.filter(lt=>lt.topicId!==W),z.delete(W),t.toast("\u5DF2\u5220\u9664"),t.onEntryDeleted?.(W);let et=V(W);et&&h.length>0?(et.remove(),k(h.length)):g(),t.onDataChanged?.();let kt=N?.entry;c("\u5DF2\u5220\u9664 1 \u6761\u5386\u53F2",()=>{(async()=>{try{await B({type:"history:import",entries:kt?[kt]:[]}),await q(),t.onDataChanged?.(),t.toast("\u5DF2\u64A4\u9500\u5220\u9664")}catch(lt){t.toast(`\u64A4\u9500\u5931\u8D25\uFF1A${lt instanceof Error?lt.message:String(lt)}`)}})()})}catch(N){t.toast(`\u5220\u9664\u5931\u8D25\uFF1A${N instanceof Error?N.message:String(N)}`)}})();break;case"pick":{v.checked?z.add(W):z.delete(W);break}case"select-all":{v.checked?h.forEach(et=>z.add(et.topicId)):z.clear(),g();break}case"export-selected":if(z.size===0){t.toast("\u5148\u52FE\u9009\u8981\u5BFC\u51FA\u7684\u8BB0\u5F55");break}P([...z]);break;case"export-all":P([]);break;case"export-json":G([]);break;case"import":X();break;case"backup-now":(async()=>{try{let N=await B({type:"backup:now"});t.toast(N.ok?`\u5DF2\u5907\u4EFD ${N.count} \u6761\u5230\u4E0B\u8F7D\u76EE\u5F55`:N.skipped??"\u5907\u4EFD\u5931\u8D25")}catch(N){t.toast(`\u5907\u4EFD\u5931\u8D25\uFF1A${N instanceof Error?N.message:String(N)}`)}})();break}});let _=null;return r?.addEventListener("input",()=>{_!==null&&window.clearTimeout(_),_=window.setTimeout(()=>{l=r.value.trim(),i==="history"?g():u()},120)}),w("history"),{close:T}}var Se="tutorialSeen",kn="onboardingSeenAt";async function vn(){try{let e=(await chrome.storage.local.get(Se))[Se];return e&&typeof e=="object"?e:{}}catch{return{}}}async function qn(t){if(typeof(await vn())[t]=="number")return!0;if(t!=="options")return!1;try{return typeof(await chrome.storage.local.get(kn))[kn]=="number"}catch{return!1}}async function $n(t){try{let e=await vn();await chrome.storage.local.set({[Se]:{...e,[t]:Date.now()}})}catch{}}var Tn=460,ct=12,Te=14;function wo(){return`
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
      position: absolute; width: ${Tn}px; max-width: calc(100vw - ${ct*2}px);
      max-height: calc(100vh - ${ct*2}px);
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
  `}function Sn(t){t.mount.querySelector(".tour-root")?.remove();let e=0,n=!1,o=document.createElement("div");o.className="tour-root",t.dark&&o.classList.add("dark"),o.innerHTML=`
    <style>${wo()}</style>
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
    </section>`;let s=j=>o.querySelector(j),r=()=>{n||(n=!0,o.remove(),document.removeEventListener("keydown",h,!0),t.onClose?.())},b=()=>{let j=s(".tour-card"),l=s(".tour-spot"),L=s(".tour-scrim"),z=t.steps[e],M=window.innerWidth,C=window.innerHeight,f=Math.min(Tn,M-ct*2),T=z?.anchor,D=T?t.queryRoot.querySelector(T):null;if(!D){l.hidden=!0,L.classList.remove("cut"),j.style.left=`${Math.round((M-f)/2)}px`,j.style.top="",j.style.bottom="";let c=j.offsetHeight;j.style.top=`${Math.max(ct,Math.round((C-c)/2))}px`;return}let H=D.getBoundingClientRect();l.hidden=!1,l.style.left=`${Math.round(H.left-6)}px`,l.style.top=`${Math.round(H.top-6)}px`,l.style.width=`${Math.round(H.width+12)}px`,l.style.height=`${Math.round(H.height+12)}px`;let F=j.offsetHeight,V=C-H.bottom,K=H.top,k=z?.place??"auto",A=k==="bottom"||k==="auto"&&(V>=F+Te+ct||V>=K)?H.bottom+Te:H.top-F-Te;A=Math.max(ct,Math.min(A,C-F-ct));let x=H.left+H.width/2-f/2;x=Math.max(ct,Math.min(x,M-f-ct)),j.style.left=`${Math.round(x)}px`,j.style.top=`${Math.round(A)}px`,j.style.bottom=""},i=()=>{let j=t.steps[e];if(!j){r();return}s(".tour-title").textContent=j.title,s(".tour-body").innerHTML=j.body;let l=e>=t.steps.length-1;s('[data-tour="next"]').textContent=l?"\u77E5\u9053\u4E86":"\u4E0B\u4E00\u6B65",s('[data-tour="prev"]').disabled=e===0,s(".tour-count").textContent=`${e+1} / ${t.steps.length}`,s('[data-tour="dots"]').innerHTML=t.steps.map((L,z)=>`<i class="${z===e?"on":""}"></i>`).join(""),j.anchor&&t.queryRoot.querySelector(j.anchor)?.scrollIntoView?.({block:"center",behavior:"auto"}),b()},h=j=>{j.key==="Escape"?(j.stopPropagation(),r()):j.key==="ArrowRight"&&e<t.steps.length-1?(e+=1,i()):j.key==="ArrowLeft"&&e>0&&(e-=1,i())};return o.addEventListener("click",j=>{let L=j.target.closest("[data-tour]")?.dataset.tour;L==="close"?r():L==="prev"&&e>0?(e-=1,i()):L==="next"&&(e>=t.steps.length-1?r():(e+=1,i()))}),o.querySelector(".tour-scrim")?.addEventListener("click",r),document.addEventListener("keydown",h,!0),t.mount.appendChild(o),i(),typeof globalThis.requestAnimationFrame=="function"&&globalThis.requestAnimationFrame(()=>!n&&b()),{close:r,index:()=>e}}var jo=[{title:"\u5148\u770B\u6E05\u4E00\u4EF6\u4E8B\uFF1A\u4F60\u73B0\u5728\u5C31\u80FD\u8DD1",body:`
      <ul>
        <li>\u8BBE\u7F6E\u91CC<b>\u5DF2\u7ECF\u5185\u7F6E\u4E86\u4E00\u4E2A\u514D\u8D39\u9884\u8BBE</b>\uFF0C\u4E0D\u586B\u4EFB\u4F55 Key \u4E5F\u80FD\u5206\u6790 \u2014\u2014 \u5E95\u4E0B\u7B2C 2 \u6B65\u4F1A\u8BF4\u6E05\u5B83\u7684\u8FB9\u754C\u3002</li>
        <li>\u60F3\u6B63\u7ECF\u7528\u5C31\u6362\u6210\u81EA\u5DF1\u7684\uFF1A<b>DeepSeek / \u667A\u8C31 GLM / Kimi / \u901A\u4E49</b>\uFF0C\u4E00\u4E2A\u957F\u5E16\u901A\u5E38\u51E0\u5206\u94B1\u3002</li>
        <li>\u8FD9\u4E2A\u6269\u5C55<b>\u6CA1\u6709\u670D\u52A1\u5668</b>\uFF1A\u5E16\u6587\u4ECE\u4F60\u7684\u6D4F\u89C8\u5668\u76F4\u8FDE\u4F60\u9009\u7684 AI\uFF0CKey \u53EA\u5B58\u5728\u672C\u673A\u3002</li>
      </ul>
      <div class="tour-tip">\u4E0B\u9762\u6309\u9875\u9762\u4ECE\u4E0A\u5230\u4E0B\u8D70\u4E00\u904D\uFF0C\u4E03\u6B65\uFF0C\u6BCF\u6761\u90FD\u5BF9\u5E94\u754C\u9762\u4E0A\u771F\u5B9E\u5B58\u5728\u7684\u4E1C\u897F\u3002</div>`},{title:"\u300C\u6211\u7684\u4F9B\u5E94\u5546\u300D\uFF1A\u4E00\u952E\u5207\u56DE\u4E0A\u6B21\u7528\u7684",anchor:"#saved-list",body:`
      <ul>
        <li>\u5206\u6790\u8FC7\u7684\u7AEF\u70B9\u4F1A\u5B58\u5728\u8FD9\u91CC\uFF0C<b>\u70B9\u4E00\u4E0B\u5C31\u5207\u56DE\u53BB</b>\uFF0C\u4E0D\u7528\u6BCF\u6B21\u91CD\u586B\u3002</li>
        <li>\u5207\u6362<b>\u4ECE\u4E0B\u4E00\u6B21\u5206\u6790\u5F00\u59CB\u751F\u6548</b>\uFF0C\u6B63\u5728\u8DD1\u7684\u4EFB\u52A1\u4E0D\u53D7\u5F71\u54CD\u3002</li>
        <li>\u6BCF\u4E2A\u5C0F\u5757\u7684\u53F3\u8FB9\u7F18\u6709 \u2715\uFF0C\u5220\u6389\u4E0D\u7528\u7684\u914D\u7F6E\uFF1B\u5220\u9519\u91CD\u65B0\u52A0\u4E00\u6B21\u5C31\u884C\uFF0C\u4E0D\u4F1A\u52A8\u5386\u53F2\u8BB0\u5F55\u3002</li>
      </ul>`},{title:"\u6311\u4F9B\u5E94\u5546 + \u586B Key",anchor:".grid2",body:`
      <ul>
        <li><b>\u5DE6\u8FB9\u662F\u5217\u8868</b>\uFF1A\u641C\u7D22\u6846\u652F\u6301\u540D\u79F0\u3001\u62FC\u97F3\u3001\u7F29\u5199\uFF08\u6BD4\u5982 <code>kimi</code>\u3001<code>zp</code>\u3001<code>mimo</code>\uFF09\uFF0C
            \u6309 <kbd>/</kbd> \u76F4\u63A5\u805A\u7126\uFF0C<kbd>\u2191</kbd><kbd>\u2193</kbd> \u9009\u3001<kbd>Enter</kbd> \u786E\u8BA4\u3002</li>
        <li>\u5217\u8868\u91CC\u7684 <b>plan</b> \u5FBD\u6807\u8868\u793A\u8FD9\u5BB6\u6709\u5957\u9910/\u5305\u6708 \u2014\u2014 \u8DD1\u91CF\u5927\u66F4\u5212\u7B97\uFF1B<b>verified</b> \u8868\u793A\u9A8C\u8BC1\u8FC7\u80FD\u7528\u3002</li>
        <li><b>\u53F3\u8FB9\u586B Key</b>\uFF1A\u7C98\u8FDB\u53BB \u2192 \u70B9\u300C\u4FDD\u5B58\u5E76\u4F7F\u7528\u300D\u2192 \u987A\u624B\u70B9\u300C\u6D4B\u8BD5\u8FDE\u63A5\u300D\uFF0C\u7EFF\u5B57\u662F\u901A\u4E86\uFF0C\u7EA2\u5B57\u4F1A\u8BF4\u539F\u56E0\u3002</li>
        <li>\u624B\u91CC\u6709\u522B\u7684 Key \u4E5F\u884C\uFF1A\u586B\u4EFB\u610F <b>OpenAI \u517C\u5BB9\u5730\u5740</b>\u3002</li>
      </ul>`},{title:"\u82B1\u94B1\uFF1A\u9884\u7B97\u6863\u4F4D + \u5355\u6B21\u4E0A\u9650",anchor:"#set-maxspend",body:`
      <ul>
        <li><b>\u9884\u7B97\u6863\u4F4D</b>\u51B3\u5B9A\u5207\u51E0\u6BB5\u3001\u5582\u591A\u5C11\u4E0A\u4E0B\u6587\uFF1A\u7ECF\u6D4E\uFF08\u7701 token\uFF09/ \u5747\u8861 / \u6DF1\u5EA6\uFF08\u5403\u6EE1\u7A97\u53E3\uFF09\u3002</li>
        <li><b>\u5355\u6B21\u9884\u7B97\u4E0A\u9650</b>\uFF08\u5143\uFF0C0 = \u4E0D\u9650\uFF09\uFF1A\u8D85\u4E86\u5C31\u505C\u5728\u90A3\u4E00\u8C03\u7528\uFF0C<b>\u660E\u786E\u62A5\u9519</b>\uFF0C\u4E0D\u4F1A\u9759\u9ED8\u5C11\u8DD1\u51E0\u6BB5\u3002</li>
        <li><b>\u5355\u4EF7</b>\u4E24\u4E2A\u90FD\u586B\u624D\u751F\u6548\uFF08\u5143 / \u767E\u4E07 token\uFF09\u3002\u4E0D\u586B\u5C31\u7528\u5185\u7F6E\u53C2\u8003\u4EF7\uFF1B\u672C\u5730\u6A21\u578B\u4E00\u5F8B\u7B97 0\u3002</li>
        <li>\u5206\u6790<b>\u5F00\u8DD1\u524D</b>\u9762\u677F\u4F1A\u5148\u62A5\u300CN \u6BB5 \xB7 \u9884\u8BA1\u8F93\u5165/\u8F93\u51FA \u2248 \xA5x\u300D\uFF1B\u7ED3\u679C\u9875\u811A\u663E\u793A\u5B9E\u9645\u7528\u91CF\u4E0E\u91D1\u989D\u3002</li>
      </ul>`},{title:"\u8D28\u91CF\u4E0E\u901F\u5EA6\uFF1A\u6162\u5728\u54EA\u3001\u8D35\u5728\u54EA",anchor:"#set-concurrency",body:`
      <ul>
        <li><b>\u601D\u8003\u6863\u4F4D</b>\uFF1A\u5173\u95ED\u6700\u5FEB\u6700\u7701\uFF1B\u5F00\u9AD8\u66F4\u51C6\u4F46\u6162\u4E14\u8D35\u3002\u53EA\u5BF9\u8BA4\u8BC6\u8FD9\u4E2A\u53C2\u6570\u7684\u5382\u5546\u751F\u6548\uFF0C\u5176\u4F59\u5FFD\u7565\u4E0D\u62A5\u9519\u3002</li>
        <li><b>\u5355\u6B21\u8F93\u51FA\u4E0A\u9650</b>\u8C03\u5C0F\u80FD\u660E\u663E\u51CF\u5C11\u8D85\u65F6\uFF1B<b>\u5206\u6BB5\u5927\u5C0F</b>\u5C0F\u6BB5 = \u8BF7\u6C42\u591A\u4F46\u6BCF\u6B21\u5C0F\uFF0C\u9002\u5408\u6162\u6A21\u578B\u3002</li>
        <li><b>\u5206\u6BB5\u5E76\u53D1\u6570</b>\uFF1A4 \u662F\u63A8\u8350\u503C\uFF1B\u7F51\u7EDC\u6162\u6216\u6709 429 \u5C31\u964D\u5230 1\u20132\uFF08\u5E76\u53D1\u8D8A\u9AD8\u8D8A\u5BB9\u6613\u649E\u9650\u6D41\uFF09\u3002</li>
        <li><b>\u5355\u6B21\u8BF7\u6C42\u8D85\u65F6</b>\u522B\u4E00\u5473\u8C03\u5927\uFF1A\u6D4F\u89C8\u5668\u5BF9\u540E\u53F0\u8BF7\u6C42\u7EA6 5 \u5206\u949F\u5C31\u56DE\u6536\uFF0C\u8C03\u592A\u5927\u4F1A\u53D8\u6210\u300C\u8BF7\u6C42\u88AB\u4E2D\u65AD\u300D\u3002</li>
        <li><b>\u6E29\u5EA6</b>\uFF1A\u62BD\u53D6\u578B\u4EFB\u52A1 0.2 \u5C31\u591F\uFF0C0.5 \u4EE5\u4E0A\u5BB9\u6613\u7F16\u5185\u5BB9\u3002</li>
      </ul>`},{title:"\u9690\u79C1\u4E0E\u7701 token\uFF08\u8FD9\u51E0\u4E2A\u5F00\u5173\u771F\u7684\u82B1\u94B1\uFF09",anchor:"#set-mask",body:`
      <ul>
        <li><b>\u6635\u79F0\u8131\u654F</b>\uFF1A\u53D1\u9001\u524D\u628A\u7528\u6237\u6635\u79F0\u6362\u6210\u300C\u7528\u62371\u300D\uFF0C\u5750\u6807\u4ECD\u80FD\u5BF9\u56DE\u771F\u5B9E\u697C\u5C42\u3002</li>
        <li><b>\u538B\u7F29\u7EAF\u8BED\u6C14\u8BCD/\u7EAF\u56FE</b>\uFF1A\u805A\u5408\u6210\u4E00\u884C\uFF0C\u4E0D\u5220\u6570\u636E\uFF1B\u73A9\u6897\u3001\u77ED\u53E5\u3001\u91D1\u53E5\u4E00\u6982\u4E0D\u52A8\u3002</li>
        <li><b>\u4EE3\u53F7\u6D88\u6B67</b>\uFF1A\u5148\u628A \u{1F42D} / \u4E09\u963F\u54E5 \u8FD9\u7C7B\u53EB\u6CD5\u5F52\u5E76\uFF0C\u591A\u82B1\u4E00\u6B21\u5C0F\u8C03\u7528\uFF0C\u6362\u6765\u4E0D\u8BA4\u9519\u4EBA\u3002</li>
        <li><b>\u7ACB\u573A/\u4E89\u8BAE\u5206\u5E03</b>\uFF1A\u4E8B\u4EF6\u697C\u989D\u5916\u505A\u4E00\u6B21\u89C2\u70B9\u805A\u7C7B\uFF1B\u95F2\u804A\u697C\u4E0D\u751F\u6210\uFF0C\u4E5F\u4E0D\u591A\u82B1\u3002</li>
        <li><b>\u8FFD\u95EE</b>\uFF1A\u5173\u6389\u540E\u7ED3\u679C\u9875\u4E0D\u663E\u793A\u8FFD\u95EE\u6846\uFF0C<b>\u4E0D\u4F1A\u6709\u4EFB\u4F55\u989D\u5916\u8C03\u7528</b>\uFF1B\u95EE\u8FC7\u7684\u95EE\u9898\u4ECD\u7559\u5728\u5386\u53F2\u91CC\u3002</li>
      </ul>`},{title:"\u672C\u7EC4\u4EE3\u53F7\u8BCD\u5178\uFF1A\u4E00\u7EC4\u4E00\u5957\u8BCD\u8868",anchor:"#lex-groups",body:`
      <ul>
        <li>\u70B9\u7EC4\u540D\u5C55\u5F00\u5C31\u80FD<b>\u589E\u5220\u6539\u8BCD\u6761</b>\uFF0C\u4E0D\u7528\u56DE\u9762\u677F\u3002</li>
        <li><b>\u9884\u8BBE\u6309\u7EC4\u7ED1\u5B9A</b>\uFF1A\u7ED1\u5B9A\u54EA\u5957\u704C\u54EA\u5957\uFF0C<b>\u6CA1\u7ED1\u5B9A\u5C31\u4E0D\u704C</b> \u2014\u2014 \u4E0D\u540C\u7EC4\u7684\u9ED1\u8BDD\u4E0D\u4F1A\u4E92\u76F8\u6C61\u67D3\u3002</li>
        <li>\u628A\u8C03\u597D\u7684\u7EC4\u300C<b>\u5B58\u4E3A\u9884\u8BBE</b>\u300D\uFF0C\u5C31\u80FD\u7ED1\u7ED9\u522B\u7684\u7EC4\uFF08\u4F8B\u5982\u4E50\u5B50\u7EC4\u7684 \u{1F41F} = \u865E\u4E66\u6B23\uFF09\u3002</li>
        <li>\u81EA\u5B9A\u4E49\u9884\u8BBE\u662F<b>\u5FEB\u7167</b>\uFF0C\u6E90\u7EC4\u6539\u4E86\u4E0D\u4F1A\u81EA\u5DF1\u540C\u6B65\uFF1B\u8981\u66F4\u65B0\u70B9\u300C\u7528\u672C\u7EC4\u8BCD\u8868\u66F4\u65B0\u300D\u3002</li>
      </ul>`},{title:"\u6570\u636E\u4E0E\u62A5\u969C\uFF1A\u4E1C\u897F\u90FD\u5728\u4F60\u81EA\u5DF1\u673A\u5668\u4E0A",anchor:"#diag-export",body:`
      <ul>
        <li>\u5386\u53F2\u4E0A\u9650\u3001\u7D2F\u8BA1\u697C\u5C42\u3001\u8986\u76D6\u5C0F\u7EC4\u90FD\u5728\u4E0A\u9762\uFF1B<b>\u5BFC\u51FA JSON / HTML</b> \u81EA\u5DF1\u5E26\u8D70\uFF0C<b>\u5BFC\u5165</b>\u6362\u673A\u5668\u63A5\u7740\u7528\u3002</li>
        <li>\u300C<b>\u7ACB\u5373\u5907\u4EFD</b>\u300D\u4F1A\u628A\u5386\u53F2\u5199\u5230\u4F60\u6307\u5B9A\u7684\u4E0B\u8F7D\u4F4D\u7F6E\uFF1B<b>\u5BFC\u51FA\u8BBE\u7F6E</b>\u4E0D\u542B Key\u3002</li>
        <li>\u9047\u5230\u95EE\u9898\u62A5\u7ED9\u522B\u4EBA\u65F6\u70B9\u300C<b>\u5BFC\u51FA\u8BCA\u65AD\u5305</b>\u300D\uFF1A\u7248\u672C\u3001\u4F9B\u5E94\u5546\u578B\u53F7\u3001\u8BBE\u7F6E\u3001\u6700\u8FD1\u544A\u8B66 \u2014\u2014
            <b>\u4E0D\u542B Key\u3001\u4E0D\u542B\u5E16\u5B50\u6807\u9898\u548C\u6B63\u6587</b>\uFF0C\u5BFC\u51FA\u524D\u53EF\u4EE5\u81EA\u5DF1\u6253\u5F00\u770B\u3002</li>
        <li>\u4E0B\u9762\u8FD8\u6709\u5206\u6790\u65E5\u5FD7\uFF0C\u6392\u67E5\u5931\u8D25\u539F\u56E0\u65F6\u5148\u770B\u90A3\u91CC\u3002</li>
      </ul>`}],ko=[{title:"\u8BBA\u575B\u9875\uFF08\u5C0F\u7EC4\u5217\u8868\uFF09\uFF1A\u6279\u91CF\u5206\u6790\u5165\u53E3",anchor:'[data-action="toggle"]',body:`
      <ul>
        <li>\u53F3\u4E0B\u89D2\u8FD9\u4E2A <b>\u{1F3B5} \u6279\u91CF\u5206\u6790</b> \u6309\u94AE\u53EA\u5728\u5C0F<b>\u7EC4\u5217\u8868\u9875</b>\u51FA\u73B0\uFF0C\u5E16\u5B50\u9875\u90A3\u8FB9\u662F\u300C\u{1F916} AI \u5206\u6790\u300D\u3002</li>
        <li>\u70B9\u5F00\u9762\u677F\u540E\uFF0C<b>\u6B63\u6587\u533A\u5C31\u53D8\u6210\u6279\u91CF\u9762\u677F</b> \u2014\u2014 \u52FE\u5E16\u5B50\u3001\u8DD1\u3001\u770B\u8FDB\u5EA6\uFF0C\u90FD\u5728\u8FD9\u513F\u3002</li>
        <li>\u53F3\u4E0A\u89D2\u7684 <b>\u2014</b> / <b>\u2715</b> \u53EA\u662F\u6536\u8D77\u9762\u677F\uFF0C<b>\u4E0D\u4F1A\u4E2D\u65AD\u6B63\u5728\u8DD1\u7684\u4EFB\u52A1</b>\u3002</li>
      </ul>`},{title:"\u6279\u91CF\u600E\u4E48\u8DD1",anchor:'[data-role="body"]',body:`
      <ul>
        <li>\u5148<b>\u52FE\u9009\u8981\u8DD1\u7684\u5E16\u5B50</b>\uFF08\u53EF\u4EE5\u5168\u9009\u5F53\u524D\u9875\uFF09\uFF0C\u518D\u70B9\u5F00\u59CB\uFF1B\u4EFB\u52A1\u6392\u961F\u8DD1\uFF0C<b>\u540C\u65F6\u53EA\u8DD1 1 \u4E2A</b> \u2014\u2014
            \u5E76\u884C\u53EA\u4F1A\u4E92\u76F8 429\u3002</li>
        <li>\u6BCF\u4E2A\u5E16\u5B50\u8DD1\u5B8C\u7ACB\u523B\u843D\u5E93\uFF0C<b>\u4E2D\u9014\u5173\u9762\u677F\u4E0D\u4E22</b>\uFF0C\u56DE\u6765\u8FD8\u662F\u90A3\u4E2A\u8FDB\u5EA6\u3002</li>
        <li>\u6709\u5931\u8D25\u7684\u70B9\u300C<b>\u91CD\u8BD5\u5931\u8D25</b>\u300D\u53EA\u8865\u8DD1\u5931\u8D25\u7684\u90A3\u51E0\u4E2A\uFF0C\u4E0D\u91CD\u8DD1\u5DF2\u5B8C\u6210\u7684\u3002</li>
        <li>\u7528\u514D\u8D39\u9884\u8BBE\u65F6<b>\u522B\u5F00\u6279\u91CF</b>\uFF1A\u4E00\u6B21\u5341\u51E0\u5E16\u5FC5\u7136\u649E\u9650\u6D41\u3002</li>
      </ul>`},{title:"\u6807\u9898\u680F\u8FD9\u6392\u6309\u94AE\u90FD\u5E72\u4EC0\u4E48",anchor:".da-head-actions",body:`
      <ul>
        <li><b>\u{1F4DC} \u5386\u53F2</b>\uFF1A\u8DD1\u8FC7\u7684\u5E16\u90FD\u5728\u8FD9\uFF0C\u652F\u6301\u62FC\u97F3\u7F29\u5199\u641C\u7D22\u3001\u5BFC\u51FA/\u5BFC\u5165\u3001\u5220\u9664\u4E0E\u64A4\u9500\u3002</li>
        <li><b>\u{1F4D6} \u8BCD\u5178</b>\uFF1A\u672C\u7EC4\u9ED1\u8BDD\u8868\uFF0C\u53EF\u4EE5\u9010\u6761\u589E\u5220\u6539\uFF0C\u4E5F\u80FD\u628A\u8BED\u6599\u5BFC\u51FA\u53BB\u5EFA\u8BCD\u3002</li>
        <li><b>\u{1F4E4}</b>\uFF1A\u5BFC\u51FA\u672C\u7EC4\u8BED\u6599\uFF08JSON\uFF09\uFF0C\u7528\u6765\u5EFA\u8BCD\u5178\u3002</li>
        <li><b>\u{1F4C5}</b>\uFF1A\u7EC4\u5185\u8FD1\u671F\u6C47\u603B\uFF08<b>\u53EA\u6C47\u603B\u5DF2\u6709\u5206\u6790\uFF0C\u4E0D\u8C03\u7528\u6A21\u578B</b>\uFF0C\u6240\u4EE5\u4E0D\u82B1\u94B1\uFF09\u3002</li>
        <li><b>\u{1F4A4}</b> \u601D\u8003\u6863\u4F4D \xB7 <b>\u{1F319}</b> \u6DF1\u6D45\u8272 \xB7 <b>\u2014</b> \u6700\u5C0F\u5316 \xB7 <b>\u2715</b> \u5173\u95ED\u3002</li>
      </ul>`},{title:"\u7EC4\u5185\u6C47\u603B\uFF1A\u4E0D\u82B1\u94B1\u770B\u5168\u7EC4\u52A8\u6001",anchor:'[data-action="digest"]',body:`
      <ul>
        <li>\u9009\u65F6\u95F4\u7A97\uFF087 / 30 / 90 \u5929\uFF09\u548C\u5E16\u6570\u4E0A\u9650\uFF0810 / 20 / 50\uFF09\uFF0C\u770B\u8FD9\u6BB5\u65F6\u95F4\u91CC\u54EA\u4E9B\u8BDD\u9898\u53CD\u590D\u51FA\u73B0\u3002</li>
        <li>\u5B83<b>\u4E0D\u8C03\u7528\u6A21\u578B</b>\uFF1A\u53EA\u7EDF\u8BA1\u4F60\u5DF2\u7ECF\u5206\u6790\u8FC7\u7684\u7ED3\u679C\uFF0C\u6240\u4EE5\u968F\u4FBF\u70B9\u3002</li>
        <li>\u5982\u679C\u63D0\u793A\u8986\u76D6\u4E0D\u8DB3\uFF0C\u8BF4\u660E\u4F60\u5728\u90A3\u4E2A\u65F6\u95F4\u7A97\u91CC\u5206\u6790\u5F97\u592A\u5C11\uFF0C\u5148\u8DD1\u51E0\u5E16\u518D\u770B\u3002</li>
      </ul>`},{title:"\u9762\u677F\u600E\u4E48\u6446\uFF1A\u4F4D\u7F6E\u548C\u5927\u5C0F\u662F\u8BB0\u7740\u7684",anchor:".da-head",body:`
      <ul>
        <li>\u6309\u4F4F<b>\u6807\u9898\u680F</b>\u62D6\u5230\u522B\u5904\uFF1B\u53F3\u4E0B\u89D2\u90A3\u6761<b>\u659C\u7EB9</b>\u62D6\u62FD\u6539\u5927\u5C0F\uFF08\u6700\u5C0F 320\xD7220\uFF09\u3002</li>
        <li><b>\u53CC\u51FB\u6807\u9898\u680F</b>\u590D\u4F4D\u5230\u53F3\u4E0B\u89D2\u5E76\u6E05\u6389\u8BB0\u5FC6\u3002</li>
        <li>\u5C3A\u5BF8\u548C\u4F4D\u7F6E<b>\u5168\u7AD9\u5171\u4EAB</b>\uFF1A\u5728\u5E16\u5B50\u9875\u8C03\u597D\u7684\uFF0C\u56DE\u5230\u5217\u8868\u9875\u8FD8\u662F\u8FD9\u4E2A\u5927\u5C0F\u3002</li>
        <li>\u624B\u673A\u4E0A\u4E0D\u7528\u8C03\uFF1A\u9762\u677F\u662F\u6574\u5C4F\u62BD\u5C49\uFF0C<b>\u4ECE\u9876\u90E8\u6293\u624B\u5F80\u4E0B\u6ED1</b>\u6536\u8D77\uFF0C\u6807\u9898\u884C\u53F3\u7AEF\u8FD8\u6709\u5E38\u9A7B \u2715\u3002</li>
      </ul>`}],vo=[{title:"\u697C\u5185\u9875\uFF08\u5E16\u5B50\uFF09\uFF1A\u4ECE\u8FD9\u91CC\u5F00\u59CB\u5206\u6790",anchor:'[data-action="toggle"]',body:`
      <ul>
        <li>\u53F3\u4E0B\u89D2 <b>\u{1F916} AI \u5206\u6790</b>\uFF0C\u6216\u8005 <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>A</kbd>\uFF08Mac \u7528 \u2318\uFF09\u3002</li>
        <li>\u70B9\u5F00\u9762\u677F\u4F1A\u5148\u67E5\u8FD9\u5E16<b>\u6709\u6CA1\u6709\u5206\u6790\u8FC7</b> \u2014\u2014 \u5206\u6790\u8FC7\u5C31\u63D0\u793A\u300C\u589E\u91CF\u5206\u6790\u300D\uFF0C\u53EA\u628A\u65B0\u697C\u5C42\u9001\u8FDB\u6A21\u578B\u3002</li>
        <li>\u7B2C\u4E00\u6B21\u8BD5\u624B\u5EFA\u8BAE\u6311 <b>100 \u5C42\u4EE5\u5185</b>\u7684\u5C0F\u5E16\uFF1A\u4FBF\u5B9C\u3001\u5FEB\uFF0C\u80FD\u7ACB\u523B\u770B\u51FA\u5B83\u9760\u4E0D\u9760\u8C31\u3002</li>
      </ul>`},{title:"\u8DD1\u8D77\u6765\u4E4B\u540E\uFF1A\u8FDB\u5EA6\u3001\u6682\u505C\u3001\u522B\u6015\u5173\u7A97",anchor:'[data-role="body"]',body:`
      <ul>
        <li>\u5F00\u8DD1\u524D\u4F1A\u5148\u62A5\u4E00\u884C<b>\u9884\u4F30</b>\uFF1A\u51E0\u6BB5\u3001\u8F93\u5165\u8F93\u51FA token\u3001\u5927\u6982\u591A\u5C11\u94B1\u3002</li>
        <li>\u957F\u697C\u4F1A\u5207\u6210\u591A\u6BB5\u5E76\u53D1\u8DD1\uFF0C\u5408\u5E76\u9636\u6BB5\u80FD\u770B\u5230\u300C\u5408\u5E76\u4E2D\u2026\u5DF2\u751F\u6210 N \u5B57\u300D\u7684\u5FC3\u8DF3\u3002</li>
        <li><b>\u6682\u505C / \u7EE7\u7EED / \u53D6\u6D88</b>\u90FD\u5728\u9762\u677F\u91CC\uFF1B<b>\u5173\u6389\u9762\u677F\u4E0D\u4F1A\u4E2D\u65AD\u4EFB\u52A1</b>\uFF0C\u4EFB\u52A1\u5728\u540E\u53F0\u7EE7\u7EED\u3002</li>
        <li>\u88AB\u6D4F\u89C8\u5668\u56DE\u6536\uFF08Service Worker \u4F11\u7720\uFF09\u7684\u4EFB\u52A1\u4F1A\u6807\u6210\u300C\u5DF2\u4E2D\u65AD\u300D\uFF0C\u70B9<b>\u91CD\u8BD5</b>\u63A5\u7740\u8DD1\uFF0C\u5386\u53F2\u4E0D\u4F1A\u4E22\u3002</li>
      </ul>`},{title:"\u7ED3\u679C\u600E\u4E48\u8BFB",body:`
      <ul>
        <li>\u9876\u90E8\u662F<b>\u4E00\u53E5\u8BDD\u603B\u7ED3</b>\u548C<b>\u8BDD\u9898\u5217\u8868</b>\uFF1A\u6BCF\u4E2A\u8BDD\u9898\u5E26\u70ED\u5EA6\u3001\u60C5\u7EEA\u503E\u5411\u548C\u5F15\u7528\u697C\u5C42\u53F7\u3002</li>
        <li><b>\u70ED\u8BC4</b>\u662F\u503C\u5F97\u5355\u770B\u7684\u697C\u5C42\uFF0C<b>\u9AD8\u4EAE</b>\u662F\u91D1\u53E5\uFF08\u5F15\u6587\u5FC5\u987B\u548C\u539F\u6587\u5BF9\u5F97\u4E0A\uFF0C\u5BF9\u4E0D\u4E0A\u4F1A\u88AB\u4E22\u6389\u5E76\u8BB0\u4E00\u6761\u544A\u8B66\uFF09\u3002</li>
        <li>\u4E8B\u4EF6\u697C\u4F1A\u591A\u4E00\u5757<b>\u7ACB\u573A/\u4E89\u8BAE\u5206\u5E03</b>\uFF08\u6B63\u53CD\u65B9\u6BD4\u4F8B + \u89C2\u70B9\u805A\u7C7B\uFF09\uFF1B\u95F2\u804A\u697C\u4E0D\u751F\u6210\u3002</li>
        <li>\u5E95\u90E8\u300C<b>\u6CE8\u610F\u4E8B\u9879</b>\u300D\u5199\u7684\u662F\u8FD9\u6B21\u5206\u6790\u7684\u5C40\u9650\uFF0C\u522B\u8DF3\u8FC7\u5B83\u3002</li>
      </ul>`},{title:"\u770B\u5230\u5F15\u7528\u60F3\u6838\u5BF9\uFF1A\u70B9\u697C\u5C42\u53F7\u770B\u539F\u6587",body:`
      <ul>
        <li>\u70B9\u6B63\u6587\u91CC\u7684 <b>#123</b> \u8FD9\u7C7B\u697C\u5C42\u53F7\uFF0C\u76F4\u63A5\u5F39\u51FA\u90A3\u4E00\u5C42\u7684\u539F\u6587\uFF0C<b>\u4E0D\u7528\u79BB\u5F00\u5F53\u524D\u9875</b>\u3002</li>
        <li>\u5F39\u5C42\u8D34\u7740\u9762\u677F\u5F39\u51FA\uFF08\u5DE6\u4FA7\u6709\u7A7A\u95F4\u5C31\u653E\u5DE6\u8FB9\uFF0C\u6CA1\u6709\u5C31\u76D6\u5728\u9762\u677F\u5185\u90E8\u5E76\u538B\u6697\uFF09\uFF1B\u624B\u673A\u4E0A\u6574\u5C4F\u94FA\u6EE1\u3002</li>
        <li><b>Esc</b> \u6216\u70B9\u7A7A\u767D\u5904\u5173\u95ED\uFF0C\u5173\u6389\u8FD8\u662F\u56DE\u5230\u4F60\u521A\u624D\u7684\u4F4D\u7F6E\u3002</li>
      </ul>`},{title:"\u8FFD\u95EE\uFF1A\u5B83\u56DE\u7B54\u67D0\u4E2A\u5177\u4F53\u95EE\u9898",body:`
      <ul>
        <li>\u7ED3\u679C\u5E95\u90E8\u7684 <b>\u300C\u6709\u7591\u95EE\uFF1F\u6765\u95EE\u6211\uFF01\u300D</b> \u662F\u5E38\u9A7B\u6761\uFF0C\u968F\u6EDA\u52A8\u4E00\u76F4\u5728\u3002</li>
        <li>\u8FFD\u95EE<b>\u4E0D\u4F1A\u91CD\u8DD1\u5168\u91CF\u5206\u6790</b>\uFF1A\u53EA\u6311\u76F8\u5173\u697C\u5C42\u9001\u8FDB\u6A21\u578B\uFF0C\u6240\u4EE5\u4FBF\u5B9C\u5F88\u591A\u3002</li>
        <li>\u95EE\u8FC7\u7684\u95EE\u9898\u4F1A\u5B58\u5728\u8FD9\u6761\u5386\u53F2\u91CC\uFF08\u6700\u591A 20 \u6761\uFF09\uFF0C\u4E0B\u6B21\u6253\u5F00\u8FD8\u5728\u3002</li>
        <li>\u8BBE\u7F6E\u91CC\u5173\u6389\u8FFD\u95EE\u540E\uFF0C\u8FD9\u91CC\u6574\u5757\u90FD\u4E0D\u51FA\u73B0\uFF0C\u4E5F\u4E0D\u4F1A\u6709\u4EFB\u4F55\u989D\u5916\u8C03\u7528\u3002</li>
      </ul>`},{title:"\u7ED3\u679C\u8FD8\u80FD\u600E\u4E48\u7528",body:`
      <ul>
        <li><b>\u91CD\u65B0\u5206\u6790</b>\uFF1A\u60F3\u6362\u6A21\u578B\u518D\u8DD1\u4E00\u904D\u3002</li>
        <li><b>\u590D\u5236\u7ED3\u8BBA\u6587\u672C</b> / <b>\u590D\u5236 Markdown</b>\uFF1A\u540E\u8005\u5E26\u6807\u9898\u3001\u8BDD\u9898\u548C\u5F15\u7528\u697C\u5C42\uFF0C\u9002\u5408\u53D1\u7FA4\u6216\u8D34\u8FDB\u7B14\u8BB0\u3002</li>
        <li><b>\u270F\uFE0F \u7F16\u8F91</b>\uFF1A\u6539\u603B\u7ED3\u6216\u5907\u6CE8\uFF08AI \u53EF\u80FD\u5199\u6B6A\uFF09\uFF0C\u6539\u9519\u4E86\u6709<b>\u64A4\u9500</b>\u3002</li>
        <li><b>\u{1F5BC}\uFE0F \u5206\u4EAB\u56FE</b>\uFF1A\u751F\u6210\u4E00\u5F20 1080 \u5BBD\u7684\u5361\u7247 PNG\u3002</li>
        <li>\u6807\u9898\u680F <b>\u{1F4DC} \u5386\u53F2</b> / <b>\u{1F4D6} \u8BCD\u5178</b> \u8DDF\u8BBA\u575B\u9875\u662F\u540C\u4E00\u5957\u3002</li>
      </ul>`}];function En(t){return t==="options"?jo:t==="group"?ko:vo}var qo=new Set(["topic","search","mine","explore","people","all","new_topic","invitation","join","about","manage","rec","rss"]);function St(t){let e=t;try{/^https?:\/\//i.test(t)&&(e=new URL(t).pathname)}catch{}let o=e.match(/^\/group\/([a-zA-Z0-9_-]+)(?:\/(?:discussion)?)?(?:\/|$)/)?.[1]??"";return!o||qo.has(o.toLowerCase())?"":o}var $o=/^(置顶|组规|举报|公告|申删|返回|更多|下一页|上一页)/;function Ln(t=60){let e=[],n=new Set,o=document.querySelectorAll('a[href*="/topic/"]');for(let s of Array.from(o)){let b=(s.href||s.getAttribute("href")||"").match(/\/topic\/(\d+)/);if(!b?.[1])continue;let i=b[1];if(n.has(i))continue;let h=(s.textContent??"").trim();if(!h||h.length<2||$o.test(h))continue;n.add(i);let j=0,l="",L=s.closest("tr, li, .topic-item, .article, .title")??s.parentElement;if(L){let z=(L.textContent??"").replace(/\s+/g," "),M=L.querySelectorAll("td");for(let f of Array.from(M)){let T=Number.parseInt((f.textContent??"").trim(),10);if(!Number.isNaN(T)&&T>0){j=T;break}}if(!j){let f=z.match(/(\d+)\s*(?:条回应|条回复|回复|回应)/);f?.[1]&&(j=Number.parseInt(f[1],10))}let C=z.match(/\d{1,2}-\d{1,2}\s+\d{1,2}:\d{2}/);C&&(l=C[0])}if(e.push({topicId:i,url:`https://www.douban.com/group/topic/${i}/`,title:h,replies:j,lastReply:l}),e.length>=t)break}return e}function jt(t){let e=String(t??"").match(/(\d{4})-(\d{2})-(\d{2})/);if(!e)return"";let n=Number(e[2]),o=Number(e[3]);return n<1||n>12||o<1||o>31?"":`${e[1]}-${e[2]}-${e[3]}`}function Bt(t=document){let e=b=>!!b.closest("#comments, .topic-reply, .comment-item, .comment-list, #douban-ai-analyzer-host"),n=b=>{let i=b.match(/(\d{4}-\d{2}-\d{2})\s+\d{2}:\d{2}/);return i?.[1]?jt(i[1]):""},o=[".topic-doc .create-time",".topic-doc .color-green",".topic-doc time",".topic-content .create-time",".topic-meta time",".topic-meta .timestamp",".note-header .pubtime","article header time"];for(let b of o){let i=t.querySelector(b);if(!i||e(i))continue;let h=i.getAttribute("datetime")||i.textContent||"",j=n(h)||jt(h);if(j)return j}let s=[".topic-doc h3",".topic-doc",".topic-meta",".topic-header",".author-info",".note-header"];for(let b of s){let i=t.querySelector(b);if(!i||e(i))continue;let h=n(i.textContent??"");if(h)return h}for(let b of['meta[property="article:published_time"]','meta[name="pubdate"]','meta[itemprop="datePublished"]']){let i=t.querySelector(b)?.getAttribute("content"),h=jt(i??"");if(h)return h}let r=t.querySelector("h1");if(r&&!e(r)){let b=r.nextElementSibling;for(let j=0;j<4&&b&&!e(b);j+=1,b=b.nextElementSibling){let l=n(b.textContent??"");if(l)return l}let i=r.parentElement?.textContent??"",h=n(i);if(h)return h}return""}function mt(t=document,e=window.location.pathname){let n=e.match(/^\/group\/(\d+)/);if(n?.[1])return n[1];let o=St(e);if(!o)return"";let r=(t.querySelector('meta[name="mobile-agent"]')?.getAttribute("content")??"").match(/\/group\/(\d+)/);if(r?.[1])return r[1];let i=(t.querySelector('link[rel="alternate"]')?.getAttribute("href")??"").match(/\/group\/(\d+)/);if(i?.[1])return i[1];let h=t.querySelector("[data-gid], [data-group-id]"),j=h?.getAttribute("data-gid")??h?.getAttribute("data-group-id")??"";if(/^\d+$/.test(j))return j;let l=t.querySelectorAll('a[href*="/group/"]');for(let L of Array.from(l)){let M=(L.getAttribute("href")??"").match(/\/group\/(\d+)(?:\/(?:discussion|join|members|new_topic|search))?(?:\/|$|\?)/);if(M?.[1])return M[1]}return o}function pt(){let e=((document.querySelector("#group-info h1")??document.querySelector(".group-item .title a")??document.querySelector("h1"))?.textContent??"").trim();return e||document.title.replace(/\s*\(豆瓣\)\s*$/,"").replace(/小组.*$/,"").trim()||"\u5F53\u524D\u5C0F\u7EC4"}function Ee(t=document){let e=['.aside .group-item .title a[href*="/group/"]','#group-info a[href*="/group/"]','.group-info a[href*="/group/"]','.aside a[href*="/group/"]','.crumb a[href*="/group/"]','a[href*="/group/"]'],n=null,o=new Set;for(let s of e)for(let r of Array.from(t.querySelectorAll(s))){if(o.has(r)||(o.add(r),r.closest("#douban-ai-analyzer-host")))continue;let b=r.getAttribute("href")??r.href??"",i=St(b);if(!i)continue;let h=(r.textContent??"").replace(/^(?:来自：?|小组：?)/,"").trim();if(/^\d+$/.test(i))return{groupId:i,groupName:h};n||(n={groupId:i,groupName:h})}return n}var Mn="douban_batch_selected",To={pending:"\u23F3",running:"\u{1F504}",done:"\u2705",skipped:"\u23ED\uFE0F",failed:"\u274C"};function ne(t,e=30){let n=t.trim();return n.length>e?`${n.slice(0,e)}\u2026`:n}function In(t){let{container:e}=t,n={kind:"loading",message:"\u6B63\u5728\u8BFB\u53D6\u672C\u7EC4\u5E16\u5B50\u2026"},o=new Set,s="",r=!1;function b(){try{let k=sessionStorage.getItem(Mn),E=k?JSON.parse(k):[];return new Set(Array.isArray(E)?E.map(String):[])}catch{return new Set}}function i(){try{sessionStorage.setItem(Mn,JSON.stringify([...o]))}catch{}}o=b();let h=null;function j(){let k=n.kind==="progress"&&n.snap.phase==="running";k&&h===null?h=window.setInterval(()=>{!r&&n.kind==="progress"&&n.snap.phase==="running"&&C(n.snap)},1e3):!k&&h!==null&&(window.clearInterval(h),h=null)}function l(){if(!r){switch(j(),n.kind){case"loading":e.innerHTML=`<div class="da-batch-loading"><div class="da-spinner"></div>${p(n.message)}</div>`;return;case"error":e.innerHTML=`
          <div class="da-error">${p(n.message)}</div>
          <div class="da-actions">
            ${n.canRetry?'<button class="da-action" data-batch-action="refresh">\u91CD\u65B0\u8BFB\u53D6</button>':""}
            <button class="da-action ghost" data-batch-action="open-history">\u770B\u5386\u53F2</button>
          </div>`;return;case"picker":z(n);return;case"confirm":M(n);return;case"progress":C(n.snap);return;case"summary":f(n.snap);return}j()}}function L(k,E){let A=k.prevTotal===null?'<i class="da-badge ai">\u672A\u5206\u6790</i>':`<i class="da-badge">\u5DF2\u5206\u6790 ${k.prevTotal}\u5C42</i>`,x=k.prevTotal!==null&&k.diff>0?`<i class="da-badge manual">+${k.diff}</i>`:k.prevTotal!==null?'<i class="da-badge">\u65E0\u65B0\u56DE\u590D</i>':"",c=k.lastReply?k.lastReply.replace(/^\d{4}-/,""):"";return`<label class="da-batch-row">
      <input type="checkbox" class="da-batch-check" data-id="${p(k.topicId)}" ${E?"checked":""} />
      <span class="da-batch-main">
        <span class="da-batch-title" title="${p(k.title)}">${p(ne(k.title,54))}</span>
        <span class="da-batch-sub">
          <span class="da-batch-meta">${k.replies?`${k.replies}\u56DE\u590D`:""}${c?`${k.replies?" \xB7 ":""}${p(c)}`:""}</span>
          ${A}${x}
        </span>
      </span>
    </label>`}function z(k){let E=k.items,A=E.filter(q=>o.has(q.topicId)).length,x=E.filter(q=>q.prevTotal!==null&&q.diff<=0).length,c=E.filter(q=>q.prevTotal!==null&&q.diff>0).length,g=E.filter(q=>q.prevTotal!==null).length;e.innerHTML=`
      <div class="da-batch-head">
        <strong>\u{1F3B5} \u975E\u5E38\u597D\u97F3\u7EFC\u7EC4\uFF0C\u4F7F\u6211\u6478\u9C7C\u4E4B\u9B42\u65CB\u8F6C</strong>
        <span class="da-muted">${E.length} \u6761 \xB7 \u6765\u6E90\uFF1A${k.source==="api"?"\u8C46\u74E3\u63A5\u53E3":"\u9875\u9762\u6293\u53D6"}</span>
      </div>
      <div class="da-batch-quick">
        <button class="da-mini" data-batch-action="all">\u5168\u9009</button>
        <button class="da-mini" data-batch-action="recent5">\u6700\u65B0 5</button>
        <button class="da-mini" data-batch-action="recent10">\u6700\u65B0 10</button>
        <button class="da-mini" data-batch-action="hot5">\u70ED\u8BAE 5</button>
        <button class="da-mini" data-batch-action="hot10">\u70ED\u8BAE 10</button>
        <!-- \u53EA\u628A\u300C\u5DF2\u5206\u6790\u8FC7\u3001\u53C8\u6709\u65B0\u56DE\u590D\u300D\u7684\u697C\u52FE\u4E0A\uFF1A\u8DD1\u7684\u65F6\u5019\u53EA\u628A\u65B0\u697C\u5C42\u9001\u8FDB\u6A21\u578B -->
        <button class="da-mini" data-batch-action="incremental" ${c?"":"disabled"}>\u{1F501} \u53EA\u589E\u91CF${c?` ${c}`:""}</button>
        <!-- \u6E05\u7A7A\u8DDF\u5FEB\u6377\u9009\u62E9\u653E\u4E00\u8D77\uFF1A\u4EE5\u524D\u538B\u5728\u957F\u5217\u8868\u5E95\u4E0B\uFF0C\u8981\u6EDA\u5230\u5E95\u624D\u591F\u5F97\u7740 -->
        <button class="da-mini soft-warn" data-batch-action="clear">\u6E05\u7A7A</button>
      </div>
      <div class="da-batch-kw">
        <input class="da-input" data-role="kw" placeholder="\u5173\u952E\u8BCD\uFF0C\u5982 \u95F2\u804A\u697C / \u76F4\u64AD\u697C" value="${p(s)}" />
        <button class="da-mini" data-batch-action="kw5">\u9009 5</button>
        <button class="da-mini" data-batch-action="kw10">\u9009 10</button>
      </div>
      ${k.note?`<div class="da-caveat">${p(k.note)}</div>`:""}
      <div class="da-batch-summary da-muted">
        \u5DF2\u9009 <strong data-role="sel-count">${A}</strong> / ${E.length}
        ${g?` \xB7 ${g} \u6761\u5DF2\u5206\u6790\u8FC7`:""}
        ${c?` \xB7 <span class="da-batch-new">${c} \u6761\u6709\u65B0\u56DE\u590D\uFF08\u53EA\u589E\u91CF\u8DD1\u65B0\u697C\u5C42\uFF09</span>`:""}
        ${x?` \xB7 ${x} \u6761\u65E0\u65B0\u56DE\u590D\uFF08\u81EA\u52A8\u8DF3\u8FC7\uFF09`:""}
      </div>
      <div class="da-batch-list">${E.map(q=>L(q,o.has(q.topicId))).join("")}</div>
      <div class="da-batch-actions da-batch-sticky">
        <span class="da-batch-summary da-muted" style="margin:0">\u5DF2\u9009 <strong data-role="sel-count">${A}</strong> / ${E.length}</span>
        <span style="flex:1"></span>
        <button class="da-action" data-batch-action="start">\u{1F680} \u5F00\u59CB\u5206\u6790</button>
      </div>`}function M(k){let E=k.items,A=E.filter(g=>g.prevTotal===null),x=E.filter(g=>g.prevTotal!==null&&g.diff>0),c=A.length+x.filter(g=>o.has(g.topicId)).length;e.innerHTML=`
      <div class="da-batch-head">
        <strong>\u{1F4CA} \u786E\u8BA4\u5206\u6790\u8303\u56F4</strong>
        <span class="da-muted">\u70B9\u4E00\u884C\u53EF\u5207\u300C\u91CD\u5206\u6790 / \u8DF3\u8FC7\u300D</span>
      </div>
      ${A.length?`<div class="da-batch-fresh">\u{1F195} ${A.length} \u6761\u4ECE\u6CA1\u5206\u6790\u8FC7\uFF0C\u76F4\u63A5\u5206\u6790</div>`:""}
      <div class="da-batch-confirm">
        ${x.map(g=>`<button class="da-batch-confirm-row ${o.has(g.topicId)?"on":"off"}" data-batch-action="toggle" data-id="${p(g.topicId)}">
              <span class="da-batch-title">${p(ne(g.title,26))}</span>
              <span class="da-batch-new">+${g.diff} \u65B0\u56DE\u590D</span>
              <span class="da-batch-toggle">${o.has(g.topicId)?`\u{1F501} \u589E\u91CF +${g.diff}`:"\u23ED\uFE0F \u8DF3\u8FC7"}</span>
            </button>`).join("")}
      </div>
      <div class="da-caveat">
        \u6709\u65B0\u56DE\u590D\u7684\u697C\u8D70<b>\u589E\u91CF</b>\uFF1A\u53EA\u628A\u4E0A\u6B21\u5206\u6790\u4E4B\u540E\u7684\u65B0\u697C\u5C42\u9001\u8FDB\u6A21\u578B\uFF0C\u4E0D\u662F\u4ECE\u5934\u91CD\u8DD1\u3002
      </div>
      <div class="da-batch-actions">
        <button class="da-mini" data-batch-action="back">\u2190 \u8FD4\u56DE</button>
        <span style="flex:1"></span>
        <button class="da-action" data-batch-action="confirm-start" ${c?"":"disabled"}>\u{1F680} \u5206\u6790 ${c} \u6761</button>
      </div>`}function C(k){let E=k.currentSince&&k.phase==="running"?Math.max(0,Math.round((Date.now()-k.currentSince)/1e3)):0,A=k.items.length,x=k.doneCount+k.failedCount+k.skippedCount,c=A?Math.round(x/A*100):0,g=k.items.find($=>$.state==="running"),q=k.items.filter($=>$.state!=="pending"||$===g).slice(-14).map($=>`<div class="da-batch-prog-row ${$.state}">
          <span>${To[$.state]} ${p(ne($.title,24))}</span>
          <span class="da-muted">${$.state==="done"?`${$.total??""} \u5C42`:$.state==="failed"?p($.error??""):""}</span>
        </div>`).join("");e.innerHTML=`
      <div class="da-batch-head">
        <strong>\u{1F3B5} \u975E\u5E38\u597D\u97F3\u7EFC\u7EC4\uFF0C\u4F7F\u6211\u6478\u9C7C\u4E4B\u9B42\u65CB\u8F6C</strong>
        <span class="da-muted">${k.phase==="paused"?"\u5DF2\u6682\u505C":k.phase==="running"?"\u8FDB\u884C\u4E2D":k.phase}</span>
      </div>
      <div class="da-bar"><i style="width:${c}%"></i></div>
      <div class="da-batch-summary">
        <strong>${x}</strong> / ${A} \xB7 \u6210\u529F ${k.doneCount} \xB7 \u5931\u8D25 ${k.failedCount} \xB7 \u8DF3\u8FC7 ${k.skippedCount}
      </div>
      <div class="da-batch-status">${p(k.message)}${E>0?` <span class="da-muted">\xB7 \u8FD9\u4E00\u5E16\u5DF2\u7528 ${E}s</span>`:""}</div>
      <div class="da-batch-prog">${q}</div>
      <div class="da-batch-actions">
        ${k.phase==="paused"?'<button class="da-mini" data-batch-action="resume">\u25B6\uFE0F \u7EE7\u7EED</button>':'<button class="da-mini" data-batch-action="pause">\u23F8\uFE0F \u6682\u505C</button>'}
        <button class="da-mini" data-batch-action="stop">\u23F9\uFE0F \u5B8C\u5168\u505C\u6B62</button>
        <span style="flex:1"></span>
        <button class="da-mini" data-batch-action="open-history">\u{1F4DC} \u5386\u53F2</button>
      </div>
      <div class="da-caveat">\u5173\u6389\u8FD9\u4E2A\u5C0F\u7A97\u4E5F\u6CA1\u5173\u7CFB\uFF1A\u4EFB\u52A1\u5728\u540E\u53F0\u8DD1\uFF0C\u518D\u70B9\u5F00\u8FD8\u5728\uFF08\u53EA\u6709\u300C\u23F9\uFE0F \u5B8C\u5168\u505C\u6B62\u300D\u4F1A\u771F\u7684\u505C\uFF09\u3002</div>`}function f(k){let E=k.items.filter(A=>A.state==="failed");e.innerHTML=`
      <div class="da-batch-head">
        <strong>${k.phase==="done"?"\u{1F389} \u6279\u91CF\u5B8C\u6210":"\u23F9\uFE0F \u5DF2\u505C\u6B62"}</strong>
        <span class="da-muted">${k.groupName||""}</span>
      </div>
      <div class="da-batch-summary">
        \u6210\u529F <strong>${k.doneCount}</strong> \xB7 \u5931\u8D25 ${k.failedCount} \xB7 \u8DF3\u8FC7 ${k.skippedCount} \xB7 \u5171 ${k.items.length}
      </div>
      ${E.length?`<div class="da-batch-prog">${E.slice(0,8).map(A=>`<div class="da-batch-prog-row failed"><span>\u274C ${p(ne(A.title,24))}</span><span class="da-muted">${p(A.error??"")}</span></div>`).join("")}</div>`:""}
      <div class="da-batch-actions">
        <button class="da-action" data-batch-action="open-history">\u{1F4DC} \u67E5\u770B\u5386\u53F2</button>
        ${E.length?'<button class="da-mini" data-batch-action="retry">\u{1F504} \u91CD\u8BD5\u5931\u8D25\u9879</button>':""}
        <button class="da-mini" data-batch-action="refresh">\u{1F504} \u8FD4\u56DE\u9009\u62E9</button>
      </div>`}async function T(){n={kind:"loading",message:"\u6B63\u5728\u8BFB\u53D6\u672C\u7EC4\u5E16\u5B50\u2026"},l();let k=mt(),E=[],A="dom",x="";if(k)try{let c=await B({type:"batch:threads",groupId:k,limit:100});c.threads?.length?(E=c.threads.map(g=>({...g,url:g.url||`https://www.douban.com/group/topic/${g.topicId}/`})),A="api"):c.error&&(x=`\u63A5\u53E3\u8BFB\u53D6\u5931\u8D25\uFF08${c.error}\uFF09\uFF0C\u5DF2\u6539\u7528\u9875\u9762\u6293\u53D6`)}catch(c){x=`\u63A5\u53E3\u8BFB\u53D6\u5931\u8D25\uFF08${c instanceof Error?c.message:String(c)}\uFF09\uFF0C\u5DF2\u6539\u7528\u9875\u9762\u6293\u53D6`}if(E.length<3){let c=Ln(60);c.length>E.length&&(E=c,A="dom")}if(E.length===0){n={kind:"error",message:"\u6CA1\u6709\u5728\u8FD9\u4E2A\u9875\u9762\u4E0A\u627E\u5230\u5E16\u5B50\u94FE\u63A5\u3002\u8BF7\u786E\u8BA4\u4F60\u5728\u5C0F\u7EC4\u7684\u4E3B\u9898\u5217\u8868\u9875\uFF08\u4E0D\u662F\u5E16\u5B50\u8BE6\u60C5\u9875\uFF09\uFF0C\u5FC5\u8981\u65F6\u5237\u65B0\u4E00\u4E0B\u3002",canRetry:!0},l();return}try{let g=(await B({type:"batch:plan",groupId:k||"unknown",threads:E})).items??[];for(let q of g)(q.prevTotal===null||q.diff>0)&&o.add(q.topicId);o=new Set([...o].filter(q=>g.some($=>$.topicId===q))),i(),n={kind:"picker",items:g,source:A,note:x||void 0},l()}catch(c){n={kind:"error",message:`\u8BFB\u53D6\u5386\u53F2\u5BF9\u7167\u5931\u8D25\uFF1A${c instanceof Error?c.message:String(c)}`,canRetry:!0},l()}}async function D(){try{let E=(await B({type:"batch:state"})).batch;if(!E)return;E.phase==="running"||E.phase==="paused"?(n={kind:"progress",snap:E},l()):(E.phase==="done"||E.phase==="stopped")&&(n={kind:"summary",snap:E},l())}catch{}}async function H(){let E=(n.kind==="picker"||n.kind==="confirm"?n.items:[]).filter(A=>o.has(A.topicId));if(E.length===0){t.toast("\u5148\u52FE\u9009\u8981\u5206\u6790\u7684\u5E16\u5B50");return}try{n={kind:"progress",snap:(await B({type:"batch:start",groupId:mt()||"unknown",groupName:pt(),threads:E.map(({topicId:x,url:c,title:g,replies:q,lastReply:$})=>({topicId:x,url:c,title:g,replies:q,lastReply:$}))})).batch},l()}catch(A){t.toast(A instanceof Error?A.message:String(A))}}let F=k=>{let E=k.target?.closest("[data-batch-action]");if(!E)return;let A=E.dataset.batchAction,x=E.dataset.id??"";switch(A&&k.stopPropagation(),A){case"refresh":T();break;case"open-history":t.onOpenHistory();break;case"all":{let c=n.kind==="picker"?n.items:[];o=new Set(c.map(g=>g.topicId)),i(),l();break}case"recent5":case"recent10":{let c=n.kind==="picker"?n.items:[],g=A==="recent5"?5:10,q=[...c].sort(($,P)=>(P.lastReply??"").localeCompare($.lastReply??""));o=new Set(q.slice(0,g).map($=>$.topicId)),i(),l();break}case"hot5":case"hot10":{let c=n.kind==="picker"?n.items:[],g=A==="hot5"?5:10,q=[...c].sort(($,P)=>P.replies-$.replies);o=new Set(q.slice(0,g).map($=>$.topicId)),i(),l();break}case"kw5":case"kw10":{let c=n.kind==="picker"?n.items:[],g=A==="kw5"?5:10,q=s.trim();if(!q){t.toast("\u5148\u8F93\u5165\u5173\u952E\u8BCD");break}let $=c.filter(P=>P.title.includes(q));if($.length===0){t.toast(`\u6CA1\u6709\u6807\u9898\u542B\u300C${q}\u300D\u7684\u5E16\u5B50`);break}o=new Set($.slice(0,g).map(P=>P.topicId)),i(),l();break}case"incremental":{let g=(n.kind==="picker"?n.items:[]).filter(q=>q.prevTotal!==null&&q.diff>0);if(g.length===0){t.toast("\u6CA1\u6709\u300C\u5DF2\u5206\u6790 + \u6709\u65B0\u56DE\u590D\u300D\u7684\u697C\uFF1B\u6CA1\u5206\u6790\u8FC7\u7684\u8BF7\u7528\u300C\u6700\u65B0 5 / \u5168\u9009\u300D");break}o=new Set(g.map(q=>q.topicId)),i(),l();break}case"clear":o=new Set,i(),l();break;case"start":{let c=n.kind==="picker"?n.items:[],g=c.filter($=>o.has($.topicId));if(g.length===0){t.toast("\u5148\u52FE\u9009\u8981\u5206\u6790\u7684\u5E16\u5B50");return}if(g.filter($=>$.prevTotal!==null&&$.diff>0).length>0){n={kind:"confirm",items:c},l();return}H();break}case"toggle":{o.has(x)?o.delete(x):o.add(x),i(),l();break}case"confirm-start":H();break;case"back":{n={kind:"picker",items:n.kind==="confirm"?n.items:[],source:"api"},l();break}case"pause":B({type:"batch:pause"}).then(()=>{},()=>{});break;case"resume":B({type:"batch:resume"}).then(()=>{},()=>{});break;case"stop":B({type:"batch:stop"}).then(()=>{},()=>{});break;case"retry":B({type:"batch:retryFailed"}).then(c=>{c.batch&&(n={kind:"progress",snap:c.batch},l())},c=>t.toast(c instanceof Error?c.message:String(c)));break}},V=k=>{let E=k.target;E?.getAttribute("data-role")==="kw"&&(s=E.value)},K=k=>{let E=k.target;if(!E?.classList.contains("da-batch-check"))return;let A=E.dataset.id??"";A&&(E.checked?o.add(A):o.delete(A),i(),e.querySelectorAll('[data-role="sel-count"]').forEach(x=>{x.textContent=String(o.size)}))};return e.addEventListener("click",F),e.addEventListener("input",V),e.addEventListener("change",K),D().then(()=>{if(n.kind==="loading")return T()}),{refresh:T,sync:async()=>{try{let E=(await B({type:"batch:state"})).batch;if(E&&(E.phase==="running"||E.phase==="paused")){n={kind:"progress",snap:E},l();return}if(E&&(E.phase==="done"||E.phase==="stopped")&&(n.kind==="progress"||n.kind==="loading")){n={kind:"summary",snap:E},l();return}}catch{}(n.kind==="loading"||n.kind==="error")&&await T()},apply:k=>{k.phase==="running"||k.phase==="paused"?n={kind:"progress",snap:k}:(k.phase==="done"||k.phase==="stopped")&&(n={kind:"summary",snap:k}),l()},destroy:()=>{r=!0,h!==null&&window.clearInterval(h),e.removeEventListener("click",F),e.removeEventListener("input",V),e.removeEventListener("change",K)}}}function Cn(t){return!Number.isFinite(t)||t<0?"\u2014":t===0?"\xA50":t<.01?"\u4E0D\u5230 \xA50.01":t<1?`\xA5${t.toFixed(3)}`:t<100?`\xA5${t.toFixed(2)}`:`\xA5${Math.round(t)}`}function Le(t){return!Number.isFinite(t)||t<0?"\u2014":t<1e3?String(Math.round(t)):t<1e6?`${(t/1e3).toFixed(t<1e4?1:0)}k`:`${(t/1e6).toFixed(1)}M`}var ae=t=>String(t).padStart(2,"0");function gt(t){return t.replace(/(?:#\s*)?\b\d{12,}\b/g,"").replace(/[ \t]{2,}/g," ").replace(/[（(]\s*[)）]/g,"").trim()}function oe(t){if(!t)return"";let e=new Date(t);return`${e.getFullYear()}-${ae(e.getMonth()+1)}-${ae(e.getDate())} ${ae(e.getHours())}:${ae(e.getMinutes())}`}function So(t){return`<div class="da-chips">${[`${t.total} \u5C42`,`${t.authors} \u4EBA`,`\u5747 ${t.avgChars} \u5B57`,`\u96F6\u8D5E ${(t.zeroLikeRate*100).toFixed(0)}%`,`\u6700\u9AD8\u8D5E ${t.maxLikes}`,`\u8DE8\u5EA6 ${t.spanHours}h`].map(n=>`<span class="da-chip">${p(n)}</span>`).join("")}</div>`}function Eo(t){if(t.heat.length===0)return"";let e=Math.max(...t.heat.map(o=>o.count),1);return`<div class="da-heat" aria-label="\u53D1\u5E16\u65F6\u6BB5\u5206\u5E03">${t.heat.map(o=>`<span style="height:${Math.max(8,Math.round(o.count/e*100))}%" title="${p(o.slot)} ${o.count} \u5C42"></span>`).join("")}</div>`}function Lo(t,e){return t.citations.length===0?'<span class="da-muted" style="font-size:12px">\uFF08\u65E0\u53EF\u9A8C\u8BC1\u5F15\u7528\uFF09</span>':t.citations.slice(0,6).map(n=>{let o=e.get(n),s=o?`#${o}`:"\u5F15\u7528";return`<button class="da-cite" data-action="cite" data-id="${p(n)}">${p(s)}</button>`}).join("")}var Pn={pro:"\u652F\u6301",con:"\u53CD\u5BF9",mixed:"\u6DF7\u5408"};function Mo(t,e,n){let o=b=>`<button class="da-cite" data-action="cite" data-id="${p(b)}">#${n.get(b)??""}</button>`,s=t.map(b=>{let i=Math.max(0,Math.min(100,Math.round(b.share??0))),h=b.points.map(j=>`<div class="da-stance-point">${p(gt(j.claim))} ${j.citations.slice(0,4).map(o).join(" ")}</div>`).join("");return`<div class="da-stance">
        <div class="da-stance-head">
          <span class="da-stance-side">${p(Pn[b.side]??b.side)}</span>
          <strong>${p(b.label)}</strong>
          <span class="da-muted">${i}%</span>
        </div>
        <div class="da-stance-bar"><i style="width:${i}%"></i></div>
        ${h}
      </div>`}).join(""),r=e.length?`<div class="da-section-title">\u89C2\u70B9\u805A\u7C7B\uFF08${e.length}\uFF09</div>${e.map(b=>`<div class="da-cluster">
            <span class="da-chip">${p(Pn[b.side]??b.side)}</span>
            <strong>${p(b.label)}</strong>
            <div class="da-muted">${p(gt(b.summary))}</div>
            <div>${b.citations.slice(0,4).map(o).join(" ")}</div>
          </div>`).join("")}`:"";return t.length===0&&e.length===0?"":`<div class="da-section-title">\u7ACB\u573A\u5206\u5E03</div>
    <div class="da-stances">${s}</div>
    ${r}`}function Io(t,e){return`<div class="da-topic">
    <div class="da-topic-head">
      <span class="da-topic-entity">${p(gt(t.entity))}</span>
      <span>${p(t.hotness)}</span>
    </div>
    <div class="da-topic-desc">${p(gt(t.description))}</div>
    <div>${Lo(t,e)}</div>
  </div>`}function Co(t,e=!1){let n=new Map(t.citations.map(x=>[x.id,x.floor])),o=t.mode.mode==="chat"?"\u95F2\u804A\u697C":t.mode.mode==="event"?"\u4E8B\u4EF6\u697C":"\u6DF7\u5408",s=t.result.topics.length?`<div class="da-section-title">\u70ED\u8BAE\u8BDD\u9898\uFF08${t.result.topics.length}\uFF09</div>${t.result.topics.map(x=>Io(x,n)).join("")}`:'<div class="da-muted">\u6CA1\u6709\u8BC6\u522B\u51FA\u660E\u786E\u8BDD\u9898</div>',r=t.note?`<div class="da-note">\u{1F4DD} ${p(t.note)}</div>`:"",b=e?`<div class="da-edit" data-role="edit">
        <div class="da-section-title">\u7F16\u8F91\u7ED3\u679C</div>
        <label class="hint">\u7ED3\u8BBA</label>
        <input class="da-input" data-role="edit-headline" maxlength="200" value="${p(t.result.headline)}" />
        <label class="hint">\u5907\u6CE8\uFF08\u53EA\u7ED9\u81EA\u5DF1\u770B\uFF0C\u4E0D\u53C2\u4E0E\u5206\u6790\uFF09</label>
        <textarea class="da-input" data-role="edit-note" rows="2" maxlength="500" placeholder="\u4F8B\u5982\uFF1A\u8FD9\u662F\u7B2C 7 \u671F\u9996\u64AD\uFF0C\u4E0B\u6B21\u770B\u7B2C 8 \u671F">${p(t.note??"")}</textarea>
        ${t.result.topics.length>0?`<div class="hint">\u52FE\u9009\u8981\u9690\u85CF\u7684\u8BDD\u9898\uFF08\u4FDD\u5B58\u540E\u4ECE\u7ED3\u679C\u91CC\u79FB\u9664\uFF09</div>
               <div class="da-edit-topics">${t.result.topics.map((x,c)=>`<label><input type="checkbox" data-role="edit-hide" data-index="${c}" /> ${p(x.entity)}</label>`).join("")}</div>`:""}
        <div class="da-actions">
          <button class="da-action" data-action="edit-save">\u4FDD\u5B58</button>
          <button class="da-action ghost" data-action="edit-cancel">\u53D6\u6D88</button>
        </div>
      </div>`:"",i=t.followupEnabled===!1?"":`<div class="da-followup-bar" data-role="followup">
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
      </div>`,h=t.followups??[],j=h.length>0?`<details class="da-fold" data-role="saved-followups">
           <summary class="da-fold-summary">\u{1F4AC} \u95EE\u8FC7\u7684\u95EE\u9898\uFF08${h.length}\uFF09
             <span class="da-muted">\xB7 \u70B9\u5F00\u67E5\u770B</span>
           </summary>
           <div class="da-fold-body">${h.map(x=>`<div class="da-saved-followup">
                 <div class="da-saved-q">Q\uFF1A${p(x.q)}</div>
                 <div class="da-saved-a">${p(x.a.length>600?`${x.a.slice(0,600)}\u2026`:x.a)}</div>
               </div>`).join("")}</div>
         </details>`:"",l=t.hiddenTopics??[],L=l.length>0?`<div class="da-hidden-topics" data-role="hidden-topics">
           <span class="da-muted">\u5DF2\u9690\u85CF ${l.length} \u4E2A\u8BDD\u9898</span>
           <button class="da-mini" data-action="restore-topics">\u6062\u590D\u5168\u90E8</button>
         </div>`:"",z=Mo(t.result.stances??[],t.result.opinionClusters??[],n),M=t.result.hotComments.length?`<div class="da-section-title">\u503C\u5F97\u5355\u770B</div>${t.result.hotComments.map(x=>`<div class="da-comment">
            <button class="da-cite" data-action="cite" data-id="${p(x.commentId)}">#${x.floor}</button>
            <span>${p(gt(x.why||""))}</span>
          </div>`).join("")}`:"",C=t.result.highlights.length?`<div class="da-section-title">\u540D\u573A\u9762</div>${t.result.highlights.map(x=>`<div class="da-quote">${p(x.quote)}
            <button class="da-cite" data-action="cite" data-id="${p(x.commentId)}">\u67E5\u770B #${n.get(x.commentId)??""}</button>
          </div>`).join("")}`:"",f=t.topLiked&&t.topLiked.length>0?`<div class="da-section-title">\u697C\u5185\u6700\u9AD8\u8D5E Top${t.topLiked.length}</div>`+t.topLiked.map(x=>`<div class="da-comment da-top-liked">
               <div class="da-top-liked-head">
                 <span class="da-chip">\u{1F44D} ${x.likes}</span>
                 <button class="da-cite" data-action="cite" data-floor="${x.floor}" title="\u770B\u539F\u6587">#${x.floor}</button>
                 <span class="da-muted">${p(x.authorName)}</span>
               </div>
               <div class="da-top-liked-text">${p(gt(x.text.slice(0,180)))}</div>
             </div>`).join(""):t.stats.likesSum>0?'<div class="da-section-title">\u697C\u5185\u6700\u9AD8\u8D5E</div><div class="da-muted">\u8FD9\u6761\u8BB0\u5F55\u6765\u81EA\u65E7\u7248\u672C\uFF0C\u5F53\u65F6\u6CA1\u5B58\u9AD8\u8D5E\u5FEB\u7167\uFF1B\u91CD\u65B0\u5206\u6790\u4E00\u6B21\u5C31\u4F1A\u51FA\u73B0\u3002</div>':'<div class="da-section-title">\u697C\u5185\u6700\u9AD8\u8D5E</div><div class="da-muted">\u8FD9\u4E2A\u697C\u8FD8\u6CA1\u6709\u4EBA\u70B9\u8FC7\u8D5E\uFF0C\u6CA1\u6709\u53EF\u6392\u7684\u697C\u5C42\u3002</div>',T=t.aliases&&t.aliases.groups.length>0?`<details class="da-fold" data-role="alias-fold">
           <summary class="da-fold-summary">\u4EE3\u53F7\u5BF9\u7167\uFF08${t.aliases.groups.length}\uFF09
             <span class="da-muted">\xB7 \u70B9\u5F00\u67E5\u770B</span>
           </summary>
           <div class="da-fold-body">
             ${t.aliases.groups.map(x=>`<div class="da-comment"><strong>${p(x.canonical)}</strong> \u2190 ${p(x.aliases.join("\u3001"))}</div>`).join("")}
           </div>
         </details>`:"",D=t.result.caveats.length?`<details class="da-fold" data-role="caveat-fold">
         <summary class="da-fold-summary">\u26A0\uFE0F \u672A\u5B9A\u8BBA\u7684 ${t.result.caveats.length} \u4E2A\u95EE\u9898
           <span class="da-muted">\xB7 \u70B9\u5F00\u67E5\u770B</span>
         </summary>
         <div class="da-fold-body">
           <div class="da-caveat">${t.result.caveats.map(x=>p(gt(x))).join("\uFF1B")}</div>
         </div>
       </details>`:"",H=t.warnings.length?`<div class="da-warn">${t.warnings.slice(0,4).map(x=>p(x)).join("<br>")}</div>`:"",F=t.provider&&t.provider.model?`<span class="da-chip da-chip-provider" title="\u672C\u6B21\u5206\u6790\u4F7F\u7528\u7684\u4F9B\u5E94\u5546 / \u6A21\u578B">\u{1F9E0} ${p(t.provider.label||t.provider.id)} / ${p(t.provider.model)}</span>`:"",V=t.incremental.isIncremental?`<span class="da-chip">\u589E\u91CF +${t.incremental.added} \u5C42</span>`:"",K=t.postDate?`<span class="da-chip">\u{1F4C5} \u5E16\u5B50 ${p(t.postDate.slice(0,10))}</span>`:"",k=t.stats.declaredTotal||t.stats.topicCommentsCount,E=k>t.stats.total?` \xB7 \u63A5\u53E3\u58F0\u660E ${k} \u5C42\uFF08\u542B\u5DF2\u5220/\u4E0D\u53EF\u89C1\uFF09`:"",A=[o,`${t.stats.total}\u5C42`,t.incremental.isIncremental?`\u589E\u91CF+${t.incremental.added}`:"",oe(t.analyzedAt).replace(/^\d{4}-/,"")].filter(Boolean);return`
    <div class="da-headline">${p(gt(t.result.headline)||"\uFF08\u65E0\u7ED3\u8BBA\uFF09")}</div>
    <details class="da-fold da-meta-fold" data-role="meta-fold">
      <summary class="da-fold-summary">${p(A.join(" \xB7 "))}</summary>
      <div class="da-fold-body">
        <div class="da-chips">
          <span class="da-chip">${o}</span>
          ${F}
          ${V}
          ${K}
          <span class="da-chip">${p(oe(t.analyzedAt))}</span>
        </div>
        ${So(t.stats)}
        ${Eo(t.stats)}
      </div>
    </details>
    ${j}
    ${L}
    ${s}
    ${z}
    ${M}
    ${C}
    ${f}
    ${T}
    ${D}
    ${H}
    ${i}
    <div class="da-actions">
      <button class="da-action" data-action="again">\u91CD\u65B0\u5206\u6790</button>
      <button class="da-action ghost" data-action="copy">\u590D\u5236\u7ED3\u8BBA\u6587\u672C</button>
      <button class="da-action ghost" data-action="copy-md" title="\u5E26\u6807\u9898/\u8BDD\u9898/\u5F15\u7528\u697C\u5C42\u7684 Markdown\uFF0C\u9002\u5408\u53D1\u7FA4\u6216\u8D34\u8FDB\u7B14\u8BB0">\u590D\u5236 Markdown</button>
      ${e?"":'<button class="da-action ghost" data-action="edit">\u270F\uFE0F \u7F16\u8F91</button>'}
      <button class="da-action ghost" data-action="edit-undo" data-role="undo" style="display: none">\u64A4\u9500\u7F16\u8F91</button>
      <button class="da-action ghost" data-action="share-card" title="\u751F\u6210\u4E00\u5F20 1080 \u5BBD\u7684\u5206\u6790\u5361\u7247 PNG">\u{1F5BC}\uFE0F \u5206\u4EAB\u56FE</button>
      <button class="da-action ghost" data-action="history">\u5386\u53F2</button>
      <button class="da-action ghost" data-action="lexicon">\u{1F4D6} \u8BCD\u5178</button>
    </div>
    ${r}
    ${b}
    <div class="da-foot">\u7ED3\u679C\u5DF2\u5B58\u5728\u6269\u5C55\u5185\u90E8\uFF08\u5386\u53F2\u8BB0\u5F55\uFF09\uFF0C\u4E0D\u4F1A\u81EA\u52A8\u4E0B\u8F7D\u4EFB\u4F55\u6587\u4EF6 \xB7 \u5171 ${t.stats.total} \u5C42\u6709\u6548\u8BC4\u8BBA${p(E)} \xB7 ${t.calls} \u6B21\u8C03\u7528 \xB7 \u8F93\u5165 ${Le(t.tokens.prompt)} / \u8F93\u51FA ${Le(t.tokens.completion)} tokens${t.costCny!==void 0?` \xB7 \u7EA6 ${Cn(t.costCny)}`:""}${t.lexiconSuggestions?` \xB7 \u{1F4D6} ${t.lexiconSuggestions} \u6761\u8BCD\u5178\u5F85\u786E\u8BA4`:""}</div>
  `}function Po(t){let e=Math.max(3,Math.min(99,t.stage.percent??5)),n=t.trail.slice(-4).reverse();return`
    <div class="da-progress-label">${p(t.stage.message)}</div>
    <div class="da-bar"><i style="width:${e}%"></i></div>
    <div class="da-stages">${n.map(o=>p(o)).join("<br>")}</div>
    <div class="da-actions">
      ${t.paused?'<button class="da-action" data-action="resume">\u25B6\uFE0F \u7EE7\u7EED</button>':'<button class="da-action ghost" data-action="pause">\u23F8\uFE0F \u6682\u505C</button>'}
      <button class="da-action ghost" data-action="cancel">\u23F9\uFE0F \u4E2D\u6B62</button>
    </div>
    <div class="da-caveat">\u5173\u6389\u8FD9\u4E2A\u5C0F\u7A97\u3001\u70B9\u9875\u9762\u522B\u5904\u3001\u53BB\u770B\u5386\u53F2\u90FD\u4E0D\u4F1A\u4E2D\u65AD\u5206\u6790\uFF08\u4EFB\u52A1\u5728\u540E\u53F0\u8DD1\uFF09\uFF0C\u53EA\u6709\u70B9\u300C\u23F9\uFE0F \u4E2D\u6B62\u300D\u624D\u4F1A\u505C\u3002</div>
    ${t.staleHint?`<div class="da-caveat">${p(t.staleHint)}</div>`:""}
  `}function An(t){switch(t.status){case"idle":return`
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
        <div class="da-muted">\u5206\u6790\u4F1A\u628A\u8BC4\u8BBA\u53D1\u9001\u5230\u4F60\u914D\u7F6E\u7684 AI \u4F9B\u5E94\u5546\uFF1B\u70B9\u4E0A\u9762\u4EFB\u4F55\u5165\u53E3\u90FD\u4E0D\u4F1A\u767D\u8DD1 token\u3002</div>`;case"prompt-history":{let e=oe(t.peek.analyzedAt);return`
        <div class="da-muted">\u8FD9\u4E2A\u5E16\u5B50\u5728 ${p(e)} \u5206\u6790\u8FC7\uFF0C\u5F53\u65F6 ${t.peek.total} \u5C42\uFF08\u7EA6 ${Math.max(1,Math.ceil(t.peek.total/100))} \u9875\uFF09\u3002</div>
        <div class="da-muted" style="font-size:12px">\u300C\u589E\u91CF\u5206\u6790\u300D\u53EA\u628A\u65B0\u697C\u5C42\u9001\u8FDB\u6A21\u578B\uFF0C\u7701 token \u4E5F\u66F4\u5FEB\u3002</div>
        <div class="da-actions">
          <button class="da-action" data-action="again">\u589E\u91CF\u5206\u6790\uFF08\u53EA\u8DD1\u65B0\u589E\uFF09</button>
          <button class="da-action ghost" data-action="view-last">\u770B\u4E0A\u6B21\u7ED3\u679C</button>
        </div>
      `}case"running":return Po(t);case"result":return Co(t.payload,t.editing===!0);case"error":return`
        <div class="da-error">${p(t.message)}</div>
        <div class="da-actions">
          ${t.kind==="config"?'<button class="da-action" data-action="open-options">\u6253\u5F00\u8BBE\u7F6E</button>':""}
          <button class="da-action ghost" data-action="again">\u91CD\u8BD5</button>
        </div>
      `}}function Me(t){let e=t.trim(),n=e.match(/^([^｜|\n]{1,12}?)\s*[｜|]\s*(.+)$/);if(!n)return e;let o=n[1].trim(),s=n[2].trim();return!o||s.length<2||/[，。！？?!,.;；]/.test(o)?e:s}function _n(t){let e=t.mode==="group",n=t.mode==="topic"?Me(t.title):t.title,s=String(t.postDate??"").match(/^(\d{4}-\d{2}-\d{2})/)?.[1]??"",r=s?`${n} \xB7 ${s}`:n;return`
    <button class="da-btn" data-action="toggle" title="${e?"\u6279\u91CF\u5206\u6790\u672C\u7EC4\u5E16\u5B50":"\u5206\u6790\u5F53\u524D\u5E16\u5B50 (Ctrl+Shift+A)"}">${e?"\u{1F3B5} \u6279\u91CF\u5206\u6790":"\u{1F916} AI \u5206\u6790"}</button>
    <section class="da-panel" role="dialog" aria-label="\u8BA8\u8BBA\u5206\u6790">
      <header class="da-head">
        <div class="da-grab" data-role="grab" aria-hidden="true"><span></span></div>
        <div class="da-title" data-role="title" title="${p(r)}"><span class="da-title-text" data-role="title-text">${p(n)}</span><span class="da-title-date" data-role="title-date"${s?"":" hidden"}>${p(s)}</span><button class="da-title-close" data-action="minimize" data-role="title-close" title="\u6536\u8D77\u9762\u677F" aria-label="\u6536\u8D77\u9762\u677F"></button></div>
        <div class="da-head-actions">
          <button class="da-icon wide" data-action="history-back" data-role="history-back" title="\u8FD4\u56DE\u5386\u53F2\u5217\u8868" hidden>\u2190 \u5386\u53F2</button>
          <button class="da-icon wide" data-action="history" title="\u5386\u53F2\u8BB0\u5F55">\u{1F4DC} \u5386\u53F2</button>
          <button class="da-icon wide" data-action="lexicon" title="\u672C\u7EC4\u4EE3\u53F7\u8BCD\u5178">\u{1F4D6} \u8BCD\u5178</button>
          <button class="da-icon" data-action="export-corpus" title="\u5BFC\u51FA\u672C\u7EC4\u8BED\u6599\uFF08\u5EFA\u8BCD\u5178\u7528\uFF09">\u{1F4E4}</button>
          ${e?'<button class="da-icon" data-action="digest" title="\u7EC4\u5185\u8FD1\u671F\u6C47\u603B\uFF08\u53EA\u6C47\u603B\u5DF2\u6709\u5206\u6790\uFF0C\u4E0D\u8C03\u7528\u6A21\u578B\uFF09">\u{1F4C5}</button>':""}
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
  `}function Hn(t,e){let n=Math.floor((t.floor-1)/100)*100,o=`${e.split("?")[0]}?start=${n}`,s=t.text.length>300?`${t.text.slice(0,300)}\u2026`:t.text,r=typeof window<"u"&&!!window.__DA_ANDROID__;return`<div class="da-cite-backdrop" data-role="citation-card">
    <div class="da-cite-card" data-role="cite-card" role="dialog" aria-label="\u7B2C ${t.floor} \u5C42\u539F\u6587">
      <div class="da-cite-head">
        <span class="da-cite-floor">#${t.floor}</span>
        <span class="da-cite-author">${p(t.authorName||"")}</span>
        <span style="flex: 1"></span>
        <button class="da-icon" data-action="close-cite" title="\u5173\u95ED\uFF08Esc\uFF09">\u2715</button>
      </div>
      <div class="da-cite-body">${p(s)}</div>
      <div class="da-cite-foot">
        ${r?"":`<a class="da-mini" href="${p(o)}" target="_blank" rel="noreferrer">\u5728\u8C46\u74E3\u6253\u5F00\u8FD9\u4E00\u9875</a>`}
        <span style="flex: 1"></span>
        <button class="da-mini" data-action="close-cite">\u5173\u95ED</button>
      </div>
    </div>
  </div>`}function Nn(t){let e=[];e.push(`\u300A${t.title}\u300B`),e.push(`${t.total} \u5C42 \xB7 ${t.stats.authors} \u4EBA \xB7 ${oe(t.analyzedAt)}`),e.push(""),e.push(t.result.headline);for(let n of t.result.topics)e.push(`- ${n.entity}\uFF08${n.hotness}\uFF09\uFF1A${n.description}`);if(t.result.highlights.length){e.push(""),e.push("\u540D\u573A\u9762\uFF1A");for(let n of t.result.highlights)e.push(`\u300C${n.quote}\u300D`)}return e.join(`
`)}var Ao={pos:"\u6B63\u9762",neg:"\u8D1F\u9762",neutral:"\u4E2D\u6027",mixed:"\u6709\u4E89\u8BAE"},Rn={pro:"\u652F\u6301",con:"\u53CD\u5BF9",mixed:"\u6DF7\u5408"};function J(t){return(t??"").replace(/\s+/g," ").trim()}function se(t){return String(t).padStart(2,"0")}function _o(t){if(!t||!Number.isFinite(t))return"";let e=new Date(t);return`${e.getFullYear()}-${se(e.getMonth()+1)}-${se(e.getDate())} ${se(e.getHours())}:${se(e.getMinutes())}`}function Ie(t,e){let n=[];for(let o of t){let s=e.get(o);s!==void 0&&!n.includes(`#${s}`)&&n.push(`#${s}`)}return n.join("\u3001")}function Dn(t){let{result:e,stats:n}=t,o=new Map((t.citations??[]).map(l=>[l.id,l.floor])),s=[];s.push(`# ${J(t.title)||"\uFF08\u65E0\u6807\u9898\uFF09"}`,"");let r=[];t.url&&r.push(J(t.url)),r.push(`${n.total} \u5C42\u6709\u6548\u8BC4\u8BBA`),n.authors>0&&r.push(`${n.authors} \u4EBA\u53C2\u4E0E`),n.likesSum>0&&r.push(`\u{1F44D} ${n.likesSum}`),t.postDate&&r.push(`\u5E16\u5B50 ${J(t.postDate).slice(0,10)}`),t.analyzedAt&&r.push(`\u5206\u6790\u4E8E ${_o(t.analyzedAt)}`),t.provider?.model&&r.push(`\u672C\u6B21\u4F7F\u7528 ${J(t.provider.label||t.provider.id)} / ${J(t.provider.model)}`),s.push(`> ${r.filter(Boolean).join(" \xB7 ")}`,""),J(e.headline)&&s.push("## \u603B\u7ED3","",J(e.headline),""),e.topics.length>0&&(s.push(`## \u70ED\u8BAE\u8BDD\u9898\uFF08${e.topics.length}\uFF09`,""),e.topics.forEach((l,L)=>{let z=Ao[l.sentiment]??l.sentiment,M=[`${L+1}. **${J(l.entity)}**`,J(l.hotness),z].filter(Boolean).join(" \xB7 ");s.push(M),J(l.description)&&s.push(`   ${J(l.description)}`);let C=Ie(l.citations,o);C&&s.push(`   \u5F15\u7528\uFF1A${C}`)}),s.push(""));let b=e.stances??[];if(b.length>0){s.push("## \u7ACB\u573A\u5206\u5E03","");for(let l of b){let L=Math.round(l.share??0);s.push(`- **${Rn[l.side]??l.side} \xB7 ${J(l.label)}**${L>0?`\uFF08${L}%\uFF09`:""}`);for(let z of l.points){let M=Ie(z.citations,o);s.push(`  - ${J(z.claim)}${M?`\uFF08${M}\uFF09`:""}`)}}s.push("")}let i=e.opinionClusters??[];if(i.length>0){s.push("## \u89C2\u70B9\u805A\u7C7B","");for(let l of i){let L=Ie(l.citations,o);s.push(`- **${Rn[l.side]??l.side} \xB7 ${J(l.label)}**\uFF1A${J(l.summary)}${L?`\uFF08${L}\uFF09`:""}`)}s.push("")}if(e.hotComments.length>0){s.push("## \u503C\u5F97\u5355\u770B","");for(let l of e.hotComments)s.push(`- #${l.floor} ${J(l.why)}`);s.push("")}if(e.highlights.length>0){s.push("## \u540D\u573A\u9762","");for(let l of e.highlights){let L=o.get(l.commentId),z=L!==void 0?` \u2014 #${L}`:"";s.push(`- \u300C${J(l.quote)}\u300D${z}`)}s.push("")}let h=t.topLiked??[];if(h.length>0){s.push(`## \u697C\u5185\u6700\u9AD8\u8D5E Top${h.length}`,"");for(let l of h)s.push(`- \u{1F44D} ${l.likes} \xB7 #${l.floor} \xB7 ${J(l.authorName)}\uFF1A${J(l.text)}`);s.push("")}let j=t.aliases?.groups??[];if(j.length>0){s.push("## \u4EE3\u53F7\u5BF9\u7167","");for(let l of j)s.push(`- ${J(l.canonical)} \u2190 ${J(l.aliases.join("\u3001"))}`);s.push("")}if(e.caveats.length>0){s.push("## \u672A\u5B9A\u8BBA\u7684\u95EE\u9898","");for(let l of e.caveats)s.push(`- ${J(l)}`);s.push("")}if(t.warnings&&t.warnings.length>0){s.push("## \u63D0\u793A","");for(let l of t.warnings)s.push(`- ${J(l)}`);s.push("")}return s.push("---","\u7531\u300C\u8C46\u74E3AI\u5206\u6790\u52A9\u624B\u300D\u751F\u6210"),s.join(`
`).replace(/\n{3,}/g,`

`).trim()+`
`}async function re(t){try{if(navigator.clipboard?.writeText)return await navigator.clipboard.writeText(t),!0}catch{}let e=document.createElement("textarea");e.value=t,e.style.position="fixed",e.style.left="-9999px",document.body.appendChild(e),e.select();let n=!1;try{n=document.execCommand("copy")}catch{n=!1}return e.remove(),n}function Et(t,e){let n=p(t);return n=n.replace(/`([^`\n]+)`/g,"<code>$1</code>"),n=n.replace(/\*\*([^*\n]+)\*\*/g,"<strong>$1</strong>"),n=n.replace(/(^|[\s(（])\*([^*\n]+)\*/g,"$1<em>$2</em>"),e.floorLink&&(n=n.replace(/(?:#|第\s*)(\d{1,6})(?:\s*(?:楼|层))?/g,(o,s)=>{let r=Number(s);return!Number.isFinite(r)||!e.floorLink(r)?o:`<button class="da-cite" data-action="cite" data-floor="${r}">${o.trim()}</button>`})),n}function ie(t,e={}){let n=String(t??"").replace(/\r/g,"").split(`
`),o=[],s=null,r=()=>{s&&(o.push(`<${s.type}>${s.items.map(b=>`<li>${b}</li>`).join("")}</${s.type}>`),s=null)};for(let b of n){let i=b.trimEnd();if(!i.trim()){r();continue}let h=/^(#{1,4})\s+(.*)$/.exec(i);if(h){r();let z=h[1].length<=2?3:4;o.push(`<h${z}>${Et(h[2].trim(),e)}</h${z}>`);continue}if(/^-{3,}$/.test(i.trim())){r(),o.push("<hr />");continue}let j=/^>\s?(.*)$/.exec(i);if(j){r(),o.push(`<blockquote>${Et(j[1].trim(),e)}</blockquote>`);continue}let l=/^\s*[-*+]\s+(.*)$/.exec(i);if(l){(!s||s.type!=="ul")&&(r(),s={type:"ul",items:[]}),s.items.push(Et(l[1].trim(),e));continue}let L=/^\s*\d+[.)]\s+(.*)$/.exec(i);if(L){(!s||s.type!=="ol")&&(r(),s={type:"ol",items:[]}),s.items.push(Et(L[1].trim(),e));continue}if(s&&s.items.length>0&&/^\s{2,}\S/.test(b)){let z=s.items.length-1;s.items[z]=`${s.items[z]}<div class="da-md-sub">${Et(i.trim(),e)}</div>`;continue}r(),o.push(`<p>${Et(i.trim(),e)}</p>`)}return r(),o.join("")}function On(t){let e=document.createElement("div");e.className="da-drawer-backdrop",e.innerHTML=`<section class="da-drawer" role="dialog" aria-label="\u7EC4\u5185\u6C47\u603B">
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
  </section>`;let n=e.querySelector('[data-role="body"]'),o=e.querySelector('[data-role="sub"]'),s=e.querySelector('[data-role="days"]'),r="",b=()=>{Q("digest",!1),e.remove()};async function i(){n&&(n.innerHTML='<div class="da-muted">\u8BFB\u53D6\u4E2D\u2026</div>');try{let h=s?.value??"7",j=h.startsWith("limit:"),l=j?Number(h.slice(6))||20:void 0,L=await t.send({type:"digest:group",groupId:t.groupId,groupName:t.groupName,...j?{limit:l}:{days:Number(h)||7}});if(L.ok===!1)throw new Error(L.error??"\u751F\u6210\u5931\u8D25");if(r=L.markdown??"",n&&(n.innerHTML=`<div class="da-digest-rich" data-role="md">${ie(r)}</div>`),o){let z=L.missing&&L.missing>0?` \xB7 \u26A0\uFE0F \u8FD8\u6709 ${L.missing} \u5E16\u6CA1\u5206\u6790`:"";o.textContent=`\u8986\u76D6 ${L.posts??0} \u4E2A\u5E16\u5B50 \xB7 ${L.floors??0} \u5C42 \xB7 \u53EA\u6C47\u603B\u5DF2\u6709\u5206\u6790\u7ED3\u679C\uFF0C\u4E0D\u8C03\u7528\u6A21\u578B${z}`}}catch(h){n&&(n.innerHTML=`<div class="da-muted">\u751F\u6210\u5931\u8D25\uFF1A${p(h instanceof Error?h.message:String(h))}</div>`)}}return e.addEventListener("click",h=>{let l=h.target.closest("[data-act]")?.dataset.act;if(l==="close"){b();return}if(l==="refresh"){i();return}if(l==="copy"){if(!r){t.toast("\u8FD8\u6CA1\u6709\u53EF\u590D\u5236\u7684\u5185\u5BB9");return}re(r).then(L=>t.toast(L?"\u5DF2\u590D\u5236\u6C47\u603B Markdown":"\u590D\u5236\u5931\u8D25\uFF1A\u8BF7\u624B\u52A8\u9009\u62E9\u6587\u672C"))}}),e.addEventListener("click",h=>{h.target===e&&b()}),s?.addEventListener("change",()=>void i()),t.container.appendChild(e),Q("digest",!0,b),i(),{close:b}}var Fn='"PingFang SC", "Microsoft YaHei", system-ui, -apple-system, sans-serif',Ho="#111827",Ce="#1f2937",Pe="#6b7280",Bn="#111827",No="#9ca3af",Ro="#4b5563";function Do(t,e){let n=0;for(let o of t)/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(o)?n+=e:new RegExp("\\p{Extended_Pictographic}","u").test(o)?n+=e*1.15:n+=e*.56;return n}function Oo(t,e,n){let o=[],s="";for(let r of t){let b=s+r;s&&Do(b,n)>e?(o.push(s),s=r):s=b}return s&&o.push(s),o.length>0?o:[""]}function Gn(t,e={}){let n=Math.min(1600,Math.max(720,Math.round(e.width??1080))),o=Math.max(24,Math.min(120,Math.round(e.padding??56))),s=n-o*2,r=[],b=o;function i(T,D,H,F,V=0){if(T){b+=V;for(let K of Oo(T,s,D))b+=Math.round(D*1.45),r.push({text:K,x:o,y:b,size:D,weight:H,color:F})}}let h=t.stats?.total??0,j=t.stats?.likesSum??0,l=t.analyzedAt?new Date(t.analyzedAt).toISOString().slice(0,10):"",L=t.provider?.model?`${t.provider.label||t.provider.id} / ${t.provider.model}`:"";i(t.title||"\u8C46\u74E3\u5C0F\u7EC4\u8BA8\u8BBA",46,700,Ho);let z=[h>0?`${h} \u5C42\u6709\u6548\u8BC4\u8BBA`:"",j>0?`\u{1F44D} ${j}`:"",L,l].filter(Boolean).join(" \xB7 ");i(z,22,400,Pe,14),i(t.result.headline||"",34,600,Ce,26);let M=t.citations??[],C=(t.result.topics??[]).slice(0,4);if(C.length>0){i(`\u70ED\u8BAE\u8BDD\u9898\uFF08${t.result.topics.length}\uFF09`,26,700,Bn,30);for(let T of C){i(`${T.hotness??""} ${T.entity}`.trim(),28,600,Ce,18),i(T.description??"",22,400,Pe,2);let D=M.find(F=>(T.citations??[]).includes(F.id)),H=D?.text?D.text.replace(/\s+/g," ").trim():"";if(H){let F=H.length>60?`${H.slice(0,60)}\u2026`:H;i(`\u300C${F}\u300D`,20,400,Ro,3)}}}let f=(t.result.stances??[]).slice(0,3);if(f.length>0){i("\u7ACB\u573A\u5206\u5E03",26,700,Bn,30);for(let T of f){let D=Math.round(T.share??0),H=T.side==="pro"?"\u652F\u6301":T.side==="con"?"\u53CD\u5BF9":"\u6DF7\u5408";i(`${H} \xB7 ${T.label}${D>0?`\uFF08${D}%\uFF09`:""}`,26,600,Ce,14);let F=T.points?.[0]?.claim;F&&i(F,21,400,Pe,2)}}return i(`\u7531\u300C\u8C46\u74E3AI\u5206\u6790\u52A9\u624B\u300D\u751F\u6210${t.url?` \xB7 ${t.url.replace(/^https?:\/\//,"").slice(0,60)}`:""}`,18,400,No,28),{width:n,height:b+o,blocks:r}}async function Wn(t=3e3){let e=document.fonts;e?.ready&&await Promise.race([e.ready,new Promise(n=>setTimeout(n,t))])}function Kn(t){let e=document.createElement("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");if(!n)throw new Error("\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301\u751F\u6210\u56FE\u7247\uFF08\u9700\u8981\u6D4F\u89C8\u5668 canvas\uFF09");n.fillStyle="#ffffff",n.fillRect(0,0,t.width,t.height),n.fillStyle="#2e7d32",n.fillRect(0,0,10,t.height);for(let o of t.blocks)n.font=`${o.weight} ${o.size}px ${Fn}`,n.fillStyle=o.color,n.fillText(o.text,o.x,o.y);return e}function Un(t){return new Promise((e,n)=>{if(typeof t.toBlob!="function"){n(new Error("\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301\u751F\u6210\u56FE\u7247\uFF08\u7F3A\u5C11 toBlob\uFF09"));return}t.toBlob(o=>o?e(o):n(new Error("\u751F\u6210\u56FE\u7247\u5931\u8D25\uFF1Acanvas \u6CA1\u6709\u8FD4\u56DE\u6570\u636E")),"image/png")})}function ht(t,e,n){return!Number.isFinite(t)||n<e?e:Math.min(Math.max(e,t),n)}function Vn(t,e,n){return{width:e.width-t.width-n*2,height:e.height-t.height-n*2}}function Ft(t,e,n,o=8){let s=n.width-e.width-o,r=n.height-e.height-o;return{left:Math.round(ht(t.left,o,s)),top:Math.round(ht(t.top,o,r))}}function Xn(t,e,n,o=8){let s=Vn(e,n,o);if(s.width<=0||s.height<=0)return null;let r=Ft(t,e,n,o);return{x:Number(((r.left-o)/s.width).toFixed(3)),y:Number(((r.top-o)/s.height).toFixed(3))}}function Zn(t,e,n,o=8){if(!t||!Number.isFinite(t.x)||!Number.isFinite(t.y))return null;let s=Vn(e,n,o),r=o+ht(t.x,0,1)*Math.max(0,s.width),b=o+ht(t.y,0,1)*Math.max(0,s.height);return Ft({left:r,top:b},e,n,o)}function Qn(t){if(!t||typeof t!="object")return null;let e=t,n=e.x,o=e.y;return typeof n!="number"||typeof o!="number"||!Number.isFinite(n)||!Number.isFinite(o)?null:{x:ht(n,0,1),y:ht(o,0,1)}}var Yn=320,Jn=220;function le(t,e,n=8){let o=Math.max(Yn,e.width-n*2),s=Math.max(Jn,e.height-n*2);return{width:Math.round(ht(t.width,Yn,o)),height:Math.round(ht(t.height,Jn,s))}}function Ae(t){if(!t||typeof t!="object")return null;let e=t,n=e.width,o=e.height;return typeof n!="number"||typeof o!="number"||!Number.isFinite(n)||!Number.isFinite(o)?null:{width:n,height:o}}function ta(t,e,n=8){let o=Ae(t);return o?le(o,e,n):null}var Bo=12;function ea(t){let e=t.margin??Bo,{panel:n,viewport:o}=t,s=n.left-e*2,r=Math.max(240,t.cardWidth),b=Math.max(160,Math.min(o.height-e*2,n.height>0?n.height:o.height-e*2)),i=Math.max(e,Math.min(n.top+(n.height-b)/2,o.height-b-e));if(s>=Math.min(r,280)){let j=Math.min(r,s);return{side:"left",width:j,left:Math.max(e,n.left-e-j),top:i,height:b}}let h=Math.min(r,Math.max(240,n.width-e*2));return{side:"inside",width:h,left:Math.round(n.left+(n.width-h)/2),top:i,height:b}}function na(t){return t.width>0?t.width<=480:!1}function aa(t){return t.height<420?12:18}function oa(t,e=8*6){let n=t.endX-t.startX,o=t.endY-t.startY;return o>e&&o>Math.abs(n)*1.5}function sa(t,e,n=8){return Math.abs(t)>n||Math.abs(e)>n}function ra(t){let e=t.visualViewport,n=t.document?.documentElement,o=Math.round(e?.width||t.innerWidth||n?.clientWidth||0),s=Math.round(e?.height||t.innerHeight||n?.clientHeight||0);return{width:o,height:s}}var ia="douban-ai-analyzer-host";function la(t){let e=document.getElementById(ia);e&&e.remove();let n=document.createElement("div");n.id=ia;let o=n.attachShadow({mode:"open"}),s=document.createElement("style");s.textContent=Qe,o.appendChild(s);let r=document.createElement("div");r.className="da-root";let b=t.mode==="topic"?jt(t.postDate)||Bt():"";r.innerHTML=_n({title:t.title,postDate:b,mode:t.mode}),o.appendChild(r),(document.getElementById("da-native-root")||document.getElementById("da-native-hide-orig"))&&n.classList.add("da-hide-trigger"),document.body.appendChild(n);let i=r.querySelector(".da-panel"),h=r.querySelector('[data-role="body"]'),j=r.querySelector(".da-btn"),l=!1;function L(){let a=m(),S=!!window.__DA_ANDROID__||na({width:a.width,height:a.height});return S===l?!1:(l=S,r.classList.toggle("mobile",l),i&&(l?(i.style.removeProperty("left"),i.style.removeProperty("top"),i.style.right="",i.style.bottom="",i.style.removeProperty("width"),i.style.removeProperty("height"),i.style.maxHeight="none"):(lt(),v())),!0)}L();let z=t.mode==="group",M=t.topicId??"",C=z?mt():"",f={status:"idle"},T=null,D=!1,H=M,F=!0,V="followupBreatheShown",K=!1,k=0;function E(a){K&&(K=!1,a.classList.add("breathe"),window.clearTimeout(k),k=window.setTimeout(()=>a.classList.remove("breathe"),6e3),chrome.storage.local.set({[V]:!0}).catch(()=>{}))}function A(a){H=a}function x(a){return a?.url.match(/\/topic\/(\d+)/)?.[1]??""}let c=[],g=!1,q=null,$=null,P=!1,G="panelPosRatio",X=null;function u(){let a=i?.getBoundingClientRect();return!a||!(a.width>0)||!(a.height>0)?null:{width:a.width,height:a.height}}function m(){return ra(window)}function w(a){i&&(i.style.left=`${a.left}px`,i.style.top=`${a.top}px`,i.style.right="auto",i.style.bottom="auto")}function _(){if(!i||!i.style.left||!i.style.top)return null;let a=Number.parseFloat(i.style.left),d=Number.parseFloat(i.style.top);return!Number.isFinite(a)||!Number.isFinite(d)?null:{left:a,top:d}}function y(){let a=_(),d=u();if(!a||!d)return!1;let S=Ft(a,d,m());return S.left===a.left&&S.top===a.top?!1:(w(S),!0)}function v(){if(l||!X)return;let a=u();if(!a)return;let d=Zn(X,a,m());d&&w(d)}function O(){if(l)return;let a=_(),d=u();if(!a||!d)return;let S=Xn(a,d,m());S&&(X=S,chrome.storage.local.set({[G]:S}).catch(()=>{}))}function W(){i&&(i.style.left="",i.style.top="",i.style.right="",i.style.bottom="",X=null,chrome.storage.local.remove(G).catch(()=>{}))}let N="panelSizePx",et=null;function kt(){let a=i?.style.width?Number.parseFloat(i.style.width):0,d=i?.style.height?Number.parseFloat(i.style.height):0;return a>0&&d>0?{width:a,height:d}:u()}function lt(){if(l||!et||!i)return;let a=ta(et,m());a&&(i.style.width=`${a.width}px`,i.style.height=`${a.height}px`,i.style.maxHeight="none")}function ya(){if(l)return;let a=kt();!i||!a||(et=a,chrome.storage.local.set({[N]:a}).catch(()=>{}))}function fa(){if(l)return!1;let a=kt();if(!a)return!1;let d=le(a,m());return d.width===a.width&&d.height===a.height?!1:(i&&(i.style.width=`${d.width}px`,i.style.height=`${d.height}px`),!0)}chrome.storage.local.get([V]).then(a=>{K=a[V]!==!0,K&&f.status==="result"&&Z()}).catch(()=>{}),chrome.storage.local.get([G,N]).then(a=>{X=Qn(a[G]),et=Ae(a[N]),It()&&(lt(),v())}).catch(()=>{});let De=0;function Wt(a=!1){let d=r.querySelector('[data-action="history"]');d&&(!a&&Date.now()-De<5e3||(De=Date.now(),(async()=>{try{let[S,I]=await Promise.all([chrome.runtime.sendMessage({type:"history:count"}),M?chrome.runtime.sendMessage({type:"history:peek",topicId:M}):Promise.resolve({exists:!1})]),R=Number(S?.count??0),nt=!!I?.exists;d.classList.toggle("has-data",R>0),d.classList.toggle("has-current",nt);let tt=R>0?`\u{1F4DC} \u5386\u53F2<i class="da-count">${R>99?"99+":R}</i>`:"\u{1F4DC} \u5386\u53F2";d.innerHTML!==tt&&(d.innerHTML=tt),d.title=R>0?`\u5386\u53F2\u8BB0\u5F55\uFF1A\u5171 ${R} \u6761${nt?" \xB7 \u672C\u5E16\u5DF2\u5206\u6790\u8FC7":""}`:"\u5386\u53F2\u8BB0\u5F55"}catch{}})()))}function U(a){let d=document.createElement("div");d.className="da-toast",d.textContent=a,r.appendChild(d),window.setTimeout(()=>d.remove(),2400)}async function Oe(a){let d=await re(a);U(d?"\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F":"\u590D\u5236\u5931\u8D25\uFF1A\u8BF7\u624B\u52A8\u9009\u62E9\u6587\u672C")}let de=null;function ba(a){let d=r.querySelector('[data-role="undo"]');d&&(d.style.display="",window.setTimeout(()=>{d.isConnected&&(d.style.display="none")},a*1e3))}async function ce(){if(!H)return;let a=await Ot(H);a&&(T=a,f={status:"result",payload:a},Z())}async function xa(){if(T)try{let a=Gn(T);await Wn();let d=Kn(a),S=await Un(d),I=URL.createObjectURL(S),R=document.createElement("a");R.href=I,R.download=`douban-ai-${H||x(T)||"analysis"}.png`,R.click(),window.setTimeout(()=>URL.revokeObjectURL(I),3e3),U(`\u5206\u4EAB\u56FE\u5DF2\u751F\u6210\uFF08${a.width}\xD7${a.height}\uFF09`)}catch(a){U(`\u751F\u6210\u56FE\u7247\u5931\u8D25\uFF1A${a instanceof Error?a.message:String(a)}`)}}async function za(){let a=H||x(T),d=T?.hiddenTopics?.length??0;if(!(!a||d===0))try{await B({type:"history:update",topicId:a,patch:{restoreTopics:Array.from({length:d},(S,I)=>I)}}),await ce(),U(`\u5DF2\u6062\u590D ${d} \u4E2A\u8BDD\u9898`)}catch(S){U(`\u6062\u590D\u5931\u8D25\uFF1A${S instanceof Error?S.message:String(S)}`)}}async function wa(){let a=H||x(T);if(!a)return;let d=r.querySelector('[data-role="edit-headline"]')?.value??"",S=r.querySelector('[data-role="edit-note"]')?.value??"",I=[];r.querySelectorAll('[data-role="edit-hide"]').forEach(R=>{R.checked&&I.push(Number(R.dataset.index??-1))});try{await B({type:"history:update",topicId:a,patch:{headline:d,note:S,hideTopics:I}}),await ce(),U("\u5DF2\u4FDD\u5B58\uFF0830 \u79D2\u5185\u53EF\u64A4\u9500\uFF09"),ba(30)}catch(R){U(`\u4FDD\u5B58\u5931\u8D25\uFF1A${R instanceof Error?R.message:String(R)}`)}}async function ja(){let a=H||x(T);if(a)try{await B({type:"history:undoEdit",topicId:a}),await ce(),U("\u5DF2\u64A4\u9500\u7F16\u8F91")}catch(d){U(`\u64A4\u9500\u5931\u8D25\uFF1A${d instanceof Error?d.message:String(d)}`)}}function ka(){if(!z){U("\u7EC4\u5185\u6C47\u603B\u53EA\u5728\u5C0F\u7EC4\u9875\u53EF\u7528");return}let a=mt();if(!a){U("\u6CA1\u80FD\u8BC6\u522B\u5F53\u524D\u5C0F\u7EC4");return}de?.close(),de=On({groupId:a,groupName:pt(),container:r,send:d=>B(d),toast:U})}let ft=null;function Lt(a){let d=r.querySelector('[data-role="followup-stop"]'),S=r.querySelector('[data-action="followup-send"]');d&&(d.style.display=a?"":"none"),S&&(S.disabled=a)}function va(){let a=H||x(T);if(!a){U(z?"\u5148\u5728\u5C0F\u7EC4\u91CC\u70B9\u5F00\u4E00\u4E2A\u5E16\u5B50\u5206\u6790\uFF0C\u6216\u4ECE\u300C\u5386\u53F2\u300D\u91CC\u6253\u5F00\u67D0\u5E16\u7684\u7ED3\u679C\uFF0C\u518D\u8FFD\u95EE":"\u6CA1\u6709\u53EF\u8FFD\u95EE\u7684\u5E16\u5B50\uFF1A\u8FD9\u5E16\u8FD8\u6CA1\u5206\u6790\u8FC7\uFF0C\u5148\u70B9\u300C\u5F00\u59CB\u5206\u6790\u300D");return}A(a);let d=r.querySelector('[data-role="followup-q"]')?.value.trim()??"";if(!d){U("\u5148\u5199\u4E2A\u95EE\u9898");return}let S=r.querySelector('[data-role="followup-cross"]')?.checked??!1,I=()=>r.querySelector('[data-role="followup-answer"]'),R=()=>r.querySelector('[data-role="followup-status"]'),nt=I(),tt=R();ft?.disconnect();let $t=chrome.runtime.connect({name:"followup"});ft=$t,nt&&(nt.textContent="");let Ht=r.querySelector('[data-role="followup-error"]');Ht&&(Ht.style.display="none",Ht.textContent=""),tt&&(tt.textContent="\u51C6\u5907\u4E2D\u2026"),Lt(!0);let ke=!1;$t.onMessage.addListener(Y=>{if(Y?.type==="status"){let rt=R();rt&&(rt.textContent=Y.message??"");return}if(Y?.type==="token"){let rt=I();rt&&(rt.textContent+=Y.text??"");return}if(Y?.type==="done"){ke=!0,Lt(!1);let rt=R();if(rt){let it=Y.scope?`\u68C0\u7D22 ${Y.scope.threads} \u4E2A\u5E16\u5B50 \xB7 ${Y.scope.floors} \u5C42`:"",Rt=Y.notes&&Y.notes.length>0?` \xB7 ${Y.notes.join("\uFF1B")}`:"";rt.textContent=`${it}${Rt}`}let Nt=new Set((Y.citations??[]).map(it=>it.floor)),ut=I(),Ze=Y.answer??ut?.textContent??"";if(ut&&(ut.innerHTML=ie(Ze,{floorLink:it=>Nt.has(it)})),B({type:"followup:save",topicId:a,q:d,a:Ze,citations:Y.citations??[]}).catch(()=>{}),r.querySelector('[data-role="followup-cites"]')?.remove(),Y.citations&&Y.citations.length>0&&ut){let it=document.createElement("div");it.className="da-followup-cites",it.dataset.role="followup-cites";for(let Rt of Y.citations){let Tt=document.createElement("button");Tt.className="da-cite",Tt.dataset.action="cite",Tt.dataset.floor=String(Rt.floor),Tt.textContent=`#${Rt.floor}`,Tt.title=Rt.excerpt,it.appendChild(Tt)}ut.after(it)}return}if(Y?.type==="error"){ke=!0,Lt(!1);let rt=R();rt&&(rt.textContent="\u8FFD\u95EE\u6CA1\u6709\u6267\u884C");let Nt=r.querySelector('[data-role="followup-error"]');if(Nt){let ut=Y.error??"\u672A\u77E5\u9519\u8BEF";Nt.textContent=Y.canAnalyze?`${ut}\u2014\u2014\u5148\u5206\u6790\u4E00\u6B21\uFF0C\u4E4B\u540E\u5C31\u80FD\u8FFD\u95EE\u3002`:ut,Nt.style.display=""}}}),$t.onDisconnect.addListener(()=>{chrome.runtime.lastError,ft=null,Lt(!1);let Y=R();!ke&&Y?.textContent&&!Y.textContent.startsWith("\u8FFD\u95EE\u5931\u8D25")&&(Y.textContent="\u8FFD\u95EE\u8FDE\u63A5\u5DF2\u65AD\u5F00")}),$t.postMessage({action:"ask",topicId:a,question:d,scope:S?"group":"thread"})}function qa(){try{ft?.postMessage({action:"cancel"})}catch{}ft?.disconnect(),ft=null,Lt(!1)}let Kt=a=>{!(a==="light"||a==="dark"||a==="mint"||a==="sepia"||a==="ocean"||a==="night")||r.dataset.theme===a||(r.dataset.theme=a,r.classList.toggle("dark",a==="dark"||a==="night"),Mt())};try{let a=window.localStorage?.getItem("da_theme_v1");a&&Kt(a)}catch{}chrome.storage.local.get(["da_theme_v1","darkMode"]).then(a=>{let d=typeof a.da_theme_v1=="string"?a.da_theme_v1:"";if(d==="light"||d==="dark"||d==="mint"||d==="sepia"||d==="ocean"||d==="night"){Kt(d);return}let S=a.darkMode===!0;r.classList.toggle("dark",S),Mt(),window.__daSetNativeDark?.(S)});let Be=(a,d)=>{if(d!=="local")return;let S=a.da_theme_v1?.newValue;if(typeof S=="string"){Kt(S);return}"darkMode"in a&&!r.dataset.theme&&(r.classList.toggle("dark",a.darkMode?.newValue===!0),Mt())};chrome.storage.onChanged?.addListener(Be);let Ut=["off","low","high"],$a={off:"\u{1F4A4}",low:"\u{1F4A1}",high:"\u{1F9E0}"},bt="off";function Fe(){chrome.runtime.sendMessage({type:"config:get"}).then(a=>{if(g)return;let d=a?.config,S=d?.analysis?.thinking;S&&Ut.includes(S)&&(bt=S),Ge();let I=d?.analysis?.followupEnabled!==!1,R=I!==F;F=I,R&&f.status==="result"&&Z()}).catch(()=>{})}Fe();function Ge(){let a=r.querySelector('[data-action="thinking"]');a&&(a.textContent=$a[bt])}function Ta(){let a=Ut.indexOf(bt);bt=Ut[(a+1)%Ut.length]??"off",Ge(),chrome.runtime.sendMessage({type:"config:set",patch:{analysis:{thinking:bt}}}).then(()=>U(`\u601D\u8003\u6863\u4F4D\uFF1A${bt==="off"?"\u5173\u95ED\uFF08\u6700\u7701\uFF09":bt==="low"?"\u4F4E":"\u9AD8\uFF08\u6700\u51C6\uFF09"}`)).catch(()=>U("\u8BBE\u7F6E\u6CA1\u4FDD\u5B58\u6210\u529F"))}function Mt(){let a=r.querySelector('[data-action="dark"]');a&&(a.textContent=r.classList.contains("dark")?"\u2600\uFE0F":"\u{1F319}")}function Sa(){let a=!r.classList.contains("dark");r.classList.toggle("dark",a),Mt(),chrome.storage.local.set({darkMode:a}),window.__DA_ANDROID__?.setDarkMode?.(a),window.__daSetNativeDark?.(a)}window.__daSyncPanelDark=a=>{r.classList.toggle("dark",a),Mt(),chrome.storage.local.set({darkMode:a})},window.__daSyncPanelTheme=a=>{Kt(a)};function xt(){if(i?.classList.add("open"),Fe(),Q("panel",!0,zt),l&&j&&(j.style.bottom=`${aa(m())}px`),t.mode==="topic"&&!b){let a=Bt();a&&(b=a,he())}lt(),v(),Wt()}function It(){return!!i?.classList.contains("open")}function zt(){i?.classList.remove("open"),Q("panel",!1)}function Yt(){jn({shadow:o,container:r,currentTopicId:M,toast:U,onDataChanged:()=>Wt(!0),onEntryDeleted:a=>{let d=T?T.url.match(/\/topic\/(\d+)/)?.[1]??"":"";!d||d!==a||(T=null,f={status:"idle"},z&&($?.destroy(),$=null,P=!1,vt(),$?.refresh()),Z())},onOpen:a=>{P&&($?.destroy(),$=null,P=!1),f={status:"result",payload:a},T=a,D=!0,A(x(a)),Z(),xt()}})}function pe(a="list"){hn({shadow:o,container:r,groupName:z?pt():t.title,toast:U,initialMode:a,resolveGroup:async()=>{if(z&&C)return{groupId:C,groupName:pt()};try{let S=await chrome.runtime.sendMessage({type:"topic:group",topicId:M});if(S?.ok&&S.groupId)return{groupId:S.groupId,groupName:S.groupName||t.title}}catch{}let d=Ee(document);if(!d?.groupId)throw new Error("\u62FF\u4E0D\u5230\u5C0F\u7EC4\u4FE1\u606F\uFF08\u9875\u9762\u91CC\u4E5F\u6CA1\u627E\u5230\u5C0F\u7EC4\u94FE\u63A5\uFF09");return{groupId:d.groupId,groupName:d.groupName||t.title}}})}function vt(){h&&($||(P=!0,$=In({container:h,toast:U,onOpenHistory:()=>Yt()})))}function ue(){if(!j)return;let a=z?"\u{1F3B5} \u6279\u91CF\u5206\u6790":"\u{1F916} AI \u5206\u6790",d=st;if(z&&d&&(d.phase==="running"||d.phase==="paused")&&d){let I=d.items.length,R=d.doneCount+d.failedCount+d.skippedCount;j.textContent=d.phase==="paused"?"\u23F8\uFE0F \u6279\u91CF\u5DF2\u6682\u505C":`\u23F3 \u6279\u91CF ${R}/${I}`,j.classList.add("busy"),j.classList.remove("error");return}if(j.classList.toggle("busy",f.status==="running"),j.classList.toggle("error",f.status==="error"),f.status==="running"){j.textContent=f.paused?"\u23F8\uFE0F \u5DF2\u6682\u505C":`\u23F3 ${Math.max(1,Math.round(f.stage.percent??5))}%`;return}f.status==="result"?j.textContent="\u2705 \u770B\u7ED3\u679C":f.status==="error"?j.textContent="\u26A0\uFE0F \u91CD\u8BD5":j.textContent=a}let me=!1,ge=!1;function Ea(){return z&&C?{groupId:C,groupName:pt()}:Ee(document)}async function La(){if(!(me||ge)){ge=!0;try{let a=r.querySelector('[data-role="lex-count"]'),d=null;if(M)try{let S=await B({type:"topic:group",topicId:M});S.postDate&&!b&&(b=jt(S.postDate),he()),S.groupId&&(d={groupId:S.groupId,groupName:S.groupName??""})}catch{}if(d??=Ea(),d){let I=(await B({type:"lexicon:get",groupId:d.groupId,...d.groupName?{groupName:d.groupName}:{}})).lexicon.entries.filter(R=>R.status==="confirmed"&&!R.archived).length;a&&(a.textContent=I>0?`\u672C\u7EC4\u8BCD\u5178 ${I} \u6761`:"\u672C\u7EC4\u8BCD\u5178 0 \u6761 \xB7 \u70B9\u5F00\u53EF\u8F7D\u5165\u9884\u8BBE")}else{let I=(await B({type:"lexicon:list"})).groups??[],R=I.reduce((nt,tt)=>nt+tt.confirmed+tt.suggested,0);a&&(a.textContent=R>0?`${I.length} \u4E2A\u7EC4\u3001\u5171 ${R} \u6761`:"\u8FD8\u6CA1\u6709\u8BB0\u5F55")}me=!!a}catch{}finally{ge=!1}}}function he(){let a=r.querySelector('[data-role="title"]');if(!a)return;let d=r.querySelector('[data-role="title-text"]'),S=r.querySelector('[data-role="title-date"]'),I=f.status==="result"&&f.payload.title.trim()?f.payload.title.trim():t.title,nt=t.mode==="topic"||f.status==="result"?Me(I):I,tt=f.status==="result"&&jt(f.payload.postDate)||(t.mode==="topic"?b:"");d?d.textContent=nt:a.textContent=nt,S&&(S.textContent=tt,S.hidden=!tt),a.title=tt?`${nt} \xB7 ${tt}`:nt}function Z(){if(he(),!h)return;let a=r.querySelector('[data-role="history-back"]');if(a&&(a.hidden=!(D&&f.status==="result")),!P){let d=f.status==="running"?`${f.paused?"1":"0"}:${f.staleHint??""}`:"";if(f.status==="running"&&h.dataset.runningLayout===d){let R=h.querySelector(".da-progress-label"),nt=h.querySelector(".da-bar > i"),tt=h.querySelector(".da-stages");if(R&&nt&&tt){let $t=Math.max(3,Math.min(99,f.stage.percent??5));R.textContent=f.stage.message,nt.style.width=`${$t}%`,tt.innerHTML=f.trail.slice(-4).reverse().map(Ht=>p(Ht)).join("<br>"),ue();return}}h.dataset.runningLayout=d;let S=f.status==="result"?{...f,payload:{...f.payload,followupEnabled:F}}:f;h.innerHTML=An(S);let I=h.querySelector('[data-role="followup-toggle"]');I&&E(I)}f.status==="idle"&&!P&&!me&&La(),f.status==="result"&&(T=f.payload,Wt()),ue()}async function ye(a){if(!g){if(xn(a)){if(!a||P)return;f={status:"running",taskId:a.id,paused:a.state==="paused",stage:{stage:a.stage==="queued"?"fetch-topic":a.stage,message:a.message,percent:a.percent},trail:a.trail.slice(),detached:!0},Z();return}if(a.state==="done"){let d=a.payload??await Ot(a.topicId).then(S=>S??void 0);if(d){f={status:"result",payload:d},Z();return}f={status:"error",message:"\u5206\u6790\u5B8C\u6210\u4E86\uFF0C\u4F46\u7ED3\u679C\u6CA1\u8BFB\u51FA\u6765\uFF08\u5386\u53F2\u53EF\u80FD\u88AB\u6E05\u7406\uFF09\u3002\u70B9\u91CD\u8BD5\u53EF\u4EE5\u518D\u8DD1\u4E00\u6B21\u3002",canRetry:!0},Z();return}if(a.state==="cancelled"){f={status:"error",message:"\u5206\u6790\u5DF2\u4E2D\u6B62\u3002",canRetry:!0},Z();return}if(a.state==="interrupted"){f={status:"error",message:a.message||"\u4EFB\u52A1\u88AB\u6D4F\u89C8\u5668\u56DE\u6536\u4E86\uFF0C\u70B9\u91CD\u8BD5\u53EF\u4EE5\u518D\u8DD1\u4E00\u6B21\u3002",canRetry:!0},Z();return}a.state==="error"&&(f={status:"error",message:a.error??a.message??"\u5206\u6790\u5931\u8D25",canRetry:!0},Z())}}async function fe(){if(D=!1,z){vt(),xt();return}c=[],f={status:"running",paused:!1,stage:{stage:"fetch-topic",message:"\u5DF2\u63D0\u4EA4\uFF0C\u7B49\u5F85\u540E\u53F0\u5F00\u59CB\u2026",percent:2},trail:c,detached:!0},Z(),xt();try{let a=await B({type:"task:start",topicId:M,url:t.url,title:t.title});a.task&&await ye(a.task)}catch(a){f={status:"error",message:a instanceof Error?a.message:String(a),canRetry:!0},Z()}}async function be(){try{let a=await chrome.runtime.sendMessage({type:"history:peek",topicId:M});if(a?.ok&&a.exists)return f={status:"prompt-history",peek:{total:a.total,analyzedAt:a.analyzedAt,title:a.title}},Z(),!0}catch{}return!1}async function Ma(){await be()||await fe()}let Jt=z?"group":"topic";function We(){Sn({scope:Jt,steps:En(Jt),mount:r,queryRoot:r,dark:r.classList.contains("dark"),onClose:()=>{$n(Jt)}})}let Ke=!1;function Ia(){Ke||(Ke=!0,qn(Jt).then(a=>{a||g||setTimeout(()=>{!g&&It()&&We()},260)}))}function Ca(){if(xt(),Ia(),z){vt();return}f.status==="idle"&&be().then(()=>Z())}async function Pa(){if(z){vt();let a=st;a&&$?.apply(a);return}try{let a=await B({type:"task:state",topicId:M});if(a.task){await ye(a.task);return}let d=await Ot(M);d&&(f={status:"result",payload:d},Z())}catch{}}let st=null;function Aa(a){st=a,$?.apply(a),ue()}q=bn({topicId:z?void 0:M,groupId:z?C:void 0,onTask:a=>void ye(a),onBatch:Aa,onReconnect:()=>{Pa()}});let _a=a=>{let d=a.target?.closest("[data-action]");if(!d)return;switch(d.dataset.action){case"toggle":It()?zt():Ca();break;case"start":fe();break;case"lexicon":pe("list");break;case"export-corpus":pe("harvest");break;case"history":Yt();break;case"history-back":Yt();break;case"thinking":Ta();break;case"dark":Sa();break;case"minimize":zt();break;case"close":zt();break;case"again":fe();break;case"pause":f.status==="running"&&f.taskId&&B({type:"task:pause",id:f.taskId}).then(()=>{},I=>U(I instanceof Error?I.message:String(I)));break;case"resume":f.status==="running"&&f.taskId&&B({type:"task:resume",id:f.taskId}).then(()=>{},I=>U(I instanceof Error?I.message:String(I)));break;case"cancel":f.status==="running"&&f.taskId&&B({type:"task:cancel",id:f.taskId}).then(()=>U("\u5DF2\u4E2D\u6B62"),I=>U(I instanceof Error?I.message:String(I)));break;case"cite":{let I=d.dataset.id,R=d.dataset.floor;I?Ye(I):R&&Ye(`#floor:${R}`);break}case"close-cite":Ct();break;case"view-last":Na();break;case"open-options":chrome.runtime.openOptionsPage();break;case"tutorial":We();break;case"open-onboarding":B({type:"options:open",hash:"tutorial"});break;case"copy":{T&&Oe(Nn(T));break}case"copy-md":{T&&Oe(Dn(T));break}case"edit":{T&&(f={status:"result",payload:T,editing:!0},Z());break}case"edit-cancel":{T&&(f={status:"result",payload:T},Z());break}case"restore-topics":{za();break}case"share-card":xa();break;case"edit-save":wa();break;case"edit-undo":ja();break;case"digest":ka();break;case"followup-toggle":{d.classList.remove("breathe"),K=!1,window.clearTimeout(k);let I=r.querySelector('[data-role="followup"]');I&&(I.classList.toggle("open"),I.classList.contains("open")&&r.querySelector('[data-role="followup-q"]')?.focus());break}case"followup-send":va();break;case"followup-stop":qa();break}};o.addEventListener("click",_a),o.addEventListener("click",a=>{a.target.dataset?.role==="citation-card"&&(a.stopPropagation(),Ct())},!0);function Ha(a){let d=Number(a.replace("#floor:",""));if(!Number.isFinite(d))return null;let S=T?.citations.find(R=>R.floor===d);if(S)return S;let I=r.querySelector(`[data-floor="${d}"]`)?.getAttribute("title")??"";return I?{id:`floor-${d}`,floor:d,authorName:"",text:I}:null}function Ue(){let a=r.querySelector('[data-role="cite-card"]'),d=r.querySelector('[data-role="citation-card"]');if(!a||!d)return;if(l){a.style.left="",a.style.top="",a.style.width="",a.style.height="",d.classList.add("inside");return}if(!i)return;let S=i.getBoundingClientRect(),I=ea({panel:{left:S.left,top:S.top,width:S.width,height:S.height},viewport:m(),cardWidth:360});a.style.left=`${Math.round(I.left)}px`,a.style.top=`${Math.round(I.top)}px`,a.style.width=`${Math.round(I.width)}px`,a.style.height=`${Math.round(I.height)}px`,d.classList.toggle("inside",I.side==="inside")}function Ct(){r.querySelector('[data-role="citation-card"]')?.remove(),Q("cite",!1)}function Ye(a){let d=T;if(!d)return;let S=d.citations.find(I=>I.id===a)??Ha(a);if(!S){U("\u8FD9\u4E00\u5C42\u7684\u539F\u6587\u4E0D\u5728\u5FEB\u7167\u91CC\uFF08\u91CD\u65B0\u5206\u6790\u4E00\u6B21\u5C31\u4F1A\u6709\uFF09");return}Ct(),r.insertAdjacentHTML("beforeend",Hn(S,t.url)),Ue(),Q("cite",!0,Ct)}async function Na(){let a=await Ot(M);if(!a){f={status:"error",message:"\u6CA1\u6709\u627E\u5230\u5386\u53F2\u8BB0\u5F55",canRetry:!0},Z();return}f={status:"result",payload:a},Z()}let xe=a=>{if(a.key==="Escape"){if(r.querySelector('[data-role="citation-card"]')){Ct(),a.stopPropagation();return}It()&&(zt(),a.stopPropagation())}};o.addEventListener("keydown",xe),document.addEventListener("keydown",xe,!0);let Je=a=>{!It()||a.composedPath().includes(n)||zt()};document.addEventListener("click",Je,!0);let Ve=0,Xe=0,Pt=!1,ze=!1,wt=r.querySelector(".da-head"),dt={x:0,y:0,at:0},Ra=a=>{if(l){dt={x:a.clientX,y:a.clientY,at:Date.now()};return}if(a.target.closest("[data-action]"))return;Pt=!0,ze=!1;let d=i?.getBoundingClientRect();Ve=a.clientX-(d?.left??0),Xe=a.clientY-(d?.top??0),wt?.setPointerCapture?.(a.pointerId)},Da=a=>{if(l||!Pt||!i)return;ze=!0;let d={left:a.clientX-Ve,top:a.clientY-Xe},S=u();w(S?Ft(d,S,m()):d)},Oa=a=>{if(l){let S=a.clientX-dt.x,I=a.clientY-dt.y;dt.at>0&&Date.now()-dt.at<1500&&oa({startX:dt.x,startY:dt.y,endX:a.clientX,endY:a.clientY})?zt():sa(S,I),dt={x:0,y:0,at:0};return}let d=Pt;Pt=!1,wt?.releasePointerCapture?.(a.pointerId),d&&ze&&O()};wt?.addEventListener("pointerdown",Ra),wt?.addEventListener("pointermove",Da),wt?.addEventListener("pointerup",Oa),wt?.addEventListener("pointercancel",()=>{dt={x:0,y:0,at:0}}),wt?.addEventListener("dblclick",a=>{a.target.closest("[data-action]")||(W(),U("\u9762\u677F\u4F4D\u7F6E\u5DF2\u590D\u4F4D"))});let we=0,qt=()=>{L(),Ue(),fa(),y()&&(window.clearTimeout(we),we=window.setTimeout(()=>O(),250))};window.addEventListener("resize",qt),window.visualViewport?.addEventListener("resize",qt),window.visualViewport?.addEventListener("scroll",qt);let At=r.querySelector('[data-role="resize"]'),Vt=!1,_t={x:0,y:0,width:0,height:0},Ba=a=>{if(!i)return;a.stopPropagation();let d=kt()??{width:440,height:300};Vt=!0,_t={x:a.clientX,y:a.clientY,width:d.width,height:d.height},At?.setPointerCapture?.(a.pointerId)},Fa=a=>{if(!Vt||!i)return;let d=le({width:_t.width+(a.clientX-_t.x),height:_t.height+(a.clientY-_t.y)},m());i.style.width=`${d.width}px`,i.style.height=`${d.height}px`,i.style.maxHeight="none",y()},Ga=a=>{Vt&&(Vt=!1,At?.releasePointerCapture?.(a.pointerId),ya(),O())};At?.addEventListener("pointerdown",Ba),At?.addEventListener("pointermove",Fa),At?.addEventListener("pointerup",Ga);let je=typeof ResizeObserver>"u"?null:new ResizeObserver(()=>{Pt||y()});return je&&i&&je.observe(i),Z(),Wt(!0),{trigger:()=>{if(z){xt(),vt(),st&&(st.phase==="running"||st.phase==="paused")&&$?.apply(st),$?.sync();return}xt(),f.status==="idle"&&Ma()},open:a=>{xt(),a==="history"?Yt():a==="batch"?z&&(vt(),st&&(st.phase==="running"||st.phase==="paused")&&$?.apply(st),$?.sync()):a==="lexicon"?pe("list"):f.status==="idle"&&!z&&be().then(()=>Z())},toast:a=>U(a),destroy:()=>{g=!0,Q("panel",!1),Q("cite",!1),document.removeEventListener("keydown",xe,!0),document.removeEventListener("click",Je,!0),window.removeEventListener("resize",qt),window.visualViewport?.removeEventListener("resize",qt),window.visualViewport?.removeEventListener("scroll",qt),window.clearTimeout(we),je?.disconnect(),ft?.disconnect(),de?.close(),q?.close(),$?.destroy(),chrome.storage.onChanged?.removeListener?.(Be),n.remove()}}}var da="third-party-link";function ca(t){let e=window.__DA_ANDROID__;if(e?.openExternal)try{e.openExternal(t);return}catch{}try{window.open(t,"_blank","noopener,noreferrer")}catch{}}function _e(t){return t==="douban.com"||t.endsWith(".douban.com")||t==="doubanio.com"||t.endsWith(".doubanio.com")}function Fo(t){try{let e=new URL(t,typeof location<"u"?location.href:"https://www.douban.com/");if(!_e(e.host.toLowerCase()))return null;let n=e.pathname.toLowerCase();if(!(n.startsWith("/link2")||n.startsWith("/link/")||n.startsWith("/j/url")||n.startsWith("/redirect")))return null;let s=e.searchParams.get("url")??e.searchParams.get("target")??e.searchParams.get("to");if(!s)return null;let r=s;try{r=decodeURIComponent(s)}catch{}if(r=r.trim(),!/^https?:\/\//i.test(r))return null;let b=new URL(r);return _e(b.host.toLowerCase())?null:r}catch{return null}}function Go(t){try{return new URL(t).host}catch{return t}}function pa(t){return document.querySelector(`[data-da="${da}"]`)?.remove(),new Promise(e=>{let n=document.createElement("div");n.dataset.da=da,n.style.cssText='position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.42);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;font:14px/1.5 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif',n.innerHTML=`
      <div role="dialog" aria-modal="true" style="
        width:100%;max-width:360px;background:#fff;color:#1f2328;border-radius:14px;
        box-shadow:0 16px 48px rgba(0,0,0,.32);padding:16px;box-sizing:border-box">
        <div style="font-weight:700;font-size:15px;margin-bottom:6px">\u63A2\u6D4B\u5230\u7B2C\u4E09\u65B9\u94FE\u63A5</div>
        <div style="color:#6b7770;font-size:12.5px;word-break:break-all;margin-bottom:14px">${Go(t)}</div>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button data-act="cancel" style="
            flex:0 0 auto;padding:9px 16px;border-radius:9px;border:1px solid #e3e6ea;
            background:transparent;color:#6b7770;font:600 13px/1 system-ui,sans-serif">\u53D6\u6D88</button>
          <button data-act="open" style="
            flex:0 0 auto;padding:9px 16px;border-radius:9px;border:1px solid #00b51d;
            background:#00b51d;color:#fff;font:700 13px/1 system-ui,sans-serif">\u7528\u6D4F\u89C8\u5668\u6253\u5F00</button>
        </div>
      </div>`;let o=document.documentElement.classList.contains("da-app-dark"),s=n.firstElementChild;if(s&&o){s.style.background="#1b1f24",s.style.color="#e6e8eb";let i=s.children[1];i&&(i.style.color="#9aa4af")}let r=i=>{n.remove(),document.removeEventListener("keydown",b,!0),e(i)},b=i=>{i.key==="Escape"&&(i.stopPropagation(),r(!1))};n.addEventListener("click",i=>{let h=i.target;if(h===n){r(!1);return}let j=h.closest("[data-act]")?.dataset.act;j==="cancel"?r(!1):j==="open"&&r(!0)}),document.addEventListener("keydown",b,!0),(document.body||document.documentElement).appendChild(n)})}function ua(){let t=window;t.__daThirdPartyLink||(t.__daThirdPartyLink=e=>{let n=(e??"").trim();/^https?:\/\//i.test(n)&&pa(n).then(o=>{o&&ca(n)})})}function ma(){let t=window;t.__daThirdPartyIntercepted||(t.__daThirdPartyIntercepted=!0,document.addEventListener("click",e=>{if(e.defaultPrevented)return;let n=e.target;if(!n||n.closest("#douban-ai-analyzer-host, #da-native-root, #da-quick-nav-host"))return;let o=n.closest("a[href]");if(!o)return;let s=o.getAttribute("href")??"";if(!/^https?:\/\//i.test(s))return;let r=Fo(s),b=r??s;if(!r)try{if(_e(new URL(s).host.toLowerCase()))return}catch{return}e.preventDefault(),e.stopPropagation(),pa(b).then(i=>{i&&ca(b)})},!0))}var Wo=/douban\.com\/group\/topic\/(\d+)/;function ha(){let t=window.location.href,e=t.match(Wo);return e?.[1]?{mode:"topic",topicId:e[1],url:`https://www.douban.com/group/topic/${e[1]}/`}:/douban\.com\/group\//i.test(t)&&St(t)?{mode:"group",url:t}:null}function Ko(){return document.title.replace(/\s*\(豆瓣\)\s*$/,"").trim()||"\u8C46\u74E3\u8BDD\u9898"}var ot=null,He="";function yt(){let t=ha();if(!t){ot?.destroy(),ot=null,He="";return}let e=t.mode==="topic"?`topic:${t.topicId}`:`group:${window.location.pathname}`;ot&&He===e||(ot?.destroy(),ot=la({mode:t.mode,topicId:t.mode==="topic"?t.topicId:void 0,url:t.url,title:Ko(),postDate:t.mode==="topic"?Bt():""}),He=e)}yt();sn();typeof window.__DA_ANDROID__>"u"&&(ua(),ma());window.__daOpenPanel=(t="panel")=>{yt(),ot?.open(t)};window.__daTriggerAnalysis=()=>{yt(),ot?.trigger()};window.__DA_PANEL_READY__=!0;{let t=window.CustomEvent??globalThis.CustomEvent;t&&window.dispatchEvent(new t("da:panel-ready"))}var Gt=null,Ne=new MutationObserver(()=>{document.body&&document.body!==Gt&&(Gt=document.body,Ne.observe(Gt,{childList:!0})),document.getElementById("douban-ai-analyzer-host")||yt()});Ne.observe(document.documentElement,{childList:!0});document.body&&(Gt=document.body,Ne.observe(Gt,{childList:!0}));var ga=window.location.href,Re=()=>{window.location.href!==ga&&(ga=window.location.href,yt())};window.addEventListener("popstate",Re);window.addEventListener("hashchange",Re);typeof window.__DA_ANDROID__>"u"&&window.setInterval(Re,1500);async function Uo(){let t=ha();if(!t)return null;if(t.mode==="group"){let e=mt();return e?{groupId:e,groupName:pt()}:null}try{let e=await B({type:"topic:group",topicId:t.topicId}),n=e?.groupId??"";return n?{groupId:n,groupName:e?.groupName??""}:null}catch{return null}}chrome.runtime.onMessage.addListener((t,e,n)=>{if(t?.type==="trigger-analysis"){yt(),ot?.trigger(),n({ok:!0});return}if(t?.type==="da:selection-add"){let s=String(t.text??"").trim().slice(0,20);if(!s){n({ok:!1,error:"\u6CA1\u6709\u9009\u4E2D\u6587\u5B57"});return}return(async()=>{yt();let r=await Uo();if(!r){ot?.toast("\u52A0\u5165\u8BCD\u5178\u5931\u8D25\uFF1A\u53EA\u5728\u5C0F\u7EC4\u9875\u6216\u8BDD\u9898\u9875\u53EF\u7528"),n({ok:!1,error:"not a group page"});return}try{await B({type:"lexicon:add",groupId:r.groupId,groupName:r.groupName,canonical:s,aliases:[]}),ot?.toast(`\u5DF2\u52A0\u5165\u672C\u7EC4\u8BCD\u5178\uFF1A${s}`),n({ok:!0})}catch(b){let i=b instanceof Error?b.message:String(b);ot?.toast(`\u52A0\u5165\u8BCD\u5178\u5931\u8D25\uFF1A${i}`),n({ok:!1,error:i})}})(),!0}let o=t?.type==="panel:open"?t.target??"panel":null;if(o){yt(),ot?.open(o),n({ok:!0});return}if(t?.type==="douban:fetch"&&t.url)return(async()=>{try{let s=await fetch(t.url,{credentials:"include",signal:AbortSignal.timeout(3e4)});n({ok:!0,status:s.status,body:await s.text()})}catch(s){n({ok:!1,error:s instanceof Error?s.message:String(s)})}})(),!0});})();
