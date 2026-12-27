# 08 · 系列海报母版与生图模板（Larus Canus 双轨版）

> 本册为 [`01_创作铁律与双轨打法.md`](01_创作铁律与双轨打法.md) **打法 6：Larus 门面海报（每批严格 `≤ 2` 篇）** 的唯一生图模板真源。
> 占位符统一使用 `{{变量}}`。**默认双轨分工（开工时自动匹配，不额外增设询问闸门）**：**P1 封面走「融合巨字直出 + 轻角标」**，**P2~P5 内页走「`xhs-html` 同色系排版」**（纯情绪海报可按需全套直出）。

---

## 一、双轨生产分工（默认自动路由）

| 轨道 | 适用页位 | 生成路径 | 完成判据 |
|---|---|---|---|
| **轨 A：封面融合巨字直出** | **P1 封面**（或图模式四全套） | 按单篇内容自动从 [`style-library.md`](../../gpt-image-2-style-library/references/style-library.md) 及 `@MrLarus` 原版多风格中挑选母版 ➔ **完整保留原版构图细节、引导线与丰富装饰层次**，仅替换中文主标题与测试主题直出 ➔ `xhs-html` 安全区叠同色系半透明细线角标 | 中文主标题清晰醒目，整体保留杂志海报级视觉丰富度与光影层次；角标不抢主体 |
| **轨 B：内页同风格衔接** | **P2~P5 内页**（题卡 / 观点） | **情绪海报（打法 6）**：使用 §二·B 生成与 P1 同材质/同光影的无字氛围底图后再用 [`xhs-html`](../../../.agents/skills/xhs-html/SKILL.md) 叠字（防材质断层）；**纯题卡（打法 4/5）**：可用 `xhs-html` 取 P1 主色调直接排版 | 整组光影材质一脉相承无断层，题干、选项与补刀短句 100% 锐利可读；共用题卡时微调色调防判重 |

---

## 二、Prompt 模板（`{{变量}}` 版）

> **模板仅用于内部生图工作流，C 端评论区与笔记正文只放用户转化内容。**

### A. 封面融合巨字直出模板（轨 A 专用）

```text
Create a cohesive series of {{张数}} vertical editorial art posters, aspect ratio {{画幅，默认 3:4}}, crisp high-contrast aesthetics.

Series Theme: {{系列主题，如 情绪内耗四切角 / 性格城市四气场}}
Unified Visual Style: {{风格母版，完整保留 @MrLarus 或 gpt-image-2-style-library 原版提示词的材质、光影、玻璃/水波质感、冷暖撞色、几何引导线与装饰排版细节}}
Typography & Richness Rule: Integrate a bold, crisp Chinese headline (concise, typically 2-6 characters) organically into the visual style, preserving full editorial poster richness—layered secondary typography ({{副题与装饰排版，如手写英文/中文短句/细线角标与引导线}}), depth of field, and atmospheric micro-details. Keep >= 6% safe margins and keep the surface free of watermarks or human front faces.
Style-Specific Negative Constraints: {{风格专属负面约束，如 时尚几何风保持丝滑光面无颗粒 / 矿物艺术风保留质感无塑料感}}

Per-Slide Subject & Headline:
1. Slide 1: Chinese headline "{{主标题1}}" | Optional subtitle "{{副题1，可留空}}" | focal motif: {{视觉母题1}} | accent tint: {{强调色1}}
2. Slide 2: Chinese headline "{{主标题2}}" | Optional subtitle "{{副题2，可留空}}" | focal motif: {{视觉母题2}} | accent tint: {{强调色2}}
3. Slide 3: Chinese headline "{{主标题3}}" | Optional subtitle "{{副题3，可留空}}" | focal motif: {{视觉母题3}} | accent tint: {{强调色3}}
4. Slide 4: Chinese headline "{{主标题4}}" | Optional subtitle "{{副题4，可留空}}" | focal motif: {{视觉母题4}} | accent tint: {{强调色4}}
```

### B. 无字氛围底图模板（轨 B 内页垫底 / 纯叠字备选）

```text
Generate a cohesive series of {{张数}} vertical minimalist background posters, aspect ratio {{画幅，默认 3:4}}, strictly text-free background artwork with clean negative space ({{预留留白占比，默认 65%}}) for Chinese typography overlay, margins >= 6% safe zone, clean borderless surface without letters, numbers, watermarks, or human front faces.

Series Theme: {{系列主题}}
Unified Visual Style: {{风格母版，取自 gpt-image-2-style-library}}
Style-Specific Negative Constraints: {{风格专属负面约束}}

Per-Slide Visual Motif & Accent:
1. Slide 1: {{切片1名称}} — focal motif: {{视觉母题1}}, accent tint: {{强调色1}}
2. Slide 2: {{切片2名称}} — focal motif: {{视觉母题2}}, accent tint: {{强调色2}}
3. Slide 3: {{切片3名称}} — focal motif: {{视觉母题3}}, accent tint: {{强调色3}}
4. Slide 4: {{切片4名称}} — focal motif: {{视觉母题4}}, accent tint: {{强调色4}}
```

---

## 三、业务适配与账号边界

1. **打法 6：Larus 门面海报（`4~6` 张，每批严格 `≤ 2` 篇）**：P1 用轨 A 吸睛，P2~P4/5 每页严控 **1 个可认领核心大词 + 1~2 句补刀短句**（严守 [`02_合规审查与机审手册.md`](02_合规审查与机审手册.md) 伤口词黑名单与 [`03_交付规范与推板参数.md`](03_交付规范与推板参数.md) 深暗底色占比 ≤ 1/2）；配套标题 `≤ 20` 字 + 正文 `15~60` 字（带定调锚点）+ 5 标准标签 + 置顶首评默认省略（严禁「完整版」与店铺导流）。
2. **打法 4/5 P1 测图**：轨 A 生成的 4 张切角可作 4 篇独立笔记的 P1 封面（隔天或分号轮发），每篇加各自同色系半透明角标，P2~P5 接对应真源短题卡。
3. **适用与专用边界**：优先适配 `灵光`、`微光` 等极简/灵性账号；`岛屿回音亭` 仅酌情用浅色暖纸系。**千帆 1:1 商品主图继续专用 `xhs-product-cover-operator`**。
