# Issue 30: [Ticket 2 / P0b] 正文分层字数、第二人称观察者分号口吻与拉流首评检查

## 元数据
- **Parent**: [小红书图文笔记技能与工作流 V2 优化方案计划 (Plan)](../plans/2027-01-01-xhs-note-operator-v2-plan.md)
- **PRD**: [小红书图文笔记技能与工作流 V2 规约 (SPEC-NOTE-OPERATOR-V2)](../specs/2027-01-01-xhs-note-operator-v2-spec.md)
- **Target Files**:
  - `.agent/skills/xhs-note-operator/references/01_创作铁律与双轨打法.md`
  - `.agent/skills/xhs-note-operator/references/02_合规审查与机审手册.md`
  - `.agent/skills/xhs-note-operator/scripts/refine-notes.js`
- **Blocked by**: [#44 (Ticket 1)](https://github.com/YunGuQi/TestWeb/issues/44) (P0a 版本分流框架与规则前置就绪)
- **Status**: `closed`
- **GitHub Issue**: [#45 (Ticket 2)](https://github.com/YunGuQi/TestWeb/issues/45)

---

## 一、需求背景与目标

作为解冻后第二刀（**P0b：纯正文信息量与互动梯子变量**，待 `P0a` 数据观察后上线），本工单在 `refine-notes.js` 的 `v2` 分支内落地：
1. **正文按打法分层字数**：`答题预览 / 轻观点卡` 扩展至 `60~120` 字，`3C` 扩展至 `60~100` 字，`微切片 <= 60` 字不变；
2. **第二人称观察者分账号口吻**：区分老号（`安安_`）与新号（`新号_`）口吻边界，避免把合法观察者共鸣误判为机械说教；
3. **拉流首评互动梯子检查**：在严守 `FULL_VERSION_BAN` 红线基础上，校验拉流轨首评是否具备有效站队/互动价值。

---

## 二、代码与文件锚点 (CodeGraph & File Anchors)

1. **`.agent/skills/xhs-note-operator/scripts/refine-notes.js`**：
   - `checkBody` (L798-L963)：
     - 第二人称说教句式排查 (L866-L872)：当前对非引号内 `SD.PREACHY_PATTERN` 统一提示“建议换为第一人称叙事”，V2 需兼容合法第二人称观察者口吻并结合账号轨分级；
     - `checkCard` (L1162-L1226)：单卡置顶首评（`pinnedComment`）检查入口；
   - `runCli` 篇幅硬上限与 WARN 区间 (L2106-L2130)：
     - 当前 `晒单直给 > 80` 硬阻断 (L2115)、`答题预览 / 轻观点卡 > 60` 仅 WARN (L2125)，需在 `v2` 分支下按新分层区间重构。
2. **`.agent/skills/xhs-note-operator/references/01_创作铁律与双轨打法.md` (L27-L87)** & **`references/02_合规审查与机审手册.md` (L22)**：
   - 更新字数分层表、老号/新号观察者口吻规范、拉流首评规范。

---

## 三、具体任务拆解 (What to build)

1. **更新 `01` / `02` 规范**：
   - 固化 V2 正文分层字数口径：`微切片 <= 60`、`3A 20~70`、`3C 60~100`、`答题预览 / 轻观点卡 60~120`、`真机截屏 / Larus海报 15~60`；
   - 固化老号（`安安_`）与新号（`新号_`）第二人称观察者口吻边界及正反例；
   - 固化拉流轨首评互动梯子写法与 `FULL_VERSION_BAN` 红线。
2. **升级 `refine-notes.js`（仅 `v2` 分支生效）**：
   - **分层字数门禁**：在 `v2` 下对 `晒单直给 (3C)` 上限放宽至 `100` 字（`3A` 仍提示 `<= 70`）、对 `答题预览 / 轻观点卡` 校验 `60~120` 区间（超 `120` 阻断，低于 `60` 给出信息量不足 `WARN`）；`v1` 行为完全保持不变；
   - **分账号观察者口吻检查**：解析文件头 `账号=` 或 CLI `--account`，在 `v2` 下区分老号/新号口吻，合法观察者第二人称免误报，机械说教命令句仍保留提示/拦截；
   - **拉流首评检查**：对 `轨=拉流` 且存在 `pinnedComment` 的卡片，校验其不触碰 `FULL_VERSION_BAN` 且非空洞水评（过短或无互动指向给 `WARN`）。
3. **回归与正反样张实测**：
   - 验证 `v1` 模式零回退；
   - 验证 `v2` 下 `90` 字 `3C` 卡、`100` 字 `轻观点卡`、`安安_/新号_` 观察者口吻、合法拉流首评均 `exit 0`；超 `120` 字观点卡或导流首评 `exit 1`。

---

## 四、验收准则 (Acceptance Criteria, AC)

- [x] **AC-1 (P0b 字数分层生效)**：`v2` 模式下，`答题预览`/`轻观点卡` `60~120` 字 `exit 0`、超 `120` 字 `exit 1`；`3C` `60~100` 字 `exit 0`、超 `100` 字 `exit 1`；`微切片` 超 `60` 字仍 `exit 1`；`v1` 模式完全不受影响。
- [x] **AC-2 (分账号观察者口吻)**：能识别文件头/CLI 账号轨（`安安_` / `新号_`），合法第二人称观察者句式不被误报说教，机械命令句正常提示。
- [x] **AC-3 (拉流首评检查)**：拉流轨合法站队首评 `exit 0`；含 `FULL_VERSION_BAN`（如「完整版」「主页店铺」）首评 `exit 1`。
- [x] **AC-4 (外部测试绿灯)**：`cd design/xhs-draft-console && npx vitest run` 全量通过；临时测试样张已清理。
