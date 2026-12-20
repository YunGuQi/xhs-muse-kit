---
name: xhs-note-operator
description: 小红书图文笔记与卡片生产线。触发：小红书图文文案、发帖合规机审、3:4 图文卡片、一图一题互动图、轻量盲选留白图。分支：文字版（SSOT对齐+微信原声/爆款白描+机审闭环）/ 图片版（观点卡片流+一图一题互动流+轻量盲选留白流）。
---

# 小红书图文文案生产线 (XHS Note Operator)

## 模式路由闸门 (Mode Router)

若用户未指定模式，**必须先停机询问**（可顺带一起确认目标测试与产出篇数，减少往返）：
1. **📝 文字版**：走微信原声流 + `refine-notes.js` 机审闭环（见「文字版工作流」）。
2. **🖼️ 图片版**：支持 **观点卡片流**、**一图一题互动流**、**轻量盲选留白流** 与 **系列海报情绪流** 四模式（可单做或混编，见 [`references/07_图片版规范.md`](references/07_图片版规范.md)）。

用户已明确指定模式时，直接进入对应分支。

---

## 图片版工作流 (Image-Card Pipeline)

> 支持 **图模式一（观点卡片流）**、**图模式二（一图一题互动流）**、**图模式三（轻量盲选留白流）** 与 **图模式四（系列海报情绪流）**，可单选也可混编轮换，详细规格见 [`references/07_图片版规范.md`](references/07_图片版规范.md)。

1. **SSOT 核对**：查阅目标测试 `docs/测试画像.md` 与 `07` 规范中的题库真源，锁定真实结果名、痛点及原版题目/选项。
2. **交互闸门定范围与模式 (Gate 1)**：未获确认不得批量生成，停机确认四项：
   - **目标账号**：单选（`安安主号` / `微光` / `灵光` / `岛屿回音亭`），或**每个账号各自独立制作一份**（参考 `design/accounts/<账号名>/profile.md` 区分口吻与人设，防撞车）；
   - **目标测试**：单一测试或跨测试组合（如多测混编）；
   - **模式配比与篇数**：单选观点卡片流 / 一图一题互动流 / 轻量盲选留白流 / 系列海报情绪流，或按比例混编，以及总篇数；
   - **风格与交付范围**：按 [`references/07_图片版规范.md`](references/07_图片版规范.md) 选择对应页数规格，确认是否导出 PNG 及同步手机复制板。
3. **分流制作（文案 + 3:4 HTML）**：
   - **图模式一（观点卡片流）**：调用 [`space-xhs-writer`](../../.agents/skills/space-xhs-writer/SKILL.md) 提炼卡片图内文案 + [`space-xhs-title`](../../.agents/skills/space-xhs-title/SKILL.md) 写标题 ➔ 调用 [`xhs-html`](../../.agents/skills/xhs-html/SKILL.md) 排为 1080×1440 多页 HTML，发布正文按 [`references/07_图片版规范.md`](references/07_图片版规范.md) 只写 1 句与标题关联的有梗短句。
   - **图模式二（一图一题互动流）**：按 [`references/07_图片版规范.md`](references/07_图片版规范.md) §二 生成换词悬念首图或争议首题卡、逐题互动 HTML 及极简短文案。
   - **图模式三（轻量盲选留白流）**：按 [`references/07_图片版规范.md`](references/07_图片版规范.md) §三 生成可认领大词+轻共鸣封面、短题互动 HTML、末页留白与极简短文案。
   - **图模式四（系列海报情绪流）**：按 [`references/07_图片版规范.md`](references/07_图片版规范.md) §四 结合 [`gpt-image-2-style-library`](../gpt-image-2-style-library/SKILL.md) 与 [`references/08_系列海报模板_Larus.md`](references/08_系列海报模板_Larus.md) 出无字系列底图，再用 `xhs-html` 叠字排版并配 1 句有梗短文案。
