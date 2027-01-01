# Issue 34: [Ticket 6 / 加固] 修复商品哨兵值跨层 Bug 与补齐 V2 持久化自动化测试

## 元数据
- **Parent**: [小红书图文笔记技能与工作流 V2 优化方案计划 (Plan)](../plans/2027-01-01-xhs-note-operator-v2-plan.md)
- **PRD**: [小红书图文笔记技能与工作流 V2 规约 (SPEC-NOTE-OPERATOR-V2)](../specs/2027-01-01-xhs-note-operator-v2-spec.md)
- **Target Files**:
  - `design/xhs-draft-console/lib/md/parse.ts`（L196 `goodsKeyword` 哨兵值归一化）
  - `.agent/skills/xhs-note-operator/scripts/draft-one-card.js`（L102 `goodsKeyword` 入口防御归一化）
  - `design/xhs-draft-console/tests/`（新增 V2 持久化单元测试与金样本，如 `xhs-note-v2.test.ts`）
- **Status**: `closed`

---

## 一、需求背景与目标

经 `/testing` 自查与小白联合审查，发现 1 个跨层接缝 Bug 与 4 类持久化测试缺口：
1. **实锤跨层 Bug**：`parse.ts` 将 MD 元数据 `商品=无(拉流不挂车)` 原样透传给 `draft-one-card.js`，导致拉流不挂车卡片在创作者后台误触发搜品；
2. **持久化自动化测试缺失**：`refine-notes.js` V2、`draft-one-card.js` 新分支、`render_xhs.mjs --strict` 正负例、以及 `.agent/skills` 与 `.cursor/skills` 同步一致性均缺持久化测试锁死。

---

## 二、具体任务拆解 (What to build)

1. **修复 `goodsKeyword` 哨兵值双层归一化**：
   - 在 `design/xhs-draft-console/lib/md/parse.ts` 抽出或调用归一化函数，将 `无`、`无(拉流不挂车)`、`不挂车`（含全半角空格）统一归一化为 `""`；
   - 在 `.agent/skills/xhs-note-operator/scripts/draft-one-card.js` 入口处做同样防御归一化，确保即使旧 JSON 直接传入哨兵值也跳过商品步骤；
   - 新增跨层测试验证 MD 原文 `商品=无(拉流不挂车)` ➔ `parse.ts` ➔ `draft-one-card.buildSteps` 全链路跳过搜品步骤。
2. **补齐 `refine-notes.js` V1/V2 持久化单测与金样本**：
   - 覆盖：`v1/v2` 版本解析优先级与脏输入（`规则版本：v2`、大小写、非法值 `exit 1`）；V1 与 V2 离线金样本；`v2` 标签 `5~7` 分槽及 `tags[2]` 兜底/公域大词隔离；混合打法字数边界（`60/61`、`100/101`、`120/121`）；直白标题占比边界；未知账号默认回退玩家口吻；拉流首评检查。
3. **补齐 `draft-one-card.js` 与 `render_xhs.mjs --strict` 持久化单测**：
   - `draft-one-card.js`：`coverType="image"` + 有/空 `goodsKeyword`、哨兵值 `goodsKeyword`、旧 `text` 默认向后兼容；
   - `render_xhs.mjs --strict`：补测 3 个负向拦截用例（高度 `> 1440px`、含外部 CDN 请求、破图 `<img>`），均断言 `exit 1` 且 stderr/stdout 包含具体失败原因；
   - 校验 `.agent/skills/xhs-note-operator/scripts/draft-one-card.js` 与 `.cursor/skills/xhs-note-operator/scripts/draft-one-card.js` 内容/链接一致。

---

## 三、验收准则 (Acceptance Criteria, AC)

- [x] **AC-1 (哨兵值双层修复与跨层测试)**：`parse.ts` 与 `draft-one-card.js` 均能将 `无` / `无(拉流不挂车)` / `不挂车` 归一化为空并跳过搜品，且有跨层集成测试覆盖。
- [x] **AC-2 (V2 机审持久化单测全覆盖)**：涵盖版本路由/脏输入、V1/V2 金样本、标签与 `tags[2]`、混合字数边界、直白占比、账号口吻回退、拉流首评。
- [x] **AC-3 (`render_xhs.mjs --strict` 负例拦截)**：高度超限、外链、破图 3 个负例均稳定 `exit 1` 并报出明确错误原因。
- [x] **AC-4 (全仓测试与园丁全绿)**：`cd design/xhs-draft-console && npx vitest run` 全量 PASS；`node scripts/gardener-check.mjs --root . --json` PASS；临时测试产物已清理。
