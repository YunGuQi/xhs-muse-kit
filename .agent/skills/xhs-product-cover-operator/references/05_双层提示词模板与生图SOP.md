# 05_双层提示词模板与生图SOP

本规约提供千帆 **3:4 (`1080×1440`)** 四件套的三大生产 SOP：**路线 A（已有 1:1 优质首图安全区延展）**、**路线 B（全新 3:4 AI 生图双层提示词脚手架）**、**内页 `02~04` HTML 渲染导出 SOP**，以及 **`assets/千帆/v2_3x4/` 只增不删落盘规则**。

---

## 1. 路线 A：已有 1:1 优质首图安全区延展 SOP

适用于 **西游人格 (`xiyou`)**、**性格城市 (`city-personality`)**、**命定恋人 (`destiny-lover`)** 等已有高质量 1:1 主图的测评。**严禁 AI 重绘抽奖**！

1. **输入准备**：
   - 只读引用原 1:1 首图（如 `design/product-docs/西游人格生存图鉴/assets/20261221_v1_cover.png`），严禁修改或删除原文件。
   - 核查原图中是否有与 `sot_snapshot.json` 真源矛盾的旧数字或错字（如西游旧图“18道真实工位题”）。
2. **执行无损安全区延展与局部修字**：
   - 通过 `render_qianfan_suite.py extend`（或针对 3:4 成品的 `fit` 微缩对齐）：
     - `extend` 将原 1:1 图无损居中锁定在 **`y: 180 ~ 1260` (`1080×1080`)**，上下各 `180px` 使用 `--top-color auto` / `--bottom-color auto`（或显式色值）自动采样原图无字边缘色并对齐 `11%/30%/70%/89%` 渐变平台期，配合上下 `5%` `mask-image` 渐隐溶解彻底消灭水平硬接缝；
     - 支持 `--patch-json` 局部柔焦遮盖重写（支持 `baseSize: 1024/1080` 自动换算、`\n` 两行排版与小范围 `padX/padY/blur` 保护流苏/边框）；
     - 若需把微超安全区的 3:4 成品微缩收边（如大女主 3:4 图），使用 `render_qianfan_suite.py fit --cover <图> --out <输出> --bg-color "#FAF6EE" --scale 0.91 --offset-y -24 --size 1080x1440`。
3. **裁切验证**：
   - 自动抽取 `01_商品首图.png` 中央 `y: 180~1260` 区域做 1:1 裁切模拟，确认 5 要素无损、不裁头、不截 CTA 按钮。

---

## 2. 路线 B：全新 3:4 AI 生图双层提示词脚手架

适用于 **恋爱物种 (`love-species`)**、**深度情绪内耗 (`emotional-friction`)**、**大女主觉醒 (`family-origin`)** 等需重绘 3:4 首图的测评。

### A. 外部专业 AI 绘图脚手架 (3:4 带中央 1:1 安全区约束)

```text
Use case: ads-marketing
Asset type: 3:4 (1080x1440) Xiaohongshu Qianfan product cover with strict central 1:1 safe zone
Primary request: generate a cohesive 3:4 commercial test poster where ALL core UI elements stay strictly inside the central 1:1 square (top 12.5% and bottom 12.5% are soft extended backdrop + minimal badge/spec footer only)
Input images: [bundled reference or style anchor]

Style/medium:
- High-density illustration matching [测试专属色板名称], [实体隐喻道具细节]
- Soft textured backdrop extending seamlessly to top and bottom edges; if emotional theme, dark areas strictly <= 50% of canvas, dominated by warm ambient glow
- Clean separation between typography and character, commercial editorial poster feel

Layout & composition:
- Vertical 3:4 ratio (1080x1440)
- Top extension (y: 0-180px): seamless backdrop continuation + tiny subtle header badge (>= 86px from top edge)
- Central 1:1 Safe Zone (y: 180-1260px) containing ALL 5 golden conversion elements:
  1. Upper-left prominent Chinese headline occupying 35% of safe zone with transparent container
  2. Mid-left: 3 stacked rounded dimension capsules from SSOT
  3. Right/Center: charismatic zero-border [IP角色描述], surrounded by strictly 4 distinct floating monologue bubbles (no repeated phrases)
  4. Lower safe zone: horizontal strip of 6-8 circular mini character result badges
  5. Bottom of safe zone: EXACTLY ONE SINGLE centered wide pill CTA button (strictly no side-by-side or duplicate buttons)
- Bottom extension (y: 1260-1440px): seamless backdrop continuation + single-line SSOT spec footer (>= 86px from bottom edge)

Color palette:
- Dominant colors: [主底色 Hex], [墨色 Hex], [主Accent Hex], [辅Accent Hex]

Text (verbatim):
- Top header badge: "【轻量页眉角标】"
- Top headline: "【主标题全称】"
- Subtitle hook: "【一句话痛点副标（禁伤口词）】"
- Dimension capsules (3): "【真源维度1】", "【真源维度2】", "【真源维度3】"
- Floating bubbles (strictly 4 unique, first-person): "【心声1】", "【心声2】", "【心声3】", "【心声4】"
- Bottom result badges (6-8): "【结果1】" ... "【结果6】"
- Single CTA button: "【✦ 立即测算 · ... ✦】"
- Bottom spec footer: "【N道题 · 约M分钟 · K种结果深度解析】"

Avoid:
- duplicate buttons, twin buttons, repeated text bubbles, cloned elements, double CTA, side-by-side buttons, fake barcodes, fake percentages (98%, 99%), distorted Chinese text, cutoff heads, dark depressing black background (>50% dark), wound words
```

### B. 纯英文原生生图 Prompt 备选 (`--ar 3:4`)