4. **导出 PNG**：按 [`references/07_图片版规范.md`](references/07_图片版规范.md) §五 执行渲染校验：
   ```bash
   node .agents/skills/xhs-html/scripts/render_xhs.mjs --html <html路径> --out-dir design/mobile-copy-board/data/all-matrix/xhs-cards/<卡片ID> --min-pages 4 --strict
   ```
5. **写入手机复制板并同步（支持 4 账号隔离与全量/哈希跳过/增量/单字段更新）**：
   - 按账号分文件写入 `YYYY-MM-DD_<账号名>_发帖文案.md`（文件头注明 `> **账号**：<账号名>`，如 `安安主号` / `微光` / `灵光` / `岛屿回音亭`，单卡元数据行含 `切片=xhs-cards/<卡片ID>/01.png｜模式=图模式一/二/三/四｜页数=<N>` 及按需编写的 `> **置顶首评**：`）。
   - **重要铁律**：**只改文案字段时禁止全量重传图片**（请用 `--skip-images` 或 `--only` / `--card` 毫秒级增量更新；脚本会自动读取文件头 `> **账号**：` 或通过 `--account <账号名>` 写入 `index.json` 的 `account` 字段）：
     1. **全量推送（默认开启 sha256 哈希比对，未变图片自动跳过）**：
        ```bash
        COPY_BOARD_URL="https://test.mutong-xhs.top/copy-api/import" node ".agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs" \
          --file <文案.md路径> --test <testId> --mode image --account <账号名> --cards-dir "design/mobile-copy-board/data/<testId>/xhs-cards"
        ```
     2. **只改整批文案不传图（`--skip-images`，保留服务端已有图片）**：
        ```bash
        COPY_BOARD_URL="https://test.mutong-xhs.top/copy-api/import" node ".agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs" \
          --file <文案.md路径> --test <testId> --mode image --skip-images
        ```
     3. **单字段更新（`--only`，可选 `cover,title,body,tags,comment,images` 任意组合，文字模式同样支持）**：
        ```bash
        COPY_BOARD_URL="https://test.mutong-xhs.top/copy-api/import" node ".agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs" \
          --file <文案.md路径> --test <testId> --only title,body,comment
        ```
     4. **单篇增量更新（`--card <cardId>` 组合 `--only`）**：
        ```bash
        COPY_BOARD_URL="https://test.mutong-xhs.top/copy-api/import" node ".agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs" \
          --file <文案.md路径> --test <testId> --card city1212v01 --only body
        COPY_BOARD_URL="https://test.mutong-xhs.top/copy-api/import" node ".agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs" \
          --file <文案.md路径> --test <testId> --card city1212b07 --only images --cards-dir "design/mobile-copy-board/data/<testId>/xhs-cards"
        ```
     5. **图片哈希跳过说明**：默认全量与 `--only images` 都会先调服务端 `/copy-api/check-hashes` 比对 sha256，未变跳过、仅传变化的；如需强行重传可追加 `--force-images`。
     6. **重推前必查已发状态（防误改已发篇）**：公开可读接口 `GET https://test.mutong-xhs.top/copy-api/published` 返回全账号最新已发记录（格式 `{ ok, records }`，key 为 `<testId>__<批次id>__<cardId>`）；批量整改或局部重推前先查询该接口，**仅改未发卡片，避免误覆已发线上记录**。
     7. **远程删除批次接口（带鉴权）**：需从复制板清理指定测试下的多余批次时，可调用 `POST` 或 `DELETE https://test.mutong-xhs.top/copy-api/delete`（`Authorization: Bearer $COPY_BOARD_TOKEN`，JSON 体 `{"testId":"<testId>","id":"<批次id>"}`），自动从 `index.json` 摘除、删对应 `.md` 及该批次独占的 `xhs-cards` 图片。
   - **各测试 `testId` 对照表**（多测合集未特别指定时默认合并推 `all-matrix`；单测专批按对应 `testId` 推送）：
     - `all-matrix`：总测试（四测/跨测混编）
     - `family-origin`：大女主觉醒测试
     - `emo`：深度情绪内耗测试
     - `destiny-lover`：命定恋人测试
     - `city`：性格城市匹配测试
     - `love-species`：恋爱物种分析
