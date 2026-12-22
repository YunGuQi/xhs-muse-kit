---
name: xhs-note-operator
description: 小红书图文笔记与卡片生产线。触发：小红书图文文案、发帖合规机审、3:4 图文卡片、一图一题互动图、轻量盲选留白图。分支：文字版（SSOT对齐+微信原声/爆款白描+机审闭环）/ 图片版（观点卡片流+一图一题互动流+轻量盲选留白流+系列海报情绪流）。
---

# 小红书图文文案生产线 (XHS Note Operator)

## 模式路由闸门 (Mode Router)

若用户未指定模式，**必须先停机询问**（顺带确认目标测试、账号与篇数）：
1. **📝 文字版**：走微信原声流 + `refine-notes.js` 机审闭环（见「文字版工作流」）。
2. **🖼️ 图片版**：支持 **图模式一（观点卡片流）**、**图模式二（一图一题互动流）**、**图模式三（轻量盲选留白流）** 与 **图模式四（系列海报情绪流）**（见「图片版工作流」）。

用户已明确指定模式时，直接进入对应分支。

---

## 图片版工作流 (Image-Card Pipeline)

### 阶段 1：范围确认与草稿创作
1. **交互闸门定范围 (Gate 1)**：未获确认不得批量生成，停机确认四项：
   - **目标账号**：单选（`安安主号` / `微光` / `灵光` / `岛屿回音亭`）或各账号独立制作（参考 `design/accounts/<账号名>/profile.md`）；
   - **目标测试**：单一测试或跨测试组合；
   - **模式配比与篇数**：单选或混编四大图片模式及总篇数；
   - **交付范围**：是否导出 PNG 及同步手机复制板。
2. **创作草稿（本阶段仅读 [`references/07_图片版规范.md`](references/07_图片版规范.md)）**：
   - 核对目标测试 `docs/测试画像.md` 与 `07` 中的真源路径指针，锁定真实结果名与原版题目。
   - 严格遵循 `07` 的四条创作铁律与四模式定位完成文案与页面结构草稿。

### 阶段 2：渲染、机审与推板交付
草稿确认后，**再按指针读取 [`references/09_图片版交付与脚本.md`](references/09_图片版交付与脚本.md)**：
1. **排版与导图**：按 `09` 的页数规格、明暗能量配比与版式轮换要求，以 [`xhs-html`](../../.agents/skills/xhs-html/SKILL.md) 为主制作（按需选用 [`space-xhs-writer`](../../.agents/skills/space-xhs-writer/SKILL.md) / [`space-xhs-title`](../../.agents/skills/space-xhs-title/SKILL.md)；图模式四结合 [`gpt-image-2-style-library`](../gpt-image-2-style-library/SKILL.md) 与 [`references/08_系列海报模板_Larus.md`](references/08_系列海报模板_Larus.md)），并运行 `render_xhs.mjs` 导出 PNG。
2. **机审过检**：运行 `refine-notes.js --file "<路径>" --image-words` 直至 0 违规全绿。
3. **落盘与推板 (Gate 2)**：按账号落盘 `YYYY-MM-DD_<账号名>_发帖文案.md`，依 `09` 的 `upload-copy-board.mjs --mode image` 参数同步手机复制板并汇报验收。

---

## 文字版工作流 (Text-Note Pipeline)

### 阶段 1：范围确认与草稿创作
1. **交互闸门定范围与执行体 (Gate 1)**：停机确认四项：
   - **目标账号**：指定单个账号（`安安主号` / `微光` / `灵光` / `岛屿回音亭`）或各账号独立生成（对齐 `design/accounts/<账号名>/profile.md`）；
   - **产出维度**：单一测试（`design/product-docs/<测试名>/docs/`）或跨测试组合；
   - **产出路线**：发放率打底 / 人工指定结果 / 全量结果覆盖；
   - **执行体委派**：是否使用子代理执行文案编排。
2. **创作草稿（本阶段仅读 [`references/10_文字版创作铁律.md`](references/10_文字版创作铁律.md)）**：
   - 查阅目标测试 `docs/测试画像.md` 与 `10` 中的真源路径指针，提取核心痛点、结果名、真实维度分值与官方金句。
   - 严格遵循 `10` 的四条核心规则逐篇起草文案。

### 阶段 2：格式化、机审与推板交付
草稿确认后，**再按指针读取 [`references/11_文字版交付与机审.md`](references/11_文字版交付与机审.md)**：
1. **工作包与格式对齐**：按需运行 `make-workpack.js` / `make-plan.js`，按 `11` 的 ` ```text ` 块格式补齐封面、标题、正文实算字数、5 个标签、元数据行与置顶首评。
2. **机审闭环**：运行 `refine-notes.js`，若 `exit 1` 阻断则按需查阅 [`references/03_合规审查与自检.md`](references/03_合规审查与自检.md) 定向修复后重跑，直至 0 违规全绿。
3. **建档与推板 (Gate 2)**：按账号独立落盘 `design/product-docs/<测试名>/docs/YYYY-MM-DD_<账号名>_发帖文案.md`，依 `11` 的 `upload-copy-board.mjs --mode text` 同步手机复制板并汇报验收。
