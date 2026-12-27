# XHS Muse Kit（小红书文案与千帆商图生产核心包）

为 Muse AI 云端沙盒精简提取的小红书文案生产、合规机审与千帆 3:4 商品四件套工具包。

## 包含内容
- `.agent/skills/xhs-note-operator/`：小红书图文笔记双轨生产线（5:5 归因双轨 × 6 打法，`SKILL.md` + `references/00~08` + `refine-notes.js` / `skill-data.js` / `upload-copy-board.mjs`）
- `.agent/skills/xhs-product-cover-operator/`：千帆 3:4 (`1080×1440`) 同风格商品四件套操盘手（真源跑分 `extract_sot_profile.mjs` + 无依赖 Chromium 导出 `render_qianfan_suite.py`）
- `.agent/skills/xhs-auto-operator/` & `.agent/skills/gpt-image-2-style-library/`：全链路立项规范与工业级海报提示词库
- `.agents/skills/`：`space-xhs-writer`、`space-xhs-title`、`xhs-html`
- `design/product-docs/*/docs/测试画像.md`：6 大测试真源画像（含《西游人格生存图鉴》16 席，当前标为待上架占位禁挂车）
- `design/test-platform/lib/*.ts`：6 大测试题库、结果与评分引擎原始真源

## Muse 云端快速使用
```bash
cd ~/workspace/xhs-muse-kit && git pull
# 笔记文案机审（标准文本/微切片/晒单直给）
node ".agent/skills/xhs-note-operator/scripts/refine-notes.js" --file <文案文件路径>
# 图文卡片/真机截屏红线校验
node ".agent/skills/xhs-note-operator/scripts/refine-notes.js" --file <文案文件路径> --image-words
# 千帆真源跑分快照
node ".agent/skills/xhs-product-cover-operator/scripts/extract_sot_profile.mjs" --test <testId>
```
