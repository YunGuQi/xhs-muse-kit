# 小红书图文笔记技能与工作流 V2 规约 (PRD)

> **文档 ID**: `SPEC-NOTE-OPERATOR-V2`  
> **归档路径**: `docs/specs/2027-01-01-xhs-note-operator-v2-spec.md`  
> **方案计划指针**: `docs/plans/2027-01-01-xhs-note-operator-v2-plan.md`  
> **状态**: `spec-ready`（阶段 2 规约与工单已落盘，待解冻后按 `Ticket 0 → P0a → P0b → P1` 单变量推进）  
> **关联仓库**: `YunGuQi/TestWeb`  
> **前置基线**: [笔记技能瘦身与双轨改造规约 (SPEC-NOTE-STREAMLINE-V1)](./2026-12-27-xhs-note-operator-streamline-spec.md)  
> **关联工单**:  
> - [工单 28 (Ticket 0): 冻结期现行批次旁路标注与对照基线建立](../tickets/28-xhs-note-v2-freeze-baseline-tagging.md) ([#43](https://github.com/YunGuQi/TestWeb/issues/43))  
> - [工单 29 (Ticket 1 / P0a): refine-notes.js 版本分流、标题直白占比与 5~7 标签分槽](../tickets/29-xhs-note-v2-p0a-title-tags-and-version-routing.md) ([#44](https://github.com/YunGuQi/TestWeb/issues/44))  
> - [工单 30 (Ticket 2 / P0b): 正文分层字数、第二人称观察者分号口吻与拉流首评检查](../tickets/30-xhs-note-v2-p0b-body-voice-and-comment.md) ([#45](https://github.com/YunGuQi/TestWeb/issues/45))  
> - [工单 31 (Ticket 3 / P1): xhs-html 新增 3 套高保真拟物 UI 模板与离线打样](../tickets/31-xhs-note-v2-p1-skeuomorphic-ui-templates.md) ([#46](https://github.com/YunGuQi/TestWeb/issues/46))  
> - [工单 32 (Ticket 4 / P1): xhs-html 新增 1 套代表型多格图鉴模板与防泄底打样](../tickets/32-xhs-note-v2-p1-illustrated-grid-template.md) ([#47](https://github.com/YunGuQi/TestWeb/issues/47))  
> - [工单 33 (Ticket 5 / P1): draft-one-card.js coverType=image 分支与 --mode image 全链路验证](../tickets/33-xhs-note-v2-p1-draft-image-branch-and-pipeline.md) ([#48](https://github.com/YunGuQi/TestWeb/issues/48))

---

## 一、背景、前提约束与三刀单变量原则

### 1.1 背景与依据
基于 9 位对标博主 76 篇实测分析、本地真源摸底以及 `muse.ai`「小红书」旁聊两轮批判性讨论对齐，现役 `V1`（`5:5 双轨 × 6 打法`）在搜索入口覆盖、正文信息密度、视觉停滑载体与无商品拉流自动存稿链路方面存在五项明确优化空间：
1. **标题直白度不足**：部分测试标题过度隐晦，搜索词与痛点钩子未前置；
2. **标签固定 5 槽位偏窄**：`refine-notes.js`（`checkTags`, L970）硬锁 `tags.length === 5`，未能兼顾双轨长尾/场景词扩容（`5~7` 槽位）；
3. **正文分层与口吻精度不够**：`答题预览` / `轻观点卡` / `3C` 信息量受旧 60/80 字上限挤压；缺少按账号（老号 `安安_` vs 新号 `新号_`）区分的第二人称观察者口吻与拉流首评互动梯子校验；
4. **视觉载体缺少拟物 UI 与防泄底图鉴**：纯色字卡停滑率见顶，缺微信对话 / 备忘录便利贴 / 账单小票拟物 UI 模板及代表型多格图鉴模板；
5. **草稿脚本不支持图片直传与无商品跳过**：`draft-one-card.js`（L81-L966）强制要求 `coverLines`、`imageSlice`、`goodsKeyword` 必填，且固定走「文字配图」+「添加商品」，无法直接承接拟物微切片 PNG 封面与拉流轨无商品自动存稿。

### 1.2 冻结期与单变量推进铁律
- **冻结期边界**：冻结期内仅允许执行 **Ticket 0**（只读旁路标注与基线留档）及 **Ticket 3/4** 的离线模板打样准备；严禁在冻结期切换线上批次生产规则。
- **三刀单变量推进（解冻后）**：严格按 **`P0a (Ticket 1) → P0b (Ticket 2) → P1 (Ticket 3~5)`** 顺序独立上线、独立归因，严禁五变量同批并发上线污染 `8+4` 实验对照。

---

## 二、修改边界与全仓影响矩阵

### 2.1 必须修改范围
| 目标文件 | 所属工单 | 变更摘要 |
|---|---|---|
| `.agent/skills/xhs-note-operator/SKILL.md` | Ticket 1/2/5 | 更新双轨总览、V2 版本路由（`规则版本=v2`）与 `coverType` 指针说明（保持精简） |
| `.agent/skills/xhs-note-operator/references/01_创作铁律与双轨打法.md` | Ticket 1/2/3/4 | V2 标题直白占比、标签 `5~7` 槽位、正文分层字数、观察者分号口吻、拉流首评、拟物/图鉴封面配比 |
| `.agent/skills/xhs-note-operator/references/02_合规审查与机审手册.md` | Ticket 1/2 | 同步 V2 机审门禁口径、双轨首评边界与防泄底/防导流红线 |
| `.agent/skills/xhs-note-operator/references/03_交付规范与推板参数.md` | Ticket 5 | 补充微切片拟物 PNG 统一走 `--mode image` 交付规范与新版式骨架 |
| `.agent/skills/xhs-note-operator/scripts/refine-notes.js` | Ticket 1/2 | 增加 `--rules v1\|v2` 版本分流路由；落地 V2 标题、标签、正文、口吻、首评校验 |
| `.agent/skills/xhs-note-operator/scripts/draft-one-card.js` | Ticket 5 | 新增 `coverType: "text" \| "image"` 分支与 `goodsKeyword` 可选（拉流无商品跳过商卡步骤） |
| `.agents/skills/xhs-html/`（或已确认的 `xhs-html` 真源目录） | Ticket 3/4 | 新增 3 套高保真拟物 UI 模板 + 1 套代表型多格图鉴模板，支持 `render_xhs.mjs` 导出 `1080×1440` PNG |

### 2.2 视情况小改范围
- `.agent/skills/xhs-note-operator/references/04_分发排期与7天复盘.md`（Ticket 0/1）：周复盘/基线简表增加 `标题直白类型`、`封面骨架` 字段。
- `.agent/skills/xhs-note-operator/scripts/skill-data.js`（Ticket 1）：配合标签按轨道分槽调整配置读取与导出常量。

### 2.3 绝对不动（边界锁定）
- `.agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs`：**绝对不动**。现有 `--mode image` 已支持切片与单图上传，微切片拟物 PNG 整批统一走 `--mode image --cards-dir ...`。
- `.agent/skills/xhs-product-cover-operator/`：**绝对不动**。千帆 3:4 商图与笔记封面物理隔离。
- `.agent/skills/xhs-ops-council/`：**绝对不动**。

---

## 三、核心数据结构与 CLI 契约

### 3.1 Ticket 0：现行批次旁路标注表契约（只读）
在目标批次/复盘记录中新增只读旁路标注字段（不修改任何线上文案卡块，不触发 `refine-notes.js` 校验变更）：
- `cardId`：卡片唯一 ID
- `直白标题类型`：`痛点直白` | `结果直白` | `悬念隐喻` | `场景情绪`
- `标签数`：整数（现行基线 `5`）
- `正文去标点字数`：整数（按 `countBodyCharsNoPunctuation` 同口径统计）
- `封面骨架`：`纯色大字` | `真机实截` | `千帆02复用` | `HTML试玩卡` | `HTML观点卡` | `Larus海报`
- `归因指标快照`：`曝光` / `点击率` / `评论` / `收藏` / `商卡点击` / `订单`（有则填，无则留 `-`）

### 3.2 Ticket 1 & 2：`refine-notes.js` 版本分流与校验契约
#### 1. 版本路由优先级（向后兼容铁律）
`refine-notes.js` 解析规则版本 `ruleVersion` 时严格按以下优先级判定：
1. **CLI 显式参数**：`--rules v1` 或 `--rules v2`（最高优先级，非 `v1`/`v2` 立即报错 `exit 1`）；
2. **文件头显式声明**：扫描文稿前 30 行是否包含 `规则版本=v2`（或 `rules=v2` / `> **规则版本**：v2`）；
3. **默认兜底**：未显式声明时默认 **`v1`**，确保所有历史批次 `exit 0` 零回归破坏；新开 V2 批次文件头必须写 `规则版本=v2`（防写手偷懒退回旧 5 槽位）。

#### 2. P0a（Ticket 1）V2 校验规则
- **标题直白占比门禁（批次级 `>= 4` 篇生效）**：
  - 识别直白型标题（含显性测试/痛点/人群/结果关键词或直述冲突句），要求单批直白型标题占比达标（默认阈值 `>= 50%`，具体阈值在 `01_创作铁律与双轨打法.md` 固化，不达标在 V2 下阻断或按 `WARN`/硬门禁分级执行，Ticket 1 工单明确）。
- **标签 `5~7` 槽位按轨道分槽（`checkTags`）**：
  - `v1`：严格 `tags.length === 5`（原样保留）；
  - `v2`：允许 `5 <= tags.length <= 7`；前 2 位锁定 `#位1 品牌词` + `#位2 品类词`，`#位3` 保持真源结果名（或拉流小工具场景词），`#位4~#位7` 按轨道分工补充场景词/情绪词/长尾痛点词（仍受 `FULL_VERSION_BAN`、医疗词、伪百分位拦截）。

#### 3. P0b（Ticket 2）V2 校验规则
- **正文按打法分层字数**：
  - `微切片`：去标点 `<= 60` 字（硬上限维持）；
  - `真机截屏`：`15~60` 字（建议/上限由 V2 规约锁定）；
  - `晒单直给`：`3A` 目标 `20~70` 字；`3C` 放宽至 `60~100` 字（V2 `晒单直给` 硬上限调整为 `100` 字，仅 `3C` 适用区间扩展，严禁退化为时间事件小故事）；
  - `答题预览` / `轻观点卡`：V2 扩展为 `60~120` 字（信息密度与诊断句并存，超 `120` 字拦截或预警）；
  - `Larus海报`：`15~60` 字。
- **第二人称观察者分账号口吻**：
  - 读取文件头 `> **账号**：<账号名>` 或 CLI `--account <账号名>` 判定账号轨（`安安_` 老号 vs `新号_` 纯白号）；
  - 区分「合法观察者第二人称叙事（如“你是不是也经常……”）」与「机械说教命令句（`PREACHY_PATTERN`）」，老号与新号采用差异化提示/门禁权重（只记必要差异，不重写合规词库）。
- **拉流首评互动梯子检查**：
  - 严禁触碰 `FULL_VERSION_BAN`（「完整版」「主页店铺」「自取」等）红线不变；
  - 对拉流轨（`微切片` / `真机截屏`）若提供置顶首评，校验其是否属于“站队接梗 / 反向补刀 / 选项投票”互动梯子，禁止无效口水或导流。

### 3.3 Ticket 3 & 4：`xhs-html` 模板与 `render_xhs.mjs` 交付契约
- **产物规格**：统一输出 `1080×1440` PNG，纯内联 CSS 与本地资源（无外链、无网络请求），通过 `render_xhs.mjs --strict` 校验所有 `.sheet` 高度 `<= 1440px` 且无越界裁切。
- **Ticket 3（3 套高保真拟物 UI 模板）**：
  1. `wechat-chat`（微信对话截屏拟物模板）：气泡对齐、时间戳、输入栏/顶栏高度克制、支持双方昵称与头像占位；
  2. `memo-note`（手机备忘录 / 便利贴拟物模板）：纸张/备忘录顶栏、清单勾选/划线、手写/高亮标注层次；
  3. `receipt-bill`（账单小票拟物模板）：热敏纸锯齿边、等宽明细行、小计/备注区、盖章角标（严禁出现伪百分位与违规词）。
- **Ticket 4（1 套代表型多格图鉴模板）**：
  - `illustrated-grid`（代表型多格图鉴模板）：支持 `8 格露 4 格` 或 `9 格露 4~5 格` 布局切换；
  - **防泄底硬机制**：未公开格子强制应用半透明磨砂遮罩 / 剪影轮廓 / 锁定角标，严禁一次剧透全套结果；
  - **资产复用**：直接引用 `design/test-platform/public/images/` 及 `design/product-docs/<测试名>/assets/` 既有角色/城市/物种 PNG，严禁现编或 AI 伪字。

### 3.4 Ticket 5：`draft-one-card.js` 契约扩展与推板链路
#### 1. `draft-one-card.js` 输入 JSON Schema 扩展（向下兼容）
```jsonc
{
  "id": "r1_w01",
  "coverType": "text",        // 新增可选字段："text" | "image"，默认 "text"
  "coverLines": ["...", "..."],// coverType === "text" 时必填；coverType === "image" 时可省略或留空
  "title": "...",             // 必填（<=20字）
  "body": "...",              // 必填
  "tags": ["...", "..."],     // 可选数组
  "imageSlice": "path/to/01.png", // 必填（coverType === "image" 时即直接作为首图 PNG 上传；支持单图或多图路径数组/目录由调用方兼容）
  "goodsKeyword": "",         // 改为可选：非空时执行 original_and_goods 选品；为空/未传时跳过商品搜索勾选步骤（仅保留或按需处理原创声明）
  "platformScheduleAt": ""    // 可选 ISO 时间
}
```
#### 2. `buildSteps(card)` 分支行为
- **`coverType === "text"`（默认，100% 兼容旧行为）**：保留 `cover_open_inject` → 选第一张「基础」模板 → `cover_next` → `slice_upload` → `title_body` → `tags` → (`original_and_goods` 若 `goodsKeyword` 非空) → (`platform_schedule`) → `save_draft`。
- **`coverType === "image"`**：**跳过** `cover_open_inject` / 选基础模板 / `cover_next`（不点「文字配图」），直接进入主上传/编辑器链路上传 `imageSlice` PNG 作为封面与图集，随后执行 `title_body` → `tags` → (`original_and_goods` 若 `goodsKeyword` 非空) → (`platform_schedule`) → `save_draft`。
- **`goodsKeyword` 为空（拉流轨不挂车）**：跳过 `添加商品` 搜索与「已选择 1」勾选逻辑（避免因空关键词搜索失败阻塞拉流轨自动存草稿）。
- **外部测试契约保护**：`design/xhs-draft-console/tests/topics-robustness.test.ts` 与 `native-input.test.ts` 对 `buildSteps` 的默认调用（传 `coverLines` + `goodsKeyword` 且不传 `coverType`）结果必须保持 100% 绿灯，且绝不引入 `MouseEvent` / `PointerEvent`。

---

## 四、兼容性、回滚与验收总门禁

### 4.1 单变量回滚矩阵
| 阶段 / 工单 | 回滚触发条件 | 回滚动作（零破坏） |
|---|---|---|
| Ticket 0（冻结期） | 无副作用 | 只读标注，无需回滚 |
| Ticket 1（P0a） | 曝光/点击率异常下跌 | 文稿移除 `规则版本=v2` 或 CLI 传 `--rules v1` |
| Ticket 2（P0b） | 收藏/互动异常或误杀 | 在 `v2` 内关闭/回退对应 P0b 分层开关，保留 P0a 成果 |
| Ticket 3/4（P1 模板） | 拟物/图鉴渲染或视觉盲审不达标 | 停用新模板，退回纯色冲突卡 / `.sheet` 试玩卡 |
| Ticket 5（P1 链路） | `image` 分支草稿保存失败 | 默认 `coverType="text"` 原样保留，切回 `--mode text` |

### 4.2 全局验收门禁（阶段 3 交付必绿）
1. `cd design/xhs-draft-console && npx vitest run`：全量测试（含 `copywriting-perturbation.test.ts`、`topics-robustness.test.ts`、`native-input.test.ts`）100% PASS。
2. `node ".agent/skills/xhs-note-operator/scripts/refine-notes.js"`：历史 V1 批次默认 `exit 0`；V2 正向/反向样张按 `Ticket 1/2` AC 精确放行与阻断。
3. `node scripts/gardener-check.mjs --root . --json`：全仓园丁检查绿灯。
4. 临时测试样张、截图与调试日志任务结束前全部清理。
