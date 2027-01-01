# 小红书图文笔记技能与工作流 V2 优化方案计划

> **状态**：阶段 1（方案计划 Plan）· 待大哥确认  
> **对齐来源**：9 位对标博主 76 篇实测分析 + 本地真源摸底 + `muse.ai`「小红书」旁聊两轮批判性讨论对齐  
> **前提约束**：当前处于冻结期，冻结期内仅做方案落盘、旁路标注与离线打样准备；正式生产变量切换须待解冻后按 `P0a → P0b → P1` 单变量推进，确保可归因。

---

## 一、总体判断：整套方案是否合适？

- **方向合适，但严禁五变量一次性上线**：若同时改标题、标签、正文、口吻、首评与封面骨架，数据波动将无法归因（违背 `8+4` 单变量探索原则）。
- **拆分为三刀独立推进**：
  1. **P0a（标题 + 标签）**：纯文案与搜索入口变量，零生图成本，先验证曝光与点击；
  2. **P0b（正文 + 首评）**：纯正文信息量与互动梯子变量，验证收藏、认领与商卡点击；
  3. **P1（封面骨架 + 拟物/图鉴模板 + 入稿链路）**：视觉停滑与工程渲染变量，最后上线防污染归因。

---

## 二、技能与代码修改范围

### 1. 必须修改
- `.agent/skills/xhs-note-operator/SKILL.md`：更新双轨总览与版本路由说明（保持精简指针）。
- `.agent/skills/xhs-note-operator/references/01_创作铁律与双轨打法.md`：更新 V2 标题直白比例、正文按打法字数分层、第二人称观察者分账号口吻、标签 `5~7` 槽位、拉流首评规则、以及拟物/图鉴封面骨架配比。
- `.agent/skills/xhs-note-operator/references/02_合规审查与机审手册.md`：同步 V2 机审门禁与防泄底/防导流红线。
- `.agent/skills/xhs-note-operator/references/03_交付规范与推板参数.md`：补充微切片拟物 PNG 统一走 `--mode image` 交付规范与新版式骨架。
- `.agent/skills/xhs-note-operator/scripts/refine-notes.js`：增加规则版本分流（CLI `--rules v1|v2` > 文件头 `规则版本=v2` > 默认 `v1` 向下兼容），历史批次不报红，新批强制走 V2 校验（防偷懒退回旧 5 槽位）。
- `.agent/skills/xhs-note-operator/scripts/draft-one-card.js`：新增 `coverType: "text" | "image"` 分支与 `goodsKeyword` 可选（`image` 分支跳过官方文字配图直接传 PNG；拉流无商品时跳过商卡步骤）。
- `.agents/skills/xhs-html/`（及对应模板目录）：新增 3 套高保真拟物 UI 模板（微信对话 / 备忘录或便利贴 / 账单小票）与 1 套代表型多格图鉴模板（支持半遮罩/剪影防泄底）。

### 2. 视情况小改
- `.agent/skills/xhs-note-operator/references/04_分发排期与7天复盘.md`：周复盘简表增加标题直白类型、封面骨架字段归因。
- `.agent/skills/xhs-note-operator/scripts/skill-data.js`：配合标签按轨道分槽调整配置读取。

### 3. 绝对不动（边界锁定）
- `upload-copy-board.mjs`：现有 `--mode image` 已支持切片与单图上传，整批统一走 `--mode image` 即可，不改推板契约。
- `xhs-product-cover-operator`：千帆 3:4 商图与笔记封面隔离，不动。
- `xhs-ops-council`：战略评审智囊团，不承载具体生产参数，不动。

---

## 三、分期工单规划（阶段 2 待拆解为 GitHub Issues）

| 工单 | 所属阶段 | 核心内容与目标 | 回滚点 |
|---|---|---|---|
| **Ticket 0** | 冻结期准备 | 现行批次旁路标注（标题直白/标签槽位/正文长度/封面骨架），建立对照基线 | 只读标注，零生产影响 |
| **Ticket 1** | **P0a** | `refine-notes.js` 版本分流（`v1/v2`）+ V2 标题直白占比与 `5~7` 标签分槽规则 + `01`/`02` 规范更新与回归测试样本 | 切回 `--rules v1` 或默认 v1 |
| **Ticket 2** | **P0b** | `01`/`02` 与 `refine-notes.js`（v2）同步正文分层字数（答题预览/轻观点 `60~120`、3C `60~100`）、第二人称分号口吻、拉流首评检查 | v2 规则内独立开关回退 |
| **Ticket 3** | **P1** | `xhs-html` 新增 3 套高保真拟物 UI 模板（微信/备忘录或便利贴/小票）+ 离线打样与 `render_xhs.mjs` `1080×1440` 验收 | 停用拟物模板，退回纯色冲突卡 |
| **Ticket 4** | **P1** | `xhs-html` 新增 1 套代表型多格图鉴模板（8 格露 4 格/9 格露 4~5 格、复用既有资产防泄底）+ 离线打样验收 | 停用图鉴，退回 `.sheet` 试玩卡 |
| **Ticket 5** | **P1** | `03` 规范更新 + `draft-one-card.js` 新增 `coverType: "image"` 与 `goodsKeyword` 可选分支 + 微切片 PNG 统一走 `--mode image` 全链路验证 | 默认 `coverType=text` 原样保留 |
