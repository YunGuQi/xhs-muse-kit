# Issue 33: [Ticket 5 / P1] draft-one-card.js coverType=image 分支与 --mode image 全链路验证

## 元数据
- **Parent**: [小红书图文笔记技能与工作流 V2 优化方案计划 (Plan)](../plans/2027-01-01-xhs-note-operator-v2-plan.md)
- **PRD**: [小红书图文笔记技能与工作流 V2 规约 (SPEC-NOTE-OPERATOR-V2)](../specs/2027-01-01-xhs-note-operator-v2-spec.md)
- **Target Files**:
  - `.agent/skills/xhs-note-operator/SKILL.md`
  - `.agent/skills/xhs-note-operator/references/03_交付规范与推板参数.md`
  - `.agent/skills/xhs-note-operator/scripts/draft-one-card.js`
  - `.agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs`（**只读核验，严禁修改**）
- **Blocked by**: [#46 (Ticket 3)](https://github.com/YunGuQi/TestWeb/issues/46), [#47 (Ticket 4)](https://github.com/YunGuQi/TestWeb/issues/47) (P1 拟物与图鉴 PNG 产物规范就绪)
- **Status**: `closed`
- **GitHub Issue**: [#48 (Ticket 5)](https://github.com/YunGuQi/TestWeb/issues/48)

---

## 一、需求背景与目标

当 `微切片` 等打法开始使用拟物 UI PNG 作为封面，且 `拉流轨` 需要自动生成不挂车的草稿步骤时，现役 `draft-one-card.js` 存在两个硬阻塞：
1. 强制 `coverLines` 必填且必走「文字配图」步骤（`cover_open_inject` → `cover_pick_first` → `cover_next`），无法直接传拟物 PNG 当封面；
2. 强制 `goodsKeyword` 必填且必走 `original_and_goods` 选品步骤，拉流轨无商品时会报错阻塞。

本工单在**保持默认 `coverType: "text"` 与外部测试 100% 向下兼容**的前提下，为 `draft-one-card.js` 新增 `coverType: "text" | "image"` 分支与 `goodsKeyword` 可选能力，更新 `03_交付规范与推板参数.md`，并完成微切片拟物 PNG 统一走 `upload-copy-board.mjs --mode image` 的全链路验证。

---

## 二、代码与文件锚点 (CodeGraph & File Anchors)

1. **`.agent/skills/xhs-note-operator/scripts/draft-one-card.js`**：
   - 文件头 Schema 注释 (L17-L18)：`{ id, coverLines[], title, body, tags[], imageSlice, goodsKeyword, ... }`，需补充 `coverType?` 与 `goodsKeyword?`。
   - `buildSteps` (L81-L934)：
     - 封面文字配图步骤：`cover_open_inject` (L120) ~ `cover_next` (L296) ~ `slice_upload` (L360)；需按 `coverType === 'image'` 分支跳过文字配图，直接走图片直传步骤。
     - `original_and_goods` (L678-L743)：当 `goodsKeyword` 为空时跳过「添加商品」与「已选择 1」勾选逻辑。
   - `main` (L936-L980)：参数校验 L946-L949 当前强制 `if (!card.coverLines?.length)` 和 `if (!card.goodsKeyword)`，需按 `coverType` 与 `goodsKeyword` 可选规则重构。
2. **外部契约测试（严禁破坏）**：
   - `design/xhs-draft-console/tests/topics-robustness.test.ts` (L5-L390)
   - `design/xhs-draft-console/tests/native-input.test.ts` (L108-L118)
   - `design/xhs-draft-console/lib/md/parse.ts`
3. **边界锁定文件（严禁修改）**：
   - `.agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs`

---

## 三、具体任务拆解 (What to build)

1. **升级 `draft-one-card.js`**：
   - `coverType` 默认值为 `'text'`；仅允许 `'text' | 'image'`（非法值显式报错）；
   - **`coverType === 'text'`**：保持现有全部步骤与校验逻辑 100% 不变（`coverLines` 必填）；
   - **`coverType === 'image'`**：`coverLines` 可选；跳过 `cover_open_inject` / 选第一张基础模板 / `cover_next`，直接生成本地图片 PNG 上传等待步骤（兼容多图/单图切片），随后正常执行 `title_body` → `tags` → `platform_schedule` → `save_draft`；
   - **`goodsKeyword` 可选**：`goodsKeyword` 非空时保留 `original_and_goods` 原创声明 + 搜品选 1 逻辑；`goodsKeyword` 为空时跳过搜品选品步骤（不阻塞拉流轨不挂车存稿），并在 `payload.invariants` 中准确反映实际启用约束；
   - 严禁引入 `MouseEvent` / `PointerEvent`，确保 `topics-robustness.test.ts` 与 `native-input.test.ts` 全绿。
2. **更新 `03_交付规范与推板参数.md` 与 `SKILL.md`**：
   - 明确微切片拟物 PNG 统一走 `upload-copy-board.mjs --mode image --cards-dir ...`；纯文本文字配图微切片仍走 `--mode text`；
   - 补充 `draft-one-card.js` `coverType` 与 `goodsKeyword` 可选说明。
3. **全链路验证**：
   - 构造临时 JSON 样本实跑 `draft-one-card.js` 覆盖 3 种组合：
     1. 默认 `coverType="text"` + 有 `goodsKeyword`（向后兼容）；
     2. `coverType="image"` + 有 `goodsKeyword`（转化轨图卡/拟物）；
     3. `coverType="image"` + 无 `goodsKeyword`（拉流轨拟物不挂车）；
   - 验证 `upload-copy-board.mjs --mode image` 可无报错解析含拟物 PNG 切片的 V2 文案块（不向线上推脏数据）；
   - 运行 `cd design/xhs-draft-console && npx vitest run` 与 `node scripts/gardener-check.mjs --root . --json` 全绿。

---

## 四、验收准则 (Acceptance Criteria, AC)

- [x] **AC-1 (向后兼容零回归)**：不传 `coverType`（默认 `text`）且提供 `coverLines` + `goodsKeyword` 时，`draft-one-card.js` 输出的步骤 ID 序列与旧版完全一致。
- [x] **AC-2 (`coverType=image` 分支正确)**：传入 `coverType: "image"`（不传 `coverLines`）时，`buildSteps` 跳过 `cover_open_inject` / `cover_next` 等文字配图步骤，直接进入图片上传 + `title_body` + `tags` + `save_draft`，`exit 0` 生成合法 steps JSON。
- [x] **AC-3 (`goodsKeyword` 可选分支正确)**：传入空 `goodsKeyword`（拉流轨不挂车）时，跳过「添加商品」搜索与「已选择 1」校验，正常生成至 `save_draft`。
- [x] **AC-4 (全仓测试与园丁全绿)**：`cd design/xhs-draft-console && npx vitest run` 全量 PASS；`node scripts/gardener-check.mjs --root . --json` PASS；`upload-copy-board.mjs` 保持未修改；临时测试产物已清理。
