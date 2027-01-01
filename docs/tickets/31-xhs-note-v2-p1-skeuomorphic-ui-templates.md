# Issue 31: [Ticket 3 / P1] xhs-html 新增 3 套高保真拟物 UI 模板与离线打样

## 元数据
- **Parent**: [小红书图文笔记技能与工作流 V2 优化方案计划 (Plan)](../plans/2027-01-01-xhs-note-operator-v2-plan.md)
- **PRD**: [小红书图文笔记技能与工作流 V2 规约 (SPEC-NOTE-OPERATOR-V2)](../specs/2027-01-01-xhs-note-operator-v2-spec.md)
- **Target Files**:
  - `.agents/skills/xhs-html/`（或阶段 3 施工前确认的 `xhs-html` 真源目录及 `scripts/render_xhs.mjs`）
  - `.agent/skills/xhs-note-operator/references/01_创作铁律与双轨打法.md`（补充拟物封面骨架配比）
- **Blocked by**: [#45 (Ticket 2)](https://github.com/YunGuQi/TestWeb/issues/45) (P0b 完成；注：离线模板打样可在冻结期先做离线准备，但正式入生产须在 P1 阶段解冻后)
- **Status**: `closed`
- **GitHub Issue**: [#46 (Ticket 3)](https://github.com/YunGuQi/TestWeb/issues/46)

---

## 一、需求背景与目标

为提升拉流轨与转化轨封面的首屏停滑率，本工单在 `xhs-html` 新增 3 套高保真拟物 UI 模板（微信对话、手机备忘录/便利贴、账单小票），支持纯内联 HTML/CSS 渲染并通过 `render_xhs.mjs` 导出 `1080×1440` PNG，完成离线视觉打样与高度防越界验收。

> **前置核对提示**：阶段 2 摸底发现当前工作区 `.agents/skills/` 与全局 `C:\Users\GU\.agents\skills` 下尚无 `xhs-html` 目录及 `render_xhs.mjs` 实体文件（仅 `03_交付规范与推板参数.md` L61 有引用）。阶段 3 施工前须确认 `xhs-html` 既有真源位置或依规新建 `.agents/skills/xhs-html/` 与 `scripts/render_xhs.mjs`。

---

## 二、代码与文件锚点 (CodeGraph & File Anchors)

1. **`.agent/skills/xhs-note-operator/references/03_交付规范与推板参数.md` (L22-L31, L58-L62)**：
   - 明暗能量配比（深暗底色 `<= 1/2`）与版式骨架轮换要求；
   - `render_xhs.mjs` 调用契约：`1080×1440` `.sheet` 画布、纯内联 CSS 与本地资源、无外链、`--strict` 高度防越界。
2. **`.agent/skills/xhs-note-operator/references/01_创作铁律与双轨打法.md` (L27-L37)**：
   - 拟物封面作为 `微切片` 等打法的高停滑视觉载体，须在 `01` 明确配比。

---

## 三、具体任务拆解 (What to build)

1. **确认/落盘 `xhs-html` 模板工程底座**：定位或新建 `.agents/skills/xhs-html/` 及 `render_xhs.mjs`（Headless Chromium 导出 `1080×1440` PNG，严格校验每张 `.sheet` 高度 `<= 1440px`、无外部网络请求）。
2. **开发 3 套高保真拟物 UI 模板（纯内联 HTML/CSS）**：
   - **模板 1：`wechat-chat`（微信对话截屏拟物模板）**：还原真实气泡圆角与尾尖、时间戳、收发双方昵称/头像占位、克制顶栏/底栏，文字字号适配小红书信息流可读性；
   - **模板 2：`memo-note`（手机备忘录 / 便利贴拟物模板）**：支持纸张纹理/网格底、清单勾选框、荧光笔高亮/手写批注层次，深浅主题可控；
   - **模板 3：`receipt-bill`（账单小票拟物模板）**：支持热敏纸锯齿上下边缘、等宽对齐条目、分隔虚线、总计/情绪备注与印章角标（严禁内置伪百分位或违规词）。
3. **离线打样与视觉盲审**：
   - 为每套模板生成至少 1 组离线打样 HTML 与 `1080×1440` PNG；
   - 检查无字重叠、无裁切溢出、无 AI 伪文字、深暗底色合规；验收后清理临时调试目录（或保留标准样例）。
4. **同步 `01_创作铁律与双轨打法.md`**：补充 3 套拟物 UI 模板在批次中的使用配比说明。

---

## 四、验收准则 (Acceptance Criteria, AC)

- [x] **AC-1 (3 套模板可独立渲染)**：`wechat-chat`、`memo-note`、`receipt-bill` 3 套模板均为纯内联 HTML/CSS、零外部 CDN 依赖。
- [x] **AC-2 (物理规格与防越界全绿)**：经 `render_xhs.mjs --strict` 导出 3 套离线打样 PNG，分辨率严格 `1080×1440`，所有 `.sheet` 高度 `<= 1440px`，零报错。
- [x] **AC-3 (视觉质量盲审 PASS)**：3 套打样 PNG 字号清晰、排版无遮挡/溢出、无伪百分位及医疗/导流禁词；临时测试产物已清理。
