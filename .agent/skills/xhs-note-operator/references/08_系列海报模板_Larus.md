# 08 · 系列海报母版与无字底图模板（Larus Canus 魔改版）

> 本册为 [`07_图片版规范.md`](07_图片版规范.md) **图模式四（系列海报情绪流）** 与 **图模式三 P1 A/B 测图** 的唯一生图模板真源。
> 占位符统一使用 `{{变量}}`（禁用尖括号 `<...>` 防止被渲染器剥离）。

---

## 一、三段生产分工（开箱即用流水线）

1. **取风格**：先查阅 [`../../gpt-image-2-style-library/references/style-library.md`](../../gpt-image-2-style-library/references/style-library.md) 选定 1 套质感、光影与色彩母版（如深蓝矿物颗粒、极简光学玻璃、暖调米纸线描等）。
2. **生无字底图**：套用本册 §二 的 `{{变量}}` Prompt 批量生成 **无任何文字** 的系列氛围底图（`no text`）。
3. **叠字排版**：通过 [`xhs-html`](../../../.agents/skills/xhs-html/SKILL.md) 在底图上层叠加中文巨字、痛点问句钩子、角标与安全留白，输出 `1080×1440` 多页 HTML。

---

## 二、系列无字氛围底图 Prompt 模板（`{{变量}}` 版）

> 将下方变量替换为目标测试的真实切角即可直接生图。**本模板仅用于内部生图，严禁发入 C 端评论区或笔记正文。**

```text
Generate a cohesive series of {{张数}} vertical minimalist background posters, aspect ratio {{画幅，默认 3:4}}, strictly NO TEXT, text-free, no letters, no numbers, no watermark, no logo.

Series Theme: {{系列主题，如 情绪内耗四象限 / 性格城市四气场}}
Unified Visual Style: {{风格母版，取自 gpt-image-2-style-library，包含材质、颗粒感、光影与主色调}}
Layout Reserve: Keep clean negative space in the upper-left / center-left area ({{预留留白占比，默认 65%}}) for external Chinese typography overlay; margins >= 6% safe zone; avoid human front faces and medical/clinical symbols.
Style-Specific Negative Constraints: {{风格专属负面约束，如 时尚几何风禁粗颗粒噪点 / 矿物艺术风保留颗粒禁平滑塑料感}}

Per-Slide Visual Motif & Accent (keep exact same layout rhythm and texture across all slides, only swap the focal motif and accent tint):
1. Slide 1: {{切片1名称}} — focal motif: {{视觉母题1}}, accent tint: {{强调色1}}
2. Slide 2: {{切片2名称}} — focal motif: {{视觉母题2}}, accent tint: {{强调色2}}
3. Slide 3: {{切片3名称}} — focal motif: {{视觉母题3}}, accent tint: {{强调色3}}
4. Slide 4: {{切片4名称}} — focal motif: {{视觉母题4}}, accent tint: {{强调色4}}
```

---

## 三、上层叠字与业务复用规则

1. **图模式四（系列海报情绪流，4~6 张）**：
   - **P1（封面）**：2~4 字情绪巨字 + 上方痛点问句钩子 + `{{题数}}题速测` 角标；
   - **P2~P4/5（情绪切片）**：每页严控 **1 个核心大词 + 1~2 句扎心短补刀**，留足底图呼吸空间；
   - **末张（收口）**：引导自测与主页店铺同款；
   - **文案配套**：标题 `≤20 字` + 正文 `1 句有梗短句（15~35 字）` + 5 个标准标签 + 店铺转化置顶首评。
2. **图模式三 P1 A/B 测图**：
   - 将 4 张切角底图分别作为 **4 篇独立笔记的 P1 封面**（隔天或分账号轮发），测出点击率最高的情绪切角；P2~P5 接对应测试题卡与留白页（共用题目时微调 P2~P5 背景色调，防止图像指纹判重）。
3. **适用与禁用边界**：
   - 优先适配 `灵光`、`微光` 等极简/灵性调性账号；`岛屿回音亭` 仅酌情选用浅色暖纸系。
   - **千帆 1:1 商品主图继续专用 `xhs-product-cover-operator`**，**图模式二首图不适用本模板**。
