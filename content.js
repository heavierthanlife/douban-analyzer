"use strict";(()=>{var Ye=`:host {\r
  all: initial;\r
}\r
\r
/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u4E3B\u9898\u53D8\u91CF\uFF08\u552F\u4E00\u771F\u6E90\uFF09\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\r
   \u9762\u677F\u91CC\u6240\u6709\u989C\u8272\u90FD\u8D70\u53D8\u91CF\uFF1A.da-root \u662F\u4EAE\u8272\uFF0C.da-root.dark \u662F\u6697\u8272\u3002\r
   \u4E0D\u518D\u4F7F\u7528 @media (prefers-color-scheme)\uFF1A\u5426\u5219\u7CFB\u7EDF\u662F\u6697\u8272\u65F6\uFF0C\r
   \u7528\u6237\u624B\u52A8\u5207\u4EAE\u8272\u4F1A\u88AB\u5A92\u4F53\u67E5\u8BE2again\u538B\u56DE\u6697\u8272\uFF0C\u51FA\u6765\u5C31\u662F\u300C\u70B9\u660E\u6697\u90FD\u662F\u6697\u300D\u3002 */\r
.da-root {\r
  color-scheme: light;\r
  --da-bg: #ffffff;\r
  --da-fg: #1f2328;\r
  --da-fg-2: #3d444d;\r
  --da-muted: #6e7781;\r
  --da-head-bg: #f6f7f9;\r
  --da-border: #e6e8eb;\r
  --da-card: rgba(0, 0, 0, 0.035);\r
  --da-card-2: rgba(127, 127, 127, 0.07);\r
  --da-accent: #2e7d32;\r
  --da-accent-soft: rgba(46, 125, 50, 0.1);\r
  --da-accent-border: rgba(46, 125, 50, 0.45);\r
  --da-on-accent: #ffffff;\r
  --da-btn-bg: linear-gradient(135deg, #ffffff, #f1f6f1);\r
  --da-btn-fg: #1c6b28;\r
  --da-btn-border: rgba(46, 125, 50, 0.28);\r
  --da-btn-shadow: 0 6px 20px rgba(23, 53, 30, 0.16);\r
  --da-input-bg: #ffffff;\r
  --da-danger: #b3261e;\r
  --da-danger-bg: rgba(179, 38, 30, 0.08);\r
  --da-warn: #8a6d3b;\r
  --da-warn-bg: rgba(255, 193, 7, 0.12);\r
  --da-heat: #a5d6a7;\r
  /*\r
   * \u5305\u542B\u5757\uFF1A.da-root \u672C\u8EAB\u4E0D\u6E32\u67D3\u76D2\u5B50\uFF08\u5B83\u53EA\u662F\u6302\u8F7D\u70B9\uFF09\uFF0C\u4F46\u5FC5\u987B\u4E3A\u5185\u90E8\u7684\r
   * \u5F15\u7528\u6D6E\u5C42\u63D0\u4F9B\u5B9A\u4F4D\u53C2\u8003 \u2014\u2014 \u5426\u5219 position:absolute \u4F1A\u4EE5\u6574\u4E2A\u9875\u9762\u4E3A\u53C2\u7167\uFF0C\r
   * \u6D6E\u5C42\u5C31\u8DD1\u5230\u7F51\u9875\u9876\u7AEF\u53BB\u4E86\uFF08\u7528\u6237\u5B9E\u6D4B\u5230\u7684 bug\uFF09\u3002\r
   */\r
  position: fixed;\r
  inset: 0;\r
  z-index: 2147483002;\r
  pointer-events: none;\r
}\r
.da-root.dark {\r
  color-scheme: dark;\r
  --da-bg: #22262b;\r
  --da-fg: #e9ecef;\r
  --da-fg-2: #c3c9d1;\r
  --da-muted: #9aa4af;\r
  --da-head-bg: #2b3036;\r
  --da-border: #3a4048;\r
  --da-card: rgba(255, 255, 255, 0.055);\r
  --da-card-2: rgba(255, 255, 255, 0.075);\r
  --da-accent: #6fdc8c;\r
  --da-accent-soft: rgba(111, 220, 140, 0.14);\r
  --da-accent-border: rgba(111, 220, 140, 0.42);\r
  --da-on-accent: #10241a;\r
  --da-btn-bg: linear-gradient(135deg, #2b323a, #1d2228);\r
  --da-btn-fg: #8ee6a5;\r
  --da-btn-border: rgba(142, 230, 165, 0.28);\r
  --da-btn-shadow: 0 6px 20px rgba(0, 0, 0, 0.45);\r
  --da-input-bg: #1b1f24;\r
  --da-danger: #f08a84;\r
  --da-danger-bg: rgba(240, 138, 132, 0.12);\r
  --da-warn: #e0b872;\r
  --da-warn-bg: rgba(224, 184, 114, 0.12);\r
  --da-heat: #3f7d52;\r
}\r
/* \u516D\u5957\u4E3B\u9898\uFF1A\u548C\u51C6\u539F\u751F\u89C6\u56FE\u5171\u7528 da_theme_v1\uFF08light / dark / mint / sepia / ocean / night\uFF09 */\r
.da-root[data-theme="mint"] {\r
  color-scheme: light;\r
  --da-bg: #eaf5ec;\r
  --da-fg: #1c2b21;\r
  --da-fg-2: #2f4637;\r
  --da-muted: #5f7266;\r
  --da-head-bg: #dff0e2;\r
  --da-border: #d6e8da;\r
  --da-card: #ffffff;\r
  --da-card-2: #e7f4ea;\r
  --da-accent: #2e963d;\r
  --da-accent-soft: rgba(46, 150, 61, 0.12);\r
  --da-accent-border: rgba(46, 150, 61, 0.45);\r
  --da-on-accent: #ffffff;\r
  --da-btn-bg: linear-gradient(135deg, #ffffff, #eaf5ec);\r
  --da-btn-fg: #1f7a34;\r
  --da-btn-border: rgba(46, 150, 61, 0.3);\r
  --da-input-bg: #ffffff;\r
  --da-heat: #93d6a1;\r
}\r
.da-root[data-theme="sepia"] {\r
  color-scheme: light;\r
  --da-bg: #f4ecdd;\r
  --da-fg: #3a3125;\r
  --da-fg-2: #524535;\r
  --da-muted: #7c6f5c;\r
  --da-head-bg: #ece1cc;\r
  --da-border: #e2d5bf;\r
  --da-card: #fffcf4;\r
  --da-card-2: #f0e7d5;\r
  --da-accent: #2f7d43;\r
  --da-accent-soft: rgba(47, 125, 67, 0.12);\r
  --da-accent-border: rgba(47, 125, 67, 0.45);\r
  --da-on-accent: #ffffff;\r
  --da-btn-bg: linear-gradient(135deg, #fffcf4, #f0e7d5);\r
  --da-btn-fg: #1f6b36;\r
  --da-btn-border: rgba(47, 125, 67, 0.3);\r
  --da-input-bg: #fffcf4;\r
  --da-heat: #9ac9a6;\r
}\r
.da-root[data-theme="ocean"] {\r
  color-scheme: light;\r
  --da-bg: #e9f2f9;\r
  --da-fg: #1a2a35;\r
  --da-fg-2: #2d4252;\r
  --da-muted: #5c7284;\r
  --da-head-bg: #ddebf6;\r
  --da-border: #d3e2ee;\r
  --da-card: #ffffff;\r
  --da-card-2: #e5f0f8;\r
  --da-accent: #1f7bb0;\r
  --da-accent-soft: rgba(31, 123, 176, 0.12);\r
  --da-accent-border: rgba(31, 123, 176, 0.45);\r
  --da-on-accent: #ffffff;\r
  --da-btn-bg: linear-gradient(135deg, #ffffff, #e9f2f9);\r
  --da-btn-fg: #166189;\r
  --da-btn-border: rgba(31, 123, 176, 0.3);\r
  --da-input-bg: #ffffff;\r
  --da-heat: #86c3e6;\r
}\r
.da-root[data-theme="night"] {\r
  color-scheme: dark;\r
  --da-bg: #0f1724;\r
  --da-fg: #e4ebf5;\r
  --da-fg-2: #c5d2e3;\r
  --da-muted: #93a5bb;\r
  --da-head-bg: #162133;\r
  --da-border: #29374a;\r
  --da-card: #182231;\r
  --da-card-2: #1e2a3b;\r
  --da-accent: #5aa9e6;\r
  --da-accent-soft: rgba(90, 169, 230, 0.18);\r
  --da-accent-border: rgba(90, 169, 230, 0.45);\r
  --da-on-accent: #0b1522;\r
  --da-btn-bg: linear-gradient(135deg, #1e2a3b, #141d2b);\r
  --da-btn-fg: #7cc0f5;\r
  --da-btn-border: rgba(90, 169, 230, 0.32);\r
  --da-btn-shadow: 0 6px 20px rgba(0, 0, 0, 0.5);\r
  --da-input-bg: #131c29;\r
  --da-danger: #f08a84;\r
  --da-danger-bg: rgba(240, 138, 132, 0.12);\r
  --da-warn: #e0b872;\r
  --da-warn-bg: rgba(224, 184, 114, 0.12);\r
  --da-heat: #2f6c9a;\r
}\r
\r
.da-btn {\r
  position: fixed;\r
  right: 20px;\r
  bottom: 20px;\r
  z-index: 2147483000;\r
  display: inline-flex;\r
  align-items: center;\r
  gap: 6px;\r
  padding: 10px 16px;\r
  border: none;\r
  border-radius: 20px;\r
  background: var(--da-btn-bg);\r
  color: var(--da-btn-fg);\r
  border: 1px solid var(--da-btn-border);\r
  font: 500 14px/1.2 system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;\r
  cursor: pointer;\r
  box-shadow: var(--da-btn-shadow);\r
  transition: transform 0.15s ease, box-shadow 0.15s ease;\r
}\r
.da-btn:hover {\r
  transform: translateY(-1px);\r
  box-shadow: var(--da-btn-shadow);\r
}\r
.da-btn[disabled] {\r
  opacity: 0.6;\r
  cursor: default;\r
  transform: none;\r
}\r
\r
.da-panel {\r
  position: fixed;\r
  right: 20px;\r
  bottom: 76px;\r
  z-index: 2147483001;\r
  width: 440px;\r
  max-height: min(72vh, 720px);\r
  display: none;\r
  flex-direction: column;\r
  border-radius: 14px;\r
  background: var(--da-bg);\r
  color: var(--da-fg);\r
  font: 14px/1.6 system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;\r
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.22), 0 0 0 1px var(--da-border);\r
  overflow: hidden;\r
}\r
.da-panel.open {\r
  display: flex;\r
}\r
\r
/* \u6839\u8282\u70B9\u6574\u4F53\u4E0D\u62E6\u622A\u70B9\u51FB\uFF0C\u53EA\u6709\u771F\u7684\u63A7\u4EF6\u53EF\u70B9 */\r
.da-root > * {\r
  pointer-events: auto;\r
}\r
.da-root.dark .da-cite-card,\r
.da-root.dark .da-cite-backdrop {\r
  pointer-events: auto;\r
}\r
.da-cite-backdrop {\r
  pointer-events: auto;\r
}\r
\r
/* \u53F3\u4E0B\u89D2\u62D6\u62FD\u628A\u624B\uFF1A\u8C03\u6574\u9762\u677F\u5BBD\u9AD8\uFF08\u5C3A\u5BF8\u4F1A\u8BB0\u4F4F\uFF0C\u4F4D\u7F6E\u53E6\u6709\u4E00\u5957\u8BB0\u5FC6\uFF09 */\r
.da-resize {\r
  position: absolute;\r
  right: 0;\r
  bottom: 0;\r
  width: 16px;\r
  height: 16px;\r
  z-index: 3;\r
  cursor: nwse-resize;\r
  opacity: 0.55;\r
  background: linear-gradient(135deg, transparent 48%, var(--da-border) 48%, var(--da-border) 62%, transparent 62%);\r
}\r
.da-resize:hover {\r
  opacity: 1;\r
}\r
\r
\r
.da-head {\r
  display: flex;\r
  flex-direction: column;\r
  align-items: stretch;\r
  gap: 6px;\r
  padding: 9px 12px 8px;\r
  background: var(--da-head-bg);\r
  border-bottom: 1px solid var(--da-border);\r
  cursor: grab;\r
  user-select: none;\r
}\r
\r
.da-title {\r
  display: flex;\r
  align-items: baseline;\r
  gap: 6px;\r
  width: 100%;\r
  min-width: 0;\r
  font-weight: 600;\r
  font-size: 13.5px;\r
  line-height: 1.4;\r
}\r
\r
.da-title-text {\r
  min-width: 0;\r
  white-space: nowrap;\r
  overflow: hidden;\r
  text-overflow: ellipsis;\r
}\r
\r
.da-title-date {\r
  flex-shrink: 0;\r
  white-space: nowrap;\r
  font-size: 12px;\r
  font-weight: 500;\r
  color: var(--da-muted);\r
  font-variant-numeric: tabular-nums;\r
}\r
\r
.da-title-date[hidden] {\r
  display: none;\r
}\r
\r
.da-head-actions {\r
  display: flex;\r
  align-items: center;\r
  justify-content: flex-end;\r
  gap: 6px;\r
  flex-wrap: wrap;\r
}\r
.da-icon {\r
  border: none;\r
  background: transparent;\r
  cursor: pointer;\r
  font-size: 15px;\r
  line-height: 1;\r
  padding: 4px 6px;\r
  border-radius: 6px;\r
  color: inherit;\r
  opacity: 0.7;\r
}\r
.da-icon:hover {\r
  opacity: 1;\r
  background: rgba(127, 127, 127, 0.12);\r
}\r
/* \u5386\u53F2\u6309\u94AE\uFF1A\u6709\u5386\u53F2\u65F6\u63CF\u8FB9\uFF0C\u672C\u5E16\u5206\u6790\u8FC7\u518D\u52A0\u4E00\u5708\u5185\u9634\u5F71\uFF08\u4E24\u6863\uFF0C\u4E00\u773C\u5206\u6E05\uFF09 */\r
.da-icon.wide.has-data {\r
  opacity: 1;\r
  color: var(--da-accent);\r
  background: var(--da-accent-soft);\r
  box-shadow: inset 0 0 0 1px var(--da-accent-border);\r
}\r
.da-icon.wide.has-current {\r
  box-shadow: inset 0 0 0 1.5px var(--da-accent);\r
}\r
.da-count {\r
  font-size: 10px;\r
  font-style: normal;\r
  margin-left: 3px;\r
  padding: 0 4px;\r
  border-radius: 6px;\r
  background: var(--da-accent);\r
  color: var(--da-on-accent);\r
  vertical-align: 1px;\r
}\r
\r
.da-body {\r
  padding: 12px 14px 16px;\r
  overflow-y: auto;\r
  overscroll-behavior: contain;\r
  flex: 1;\r
}\r
\r
.da-progress-label {\r
  font-size: 13px;\r
  color: var(--da-muted);\r
  margin-bottom: 8px;\r
}\r
.da-bar {\r
  height: 6px;\r
  border-radius: 3px;\r
  background: rgba(127, 127, 127, 0.2);\r
  overflow: hidden;\r
}\r
.da-bar > i {\r
  display: block;\r
  height: 100%;\r
  background: linear-gradient(90deg, var(--da-accent), var(--da-accent));\r
  transition: width 0.3s ease;\r
}\r
.da-stages {\r
  margin-top: 10px;\r
  font-size: 12px;\r
  color: var(--da-muted);\r
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;\r
}\r
\r
.da-headline {\r
  font-size: 15px;\r
  font-weight: 600;\r
  line-height: 1.5;\r
  margin: 2px 0 10px;\r
}\r
\r
.da-chips {\r
  display: flex;\r
  flex-wrap: wrap;\r
  gap: 6px;\r
  margin-bottom: 12px;\r
}\r
.da-chip {\r
  display: inline-block;\r
  font-size: 12px;\r
  padding: 3px 9px;\r
  border-radius: 10px;\r
  background: var(--da-accent-soft);\r
  color: var(--da-accent);\r
  white-space: nowrap;\r
  max-width: 100%;\r
  overflow: hidden;\r
  text-overflow: ellipsis;\r
  vertical-align: middle;\r
}\r
\r
\r
.da-heat {\r
  display: flex;\r
  align-items: flex-end;\r
  gap: 2px;\r
  height: 36px;\r
  margin-bottom: 14px;\r
}\r
.da-heat span {\r
  flex: 1;\r
  min-width: 2px;\r
  background: var(--da-heat);\r
  border-radius: 2px 2px 0 0;\r
}\r
\r
.da-section-title {\r
  font-size: 12px;\r
  font-weight: 600;\r
  color: var(--da-muted);\r
  letter-spacing: 0.04em;\r
  margin: 14px 0 6px;\r
  text-transform: uppercase;\r
}\r
\r
.da-topic {\r
  padding: 8px 0;\r
  border-bottom: 1px dashed rgba(127, 127, 127, 0.25);\r
}\r
.da-topic:last-child {\r
  border-bottom: none;\r
}\r
.da-topic-head {\r
  display: flex;\r
  align-items: baseline;\r
  gap: 6px;\r
  margin-bottom: 2px;\r
}\r
.da-topic-entity {\r
  font-weight: 600;\r
}\r
.da-topic-desc {\r
  font-size: 13px;\r
  color: var(--da-fg-2);\r
}\r
\r
.da-cite {\r
  display: inline-block;\r
  font-size: 11px;\r
  margin: 4px 4px 0 0;\r
  padding: 1px 6px;\r
  border-radius: 8px;\r
  border: 1px solid var(--da-accent-border);\r
  color: var(--da-accent);\r
  cursor: pointer;\r
  background: transparent;\r
}\r
\r
.da-cite:hover {\r
  background: var(--da-accent-soft);\r
}\r
\r
.da-comment {\r
  padding: 7px 10px;\r
  margin-bottom: 6px;\r
  border-radius: 8px;\r
  background: rgba(127, 127, 127, 0.08);\r
  font-size: 13px;\r
}\r
.da-comment .da-why {\r
  color: var(--da-muted);\r
  font-size: 12px;\r
  margin-top: 2px;\r
}\r
.da-quote {\r
  border-left: 3px solid var(--da-accent);\r
  padding-left: 10px;\r
  margin: 6px 0;\r
  font-size: 13px;\r
  color: var(--da-fg-2);\r
}\r
\r
\r
.da-caveat {\r
  font-size: 12px;\r
  color: var(--da-warn);\r
  background: var(--da-warn-bg);\r
  border-radius: 8px;\r
  padding: 7px 10px;\r
  margin-top: 8px;\r
}\r
.da-warn {\r
  font-size: 12px;\r
  color: var(--da-warn);\r
  margin-top: 6px;\r
  opacity: 0.9;\r
}\r
\r
.da-error {\r
  color: var(--da-danger);\r
  font-size: 13px;\r
  padding: 8px 10px;\r
  background: var(--da-danger-bg);\r
  border-radius: 8px;\r
}\r
\r
.da-actions {\r
  display: flex;\r
  gap: 8px;\r
  flex-wrap: wrap;\r
  margin-top: 14px;\r
}\r
.da-action {\r
  font: inherit;\r
  font-size: 13px;\r
  padding: 6px 14px;\r
  border-radius: 16px;\r
  border: 1px solid var(--da-accent-border);\r
  background: transparent;\r
  color: var(--da-accent);\r
  cursor: pointer;\r
}\r
.da-action:hover {\r
  background: var(--da-accent-soft);\r
}\r
.da-action.ghost {\r
  border-color: rgba(127, 127, 127, 0.4);\r
  color: inherit;\r
  opacity: 0.8;\r
}\r
\r
\r
.da-foot {\r
  margin-top: 12px;\r
  font-size: 11px;\r
  color: var(--da-muted);\r
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;\r
}\r
\r
.da-muted {\r
  color: var(--da-muted);\r
  font-size: 13px;\r
}\r
\r
/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u4EE3\u53F7\u8BCD\u5178\u62BD\u5C49 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */\r
.da-drawer-backdrop {\r
  position: fixed;\r
  inset: 0;\r
  z-index: 2147483002;\r
  background: rgba(0, 0, 0, 0.42);\r
  display: flex;\r
  align-items: center;\r
  justify-content: center;\r
  padding: 24px;\r
}\r
.da-drawer {\r
  width: min(760px, 100%);\r
  max-height: min(86vh, 900px);\r
  display: flex;\r
  flex-direction: column;\r
  background: var(--da-bg);\r
  color: var(--da-fg);\r
  border-radius: 14px;\r
  overflow: hidden;\r
  box-shadow: 0 18px 60px rgba(0, 0, 0, 0.35);\r
  font: 14px/1.6 system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", sans-serif;\r
}\r
\r
.da-drawer-head {\r
  display: flex;\r
  align-items: flex-start;\r
  justify-content: space-between;\r
  gap: 12px;\r
  padding: 14px 16px;\r
  border-bottom: 1px solid var(--da-border);\r
}\r
.da-drawer-title {\r
  font-weight: 650;\r
  font-size: 15px;\r
}\r
.da-lex-pending {\r
  padding: 8px 16px 8px;\r
  font-size: 12px;\r
  color: var(--da-muted);\r
}\r
.da-lex-pending:empty {\r
  display: none;\r
}\r
.da-drawer-sub {\r
  font-size: 12px;\r
  opacity: 0.65;\r
  margin-top: 2px;\r
}\r
.da-drawer-body {\r
  padding: 14px 16px 20px;\r
  overflow-y: auto;\r
  overscroll-behavior: contain;\r
}\r
.da-lex-toolbar {\r
  display: flex;\r
  gap: 8px;\r
  flex-wrap: wrap;\r
  align-items: center;\r
  margin-bottom: 12px;\r
}\r
.da-lex-toolbar .da-input {\r
  flex: 1;\r
  min-width: 140px;\r
}\r
.da-lex-section {\r
  margin-bottom: 14px;\r
}\r
.da-lex-section-title {\r
  display: flex;\r
  gap: 8px;\r
  align-items: baseline;\r
  font-size: 12px;\r
  font-weight: 650;\r
  color: var(--da-accent);\r
  padding-bottom: 4px;\r
  border-bottom: 1px solid var(--da-border);\r
  margin-bottom: 8px;\r
}\r
.da-lex-row {\r
  display: flex;\r
  align-items: flex-start;\r
  justify-content: space-between;\r
  gap: 10px;\r
  padding: 8px 10px;\r
  border-radius: 10px;\r
  background: var(--da-card-2);\r
  margin-bottom: 6px;\r
}\r
.da-lex-row.suggested {\r
  border: 1px dashed rgba(201, 162, 39, 0.5);\r
  background: rgba(201, 162, 39, 0.08);\r
}\r
.da-lex-row.archived {\r
  opacity: 0.6;\r
}\r
.da-lex-main {\r
  flex: 1;\r
  min-width: 0;\r
}\r
.da-lex-name {\r
  font-weight: 600;\r
}\r
.da-lex-aliases {\r
  display: flex;\r
  flex-wrap: wrap;\r
  gap: 6px;\r
  margin-top: 4px;\r
}\r
.da-alias {\r
  display: inline-flex;\r
  align-items: center;\r
  gap: 2px;\r
  font-size: 12px;\r
  padding: 1px 8px;\r
  border-radius: 10px;\r
  background: var(--da-card-2);\r
}\r
.da-alias-x {\r
  border: none;\r
  background: transparent;\r
  cursor: pointer;\r
  color: inherit;\r
  opacity: 0.55;\r
  font-size: 12px;\r
  padding: 0 0 0 2px;\r
  line-height: 1;\r
}\r
.da-alias-x:hover {\r
  opacity: 1;\r
  color: var(--da-danger);\r
}\r
.da-lex-actions {\r
  display: flex;\r
  gap: 4px;\r
  flex-wrap: wrap;\r
  justify-content: flex-end;\r
  max-width: 260px;\r
}\r
.da-mini {\r
  font: inherit;\r
  font-size: 12px;\r
  padding: 3px 9px;\r
  border-radius: 8px;\r
  border: 1px solid var(--da-border);\r
  background: transparent;\r
  color: var(--da-fg);\r
  cursor: pointer;\r
  white-space: nowrap;\r
}\r
.da-mini:hover {\r
  border-color: var(--da-accent);\r
}\r
.da-mini.primary {\r
  border-color: var(--da-accent-border);\r
  background: var(--da-accent-soft);\r
  color: var(--da-accent);\r
}\r
/* \u6E05\u7A7A/\u5371\u9669\u4F46\u53EF\u6062\u590D\u7684\u64CD\u4F5C\uFF1A\u67D4\u548C\u9AD8\u4EAE\uFF08warn \u8272\uFF0C\u6DF1\u6D45\u4E3B\u9898\u5171\u7528\u53D8\u91CF\uFF09 */\r
.da-mini.soft-warn {\r
  border-color: rgba(138, 109, 59, 0.4);\r
  background: var(--da-warn-bg);\r
  color: var(--da-warn);\r
}\r
.da-mini.soft-warn:hover {\r
  border-color: var(--da-warn);\r
}\r
.da-chip-provider {\r
  border-color: var(--da-accent-border);\r
  color: var(--da-accent);\r
}\r
\r
.da-badge {\r
  display: inline-block;\r
  white-space: nowrap;\r
  vertical-align: middle;\r
  font-size: 10px;\r
  font-style: normal;\r
  padding: 1px 6px;\r
  border-radius: 8px;\r
  border: 1px solid rgba(127, 127, 127, 0.35);\r
  opacity: 0.85;\r
  margin-left: 4px;\r
}\r
.da-badge.manual {\r
  border-color: var(--da-accent-border);\r
  color: var(--da-accent);\r
}\r
.da-badge.ai {\r
  border-color: var(--da-warn);\r
  color: var(--da-warn);\r
}\r
.da-input {\r
  width: 100%;\r
  padding: 8px 10px;\r
  border-radius: 8px;\r
  border: 1px solid var(--da-border);\r
  background: transparent;\r
  color: var(--da-fg);\r
  font: inherit;\r
  margin-bottom: 8px;\r
  resize: vertical;\r
}\r
.da-input:focus {\r
  outline: 2px solid rgba(46, 125, 50, 0.35);\r
  outline-offset: 1px;\r
}\r
.da-lex-form-title {\r
  font-weight: 600;\r
  margin-bottom: 8px;\r
}\r
/* \u8BED\u6599 \u2192 \u5019\u9009\u8BCD / \u5F52\u5E76\u5EFA\u8BAE */\r
.da-lex-candidates {\r
  max-height: 320px;\r
  overflow-y: auto;\r
  border: 1px solid var(--da-border);\r
  border-radius: 8px;\r
  padding: 4px 8px;\r
  margin-bottom: 8px;\r
}\r
.da-candidate {\r
  display: flex;\r
  gap: 6px;\r
  align-items: baseline;\r
  padding: 3px 4px;\r
  border-radius: 6px;\r
  font-size: 12px;\r
  cursor: pointer;\r
}\r
.da-candidate.on {\r
  background: var(--da-accent-soft);\r
}\r
.da-candidate input {\r
  margin: 0;\r
}\r
.da-candidate-term {\r
  font-weight: 600;\r
  white-space: nowrap;\r
}\r
.da-manual-row {\r
  display: flex;\r
  gap: 8px;\r
  align-items: center;\r
  flex-wrap: wrap;\r
  padding: 4px 2px;\r
  border-bottom: 1px dashed var(--da-border);\r
}\r
.da-manual-row .da-input {\r
  flex: 1;\r
  min-width: 160px;\r
  margin: 0;\r
}\r
.da-candidate-sample {\r
  color: var(--da-muted);\r
  overflow: hidden;\r
  text-overflow: ellipsis;\r
  white-space: nowrap;\r
  flex: 1;\r
}\r
\r
.da-toast {\r
  position: fixed;\r
  left: 50%;\r
  bottom: 28px;\r
  transform: translateX(-50%);\r
  z-index: 2147483003;\r
  background: var(--da-fg);\r
  color: var(--da-bg);\r
  padding: 9px 18px;\r
  border-radius: 20px;\r
  font: 13px/1.4 system-ui, -apple-system, "PingFang SC", sans-serif;\r
  box-shadow: var(--da-btn-shadow);\r
}\r
\r
.da-undo-toast {\r
  position: fixed;\r
  left: 50%;\r
  bottom: 28px;\r
  transform: translateX(-50%);\r
  z-index: 2147483003;\r
  display: flex;\r
  align-items: center;\r
  gap: 10px;\r
  background: var(--da-fg);\r
  color: var(--da-bg);\r
  padding: 8px 10px 8px 16px;\r
  border-radius: 12px;\r
  font: 13px/1.4 system-ui, -apple-system, "PingFang SC", sans-serif;\r
  box-shadow: var(--da-btn-shadow);\r
}\r
.da-undo-toast .da-mini {\r
  background: transparent;\r
  color: var(--da-bg);\r
  border-color: currentColor;\r
}\r
\r
/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u624B\u52A8\u6DF1\u8272\uFF08\u8DDF v2 \u4E00\u6837\u53EF\u5207\uFF0C\u4E0D\u5FC5\u4F9D\u8D56\u7CFB\u7EDF\u4E3B\u9898\uFF09 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */\r
\r
\r
/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u6279\u91CF\u5206\u6790\uFF08\u5C0F\u7EC4\u4E3B\u9898\u5217\u8868\u9875\uFF09 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */\r
\r
.da-btn.busy {\r
  background: var(--da-accent-soft);\r
  color: var(--da-accent);\r
  border-color: var(--da-accent-border);\r
}\r
.da-btn.error {\r
  background: var(--da-bg);\r
  color: var(--da-fg);\r
  border-color: #d92d20;\r
}\r
\r
.da-batch-loading {\r
  display: flex;\r
  align-items: center;\r
  gap: 8px;\r
  padding: 14px 4px;\r
  color: var(--da-muted);\r
  font-size: 13px;\r
}\r
.da-spinner {\r
  width: 14px;\r
  height: 14px;\r
  border-radius: 50%;\r
  border: 2px solid rgba(127, 127, 127, 0.3);\r
  border-top-color: var(--da-accent);\r
  animation: da-spin 0.8s linear infinite;\r
}\r
@keyframes da-spin {\r
  to {\r
    transform: rotate(360deg);\r
  }\r
}\r
\r
.da-batch-head {\r
  display: flex;\r
  align-items: baseline;\r
  justify-content: space-between;\r
  gap: 8px;\r
  margin-bottom: 8px;\r
  font-size: 13px;\r
}\r
.da-batch-quick,\r
.da-batch-kw,\r
.da-batch-actions,\r
.da-history-actions,\r
.da-drawer-toolbar {\r
  display: flex;\r
  align-items: center;\r
  gap: 6px;\r
  flex-wrap: wrap;\r
  margin-bottom: 8px;\r
}\r
.da-batch-kw .da-input {\r
  flex: 1;\r
  min-width: 120px;\r
}\r
.da-batch-summary {\r
  font-size: 12px;\r
  color: var(--da-muted);\r
  margin-bottom: 6px;\r
}\r
.da-batch-status {\r
  font-size: 13px;\r
  color: var(--da-fg);\r
  margin: 8px 0;\r
  min-height: 20px;\r
  word-break: break-all;\r
}\r
.da-batch-new {\r
  color: var(--da-warn);\r
  font-weight: 600;\r
}\r
.da-batch-fresh {\r
  font-size: 12px;\r
  color: var(--da-accent);\r
  margin-bottom: 6px;\r
}\r
.da-batch-list {\r
  max-height: 260px;\r
  overflow-y: auto;\r
  border: 1px solid var(--da-border);\r
  border-radius: 10px;\r
  padding: 4px;\r
  margin-bottom: 8px;\r
}\r
.da-batch-row {\r
  display: flex;\r
  align-items: flex-start;\r
  gap: 8px;\r
  padding: 7px 6px;\r
  border-radius: 8px;\r
  border-bottom: 1px dashed var(--da-border);\r
  font-size: 12.5px;\r
  cursor: pointer;\r
}\r
.da-batch-row:last-child {\r
  border-bottom: none;\r
}\r
.da-batch-row .da-batch-check {\r
  margin-top: 3px;\r
  flex: 0 0 auto;\r
}\r
.da-batch-row:hover {\r
  background: var(--da-accent-soft);\r
}\r
.da-batch-main {\r
  flex: 1;\r
  min-width: 0;\r
  display: flex;\r
  flex-direction: column;\r
  gap: 3px;\r
}\r
.da-batch-title {\r
  display: -webkit-box;\r
  -webkit-line-clamp: 2;\r
  -webkit-box-orient: vertical;\r
  overflow: hidden;\r
  line-height: 1.4;\r
  font-weight: 500;\r
  word-break: break-word;\r
}\r
.da-batch-sub {\r
  display: flex;\r
  align-items: center;\r
  flex-wrap: wrap;\r
  gap: 4px 6px;\r
}\r
.da-batch-meta {\r
  color: var(--da-muted);\r
  font-size: 11px;\r
  white-space: nowrap;\r
}\r
.da-root.mobile .da-batch-list {\r
  max-height: 52vh;\r
}\r
.da-batch-confirm {\r
  display: flex;\r
  flex-direction: column;\r
  gap: 4px;\r
  margin-bottom: 8px;\r
}\r
.da-batch-confirm-row {\r
  display: flex;\r
  align-items: center;\r
  gap: 8px;\r
  padding: 5px 8px;\r
  border: 1px solid var(--da-border);\r
  border-left: 3px solid var(--da-accent);\r
  border-radius: 8px;\r
  background: transparent;\r
  font: inherit;\r
  font-size: 12px;\r
  color: inherit;\r
  text-align: left;\r
  cursor: pointer;\r
}\r
.da-batch-confirm-row.off {\r
  border-left-color: #f59e0b;\r
  opacity: 0.75;\r
}\r
.da-batch-toggle {\r
  font-size: 11px;\r
  white-space: nowrap;\r
  padding: 1px 8px;\r
  border-radius: 10px;\r
  border: 1px solid rgba(127, 127, 127, 0.35);\r
}\r
.da-batch-prog {\r
  display: flex;\r
  flex-direction: column;\r
  gap: 2px;\r
  max-height: 200px;\r
  overflow-y: auto;\r
  margin: 8px 0;\r
}\r
.da-batch-prog-row {\r
  display: flex;\r
  justify-content: space-between;\r
  gap: 8px;\r
  font-size: 12px;\r
  padding: 2px 4px;\r
  border-radius: 6px;\r
}\r
.da-batch-prog-row.done {\r
  color: var(--da-accent);\r
}\r
.da-batch-prog-row.failed {\r
  color: var(--da-danger);\r
}\r
.da-batch-prog-row.running {\r
  background: var(--da-accent-soft);\r
  font-weight: 600;\r
}\r
\r
/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u5386\u53F2 / \u65E5\u5FD7 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */\r
\r
.da-history-row {\r
  display: flex;\r
  align-items: flex-start;\r
  gap: 8px;\r
  padding: 8px;\r
  border-radius: 10px;\r
  border: 1px solid var(--da-border);\r
  margin-bottom: 6px;\r
}\r
.da-history-row:hover {\r
  background: var(--da-accent-soft);\r
}\r
.da-check {\r
  margin-top: 4px;\r
  accent-color: var(--da-accent);\r
}\r
.da-log-row {\r
  display: grid;\r
  grid-template-columns: 82px 84px 1fr;\r
  gap: 6px;\r
  font-size: 12px;\r
  padding: 3px 4px;\r
  border-bottom: 1px solid var(--da-border);\r
}\r
.da-log-row.error .da-log-step {\r
  color: var(--da-danger);\r
}\r
.da-log-row.warn .da-log-step {\r
  color: var(--da-warn);\r
}\r
.da-log-time {\r
  color: var(--da-muted);\r
  font-variant-numeric: tabular-nums;\r
}\r
.da-log-step {\r
  color: var(--da-accent);\r
  white-space: nowrap;\r
  overflow: hidden;\r
  text-overflow: ellipsis;\r
}\r
.da-log-title,\r
.da-log-detail {\r
  color: var(--da-fg-2);\r
  overflow: hidden;\r
  text-overflow: ellipsis;\r
}\r
.da-log-title {\r
  grid-column: 3;\r
}\r
.da-log-detail {\r
  grid-column: 1 / -1;\r
  color: var(--da-muted);\r
  font-size: 11px;\r
  word-break: break-all;\r
}\r
\r
/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u6697\u8272 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */\r
\r
\r
\r
\r
/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u9762\u677F\u7A7A\u6001\u7684\u5165\u53E3\u5361\u7247\uFF08\u8BCD\u5178/\u5386\u53F2/\u8BED\u6599\uFF09 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */\r
\r
.da-idle-actions {\r
  display: flex;\r
  flex-direction: column;\r
  gap: 8px;\r
  margin-bottom: 12px;\r
}\r
.da-idle-link {\r
  display: flex;\r
  flex-direction: column;\r
  gap: 2px;\r
  text-align: left;\r
  padding: 10px 12px;\r
  border-radius: 10px;\r
  border: 1px solid var(--da-border);\r
  background: var(--da-card);\r
  color: var(--da-fg);\r
  font: inherit;\r
  cursor: pointer;\r
  transition: border-color 0.15s ease, background 0.15s ease;\r
}\r
.da-idle-link:hover {\r
  border-color: var(--da-accent-border);\r
  background: var(--da-accent-soft);\r
}\r
.da-idle-title {\r
  font-size: 13px;\r
  font-weight: 600;\r
}\r
.da-idle-desc {\r
  font-size: 11.5px;\r
  color: var(--da-muted);\r
  line-height: 1.45;\r
}\r
.da-icon.wide {\r
  display: inline-flex;\r
  align-items: center;\r
  gap: 3px;\r
  font-size: 12px;\r
  padding: 3px 6px;\r
}\r
\r
.da-lex-empty {\r
  margin: 8px 0;\r
  padding: 12px;\r
  border: 1px dashed var(--da-border);\r
  border-radius: 10px;\r
  background: var(--da-card);\r
}\r
.da-lex-empty .da-muted {\r
  font-size: 12.5px;\r
  line-height: 1.55;\r
}\r
\r
/* \u9AD8\u8D5E Top5 \u539F\u6587 */\r
.da-top-liked {\r
  display: flex;\r
  flex-direction: column;\r
  gap: 4px;\r
}\r
.da-top-liked-head {\r
  display: flex;\r
  align-items: center;\r
  gap: 6px;\r
}\r
.da-top-liked-text {\r
  font-size: 13px;\r
  line-height: 1.55;\r
  color: var(--da-fg-2);\r
  white-space: pre-wrap;\r
  word-break: break-word;\r
}\r
\r
/* \u53EF\u6298\u53E0\u533A\u5757\uFF08\u4EE3\u53F7\u5BF9\u7167\u7B49\u957F\u5217\u8868\uFF09 */\r
.da-fold {\r
  margin: 14px 0 6px;\r
  border: 1px solid var(--da-border);\r
  border-radius: 10px;\r
  background: var(--da-card);\r
  overflow: hidden;\r
}\r
.da-fold-summary {\r
  cursor: pointer;\r
  padding: 8px 12px;\r
  font-size: 12px;\r
  font-weight: 600;\r
  color: var(--da-muted);\r
  letter-spacing: 0.04em;\r
  user-select: none;\r
  list-style: none;\r
}\r
.da-fold-summary::-webkit-details-marker {\r
  display: none;\r
}\r
.da-fold-summary::before {\r
  content: '\u25B8';\r
  display: inline-block;\r
  margin-right: 6px;\r
  transition: transform 0.15s ease;\r
  color: var(--da-accent);\r
}\r
.da-fold[open] > .da-fold-summary::before {\r
  transform: rotate(90deg);\r
}\r
.da-fold-summary:hover {\r
  color: var(--da-fg);\r
}\r
.da-fold-body {\r
  padding: 2px 12px 10px;\r
  border-top: 1px solid var(--da-border);\r
}\r
\r
/* \u6279\u91CF\uFF1A\u5F00\u59CB\u5206\u6790\u56FA\u5B9A\u5728\u5E95\u680F\uFF0C\u5217\u8868\u518D\u957F\u4E5F\u70B9\u5F97\u5230 */\r
.da-batch-sticky {\r
  position: sticky;\r
  bottom: -16px;\r
  margin: 8px -14px -16px;\r
  padding: 10px 14px;\r
  background: var(--da-bg);\r
  border-top: 1px solid var(--da-border);\r
  z-index: 2;\r
}\r
.da-batch-quick {\r
  margin-bottom: 6px;\r
}\r
\r
/* \u7ACB\u573A\u5206\u5E03\uFF1A\u6BD4\u4F8B\u6761 + \u8BBA\u70B9 + \u89C2\u70B9\u7C07 */\r
.da-stances { display: flex; flex-direction: column; gap: 10px; margin-bottom: 10px; }\r
.da-stance { border: 1px solid var(--da-border); border-radius: 10px; padding: 8px 10px; }\r
.da-stance-head { display: flex; align-items: baseline; gap: 8px; flex-wrap: wrap; }\r
.da-stance-side {\r
  font-size: 12px; padding: 1px 7px; border-radius: 8px;\r
  background: var(--da-head-bg); color: var(--da-fg-2);\r
}\r
.da-stance-bar {\r
  height: 6px; border-radius: 3px; overflow: hidden;\r
  background: var(--da-card-2); margin: 6px 0 4px;\r
}\r
.da-stance-bar i { display: block; height: 100%; background: var(--da-accent); }\r
.da-stance-point { font-size: 13px; margin-top: 4px; }\r
.da-cluster {\r
  border-left: 3px solid var(--da-accent-border);\r
  padding: 2px 8px 6px; margin-bottom: 8px;\r
}\r
\r
/* \u8FFD\u95EE\uFF1A\u7ED3\u679C\u533A\u5E95\u90E8\u7684\u5E38\u9A7B\u6761\uFF08sticky\uFF09\uFF0C\u6EDA\u5230\u54EA\u90FD\u80FD\u95EE */\r
.da-followup-bar {\r
  position: sticky;\r
  bottom: -12px;\r
  z-index: 12;\r
  margin: 14px -14px 0;\r
  padding: 8px 14px 10px;\r
  background: linear-gradient(to bottom, transparent, var(--da-bg) 18%);\r
  border-top: 1px solid var(--da-border);\r
  pointer-events: auto;\r
}\r
/* \u5165\u53E3\u6309\u94AE\uFF1A\u540C\u8272\u8C03\u4F46\u66F4\u4EAE\u3001\u66F4\u7C97\u3001\u5B57\u53F7\u66F4\u5927\uFF0C\u4E00\u773C\u80FD\u770B\u5230 */\r
.da-followup-toggle {\r
  display: inline-flex;\r
  align-items: center;\r
  gap: 8px;\r
  width: 100%;\r
  justify-content: flex-start;\r
  border: 1px solid var(--da-accent-border);\r
  background: var(--da-accent-soft);\r
  color: var(--da-accent);\r
  border-radius: 10px;\r
  padding: 9px 12px;\r
  font: inherit;\r
  font-weight: 700;\r
  font-size: 15px;\r
  letter-spacing: 0.2px;\r
  cursor: pointer;\r
  transition: background 0.15s ease, border-color 0.15s ease, transform 0.1s ease;\r
}\r
.da-root.dark .da-followup-toggle {\r
  background: var(--da-accent-soft);\r
  color: var(--da-accent);\r
}\r
.da-followup-toggle:hover {\r
  border-color: var(--da-accent);\r
  background: var(--da-accent-soft);\r
  transform: translateY(-1px);\r
}\r
.da-followup-toggle:active { transform: none; }\r
.da-followup-toggle:focus-visible {\r
  outline: 2px solid var(--da-accent);\r
  outline-offset: 2px;\r
}\r
/* \u6807\u8BED\uFF1A\u548C\u6309\u94AE\u540C\u8272\u7CFB\uFF0C\u7A0D\u5FAE\u5F31\u4E00\u6863\uFF0C\u4E0D\u8DDF\u4E3B\u6309\u94AE\u62A2 */\r
.da-followup-hint {\r
  font-size: 13px;\r
  font-weight: 600;\r
  color: var(--da-accent);\r
  opacity: 0.85;\r
}\r
.da-followup-bar.open .da-followup-hint { display: none; }\r
/*\r
 * \u9996\u6B21\u5C55\u793A\u7684\u300C\u6781\u8F7B\u547C\u5438\u300D\uFF1A\u53EA\u63D0\u793A\u8FD9\u91CC\u6709\u4E1C\u897F\u53EF\u70B9\uFF0C\u4E0D\u62A2\u9605\u8BFB\u3002\r
 * \u53EA\u5728 .breathe \u5B58\u5728\u65F6\u751F\u6548\uFF08\u6E32\u67D3\u65F6\u6309 storage \u5224\u65AD\uFF09\uFF0C\u51E0\u79D2\u540E\u81EA\u52A8\u79FB\u9664\u3002\r
 */\r
.da-followup-toggle.breathe {\r
  animation: da-breathe 1.9s ease-in-out 3;\r
}\r
@keyframes da-breathe {\r
  0%, 100% {\r
    box-shadow: 0 0 0 0 var(--da-accent-soft);\r
    border-color: var(--da-accent-border);\r
  }\r
  50% {\r
    box-shadow: 0 0 0 4px var(--da-accent-soft);\r
    border-color: var(--da-accent);\r
  }\r
}\r
/* \u7528\u6237\u504F\u597D\u51CF\u5C11\u52A8\u6548\u65F6\u5B8C\u5168\u4E0D\u52A8 */\r
@media (prefers-reduced-motion: reduce) {\r
  .da-followup-toggle.breathe { animation: none; }\r
}\r
\r
/* \u5C55\u5F00\u540E\u7684\u7BAD\u5934\u671D\u5411 */\r
.da-followup-chevron { margin-left: auto; font-size: 12px; opacity: 0.8; }\r
.da-followup-bar.open .da-followup-chevron { transform: rotate(180deg); }\r
.da-followup-panel { display: none; margin-top: 8px; }\r
.da-followup-bar.open .da-followup-panel { display: block; }\r
.da-followup-q {\r
  width: 100%; box-sizing: border-box; min-height: 52px; resize: vertical;\r
  border: 1px solid var(--da-border); border-radius: 10px; padding: 8px 10px;\r
  background: var(--da-input-bg); color: var(--da-fg); font: inherit;\r
}\r
.da-followup-row { display: flex; align-items: center; gap: 8px; margin-top: 8px; flex-wrap: wrap; }\r
.da-followup-status { font-size: 12px; color: var(--da-muted); margin-top: 6px; }\r
.da-followup-answer {\r
  margin-top: 8px; font-size: 13px; line-height: 1.65;\r
  max-height: 34vh; overflow-y: auto;   /* \u7B54\u6848\u81EA\u5DF1\u6EDA\uFF0C\u4E0D\u628A\u6574\u4E2A\u7ED3\u679C\u9875\u9876\u8DD1 */\r
}\r
.da-followup-cites { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }\r
.da-followup-cites .da-cite { cursor: pointer; }\r
\r
/* \u5386\u53F2\u8FFD\u95EE */\r
.da-saved-followup { border-left: 3px solid var(--da-border); padding: 2px 8px 6px; margin-bottom: 8px; }\r
.da-saved-q { font-weight: 600; font-size: 13px; }\r
.da-saved-a { font-size: 13px; white-space: pre-wrap; color: var(--da-fg-2); }\r
\r
/* \u88AB\u9690\u85CF\u7684\u8BDD\u9898\uFF1A\u7559\u4E2A\u53EF\u6062\u590D\u7684\u5165\u53E3 */\r
.da-hidden-topics {\r
  display: flex; align-items: center; gap: 8px; margin: 6px 0;\r
  font-size: 12px;\r
}\r
\r
/* \u5F15\u7528\u539F\u6587\u5F39\u5C42\uFF1A\u76D6\u5728\u9762\u677F\u4E0E\u5386\u53F2\u62BD\u5C49\u4E4B\u4E0A\uFF0C\u5173\u6389\u5C31\u56DE\u5230\u539F\u6765\u7684\u7ED3\u679C\u4F4D\u7F6E */\r
.da-cite-backdrop {\r
  /* \u53EA\u8D1F\u8D23"\u70B9\u5916\u9762\u5173\u95ED"\u7684\u906E\u7F69\uFF1B\u5361\u7247\u81EA\u5DF1\u7684\u4F4D\u7F6E\u7531 JS \u6309\u4E3B\u9762\u677F\u7B97 */\r
  position: fixed;\r
  inset: 0;\r
  z-index: 2147483005;\r
  background: transparent;   /* \u9ED8\u8BA4\u4E0D\u538B\u6697\uFF1A\u5F39\u5C42\u8D34\u5728\u9762\u677F\u5916\u4FA7\uFF0C\u906E\u4F4F\u9605\u8BFB\u4E0D\u5408\u9002 */\r
  animation: da-fade-in 0.12s ease;\r
}\r
/* \u8D34\u5728\u9762\u677F\u5185\u4FA7\u65F6\uFF08\u7A97\u53E3\u592A\u7A84\u653E\u4E0D\u4E0B\u5DE6\u4FA7\uFF09\u624D\u538B\u6697\uFF0C\u660E\u786E"\u8FD9\u662F\u4E2A\u6D6E\u5C42" */\r
.da-cite-backdrop.inside {\r
  background: rgba(0, 0, 0, 0.35);\r
}\r
.da-cite-card {\r
  position: fixed;\r
  width: 360px;\r
  display: flex;\r
  flex-direction: column;\r
  border-radius: 12px;\r
  background: var(--da-bg);\r
  color: var(--da-fg);\r
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.28), 0 0 0 1px var(--da-border);\r
  overflow: hidden;\r
}\r
.da-cite-head {\r
  display: flex;\r
  align-items: center;\r
  gap: 8px;\r
  padding: 10px 12px;\r
  background: var(--da-head-bg);\r
  border-bottom: 1px solid var(--da-border);\r
}\r
.da-cite-floor { font-weight: 600; color: var(--da-accent); }\r
.da-cite-author { font-size: 12px; color: var(--da-muted); }\r
.da-cite-body {\r
  padding: 12px;\r
  font-size: 13px;\r
  line-height: 1.7;\r
  white-space: pre-wrap;\r
  word-break: break-word;\r
  overflow-y: auto;\r
  overscroll-behavior: contain;\r
}\r
.da-cite-foot {\r
  display: flex;\r
  align-items: center;\r
  gap: 8px;\r
  padding: 10px 12px;\r
  border-top: 1px solid var(--da-border);\r
}\r
@keyframes da-fade-in {\r
  from { opacity: 0; }\r
  to { opacity: 1; }\r
}\r
\r
/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 \u79FB\u52A8\u7AEF\uFF08Quetta / Android \u6269\u5C55\uFF09 \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */\r
/*\r
 * \u624B\u673A\u4E0A\u4E3B\u9762\u677F\u6539\u6210\u6574\u5C4F\u62BD\u5C49\uFF1A\r
 *  - 440px \u7684\u60AC\u6D6E\u7A97\u5728 360~430 \u7684\u7AD6\u5C4F\u91CC\u6839\u672C\u653E\u4E0D\u4E0B\uFF0C\u4F1A\u6A2A\u6EA2\u51FA\u5C4F\u5E55\r
 *  - \u5168\u5C4F\u540E\u9605\u8BFB\u533A\u66F4\u5927\uFF0C\u4E5F\u66F4\u7B26\u5408\u624B\u673A"\u4ECE\u4E0B\u5F80\u4E0A\u62BD"\u7684\u5FC3\u7406\u6A21\u578B\r
 *  - \u4E00\u5207\u53EF\u70B9\u533A\u57DF \u226544px\uFF08Material/HIG \u7684\u89E6\u63A7\u6700\u5C0F\u5C3A\u5BF8\uFF09\r
 */\r
.da-root.mobile .da-panel {\r
  left: 0;\r
  right: 0;\r
  top: 0;\r
  bottom: 0;\r
  width: auto;\r
  height: auto;\r
  max-height: none;\r
  border-radius: 0;\r
  box-shadow: none;\r
}\r
\r
/* \u9762\u677F\u9876\u90E8\u7559\u51FA\u72B6\u6001\u680F\uFF1A\u5145\u7535\u3001\u4FE1\u53F7\u90A3\u4E00\u884C\u4E0D\u8BE5\u88AB\u6807\u9898\u538B\u4F4F */\r
.da-root.mobile .da-head {\r
  padding-top: calc(10px + env(safe-area-inset-top, 0px));\r
  cursor: default;\r
  /* \u4E0B\u62C9\u5173\u95ED\u9700\u8981\u6D4F\u89C8\u5668\u628A\u624B\u52BF\u4EA4\u7ED9\u6211\u4EEC\uFF0C\u5426\u5219\u4F1A\u89E6\u53D1\u9875\u9762\u7684\u4E0B\u62C9\u5237\u65B0 */\r
  touch-action: pan-x;\r
}\r
\r
.da-root.mobile .da-title {\r
  font-size: 15px;\r
}\r
\r
/*\r
 * \u624B\u673A\u7AEF\u5FC5\u987B\u6709\u4E00\u4E2A"\u4E00\u773C\u5C31\u80FD\u770B\u89C1\u7684\u51FA\u53E3"\u3002\r
 *\r
 * \u684C\u9762\u7AEF\u628A \u2715 \u6392\u5728\u6309\u94AE\u6761\u6700\u540E\u6CA1\u95EE\u9898\uFF08\u4E00\u884C\u653E\u5F97\u4E0B\uFF09\uFF1B\u624B\u673A\u7AEF\u6309\u94AE\u6761\u662F\u6A2A\u5411\u6EDA\u52A8\u7684\uFF0C\r
 * \u2715 \u4E00\u5F00\u59CB\u5C31\u6EDA\u5728\u5C4F\u5E55\u5916\u9762 \u2014\u2014 \u7528\u6237\u627E\u4E0D\u5230\u5173\u95ED\uFF0C\u53EA\u80FD\u9000\u6D4F\u89C8\u5668\uFF0C\u6574\u4E2A\u9875\u9762\u90FD\u4E22\u4E86\u3002\r
 * \u6240\u4EE5\u628A \u2715 \u9489\u5728\u6807\u9898\u884C\u53F3\u7AEF\uFF1A\u6807\u9898\u884C\u4E0D\u5728\u6A2A\u5411\u6EDA\u52A8\u533A\u91CC\uFF0C\u6C38\u8FDC\u53EF\u89C1\u3002\r
 */\r
.da-title-close {\r
  display: none;\r
}\r
\r
/* \u5B57\u5F62\u8D70\u4F2A\u5143\u7D20\uFF1A\u6309\u94AE\u91CC\u4E0D\u653E\u6587\u672C\u8282\u70B9\uFF0C\u522B\u628A .da-title \u7684 textContent \u5F04\u810F */\r
.da-root.mobile .da-title-close::before {\r
  content: '\u2715';\r
}\r
\r
.da-root.mobile .da-title-close {\r
  display: inline-flex;\r
  align-items: center;\r
  justify-content: center;\r
  margin-left: auto;\r
  flex: 0 0 auto;\r
  min-width: 40px;\r
  min-height: 40px;\r
  margin-top: -8px;\r
  margin-bottom: -8px;\r
  border: none;\r
  border-radius: 10px;\r
  background: transparent;\r
  color: var(--da-fg);\r
  font-size: 17px;\r
  line-height: 1;\r
  cursor: pointer;\r
}\r
\r
.da-root.mobile .da-title-close:active {\r
  background: var(--da-accent-soft);\r
}\r
\r
/* \u9876\u90E8\u6293\u624B\uFF1A\u544A\u8BC9\u7528\u6237"\u8FD9\u91CC\u53EF\u4EE5\u5F80\u4E0B\u62D6"\uFF0C\u4E5F\u662F\u624B\u52BF\u6700\u7A33\u7684\u843D\u70B9 */\r
.da-grab {\r
  display: none;\r
}\r
\r
.da-root.mobile .da-grab {\r
  display: flex;\r
  align-items: center;\r
  justify-content: center;\r
  height: 14px;\r
  flex: 0 0 auto;\r
  touch-action: pan-x;\r
}\r
\r
.da-root.mobile .da-grab > span {\r
  width: 40px;\r
  height: 4px;\r
  border-radius: 2px;\r
  background: var(--da-muted);\r
  opacity: 0.5;\r
}\r
\r
/* \u64CD\u4F5C\u6309\u94AE\u6574\u6392\u53EF\u6EDA\u52A8\uFF0C\u4E0D\u518D\u6298\u884C\u628A\u6807\u9898\u6324\u6CA1 */\r
.da-root.mobile .da-head-actions {\r
  flex-wrap: nowrap;\r
  overflow-x: auto;\r
  justify-content: flex-start;\r
  scrollbar-width: none;\r
  -webkit-overflow-scrolling: touch;\r
}\r
.da-root.mobile .da-head-actions::-webkit-scrollbar {\r
  display: none;\r
}\r
\r
.da-icon[hidden] {\r
  display: none !important;\r
}\r
\r
.da-root.mobile .da-icon {\r
  min-width: 44px;\r
  min-height: 44px;\r
  display: inline-flex;\r
  align-items: center;\r
  justify-content: center;\r
  font-size: 17px;\r
  flex: 0 0 auto;\r
}\r
\r
.da-root.mobile .da-body {\r
  padding: 12px 14px calc(20px + env(safe-area-inset-bottom, 0px));\r
  -webkit-overflow-scrolling: touch;\r
}\r
\r
/* \u51C6\u539F\u751F\u89C6\u56FE\u63A5\u7BA1\u65F6\uFF0CAI \u5165\u53E3\u5DF2\u7ECF\u878D\u8FDB\u754C\u9762\u680F\uFF0C\u85CF\u6389\u53F3\u4E0B\u89D2\u6D6E\u52A8\u5706\u724C\u4E0D\u518D\u906E\u6321\u6587\u5B57 */\r
:host(.da-hide-trigger) .da-btn {\r
  display: none !important;\r
}\r
\r
/* \u6D6E\u52A8\u6309\u94AE\uFF1A\u7D27\u8D34\u53F3\u4E0B\u89D2\uFF0C\u7D27\u51D1\u4E0D\u906E\u6321\u6B63\u6587 */\r
.da-root.mobile .da-btn {\r
  right: 12px;\r
  padding: 7px 12px;\r
  font-size: 13px;\r
  border-radius: 18px;\r
  transition: opacity 0.15s ease;\r
}\r
\r
/* \u624B\u673A\u4E0A\u4E0D\u9700\u8981\u62D6\u62FD\u6539\u5C3A\u5BF8\u7684\u628A\u624B\uFF08\u9762\u677F\u5DF2\u7ECF\u662F\u5168\u5C4F\uFF09 */\r
.da-root.mobile .da-resize {\r
  display: none;\r
}\r
\r
/* \u5F15\u7528\u5F39\u5C42\uFF1A\u6574\u5C4F\u8986\u76D6\uFF0C\u5B57\u53F7\u653E\u5927\u4FBF\u4E8E\u5C0F\u5C4F\u9605\u8BFB */\r
.da-root.mobile .da-cite-card {\r
  position: fixed;\r
  left: 0 !important;\r
  top: 0 !important;\r
  width: 100% !important;\r
  height: 100% !important;\r
  max-height: none;\r
  border-radius: 0;\r
}\r
.da-root.mobile .da-cite-body {\r
  font-size: 16px;\r
  line-height: 1.75;\r
  -webkit-overflow-scrolling: touch;\r
}\r
\r
/* \u62BD\u5C49\uFF08\u5386\u53F2 / \u8BCD\u5178 / \u7EC4\u5185\u6C47\u603B\uFF09\uFF1A\u5E95\u90E8\u5F39\u51FA\u66F4\u65B9\u4FBF\u5355\u624B\u591F\u5230 */\r
.da-root.mobile .da-drawer-backdrop {\r
  padding: 0;\r
  align-items: flex-end;\r
}\r
.da-root.mobile .da-drawer {\r
  width: 100%;\r
  max-height: 88vh;\r
  border-radius: 16px 16px 0 0;\r
  padding-bottom: env(safe-area-inset-bottom, 0px);\r
}\r
.da-root.mobile .da-drawer-head {\r
  padding: 12px 14px;\r
  position: sticky;\r
  top: 0;\r
  background: var(--da-bg);\r
  z-index: 2;\r
}\r
.da-root.mobile .da-drawer-body {\r
  padding: 12px 14px 20px;\r
  -webkit-overflow-scrolling: touch;\r
}\r
\r
/* \u62BD\u5C49\u91CC\u7684\u6B21\u8981\u6309\u94AE\uFF1A\u517C\u987E\u70B9\u6309\u624B\u611F\u548C\u6392\u5E03\u7D27\u51D1 */\r
.da-root.mobile .da-mini {\r
  min-height: 36px;\r
  padding: 5px 11px;\r
  font-size: 12.5px;\r
}\r
.da-root.mobile .da-batch-quick {\r
  gap: 5px;\r
  margin-bottom: 6px;\r
}\r
.da-root.mobile .da-batch-quick .da-mini,\r
.da-root.mobile .da-batch-kw .da-mini,\r
.da-root.mobile .da-lex-toolbar .da-mini {\r
  min-height: 28px;\r
  padding: 4px 9px;\r
  font-size: 12px;\r
  border-radius: 14px;\r
}\r
.da-root.mobile .da-batch-list {\r
  max-height: 50vh;\r
  overscroll-behavior: contain;\r
}\r
.da-root.mobile .da-history-list {\r
  max-height: none;\r
}\r
.da-root.mobile .da-lex-candidates {\r
  max-height: 45vh;\r
  overscroll-behavior: contain;\r
}\r
.da-root.mobile .da-drawer {\r
  max-height: 92vh;\r
}\r
.da-root.mobile .da-drawer-toolbar {\r
  gap: 5px;\r
}\r
.da-root.mobile .da-drawer-toolbar .da-input,\r
.da-root.mobile .da-lex-toolbar .da-input {\r
  flex: 1 1 100%;\r
  min-width: 0;\r
  font-size: 15px;\r
  min-height: 36px;\r
}\r
.da-root.mobile .da-history-actions .da-mini {\r
  min-height: 30px;\r
  padding: 4px 8px;\r
  font-size: 12px;\r
}\r
.da-root.mobile .da-history-row,\r
.da-root.mobile .da-lex-row {\r
  flex-wrap: wrap;\r
}\r
.da-root.mobile .da-history-row > .da-check {\r
  flex: 0 0 auto;\r
}\r
.da-root.mobile .da-history-row > .da-lex-main,\r
.da-root.mobile .da-lex-row > .da-lex-main {\r
  flex: 1 1 200px;\r
  min-width: 0;\r
}\r
.da-root.mobile .da-lex-actions {\r
  flex: 0 0 100%;\r
  width: 100%;\r
  max-width: none;\r
  justify-content: flex-end;\r
  margin-top: 4px;\r
  padding-top: 6px;\r
  border-top: 1px dashed var(--da-border);\r
}\r
.da-root.mobile .da-lex-actions .da-mini {\r
  min-height: 30px;\r
  padding: 4px 10px;\r
  font-size: 12px;\r
}\r
.da-root.mobile .da-manual-row {\r
  flex-wrap: wrap;\r
}\r
.da-root.mobile .da-manual-row .da-input {\r
  width: 100%;\r
  min-width: 0;\r
}\r
.da-root.mobile .da-action {\r
  min-height: 40px;\r
  padding: 7px 14px;\r
}\r
\r
/* \u65B9\u6848 A\uFF1A\u7ED3\u679C\u9875\u62AC\u5934 Meta \u6781\u7B80 1 \u884C\u6298\u53E0\u6761\uFF08\u9ED8\u8BA4\u6536\u8D77\uFF09 */\r
.da-meta-fold {\r
  margin: 2px 0 10px;\r
  border: none;\r
  background: transparent;\r
}\r
.da-meta-fold > .da-fold-summary {\r
  padding: 3px 2px;\r
  font-size: 11.5px;\r
  font-weight: 500;\r
  letter-spacing: 0.01em;\r
  color: var(--da-muted);\r
}\r
.da-meta-fold > .da-fold-body {\r
  padding: 8px 10px;\r
  margin-top: 4px;\r
  border: 1px solid var(--da-border);\r
  border-radius: 8px;\r
  background: var(--da-card);\r
}\r
\r
/* \u7EC4\u5185\u6C47\u603B\u5BCC\u6587\u672C\u5361\u7247\u6392\u7248\uFF08\u4FDD\u7559\u5BFC\u51FA Markdown \u6E90\u7801\uFF0C\u9605\u8BFB\u66F4\u7F8E\u89C2\uFF09 */\r
.da-digest-rich {\r
  font-size: 13.5px;\r
  line-height: 1.6;\r
  color: var(--da-fg);\r
}\r
.da-digest-rich h3 {\r
  margin: 12px 0 6px;\r
  font-size: 14px;\r
  font-weight: 700;\r
  color: var(--da-accent);\r
  display: flex;\r
  align-items: center;\r
  gap: 6px;\r
}\r
.da-digest-rich h4 {\r
  margin: 10px 0 6px;\r
  font-size: 13px;\r
  font-weight: 650;\r
  color: var(--da-fg);\r
}\r
.da-digest-rich blockquote {\r
  margin: 6px 0;\r
  padding: 8px 10px;\r
  border-left: 3px solid var(--da-accent);\r
  border-radius: 6px;\r
  background: var(--da-card);\r
  color: var(--da-fg-2);\r
  font-size: 12.5px;\r
}\r
.da-digest-rich ul,\r
.da-digest-rich ol {\r
  margin: 0 0 8px;\r
  padding: 0;\r
  list-style: none;\r
  display: flex;\r
  flex-direction: column;\r
  gap: 6px;\r
}\r
.da-digest-rich li {\r
  background: var(--da-card);\r
  border: 1px solid var(--da-border);\r
  border-radius: 8px;\r
  padding: 8px 10px;\r
  word-break: break-word;\r
}\r
.da-digest-rich .da-md-sub {\r
  margin-top: 4px;\r
  font-size: 12.5px;\r
  color: var(--da-fg-2);\r
  line-height: 1.5;\r
}\r
.da-digest-rich hr {\r
  border: none;\r
  border-top: 1px solid var(--da-border);\r
  margin: 12px 0 8px;\r
}\r
.da-digest-rich p {\r
  margin: 6px 0;\r
  font-size: 12.5px;\r
  color: var(--da-muted);\r
}\r
\r
/* \u590D\u9009\u6846\u5728\u5C0F\u5C4F\u4E0A\u672C\u8EAB\u5F88\u5C0F\uFF0C\u7ED9\u5B83\u4E00\u5708\u547D\u4E2D\u533A */\r
.da-root.mobile .da-check {\r
  width: 18px;\r
  height: 18px;\r
}\r
\r
/* \u8FFD\u95EE\u6761\uFF1A\u907F\u5F00\u5E95\u90E8\u5B89\u5168\u533A\uFF0C\u522B\u88AB\u624B\u52BF\u6761\u76D6\u4F4F */\r
.da-root.mobile .da-followup-bar {\r
  bottom: 0;\r
  padding-bottom: calc(10px + env(safe-area-inset-bottom, 0px));\r
}\r
.da-root.mobile .da-followup-q {\r
  font-size: 16px; /* iOS \u4E0A\u5C0F\u4E8E 16px \u4F1A\u89E6\u53D1\u81EA\u52A8\u653E\u5927 */\r
  min-height: 64px;\r
}\r
.da-root.mobile .da-followup-answer {\r
  max-height: 40vh;\r
}\r
.da-root.mobile .da-followup-cites .da-cite {\r
  min-height: 36px;\r
  padding: 4px 10px;\r
}\r
\r
/* \u6B63\u6587\u91CC\u7684\u5F15\u7528\u6309\u94AE\u4E5F\u653E\u5927\uFF0C\u624B\u6307\u70B9\u5F97\u4E2D */\r
.da-root.mobile .da-cite {\r
  min-height: 34px;\r
  padding: 4px 10px;\r
  font-size: 12px;\r
}\r
\r
/* \u5386\u53F2\u5217\u8868\u884C\uFF1A\u7ED9\u6574\u884C\u7559\u8DB3\u591F\u9AD8\u5EA6\uFF0C\u907F\u514D\u8BEF\u70B9\u5230\u5220\u9664 */\r
.da-root.mobile .da-history-row {\r
  padding: 10px;\r
  gap: 10px;\r
}\r
\r
/* \u8F93\u5165\u6846\u7EDF\u4E00 16px \u9632\u81EA\u52A8\u7F29\u653E */\r
.da-root.mobile .da-input,\r
.da-root.mobile textarea {\r
  font-size: 16px;\r
}\r
`;function Je(t,e){if(e<=0)return"";let n=[...t];return n.length<=e?t:n.slice(0,Math.max(1,e-1)).join("")+"\u2026"}function p(t){return t.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;")}var Ve="__daOverlayLocks",Xe="__daOverlayClosers",Ze="__daBack";function Qe(t){let e=t[Ve]??(t[Ve]=new Set),n=t[Xe]??(t[Xe]=new Map);return{keys:e,closers:n}}function Oa(t,e){try{t.__DA_ANDROID__?.setOverlayOpen?.(e.size>0)}catch{}}function et(t,e,n){let o=window,{keys:s,closers:r}=Qe(o);e?(s.add(t),r.delete(t),r.set(t,n)):(s.delete(t),r.delete(t)),Oa(o,s)}function Ba(){let t=window,{closers:e}=Qe(t),n=[...e.entries()].reverse();for(let[o,s]of n)if(s){try{s()}catch{}return et(o,!1),!0}return!1}function tn(){let t=window;t[Ze]||(t[Ze]=()=>Ba())}var Fa=2,Ga=72,Wa=24,Ka=36,Ua=12,Ya=3,Ja=new Set(["\u{1F602}","\u{1F923}","\u{1F605}","\u{1F62D}","\u{1F97A}","\u{1FAE0}","\u{1F914}","\u{1F921}","\u{1F6AC}","\u{1F349}","\u{1F642}","\u{1F60A}","\u{1F60D}","\u{1F621}","\u{1F44D}","\u2764","\u{1F525}","\u2728","\u{1F389}","\u{1F480}","\u{1F979}","\u{1F62E}","\u{1F634}","\u{1F644}","\u{1F611}","\u{1F636}","\u{1FAE1}","\u{1F92A}"]),Va=new RegExp("^\\p{Extended_Pictographic}\\uFE0F?$","u");function Yt(t){return Va.test(t)}var Xa=2,Za=new Set("\u7684\u4E86\u662F\u4E0D\u4E5F\u90FD\u5F88\u5C31\u8FD8\u5728\u6709\u6211\u4F60\u4ED6\u5979\u5B83\u8FD9\u90A3\u4E48\u5417\u5427\u554A\u5440\u5462\u7740\u8FC7\u628A\u88AB\u7ED9\u8BA9\u4ECE\u5230\u548C\u4E0E\u6216\u4F46\u800C\u4E14\u53EA\u53C8\u518D\u624D\u5DF2\u7ECF\u5982\u679C\u56E0\u4E3A\u6240\u4EE5\u7136\u800C\u4E8E\u662F\u5374\u5012\u7ADF\u7136\u5C45\u7136\u51E0\u4E4E\u5DEE\u4E0D\u591A\u591A\u5C11\u4E0A\u4E0B\u91CC\u5916\u524D\u540E\u4E2D\u95F4\u4E00\u4E2A\u4E9B\u70B9\u6837\u79CD\u6B21\u70B9\u513F\u5417\u561B\u5462".split("")),Qa=new Set(["\u5237\u5230","\u770B\u4E86","\u770B\u5230","\u542C\u7684","\u89C9\u5F97","\u611F\u89C9","\u77E5\u9053","\u95EE\u9898","\u7C89\u4E1D","\u6709\u4EBA","\u51FA\u6765","\u8D77\u6765","\u4E0B\u6765","\u4E0A\u6765","\u8FC7\u6765","\u56DE\u6765","https","http","www","com","html","repo","\u89C9\u5F97","\u4EE5\u4E3A","\u4E4B\u524D","\u4E4B\u540E","\u4EE5\u540E","\u4EE5\u524D","\u65F6\u5019","\u73B0\u5728","\u771F\u7684","\u597D\u50CF"]),to=/^(https?|www|com|cn|net|html|htm|jpe?g|png|gif)$/i,en=new Set(["\u53EF\u80FD","\u5F00\u59CB","\u7B2C\u4E09","\u76F4\u63A5","\u5927\u6982","\u5174\u8DA3","\u8BA1\u5212","\u8BA8\u8BBA","\u6CA1\u770B","\u611F\u89C9","\u77E5\u9053","\u73B0\u5728","\u8BC4\u8BBA","\u56E0\u4E3A","\u6240\u4EE5","\u4F46\u662F","\u6216\u8005","\u800C\u4E14","\u867D\u7136","\u4E8E\u662F","\u7136\u540E","\u5982\u679C","\u4E5F\u8BB8","\u5E94\u8BE5","\u9700\u8981","\u51C6\u5907","\u53D1\u73B0","\u8868\u793A","\u786E\u5B9E","\u5B8C\u5168","\u57FA\u672C","\u4E00\u822C","\u5E73\u65F6","\u7ECF\u5E38","\u5076\u5C14","\u7A81\u7136","\u5C45\u7136","\u7ADF\u7136","\u679C\u7136","\u4E00\u76F4","\u7EC8\u4E8E","\u91CD\u65B0","\u7EE7\u7EED","\u5176\u4ED6","\u522B\u7684","\u67D0\u4E9B","\u5404\u79CD","\u5168\u90E8","\u6240\u6709","\u6BCF\u4E2A","\u8BC4\u8BBA","\u8BC4\u8BBA\u533A","\u5C0F\u7EA2\u4E66","\u6296\u97F3","\u5FAE\u535A","\u76F4\u64AD","\u89C6\u9891","\u5B57\u5E55","\u94FE\u63A5","\u5730\u5740","\u56FE\u7247","\u5C01\u9762","\u6807\u9898","\u5185\u5BB9","\u6D88\u606F","\u901A\u77E5","\u8BB0\u5F97","\u751A\u81F3","\u5C0F\u65F6","\u672C\u6765","\u610F\u601D","\u53CD\u6B63","\u5F53\u5E74","\u624B\u673A","\u5F53\u65F6","\u722C\u697C","\u4E0A\u9762","\u4E0B\u9762","\u524D\u9762","\u540E\u9762","\u5DE6\u53F3","\u597D\u50CF","\u4E00\u5B9A","\u53EA\u662F","\u5C31\u8FD9","\u8FD9\u4E0D","\u8FD9\u79CD","\u90A3\u79CD"]);function eo(t){for(let e of[...en,...Vt])if(e.length>t.length&&e.includes(t))return!0;return!1}var no=/https?:\/\/|www\.|xhslink|b23\.tv|bilibili|小红书|抖音/,Vt=new Set(["\u54C8\u54C8","\u54C8\u54C8\u54C8","\u7B11\u6B7B","\u771F\u7684","\u4F46\u662F","\u6240\u4EE5","\u7136\u540E","\u89C9\u5F97","\u5176\u5B9E","\u611F\u89C9","\u4ECA\u5929","\u6628\u5929","\u660E\u5929","\u521A\u624D","\u73B0\u5728","\u4EE5\u540E","\u4EE5\u524D","\u65F6\u5019","\u4E1C\u897F","\u4E8B\u60C5","\u4E00\u4E2A","\u8FD9\u4E2A","\u90A3\u4E2A","\u4EC0\u4E48","\u600E\u4E48","\u4E3A\u4EC0\u4E48","\u6709\u6CA1\u6709","\u662F\u4E0D\u662F","\u53EF\u4EE5","\u4E0D\u884C","\u6CA1\u6709","\u6211\u4EEC","\u4F60\u4EEC","\u4ED6\u4EEC","\u5979\u4EEC","\u5927\u5BB6","\u81EA\u5DF1","\u522B\u4EBA","\u4EBA\u5BB6","\u697C\u4E3B","\u6C99\u53D1","\u524D\u6392","\u652F\u6301","\u8C22\u8C22","\u62B1\u6B49","\u559C\u6B22","\u8BA8\u538C","\u597D\u770B","\u96BE\u770B","\u4E00\u6837","\u4E00\u6837","\u4E0D\u662F","\u5C31\u662F","\u8FD8\u6709","\u4E5F\u662F","\u90FD\u662F","\u771F\u662F","\u597D\u50CF","\u5E94\u8BE5","\u77E5\u9053","\u4E0D\u77E5","\u4E0D\u77E5\u9053","\u770B\u5230","\u542C\u8BF4","\u5BF9\u554A","\u662F\u7684","\u5BF9\u7684","\u786E\u5B9E","\u5B8C\u5168","\u8282\u76EE","\u7EFC\u827A","\u97F3\u7EFC","\u8C46\u74E3","\u5C0F\u7EC4","\u5E16\u5B50","\u697C\u5C42","\u8BC4\u8BBA","\u56DE\u590D","\u697C\u4E0A","\u7B2C\u4E00","\u7B2C\u4E8C","\u6700\u540E","\u975E\u5E38","\u7279\u522B","\u6709\u70B9","\u4E00\u70B9","\u4E00\u4E9B","\u8FD9\u6837","\u90A3\u6837","\u5982\u679C","\u56E0\u4E3A","\u867D\u7136","\u800C\u4E14","\u6216\u8005","\u4E0D\u8FC7","\u53EA\u662F","\u5DF2\u7ECF","\u8FD8\u5728","\u8FD8\u662F"]);function Jt(t){return/^[A-Za-z][A-Za-z0-9]*$/.test(t)}function ao(t){if(/^[\d\s]+$/.test(t))return!1;if(Yt(t))return!Ja.has(t.replace(/\uFE0F/g,""));if(Vt.has(t)||Qa.has(t.toLowerCase())||en.has(t)||to.test(t)||/^(.)\1+$/u.test(t)||/^[\u4e00-\u9fff]+$/.test(t)&&eo(t))return!1;if(/^[\u4e00-\u9fff]+$/.test(t)){for(let e of t)if(Za.has(e))return!1}return!!(/^[\u4e00-\u9fff]{2,4}$/.test(t)||/^[A-Za-z][A-Za-z0-9]{1,4}$/.test(t))}function Ht(t,e,n){if(!ao(e)||no.test(n))return;let o=Jt(e)?e.toLowerCase():e,s=t.get(o);if(s){s.count+=1,s.samples.length<Xa&&!s.samples.includes(n)&&s.samples.push(n);return}t.set(o,{count:1,samples:[n],display:e})}function nn(t,e=[]){let n=new Map,o=new Set([...Vt,...e.filter(z=>z.length<=3)]);for(let z of t){let I=z.text.replace(/https?:\/\/\S+|www\.\S+/gi," ");if(!I.trim())continue;let C=Je(I.replace(/\s+/g," "),40);for(let h of I.match(/[\u4e00-\u9fff]{2,}/g)??[]){let T=Math.min(4,h.length);for(let D=2;D<=T;D+=1)for(let N=0;N+D<=h.length;N+=1){let F=h.slice(N,N+D);o.has(F)||Ht(n,F,C)}}for(let h of I.match(/[A-Za-z][A-Za-z0-9]{1,4}/g)??[]){let T=h.toUpperCase(),D=h.toLowerCase();["the","and","you","for","not","but","all","can","get","one","are"].includes(D)||Vt.has(h)||(h.length>=2&&Ht(n,h,C),T!==h&&T.length>=2&&Ht(n,T,C))}for(let h of I.matchAll(new RegExp("(\\p{Extended_Pictographic}\\uFE0F?)","gu")))Ht(n,h[1],C);for(let h of I.matchAll(/[「“《]([^」”》]{2,8})[」”》]/g)){let T=h[1];T&&Ht(n,T,C)}}let s=[...n.entries()].filter(([z,I])=>{let C=Yt(z)?Ya:Jt(z)?Fa:z.length>=3?4:8;return I.count>=C}),r=s.map(([z,I])=>({key:z,display:I.display})),i=s.filter(([z,I])=>{for(let C of r){if(C.key===z||C.key.length<=z.length||!C.key.includes(z))continue;if((n.get(C.key)?.count??0)>=I.count)return!1}return!0}).map(([,z])=>({term:z.display,count:z.count,samples:z.samples})).sort((z,I)=>I.count-z.count||I.term.length-z.term.length),y=i.filter(z=>Yt(z.term)),j=i.filter(z=>Jt(z.term)),l=i.filter(z=>!Jt(z.term)&&!Yt(z.term));return[...j.slice(0,Wa),...y.slice(0,Ua),...l.slice(0,Ka)].sort((z,I)=>I.count-z.count||I.term.length-z.term.length).slice(0,Ga)}var an="https://m.douban.com/rexxar/api/v2";var Xt=t=>new Promise(e=>setTimeout(e,t));async function on(t,e,n=fetch){let o=await n(t,{credentials:"include",signal:e});if(!o.ok)throw new Error(`HTTP ${o.status}\uFF08${t.slice(-40)}\uFF09`);return await o.json()}async function sn(t){let{groupId:e,groupName:n,maxTopics:o,titleFilter:s,onProgress:r,signal:b}=t,i=t.fetchImpl??fetch,y=[],j=0;for(;y.length<o&&j<600;){if(b?.aborted)throw new Error("\u5DF2\u53D6\u6D88");let C=(await on(`${an}/group/${e}/topics?start=${j}&count=50`,b,i)).topics??[];if(C.length===0)break;for(let h of C){let T=String(h.title??""),D=Number(h.comments_count??0);if(T.includes(s)&&D>=50&&y.push(h),y.length>=o)break}j+=C.length,r(`\u626B\u63CF\u5E16\u5B50\u5217\u8868\u2026 \u5DF2\u9009\u4E2D ${y.length}/${o}`),await Xt(250)}if(y.length===0)throw new Error(`\u6CA1\u627E\u5230\u6807\u9898\u5305\u542B\u300C${s}\u300D\u7684\u5E16\u5B50`);let l=[],M=0;for(let[I,C]of y.entries()){if(b?.aborted)throw new Error("\u5DF2\u53D6\u6D88");let h=String(C.id),T=String(C.title??""),D={id:h,title:T,commentsCount:0,c:[]},N=0;try{for(;;){let F=await on(`${an}/group/topic/${h}/comments?start=${N}&count=100`,b,i),J=F.comments??[];D.commentsCount=Number(F.total??0);for(let K of J){let k=String(K.text??"").replace(/<br\s*\/?>/gi,`
`).replace(/<[^>]+>/g,"").replace(/\s+/g," ").trim();k&&D.c.push({t:k,v:Number(K.vote_count??0)||0,c:String(K.create_time??""),n:String(K.author?.name??""),i:String(K.ip_location??"")})}if(J.length===0||(N+=J.length,N>=D.commentsCount))break;await Xt(300)}}catch(F){r(`\u8DF3\u8FC7\u300C${T.slice(0,12)}\u300D\uFF1A${F instanceof Error?F.message:String(F)}`),await Xt(800)}l.push(D),M+=D.c.length,r(`\u6293\u53D6\u4E2D ${I+1}/${y.length}\uFF1A${T.slice(0,14)}\u2026 \u7D2F\u8BA1 ${M} \u5C42`),await Xt(300)}let z={source:"douban-rexxar",groupId:e,groupName:n,titleFilter:s,harvestedAt:new Date().toISOString(),topics:l};return{json:JSON.stringify(z),filename:`douban-corpus-${e}-${new Date().toISOString().slice(0,10)}.json`,topics:l.length,comments:M,corpus:l}}function rn(t){let e=[],n=0;for(let o of t)for(let s of o.c??[])n+=1,e.push({id:`${o.id}-${n}`,floor:n,authorId:"",authorName:s.n,authorIsManager:!1,text:s.t,likes:s.v,createdAt:s.c,ipLocation:s.i??"",folded:!1,deleted:!1,photos:0,tags:[]});return e}function ln(t){let e=JSON.parse(t);if(!Array.isArray(e.topics))throw new Error("\u4E0D\u662F\u672C\u63D2\u4EF6\u5BFC\u51FA\u7684\u8BED\u6599 JSON");return e.topics}function dn(t,e){let n=new Blob([e],{type:"application/json"}),o=URL.createObjectURL(n),s=document.createElement("a");s.href=o,s.download=t,document.body.appendChild(s),s.click(),s.remove(),setTimeout(()=>URL.revokeObjectURL(o),1e4)}async function at(t){let e=await chrome.runtime.sendMessage(t);if(e&&typeof e=="object"&&e.ok===!1)throw new Error(e.error??"\u64CD\u4F5C\u5931\u8D25");return e}function cn(t){let e={lexicon:null,seedPreset:null,loading:!0,error:"",mode:{kind:t.initialMode??"list"},filter:"",harvesting:!1,harvestMsg:"",busy:!1,busyText:"",actionError:""},n=t.groupId??"",o=t.groupName??"",s=document.createElement("div");s.className="da-drawer-backdrop",s.innerHTML=`<section class="da-drawer" role="dialog" aria-label="\u4EE3\u53F7\u8BCD\u5178">
    <header class="da-drawer-head">
      <div>
        <div class="da-drawer-title">\u{1F4D6} \u672C\u7EC4\u4EE3\u53F7\u8BCD\u5178</div>
        <div class="da-drawer-sub" data-role="sub"></div>
      </div>
      <button class="da-icon" data-act="close" title="\u5173\u95ED">\u2715</button>
    </header>
    <div class="da-lex-pending" data-role="pending"></div>
    <div class="da-drawer-body" data-role="body"></div>
  </section>`,(t.container??t.shadow).appendChild(s),et("lexicon",!0,y);let r=s.querySelector('[data-role="body"]'),b=s.querySelector('[data-role="sub"]'),i=s.querySelector('[data-role="pending"]');function y(){et("lexicon",!1),s.remove(),t.shadow.removeEventListener("keydown",j,!0)}function j(c){let g=c;g.key==="Escape"&&(g.stopPropagation(),y())}t.shadow.addEventListener("keydown",j,!0);async function l(){if(n)return!0;if(!t.resolveGroup)return!1;try{let c=await t.resolveGroup();return n=c.groupId,o=c.groupName||o,!!n}catch{return!1}}async function M(){if(e.loading=!0,x(),!await l()){e.loading=!1,e.error="\u62FF\u4E0D\u5230\u8FD9\u4E2A\u5C0F\u7EC4\u7684\u4FE1\u606F\uFF08\u8C46\u74E3\u63A5\u53E3\u9700\u8981\u767B\u5F55\uFF0C\u6216\u6682\u65F6\u88AB\u9650\u6D41\uFF09\u3002\u70B9\u4E0A\u9762\u7684\u300C\u91CD\u8BD5\u300D\uFF0C\u6216\u5148\u5728\u8FD9\u4E2A\u9875\u9762\u4E0A\u5206\u6790\u4E00\u6B21\u518D\u6765\u3002",x();return}try{let c=await at({type:"lexicon:get",groupId:n,...o?{groupName:o}:{}});e.lexicon=c.lexicon,e.seedPreset=c.seedPreset??null,e.error=""}catch(c){e.error=c instanceof Error?c.message:String(c)}finally{e.loading=!1,x()}}async function z(c,g){try{let q=await at(c);e.lexicon=q.lexicon,e.mode={kind:"list"},t.toast(g)}catch(q){t.toast(q instanceof Error?q.message:String(q))}x()}function I(c){return/^[A-Za-z][A-Za-z0-9]*$/.test(c)?0:new RegExp("^\\p{Extended_Pictographic}","u").test(c)?1:/^[\u4e00-\u9fff]+$/.test(c)?2:3}function C(c){return["\u7F29\u5199","emoji","\u4E2D\u6587","\u5176\u5B83"][I(c)]??"\u5176\u5B83"}function h(c){return c.length>30?`${c.slice(0,30)}\u2026`:c}function T(c){return[...c].sort((g,q)=>I(g.term)-I(q.term)||q.topicIds.length-g.topicIds.length||g.term.localeCompare(q.term,"zh"))}function D(c){let g=rn(c),q=[...new Set(c.flatMap($=>($.c??[]).map(P=>P.i??"")).filter(Boolean))];return nn(g,q)}function N(c){if(e.actionError="",c.length===0){t.toast("\u8BED\u6599\u91CC\u6CA1\u62BD\u51FA\u5019\u9009\u8BCD\uFF08\u697C\u5C42\u592A\u5C11\u6216\u5168\u662F\u8BED\u6C14\u8BCD\uFF09");return}let g=[...c].sort((q,$)=>I(q.term)-I($.term)||q.term.localeCompare($.term,"zh"));e.mode={kind:"candidates",items:g,picked:new Set(g.map(q=>q.term))},x()}function F(c){let g=(q,$)=>{let P=r?.querySelector(`[data-act="${q}"]`);P&&(P.textContent=$)};g("propose",`\u8BA9 AI \u5F52\u5E76\u6240\u9009\uFF08${c}\uFF09`),g("manual-open",`\u624B\u52A8\u586B\u5199\u6240\u9009\uFF08${c}\uFF09`)}async function J(){let c=e.mode,g,q;if(c.kind==="candidates")g=c.items.filter($=>c.picked.has($.term)),q="candidates";else if(c.kind==="pending")g=c.items.filter($=>c.picked.has($.term)).map($=>({term:$.term,count:$.count,samples:$.samples??[]})),q="pending";else return;if(g.length===0){t.toast("\u5148\u52FE\u9009\u5019\u9009\u8BCD");return}e.busy=!0,e.busyText=`AI \u5F52\u5E76\u4E2D\u2026\uFF08\u53EA\u53D1 ${g.length} \u4E2A\u5019\u9009\u8BCD\uFF0C\u4E0D\u53D1\u6574\u4EFD\u8BED\u6599\uFF09`,e.actionError="",x();try{let $=await at({type:"lexicon:propose",groupId:n,groupName:o,candidates:g.map(P=>({term:P.term,count:P.count,samples:P.samples}))});if(e.busy=!1,!$.groups||$.groups.length===0){e.actionError="\u6A21\u578B\u6CA1\u6709\u7ED9\u51FA\u53EF\u5F52\u5E76\u7684\u7EC4\uFF1A\u53EF\u80FD\u5019\u9009\u8BCD\u4E92\u4E0D\u76F8\u5173\uFF0C\u6216\u5C11\u9009\u4E86\u5173\u952E\u53EB\u6CD5\u3002",x();return}e.mode={kind:"proposals",groups:$.groups,picked:new Set($.groups.map((P,G)=>G)),candidates:g,origin:q},x()}catch($){e.busy=!1,e.actionError=$ instanceof Error?$.message:String($),x()}}async function K(){let c=e.mode;if(c.kind!=="proposals")return;let g=[...c.picked].sort((G,V)=>G-V).map(G=>c.groups[G]).filter(G=>!!G);if(g.length===0){t.toast("\u5148\u52FE\u9009\u8981\u52A0\u5165\u7684\u7EC4");return}e.busy=!0,e.busyText=`\u5199\u5165\u672C\u7EC4\u8BCD\u8868\u2026\uFF08${g.length} \u7EC4\uFF09`,e.actionError="",x();let q=new Map;for(let G of e.lexicon?.entries??[])for(let V of G.aliases)q.set(V,G.canonical);let $=0,P=0;try{for(let G of g){let V=e.lexicon?.entries.some(w=>w.canonical===G.canonical&&!w.archived),u=G.aliases.filter(w=>!q.has(w)||q.get(w)===G.canonical);if(!V&&u.length===0){P+=1;continue}let m=await at({type:"lexicon:add",groupId:n,groupName:o,canonical:G.canonical,aliases:u});e.lexicon=m.lexicon;for(let w of u)q.set(w,G.canonical);$+=1}t.toast(`\u5DF2\u52A0\u5165 ${$} \u7EC4${P?`\uFF0C\u8DF3\u8FC7 ${P} \u7EC4\uFF08\u53EB\u6CD5\u51B2\u7A81\uFF09`:""}`),e.mode=$>0?{kind:"save-preset",count:$,name:`${o||"\u672C\u7EC4"}\u9884\u8BBE`}:{kind:"list"}}catch(G){e.actionError=G instanceof Error?G.message:String(G)}finally{e.busy=!1,x()}}function k(c,g){let q=c.aliases.map(G=>`<span class="da-alias">${p(G)}${g==="confirmed"?`<button class="da-alias-x" data-act="drop-alias" data-name="${p(c.canonical)}" data-alias="${p(G)}" title="\u79FB\u9664\u8FD9\u4E2A\u53EB\u6CD5">\xD7</button>`:""}</span>`).join(""),$=g==="suggested"?`<button class="da-mini primary" data-act="confirm" data-name="${p(c.canonical)}">\u786E\u8BA4</button>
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
    </div>`}function S(c,g,q){return q?`<div class="da-lex-section">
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
                ${w.samples?.[0]?`<span class="da-candidate-sample">${p(h(w.samples[0]))}</span>`:""}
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
                ${w.samples[0]?`<span class="da-candidate-sample">${p(h(w.samples[0]))}</span>`:""}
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
      </div>`}if(e.mode.kind==="rollback"){let m=e.mode,w=_=>{let f=new Date(_),v=O=>String(O).padStart(2,"0");return`${v(f.getMonth()+1)}-${v(f.getDate())} ${v(f.getHours())}:${v(f.getMinutes())}`};return`<div class="da-lex-form">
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
      </div>`}let $=Object.keys(c?.pending??{}).length,P=q?g.filter(m=>m.canonical.includes(q)||m.aliases.some(w=>w.includes(q))):g,G=P.filter(m=>m.status==="confirmed"&&!m.archived),V=P.filter(m=>m.status==="suggested"&&!m.archived),u=P.filter(m=>m.archived);return`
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
      ${S("\u2705 \u5DF2\u786E\u8BA4",`\u53C2\u4E0E\u5206\u6790 \xB7 ${G.length} \u6761`,G.map(m=>k(m,"confirmed")).join(""))}
      ${S("\u{1F7E1} \u5F85\u786E\u8BA4",`AI \u7684\u5EFA\u8BAE\uFF0C\u4E0D\u786E\u8BA4\u5C31\u4E0D\u4F1A\u751F\u6548 \xB7 ${V.length} \u6761`,V.map(m=>k(m,"suggested")).join(""))}
      ${u.length?S("\u{1F5C4} \u5DF2\u5F52\u6863",`\u4E0D\u53C2\u4E0E\u5206\u6790 \xB7 ${u.length} \u6761`,u.map(m=>k(m,"archived")).join("")):""}
      ${G.length+V.length===0?`<div class="da-lex-empty">
               <div class="da-muted">\u8FD9\u4E2A\u8BCD\u8868\u8FD8\u662F\u7A7A\u7684\u3002${e.seedPreset?`\u672C\u7EC4\u7ED1\u5B9A\u4E86\u300C${p(e.seedPreset.name)}\u300D\uFF08${e.seedPreset.count} \u6761\uFF09\uFF0C\u70B9\u4E00\u4E0B\u8F7D\u5165`:"\u672C\u7EC4\u6CA1\u6709\u7ED1\u5B9A\u9884\u8BBE\uFF0C\u53EF\u4EE5\u8F7D\u5165\u5185\u7F6E\u97F3\u7EFC\u9884\u8BBE\uFF08\u4E5F\u53EF\u4EE5\u5728\u8BBE\u7F6E\u9875\u7ED1\u5B9A\u4E13\u7528\u9884\u8BBE\uFF09"}\uFF1B\u4E0D\u540C\u5C0F\u7EC4\u5404\u81EA\u72EC\u7ACB\uFF0C\u4E0D\u4F1A\u4E92\u76F8\u4E32\u3002</div>
               <div class="da-actions"><button class="da-action" data-act="apply-seed">\u8F7D\u5165${e.seedPreset?`\u300C${p(e.seedPreset.name)}\u300D`:"\u5185\u7F6E\u9884\u8BBE"}</button></div>
             </div>`:""}
    `}function x(){if(r){if(b){let c=e.lexicon,g=c?`\u5DF2\u786E\u8BA4 ${c.entries.filter(q=>q.status==="confirmed"&&!q.archived).length} \xB7 \u5F85\u786E\u8BA4 ${c.entries.filter(q=>q.status==="suggested"&&!q.archived).length}`:"";b.textContent=`${o||n||"\uFF08\u672A\u8BC6\u522B\u5C0F\u7EC4\uFF09"}${g?` \xB7 ${g}`:""}`}if(i){let c=Object.keys(e.lexicon?.pending??{}).length;i.textContent=c>0?`\u53E6\u6709 ${c} \u4E2A\u5019\u9009\u8BCD\u8FD8\u5728\u6512\u8BC1\u636E\uFF08\u81EA\u52A8\u63D0\u4EA4\u9700 \u22652 \u4E2A\u5E16\u5B50\u4E14\u7D2F\u8BA1 \u22655 \u6B21\uFF09\uFF1B\u70B9\u300C\u5019\u9009\u8BCD\u300D\u53EF\u4EE5\u81EA\u5DF1\u6311\u5BA1\u9605\u3002`:""}if(r.innerHTML=A(),e.mode.kind==="export"){let c=r.querySelector('[data-role="export-text"]');c&&at({type:"lexicon:exportText",groupId:n}).then(g=>{c.value=g.text??""})}e.mode.kind==="add"&&r.querySelector('[data-role="add-name"]')?.focus(),e.mode.kind==="rename"&&r.querySelector('[data-role="rename-value"]')?.focus(),e.mode.kind==="alias"&&r.querySelector('[data-role="alias-value"]')?.focus()}}return s.addEventListener("click",c=>{let g=c.target.closest("[data-act]");if(!g){c.target===s&&y();return}let q=g.dataset.act,$="canonical"in e.mode?e.mode.canonical:"",P=g.dataset.name||$,G=g.dataset.alias??"",V=e.lexicon?.entries.find(u=>u.canonical===P);switch(q){case"close":y();break;case"open-add":e.mode={kind:"add"},x();break;case"open-import":e.mode={kind:"import"},x();break;case"open-export":e.mode={kind:"export"},x();break;case"cancel":e.mode={kind:"list"},e.actionError="",x();break;case"pick-term":{let u=e.mode;if(u.kind!=="candidates")break;let m=g,w=m.dataset.term??"";m.checked?u.picked.add(w):u.picked.delete(w),g.closest(".da-candidate")?.classList.toggle("on",m.checked),F(u.picked.size);break}case"pick-all-candidates":{let u=e.mode;if(u.kind!=="candidates")break;u.picked=new Set(u.items.map(m=>m.term)),x();break}case"pick-none-candidates":{let u=e.mode;if(u.kind!=="candidates")break;u.picked.clear(),x();break}case"propose":J();break;case"manual-open":{let u=e.mode,m=[];if(u.kind==="pending"?m=u.items.filter(w=>u.picked.has(w.term)):u.kind==="candidates"&&(m=u.items.filter(w=>u.picked.has(w.term)).map(w=>({term:w.term,count:w.count,topicIds:[]}))),m.length===0){t.toast("\u5148\u52FE\u9009\u5019\u9009\u8BCD");break}e.actionError="",e.mode={kind:"manual",items:T(m)},x();break}case"manual-save":{let u=Array.from(r?.querySelectorAll('[data-role="manual-value"]')??[]).map(m=>({term:m.dataset.term??"",canonical:m.value.trim()})).filter(m=>m.term&&m.canonical);if(u.length===0){t.toast("\u81F3\u5C11\u586B\u4E00\u4E2A\u5BF9\u5E94\u7684\u6B63\u5F0F\u540D");break}e.busy=!0,e.busyText=`\u5199\u5165\u8BCD\u8868\u2026\uFF08${u.length} \u4E2A\uFF09`,e.actionError="",x(),(async()=>{let m=0;try{for(let w of u){let _=await at({type:"lexicon:add",groupId:n,groupName:o,canonical:w.canonical,aliases:[w.term]});e.lexicon=_.lexicon,m+=1}t.toast(`\u5DF2\u6536\u5F55 ${m} \u4E2A\u5019\u9009\u8BCD`),e.mode={kind:"list"}}catch(w){e.actionError=w instanceof Error?w.message:String(w)}finally{e.busy=!1,x()}})();break}case"open-pending":{let u=T(Object.values(e.lexicon?.pending??{}));if(u.length===0){t.toast("\u8FD8\u6CA1\u6709\u6512\u591F\u7684\u5019\u9009\u8BCD");break}e.actionError="",e.mode={kind:"pending",items:u,picked:new Set(u.filter(m=>m.topicIds.length>=2).map(m=>m.term))},x();break}case"pick-pending":{let u=e.mode;if(u.kind!=="pending")break;let m=g,w=m.dataset.term??"";m.checked?u.picked.add(w):u.picked.delete(w),g.closest(".da-candidate")?.classList.toggle("on",m.checked),F(u.picked.size);break}case"pick-all-pending":{let u=e.mode;if(u.kind!=="pending")break;u.picked=new Set(u.items.map(m=>m.term)),x();break}case"pick-none-pending":{let u=e.mode;if(u.kind!=="pending")break;u.picked.clear(),x();break}case"pick-proposal":{let u=e.mode;if(u.kind!=="proposals")break;let m=g,w=Number(m.dataset.index??-1);m.checked?u.picked.add(w):u.picked.delete(w),g.closest(".da-candidate")?.classList.toggle("on",m.checked);let _=r?.querySelector('[data-act="apply-proposals"]');_&&(_.textContent=`\u52A0\u5165\u672C\u7EC4\u8BCD\u8868\uFF08${u.picked.size} \u7EC4\uFF09`);break}case"pick-all-proposals":{let u=e.mode;if(u.kind!=="proposals")break;u.picked=new Set(u.groups.map((m,w)=>w)),x();break}case"pick-none-proposals":{let u=e.mode;if(u.kind!=="proposals")break;u.picked.clear(),x();break}case"apply-proposals":K();break;case"save-preset-bind":{let u=r?.querySelector('[data-role="preset-name"]')?.value.trim()??"";if(!u){t.toast("\u5148\u586B\u4E00\u4E2A\u9884\u8BBE\u540D\u79F0");return}e.actionError="",(async()=>{try{let m=await at({type:"preset:createFromGroup",groupId:n,groupName:o,name:u,bind:!0});t.toast(`\u5DF2\u4FDD\u5B58\u300C${m.preset.name}\u300D\u5E76\u7ED1\u5B9A\u672C\u7EC4`),e.mode={kind:"list"},await M()}catch(m){e.actionError=m instanceof Error?m.message:String(m),x()}})();break}case"skip-save-preset":e.mode={kind:"list"},x();break;case"back-candidates":{let u=e.mode;if(u.kind!=="proposals")break;if(e.actionError="",u.origin==="pending"){let m=T(Object.values(e.lexicon?.pending??{})),w=new Set(u.candidates.map(_=>_.term));e.mode={kind:"pending",items:m,picked:w}}else e.mode={kind:"candidates",items:u.candidates,picked:new Set(u.candidates.map(m=>m.term))};x();break}case"import-corpus":{let u=document.createElement("input");u.type="file",u.accept=".json,application/json",u.onchange=()=>{let m=u.files?.[0];m&&(async()=>{try{let w=ln(await m.text());N(D(w))}catch(w){t.toast(`\u5BFC\u5165\u5931\u8D25\uFF1A${w instanceof Error?w.message:String(w)}`)}})()},u.click();break}case"retry":e.error="",M();break;case"save-add":{let u=r?.querySelector('[data-role="add-name"]')?.value??"",w=(r?.querySelector('[data-role="add-aliases"]')?.value??"").split(/[、,，\s]+/).map(_=>_.trim()).filter(Boolean);if(!u.trim()){t.toast("\u5148\u586B\u6B63\u5F0F\u540D\u79F0");return}z({type:"lexicon:add",groupId:n,groupName:o,canonical:u,aliases:w},"\u5DF2\u6DFB\u52A0");break}case"confirm":z({type:"lexicon:confirm",groupId:n,canonical:P},"\u5DF2\u786E\u8BA4\uFF0C\u53C2\u4E0E\u5206\u6790");break;case"delete":z({type:"lexicon:delete",groupId:n,canonical:P},"\u5DF2\u5220\u9664");break;case"archive":z({type:"lexicon:archive",groupId:n,canonical:P,archived:!0},"\u5DF2\u5F52\u6863");break;case"unarchive":z({type:"lexicon:archive",groupId:n,canonical:P,archived:!1},"\u5DF2\u6062\u590D");break;case"rename":e.mode={kind:"rename",canonical:P,value:P},x();break;case"save-rename":{let u=r?.querySelector('[data-role="rename-value"]')?.value??"";if(!P){t.toast("\u627E\u4E0D\u5230\u8981\u6539\u540D\u7684\u6761\u76EE");return}z({type:"lexicon:rename",groupId:n,from:P,to:u},"\u5DF2\u6539\u540D");break}case"merge":e.mode={kind:"merge",canonical:P},x();break;case"save-merge":{let u=r?.querySelector('[data-role="merge-target"]')?.value??"";if(!P){t.toast("\u627E\u4E0D\u5230\u8981\u5408\u5E76\u7684\u6761\u76EE");return}if(!u){t.toast("\u6CA1\u6709\u53EF\u5E76\u5165\u7684\u6761\u76EE");return}z({type:"lexicon:merge",groupId:n,keep:u,merge:P},"\u5DF2\u5408\u5E76");break}case"add-alias":e.mode={kind:"alias",canonical:P},x();break;case"save-alias":{let u=r?.querySelector('[data-role="alias-value"]')?.value.trim()??"";if(!u){t.toast("\u5148\u586B\u4E00\u4E2A\u53EB\u6CD5");return}if(!V){t.toast(`\u627E\u4E0D\u5230\u300C${P||"???"}\u300D\u8FD9\u4E00\u6761\uFF0C\u5237\u65B0\u540E\u91CD\u8BD5`);return}z({type:"lexicon:setAliases",groupId:n,canonical:P,aliases:[...V.aliases,u]},"\u5DF2\u6DFB\u52A0\u53EB\u6CD5");break}case"drop-alias":{if(!V)return;z({type:"lexicon:setAliases",groupId:n,canonical:P,aliases:V.aliases.filter(u=>u!==G)},`\u5DF2\u79FB\u9664\u300C${G}\u300D`);break}case"save-import":{let u=r?.querySelector('[data-role="import-text"]')?.value??"";z({type:"lexicon:importText",groupId:n,groupName:o,text:u},"\u5DF2\u5BFC\u5165");break}case"copy-export":{let u=r?.querySelector('[data-role="export-text"]');u&&navigator.clipboard.writeText(u.value).then(()=>t.toast("\u5DF2\u590D\u5236"));break}case"apply-seed":{at({type:"lexicon:applySeed",groupId:n,groupName:o}).then(u=>{e.lexicon=u.lexicon,t.toast(`\u5DF2\u8F7D\u5165 ${u.added} \u6761\u5185\u7F6E\u6761\u76EE${u.skipped?`\uFF0C\u8DF3\u8FC7 ${u.skipped} \u6761\u5DF2\u5B58\u5728/\u51B2\u7A81`:""}`),x()});break}case"open-harvest":e.mode={kind:"harvest"},x();break;case"start-harvest":{let u=Number(r?.querySelector('[data-role="harvest-count"]')?.value??"20"),m=r?.querySelector('[data-role="harvest-filter"]')?.value??"\u95F2\u804A\u697C",w=r?.querySelector('[data-role="harvest-status"]'),_=r?.querySelector('[data-role="harvest-dict"]')?.checked??!0,f=g;e.harvesting=!0,f.disabled=!0,f.textContent="\u6293\u53D6\u4E2D\u2026",sn({groupId:n,groupName:o,maxTopics:Math.min(60,Math.max(1,u||20)),titleFilter:m.trim()||"\u95F2\u804A\u697C",onProgress:v=>{e.harvestMsg=v,w&&(w.textContent=v)}}).then(v=>{dn(v.filename,v.json),t.toast(`\u5DF2\u5BFC\u51FA ${v.topics} \u4E2A\u697C / ${v.comments} \u5C42`),w&&(w.textContent=`\u5B8C\u6210\uFF1A${v.filename}\uFF08${v.topics} \u697C / ${v.comments} \u5C42\uFF09`),_&&N(D(v.corpus))}).catch(v=>{let O=v instanceof Error?v.message:String(v);w&&(w.textContent=`\u5931\u8D25\uFF1A${O}`),t.toast(`\u5BFC\u51FA\u5931\u8D25\uFF1A${O}`)}).finally(()=>{e.harvesting=!1,f.disabled=!1,f.textContent="\u5F00\u59CB\u5BFC\u51FA"});break}case"extract":{at({type:"lexicon:extract",groupId:n,groupName:o}).then(u=>{t.toast(`\u626B\u4E86 ${u.scanned} \u4E2A\u5386\u53F2\u5E16\u5B50\uFF0C${u.promoted.length} \u4E2A\u8BCD\u591F\u683C\u5F85\u5F52\u5E76`),M()});break}case"open-copy":{at({type:"lexicon:list"}).then(u=>{let m=(u.groups??[]).filter(w=>w.groupId!==n&&w.confirmed>0);e.mode={kind:"copy-group",sources:m},x()}).catch(u=>t.toast(u instanceof Error?u.message:String(u)));break}case"do-copy":{let u=r?.querySelector('[data-role="copy-source"]')?.value??"",m=g.dataset.mode==="replace"?"replace":"merge";if(!u){t.toast("\u5148\u9009\u62E9\u6765\u6E90\u5C0F\u7EC4");break}at({type:"lexicon:copyFromGroup",sourceGroupId:u,targetGroupId:n,targetGroupName:o,mode:m}).then(w=>{e.lexicon=w.lexicon,e.mode={kind:"list"},t.toast(m==="replace"?`\u5DF2\u8986\u76D6\u590D\u5236 ${w.added} \u6761`:`\u5DF2\u5408\u5E76\u52A0\u5165 ${w.added} \u6761${w.skipped?`\uFF08\u8DF3\u8FC7 ${w.skipped} \u6761\u51B2\u7A81\uFF09`:""}`),x()}).catch(w=>t.toast(w instanceof Error?w.message:String(w)));break}case"open-rollback":{at({type:"lexicon:snapshots",groupId:n}).then(u=>{e.mode={kind:"rollback",snapshots:u.snapshots??[]},x()}).catch(u=>t.toast(u instanceof Error?u.message:String(u)));break}case"do-rollback":{let u=g.dataset.snap??"";at({type:"lexicon:rollback",groupId:n,snapshotId:u}).then(m=>{e.lexicon=m.lexicon,e.mode={kind:"list"},t.toast(`\u5DF2\u56DE\u6EDA\u5230\u300C${m.restoredFrom?.reason??"\u5FEB\u7167"}\u300D\uFF08${m.restoredFrom?.count??0} \u6761\uFF09`),x()}).catch(m=>t.toast(m instanceof Error?m.message:String(m)));break}}}),s.addEventListener("input",c=>{let g=c.target;g.dataset.role==="filter"&&(e.filter=g.value,x())}),M(),{close:y}}var we="ydkqsxhwzssxqbymgcczqpssqbycdscdqldylybsgjgypzjjfgcclzzbwdwzjljpfyynwjjtmyyzwzhflyppqhgccyhynjqyxxgjx\0sdsjnjjsmhml\0rxyfsnqsyzzqzgqllyjlgyzssecykyyhqwjssggyxyqyjtwkdjhychmyxjtlxjyqbyxdldwrrjjwysrldzjpcbzjjbrcfjlbczstzfxxthtrqgybdlyccscymmrfcyqzpwwjjyfcrwfdfzqpyddwyxkyjawjffxjpdftzyhhycyswccyqsclcxxwzcxnbgnnxbxlzsqsbsjpysyzdhmdzbqbzcwdzzyytzhbtsyyfzgntnxqywqykbphglxgybfmjebjhhgqtjcysxstkzglyckglysmzxyalmeldccxgzyrjxsdltjzcqkcnnjwhjczzcqljststbnxbtyxceqxgkwjyflzqlyhjqspsfxlfpbysxxxydcczylllsjxfhjxpjbcffyabyxbhczbjyclwlczggbtssmdtjcxpthyqtgljscjfzkjzjqnlzwlslhdzbwjncjzyzsqnycqyrzcjjwybrtwpyftwexcskdzctbxhyzcayjxzcfbzzmjyxxcdczottbzljwfckszsxfyrlnygmbdthjxsqqccsbxrytsyfbjdztgbcnclcyzzpsacyzqscjcshzqydxlbpjllmqxtydzxsqjtzpxlcglqdcwjbhctdjjsfxyejjtlbgxsxjmyjjqpfzasyjncydjxkjcdjszcbartcclnjqmwnqnclllkbybzzsyhqcltwlccrshllzntylnewyzyxczxxgdkdmtcedeqtsyys\0d\0d\0\0sd\0j\0hrwnqlybglxhlgtgxbqjdz\0yjsjyjcjmrnymgrcjczgjmzmgxmmryxkjnymsgmzzymklfxmbdtgfbhcjykylpfmdxlqjjsmtqgzsjlqdldgjycalcmzcsdjllnxdjffffjczfmzffpfkhkgdpkxktacjdhhzdddrrcfqyjkqccwjdxhwjlyllzgcfcqdsmlzpbjjplsbcjggdckkdezsqcckjgcgkdjtjllzycxklqccgjcltfpcqczgwbjdqydjjbyjhsjddwgfsjgdkccctllpspkjgqjhzzljplgjgjjthjjyjzczmlzlyqbgjwmljkxzdznjqsyzmljlljkywxmkjlhskjgbmclyymkxjqlbmclkmdxxkwyxwslmlpsjqjjqxyqfjtjdxmxxllcrqbsyjbgwy\0xggbcyxpjtgpepfgdjgbhbncfjyzjkjkhxqfgqzkfhygkhdkllsdjjxpqykybnqsxqnszswhbsxwhxwbzzxdmndjbsbkbbzklylxgwxjjwaqzmywsjqlcjxxjqwjeqxscwetlzhlyyysdzpyqyzcmtlshtzcfycyxyljsdcjjagyslcllyyysglqqq\0ldxzsccccadycjysfsgbfrlszqsbxjpsjwsdrckgjlgdkzjzbdktcsyqpyhstcldj\0hmxmcgxyzhjdctmhltxzxylamohyjcltyfbqqjbfbdfehtksqhzywwcnxxcdwhhwgyjlegwdmcwgfjhcsntfydolbyghqwesjpwnmlrydzsztxyqpzgcwhhnxpyhshmdqzxztdppbfyhzhhjyfdzwkgkzbldntsxhqeegzxylzmmzyjzgszxhhkhtxexxwylyapsthxdwhzydpxagkydxbynhxkd\0jnmyhylpmgocslnzhkxxlbzzlbmlsfbhhgcgyyggbhscyajtywlxtzqcwzydqdqm\0gd\0llszhlsjzwfyhqswscelqajynytlsxthazgkzzsdhlacqtwwcdgqqtddyzbcchyqzflxpslzygpzsznglydqtbdlxjtctajdkywnsyzljhhdzcwnxyzywmhychhhxhjkzwsxhdyxlyscqydpclyzwmyp\0kxyjlkzhtyhaxqsysgxasmchkdscrswjpwxsgzjlwwschs\0hsqnhzsngndaqtbaalzzmsstdqjcjktscjaxplggjhhgoxzcxpdmmhldgtybysjmxhmrzplxjzckzxshflqxctdhxezfchzccdjtcjyxqhlxdhypjqxnlsyydzozjnyxqezysjyayjkypdgxddxsppyzndlthrhhydxzjjhtcxmctlhbynyhmhzllxnamylllpdcppxhmxdkycyrdltxjchhznxzlcclylnzsxzjzzlnn\0lwhyqsnjhxyntttkyjpychhyegkcwtwlgqrlggtgtygyhpyhylqyqgcwyqkpyyyttttlhyhlltyttsplkyzxgtwgpydqqzzdqxskcqnmjjzzbxyqmjrtffbtkhzkbjdjjkdjjtlbwfzpptkqtztgpdwntpjyfalqmkgxfdclzfhzclllladpmxdjhlcclgyhdzfgyddgcyyfgydxkssebdhykdkdkhnaxxybpbyyhxccgabdqyjxdmljcsqzllpchbsxgjyndybyqspqwjlzktddtaccbkzdyzypjzqsjnkktknjdjgyepgtlfyqkasdntcyhblgdzhbbydmjragkzyheyybjmcdtyfzjjhgcjpljhldwxjjkytcyksssmtwcttqzlpbszdtwzxgzagyxtywxlhlcpbclloqmmzsslcmbjqsdzkydczxgqjdsmcytzqqlwzqzxssfpktfqmddzdsddtdwfhtdyzjaqjqkypbdjyyxtljhdrqxlxhaydhrjlklytwhllrllrcxylbwsrszzsymkzzhhkyhxksmcsyzgcjpbzbsqlfcxxxnxkxwwmsddyq\0ggqmmyhcdcttfgyyhgstttybykjdhkyjbelhdypjqnfxfdqkzhqkzbyjtzbxhfdxbdaswhawajldyjsfhbldnndnqjtjnchxfjsrfwhzfmdrfjyhwzpdjkzyjymfcyznynxfbytfwfwygdbnzzzdnytxzemmqbsqehxfzmbmflzzsrsymjgsxwzjsprydjsjgxhjjgljjynzzjxhgjkymlpeyycxysgqzswhwlyrjlpxslcxmfswwkcctnxnynpnjszhdzeptmmwywxyysywlxjqzqxzdclaeelmcpjpclwbxsqhfwwtffjtnqjhjqdxhwlbyzcfjlnlhyyjldxhhycstdywnrjtxywdrmdrqhwqcmfjdyzmhmayxjwmyzqtxdlmrspwwchajbxtgcypxyyrrclmpamgkqjszyjrmyjsnxtplnbappypylxmyzkynldgyjzczhnlmzhhanqmpgwqtzmxxmllhgdzxyhxkrxycjmffxyhjfsbssqlqxndycannmtcjcyprrnytyqnyymbmsxndlylysljnlqysxhmllyzlzjjjkymzcsfbzxxmstbjgnxyzhlsnmcqscyznfzlxbrnnnylmnrtgzqysatswryhyjzmzdhzgzdwybsscskxsyhytsxgcqgxzzbhyxjscrhmkkbscjjyjymkqhzjfnbhmqhysnjnzybknqmclgqhwlsnzswxkhljhyybqcbfcdsxdldspfzfskjjzwzxsddxjseeegjscssmgclxxhwwyllymwwwgydkzjgggtggsycknjwnjpcxbjjtqtjwdsspjxzxnzxwmelbtfsxtllxcljxjjljsxctnswxlahhhyqrwhsycsqrybyaywjejqfwqcqqcjqgxaldbzzyjgkgxpltqyfxjltpadkyqhpmatldpdzkxmtxybhblefxdleegqdymsawhzmlftwyqxlyqzljeeyxbqqffnlyxrdsctgjgxywlkllxqkcctlhjlqmkkzgcyygllljdzgydhzwxpysjbzjdzgyzzhywyfqytyzszyezklymhjjhtsmqwyzlkyywzcsrkqyqltcxwcdrjalwskzwbdcqyncjsrszjlkcdcdtlzzzacqqwzddxyplxcbqjylzlllqdtzjjyjyjzyxnyyynxjxkgdazwyrdljyyyrjlxlldyxjcykywnqcclddnyyykyckczhjxcclgzqjgjwggcqqjysbzzxyjxj\0xjfzbsbdsfnsfpzxhdwztdmpptflzzbzdmyypqjrsdzsqzsqxbdgcpzjwdwcsqzgmzhzzmwwfybpdgphtmjthzsmmbgzmbzjcfzhfzbbzmqcfmbcmcjxlgpnjbbxgyhyyjgptzgzmqbqdcgybjxlwzkydpdymgcftpfxyztzxdzxtgkmtybbclbjaskytssqyymscxfjeglsllszbqjjjaklyldlycctsxmcwfgkkbqxlllljyxtyltyxytdpjhnhgnkbyqnfjyyzbyyessessgdyhfhwtcjbsdzjtfdmxhcnjzymqwsrxjdzjqptqbbsdjggfbkjbxdgqhmgwjjjgdllthzhhyyyyyhsxwtyyyccbdbpypzyccztjpzywcbdlfwzcwjdxxhyhlhwczxjtcclcdpxdjczczlyxjjsjbhfxwpywxzptdzzbdccjhjhmlxbqxxbylrddgjrrctttgytczwmxfytmmzcwjwxjywcskybzqccttqnhxnkxxkhkfhtswoccjybcmpzzykbnnzpbthhcdlsyddytyfjpxyngfxbyqxcbhxcbsxtyzdm\0ysnxsxlhkmzxlthdhkghxxsshqyhhcjyxglhzxcsnhekdtgqxqypkdheqtykcnymyyypkqyytjxzlthhqtbyqhxbmyhsqckwwyllhcyylnneqxqwmcfbdccmljggxdqktlxkgnqcdgzjwyjjlyhhqdttnwchhxcxwheszjydjccdbqcdgdnyxzdhcqrxcbmztqcbxwgqwyybxhmbymykdyecmkkyaqyngycslfykkqgyssqyshjgjcnxkzycxsbkyxhyylctycxqthysmgscpmmgcccccmtztasmgqzjhklosjylswtmqsyqkdzljqqyplcycztcqqpbbqjzclpkhqcyyxxdtdddsjcxffllchqxmjlwcjcxtspycxndtjshjwxdqqjckxyamylsjhmlalygxcyydmamdqmlmcznnyybzkkyflmchcmlhxrcjjhsylnmtjggzgywjxsrxcwjgjqhqzdqjdzjjzkjkgdzqgjjyjylxzhxcdqhhhestmhlfsbdjsyyshfyssczqlpbdrfrztzdkyyhsctgkwdqzrkmsynbcrxqbjyfbxpzzedzcjykbcjwhyjbqdzywnyszptdkzpfpbaztklqyhbbzpnbptyzzybhnydcpjmmcycqmzjfzzdcmnlfpbplngqjtbttajzpzbbdnjkljqylnbzqhksjznggqsczkyxchpzsnbcgzkddzqanzgjkdntlzldwjljzlywtxndjzjhxyatncbgtzcsskmnjbjytsrwxcpjwjjtkhtzplbhsnjzsyjbwbzyzlstlsbjhdwwqpslmmfbjdlajyzccjtbnnrzwqxcdslqgdsdpdzhjtqqpsqlyyjzlgnhyzlctcbjtktyczjtqkbpjlgmjzdmcsgpynjzjjyyknhrpwszxmtncszzyxhbyhyzaxywkcjdllckjjtjhgcxdxyjyczbywblwqcglzgjgqrqcczssbcrpcskydznljsqgxssjmecnstjtpbdlthzwhqwqtzexnqczgwesgssbybstscsjccgbfsdqszlccglllzghzqthcnmjgyzaznmckcstjmmzckbjygqljyjppldxrgzyxccsnhshhdznlchzjjcddcbcjxlbfqbczzwpqdnhxljcthqzjgylnlszzpcjdscqqhjqkdxkpbajyemsmjtzdxlcjyryynhjbngzzkmjxltbsllrtpylcsznxjhllhyllqqzqlxymrcwcxsljmczltzldwdjjllnzggjxppskygyggbfzpdkmwghcxmcgdxjmcjsdycabxjdlnbcddygskydqtxdjjyxmsaqazdcfslqxyjsjzylblxxwxqqzbjzlfbblylwdsljhxjyzjwtdjcyfqzqzzdzsxzzqlzcdzfchwspympqzmlpplffxjjnzzylsj\0yqzfpfzksywjjjhrdjzzxtxxglghtdxcskyswmmtcwybazbjkshfhgcxmhfqhyxxyzftsjyzbxyxpzlchmzmbxhzzssyfymncwdabazlxktcshhxkxjjzjsthygxsxyyhhhjwxkzxssbzzwwhhcwtzzzpjxsnxqqjgzyzawllcwxzfxgyxyhxmkyydwsqmnjnaycyspmjkhwcqhylajjmzxhmmcnzhbhxclxtjpltxyjhdyylttxfszhyxxsjbjyayrsmxyplckdlyhlxrlnllstyzyyqygyhhsccsmzctzcxhyqfbyyrpbflfqtntszlljmhwtcjqyzwtllmlm\0wmbzzs\0zrbpdddlgjjbxccsrzqqygwcsxfwzlxccrstdzmcyggdyqsgtjmwljmymmsyhbbjdgyxccpshxnzcsbsjwjgjmppwaffyfnxhydxzylremzgzcyhsszdlljcsqfzxxkptxzgxjjgbmyyysnbtylbnlhpfzdcyfbmgqrrmsszxysgtznnyddzcdgbjafjbdknzblcsszbsgcycjszlmlrszbzzldl\0llysxsqcqlyxzlsgkbrxbrbzcycxzjzeeyfgklzlyyhgzsgzlfjhgtgwkraajyzkzqtsshjjxdcyz\0yjlzyrzdqqhgjzxsscbtgjbbfrtjxllfqwjgslqtymblpzdxtzagbdhzzrbgjhwnjtjxlksqfsmwlldqysjtxkzscfwjlbxftzlljzllqblcqmqqcgcdfpbbhzczjlpyygjdtgwdcfczqyyyqysrclqzfklzzzgffcqnwglhjycjjszlqzzyjbjzzbpdccmhjgxdqdgdlzq\0fgpsytsdyfwwdjzhysxyycjcyhzwpbygxrylybhkjksfxtjjmmckhlltnyymsyxyzpdjjycdycwmdjjkqyrhllqxpsgtlwycljscbxjyzfnmlrgjjtyzbsyzmsjyjhgfzqmsyxrszcwtlrtqzsstkxgqggsptgcdnjsgcqcqhmxggztqydjkzdlbzsxjlhrqgggthqscpyhjhhgnygkggcmjdzllcclxqsftgzslllmlcskccbljzzszmmnytpzsxqhjcjyqxyexzqzcpshgzzysxcdfgmwqrllqxrfztlystctmjcsjjthjnxtnrztzfqrhqgllgcxszzjdjlxcytsjtlnyxhszxcgjzyqpylfhdjsbpcczgjjjqzjqdybssllcmyttmqtbhjqnnygjynqyqmzgcjkpdcgmyzhqllsllclmholzgdylfzsljcqzlylzcjeshnyllqxgjxlyjyyyxnbcljsswcqqcjyllcldqyllzllbnylgqchxyyqoxccqkyjxxhyklksxaqqccqkkkkcsgyxxyqxygwtjohthxpxxxxslcyeychzzcbwqbbwjqzscszsslzylgdesjzwmymcytsdsxxscjpqqsqylyfzychdjdzywcbtjsycjkcyddjlbdjjsodzyqysqkyxdhhgqjyohdyxwgmmmajdybbbppbcmhcbljzsmtxerxjmhqdstpjdcbssmsssthjtslmmtrcplzszmlqdsdmjmqpnqdxcfynnfsdqqyxhyaykqyddlqyyysszbydslntfgtzqbzmchdhczcwfdxtmqqsphqwwxsrgjcwtjtzzqmgwjjrjhttjbbgwzfxjhnqfxxqywyyhyscdydhhqmnmtmmchbszppzzgpmzfollcfwhmmsjzttdhlmyffytzzgzyskjjxqyjzqbhmbzclyghgfmshpcfzsnclpbqsnjyzslxjfpmtyjygbxlldlxpzjypjyhhzcywhjylsjexfsszywxkzjlladyslymqjpwxxhxsktqjezrpxxzghmhwqpwqlyjjqjjzszcfhjlchhnxjlqwzjhbmzyxbdhhypylhlhlgfwlcfyytlhjjcjmscpxstkpnhjxsntyxxtestjctlsslstdlllwwyhdhrjzsfgxssyczykwhtdhwjslhtzdqdjzxxqggyltzphcsqfzlnjtclzpfstpdynylgmjllycqhynsbchylhqyqtmzybbywrfqykjsyslzdyjmpxyyssrhzjnyqtqdfzbwwdwwrxcwhgyhxmkmyyyhmsmzhngcepmlqqmtcwctmhpxjpjjhfxyyzsjzhtybmstsyjdtqqqytlhynbyqzlcxcnzwsmylkfjxlwgbypjytysylymzcktdwlgsmzsylmpwlzwxwqzssazsyxyrhssntsrapccpwcmgdhhqzdzxfjhgzttsbjhgyzlzysmyclllybtyxhbbzjkssdmalhhycfygmqypjycqxjllljgclzgqlycjcctotyxmtmshllwcgfxymzmklpszzcxhhjyslctyjcyhxsgyxckxlzwpyjpdhjwpjpwsqqxlxxdhmrslzcyzwttcxkystzshbsccstplwsscjchjlcgcjssphylhfhhxjsxallnylmzdhzxylsxlwzykcldyahzcmgdyspjtqjzlngjpsjshctsdszlblmssmnyymjqbjhrcwtyydchqljapzwbgqybkfcmjwlzllyylszydwhxpsbcmljpscgbhxlqhyrljxyswxhxzlldfhlslymjlzyflyjycdrjlfsyzfsllcqyqfgjyhyszlylmstdjcyhbzllnwlxxygyyhhmgdhxxhhlzzjzxczzzcyqzfnjwpylcpkpyypmclqkdgxzggwqbdxzzkzfbxxlzxjtpjpttbytszzdwslchzhsltjxhqlhyxxxywzyswtmzkhlxzxzpyhgchkjfsyh\0tjrlxfjxptztwhplyxfcrhxshhkjxxyhzjdxjwylhyhmjtbflkhtxcwhcfwjzfpqrxqxcyyyjygrpxgscsxngqchkzdxhflxxhjjbyzwtqxxncyjjymswyjqrmhxzwfqsylzjzgbhynshbgttcsebhxxwxyhhxyxxsqyxmlywrgyqlxbbcljsylfcytjzyhyzawlhorjmksczjxxxyxchcytryxqjddsjfslyltsffyxlmtyjmzjyyyxltzcsxqzlhzxlwyxzhdnlxxhxjcdyhlbrlmbrllaxksllljlyxxlycrylcjcgqcmtlzllcyzzpzpcyawhjjfybdyyzsepckzdqyqpbpcjpdcyzbdbbcyydycnnpjmtmlrmfmmgwygbsjgyksmdqqqztxmkqwgxllpjgtbqcdjjjfpkjkcxbljmswmdtqjxldlppbxcwkcqqbfqjczagzgmykphyyfzykndkzmbpjyxpxthlfpnyygxjdbkxnhhjhzjxstrstldxskzysybmxjlxyslbzyslhxjpfxbqnbylljqkygzmcyzzymccsl\0lhzgwfwyxzmwcxtynhjhbyymcysbmhysmhdyshqyzchmjjmzcaahcfjbbhplxtylsxsdjgjdhkxxtxxnbhnmlngsltxmrhnlxqjxmzllyswqgdlbjhdcgjyqyymhwfmjybbbyjmjwjmdpwhxqldyapdfxxbcgjspckrssyzjmslbzzjfljjjlgxzgyxyxlszqyxbexyxhgcxbpldyhwecdwwcjmbtxchxyqxllxflyxlljlssfwdbzcmyjclmsytczbchqekcqbwlcgydblqppqzqfjqdjhymmcxtxdrmjwrhxcjzclqxdyynhyyhrslsrsywwzjymtltllgtqcjzyabtckzcjyccqljzqxalmzyyyzlwdxzxqdlljshgpjfjljhjabcqzdjgthhsstcyjlbswzlxjxrwgldlzrlzqtgsllllzlymxqgdzhgbdbhzpbrlw\0x\0bpfdwo\0\0\0hlypc\0jcc\0dwbzpbzz\0cyqxldomzblzwpdwyygdstthcsqsccrsssyslfybbntyjsydfndpthtzzmbbmxlcmyffgtjjqwftmdpjwdnlbzcmmczgbdzlqlfyfhssmjylsdchdzjwjcctljcldtljjcpddpjdssdynndbjlggjzxsxnlycybjjqycbylzcfzppgkcxzdzfztjjfgsjxzbnzyjqttyjwhtyczhymdjxttmpxsplzcdwslshxybzgtfmmcjtacbbmgdkwycyzcdszzyhflyctygwhkjyylsjcxgywjcbllcsnddbtzbsclyzczzssqdllmqyyhfllqllxfdyhabxggnywyypllsdldllbjcyxjzmlhljdxyyqytdlllbbgbfdfbbbjzzmdpjhgclgmjjpgaehhbwcqxaxhhhzchxyphjaxhlphjpgpzjqcqzgjjzzgzdmqyybdzphyhybwhazyjhykfgdpfqsdlzmljxjpgalxzdaglmdgxmmzqytxdxxpfdmmssympfmdmmkxksyzyshdzkjsysmmzzzmsydnzzczxbplstmddnmxckjmztyymzmzzmsqhhdccjemxxkljstgwlsqlyjzllsjssdbpmhnlyjczyhmxxhhzcjmdhxtkgrmxfwmcgmwkdcksxqmmmfzzydkmsclcmpcgmwspxqpzdsslcjkyxtwlgjyahzjgzqwcsnxyhmmpmlkjxmhlmlgmxctkzmjjyszjsyszhsyjzjcdajzybsdqjzgwzkgxfkdmsdjlfmehkzqkjpeypzyszcdwyjffmzjylttdzzefmzlbnpplplpbpszalltylkckqzkgenqlhagyxydpxlgsxqqwq\0kxqclhyxxmlyccwlymqysky\0hlcjnszkpyzkcqzqljbdhdjhlasqlbydwqlwdnbqcryddztjybkbwszdxdtnpjdtctqdfxqqmgnseclstbhpwslctxxlpwydzklzygzcqapllkccylbqmqczqcljslqzdjxldthpjqdljjxzqdjyzhkzljcyqdyjppypeakjyrmpcbymcxkllzllfqpylllmbsgjcysslrsysqtmxyxqqzbdzrysyztffbzzsmzqhzssccmlyxwtpzgxzjgzgsjsgkddhtqggzllbjdzlcbchyxyzhzfyxxyzymsdbzzyjgtsmtfxqyxjssdgslnmdlrytzlryylxqhtxsrtzcgzxbnqqzfhykmzjbzymkbpnlyzpblmcnqyzzdsjzhjctshhyzzjrdyzhnfxglfxslkgjtctssyllgzrzbbjzzklpkbczyslxyxbjfpnjzzxcdwxzyjxzzdjjgggrsrjkmsmzjlsjywqs\0yhqjsxpjztzlsnshrnypjtwchklbsrzlcxwjqxqkysjycztlqzybbybwkjqdwwyzcytjcjxckcwdkkzhsgkdzxwwyyjqyytcytdjlxwkcckklcclzcqqdzlqlcsfqchqhsfsmqzzllbjjzbsjhtsjdysjqjpdlzcdcwjkjzzlpycgmzwdjjbsjqzsyzyhhxcbbjydssddzncglqmbtsfcbfdzdlznfgfjgfsmptjqlmblgqcyyxbqkdjjqsrfkztjdhczklbsdzcfytplljgjhtxzcsszzxstcygkgckgyoqxjplzpbbgtgyjzgczjszlbjlsjfzgkqqjcgyczpzqtldxrjxbsxxpzxhszyclwdxjjhxmfczpfzhqhqmqgkylyhtycgfrzgnqxcgpdlbzcsczqlljblhbdcypzzppdymtzsgyhckcpzjgslclnscdsldzxbmsdlddfjmkdjdhslzxlszqpqpgjllybdszgqlbzlslkyyhzttncjyqtzzfszqztlljtyyllqllqyzqlbdzlslyyzymdfszsnhlxznczqzbbwskrfbcyzmthblgjpycnzcstlxshtzcyzlzblfeqhlxflcjlyljqcbzlzjghsstbrmhxzhjzclxfnbgxgtqjcztmsfzkjmssnxljkbhszxntnlzdntlmsjxgzjgjczxyhyhwrwwqnztnfjscpzshzjfyrdjsfscjzhjfzqzchzlxfxsbzqlzsgyfttdcszxzjbqmszkjrhxjzcgbjkhcggtjkjqglxbxfgtrtylxjxgdtsjxhjzjjcwzlcqsbtxhqgxtxxhxftsdkfjhzyjfjxrzcdlljcqsqqzjwqxswqtwgwbzcgcllqzbclmqjtzgzxzxljfrmyzflxyszxxjkxrmjdzdmmyxbsqbhgzmwfwtgmxlzbyytgzyccdxyzxswg\0yjyznbgpzjcqsyxcxrtfyzgrhztxszzthcbfclsyxzlzqmzlmplmxzjssflbysmyqsxjzxrxsqzzzssljflczjrcrxhhzxqwdshxsjjhqcxjbdynsysxjbqlpxzzpymlxzkyxlxcjlcycrxzzlldlllsjyhzxhyjwkjrwyhcpsgnrzlfzwfzznsxgxflzsxzzzbfcsyjdbrjkrdhhgxjljjtgxjxxstjtjxlyxqfcsgswmsbctlqzzwlzzkxjmltmjwhsddbxgzhdlbmyjfrzfsgclyjbpmlysmsxlszjqqhjzfxgfqfqbpxzgyyqxgztcqwyltlgwwwwhwlfsfgzjmgmgbgtjfsyzzgzyzaflsspmlbflcwbjzcljjmzlpjjlymqdmylyfbgygqzmlyzdxqyxrqqqhsxyyqqygjtyxfsfsllgnqcyhycwfhcccfxbylypllzqxxxxxkqhhxshjzcfdsczjxcpzwhhhhhapylhalpqafyhxdyllkmzqgggddesrenzltzgchyppcsqjjhclljtolnjpzljlhymheydydsqycddhgzpndzclzywllznteytgxlhslpjjbdgwxpcdntjcklkclwkllcasstknzdnqnttlyyzssysszzryljqkcgbhhcrxrzydgrgcwcgzhffbppjfzynakrgywyqpqxxfkjtszzxswzddfbbqtbgtffznpzfpzxzpjszbmqhqcyxyldkljnypkygggdcjxxeahpnzgztzcmxcxmmjxnkszqnmnlwbwwxjjrhclstmcsjdzcxxtpcnpdtnnpglllzcjlspblpgjcdtnjnlyyrszffjfqwdpgzdwmrzcclodaxnssnyzrestyjwjyjdbcfxnmwttbqlwstszgybljpxglboclgpcbjftmxzljylzxcltpnclckxtfzjswcrxsfyszdkntlbyjcyjllstgqcbxnwzxbxklylhzlqzlnzcqwgzlgzjncjgcmnzzgjdzxtzjxycyycxxjyyxjjxsssjstssttppghtcsxwzdcsyfptfbchfbblzjclzzdbxgcxlqpxkfzflsyltywbmnjhskbmddbcysccldxycddqlyjjhmqllcsgljjsyfpyycayldjantqjpwycmmgqyysxdhqmzhszxpftwwzqswqrfkjlxjqqyfbrxjhlfwjgzyqacmyfrhccybyqwlpexcczsdyrlttdmqlykmbbgmyyjprkznpbsxyxbhyzdjdnghpmfsgbwfzmfqmmbzmzzcjjlcnyxyqgmlrygqccyhzlwjgcjchgmcjjfyzzjhycfrrcmtzqzxhfqgdjxccjeaqcrjyhpljlszdjrbcqhqdzrhylyqjsymhzydwldfryhbbydtssccwbxglpzmlzztqsscpjmmxjcsjytycwhycjwynsxlpemwjnmkllswtxhyyy\0cmmcwjdqdjzglljwjnkhpzggflccsczmcbltbhbqjxqdjpdjqtghglfqawbzyzjltstdhqhctcbchflqmpwdshyytqwcnztjtlbypbpdyyyxsqkxwyyflxxncwcsybmaelykkjmzzzbrxyaqjfljpfhhhxtzzxsgqqmhspgdzqwbwpjhzjdyjcqwzkthxsqlzyymysdzgrxckkhjlwpysyscsyzlrmlqsyljxbcxtlhdqzpcycykpppnsxfyzjjrcemhszmsxlxglrwgcstlrsxbygbzgztcpldjlslylymdtmtzpalcxpxjcjwtcyyzlblxbzlqmyljpghdslssdmhmbdczsxwhamlczcpjmcnhjyjnsygchskqmzzqdllkablwjqsfmocdxjrrlyqzhjmybyqlrhetfjzfrfksryxfjdwdsxxswsqjyslyxwjhsnlxyyxhbhawhhjcxwmyljcsqlkydttxbzsxfdxgxsjkhsxxybssxdpynzwrptjzczenygcxqfjykjbdmljcmqqxloxslyxxlylljdzbtymhbfsttqqwlhogyblscalzxqlhtwrrqhlstmypyxjjxmqsjpnbryxyjllyqylthylqyfmlgljdmllhfzwkzhljmlhljklj\0tlqxylmbhhlnlsxqchxcfxxlhyhjjgbyzzkbxscqdjqdsxjzsygzhhmgsxcsymxfebcqwwrbpyyjqtyqcyjhqqzyhmwffhgzfrjfcdbxndqyzpcykhjlfrzgpbxzdbbgzqstlgdtylcqmgchhmfywlzyxkjlypjhsywmqqgqzmlzjnsqxjqsyjtcbehsxfssfxzwfllbcyyjdytdthwzzfjmqqyjlmqsxlldttkhhybfpwdyysqqrnqwlgwdebdwcyygcdlkjxtmxmyjsxhybrwfymwfrxyymxysctzzdfykmldhqdlwyqnlcryjblpsxcxywlsbrrjwxhqybhtydnhhgmmywytzcsqmdssccdalwztcpqpyjllqzyjswxwzzmmglmxclmxczmxmzsqtzppjqblpgxjzhbljjhycjsnxwcxsccdlxsyjdcqcxslqyclzxlzzxmxqrjmhrhzjphmfljlmlclqnldxzlllfypngjysxcqqdcmqjzzxhnpnxzmekmxxykyqlxsxtxjxyhwdcwdzhqyybgybcyscfgfsjnzdrzzjzxrzrqjjymcanhrjtldbpyzbstjhxxzypfdwfgzzrpymtngxzqbyxmbbfcckrpjjbjegrzgyclkhzdxkknsjkcljspjyyzlqqjybzssqlllkjbcbktylccddblsppfylgydtzjyqggkqttfcxbdkdxxhybbfytyhbclpdytgdhryrnjsbtcsnyjqhklllzslydxxwbcjqsbxbfjzjcjdzfbxxbrmlazgcsnclbjdstblfrz\0swsbxbcllxxlzdjzsjpylyxyyfqf\0fbhjjjgbygjpmmmpssczjmtlyzjxswxtyledqpjmygqzjgdjlqjwjqllsdgjgygmscljjxdtygjqjqjcjzcjgdzdshqgsjggcjhqxsnjjzzbxhsgzxcxyljxyxyydfqqjhjfxdhctxjdrxysqtjxyefyyssyxjxncyzxfxcsyszxyyschshxzzzgzzzgfjdldylnpzgyjyztyqzpbxqbdztzczyxxyhhscxshcggqhjhgxwsctmzmlhyxgebdylzkkwytjzrclekestdbcykqqsayxcjxwwgsbhjszydhcsjkqcxswxfctynydpzcczjqtzwjqdzzzqzljchlsbhbydxpsxshhezdxfptjqyzzxhyaxncfzyyhxgnxmywxtzsjbkhhgymxmxqcxtsbcqsjyxhtyylybcqlmmszmjzjllcogxzaajzyhjmchhcxzsxzdznleyjjzjbhzwzzsqtjpsxztdsxjjjznyazphhyysrrqdthzhayjyjhdzjzlswclybzyecwcycrylcxnhzydzydyjdfrjjhtrsqtxyxjrjhojynxelxsfsfjzghpzsxzszdzcqzbyyklsgsjhczshdgqgxyzgxchxzjwyqwgyhksseqzzndzfkwysstclzstsymcdhjxxyweyxczaydmpxmdsxybsqmjmzjmtzqlpjyqzcgqhxjhhhxxhlhdldjqcldwbsxfzzyyschtytyjbhecxhjkgjfxbhyzjfxhwhbdzfyzbcapnpgnydmsxhkmmmamlnbyjtmpxyjmcthjbzyfcgdyhwphftgzzezsbzegpbmdskftycmhbllhgpzjxzjgzjyjzsbbqsczzlzccstpgxmjsfdcczjzdjxcybzlfcjsazfgszlybcwzzbyzdzypswyjgxzbdsysxlgzbzfygczxbzhzftpbgzgejbstgkdmfhyzzjhzllzzgjqzlsfdjsscbzgpdlfzfzszyzyzsygcxsntxchczxtzzljfzgqsqyxzjqccccdjcdxzjyqjqcgxztdlgscxzsyjjqtcclqdqztqchqqjzyezzzpbkkdgfcjfztypqyqttyjlmbdktjcpqzjdzfpjsbnjlgyjdxjdzqkzgqkxdlbzjtcjdqbxdjjjstcjnxbxcmslyjcqmtjjwwcjjnjnlllhjcwqtbzqyczczpzzdzyddcyzdzccjgtjfcdprntctjdcqtqndtjnplzbcllctdsxkjzqdpzlbznbtjdcxfczdbccjjltqqpldcgztbbzjcqdcjwynllzlzccdwllxwzlxrxntqjczxkjlsgdfqtddglrlajjtklymkqlldzytdyyjygjwyxdxfrskstcdenqmrkqzhhqkdldazfkypbggpzrebzzykyqspegjjglkqzzzslysywyzwfqznlzhlzhwcgkypqgnpgblplrrjyxcccgyhsfzfwfzywtgzxyljczwhxzjzblfflgskhyjdeyjhlpllllcygxdrzelrhgklzzyhzlyqszzjzqljzflnbhgwlczcfjwspyxnlzlxgccpzbllcxbbbbxbbcbbcrnnzccyrbdsyldcgqyyqxygmqzwtzydyjhyfwdehzdjywlccctzyjjcdedpzdztsy\0jhdymbjnyjzlxtsstphndjxxbyxqtzqddtjtdyztgwscszqflshlglbczbhdlyzjyckwtydylbnydsdsycctyszyyebgexhqddwnygyclxtdcystqmygzasccszzddlcclzrqxyyeljsbymxshztembbllyyllytdqyshymrqxkfkbfxnxsbychxbwjyhtqbpbsbwdzylkgzskyghxzjhhxjxgnljkzlyycdclfwfghljgjybxblybxqpqgztzplncybxdjyqydymrbesjyyhkxxstmxrczzywxyhybmcflyzhqyzmqxdbxbzwzmslpdmyckfmzklzcyqyczlhxfzlydqzpzygyjyzmdxdzfyfyttqtchgsfczmlccytzxjcytjmkslpzhysnwllytpzctzzcktxdhxxtqcypksmqccyyazhtjpcylzlyjbjxtpnyljyynrxcylmmnxjsmybcsysslzylljjgyldzdpqhfzzblfndsqkczfyhhgqmrdsxycstxnqqrpyjbfcxdyqfbnxejdgyqbsrcnfyyqpghyjdyzxgrhtkyleqdzntsmgklbsgbpyszbydjzsstjzstxzbhbscsbzczptqfzmqflypybbjgszmxxdjmtsyskkbjtxhjcegbsmhyjzcxtmljyxrzzqscxxqptzhmkdxxxjcljprmyygadyskqlsadhrskqxzxztcxhztlmlwxybwsyctbhjhjfcwzsjwwtkzlxqshlyczjxemplprcgltbzztlzjcyjgdtslklpllqpjmzpapxyzlaktkdnczzbncctdqqzjyjgmctxldgcszlmlhbglkfbnwzhdxphlfmkyclgxdtwzfrjejctzhydxykshwfzcqshknmqqhtchymjdjskhxzjzbzzxympajqmcdbxlsklyynwrtsqgscbpdbsgzwyhtlkssswgzzlyytnxjgmjszsxfwnlsoztxgxlsammlbwldqcylakqcqstmycfjbslxclzjclxxksbzqzlhjphqplsxscgslnhpsfqqxtxjjzlqldxzjjzdyydjnzptfcdskjfsljhylzqjzlbthydgdjfdbyazxdzhzjnhhqbygnxjjqczmlljzkspldsclbblxklelxjlbjycxjxgcnlcqplzlznjtzljgyzdzpltqcssfdmnycxgbtjdcznbgbqyqjwgkfhtnbyqzqgbkpbbyzmtjdytblsqmbsxtbnpdxklemyycjynzdtldykzzxtdxhqshygmzsjycctayrzlpwltlkxslzcggexclfxlkjrtlqjaqzncmbqdkkcxglczjzxjhptdjjmzqykqsecqzdshhadmlzfmmzbgntjnnlhbyjbrbtmlbyjdzxltjlpldlpcqdhlhzlycblcxccjadjlmcmmsshmybhbskkbhrsxxjmxsdznzpxlbbrhgghfchgmsklltsjyycqlcskywyehywhbhqywbawykqldq\0tntkhqcgdqktgpkxhcpdhtwtmssyhbwcrwxhjmkmzngwtmlkfghkjyldyycxwhyeclqhkqhttqkhffldxqwytyydesbpkyrzpjfyyzjceqdzzylattbbfjllcxdlmjsdxegygsjqxcwbxsszpdyzcxdnyxpfzqdlyjccpltxlsxyzyrxcyyydylwwndsahjsygyhgywwaxtjzdaxysrltdpssyxfnejdxyzhlxlllzhzsjnyqyqjxyjghzgjcyjchzlycdshhsgczyjgcllnyzcjyyxnfsmwfpylcyllabwddhwdxjmcxztzpmlqzhsfhzynstlldywlslxhymmylmbwwkyxyadtxylldjpybpwfxjmmmllhafdllaflbhhhbqqltzjcqjjdjtffkmmmpymhygdcqrddwrqjxnbysnmzdbxytbjhpybygtjxaahgqdqtmbstqjkbtspkjlxrbeqqhqmjjbdjwtgtbxpgbktlgqxjjjcdhxqdwjlwrfmqgwqhckryswgbtgygbwsdwdwrfhwytjjxxxjyzyslphyypayxhydqqxshxyxeskqhywbdddpplcjlhqeewjksyykdyplfjthkjltcyjhhjttbltzzcdlthqkcjqysteeywkyzyxxyysddjkllpwmcyhqgxyhcrmbxpllnqydqhxsxxwgdqbshyllpjjjthyjkyphthyyktyezyenmdshlcrpqfbgfxzbsbtlgxxjbswyysksflxlpplbbblbsfxfyzbsjssylpbbffffsscjdstzsxtryycyffsyzyzbjtbctsbsdhrtjhbytcxyjeylxcbnebjdsysyhgsjcbxbydfzwgenyhhthjhaxfwgcstbgxklstywmtmbyxjskzsxdyjrcytwxzfhmymcxlznsdjtttxrycfyjsbsdyerxhgjxbbdeynjghxgckgscymblxjmsznskgxfbnbbthfjaafxyxfpxmyfhdttcxzzpxrsywzdlybbktyqwqjpzypzjznjpzjlztfysbttslmptzrtdxqsjehbzylzdhljsqmlhtxtjecxslzzspktlzkqqyfsygywpcpqfhqhytqxzkrsgtgsqczlptxcdyyzssqzslxlzmacpcqbzyxhbsxlzdltcdjtylzjyytpzylltxjsjxhlbmytxcqrblzssfjzztnjydxmyjhlhpblcyxqjqqkzzscpzkswalqsplcczjsxgwwwygyatjbbctdkhxhkgtgpbkqyslbxbbckbmllxdzstbklggqkqlsbkkdfxrmdkbftpzfrtbbmfeeqgxkjpzsstlbztpszqzsjthljqlzbpmsmmsxlqqnhknblrddnhxdkddjcyygyfxgzlgsygmjqgkhbpmxyxlytqwlwgcpbmjxcyzydrjbhtdjyejshtmjsbyplwhlzffnypmhxqhpltbqpfbjwjdbygpnxtbfzjgsdctjshxeawzzylltyybwjkgxghlfkxtjtmszsqynzggswqsphtlsskmclzxyszqqxncjdqgzdlfnykljcjllzlmzznhydsshthxzlzjbbhqzwwycrdhlyqqjbeyfsjxthsrxwjhwpslmssgzttyeyqqwrslalhmjtqjsmxqbjjzjxzyzkxbyqxbjxshzssfglxyxzxfghkzszggylclsarjxhslllmzxelglxydjytlfbhbpnlyzfbbhptgjkwetzhkjjxzxxglljlstgshjjyqlqzfkcgnndjsszfdbctwwseqfhqjbsaqtgypjlbxbmmywxjslzhglzgnyfljbyfdjfrgsfmbyzhqfbwjsyfyjjphzbyyzffwodjrlmftmlbzgycqxcdjygzyyyydytydwegazyhxjlzyyhlrmgrjxzclhneljjthtbwjybjjbxjjtjteekhwslzplpsfazpqqbdlqjjtyyqlyzkdksqjyyjzldqcgjqyzjsycmraqthtejmfctyhypkmhycwjdcfhyyxwshctxrljgjshccyyyjltkttytmxgtcjtzayyoczlylbszywjytsjyhbyshfjlygjxxtmzyyltxxypzlxyjzyzyypnhmymdyylblhlsyygqllnjjymsoycbzgdlyxylcqyxtszegxhzglhwbljheyxtwqmakbpqcgyshhehqcmwyywljyjhyyzlljjylhzyhmgsljljxcjjyclycjbcpzjzjmmylcjlnqljjjlxxjmlszljqlycmmhcfmmfpqqmfxlqmcffqmmmmhmz\0fhhjgtthhkhslnchhyqdxtmmqdcydyxyqmyqylddcyyydazdcymdydlzfffmmycqcwzzmabtbyctdmndzggdftypcgcyttssffwbdtzqssystwjjhjytsxxylbyqhwwhxezxwznnqzjzjjqjccchyyxbzxzcyjtllcqxynjycyycynzzqyyyewyczdcjycchyjlbtzyycqwlpgpyllgkdldlgkgqbgychjx\0";var oo=19968+we.length-1,so=/[\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\u{20000}-\u{2fa1f}]/u;var ro=/^[a-z0-9]+$/,io=/[a-z0-9]/,pn=/\s+/g,un=/\s+/;function Zt(t){if(!t)return"";let e="";for(let n=0;n<t.length;n+=1){let o=t.codePointAt(n);if(o===void 0)break;if(o>65535&&(n+=1),o>=19968&&o<=oo){let s=we[o-19968];s&&s!=="\0"&&(e+=s);continue}o>=65&&o<=90?e+=String.fromCharCode(o+32):(o>=97&&o<=122||o>=48&&o<=57)&&(e+=String.fromCharCode(o))}return e}function lo(t,e){let n=t.trim();if(!n)return"";let o=n.split(un);return e?o.map(s=>{let r=s.toLowerCase();return Object.prototype.hasOwnProperty.call(e,r)?e[r]??s:s}).join(" "):o.join(" ")}function ke(t,e,n){let o=lo(e,n);if(!o)return!0;let s,r,b,i=()=>s??=t.toLowerCase(),y=()=>r??=i().replace(pn,""),j=()=>b??=Zt(t);for(let l of o.split(un)){if(!l)continue;let M=l.toLowerCase(),z=M.replace(pn,"");if(y().includes(z))continue;let I=ro.test(M),C=so.test(l);if(!(I&&j().includes(M))){if(C&&!I&&io.test(M)){let h=Zt(M);if(h&&j().includes(h))continue}return!1}}return!0}async function B(t){let e=await chrome.runtime.sendMessage(t);if(e&&typeof e=="object"&&e.ok===!1)throw new Error(e.error??"\u64CD\u4F5C\u5931\u8D25");return e}function mn(t){let e=null,n=!1,o=!1,s=null,r=null;function b(){r!==null&&(window.clearInterval(r),r=null)}function i(){b(),!(typeof window<"u"&&window.__DA_ANDROID__)&&(r=window.setInterval(()=>{try{e?.postMessage({action:"ping"})}catch{}},2e4))}function y(){if(!n){try{e=chrome.runtime.connect({name:"task-watch"})}catch{j();return}e.onMessage.addListener(l=>{l?.type==="task"&&l.task?t.onTask(l.task):l?.type==="batch"&&l.batch&&t.onBatch(l.batch)}),e.onDisconnect.addListener(()=>{chrome.runtime.lastError,e=null,b(),!n&&j()});try{e.postMessage({action:"watch",topicId:t.topicId,groupId:t.groupId})}catch{}i(),o&&t.onReconnect?.(),o=!0}}function j(){n||s!==null||(s=window.setTimeout(()=>{s=null,y()},1500))}return y(),{close:()=>{n=!0,b(),s!==null&&window.clearTimeout(s);try{e?.disconnect()}catch{}e=null},rewatch:l=>{t.topicId=l.topicId,t.groupId=l.groupId;try{e?.postMessage({action:"watch",topicId:l.topicId,groupId:l.groupId})}catch{}}}}function gn(t){return t?t.state==="queued"||t.state==="running"||t.state==="paused":!1}async function Nt(t){try{let n=(await B({type:"history:get",topicId:t})).entry;return n?{result:n.result,stats:n.stats,citations:n.citations??[],aliases:n.aliases??{groups:[]},topLiked:n.topLiked??[],title:n.title,url:n.url,total:n.total,lastCommentId:"",incremental:{isIncremental:!1,added:0,note:"\u5386\u53F2\u8BB0\u5F55"},mode:{mode:n.result.mode,reason:"\u5386\u53F2\u8BB0\u5F55"},warnings:n.warnings??[],calls:n.calls??0,tokens:n.tokens??{prompt:0,completion:0},analyzedAt:n.analyzedAt,postDate:n.postDate,note:n.note,followups:n.followups??[],hiddenTopics:n.hiddenTopics??[],provider:n.provider}:null}catch{return null}}var co={chat:"\u95F2\u804A",event:"\u4E8B\u4EF6",mixed:"\u6DF7\u5408"},hn={zj:"\u5F20\u6770",zs:"\u5468\u6DF1",ych:"\u6F14\u5531\u4F1A",yz:"\u97F3\u7EFC",lj:"\u6D6A\u59D0",pg:"\u62AB\u54E5",gs:"\u6B4C\u624B"};function po(t){if(!t)return"";let e=new Date(t),n=o=>String(o).padStart(2,"0");return`${e.getFullYear()}-${n(e.getMonth()+1)}-${n(e.getDate())} ${n(e.getHours())}:${n(e.getMinutes())}`}function uo(t){if(!t)return"";let e=new Date(t);return`${e.getMonth()+1}/${e.getDate()} ${String(e.getHours()).padStart(2,"0")}:${String(e.getMinutes()).padStart(2,"0")}`}function mo(t){return t.split(/[：:]/)[0]?.trim()??""}function yn(t,e,n){let o=new Blob([e],{type:n}),s=URL.createObjectURL(o),r=document.createElement("a");r.href=s,r.download=t,document.body.appendChild(r),r.click(),r.remove(),URL.revokeObjectURL(s)}var go={total:0,declaredTotal:0,topicCommentsCount:0,authors:0,topSpeakers:[],top5Share:0,startAt:"",endAt:"",spanHours:0,avgIntervalMinutes:0,charsTotal:0,avgChars:0,medianChars:0,shortCount:0,repeatCount:0,noiseCount:0,questionCount:0,linkCount:0,photoComments:0,foldedCount:0,likesSum:0,withLikes:0,maxLikes:0,p50Likes:0,p90Likes:0,zeroLikeRate:0,ipDistribution:[],heat:[]};function ho(t){return{...go,...t??{}}}function fn(t){let e=document.createElement("div");e.className="da-drawer-backdrop",e.innerHTML=`<section class="da-drawer" role="dialog" aria-label="\u5386\u53F2\u8BB0\u5F55">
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
  </section>`,(t.container??t.shadow).appendChild(e),et("history",!0,T);let n=e.querySelector('[data-role="body"]'),o=e.querySelector('[data-role="sub"]'),s=e.querySelector('[data-role="title"]'),r=e.querySelector('[data-role="search"]'),b=e.querySelector('[data-role="actions"]'),i="history",y=[],j=[],l="",M=50,z=new Set,I=new WeakMap,C="",h=null;function T(){et("history",!1),e.remove(),t.shadow.removeEventListener("keydown",D,!0)}function D(f){f.key==="Escape"&&(f.stopPropagation(),T())}t.shadow.addEventListener("keydown",D,!0);function N(f){let v=I.get(f);if(v!==void 0)return v;let O=[f.title,f.headline,f.groupName,...f.topEntities,...f.hotComments,...f.highlights,Zt(f.title)].join(" ");return I.set(f,O),O}function F(f){return`<button class="da-mini primary" data-act="open" data-id="${p(f)}">\u67E5\u770B</button>
        ${C===f?`<button class="da-mini soft-warn" data-act="delete-confirm" data-id="${p(f)}">\u786E\u8BA4\u5220\u9664</button>
               <button class="da-mini" data-act="delete-cancel" data-id="${p(f)}">\u53D6\u6D88</button>`:`<button class="da-mini" data-act="delete" data-id="${p(f)}">\u5220\u9664</button>`}`}function J(f){if(!n||!f)return null;for(let v of Array.from(n.querySelectorAll(".da-history-row[data-row-id]")))if(v.dataset.rowId===f)return v;return null}function K(f){let O=J(f)?.querySelector(".da-lex-actions");O&&(O.innerHTML=F(f))}function k(f){o&&(o.textContent=l?`\u5339\u914D ${f} / ${y.length} \u6761 \xB7 \u652F\u6301\u62FC\u97F3\u7F29\u5199`:`\u5171 ${y.length} \u6761 \xB7 \u52FE\u9009\u540E\u53EF\u6279\u91CF\u5BFC\u51FA`)}function S(f){let v=f.topEntities.map(mo).filter(Boolean).slice(0,5).map(nt=>`<i class="da-badge">${p(nt)}</i>`).join(""),O=f.topicId===t.currentTopicId,W=Date.now()-f.analyzedAt<36e5,R=z.has(f.topicId)?"checked":"";return`<div class="da-history-row" data-row-id="${p(f.topicId)}" data-search="${p(N(f))}">
      <input type="checkbox" class="da-check" data-act="pick" data-id="${p(f.topicId)}" ${R} />
      <div class="da-lex-main">
        <div class="da-lex-name">${p(f.title||f.topicId)}
          <i class="da-badge ai">${co[f.mode]??f.mode}</i>
          ${W?'<i class="da-badge manual">\u65B0</i>':""}
          ${O?'<i class="da-badge">\u5F53\u524D\u9875</i>':""}
        </div>
        <div class="da-muted" style="font-size:12px">
          ${f.postDate?`\u5E16\u5B50 ${p(f.postDate.slice(0,10))} \xB7 `:""}\u5206\u6790\u4E8E ${p(po(f.analyzedAt))} \xB7 ${f.total} \u5C42 \xB7 ${f.topicCount} \u4E2A\u8BDD\u9898
        </div>
        <div class="da-topic-desc" style="font-size:12px">${p(f.headline||"")}</div>
        ${v?`<div style="margin-top:4px">${v}</div>`:""}
      </div>
      <div class="da-lex-actions">${F(f.topicId)}</div>
    </div>`}function A(){let f=C;C="",h!==null&&(window.clearTimeout(h),h=null),f&&K(f)}function x(f){A(),C=f,K(f),h=window.setTimeout(()=>{C="",h=null,K(f)},3e3)}function c(f,v){let O=document.createElement("div");O.className="da-undo-toast",O.innerHTML=`<span>${p(f)}</span><button class="da-mini" data-act="undo">\u64A4\u9500</button>`;let W=window.setTimeout(()=>O.remove(),5e3);O.querySelector('[data-act="undo"]')?.addEventListener("click",()=>{window.clearTimeout(W),O.remove(),v()}),e.appendChild(O)}function g(){if(!n)return;let f=y.filter(W=>l?ke(N(W),l,hn):!0),v=l?f:f.slice(0,M),O=!l&&f.length>v.length;n.innerHTML=y.length===0?'<div class="da-muted">\u8FD8\u6CA1\u6709\u5386\u53F2\u8BB0\u5F55\u3002\u5206\u6790\u8FC7\u7684\u5E16\u5B50\u4F1A\u81EA\u52A8\u5B58\u5728\u8FD9\u91CC\u3002</div>':f.length===0?`<div class="da-muted">\u672A\u627E\u5230\u5339\u914D\u8BB0\u5F55${l?`\uFF1A\u300C${p(l)}\u300D`:""}</div>`:`${v.map(S).join("")}${O?`<div style="text-align:center;padding:8px 0"><button class="da-mini" data-act="show-all">\u663E\u793A\u5168\u90E8 ${f.length} \u6761\uFF08\u5F53\u524D ${v.length} \u6761\uFF09</button></div>`:""}`,k(f.length)}async function q(){if(n){n.innerHTML='<div class="da-muted">\u8BFB\u53D6\u4E2D\u2026</div>';try{y=(await B({type:"history:list"})).entries??[],M=50,z.clear(),g()}catch(f){n.innerHTML=`<div class="da-error">${p(f instanceof Error?f.message:String(f))}</div>`}}}async function $(f,v){let O=v?.textContent??"";v&&(v.textContent="\u8F7D\u5165\u4E2D\u2026",v.disabled=!0);try{let R=(await B({type:"history:get",topicId:f})).entry;if(!R){t.toast("\u8FD9\u6761\u8BB0\u5F55\u8BFB\u4E0D\u51FA\u6765");return}t.onOpen({result:{...R.result,topics:R.result?.topics??[],hotComments:R.result?.hotComments??[],highlights:R.result?.highlights??[],caveats:R.result?.caveats??[]},stats:ho(R.stats),citations:R.citations??[],aliases:R.aliases??{groups:[]},topLiked:R.topLiked??[],title:R.title,url:R.url,total:R.total,lastCommentId:"",incremental:{isIncremental:!1,added:0,note:"\u5386\u53F2\u8BB0\u5F55"},mode:{mode:R.result.mode,reason:"\u5386\u53F2\u8BB0\u5F55"},warnings:R.warnings??[],calls:R.calls??0,tokens:R.tokens??{prompt:0,completion:0},...R.costCny!==void 0?{costCny:R.costCny}:{},analyzedAt:R.analyzedAt,postDate:R.postDate,provider:R.provider}),T()}catch(W){t.toast(`\u8F7D\u5165\u5931\u8D25\uFF1A${W instanceof Error?W.message:String(W)}`)}finally{v&&v.isConnected&&(v.textContent=O||"\u67E5\u770B",v.disabled=!1)}}async function P(f){try{let v=await B({type:"history:exportHtml",topicIds:f.length?f:void 0});if(!v.count){t.toast("\u6CA1\u6709\u53EF\u5BFC\u51FA\u7684\u8BB0\u5F55");return}let O=`douban-history-${new Date().toISOString().slice(0,10)}.html`;yn(O,v.html,"text/html;charset=utf-8"),t.toast(`\u5DF2\u5BFC\u51FA ${v.count} \u6761`)}catch(v){t.toast(`\u5BFC\u51FA\u5931\u8D25\uFF1A${v instanceof Error?v.message:String(v)}`)}}async function G(f){try{let v=await B({type:"history:export",topicIds:f.length?f:void 0});if(!v.entries?.length){t.toast("\u6CA1\u6709\u53EF\u5BFC\u51FA\u7684\u8BB0\u5F55");return}yn(`douban-history-${new Date().toISOString().slice(0,10)}.json`,JSON.stringify(v.entries,null,2),"application/json"),t.toast(`\u5DF2\u5BFC\u51FA ${v.entries.length} \u6761 JSON`)}catch(v){t.toast(`\u5BFC\u51FA\u5931\u8D25\uFF1A${v instanceof Error?v.message:String(v)}`)}}function V(){let f=document.createElement("input");f.type="file",f.accept=".html,.htm,.json",f.onchange=()=>{(async()=>{let v=f.files?.[0];if(v)try{let O=await v.text(),W=[];if(v.name.endsWith(".json")){let nt=JSON.parse(O);W=Array.isArray(nt)?nt:[]}else W=(await B({type:"history:parseHtml",text:O})).entries??[];if(W.length===0){t.toast("\u6587\u4EF6\u91CC\u6CA1\u6709\u6709\u6548\u7684\u5386\u53F2\u8BB0\u5F55");return}let R=await B({type:"history:import",entries:W});t.toast(`\u5DF2\u5BFC\u5165 ${R.imported} \u6761\uFF08\u5DF2\u5B58\u5728\u7684\u4E0D\u8986\u76D6\uFF09`),await q(),t.onDataChanged?.()}catch(O){t.toast(`\u5BFC\u5165\u5931\u8D25\uFF1A${O instanceof Error?O.message:String(O)}`)}})()},f.click()}function u(){if(!n)return;let f=j.filter(v=>{if(!l)return!0;let O=[v.step,v.title??"",v.topicId??"",v.detail??"",v.level].join(" ");return ke(O,l,hn)});n.innerHTML=j.length===0?'<div class="da-muted">\u8FD8\u6CA1\u6709\u5206\u6790\u65E5\u5FD7\u3002\u8DD1\u4E00\u6B21\u5206\u6790\u5C31\u4F1A\u8BB0\u5F55\u6293\u53D6\u3001\u6A21\u578B\u8C03\u7528\u548C\u9519\u8BEF\u3002</div>':f.length===0?`<div class="da-muted">\u672A\u627E\u5230\u5339\u914D\u65E5\u5FD7${l?`\uFF1A\u300C${p(l)}\u300D`:""}</div>`:f.map(v=>`<div class="da-log-row ${v.level}">
                <span class="da-log-time">${p(uo(v.time))}</span>
                <span class="da-log-step">${p(v.step)}</span>
                <span class="da-log-title">${p(v.title??"")}</span>
                <span class="da-log-detail">${p(v.detail??"")}</span>
              </div>`).join(""),o&&(o.textContent=l?`\u5339\u914D ${f.length} / ${j.length} \u6761\u65E5\u5FD7`:`\u5171 ${j.length} \u6761\u65E5\u5FD7\uFF08\u6309\u6708\u5B58\u50A8\uFF0C\u81EA\u52A8\u6E05\u7406\u65E7\u6708\u4EFD\uFF09`)}async function m(){if(n){n.innerHTML='<div class="da-muted">\u8BFB\u53D6\u65E5\u5FD7\u2026</div>';try{j=(await B({type:"logs:list",limit:300})).logs??[],u()}catch(f){n.innerHTML=`<div class="da-error">${p(f instanceof Error?f.message:String(f))}</div>`}}}function w(f){i=f,s&&(s.textContent=f==="history"?"\u{1F4DC} \u5386\u53F2\u8BB0\u5F55":"\u{1F4CA} \u5206\u6790\u65E5\u5FD7"),b&&(b.style.display=f==="history"?"":"none"),e.querySelectorAll('[data-role^="tab-"]').forEach(v=>{v.classList.toggle("primary",v.dataset.role===`tab-${f}`)}),r&&(r.placeholder=f==="history"?"\u641C\u7D22\u6807\u9898 / \u603B\u7ED3 / \u5173\u952E\u8BCD\uFF0C\u652F\u6301\u62FC\u97F3\u7F29\u5199\uFF08zj\uFF09":"\u641C\u7D22\u65E5\u5FD7\uFF1A\u9636\u6BB5 / \u6807\u9898 / \u9519\u8BEF\u4FE1\u606F\uFF0C\u652F\u6301\u62FC\u97F3\u7F29\u5199",r.value=l),f==="history"?q():m()}e.addEventListener("click",f=>{let v=f.target.closest("[data-act]");if(!v){f.target===e&&T();return}let O=v.dataset.act,W=v.dataset.id??"";switch(O){case"close":T();break;case"mode-history":w("history");break;case"mode-logs":w("logs");break;case"open":$(W,v);break;case"show-all":M=y.length,g();break;case"delete":x(W);break;case"delete-cancel":A();break;case"delete-confirm":(async()=>{A();try{let R=await B({type:"history:remove",topicId:W});y=y.filter(lt=>lt.topicId!==W),z.delete(W),t.toast("\u5DF2\u5220\u9664"),t.onEntryDeleted?.(W);let nt=J(W);nt&&y.length>0?(nt.remove(),k(y.length)):g(),t.onDataChanged?.();let wt=R?.entry;c("\u5DF2\u5220\u9664 1 \u6761\u5386\u53F2",()=>{(async()=>{try{await B({type:"history:import",entries:wt?[wt]:[]}),await q(),t.onDataChanged?.(),t.toast("\u5DF2\u64A4\u9500\u5220\u9664")}catch(lt){t.toast(`\u64A4\u9500\u5931\u8D25\uFF1A${lt instanceof Error?lt.message:String(lt)}`)}})()})}catch(R){t.toast(`\u5220\u9664\u5931\u8D25\uFF1A${R instanceof Error?R.message:String(R)}`)}})();break;case"pick":{v.checked?z.add(W):z.delete(W);break}case"select-all":{v.checked?y.forEach(nt=>z.add(nt.topicId)):z.clear(),g();break}case"export-selected":if(z.size===0){t.toast("\u5148\u52FE\u9009\u8981\u5BFC\u51FA\u7684\u8BB0\u5F55");break}P([...z]);break;case"export-all":P([]);break;case"export-json":G([]);break;case"import":V();break;case"backup-now":(async()=>{try{let R=await B({type:"backup:now"});t.toast(R.ok?`\u5DF2\u5907\u4EFD ${R.count} \u6761\u5230\u4E0B\u8F7D\u76EE\u5F55`:R.skipped??"\u5907\u4EFD\u5931\u8D25")}catch(R){t.toast(`\u5907\u4EFD\u5931\u8D25\uFF1A${R instanceof Error?R.message:String(R)}`)}})();break}});let _=null;return r?.addEventListener("input",()=>{_!==null&&window.clearTimeout(_),_=window.setTimeout(()=>{l=r.value.trim(),i==="history"?g():u()},120)}),w("history"),{close:T}}var qe="tutorialSeen",bn="onboardingSeenAt";async function xn(){try{let e=(await chrome.storage.local.get(qe))[qe];return e&&typeof e=="object"?e:{}}catch{return{}}}async function zn(t){if(typeof(await xn())[t]=="number")return!0;if(t!=="options")return!1;try{return typeof(await chrome.storage.local.get(bn))[bn]=="number"}catch{return!1}}async function wn(t){try{let e=await xn();await chrome.storage.local.set({[qe]:{...e,[t]:Date.now()}})}catch{}}var jn=460,ct=12,ve=14;function yo(){return`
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
      position: absolute; width: ${jn}px; max-width: calc(100vw - ${ct*2}px);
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
  `}function kn(t){t.mount.querySelector(".tour-root")?.remove();let e=0,n=!1,o=document.createElement("div");o.className="tour-root",t.dark&&o.classList.add("dark"),o.innerHTML=`
    <style>${yo()}</style>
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
    </section>`;let s=j=>o.querySelector(j),r=()=>{n||(n=!0,o.remove(),document.removeEventListener("keydown",y,!0),t.onClose?.())},b=()=>{let j=s(".tour-card"),l=s(".tour-spot"),M=s(".tour-scrim"),z=t.steps[e],I=window.innerWidth,C=window.innerHeight,h=Math.min(jn,I-ct*2),T=z?.anchor,D=T?t.queryRoot.querySelector(T):null;if(!D){l.hidden=!0,M.classList.remove("cut"),j.style.left=`${Math.round((I-h)/2)}px`,j.style.top="",j.style.bottom="";let c=j.offsetHeight;j.style.top=`${Math.max(ct,Math.round((C-c)/2))}px`;return}let N=D.getBoundingClientRect();l.hidden=!1,l.style.left=`${Math.round(N.left-6)}px`,l.style.top=`${Math.round(N.top-6)}px`,l.style.width=`${Math.round(N.width+12)}px`,l.style.height=`${Math.round(N.height+12)}px`;let F=j.offsetHeight,J=C-N.bottom,K=N.top,k=z?.place??"auto",A=k==="bottom"||k==="auto"&&(J>=F+ve+ct||J>=K)?N.bottom+ve:N.top-F-ve;A=Math.max(ct,Math.min(A,C-F-ct));let x=N.left+N.width/2-h/2;x=Math.max(ct,Math.min(x,I-h-ct)),j.style.left=`${Math.round(x)}px`,j.style.top=`${Math.round(A)}px`,j.style.bottom=""},i=()=>{let j=t.steps[e];if(!j){r();return}s(".tour-title").textContent=j.title,s(".tour-body").innerHTML=j.body;let l=e>=t.steps.length-1;s('[data-tour="next"]').textContent=l?"\u77E5\u9053\u4E86":"\u4E0B\u4E00\u6B65",s('[data-tour="prev"]').disabled=e===0,s(".tour-count").textContent=`${e+1} / ${t.steps.length}`,s('[data-tour="dots"]').innerHTML=t.steps.map((M,z)=>`<i class="${z===e?"on":""}"></i>`).join(""),j.anchor&&t.queryRoot.querySelector(j.anchor)?.scrollIntoView?.({block:"center",behavior:"auto"}),b()},y=j=>{j.key==="Escape"?(j.stopPropagation(),r()):j.key==="ArrowRight"&&e<t.steps.length-1?(e+=1,i()):j.key==="ArrowLeft"&&e>0&&(e-=1,i())};return o.addEventListener("click",j=>{let M=j.target.closest("[data-tour]")?.dataset.tour;M==="close"?r():M==="prev"&&e>0?(e-=1,i()):M==="next"&&(e>=t.steps.length-1?r():(e+=1,i()))}),o.querySelector(".tour-scrim")?.addEventListener("click",r),document.addEventListener("keydown",y,!0),t.mount.appendChild(o),i(),typeof globalThis.requestAnimationFrame=="function"&&globalThis.requestAnimationFrame(()=>!n&&b()),{close:r,index:()=>e}}var fo=[{title:"\u5148\u770B\u6E05\u4E00\u4EF6\u4E8B\uFF1A\u4F60\u73B0\u5728\u5C31\u80FD\u8DD1",body:`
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
      </ul>`}],bo=[{title:"\u8BBA\u575B\u9875\uFF08\u5C0F\u7EC4\u5217\u8868\uFF09\uFF1A\u6279\u91CF\u5206\u6790\u5165\u53E3",anchor:'[data-action="toggle"]',body:`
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
      </ul>`}],xo=[{title:"\u697C\u5185\u9875\uFF08\u5E16\u5B50\uFF09\uFF1A\u4ECE\u8FD9\u91CC\u5F00\u59CB\u5206\u6790",anchor:'[data-action="toggle"]',body:`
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
      </ul>`}];function vn(t){return t==="options"?fo:t==="group"?bo:xo}var zo=/^(置顶|组规|举报|公告|申删|返回|更多|下一页|上一页)/;function qn(t=60){let e=[],n=new Set,o=document.querySelectorAll('a[href*="/topic/"]');for(let s of Array.from(o)){let b=(s.href||s.getAttribute("href")||"").match(/\/topic\/(\d+)/);if(!b?.[1])continue;let i=b[1];if(n.has(i))continue;let y=(s.textContent??"").trim();if(!y||y.length<2||zo.test(y))continue;n.add(i);let j=0,l="",M=s.closest("tr, li, .topic-item, .article, .title")??s.parentElement;if(M){let z=(M.textContent??"").replace(/\s+/g," "),I=M.querySelectorAll("td");for(let h of Array.from(I)){let T=Number.parseInt((h.textContent??"").trim(),10);if(!Number.isNaN(T)&&T>0){j=T;break}}if(!j){let h=z.match(/(\d+)\s*(?:条回应|条回复|回复|回应)/);h?.[1]&&(j=Number.parseInt(h[1],10))}let C=z.match(/\d{1,2}-\d{1,2}\s+\d{1,2}:\d{2}/);C&&(l=C[0])}if(e.push({topicId:i,url:`https://www.douban.com/group/topic/${i}/`,title:y,replies:j,lastReply:l}),e.length>=t)break}return e}function zt(t){let e=String(t??"").match(/(\d{4})-(\d{2})-(\d{2})/);if(!e)return"";let n=Number(e[2]),o=Number(e[3]);return n<1||n>12||o<1||o>31?"":`${e[1]}-${e[2]}-${e[3]}`}function Rt(t=document){let e=b=>!!b.closest("#comments, .topic-reply, .comment-item, .comment-list, #douban-ai-analyzer-host"),n=b=>{let i=b.match(/(\d{4}-\d{2}-\d{2})\s+\d{2}:\d{2}/);return i?.[1]?zt(i[1]):""},o=[".topic-doc .create-time",".topic-doc .color-green",".topic-doc time",".topic-content .create-time",".topic-meta time",".topic-meta .timestamp",".note-header .pubtime","article header time"];for(let b of o){let i=t.querySelector(b);if(!i||e(i))continue;let y=i.getAttribute("datetime")||i.textContent||"",j=n(y)||zt(y);if(j)return j}let s=[".topic-doc h3",".topic-doc",".topic-meta",".topic-header",".author-info",".note-header"];for(let b of s){let i=t.querySelector(b);if(!i||e(i))continue;let y=n(i.textContent??"");if(y)return y}for(let b of['meta[property="article:published_time"]','meta[name="pubdate"]','meta[itemprop="datePublished"]']){let i=t.querySelector(b)?.getAttribute("content"),y=zt(i??"");if(y)return y}let r=t.querySelector("h1");if(r&&!e(r)){let b=r.nextElementSibling;for(let j=0;j<4&&b&&!e(b);j+=1,b=b.nextElementSibling){let l=n(b.textContent??"");if(l)return l}let i=r.parentElement?.textContent??"",y=n(i);if(y)return y}return""}var wo=new Set(["topic","search","mine","explore","people","all","new_topic","invitation","join","about","manage","rec","rss"]);function Qt(t){let e=t;try{/^https?:\/\//i.test(t)&&(e=new URL(t).pathname)}catch{}let o=e.match(/^\/group\/([a-zA-Z0-9_-]+)(?:\/(?:discussion)?)?(?:\/|$)/)?.[1]??"";return!o||wo.has(o.toLowerCase())?"":o}function mt(t=document,e=window.location.pathname){let n=e.match(/^\/group\/(\d+)/);if(n?.[1])return n[1];let o=Qt(e);if(!o)return"";let r=(t.querySelector('meta[name="mobile-agent"]')?.getAttribute("content")??"").match(/\/group\/(\d+)/);if(r?.[1])return r[1];let i=(t.querySelector('link[rel="alternate"]')?.getAttribute("href")??"").match(/\/group\/(\d+)/);if(i?.[1])return i[1];let y=t.querySelector("[data-gid], [data-group-id]"),j=y?.getAttribute("data-gid")??y?.getAttribute("data-group-id")??"";if(/^\d+$/.test(j))return j;let l=t.querySelectorAll('a[href*="/group/"]');for(let M of Array.from(l)){let I=(M.getAttribute("href")??"").match(/\/group\/(\d+)(?:\/(?:discussion|join|members|new_topic|search))?(?:\/|$|\?)/);if(I?.[1])return I[1]}return o}function pt(){let e=((document.querySelector("#group-info h1")??document.querySelector(".group-item .title a")??document.querySelector("h1"))?.textContent??"").trim();return e||document.title.replace(/\s*\(豆瓣\)\s*$/,"").replace(/小组.*$/,"").trim()||"\u5F53\u524D\u5C0F\u7EC4"}function $e(t=document){let e=['.aside .group-item .title a[href*="/group/"]','#group-info a[href*="/group/"]','.group-info a[href*="/group/"]','.aside a[href*="/group/"]','.crumb a[href*="/group/"]','a[href*="/group/"]'],n=null,o=new Set;for(let s of e)for(let r of Array.from(t.querySelectorAll(s))){if(o.has(r)||(o.add(r),r.closest("#douban-ai-analyzer-host")))continue;let b=r.getAttribute("href")??r.href??"",i=Qt(b);if(!i)continue;let y=(r.textContent??"").replace(/^(?:来自：?|小组：?)/,"").trim();if(/^\d+$/.test(i))return{groupId:i,groupName:y};n||(n={groupId:i,groupName:y})}return n}var $n="douban_batch_selected",jo={pending:"\u23F3",running:"\u{1F504}",done:"\u2705",skipped:"\u23ED\uFE0F",failed:"\u274C"};function te(t,e=30){let n=t.trim();return n.length>e?`${n.slice(0,e)}\u2026`:n}function Tn(t){let{container:e}=t,n={kind:"loading",message:"\u6B63\u5728\u8BFB\u53D6\u672C\u7EC4\u5E16\u5B50\u2026"},o=new Set,s="",r=!1;function b(){try{let k=sessionStorage.getItem($n),S=k?JSON.parse(k):[];return new Set(Array.isArray(S)?S.map(String):[])}catch{return new Set}}function i(){try{sessionStorage.setItem($n,JSON.stringify([...o]))}catch{}}o=b();let y=null;function j(){let k=n.kind==="progress"&&n.snap.phase==="running";k&&y===null?y=window.setInterval(()=>{!r&&n.kind==="progress"&&n.snap.phase==="running"&&C(n.snap)},1e3):!k&&y!==null&&(window.clearInterval(y),y=null)}function l(){if(!r){switch(j(),n.kind){case"loading":e.innerHTML=`<div class="da-batch-loading"><div class="da-spinner"></div>${p(n.message)}</div>`;return;case"error":e.innerHTML=`
          <div class="da-error">${p(n.message)}</div>
          <div class="da-actions">
            ${n.canRetry?'<button class="da-action" data-batch-action="refresh">\u91CD\u65B0\u8BFB\u53D6</button>':""}
            <button class="da-action ghost" data-batch-action="open-history">\u770B\u5386\u53F2</button>
          </div>`;return;case"picker":z(n);return;case"confirm":I(n);return;case"progress":C(n.snap);return;case"summary":h(n.snap);return}j()}}function M(k,S){let A=k.prevTotal===null?'<i class="da-badge ai">\u672A\u5206\u6790</i>':`<i class="da-badge">\u5DF2\u5206\u6790 ${k.prevTotal}\u5C42</i>`,x=k.prevTotal!==null&&k.diff>0?`<i class="da-badge manual">+${k.diff}</i>`:k.prevTotal!==null?'<i class="da-badge">\u65E0\u65B0\u56DE\u590D</i>':"",c=k.lastReply?k.lastReply.replace(/^\d{4}-/,""):"";return`<label class="da-batch-row">
      <input type="checkbox" class="da-batch-check" data-id="${p(k.topicId)}" ${S?"checked":""} />
      <span class="da-batch-main">
        <span class="da-batch-title" title="${p(k.title)}">${p(te(k.title,54))}</span>
        <span class="da-batch-sub">
          <span class="da-batch-meta">${k.replies?`${k.replies}\u56DE\u590D`:""}${c?`${k.replies?" \xB7 ":""}${p(c)}`:""}</span>
          ${A}${x}
        </span>
      </span>
    </label>`}function z(k){let S=k.items,A=S.filter(q=>o.has(q.topicId)).length,x=S.filter(q=>q.prevTotal!==null&&q.diff<=0).length,c=S.filter(q=>q.prevTotal!==null&&q.diff>0).length,g=S.filter(q=>q.prevTotal!==null).length;e.innerHTML=`
      <div class="da-batch-head">
        <strong>\u{1F3B5} \u975E\u5E38\u597D\u97F3\u7EFC\u7EC4\uFF0C\u4F7F\u6211\u6478\u9C7C\u4E4B\u9B42\u65CB\u8F6C</strong>
        <span class="da-muted">${S.length} \u6761 \xB7 \u6765\u6E90\uFF1A${k.source==="api"?"\u8C46\u74E3\u63A5\u53E3":"\u9875\u9762\u6293\u53D6"}</span>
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
        \u5DF2\u9009 <strong data-role="sel-count">${A}</strong> / ${S.length}
        ${g?` \xB7 ${g} \u6761\u5DF2\u5206\u6790\u8FC7`:""}
        ${c?` \xB7 <span class="da-batch-new">${c} \u6761\u6709\u65B0\u56DE\u590D\uFF08\u53EA\u589E\u91CF\u8DD1\u65B0\u697C\u5C42\uFF09</span>`:""}
        ${x?` \xB7 ${x} \u6761\u65E0\u65B0\u56DE\u590D\uFF08\u81EA\u52A8\u8DF3\u8FC7\uFF09`:""}
      </div>
      <div class="da-batch-list">${S.map(q=>M(q,o.has(q.topicId))).join("")}</div>
      <div class="da-batch-actions da-batch-sticky">
        <span class="da-batch-summary da-muted" style="margin:0">\u5DF2\u9009 <strong data-role="sel-count">${A}</strong> / ${S.length}</span>
        <span style="flex:1"></span>
        <button class="da-action" data-batch-action="start">\u{1F680} \u5F00\u59CB\u5206\u6790</button>
      </div>`}function I(k){let S=k.items,A=S.filter(g=>g.prevTotal===null),x=S.filter(g=>g.prevTotal!==null&&g.diff>0),c=A.length+x.filter(g=>o.has(g.topicId)).length;e.innerHTML=`
      <div class="da-batch-head">
        <strong>\u{1F4CA} \u786E\u8BA4\u5206\u6790\u8303\u56F4</strong>
        <span class="da-muted">\u70B9\u4E00\u884C\u53EF\u5207\u300C\u91CD\u5206\u6790 / \u8DF3\u8FC7\u300D</span>
      </div>
      ${A.length?`<div class="da-batch-fresh">\u{1F195} ${A.length} \u6761\u4ECE\u6CA1\u5206\u6790\u8FC7\uFF0C\u76F4\u63A5\u5206\u6790</div>`:""}
      <div class="da-batch-confirm">
        ${x.map(g=>`<button class="da-batch-confirm-row ${o.has(g.topicId)?"on":"off"}" data-batch-action="toggle" data-id="${p(g.topicId)}">
              <span class="da-batch-title">${p(te(g.title,26))}</span>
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
      </div>`}function C(k){let S=k.currentSince&&k.phase==="running"?Math.max(0,Math.round((Date.now()-k.currentSince)/1e3)):0,A=k.items.length,x=k.doneCount+k.failedCount+k.skippedCount,c=A?Math.round(x/A*100):0,g=k.items.find($=>$.state==="running"),q=k.items.filter($=>$.state!=="pending"||$===g).slice(-14).map($=>`<div class="da-batch-prog-row ${$.state}">
          <span>${jo[$.state]} ${p(te($.title,24))}</span>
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
      <div class="da-batch-status">${p(k.message)}${S>0?` <span class="da-muted">\xB7 \u8FD9\u4E00\u5E16\u5DF2\u7528 ${S}s</span>`:""}</div>
      <div class="da-batch-prog">${q}</div>
      <div class="da-batch-actions">
        ${k.phase==="paused"?'<button class="da-mini" data-batch-action="resume">\u25B6\uFE0F \u7EE7\u7EED</button>':'<button class="da-mini" data-batch-action="pause">\u23F8\uFE0F \u6682\u505C</button>'}
        <button class="da-mini" data-batch-action="stop">\u23F9\uFE0F \u5B8C\u5168\u505C\u6B62</button>
        <span style="flex:1"></span>
        <button class="da-mini" data-batch-action="open-history">\u{1F4DC} \u5386\u53F2</button>
      </div>
      <div class="da-caveat">\u5173\u6389\u8FD9\u4E2A\u5C0F\u7A97\u4E5F\u6CA1\u5173\u7CFB\uFF1A\u4EFB\u52A1\u5728\u540E\u53F0\u8DD1\uFF0C\u518D\u70B9\u5F00\u8FD8\u5728\uFF08\u53EA\u6709\u300C\u23F9\uFE0F \u5B8C\u5168\u505C\u6B62\u300D\u4F1A\u771F\u7684\u505C\uFF09\u3002</div>`}function h(k){let S=k.items.filter(A=>A.state==="failed");e.innerHTML=`
      <div class="da-batch-head">
        <strong>${k.phase==="done"?"\u{1F389} \u6279\u91CF\u5B8C\u6210":"\u23F9\uFE0F \u5DF2\u505C\u6B62"}</strong>
        <span class="da-muted">${k.groupName||""}</span>
      </div>
      <div class="da-batch-summary">
        \u6210\u529F <strong>${k.doneCount}</strong> \xB7 \u5931\u8D25 ${k.failedCount} \xB7 \u8DF3\u8FC7 ${k.skippedCount} \xB7 \u5171 ${k.items.length}
      </div>
      ${S.length?`<div class="da-batch-prog">${S.slice(0,8).map(A=>`<div class="da-batch-prog-row failed"><span>\u274C ${p(te(A.title,24))}</span><span class="da-muted">${p(A.error??"")}</span></div>`).join("")}</div>`:""}
      <div class="da-batch-actions">
        <button class="da-action" data-batch-action="open-history">\u{1F4DC} \u67E5\u770B\u5386\u53F2</button>
        ${S.length?'<button class="da-mini" data-batch-action="retry">\u{1F504} \u91CD\u8BD5\u5931\u8D25\u9879</button>':""}
        <button class="da-mini" data-batch-action="refresh">\u{1F504} \u8FD4\u56DE\u9009\u62E9</button>
      </div>`}async function T(){n={kind:"loading",message:"\u6B63\u5728\u8BFB\u53D6\u672C\u7EC4\u5E16\u5B50\u2026"},l();let k=mt(),S=[],A="dom",x="";if(k)try{let c=await B({type:"batch:threads",groupId:k,limit:100});c.threads?.length?(S=c.threads.map(g=>({...g,url:g.url||`https://www.douban.com/group/topic/${g.topicId}/`})),A="api"):c.error&&(x=`\u63A5\u53E3\u8BFB\u53D6\u5931\u8D25\uFF08${c.error}\uFF09\uFF0C\u5DF2\u6539\u7528\u9875\u9762\u6293\u53D6`)}catch(c){x=`\u63A5\u53E3\u8BFB\u53D6\u5931\u8D25\uFF08${c instanceof Error?c.message:String(c)}\uFF09\uFF0C\u5DF2\u6539\u7528\u9875\u9762\u6293\u53D6`}if(S.length<3){let c=qn(60);c.length>S.length&&(S=c,A="dom")}if(S.length===0){n={kind:"error",message:"\u6CA1\u6709\u5728\u8FD9\u4E2A\u9875\u9762\u4E0A\u627E\u5230\u5E16\u5B50\u94FE\u63A5\u3002\u8BF7\u786E\u8BA4\u4F60\u5728\u5C0F\u7EC4\u7684\u4E3B\u9898\u5217\u8868\u9875\uFF08\u4E0D\u662F\u5E16\u5B50\u8BE6\u60C5\u9875\uFF09\uFF0C\u5FC5\u8981\u65F6\u5237\u65B0\u4E00\u4E0B\u3002",canRetry:!0},l();return}try{let g=(await B({type:"batch:plan",groupId:k||"unknown",threads:S})).items??[];for(let q of g)(q.prevTotal===null||q.diff>0)&&o.add(q.topicId);o=new Set([...o].filter(q=>g.some($=>$.topicId===q))),i(),n={kind:"picker",items:g,source:A,note:x||void 0},l()}catch(c){n={kind:"error",message:`\u8BFB\u53D6\u5386\u53F2\u5BF9\u7167\u5931\u8D25\uFF1A${c instanceof Error?c.message:String(c)}`,canRetry:!0},l()}}async function D(){try{let S=(await B({type:"batch:state"})).batch;if(!S)return;S.phase==="running"||S.phase==="paused"?(n={kind:"progress",snap:S},l()):(S.phase==="done"||S.phase==="stopped")&&(n={kind:"summary",snap:S},l())}catch{}}async function N(){let S=(n.kind==="picker"||n.kind==="confirm"?n.items:[]).filter(A=>o.has(A.topicId));if(S.length===0){t.toast("\u5148\u52FE\u9009\u8981\u5206\u6790\u7684\u5E16\u5B50");return}try{n={kind:"progress",snap:(await B({type:"batch:start",groupId:mt()||"unknown",groupName:pt(),threads:S.map(({topicId:x,url:c,title:g,replies:q,lastReply:$})=>({topicId:x,url:c,title:g,replies:q,lastReply:$}))})).batch},l()}catch(A){t.toast(A instanceof Error?A.message:String(A))}}let F=k=>{let S=k.target?.closest("[data-batch-action]");if(!S)return;let A=S.dataset.batchAction,x=S.dataset.id??"";switch(A&&k.stopPropagation(),A){case"refresh":T();break;case"open-history":t.onOpenHistory();break;case"all":{let c=n.kind==="picker"?n.items:[];o=new Set(c.map(g=>g.topicId)),i(),l();break}case"recent5":case"recent10":{let c=n.kind==="picker"?n.items:[],g=A==="recent5"?5:10,q=[...c].sort(($,P)=>(P.lastReply??"").localeCompare($.lastReply??""));o=new Set(q.slice(0,g).map($=>$.topicId)),i(),l();break}case"hot5":case"hot10":{let c=n.kind==="picker"?n.items:[],g=A==="hot5"?5:10,q=[...c].sort(($,P)=>P.replies-$.replies);o=new Set(q.slice(0,g).map($=>$.topicId)),i(),l();break}case"kw5":case"kw10":{let c=n.kind==="picker"?n.items:[],g=A==="kw5"?5:10,q=s.trim();if(!q){t.toast("\u5148\u8F93\u5165\u5173\u952E\u8BCD");break}let $=c.filter(P=>P.title.includes(q));if($.length===0){t.toast(`\u6CA1\u6709\u6807\u9898\u542B\u300C${q}\u300D\u7684\u5E16\u5B50`);break}o=new Set($.slice(0,g).map(P=>P.topicId)),i(),l();break}case"incremental":{let g=(n.kind==="picker"?n.items:[]).filter(q=>q.prevTotal!==null&&q.diff>0);if(g.length===0){t.toast("\u6CA1\u6709\u300C\u5DF2\u5206\u6790 + \u6709\u65B0\u56DE\u590D\u300D\u7684\u697C\uFF1B\u6CA1\u5206\u6790\u8FC7\u7684\u8BF7\u7528\u300C\u6700\u65B0 5 / \u5168\u9009\u300D");break}o=new Set(g.map(q=>q.topicId)),i(),l();break}case"clear":o=new Set,i(),l();break;case"start":{let c=n.kind==="picker"?n.items:[],g=c.filter($=>o.has($.topicId));if(g.length===0){t.toast("\u5148\u52FE\u9009\u8981\u5206\u6790\u7684\u5E16\u5B50");return}if(g.filter($=>$.prevTotal!==null&&$.diff>0).length>0){n={kind:"confirm",items:c},l();return}N();break}case"toggle":{o.has(x)?o.delete(x):o.add(x),i(),l();break}case"confirm-start":N();break;case"back":{n={kind:"picker",items:n.kind==="confirm"?n.items:[],source:"api"},l();break}case"pause":B({type:"batch:pause"}).then(()=>{},()=>{});break;case"resume":B({type:"batch:resume"}).then(()=>{},()=>{});break;case"stop":B({type:"batch:stop"}).then(()=>{},()=>{});break;case"retry":B({type:"batch:retryFailed"}).then(c=>{c.batch&&(n={kind:"progress",snap:c.batch},l())},c=>t.toast(c instanceof Error?c.message:String(c)));break}},J=k=>{let S=k.target;S?.getAttribute("data-role")==="kw"&&(s=S.value)},K=k=>{let S=k.target;if(!S?.classList.contains("da-batch-check"))return;let A=S.dataset.id??"";A&&(S.checked?o.add(A):o.delete(A),i(),e.querySelectorAll('[data-role="sel-count"]').forEach(x=>{x.textContent=String(o.size)}))};return e.addEventListener("click",F),e.addEventListener("input",J),e.addEventListener("change",K),D().then(()=>{if(n.kind==="loading")return T()}),{refresh:T,sync:async()=>{try{let S=(await B({type:"batch:state"})).batch;if(S&&(S.phase==="running"||S.phase==="paused")){n={kind:"progress",snap:S},l();return}if(S&&(S.phase==="done"||S.phase==="stopped")&&(n.kind==="progress"||n.kind==="loading")){n={kind:"summary",snap:S},l();return}}catch{}(n.kind==="loading"||n.kind==="error")&&await T()},apply:k=>{k.phase==="running"||k.phase==="paused"?n={kind:"progress",snap:k}:(k.phase==="done"||k.phase==="stopped")&&(n={kind:"summary",snap:k}),l()},destroy:()=>{r=!0,y!==null&&window.clearInterval(y),e.removeEventListener("click",F),e.removeEventListener("input",J),e.removeEventListener("change",K)}}}function En(t){return!Number.isFinite(t)||t<0?"\u2014":t===0?"\xA50":t<.01?"\u4E0D\u5230 \xA50.01":t<1?`\xA5${t.toFixed(3)}`:t<100?`\xA5${t.toFixed(2)}`:`\xA5${Math.round(t)}`}function Te(t){return!Number.isFinite(t)||t<0?"\u2014":t<1e3?String(Math.round(t)):t<1e6?`${(t/1e3).toFixed(t<1e4?1:0)}k`:`${(t/1e6).toFixed(1)}M`}var ee=t=>String(t).padStart(2,"0");function gt(t){return t.replace(/(?:#\s*)?\b\d{12,}\b/g,"").replace(/[ \t]{2,}/g," ").replace(/[（(]\s*[)）]/g,"").trim()}function ne(t){if(!t)return"";let e=new Date(t);return`${e.getFullYear()}-${ee(e.getMonth()+1)}-${ee(e.getDate())} ${ee(e.getHours())}:${ee(e.getMinutes())}`}function ko(t){return`<div class="da-chips">${[`${t.total} \u5C42`,`${t.authors} \u4EBA`,`\u5747 ${t.avgChars} \u5B57`,`\u96F6\u8D5E ${(t.zeroLikeRate*100).toFixed(0)}%`,`\u6700\u9AD8\u8D5E ${t.maxLikes}`,`\u8DE8\u5EA6 ${t.spanHours}h`].map(n=>`<span class="da-chip">${p(n)}</span>`).join("")}</div>`}function vo(t){if(t.heat.length===0)return"";let e=Math.max(...t.heat.map(o=>o.count),1);return`<div class="da-heat" aria-label="\u53D1\u5E16\u65F6\u6BB5\u5206\u5E03">${t.heat.map(o=>`<span style="height:${Math.max(8,Math.round(o.count/e*100))}%" title="${p(o.slot)} ${o.count} \u5C42"></span>`).join("")}</div>`}function qo(t,e){return t.citations.length===0?'<span class="da-muted" style="font-size:12px">\uFF08\u65E0\u53EF\u9A8C\u8BC1\u5F15\u7528\uFF09</span>':t.citations.slice(0,6).map(n=>{let o=e.get(n),s=o?`#${o}`:"\u5F15\u7528";return`<button class="da-cite" data-action="cite" data-id="${p(n)}">${p(s)}</button>`}).join("")}var Sn={pro:"\u652F\u6301",con:"\u53CD\u5BF9",mixed:"\u6DF7\u5408"};function $o(t,e,n){let o=b=>`<button class="da-cite" data-action="cite" data-id="${p(b)}">#${n.get(b)??""}</button>`,s=t.map(b=>{let i=Math.max(0,Math.min(100,Math.round(b.share??0))),y=b.points.map(j=>`<div class="da-stance-point">${p(gt(j.claim))} ${j.citations.slice(0,4).map(o).join(" ")}</div>`).join("");return`<div class="da-stance">
        <div class="da-stance-head">
          <span class="da-stance-side">${p(Sn[b.side]??b.side)}</span>
          <strong>${p(b.label)}</strong>
          <span class="da-muted">${i}%</span>
        </div>
        <div class="da-stance-bar"><i style="width:${i}%"></i></div>
        ${y}
      </div>`}).join(""),r=e.length?`<div class="da-section-title">\u89C2\u70B9\u805A\u7C7B\uFF08${e.length}\uFF09</div>${e.map(b=>`<div class="da-cluster">
            <span class="da-chip">${p(Sn[b.side]??b.side)}</span>
            <strong>${p(b.label)}</strong>
            <div class="da-muted">${p(gt(b.summary))}</div>
            <div>${b.citations.slice(0,4).map(o).join(" ")}</div>
          </div>`).join("")}`:"";return t.length===0&&e.length===0?"":`<div class="da-section-title">\u7ACB\u573A\u5206\u5E03</div>
    <div class="da-stances">${s}</div>
    ${r}`}function To(t,e){return`<div class="da-topic">
    <div class="da-topic-head">
      <span class="da-topic-entity">${p(gt(t.entity))}</span>
      <span>${p(t.hotness)}</span>
    </div>
    <div class="da-topic-desc">${p(gt(t.description))}</div>
    <div>${qo(t,e)}</div>
  </div>`}function Eo(t,e=!1){let n=new Map(t.citations.map(x=>[x.id,x.floor])),o=t.mode.mode==="chat"?"\u95F2\u804A\u697C":t.mode.mode==="event"?"\u4E8B\u4EF6\u697C":"\u6DF7\u5408",s=t.result.topics.length?`<div class="da-section-title">\u70ED\u8BAE\u8BDD\u9898\uFF08${t.result.topics.length}\uFF09</div>${t.result.topics.map(x=>To(x,n)).join("")}`:'<div class="da-muted">\u6CA1\u6709\u8BC6\u522B\u51FA\u660E\u786E\u8BDD\u9898</div>',r=t.note?`<div class="da-note">\u{1F4DD} ${p(t.note)}</div>`:"",b=e?`<div class="da-edit" data-role="edit">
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
      </div>`,y=t.followups??[],j=y.length>0?`<details class="da-fold" data-role="saved-followups">
           <summary class="da-fold-summary">\u{1F4AC} \u95EE\u8FC7\u7684\u95EE\u9898\uFF08${y.length}\uFF09
             <span class="da-muted">\xB7 \u70B9\u5F00\u67E5\u770B</span>
           </summary>
           <div class="da-fold-body">${y.map(x=>`<div class="da-saved-followup">
                 <div class="da-saved-q">Q\uFF1A${p(x.q)}</div>
                 <div class="da-saved-a">${p(x.a.length>600?`${x.a.slice(0,600)}\u2026`:x.a)}</div>
               </div>`).join("")}</div>
         </details>`:"",l=t.hiddenTopics??[],M=l.length>0?`<div class="da-hidden-topics" data-role="hidden-topics">
           <span class="da-muted">\u5DF2\u9690\u85CF ${l.length} \u4E2A\u8BDD\u9898</span>
           <button class="da-mini" data-action="restore-topics">\u6062\u590D\u5168\u90E8</button>
         </div>`:"",z=$o(t.result.stances??[],t.result.opinionClusters??[],n),I=t.result.hotComments.length?`<div class="da-section-title">\u503C\u5F97\u5355\u770B</div>${t.result.hotComments.map(x=>`<div class="da-comment">
            <button class="da-cite" data-action="cite" data-id="${p(x.commentId)}">#${x.floor}</button>
            <span>${p(gt(x.why||""))}</span>
          </div>`).join("")}`:"",C=t.result.highlights.length?`<div class="da-section-title">\u540D\u573A\u9762</div>${t.result.highlights.map(x=>`<div class="da-quote">${p(x.quote)}
            <button class="da-cite" data-action="cite" data-id="${p(x.commentId)}">\u67E5\u770B #${n.get(x.commentId)??""}</button>
          </div>`).join("")}`:"",h=t.topLiked&&t.topLiked.length>0?`<div class="da-section-title">\u697C\u5185\u6700\u9AD8\u8D5E Top${t.topLiked.length}</div>`+t.topLiked.map(x=>`<div class="da-comment da-top-liked">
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
       </details>`:"",N=t.warnings.length?`<div class="da-warn">${t.warnings.slice(0,4).map(x=>p(x)).join("<br>")}</div>`:"",F=t.provider&&t.provider.model?`<span class="da-chip da-chip-provider" title="\u672C\u6B21\u5206\u6790\u4F7F\u7528\u7684\u4F9B\u5E94\u5546 / \u6A21\u578B">\u{1F9E0} ${p(t.provider.label||t.provider.id)} / ${p(t.provider.model)}</span>`:"",J=t.incremental.isIncremental?`<span class="da-chip">\u589E\u91CF +${t.incremental.added} \u5C42</span>`:"",K=t.postDate?`<span class="da-chip">\u{1F4C5} \u5E16\u5B50 ${p(t.postDate.slice(0,10))}</span>`:"",k=t.stats.declaredTotal||t.stats.topicCommentsCount,S=k>t.stats.total?` \xB7 \u63A5\u53E3\u58F0\u660E ${k} \u5C42\uFF08\u542B\u5DF2\u5220/\u4E0D\u53EF\u89C1\uFF09`:"",A=[o,`${t.stats.total}\u5C42`,t.incremental.isIncremental?`\u589E\u91CF+${t.incremental.added}`:"",ne(t.analyzedAt).replace(/^\d{4}-/,"")].filter(Boolean);return`
    <div class="da-headline">${p(gt(t.result.headline)||"\uFF08\u65E0\u7ED3\u8BBA\uFF09")}</div>
    <details class="da-fold da-meta-fold" data-role="meta-fold">
      <summary class="da-fold-summary">${p(A.join(" \xB7 "))}</summary>
      <div class="da-fold-body">
        <div class="da-chips">
          <span class="da-chip">${o}</span>
          ${F}
          ${J}
          ${K}
          <span class="da-chip">${p(ne(t.analyzedAt))}</span>
        </div>
        ${ko(t.stats)}
        ${vo(t.stats)}
      </div>
    </details>
    ${j}
    ${M}
    ${s}
    ${z}
    ${I}
    ${C}
    ${h}
    ${T}
    ${D}
    ${N}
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
    <div class="da-foot">\u7ED3\u679C\u5DF2\u5B58\u5728\u6269\u5C55\u5185\u90E8\uFF08\u5386\u53F2\u8BB0\u5F55\uFF09\uFF0C\u4E0D\u4F1A\u81EA\u52A8\u4E0B\u8F7D\u4EFB\u4F55\u6587\u4EF6 \xB7 \u5171 ${t.stats.total} \u5C42\u6709\u6548\u8BC4\u8BBA${p(S)} \xB7 ${t.calls} \u6B21\u8C03\u7528 \xB7 \u8F93\u5165 ${Te(t.tokens.prompt)} / \u8F93\u51FA ${Te(t.tokens.completion)} tokens${t.costCny!==void 0?` \xB7 \u7EA6 ${En(t.costCny)}`:""}${t.lexiconSuggestions?` \xB7 \u{1F4D6} ${t.lexiconSuggestions} \u6761\u8BCD\u5178\u5F85\u786E\u8BA4`:""}</div>
  `}function So(t){let e=Math.max(3,Math.min(99,t.stage.percent??5)),n=t.trail.slice(-4).reverse();return`
    <div class="da-progress-label">${p(t.stage.message)}</div>
    <div class="da-bar"><i style="width:${e}%"></i></div>
    <div class="da-stages">${n.map(o=>p(o)).join("<br>")}</div>
    <div class="da-actions">
      ${t.paused?'<button class="da-action" data-action="resume">\u25B6\uFE0F \u7EE7\u7EED</button>':'<button class="da-action ghost" data-action="pause">\u23F8\uFE0F \u6682\u505C</button>'}
      <button class="da-action ghost" data-action="cancel">\u23F9\uFE0F \u4E2D\u6B62</button>
    </div>
    <div class="da-caveat">\u5173\u6389\u8FD9\u4E2A\u5C0F\u7A97\u3001\u70B9\u9875\u9762\u522B\u5904\u3001\u53BB\u770B\u5386\u53F2\u90FD\u4E0D\u4F1A\u4E2D\u65AD\u5206\u6790\uFF08\u4EFB\u52A1\u5728\u540E\u53F0\u8DD1\uFF09\uFF0C\u53EA\u6709\u70B9\u300C\u23F9\uFE0F \u4E2D\u6B62\u300D\u624D\u4F1A\u505C\u3002</div>
    ${t.staleHint?`<div class="da-caveat">${p(t.staleHint)}</div>`:""}
  `}function Ln(t){switch(t.status){case"idle":return`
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
        <div class="da-muted">\u5206\u6790\u4F1A\u628A\u8BC4\u8BBA\u53D1\u9001\u5230\u4F60\u914D\u7F6E\u7684 AI \u4F9B\u5E94\u5546\uFF1B\u70B9\u4E0A\u9762\u4EFB\u4F55\u5165\u53E3\u90FD\u4E0D\u4F1A\u767D\u8DD1 token\u3002</div>`;case"prompt-history":{let e=ne(t.peek.analyzedAt);return`
        <div class="da-muted">\u8FD9\u4E2A\u5E16\u5B50\u5728 ${p(e)} \u5206\u6790\u8FC7\uFF0C\u5F53\u65F6 ${t.peek.total} \u5C42\uFF08\u7EA6 ${Math.max(1,Math.ceil(t.peek.total/100))} \u9875\uFF09\u3002</div>
        <div class="da-muted" style="font-size:12px">\u300C\u589E\u91CF\u5206\u6790\u300D\u53EA\u628A\u65B0\u697C\u5C42\u9001\u8FDB\u6A21\u578B\uFF0C\u7701 token \u4E5F\u66F4\u5FEB\u3002</div>
        <div class="da-actions">
          <button class="da-action" data-action="again">\u589E\u91CF\u5206\u6790\uFF08\u53EA\u8DD1\u65B0\u589E\uFF09</button>
          <button class="da-action ghost" data-action="view-last">\u770B\u4E0A\u6B21\u7ED3\u679C</button>
        </div>
      `}case"running":return So(t);case"result":return Eo(t.payload,t.editing===!0);case"error":return`
        <div class="da-error">${p(t.message)}</div>
        <div class="da-actions">
          ${t.kind==="config"?'<button class="da-action" data-action="open-options">\u6253\u5F00\u8BBE\u7F6E</button>':""}
          <button class="da-action ghost" data-action="again">\u91CD\u8BD5</button>
        </div>
      `}}function Ee(t){let e=t.trim(),n=e.match(/^([^｜|\n]{1,12}?)\s*[｜|]\s*(.+)$/);if(!n)return e;let o=n[1].trim(),s=n[2].trim();return!o||s.length<2||/[，。！？?!,.;；]/.test(o)?e:s}function Mn(t){let e=t.mode==="group",n=t.mode==="topic"?Ee(t.title):t.title,s=String(t.postDate??"").match(/^(\d{4}-\d{2}-\d{2})/)?.[1]??"",r=s?`${n} \xB7 ${s}`:n;return`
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
  `}function In(t,e){let n=Math.floor((t.floor-1)/100)*100,o=`${e.split("?")[0]}?start=${n}`,s=t.text.length>300?`${t.text.slice(0,300)}\u2026`:t.text,r=typeof window<"u"&&!!window.__DA_ANDROID__;return`<div class="da-cite-backdrop" data-role="citation-card">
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
  </div>`}function Cn(t){let e=[];e.push(`\u300A${t.title}\u300B`),e.push(`${t.total} \u5C42 \xB7 ${t.stats.authors} \u4EBA \xB7 ${ne(t.analyzedAt)}`),e.push(""),e.push(t.result.headline);for(let n of t.result.topics)e.push(`- ${n.entity}\uFF08${n.hotness}\uFF09\uFF1A${n.description}`);if(t.result.highlights.length){e.push(""),e.push("\u540D\u573A\u9762\uFF1A");for(let n of t.result.highlights)e.push(`\u300C${n.quote}\u300D`)}return e.join(`
`)}var Lo={pos:"\u6B63\u9762",neg:"\u8D1F\u9762",neutral:"\u4E2D\u6027",mixed:"\u6709\u4E89\u8BAE"},Pn={pro:"\u652F\u6301",con:"\u53CD\u5BF9",mixed:"\u6DF7\u5408"};function Y(t){return(t??"").replace(/\s+/g," ").trim()}function ae(t){return String(t).padStart(2,"0")}function Mo(t){if(!t||!Number.isFinite(t))return"";let e=new Date(t);return`${e.getFullYear()}-${ae(e.getMonth()+1)}-${ae(e.getDate())} ${ae(e.getHours())}:${ae(e.getMinutes())}`}function Se(t,e){let n=[];for(let o of t){let s=e.get(o);s!==void 0&&!n.includes(`#${s}`)&&n.push(`#${s}`)}return n.join("\u3001")}function An(t){let{result:e,stats:n}=t,o=new Map((t.citations??[]).map(l=>[l.id,l.floor])),s=[];s.push(`# ${Y(t.title)||"\uFF08\u65E0\u6807\u9898\uFF09"}`,"");let r=[];t.url&&r.push(Y(t.url)),r.push(`${n.total} \u5C42\u6709\u6548\u8BC4\u8BBA`),n.authors>0&&r.push(`${n.authors} \u4EBA\u53C2\u4E0E`),n.likesSum>0&&r.push(`\u{1F44D} ${n.likesSum}`),t.postDate&&r.push(`\u5E16\u5B50 ${Y(t.postDate).slice(0,10)}`),t.analyzedAt&&r.push(`\u5206\u6790\u4E8E ${Mo(t.analyzedAt)}`),t.provider?.model&&r.push(`\u672C\u6B21\u4F7F\u7528 ${Y(t.provider.label||t.provider.id)} / ${Y(t.provider.model)}`),s.push(`> ${r.filter(Boolean).join(" \xB7 ")}`,""),Y(e.headline)&&s.push("## \u603B\u7ED3","",Y(e.headline),""),e.topics.length>0&&(s.push(`## \u70ED\u8BAE\u8BDD\u9898\uFF08${e.topics.length}\uFF09`,""),e.topics.forEach((l,M)=>{let z=Lo[l.sentiment]??l.sentiment,I=[`${M+1}. **${Y(l.entity)}**`,Y(l.hotness),z].filter(Boolean).join(" \xB7 ");s.push(I),Y(l.description)&&s.push(`   ${Y(l.description)}`);let C=Se(l.citations,o);C&&s.push(`   \u5F15\u7528\uFF1A${C}`)}),s.push(""));let b=e.stances??[];if(b.length>0){s.push("## \u7ACB\u573A\u5206\u5E03","");for(let l of b){let M=Math.round(l.share??0);s.push(`- **${Pn[l.side]??l.side} \xB7 ${Y(l.label)}**${M>0?`\uFF08${M}%\uFF09`:""}`);for(let z of l.points){let I=Se(z.citations,o);s.push(`  - ${Y(z.claim)}${I?`\uFF08${I}\uFF09`:""}`)}}s.push("")}let i=e.opinionClusters??[];if(i.length>0){s.push("## \u89C2\u70B9\u805A\u7C7B","");for(let l of i){let M=Se(l.citations,o);s.push(`- **${Pn[l.side]??l.side} \xB7 ${Y(l.label)}**\uFF1A${Y(l.summary)}${M?`\uFF08${M}\uFF09`:""}`)}s.push("")}if(e.hotComments.length>0){s.push("## \u503C\u5F97\u5355\u770B","");for(let l of e.hotComments)s.push(`- #${l.floor} ${Y(l.why)}`);s.push("")}if(e.highlights.length>0){s.push("## \u540D\u573A\u9762","");for(let l of e.highlights){let M=o.get(l.commentId),z=M!==void 0?` \u2014 #${M}`:"";s.push(`- \u300C${Y(l.quote)}\u300D${z}`)}s.push("")}let y=t.topLiked??[];if(y.length>0){s.push(`## \u697C\u5185\u6700\u9AD8\u8D5E Top${y.length}`,"");for(let l of y)s.push(`- \u{1F44D} ${l.likes} \xB7 #${l.floor} \xB7 ${Y(l.authorName)}\uFF1A${Y(l.text)}`);s.push("")}let j=t.aliases?.groups??[];if(j.length>0){s.push("## \u4EE3\u53F7\u5BF9\u7167","");for(let l of j)s.push(`- ${Y(l.canonical)} \u2190 ${Y(l.aliases.join("\u3001"))}`);s.push("")}if(e.caveats.length>0){s.push("## \u672A\u5B9A\u8BBA\u7684\u95EE\u9898","");for(let l of e.caveats)s.push(`- ${Y(l)}`);s.push("")}if(t.warnings&&t.warnings.length>0){s.push("## \u63D0\u793A","");for(let l of t.warnings)s.push(`- ${Y(l)}`);s.push("")}return s.push("---","\u7531\u300C\u8C46\u74E3AI\u5206\u6790\u52A9\u624B\u300D\u751F\u6210"),s.join(`
`).replace(/\n{3,}/g,`

`).trim()+`
`}async function oe(t){try{if(navigator.clipboard?.writeText)return await navigator.clipboard.writeText(t),!0}catch{}let e=document.createElement("textarea");e.value=t,e.style.position="fixed",e.style.left="-9999px",document.body.appendChild(e),e.select();let n=!1;try{n=document.execCommand("copy")}catch{n=!1}return e.remove(),n}function qt(t,e){let n=p(t);return n=n.replace(/`([^`\n]+)`/g,"<code>$1</code>"),n=n.replace(/\*\*([^*\n]+)\*\*/g,"<strong>$1</strong>"),n=n.replace(/(^|[\s(（])\*([^*\n]+)\*/g,"$1<em>$2</em>"),e.floorLink&&(n=n.replace(/(?:#|第\s*)(\d{1,6})(?:\s*(?:楼|层))?/g,(o,s)=>{let r=Number(s);return!Number.isFinite(r)||!e.floorLink(r)?o:`<button class="da-cite" data-action="cite" data-floor="${r}">${o.trim()}</button>`})),n}function se(t,e={}){let n=String(t??"").replace(/\r/g,"").split(`
`),o=[],s=null,r=()=>{s&&(o.push(`<${s.type}>${s.items.map(b=>`<li>${b}</li>`).join("")}</${s.type}>`),s=null)};for(let b of n){let i=b.trimEnd();if(!i.trim()){r();continue}let y=/^(#{1,4})\s+(.*)$/.exec(i);if(y){r();let z=y[1].length<=2?3:4;o.push(`<h${z}>${qt(y[2].trim(),e)}</h${z}>`);continue}if(/^-{3,}$/.test(i.trim())){r(),o.push("<hr />");continue}let j=/^>\s?(.*)$/.exec(i);if(j){r(),o.push(`<blockquote>${qt(j[1].trim(),e)}</blockquote>`);continue}let l=/^\s*[-*+]\s+(.*)$/.exec(i);if(l){(!s||s.type!=="ul")&&(r(),s={type:"ul",items:[]}),s.items.push(qt(l[1].trim(),e));continue}let M=/^\s*\d+[.)]\s+(.*)$/.exec(i);if(M){(!s||s.type!=="ol")&&(r(),s={type:"ol",items:[]}),s.items.push(qt(M[1].trim(),e));continue}if(s&&s.items.length>0&&/^\s{2,}\S/.test(b)){let z=s.items.length-1;s.items[z]=`${s.items[z]}<div class="da-md-sub">${qt(i.trim(),e)}</div>`;continue}r(),o.push(`<p>${qt(i.trim(),e)}</p>`)}return r(),o.join("")}function _n(t){let e=document.createElement("div");e.className="da-drawer-backdrop",e.innerHTML=`<section class="da-drawer" role="dialog" aria-label="\u7EC4\u5185\u6C47\u603B">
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
  </section>`;let n=e.querySelector('[data-role="body"]'),o=e.querySelector('[data-role="sub"]'),s=e.querySelector('[data-role="days"]'),r="",b=()=>{et("digest",!1),e.remove()};async function i(){n&&(n.innerHTML='<div class="da-muted">\u8BFB\u53D6\u4E2D\u2026</div>');try{let y=s?.value??"7",j=y.startsWith("limit:"),l=j?Number(y.slice(6))||20:void 0,M=await t.send({type:"digest:group",groupId:t.groupId,groupName:t.groupName,...j?{limit:l}:{days:Number(y)||7}});if(M.ok===!1)throw new Error(M.error??"\u751F\u6210\u5931\u8D25");if(r=M.markdown??"",n&&(n.innerHTML=`<div class="da-digest-rich" data-role="md">${se(r)}</div>`),o){let z=M.missing&&M.missing>0?` \xB7 \u26A0\uFE0F \u8FD8\u6709 ${M.missing} \u5E16\u6CA1\u5206\u6790`:"";o.textContent=`\u8986\u76D6 ${M.posts??0} \u4E2A\u5E16\u5B50 \xB7 ${M.floors??0} \u5C42 \xB7 \u53EA\u6C47\u603B\u5DF2\u6709\u5206\u6790\u7ED3\u679C\uFF0C\u4E0D\u8C03\u7528\u6A21\u578B${z}`}}catch(y){n&&(n.innerHTML=`<div class="da-muted">\u751F\u6210\u5931\u8D25\uFF1A${p(y instanceof Error?y.message:String(y))}</div>`)}}return e.addEventListener("click",y=>{let l=y.target.closest("[data-act]")?.dataset.act;if(l==="close"){b();return}if(l==="refresh"){i();return}if(l==="copy"){if(!r){t.toast("\u8FD8\u6CA1\u6709\u53EF\u590D\u5236\u7684\u5185\u5BB9");return}oe(r).then(M=>t.toast(M?"\u5DF2\u590D\u5236\u6C47\u603B Markdown":"\u590D\u5236\u5931\u8D25\uFF1A\u8BF7\u624B\u52A8\u9009\u62E9\u6587\u672C"))}}),e.addEventListener("click",y=>{y.target===e&&b()}),s?.addEventListener("change",()=>void i()),t.container.appendChild(e),et("digest",!0,b),i(),{close:b}}var Nn='"PingFang SC", "Microsoft YaHei", system-ui, -apple-system, sans-serif',Io="#111827",Le="#1f2937",Me="#6b7280",Hn="#111827",Co="#9ca3af",Po="#4b5563";function Ao(t,e){let n=0;for(let o of t)/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(o)?n+=e:new RegExp("\\p{Extended_Pictographic}","u").test(o)?n+=e*1.15:n+=e*.56;return n}function _o(t,e,n){let o=[],s="";for(let r of t){let b=s+r;s&&Ao(b,n)>e?(o.push(s),s=r):s=b}return s&&o.push(s),o.length>0?o:[""]}function Rn(t,e={}){let n=Math.min(1600,Math.max(720,Math.round(e.width??1080))),o=Math.max(24,Math.min(120,Math.round(e.padding??56))),s=n-o*2,r=[],b=o;function i(T,D,N,F,J=0){if(T){b+=J;for(let K of _o(T,s,D))b+=Math.round(D*1.45),r.push({text:K,x:o,y:b,size:D,weight:N,color:F})}}let y=t.stats?.total??0,j=t.stats?.likesSum??0,l=t.analyzedAt?new Date(t.analyzedAt).toISOString().slice(0,10):"",M=t.provider?.model?`${t.provider.label||t.provider.id} / ${t.provider.model}`:"";i(t.title||"\u8C46\u74E3\u5C0F\u7EC4\u8BA8\u8BBA",46,700,Io);let z=[y>0?`${y} \u5C42\u6709\u6548\u8BC4\u8BBA`:"",j>0?`\u{1F44D} ${j}`:"",M,l].filter(Boolean).join(" \xB7 ");i(z,22,400,Me,14),i(t.result.headline||"",34,600,Le,26);let I=t.citations??[],C=(t.result.topics??[]).slice(0,4);if(C.length>0){i(`\u70ED\u8BAE\u8BDD\u9898\uFF08${t.result.topics.length}\uFF09`,26,700,Hn,30);for(let T of C){i(`${T.hotness??""} ${T.entity}`.trim(),28,600,Le,18),i(T.description??"",22,400,Me,2);let D=I.find(F=>(T.citations??[]).includes(F.id)),N=D?.text?D.text.replace(/\s+/g," ").trim():"";if(N){let F=N.length>60?`${N.slice(0,60)}\u2026`:N;i(`\u300C${F}\u300D`,20,400,Po,3)}}}let h=(t.result.stances??[]).slice(0,3);if(h.length>0){i("\u7ACB\u573A\u5206\u5E03",26,700,Hn,30);for(let T of h){let D=Math.round(T.share??0),N=T.side==="pro"?"\u652F\u6301":T.side==="con"?"\u53CD\u5BF9":"\u6DF7\u5408";i(`${N} \xB7 ${T.label}${D>0?`\uFF08${D}%\uFF09`:""}`,26,600,Le,14);let F=T.points?.[0]?.claim;F&&i(F,21,400,Me,2)}}return i(`\u7531\u300C\u8C46\u74E3AI\u5206\u6790\u52A9\u624B\u300D\u751F\u6210${t.url?` \xB7 ${t.url.replace(/^https?:\/\//,"").slice(0,60)}`:""}`,18,400,Co,28),{width:n,height:b+o,blocks:r}}async function Dn(t=3e3){let e=document.fonts;e?.ready&&await Promise.race([e.ready,new Promise(n=>setTimeout(n,t))])}function On(t){let e=document.createElement("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");if(!n)throw new Error("\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301\u751F\u6210\u56FE\u7247\uFF08\u9700\u8981\u6D4F\u89C8\u5668 canvas\uFF09");n.fillStyle="#ffffff",n.fillRect(0,0,t.width,t.height),n.fillStyle="#2e7d32",n.fillRect(0,0,10,t.height);for(let o of t.blocks)n.font=`${o.weight} ${o.size}px ${Nn}`,n.fillStyle=o.color,n.fillText(o.text,o.x,o.y);return e}function Bn(t){return new Promise((e,n)=>{if(typeof t.toBlob!="function"){n(new Error("\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301\u751F\u6210\u56FE\u7247\uFF08\u7F3A\u5C11 toBlob\uFF09"));return}t.toBlob(o=>o?e(o):n(new Error("\u751F\u6210\u56FE\u7247\u5931\u8D25\uFF1Acanvas \u6CA1\u6709\u8FD4\u56DE\u6570\u636E")),"image/png")})}function ht(t,e,n){return!Number.isFinite(t)||n<e?e:Math.min(Math.max(e,t),n)}function Wn(t,e,n){return{width:e.width-t.width-n*2,height:e.height-t.height-n*2}}function Dt(t,e,n,o=8){let s=n.width-e.width-o,r=n.height-e.height-o;return{left:Math.round(ht(t.left,o,s)),top:Math.round(ht(t.top,o,r))}}function Kn(t,e,n,o=8){let s=Wn(e,n,o);if(s.width<=0||s.height<=0)return null;let r=Dt(t,e,n,o);return{x:Number(((r.left-o)/s.width).toFixed(3)),y:Number(((r.top-o)/s.height).toFixed(3))}}function Un(t,e,n,o=8){if(!t||!Number.isFinite(t.x)||!Number.isFinite(t.y))return null;let s=Wn(e,n,o),r=o+ht(t.x,0,1)*Math.max(0,s.width),b=o+ht(t.y,0,1)*Math.max(0,s.height);return Dt({left:r,top:b},e,n,o)}function Yn(t){if(!t||typeof t!="object")return null;let e=t,n=e.x,o=e.y;return typeof n!="number"||typeof o!="number"||!Number.isFinite(n)||!Number.isFinite(o)?null:{x:ht(n,0,1),y:ht(o,0,1)}}var Fn=320,Gn=220;function re(t,e,n=8){let o=Math.max(Fn,e.width-n*2),s=Math.max(Gn,e.height-n*2);return{width:Math.round(ht(t.width,Fn,o)),height:Math.round(ht(t.height,Gn,s))}}function Ie(t){if(!t||typeof t!="object")return null;let e=t,n=e.width,o=e.height;return typeof n!="number"||typeof o!="number"||!Number.isFinite(n)||!Number.isFinite(o)?null:{width:n,height:o}}function Jn(t,e,n=8){let o=Ie(t);return o?re(o,e,n):null}var Ho=12;function Vn(t){let e=t.margin??Ho,{panel:n,viewport:o}=t,s=n.left-e*2,r=Math.max(240,t.cardWidth),b=Math.max(160,Math.min(o.height-e*2,n.height>0?n.height:o.height-e*2)),i=Math.max(e,Math.min(n.top+(n.height-b)/2,o.height-b-e));if(s>=Math.min(r,280)){let j=Math.min(r,s);return{side:"left",width:j,left:Math.max(e,n.left-e-j),top:i,height:b}}let y=Math.min(r,Math.max(240,n.width-e*2));return{side:"inside",width:y,left:Math.round(n.left+(n.width-y)/2),top:i,height:b}}function Xn(t){return t.width>0?t.width<=480:!1}function Zn(t){return t.height<420?12:18}function Qn(t,e=8*6){let n=t.endX-t.startX,o=t.endY-t.startY;return o>e&&o>Math.abs(n)*1.5}function ta(t,e,n=8){return Math.abs(t)>n||Math.abs(e)>n}function ea(t){let e=t.visualViewport,n=t.document?.documentElement,o=Math.round(e?.width||t.innerWidth||n?.clientWidth||0),s=Math.round(e?.height||t.innerHeight||n?.clientHeight||0);return{width:o,height:s}}var na="douban-ai-analyzer-host";function aa(t){let e=document.getElementById(na);e&&e.remove();let n=document.createElement("div");n.id=na;let o=n.attachShadow({mode:"open"}),s=document.createElement("style");s.textContent=Ye,o.appendChild(s);let r=document.createElement("div");r.className="da-root";let b=t.mode==="topic"?zt(t.postDate)||Rt():"";r.innerHTML=Mn({title:t.title,postDate:b,mode:t.mode}),o.appendChild(r),(document.getElementById("da-native-root")||document.getElementById("da-native-hide-orig"))&&n.classList.add("da-hide-trigger"),document.body.appendChild(n);let i=r.querySelector(".da-panel"),y=r.querySelector('[data-role="body"]'),j=r.querySelector(".da-btn"),l=!1;function M(){let a=m(),E=!!window.__DA_ANDROID__||Xn({width:a.width,height:a.height});return E===l?!1:(l=E,r.classList.toggle("mobile",l),i&&(l?(i.style.removeProperty("left"),i.style.removeProperty("top"),i.style.right="",i.style.bottom="",i.style.removeProperty("width"),i.style.removeProperty("height"),i.style.maxHeight="none"):(lt(),v())),!0)}M();let z=t.mode==="group",I=t.topicId??"",C=z?mt():"",h={status:"idle"},T=null,D=!1,N=I,F=!0,J="followupBreatheShown",K=!1,k=0;function S(a){K&&(K=!1,a.classList.add("breathe"),window.clearTimeout(k),k=window.setTimeout(()=>a.classList.remove("breathe"),6e3),chrome.storage.local.set({[J]:!0}).catch(()=>{}))}function A(a){N=a}function x(a){return a?.url.match(/\/topic\/(\d+)/)?.[1]??""}let c=[],g=!1,q=null,$=null,P=!1,G="panelPosRatio",V=null;function u(){let a=i?.getBoundingClientRect();return!a||!(a.width>0)||!(a.height>0)?null:{width:a.width,height:a.height}}function m(){return ea(window)}function w(a){i&&(i.style.left=`${a.left}px`,i.style.top=`${a.top}px`,i.style.right="auto",i.style.bottom="auto")}function _(){if(!i||!i.style.left||!i.style.top)return null;let a=Number.parseFloat(i.style.left),d=Number.parseFloat(i.style.top);return!Number.isFinite(a)||!Number.isFinite(d)?null:{left:a,top:d}}function f(){let a=_(),d=u();if(!a||!d)return!1;let E=Dt(a,d,m());return E.left===a.left&&E.top===a.top?!1:(w(E),!0)}function v(){if(l||!V)return;let a=u();if(!a)return;let d=Un(V,a,m());d&&w(d)}function O(){if(l)return;let a=_(),d=u();if(!a||!d)return;let E=Kn(a,d,m());E&&(V=E,chrome.storage.local.set({[G]:E}).catch(()=>{}))}function W(){i&&(i.style.left="",i.style.top="",i.style.right="",i.style.bottom="",V=null,chrome.storage.local.remove(G).catch(()=>{}))}let R="panelSizePx",nt=null;function wt(){let a=i?.style.width?Number.parseFloat(i.style.width):0,d=i?.style.height?Number.parseFloat(i.style.height):0;return a>0&&d>0?{width:a,height:d}:u()}function lt(){if(l||!nt||!i)return;let a=Jn(nt,m());a&&(i.style.width=`${a.width}px`,i.style.height=`${a.height}px`,i.style.maxHeight="none")}function pa(){if(l)return;let a=wt();!i||!a||(nt=a,chrome.storage.local.set({[R]:a}).catch(()=>{}))}function ua(){if(l)return!1;let a=wt();if(!a)return!1;let d=re(a,m());return d.width===a.width&&d.height===a.height?!1:(i&&(i.style.width=`${d.width}px`,i.style.height=`${d.height}px`),!0)}chrome.storage.local.get([J]).then(a=>{K=a[J]!==!0,K&&h.status==="result"&&X()}).catch(()=>{}),chrome.storage.local.get([G,R]).then(a=>{V=Yn(a[G]),nt=Ie(a[R]),Et()&&(lt(),v())}).catch(()=>{});let He=0;function Bt(a=!1){let d=r.querySelector('[data-action="history"]');d&&(!a&&Date.now()-He<5e3||(He=Date.now(),(async()=>{try{let[E,L]=await Promise.all([chrome.runtime.sendMessage({type:"history:count"}),I?chrome.runtime.sendMessage({type:"history:peek",topicId:I}):Promise.resolve({exists:!1})]),H=Number(E?.count??0),Q=!!L?.exists;d.classList.toggle("has-data",H>0),d.classList.toggle("has-current",Q);let tt=H>0?`\u{1F4DC} \u5386\u53F2<i class="da-count">${H>99?"99+":H}</i>`:"\u{1F4DC} \u5386\u53F2";d.innerHTML!==tt&&(d.innerHTML=tt),d.title=H>0?`\u5386\u53F2\u8BB0\u5F55\uFF1A\u5171 ${H} \u6761${Q?" \xB7 \u672C\u5E16\u5DF2\u5206\u6790\u8FC7":""}`:"\u5386\u53F2\u8BB0\u5F55"}catch{}})()))}function U(a){let d=document.createElement("div");d.className="da-toast",d.textContent=a,r.appendChild(d),window.setTimeout(()=>d.remove(),2400)}async function Ne(a){let d=await oe(a);U(d?"\u5DF2\u590D\u5236\u5230\u526A\u8D34\u677F":"\u590D\u5236\u5931\u8D25\uFF1A\u8BF7\u624B\u52A8\u9009\u62E9\u6587\u672C")}let ie=null;function ma(a){let d=r.querySelector('[data-role="undo"]');d&&(d.style.display="",window.setTimeout(()=>{d.isConnected&&(d.style.display="none")},a*1e3))}async function le(){if(!N)return;let a=await Nt(N);a&&(T=a,h={status:"result",payload:a},X())}async function ga(){if(T)try{let a=Rn(T);await Dn();let d=On(a),E=await Bn(d),L=URL.createObjectURL(E),H=document.createElement("a");H.href=L,H.download=`douban-ai-${N||x(T)||"analysis"}.png`,H.click(),window.setTimeout(()=>URL.revokeObjectURL(L),3e3),U(`\u5206\u4EAB\u56FE\u5DF2\u751F\u6210\uFF08${a.width}\xD7${a.height}\uFF09`)}catch(a){U(`\u751F\u6210\u56FE\u7247\u5931\u8D25\uFF1A${a instanceof Error?a.message:String(a)}`)}}async function ha(){let a=N||x(T),d=T?.hiddenTopics?.length??0;if(!(!a||d===0))try{await B({type:"history:update",topicId:a,patch:{restoreTopics:Array.from({length:d},(E,L)=>L)}}),await le(),U(`\u5DF2\u6062\u590D ${d} \u4E2A\u8BDD\u9898`)}catch(E){U(`\u6062\u590D\u5931\u8D25\uFF1A${E instanceof Error?E.message:String(E)}`)}}async function ya(){let a=N||x(T);if(!a)return;let d=r.querySelector('[data-role="edit-headline"]')?.value??"",E=r.querySelector('[data-role="edit-note"]')?.value??"",L=[];r.querySelectorAll('[data-role="edit-hide"]').forEach(H=>{H.checked&&L.push(Number(H.dataset.index??-1))});try{await B({type:"history:update",topicId:a,patch:{headline:d,note:E,hideTopics:L}}),await le(),U("\u5DF2\u4FDD\u5B58\uFF0830 \u79D2\u5185\u53EF\u64A4\u9500\uFF09"),ma(30)}catch(H){U(`\u4FDD\u5B58\u5931\u8D25\uFF1A${H instanceof Error?H.message:String(H)}`)}}async function fa(){let a=N||x(T);if(a)try{await B({type:"history:undoEdit",topicId:a}),await le(),U("\u5DF2\u64A4\u9500\u7F16\u8F91")}catch(d){U(`\u64A4\u9500\u5931\u8D25\uFF1A${d instanceof Error?d.message:String(d)}`)}}function ba(){if(!z){U("\u7EC4\u5185\u6C47\u603B\u53EA\u5728\u5C0F\u7EC4\u9875\u53EF\u7528");return}let a=mt();if(!a){U("\u6CA1\u80FD\u8BC6\u522B\u5F53\u524D\u5C0F\u7EC4");return}ie?.close(),ie=_n({groupId:a,groupName:pt(),container:r,send:d=>B(d),toast:U})}let ft=null;function $t(a){let d=r.querySelector('[data-role="followup-stop"]'),E=r.querySelector('[data-action="followup-send"]');d&&(d.style.display=a?"":"none"),E&&(E.disabled=a)}function xa(){let a=N||x(T);if(!a){U(z?"\u5148\u5728\u5C0F\u7EC4\u91CC\u70B9\u5F00\u4E00\u4E2A\u5E16\u5B50\u5206\u6790\uFF0C\u6216\u4ECE\u300C\u5386\u53F2\u300D\u91CC\u6253\u5F00\u67D0\u5E16\u7684\u7ED3\u679C\uFF0C\u518D\u8FFD\u95EE":"\u6CA1\u6709\u53EF\u8FFD\u95EE\u7684\u5E16\u5B50\uFF1A\u8FD9\u5E16\u8FD8\u6CA1\u5206\u6790\u8FC7\uFF0C\u5148\u70B9\u300C\u5F00\u59CB\u5206\u6790\u300D");return}A(a);let d=r.querySelector('[data-role="followup-q"]')?.value.trim()??"";if(!d){U("\u5148\u5199\u4E2A\u95EE\u9898");return}let E=r.querySelector('[data-role="followup-cross"]')?.checked??!1,L=r.querySelector('[data-role="followup-answer"]'),H=r.querySelector('[data-role="followup-status"]');ft?.disconnect();let Q=chrome.runtime.connect({name:"followup"});ft=Q,L&&(L.textContent="");let tt=r.querySelector('[data-role="followup-error"]');tt&&(tt.style.display="none",tt.textContent=""),H&&(H.textContent="\u51C6\u5907\u4E2D\u2026"),$t(!0);let Ct=!1;Q.onMessage.addListener(Z=>{if(Z?.type==="status"){H&&(H.textContent=Z.message??"");return}if(Z?.type==="token"){L&&(L.textContent+=Z.text??"");return}if(Z?.type==="done"){if(Ct=!0,$t(!1),H){let it=Z.scope?`\u68C0\u7D22 ${Z.scope.threads} \u4E2A\u5E16\u5B50 \xB7 ${Z.scope.floors} \u5C42`:"",_t=Z.notes&&Z.notes.length>0?` \xB7 ${Z.notes.join("\uFF1B")}`:"";H.textContent=`${it}${_t}`}let Pt=new Set((Z.citations??[]).map(it=>it.floor)),At=Z.answer??L?.textContent??"";if(L&&(L.innerHTML=se(At,{floorLink:it=>Pt.has(it)})),B({type:"followup:save",topicId:a,q:d,a:At,citations:Z.citations??[]}).catch(()=>{}),r.querySelector('[data-role="followup-cites"]')?.remove(),Z.citations&&Z.citations.length>0&&L){let it=document.createElement("div");it.className="da-followup-cites",it.dataset.role="followup-cites";for(let _t of Z.citations){let vt=document.createElement("button");vt.className="da-cite",vt.dataset.action="cite",vt.dataset.floor=String(_t.floor),vt.textContent=`#${_t.floor}`,vt.title=_t.excerpt,it.appendChild(vt)}L.after(it)}return}if(Z?.type==="error"){Ct=!0,$t(!1),H&&(H.textContent="\u8FFD\u95EE\u6CA1\u6709\u6267\u884C");let Pt=r.querySelector('[data-role="followup-error"]');if(Pt){let At=Z.error??"\u672A\u77E5\u9519\u8BEF";Pt.textContent=Z.canAnalyze?`${At}\u2014\u2014\u5148\u5206\u6790\u4E00\u6B21\uFF0C\u4E4B\u540E\u5C31\u80FD\u8FFD\u95EE\u3002`:At,Pt.style.display=""}}}),Q.onDisconnect.addListener(()=>{chrome.runtime.lastError,ft=null,$t(!1),!Ct&&H?.textContent&&!H.textContent.startsWith("\u8FFD\u95EE\u5931\u8D25")&&(H.textContent="\u8FFD\u95EE\u8FDE\u63A5\u5DF2\u65AD\u5F00")}),Q.postMessage({action:"ask",topicId:a,question:d,scope:E?"group":"thread"})}function za(){try{ft?.postMessage({action:"cancel"})}catch{}ft?.disconnect(),ft=null,$t(!1)}let Ft=a=>{!(a==="light"||a==="dark"||a==="mint"||a==="sepia"||a==="ocean"||a==="night")||r.dataset.theme===a||(r.dataset.theme=a,r.classList.toggle("dark",a==="dark"||a==="night"),Tt())};try{let a=window.localStorage?.getItem("da_theme_v1");a&&Ft(a)}catch{}chrome.storage.local.get(["da_theme_v1","darkMode"]).then(a=>{let d=typeof a.da_theme_v1=="string"?a.da_theme_v1:"";if(d==="light"||d==="dark"||d==="mint"||d==="sepia"||d==="ocean"||d==="night"){Ft(d);return}let E=a.darkMode===!0;r.classList.toggle("dark",E),Tt(),window.__daSetNativeDark?.(E)}),chrome.storage.onChanged?.addListener((a,d)=>{if(d!=="local")return;let E=a.da_theme_v1?.newValue;if(typeof E=="string"){Ft(E);return}"darkMode"in a&&!r.dataset.theme&&(r.classList.toggle("dark",a.darkMode?.newValue===!0),Tt())});let Gt=["off","low","high"],wa={off:"\u{1F4A4}",low:"\u{1F4A1}",high:"\u{1F9E0}"},bt="off";function Re(){chrome.runtime.sendMessage({type:"config:get"}).then(a=>{if(g)return;let d=a?.config,E=d?.analysis?.thinking;E&&Gt.includes(E)&&(bt=E),De();let L=d?.analysis?.followupEnabled!==!1,H=L!==F;F=L,H&&h.status==="result"&&X()}).catch(()=>{})}Re();function De(){let a=r.querySelector('[data-action="thinking"]');a&&(a.textContent=wa[bt])}function ja(){let a=Gt.indexOf(bt);bt=Gt[(a+1)%Gt.length]??"off",De(),chrome.runtime.sendMessage({type:"config:set",patch:{analysis:{thinking:bt}}}).then(()=>U(`\u601D\u8003\u6863\u4F4D\uFF1A${bt==="off"?"\u5173\u95ED\uFF08\u6700\u7701\uFF09":bt==="low"?"\u4F4E":"\u9AD8\uFF08\u6700\u51C6\uFF09"}`)).catch(()=>U("\u8BBE\u7F6E\u6CA1\u4FDD\u5B58\u6210\u529F"))}function Tt(){let a=r.querySelector('[data-action="dark"]');a&&(a.textContent=r.classList.contains("dark")?"\u2600\uFE0F":"\u{1F319}")}function ka(){let a=!r.classList.contains("dark");r.classList.toggle("dark",a),Tt(),chrome.storage.local.set({darkMode:a}),window.__DA_ANDROID__?.setDarkMode?.(a),window.__daSetNativeDark?.(a)}window.__daSyncPanelDark=a=>{r.classList.toggle("dark",a),Tt(),chrome.storage.local.set({darkMode:a})},window.__daSyncPanelTheme=a=>{Ft(a)};function st(){if(i?.classList.add("open"),Re(),et("panel",!0,ut),l&&j&&(j.style.bottom=`${Zn(m())}px`),t.mode==="topic"&&!b){let a=Rt();a&&(b=a,me())}lt(),v(),Bt()}function Et(){return!!i?.classList.contains("open")}function ut(){i?.classList.remove("open"),et("panel",!1)}function Wt(){fn({shadow:o,container:r,currentTopicId:I,toast:U,onDataChanged:()=>Bt(!0),onEntryDeleted:a=>{let d=T?T.url.match(/\/topic\/(\d+)/)?.[1]??"":"";!d||d!==a||(T=null,h={status:"idle"},z&&($?.destroy(),$=null,P=!1,jt(),$?.refresh()),X())},onOpen:a=>{P&&($?.destroy(),$=null,P=!1),h={status:"result",payload:a},T=a,D=!0,A(x(a)),X(),st()}})}function de(a="list"){cn({shadow:o,container:r,groupName:z?pt():t.title,toast:U,initialMode:a,resolveGroup:async()=>{if(z&&C)return{groupId:C,groupName:pt()};try{let E=await chrome.runtime.sendMessage({type:"topic:group",topicId:I});if(E?.ok&&E.groupId)return{groupId:E.groupId,groupName:E.groupName||t.title}}catch{}let d=$e(document);if(!d?.groupId)throw new Error("\u62FF\u4E0D\u5230\u5C0F\u7EC4\u4FE1\u606F\uFF08\u9875\u9762\u91CC\u4E5F\u6CA1\u627E\u5230\u5C0F\u7EC4\u94FE\u63A5\uFF09");return{groupId:d.groupId,groupName:d.groupName||t.title}}})}function jt(){y&&($||(P=!0,$=Tn({container:y,toast:U,onOpenHistory:()=>Wt()})))}function ce(){if(!j)return;let a=z?"\u{1F3B5} \u6279\u91CF\u5206\u6790":"\u{1F916} AI \u5206\u6790",d=rt;if(z&&d&&(d.phase==="running"||d.phase==="paused")&&d){let L=d.items.length,H=d.doneCount+d.failedCount+d.skippedCount;j.textContent=d.phase==="paused"?"\u23F8\uFE0F \u6279\u91CF\u5DF2\u6682\u505C":`\u23F3 \u6279\u91CF ${H}/${L}`,j.classList.add("busy"),j.classList.remove("error");return}if(j.classList.toggle("busy",h.status==="running"),j.classList.toggle("error",h.status==="error"),h.status==="running"){j.textContent=h.paused?"\u23F8\uFE0F \u5DF2\u6682\u505C":`\u23F3 ${Math.max(1,Math.round(h.stage.percent??5))}%`;return}h.status==="result"?j.textContent="\u2705 \u770B\u7ED3\u679C":h.status==="error"?j.textContent="\u26A0\uFE0F \u91CD\u8BD5":j.textContent=a}let pe=!1,ue=!1;function va(){return z&&C?{groupId:C,groupName:pt()}:$e(document)}async function qa(){if(!(pe||ue)){ue=!0;try{let a=r.querySelector('[data-role="lex-count"]'),d=null;if(I)try{let E=await B({type:"topic:group",topicId:I});E.postDate&&!b&&(b=zt(E.postDate),me()),E.groupId&&(d={groupId:E.groupId,groupName:E.groupName??""})}catch{}if(d??=va(),d){let L=(await B({type:"lexicon:get",groupId:d.groupId,...d.groupName?{groupName:d.groupName}:{}})).lexicon.entries.filter(H=>H.status==="confirmed"&&!H.archived).length;a&&(a.textContent=L>0?`\u672C\u7EC4\u8BCD\u5178 ${L} \u6761`:"\u672C\u7EC4\u8BCD\u5178 0 \u6761 \xB7 \u70B9\u5F00\u53EF\u8F7D\u5165\u9884\u8BBE")}else{let L=(await B({type:"lexicon:list"})).groups??[],H=L.reduce((Q,tt)=>Q+tt.confirmed+tt.suggested,0);a&&(a.textContent=H>0?`${L.length} \u4E2A\u7EC4\u3001\u5171 ${H} \u6761`:"\u8FD8\u6CA1\u6709\u8BB0\u5F55")}pe=!!a}catch{}finally{ue=!1}}}function me(){let a=r.querySelector('[data-role="title"]');if(!a)return;let d=r.querySelector('[data-role="title-text"]'),E=r.querySelector('[data-role="title-date"]'),L=h.status==="result"&&h.payload.title.trim()?h.payload.title.trim():t.title,Q=t.mode==="topic"||h.status==="result"?Ee(L):L,tt=h.status==="result"&&zt(h.payload.postDate)||(t.mode==="topic"?b:"");d?d.textContent=Q:a.textContent=Q,E&&(E.textContent=tt,E.hidden=!tt),a.title=tt?`${Q} \xB7 ${tt}`:Q}function X(){if(me(),!y)return;let a=r.querySelector('[data-role="history-back"]');if(a&&(a.hidden=!(D&&h.status==="result")),!P){let d=h.status==="running"?`${h.paused?"1":"0"}:${h.staleHint??""}`:"";if(h.status==="running"&&y.dataset.runningLayout===d){let H=y.querySelector(".da-progress-label"),Q=y.querySelector(".da-bar > i"),tt=y.querySelector(".da-stages");if(H&&Q&&tt){let Ct=Math.max(3,Math.min(99,h.stage.percent??5));H.textContent=h.stage.message,Q.style.width=`${Ct}%`,tt.innerHTML=h.trail.slice(-4).reverse().map(Z=>p(Z)).join("<br>"),ce();return}}y.dataset.runningLayout=d;let E=h.status==="result"?{...h,payload:{...h.payload,followupEnabled:F}}:h;y.innerHTML=Ln(E);let L=y.querySelector('[data-role="followup-toggle"]');L&&S(L)}h.status==="idle"&&!P&&!pe&&qa(),h.status==="result"&&(T=h.payload,Bt()),ce()}async function ge(a){if(!g){if(gn(a)){if(!a||P)return;h={status:"running",taskId:a.id,paused:a.state==="paused",stage:{stage:a.stage==="queued"?"fetch-topic":a.stage,message:a.message,percent:a.percent},trail:a.trail.slice(),detached:!0},X();return}if(a.state==="done"){let d=a.payload??await Nt(a.topicId).then(E=>E??void 0);if(d){h={status:"result",payload:d},X();return}h={status:"error",message:"\u5206\u6790\u5B8C\u6210\u4E86\uFF0C\u4F46\u7ED3\u679C\u6CA1\u8BFB\u51FA\u6765\uFF08\u5386\u53F2\u53EF\u80FD\u88AB\u6E05\u7406\uFF09\u3002\u70B9\u91CD\u8BD5\u53EF\u4EE5\u518D\u8DD1\u4E00\u6B21\u3002",canRetry:!0},X();return}if(a.state==="cancelled"){h={status:"error",message:"\u5206\u6790\u5DF2\u4E2D\u6B62\u3002",canRetry:!0},X();return}if(a.state==="interrupted"){h={status:"error",message:a.message||"\u4EFB\u52A1\u88AB\u6D4F\u89C8\u5668\u56DE\u6536\u4E86\uFF0C\u70B9\u91CD\u8BD5\u53EF\u4EE5\u518D\u8DD1\u4E00\u6B21\u3002",canRetry:!0},X();return}a.state==="error"&&(h={status:"error",message:a.error??a.message??"\u5206\u6790\u5931\u8D25",canRetry:!0},X())}}async function he(){if(D=!1,z){jt(),st();return}c=[],h={status:"running",paused:!1,stage:{stage:"fetch-topic",message:"\u5DF2\u63D0\u4EA4\uFF0C\u7B49\u5F85\u540E\u53F0\u5F00\u59CB\u2026",percent:2},trail:c,detached:!0},X(),st();try{let a=await B({type:"task:start",topicId:I,url:t.url,title:t.title});a.task&&await ge(a.task)}catch(a){h={status:"error",message:a instanceof Error?a.message:String(a),canRetry:!0},X()}}async function ye(){try{let a=await chrome.runtime.sendMessage({type:"history:peek",topicId:I});if(a?.ok&&a.exists)return h={status:"prompt-history",peek:{total:a.total,analyzedAt:a.analyzedAt,title:a.title}},X(),!0}catch{}return!1}async function $a(){await ye()||await he()}let Kt=z?"group":"topic";function Oe(){kn({scope:Kt,steps:vn(Kt),mount:r,queryRoot:r,dark:r.classList.contains("dark"),onClose:()=>{wn(Kt)}})}let Be=!1;function Ta(){Be||(Be=!0,zn(Kt).then(a=>{a||g||setTimeout(()=>{!g&&Et()&&Oe()},260)}))}function Ea(){if(st(),Ta(),st(),z){jt();return}h.status==="idle"&&ye().then(()=>X())}async function Sa(){if(z){jt();let a=rt;a&&$?.apply(a);return}try{let a=await B({type:"task:state",topicId:I});if(a.task){await ge(a.task);return}let d=await Nt(I);d&&(h={status:"result",payload:d},X())}catch{}}let rt=null;function La(a){rt=a,$?.apply(a),ce()}q=mn({topicId:z?void 0:I,groupId:z?C:void 0,onTask:a=>void ge(a),onBatch:La,onReconnect:()=>{Sa()}});let Ma=a=>{let d=a.target?.closest("[data-action]");if(!d)return;switch(d.dataset.action){case"toggle":Et()?ut():Ea();break;case"start":he();break;case"lexicon":de("list");break;case"export-corpus":de("harvest");break;case"history":Wt();break;case"history-back":Wt();break;case"thinking":ja();break;case"dark":ka();break;case"minimize":ut();break;case"close":h.status,ut();break;case"again":he();break;case"pause":h.status==="running"&&h.taskId&&B({type:"task:pause",id:h.taskId}).then(()=>{},L=>U(L instanceof Error?L.message:String(L)));break;case"resume":h.status==="running"&&h.taskId&&B({type:"task:resume",id:h.taskId}).then(()=>{},L=>U(L instanceof Error?L.message:String(L)));break;case"cancel":h.status==="running"&&h.taskId&&B({type:"task:cancel",id:h.taskId}).then(()=>U("\u5DF2\u4E2D\u6B62"),L=>U(L instanceof Error?L.message:String(L)));break;case"cite":{let L=d.dataset.id,H=d.dataset.floor;L?Ge(L):H&&Ge(`#floor:${H}`);break}case"close-cite":St();break;case"view-last":Ca();break;case"open-options":chrome.runtime.openOptionsPage();break;case"tutorial":Oe();break;case"open-onboarding":B({type:"options:open",hash:"tutorial"});break;case"copy":{T&&Ne(Cn(T));break}case"copy-md":{T&&Ne(An(T));break}case"edit":{T&&(h={status:"result",payload:T,editing:!0},X());break}case"edit-cancel":{T&&(h={status:"result",payload:T},X());break}case"restore-topics":{ha();break}case"share-card":ga();break;case"edit-save":ya();break;case"edit-undo":fa();break;case"digest":ba();break;case"followup-toggle":{d.classList.remove("breathe"),K=!1,window.clearTimeout(k);let L=r.querySelector('[data-role="followup"]');L&&(L.classList.toggle("open"),L.classList.contains("open")&&r.querySelector('[data-role="followup-q"]')?.focus());break}case"followup-send":xa();break;case"followup-stop":za();break}};o.addEventListener("click",Ma),o.addEventListener("click",a=>{a.target.dataset?.role==="citation-card"&&(a.stopPropagation(),St())},!0);function Ia(a){let d=Number(a.replace("#floor:",""));if(!Number.isFinite(d))return null;let E=T?.citations.find(H=>H.floor===d);if(E)return E;let L=r.querySelector(`[data-floor="${d}"]`)?.getAttribute("title")??"";return L?{id:`floor-${d}`,floor:d,authorName:"",text:L}:null}function Fe(){let a=r.querySelector('[data-role="cite-card"]'),d=r.querySelector('[data-role="citation-card"]');if(!a||!d)return;if(l){a.style.left="",a.style.top="",a.style.width="",a.style.height="",d.classList.add("inside");return}if(!i)return;let E=i.getBoundingClientRect(),L=Vn({panel:{left:E.left,top:E.top,width:E.width,height:E.height},viewport:m(),cardWidth:360});a.style.left=`${Math.round(L.left)}px`,a.style.top=`${Math.round(L.top)}px`,a.style.width=`${Math.round(L.width)}px`,a.style.height=`${Math.round(L.height)}px`,d.classList.toggle("inside",L.side==="inside")}function St(){r.querySelector('[data-role="citation-card"]')?.remove(),et("cite",!1)}function Ge(a){let d=T;if(!d)return;let E=d.citations.find(L=>L.id===a)??Ia(a);if(!E){U("\u8FD9\u4E00\u5C42\u7684\u539F\u6587\u4E0D\u5728\u5FEB\u7167\u91CC\uFF08\u91CD\u65B0\u5206\u6790\u4E00\u6B21\u5C31\u4F1A\u6709\uFF09");return}St(),r.insertAdjacentHTML("beforeend",In(E,t.url)),Fe(),et("cite",!0,St)}async function Ca(){let a=await Nt(I);if(!a){h={status:"error",message:"\u6CA1\u6709\u627E\u5230\u5386\u53F2\u8BB0\u5F55",canRetry:!0},X();return}h={status:"result",payload:a},X()}let fe=a=>{if(a.key==="Escape"){if(r.querySelector('[data-role="citation-card"]')){St(),a.stopPropagation();return}Et()&&(ut(),a.stopPropagation())}};o.addEventListener("keydown",fe),document.addEventListener("keydown",fe,!0);let We=a=>{!Et()||a.composedPath().includes(n)||ut()};document.addEventListener("click",We,!0);let Ke=0,Ue=0,Lt=!1,be=!1,xt=r.querySelector(".da-head"),dt={x:0,y:0,at:0},Pa=a=>{if(l){dt={x:a.clientX,y:a.clientY,at:Date.now()};return}if(a.target.closest("[data-action]"))return;Lt=!0,be=!1;let d=i?.getBoundingClientRect();Ke=a.clientX-(d?.left??0),Ue=a.clientY-(d?.top??0),xt?.setPointerCapture?.(a.pointerId)},Aa=a=>{if(l||!Lt||!i)return;be=!0;let d={left:a.clientX-Ke,top:a.clientY-Ue},E=u();w(E?Dt(d,E,m()):d)},_a=a=>{if(l){let E=a.clientX-dt.x,L=a.clientY-dt.y;dt.at>0&&Date.now()-dt.at<1500&&Qn({startX:dt.x,startY:dt.y,endX:a.clientX,endY:a.clientY})?ut():ta(E,L),dt={x:0,y:0,at:0};return}let d=Lt;Lt=!1,xt?.releasePointerCapture?.(a.pointerId),d&&be&&O()};xt?.addEventListener("pointerdown",Pa),xt?.addEventListener("pointermove",Aa),xt?.addEventListener("pointerup",_a),xt?.addEventListener("pointercancel",()=>{dt={x:0,y:0,at:0}}),xt?.addEventListener("dblclick",a=>{a.target.closest("[data-action]")||(W(),U("\u9762\u677F\u4F4D\u7F6E\u5DF2\u590D\u4F4D"))});let xe=0,kt=()=>{M(),Fe(),ua(),f()&&(window.clearTimeout(xe),xe=window.setTimeout(()=>O(),250))};window.addEventListener("resize",kt),window.visualViewport?.addEventListener("resize",kt),window.visualViewport?.addEventListener("scroll",kt);let Mt=r.querySelector('[data-role="resize"]'),Ut=!1,It={x:0,y:0,width:0,height:0},Ha=a=>{if(!i)return;a.stopPropagation();let d=wt()??{width:440,height:300};Ut=!0,It={x:a.clientX,y:a.clientY,width:d.width,height:d.height},Mt?.setPointerCapture?.(a.pointerId)},Na=a=>{if(!Ut||!i)return;let d=re({width:It.width+(a.clientX-It.x),height:It.height+(a.clientY-It.y)},m());i.style.width=`${d.width}px`,i.style.height=`${d.height}px`,i.style.maxHeight="none",f()},Ra=a=>{Ut&&(Ut=!1,Mt?.releasePointerCapture?.(a.pointerId),pa(),O())};Mt?.addEventListener("pointerdown",Ha),Mt?.addEventListener("pointermove",Na),Mt?.addEventListener("pointerup",Ra);let ze=typeof ResizeObserver>"u"?null:new ResizeObserver(()=>{Lt||f()});return ze&&i&&ze.observe(i),X(),Bt(!0),{trigger:()=>{if(z){st(),jt(),rt&&(rt.phase==="running"||rt.phase==="paused")&&$?.apply(rt),$?.sync();return}h.status==="idle"?(st(),$a()):(h.status==="prompt-history"||h.status==="result"||h.status,st())},open:a=>{st(),a==="history"?Wt():a==="batch"?z&&(jt(),rt&&(rt.phase==="running"||rt.phase==="paused")&&$?.apply(rt),$?.sync()):a==="lexicon"?de("list"):h.status==="idle"&&!z&&ye().then(()=>X())},toast:a=>U(a),destroy:()=>{g=!0,et("panel",!1),et("cite",!1),document.removeEventListener("keydown",fe,!0),document.removeEventListener("click",We,!0),window.removeEventListener("resize",kt),window.visualViewport?.removeEventListener("resize",kt),window.visualViewport?.removeEventListener("scroll",kt),window.clearTimeout(xe),ze?.disconnect(),ft?.disconnect(),ie?.close(),q?.close(),$?.destroy(),n.remove()}}}var oa="third-party-link";function sa(t){let e=window.__DA_ANDROID__;if(e?.openExternal)try{e.openExternal(t);return}catch{}try{window.open(t,"_blank","noopener,noreferrer")}catch{}}function Ce(t){return t==="douban.com"||t.endsWith(".douban.com")||t==="doubanio.com"||t.endsWith(".doubanio.com")}function No(t){try{let e=new URL(t,typeof location<"u"?location.href:"https://www.douban.com/");if(!Ce(e.host.toLowerCase()))return null;let n=e.pathname.toLowerCase();if(!(n.startsWith("/link2")||n.startsWith("/link/")||n.startsWith("/j/url")||n.startsWith("/redirect")))return null;let s=e.searchParams.get("url")??e.searchParams.get("target")??e.searchParams.get("to");if(!s)return null;let r=s;try{r=decodeURIComponent(s)}catch{}if(r=r.trim(),!/^https?:\/\//i.test(r))return null;let b=new URL(r);return Ce(b.host.toLowerCase())?null:r}catch{return null}}function Ro(t){try{return new URL(t).host}catch{return t}}function ra(t){return document.querySelector(`[data-da="${oa}"]`)?.remove(),new Promise(e=>{let n=document.createElement("div");n.dataset.da=oa,n.style.cssText='position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.42);display:flex;align-items:center;justify-content:center;padding:20px;box-sizing:border-box;font:14px/1.5 system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif',n.innerHTML=`
      <div role="dialog" aria-modal="true" style="
        width:100%;max-width:360px;background:#fff;color:#1f2328;border-radius:14px;
        box-shadow:0 16px 48px rgba(0,0,0,.32);padding:16px;box-sizing:border-box">
        <div style="font-weight:700;font-size:15px;margin-bottom:6px">\u63A2\u6D4B\u5230\u7B2C\u4E09\u65B9\u94FE\u63A5</div>
        <div style="color:#6b7770;font-size:12.5px;word-break:break-all;margin-bottom:14px">${Ro(t)}</div>
        <div style="display:flex;gap:8px;justify-content:flex-end">
          <button data-act="cancel" style="
            flex:0 0 auto;padding:9px 16px;border-radius:9px;border:1px solid #e3e6ea;
            background:transparent;color:#6b7770;font:600 13px/1 system-ui,sans-serif">\u53D6\u6D88</button>
          <button data-act="open" style="
            flex:0 0 auto;padding:9px 16px;border-radius:9px;border:1px solid #00b51d;
            background:#00b51d;color:#fff;font:700 13px/1 system-ui,sans-serif">\u7528\u6D4F\u89C8\u5668\u6253\u5F00</button>
        </div>
      </div>`;let o=document.documentElement.classList.contains("da-app-dark"),s=n.firstElementChild;if(s&&o){s.style.background="#1b1f24",s.style.color="#e6e8eb";let i=s.children[1];i&&(i.style.color="#9aa4af")}let r=i=>{n.remove(),document.removeEventListener("keydown",b,!0),e(i)},b=i=>{i.key==="Escape"&&(i.stopPropagation(),r(!1))};n.addEventListener("click",i=>{let y=i.target;if(y===n){r(!1);return}let j=y.closest("[data-act]")?.dataset.act;j==="cancel"?r(!1):j==="open"&&r(!0)}),document.addEventListener("keydown",b,!0),(document.body||document.documentElement).appendChild(n)})}function ia(){let t=window;t.__daThirdPartyLink||(t.__daThirdPartyLink=e=>{let n=(e??"").trim();/^https?:\/\//i.test(n)&&ra(n).then(o=>{o&&sa(n)})})}function la(){let t=window;t.__daThirdPartyIntercepted||(t.__daThirdPartyIntercepted=!0,document.addEventListener("click",e=>{if(e.defaultPrevented)return;let n=e.target;if(!n||n.closest("#douban-ai-analyzer-host, #da-native-root, #da-quick-nav-host"))return;let o=n.closest("a[href]");if(!o)return;let s=o.getAttribute("href")??"";if(!/^https?:\/\//i.test(s))return;let r=No(s),b=r??s;if(!r)try{if(Ce(new URL(s).host.toLowerCase()))return}catch{return}e.preventDefault(),e.stopPropagation(),ra(b).then(i=>{i&&sa(b)})},!0))}var Do=/douban\.com\/group\/topic\/(\d+)/;function ca(){let t=window.location.href,e=t.match(Do);return e?.[1]?{mode:"topic",topicId:e[1],url:`https://www.douban.com/group/topic/${e[1]}/`}:/douban\.com\/group\//i.test(t)&&Qt(t)?{mode:"group",url:t}:null}function Oo(){return document.title.replace(/\s*\(豆瓣\)\s*$/,"").trim()||"\u8C46\u74E3\u8BDD\u9898"}var ot=null,Pe="";function yt(){let t=ca();if(!t){ot?.destroy(),ot=null,Pe="";return}let e=t.mode==="topic"?`topic:${t.topicId}`:`group:${window.location.pathname}`;ot&&Pe===e||(ot?.destroy(),ot=aa({mode:t.mode,topicId:t.mode==="topic"?t.topicId:void 0,url:t.url,title:Oo(),postDate:t.mode==="topic"?Rt():""}),Pe=e)}yt();tn();typeof window.__DA_ANDROID__>"u"&&(ia(),la());window.__daOpenPanel=(t="panel")=>{yt(),ot?.open(t)};window.__daTriggerAnalysis=()=>{yt(),ot?.trigger()};window.__DA_PANEL_READY__=!0;{let t=window.CustomEvent??globalThis.CustomEvent;t&&window.dispatchEvent(new t("da:panel-ready"))}var Ot=null,Ae=new MutationObserver(()=>{document.body&&document.body!==Ot&&(Ot=document.body,Ae.observe(Ot,{childList:!0})),document.getElementById("douban-ai-analyzer-host")||yt()});Ae.observe(document.documentElement,{childList:!0});document.body&&(Ot=document.body,Ae.observe(Ot,{childList:!0}));var da=window.location.href,_e=()=>{window.location.href!==da&&(da=window.location.href,yt())};window.addEventListener("popstate",_e);window.addEventListener("hashchange",_e);typeof window.__DA_ANDROID__>"u"&&window.setInterval(_e,1500);async function Bo(){let t=ca();if(!t)return null;if(t.mode==="group"){let e=mt();return e?{groupId:e,groupName:pt()}:null}try{let e=await B({type:"topic:group",topicId:t.topicId}),n=e?.groupId??"";return n?{groupId:n,groupName:e?.groupName??""}:null}catch{return null}}chrome.runtime.onMessage.addListener((t,e,n)=>{if(t?.type==="trigger-analysis"){yt(),ot?.trigger(),n({ok:!0});return}if(t?.type==="da:selection-add"){let s=String(t.text??"").trim().slice(0,20);if(!s){n({ok:!1,error:"\u6CA1\u6709\u9009\u4E2D\u6587\u5B57"});return}return(async()=>{yt();let r=await Bo();if(!r){ot?.toast("\u52A0\u5165\u8BCD\u5178\u5931\u8D25\uFF1A\u53EA\u5728\u5C0F\u7EC4\u9875\u6216\u8BDD\u9898\u9875\u53EF\u7528"),n({ok:!1,error:"not a group page"});return}try{await B({type:"lexicon:add",groupId:r.groupId,groupName:r.groupName,canonical:s,aliases:[]}),ot?.toast(`\u5DF2\u52A0\u5165\u672C\u7EC4\u8BCD\u5178\uFF1A${s}`),n({ok:!0})}catch(b){let i=b instanceof Error?b.message:String(b);ot?.toast(`\u52A0\u5165\u8BCD\u5178\u5931\u8D25\uFF1A${i}`),n({ok:!1,error:i})}})(),!0}let o=t?.type==="panel:open"?t.target??"panel":null;if(o){yt(),ot?.open(o),n({ok:!0});return}if(t?.type==="douban:fetch"&&t.url)return(async()=>{try{let s=await fetch(t.url,{credentials:"include",signal:AbortSignal.timeout(3e4)});n({ok:!0,status:s.status,body:await s.text()})}catch(s){n({ok:!1,error:s instanceof Error?s.message:String(s)})}})(),!0});})();