6. **能量与合规自检（机审 + 人工，交付前必过）**：
   - **机审伤口词、医疗词与诱导交换话术**：对图片版文案执行轻量扫描 `node ".agent/skills/xhs-note-operator/scripts/refine-notes.js" --file "<路径>" --image-words`，校验标题/封面/大词伤口词黑名单、临床医疗/封杀词，以及全篇（含图内文案、正文、置顶首评）的固定动作换解析诱导话术（不触发文字版字数与封面行数门禁）。
   - **人工核对 5 项**：① 封面巨字/内页大词/标题主词是否 100% 为可认领状态（禁止伤口词作大词）；② 痛点是否仅在钩子句轻共鸣且至多 1 个词；③ 同批深暗底色封面占比是否 `≤ 1/2` 且文件头已注明明暗与能量分布；④ 同批是否冷暖明暗交错、未跨篇复用同一底图调色充数，且保留了账号统一视觉锚点；⑤ **交换结构检查**：全篇（图内 P1~末页、标题、正文、置顶首评）无“扣/评论/关注/收藏 + 换取解析/答案/资料”及“`@点点` + 扣字母”表述，简版解析已无门槛公开在末页，店铺引导写明深度报告差异而非藏答案。

---

## 文字版工作流 (Text-Note Pipeline)

> [!IMPORTANT]
> **【四大操盘机制 (Leading Words)】**：
> 1. **SSOT（单一真源）**：结果名、雷达维度与分值、金句 100% 对齐 `docs/测试画像.md` 与 `lib/*-data.ts`。
> 2. **Gate（刚性闸门）**：Gate 1（范围与执行体）与 Gate 2（全绿交付）必须停机确认，严禁越级推进。
> 3. **WeChat-Voice（微信闺蜜原声体）**：大白话、真吐槽、有网感，像微信语音转文字；聊完即停，拒绝中学生作文腔与假文艺抒情。
> 4. **Red-to-Green Loop（机审闭环）**：落盘前必跑 `refine-notes.js`，直至 0 违规全绿交付。

### 章节地图 (Context Pointers)

| 分册指针 | 职能定义 | 查阅时机 |
|---|---|---|
| [`references/00_画像与档位.md`](references/00_画像与档位.md) | 品牌词 / 品类词 / 情绪四档 / 口音表 / 评论区首条 / 独有字段 | 启动编排前 |
| [`references/01_场景与道具库.md`](references/01_场景与道具库.md) | 5 大生活人话场景推荐与真实生活动作单真源 | 破题与场景锚定时 |
| [`references/01_双位与正文.md`](references/01_双位与正文.md) | 五位一体 / 双位红线 / 取材七型 / 网感三要素 / 四大真实人话支柱 | 落笔撰写时（必读） |
| [`references/02_四模式.md`](references/02_四模式.md) | 六大心理学模式（清单轰炸/倒带/一事到底/对话实录/定格/爆款白描） | 确定卡片模式时 |
| [`references/03_合规审查与自检.md`](references/03_合规审查与自检.md) | 0 词表 / 医疗平替 / 批次去同构与硬规格 / 自检清单（SSOT） | 机审报错或自检时 |
| [`references/04_分发与排期.md`](references/04_分发与排期.md) | 变现网关 / 评论首条置顶 / 发布节奏日历 / 错峰分发 | 定稿与排期时 |
| [`references/05_示例库.md`](references/05_示例库.md) | 已过机审的真实真源样张与骨架示范 | 写作遇瓶颈时 |
| [`references/06_草稿发布与操作手册.md`](references/06_草稿发布与操作手册.md) | 创作者后台草稿写入与发布操作规范 | 需入草稿箱时 |

### 执行步骤

#### Step 1: 画像与结果核对 (Audit SSOT)
- **动作**：查阅目标测试 `docs/测试画像.md` 与 `lib/*-data.ts`，提取品牌词、品类词、情绪四档、合法结果集、真实雷达维度/分值及官方原版金句。
- **完成判据**：完成 SSOT 锚定，所有后续数值与金句均可溯源至代码库。

