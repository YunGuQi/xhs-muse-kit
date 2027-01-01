# Issue 28: [Ticket 0] 冻结期现行批次旁路标注与对照基线建立

## 元数据
- **Parent**: [小红书图文笔记技能与工作流 V2 优化方案计划 (Plan)](../plans/2027-01-01-xhs-note-operator-v2-plan.md)
- **PRD**: [小红书图文笔记技能与工作流 V2 规约 (SPEC-NOTE-OPERATOR-V2)](../specs/2027-01-01-xhs-note-operator-v2-spec.md)
- **Target Files**:
  - `.agent/skills/xhs-note-operator/references/04_分发排期与7天复盘.md`（可选增加基线标注字段说明）
  - 冻结期基线台账（落盘至对应测试或复盘归档，如 `design/product-docs/` 下只读标注记录，**严禁修改现行已发/待发文案卡块**）
- **Blocked by**: 无（冻结期立即可执行）
- **Status**: `closed`
- **GitHub Issue**: [#43 (Ticket 0)](https://github.com/YunGuQi/TestWeb/issues/43)

---

## 一、需求背景与目标

当前处于冻结期，严禁直接切换生产变量。为确保解冻后 `P0a → P0b → P1` 三刀单变量迭代可归因、可对比，本工单在不修改任何现行脚本与线上文案的前提下，对现行批次进行**只读旁路标注**（标题直白类型、标签槽位数、正文去标点字数、封面骨架），建立 V1 对照基线。

---

## 二、代码与文件锚点 (File & Function Anchors)

1. **`.agent/skills/xhs-note-operator/scripts/refine-notes.js`**：
   - `countBodyCharsNoPunctuation` (L23-L27)：正文去标点实算字符数唯一口径。
2. **`.agent/skills/xhs-note-operator/references/04_分发排期与7天复盘.md` (L46-L58)**：
   - 7 天出单与拉流归因追踪表（6 列周简表），可作为基线字段扩展落点。
3. **`.agent/skills/xhs-note-operator/references/03_交付规范与推板参数.md` (L102-L112)**：
   - 各测试 `testId` 对照表（`family-origin`、`emo`、`destiny-lover`、`city`、`love-species`、`xiyou`）。

---

## 三、具体任务拆解 (What to build)

1. **抽样盘点现行 V1 批次**：选取最近 1~2 个完整现行批次（覆盖拉流轨与转化轨），逐篇读取其 `cardId`、标题、标签、正文与载体类型。
2. **执行只读旁路标注**：严格按 PRD §3.1 契约，使用 `countBodyCharsNoPunctuation` 同口径统计字数，标注每篇的：
   - `直白标题类型`（`痛点直白` | `结果直白` | `悬念隐喻` | `场景情绪`）
   - `标签数`
   - `正文去标点字数`
   - `封面骨架`（`纯色大字` | `真机实截` | `千帆02复用` | `HTML试玩卡` | `HTML观点卡` | `Larus海报`）
   - `归因指标快照`（已有曝光/点击/评论/收藏/商卡/订单数据则回填，暂无则标 `-`）
3. **统计 V1 基线分布**：汇总现行直白标题占比、正文平均/中位字数、各封面骨架占比，作为 `P0a/P0b/P1` 上线后的对照基准线。
4. **同步字段说明（可选小改）**：在 `04_分发排期与7天复盘.md` 补充 `标题直白类型` 与 `封面骨架` 归因字段口径说明（不影响现有 6 列周简表使用）。

---

## 四、验收准则 (Acceptance Criteria, AC)

- [x] **AC-1 (零生产扰动)**：`git diff` 核验未修改任何历史/现行文案卡块、未修改 `refine-notes.js` / `draft-one-card.js` / `upload-copy-board.mjs`。
- [x] **AC-2 (基线标注完整)**：输出完整现行批次旁路标注表，每篇均包含 `cardId`、`直白标题类型`、`标签数`、`正文去标点字数`、`封面骨架` 五项字段且字数口径与 `countBodyCharsNoPunctuation` 一致。
- [x] **AC-3 (汇总基线结论)**：产出 V1 基线汇总统计（直白标题占比、各打法字数区间、封面骨架分布），可直接用于 `P0a` 上线前后对比。
