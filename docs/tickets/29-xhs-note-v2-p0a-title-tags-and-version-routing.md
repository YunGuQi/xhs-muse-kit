# Issue 29: [Ticket 1 / P0a] refine-notes.js 版本分流、标题直白占比与 5~7 标签分槽

## 元数据
- **Parent**: [小红书图文笔记技能与工作流 V2 优化方案计划 (Plan)](../plans/2027-01-01-xhs-note-operator-v2-plan.md)
- **PRD**: [小红书图文笔记技能与工作流 V2 规约 (SPEC-NOTE-OPERATOR-V2)](../specs/2027-01-01-xhs-note-operator-v2-spec.md)
- **Target Files**:
  - `.agent/skills/xhs-note-operator/SKILL.md`
  - `.agent/skills/xhs-note-operator/references/01_创作铁律与双轨打法.md`
  - `.agent/skills/xhs-note-operator/references/02_合规审查与机审手册.md`
  - `.agent/skills/xhs-note-operator/scripts/refine-notes.js`
  - `.agent/skills/xhs-note-operator/scripts/skill-data.js`（按需小改：标签分槽配置）
- **Blocked by**: [#43 (Ticket 0)](https://github.com/YunGuQi/TestWeb/issues/43) (基线建立)
- **Status**: `closed`
- **GitHub Issue**: [#44 (Ticket 1)](https://github.com/YunGuQi/TestWeb/issues/44)

---

## 一、需求背景与目标

作为解冻后第一刀（**P0a：纯文案与搜索入口变量，零生图成本**），本工单聚焦两件事：
1. 在 `refine-notes.js` 建立 **`v1 | v2` 规则版本分流机制**（CLI `--rules v1|v2` > 文件头 `规则版本=v2` > 默认 `v1`），保证所有历史 V1 批次零破坏通过，同时防止新 V2 批次偷懒退回旧 5 槽位；
2. 落地 V2 **标题直白占比要求** 与 **`5~7` 标签按轨道分槽规则**，同步更新 `SKILL.md`、`01`、`02` 规范。

---

## 二、代码与文件锚点 (CodeGraph & File Anchors)

1. **`.agent/skills/xhs-note-operator/scripts/refine-notes.js`**：
   - `checkCoverAndTitle` (L613-L793)：封面与标题单卡校验入口（含 `title.length > 20` 门禁 L617）。
   - `checkTags` (L968-L1041)：当前硬锁 `tags.length !== 5` (L970)，校验品牌词 `#位1` (L974)、品类词 `#位2` (L983)、结果名 `#位3` (L991-L1016) 与红线词 (L1019-L1035)。
   - `checkBatchCircuitBreakers` (L1304-L1714)：批次级校验汇总入口，可挂载 V2「批次直白标题占比」检查。
   - `runCli` (L1716-L2374)：CLI 参数解析（L1717-L1724 当前仅解析 `--file` / `--fix` / `--image-words`），需新增 `--rules` 与文件头 `规则版本=` 解析。
2. **`.agent/skills/xhs-note-operator/SKILL.md` (L6-L63)** & **`references/01_创作铁律与双轨打法.md` (L86)** & **`references/02_合规审查与机审手册.md` (L22)**：
   - 现行标签硬性写死 `5` 个，需更新为 V2 `5~7` 槽位与版本路由说明。

---

## 三、具体任务拆解 (What to build)

1. **实现 `refine-notes.js` 版本分流路由**：
   - 在 `runCli` 新增 `--rules v1|v2` 参数（非法值立即 `exit 1`）；
   - 若未传 `--rules`，扫描文稿前 30 行是否含 `规则版本=v2`（或 `rules=v2` / `> **规则版本**：v2`）；否则默认 `v1`；
   - 将 `ruleVersion` 透传给单卡校验与批次熔断函数；打印日志明确当前生效版本 `[规则版本: v1/v2]`。
2. **升级 `checkTags` 支持 V2 `5~7` 槽位按轨道分槽**：
   - `v1`：严格保持 `tags.length === 5`；
   - `v2`：要求 `5 <= tags.length <= 7`；锁定 `#位1 品牌词`、`#位2 品类词`、`#位3 结果名/拉流小工具场景词`，`#位4~#位7` 放行场景词/情绪词/长尾痛点词；全量 `5~7` 个标签仍过 `FULL_VERSION_BAN`、医疗词、伪百分位与硬悟道尾巴拦截。
3. **新增 V2 标题直白占比校验**：
   - 在 `01_创作铁律与双轨打法.md` 明确 V2 标题直白定义与单批占比下限（如 `>= 50%`）；
   - 在 `refine-notes.js`（仅 `v2` 且批次 `>= 4` 篇时）统计直白标题占比，低于阈值按规范输出阻断或 `WARN`（并在日志打印明细）。
4. **同步规范文档与回归测试**：
   - 更新 `SKILL.md`、`01_创作铁律与双轨打法.md`、`02_合规审查与机审手册.md`；
   - 构造临时 V1/V2 正反样张跑通验证（验收后删除临时样张），并运行 `design/xhs-draft-console` 全量 Vitest 确保无破坏。

---

## 四、验收准则 (Acceptance Criteria, AC)

- [x] **AC-1 (向下兼容默认 v1)**：对现有不带 `规则版本=v2` 的历史 V1 文稿运行 `refine-notes.js`（不传 `--rules` 或传 `--rules v1`），行为与此前 100% 一致；5 标签 `exit 0`，6 标签在 v1 下仍报 `[标签数量违规]` (`exit 1`)。
- [x] **AC-2 (v2 路由优先级正确)**：文件头含 `规则版本=v2` 时自动走 V2；传 `--rules v1` 可强制覆盖回 V1；传 `--rules invalid` 立即 `exit 1`。
- [x] **AC-3 (v2 标签 5~7 槽位与红线生效)**：V2 模式下，5/6/7 个合法标签均 `exit 0`，4 个或 8 个标签 `exit 1`；第 6/7 个标签命中 `FULL_VERSION_BAN` 或医疗词仍精确 `exit 1`。
- [x] **AC-4 (v2 标题直白占比检查生效)**：V2 批次（`>= 4` 篇）直白标题占比达标 `exit 0`，不达标按规范精准提示/拦截。
- [x] **AC-5 (外部测试绿灯)**：`cd design/xhs-draft-console && npx vitest run` 全量通过；临时样张已清理。
