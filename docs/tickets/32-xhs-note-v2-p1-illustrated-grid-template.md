# Issue 32: [Ticket 4 / P1] xhs-html 新增 1 套代表型多格图鉴模板与防泄底打样

## 元数据
- **Parent**: [小红书图文笔记技能与工作流 V2 优化方案计划 (Plan)](../plans/2027-01-01-xhs-note-operator-v2-plan.md)
- **PRD**: [小红书图文笔记技能与工作流 V2 规约 (SPEC-NOTE-OPERATOR-V2)](../specs/2027-01-01-xhs-note-operator-v2-spec.md)
- **Target Files**:
  - `.agents/skills/xhs-html/`（或已确认的 `xhs-html` 真源目录）
  - `.agent/skills/xhs-note-operator/references/01_创作铁律与双轨打法.md`（图鉴防泄底配比说明）
- **Blocked by**: [#46 (Ticket 3)](https://github.com/YunGuQi/TestWeb/issues/46) (复用 `xhs-html` 底座与 `render_xhs.mjs`)
- **Status**: `closed`
- **GitHub Issue**: [#47 (Ticket 4)](https://github.com/YunGuQi/TestWeb/issues/47)

---

## 一、需求背景与目标

为丰富 `答题预览` / `轻观点卡` / `晒单直给` 的图卡表现力并严格防止“一图剧透全套结果”，本工单在 `xhs-html` 新增 1 套**代表型多格图鉴模板**（支持 8 格露 4 格 / 9 格露 4~5 格），复用项目既有角色/城市/物种 IP 资产，内置半遮罩/剪影防泄底机制并完成离线打样验收。

---

## 二、代码与文件锚点 (CodeGraph & File Anchors)

1. **既有同源 IP 资产目录（必须复用，严禁现编或 AI 伪字）**：
   - `design/test-platform/public/images/cities/`（性格城市匹配 16 城 PNG）
   - `design/test-platform/public/images/destiny-lover/`（命定恋人 16 型 PNG）
   - `design/test-platform/public/images/love-species/`（恋爱物种 18 种 PNG）
   - `design/test-platform/public/images/family-origin/`（大女主觉醒 `r1~r6.png`）
   - `design/product-docs/深度情绪内耗/assets/千帆/v2_3x4/`（情绪内耗无字 IP 插画）
2. **`.agent/skills/xhs-note-operator/references/03_交付规范与推板参数.md` (L58-L62, L118)**：
   - `render_xhs.mjs` `1080×1440` 规格与防泄底红线。

---

## 三、具体任务拆解 (What to build)

1. **开发 `illustrated-grid` 代表型多格图鉴模板**：
   - 支持 **`8 格露 4 格`（2×4）** 与 **`9 格露 4~5 格`（3×3）** 两种网格布局切换；
   - **公开格**：展示真实结果名（来自真源）+ 复用本地 IP 图像 + 1 句短标签/特征锚点；
   - **未公开格（防泄底硬机制）**：强制渲染半透明磨砂遮罩 / 纯色剪影轮廓 + 锁头/问号角标，隐藏完整结果名与核心解析，严禁一次露完所有结果。
2. **接入本地资产路径校验**：确保所有 `<img>` 均使用本地相对/绝对文件路径（无外链），缺失图像时显式报错而非空白破图。
3. **离线打样与 `render_xhs.mjs` 验收**：
   - 选取至少 1 个测试（如 `love-species` 或 `city`）生成离线图鉴打样并导出 `1080×1440` PNG；
   - 确认防泄底遮罩生效、图片无拉伸变形、无文字越界。

---

## 四、验收准则 (Acceptance Criteria, AC)

- [x] **AC-1 (双网格与防泄底机制)**：`illustrated-grid` 模板支持 8 格（露 4 格）与 9 格（露 4~5 格）模式，未公开格子均带有剪影或半遮罩防泄底样式，不泄露完整结果。
- [x] **AC-2 (真源资产复用与无外链)**：离线打样 100% 复用项目既有本地 PNG 资产，HTML 内零外部 URL。
- [x] **AC-3 (渲染规格达标)**：经 `render_xhs.mjs --strict` 导出 `1080×1440` PNG，`.sheet` 高度 `<= 1440px`，图片完整无破图、无文字溢出，临时测试产物已清理。