```text
A finished commercial 3:4 vertical infographic poster for a personality test, [art style] illustration. Top 12.5% and bottom 12.5% are clean seamless textured background extensions so that ALL core elements fit cleanly inside the central 1:1 square safe zone. Inside the central square: upper-left bold editorial headline, mid-left 3 stacked rounded dimension capsules, right side expressive zero-border [character description] surrounded by 4 distinct comic dialogue bubbles, lower horizontal row of 6 circular mini character badges, and at the bottom of the central square EXACTLY ONE single centered wide pill CTA button. [Dominant palette colors], soft ambient lighting, clean editorial composition, masterpiece --ar 3:4 --no duplicate buttons, double buttons, cloned elements, fake barcodes, white border sticker, cutoff text
```

---

## 3. 脚本化全链路渲染与导出 SOP（零虚构 CLI，与 `--help` 单真源一致）

严禁使用 AI 绘图生成多行中文说明图（`02~04`），统一走零依赖脚本流水线（核心模块：`chromium_exporter.py`、`suite_templates.py`、`poster_templates.py`、`info_templates.py`、`render_qianfan_suite.py`）：

1. **步骤 1：真源跑分留档**
   ```bash
   node .agent/skills/xhs-product-cover-operator/scripts/extract_sot_profile.mjs --test <testId>
   ```
   - 自动清洗伪百分位与半句截断，落盘至 `design/product-docs/<测试中文名>/assets/千帆/v2_3x4/sot_snapshot.json`。
2. **步骤 2：生成 `01_商品首图.png`（按路线选用对应子命令）**
   ```bash
   # 路线 A1：已有 1:1 图安全区延展与局部柔焦改字
   uv run python .agent/skills/xhs-product-cover-operator/scripts/render_qianfan_suite.py extend \
     --cover <原图路径> --out <01_商品首图.png> --theme <scroll|ticket|wax|archive|macaron|editorial> \
     --top-color auto --bottom-color auto --header-tag "<顶标>" --footer-text "<尾条>" [--patch-json <补丁.json>]

   # 路线 A2：已有 3:4 成品图微缩对齐安全区（或方图无损转码）
   uv run python .agent/skills/xhs-product-cover-operator/scripts/render_qianfan_suite.py fit \
     --cover <原图路径> --out <01_商品首图.png> --bg-color "#FAF6EE" --scale 0.91 --offset-y -24 --size 1080x1440

   # 路线 B：无字情绪/萌宠原画 + 5 要素 HTML 混合海报
   uv run python .agent/skills/xhs-product-cover-operator/scripts/render_qianfan_suite.py poster \
     --preset <emo|love-species> --out <01_商品首图.png> --assets key1=path1 [key2=path2 ...]
   ```
3. **步骤 3：渲染 `02`~`04`（强制差异化版式 + 亮区裁剪防黑底）**
   ```bash
   uv run python .agent/skills/xhs-product-cover-operator/scripts/render_qianfan_suite.py pages \
     --sot <sot_snapshot.json> --out-dir <v2_3x4目录> \
     --theme <scroll|ticket|wax|archive|macaron|editorial> \
     --avatar <02主图> [--dharma <法相水印>] \
     [--badge-03 <03角标图>] [--badge-04 <04角标图>] \
     [--avatar-shape <circle|card>] \
     [--crop-rect x,y,w,h] [--crop-rect-03 x,y,w,h] [--crop-rect-04 x,y,w,h]
   ```
   - **左黑右亮横图规范**：`cities/`、`destiny-lover/`、`love-species/`、`family-origin/` 均为左暗右亮横图，必须传入实测亮区百分比 `--crop-rect x,y,w,h` 裁除黑底；严禁选用画风偏离素材（如大女主禁用 `r2`/`r3`，仅用 `r1`/`r4`/`r6`）。
   - **版式与口径隔离**：`pages` 根据 `--theme` 自动切换 `classic`（`scroll`/`wax`）、`ledger`（`ticket`/`archive`）或 `grid`（`macaron`/`editorial`）三套 `03`/`04` 版式，内置 `TEST_COPY` 专属卖点与伤口词/伪百分位硬阻断；`02` 雷达区固定标注「个人作答维度倾向分（0~100 · 非全网排名）」。
4. **步骤 4：生成横向审查拼图与校验**
   ```bash
   uv run python .agent/skills/xhs-product-cover-operator/scripts/render_qianfan_suite.py collage \
     --inputs <图1> <图2> ... --out <拼图.png> [--cols <1|4>] [--no-crop]
   ```
   - 脚本以 `uv run python` 运行（零额外 `pip` 包），通过 `chromium_exporter.py` 启动 `127.0.0.1:0` 隔离 HTTP 服务，调用本机 Chrome/Edge `--headless --force-device-scale-factor=1 --dump-dom --screenshot=...` 导出并自动校验 `IHDR` 像素尺寸、`IEND` 与 `< 3,000,000 bytes`。

---

## 4. 产物只增不删落盘规则 (`assets/千帆/v2_3x4/`)

1. **唯一归档路径**：
   `design/product-docs/<测试中文名>/assets/千帆/v2_3x4/`
2. **标准文件清单（缺一不可）**：
   - `sot_snapshot.json`（真源跑分快照）
   - `01_商品首图.png`
   - `02_结果报告示例.png`
   - `03_购买须知与流程.png`
   - `04_版权与价格声明.png`
3. **只增不删铁律**：
   - 历史 1:1 资产（如 `assets/20261221_v1_cover.png`、`design/product-docs/city-2.jpg` 等）**只读引用，严禁覆盖、移动或删除**。
4. **发帖文案可选关联**：
   - 若对应测试存在当日发帖文案且需要引用千帆商图，仅在尾部追记指针，严禁凭空新建空文档。