#### Step 2: 交互闸门定范围与执行体 (Gate 1)
- **动作**：停机向大哥确认四项：
  1. 目标账号：指定单个账号（`安安主号` / `微光` / `灵光` / `岛屿回音亭`）或 **为每个活跃账号各自独立生成一份**（对齐 `design/accounts/<账号名>/profile.md`）；
  2. 产出维度：单一测试（`design/product-docs/<测试名>/docs/`）或跨测试组合；
  3. 产出路线：发放率打底 / 人工指定结果 / 全量结果覆盖；
  4. 执行体委派：是否使用子代理执行文案编排。
- **完成判据**：获得大哥明确指令，否则不得启动 Step 3。

#### Step 3: 工作包与分配表生成 (Make Workpack & Plan)
- **动作**：生成批次规约与分配表，避免同构冲突：
  ```bash
  node ".agent/skills/xhs-note-operator/scripts/make-workpack.js" --test <测试名> (--pick 6 [--seed auto] | --results r1,r3,...)
  node ".agent/skills/xhs-note-operator/scripts/make-plan.js" --test <测试名> (--pick 6 [--seed auto] | --results r1,r3,...)
  ```
- **完成判据**：工作包与分配表落盘，各卡片模式/取材型/档位/场景分配无冲突。

#### Step 4: 逐篇正向撰写 (Execute Casual-Chat Writing)
- **动作**：对照分配表，**必读 [`references/01_双位与正文.md`](references/01_双位与正文.md) 与 [`references/01_场景与道具库.md`](references/01_场景与道具库.md)** 逐篇落笔，守住以下主干基准：
  1. **单线因果闭环**：封面认领、标题追问与正文叙事死死咬定同一个微场景事件，情绪口气一气呵成。
  2. **测试定位（心理命名者）**：测试仅作精准命名与情绪/反击催化剂，自然融入因果；不做战利品报幕（雷达真源分值仅限封面钩子，正文不写报告腔百分比），也不做顿悟神药。
  3. **极简微信原声流 / 爆款白描流**：模式一~五推荐 10~35 字原声短打；模式六支持 45~120 字情景白描或人设对照；用当前场景原生道具或明确互动句收尾。
  4. **输出格式**：每卡封装在 ` ```text ` 块内，要素完整——封面（2~3 行 ≤16 字、每行 ≥2 字、不拆词不复读）、标题（≤20 字）、正文、恰好 5 个标签（品牌/品类/真源结果/场景/情绪）、元数据行（`cardId`/`账号`/`切片`/`商品`）、置顶首评，以及含“正文去标点实算 N 字”的自检行。
- **完成判据**：整批文案草拟完成，每卡封装在 ` ```text ` 块内且要素齐全。

#### Step 5: 双层源头机审自愈 (Red-to-Green Loop)
- **动作**：运行机审脚本（自动核验 0 词表、SSOT 真源、版式标签、弹窗硬插、批次去同构、字数实算、假文艺词 7 项硬门禁，并输出网感建议看板）：
  ```bash
  node ".agent/skills/xhs-note-operator/scripts/refine-notes.js" --file "design/product-docs/<测试名>/docs/YYYY-MM-DD_发帖文案.md"
  ```
  若脚本 `exit 1` 阻断，对照 [`references/03_合规审查与自检.md`](references/03_合规审查与自检.md) 与报错行定向修复后重跑。
- **完成判据**：`refine-notes.js` 返回合格率 100%，红线违规为 0，批次去同构全绿。

#### Step 6: 独立建档与交付 (Gate 2)
- **动作**：按账号独立落盘至 `design/product-docs/<测试名>/docs/YYYY-MM-DD_<账号名>_发帖文案.md`（文件头注明 `> **账号**：<账号名>`）；若同步手机复制板则在 `index.json` 写入 `"account": "<账号名>"`；向大哥汇报资产清单与自检看板，等待验收指令。
- **完成判据**：文件落盘且机审全绿，获得大哥明确验收确认。
