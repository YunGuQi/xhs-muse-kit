# XHS Muse Kit（小红书文案生产核心包）

为 Muse AI 云端沙盒精简提取的小红书文案生产与机审闭环工具包（纯文本 + 零依赖 Node.js 脚本，总大小约 1 MB）。

## 包含内容
- .agent/skills/xhs-note-operator/：小红书图文文案生产线（13 份参考分册 + make-workpack.js / make-plan.js / efine-notes.js）
- .agents/skills/：space-xhs-writer、space-xhs-title、xhs-html
- design/product-docs/*/docs/测试画像.md：5 大测试真源画像
- design/test-platform/lib/*.ts：5 大测试结果与金句原始数据

## Muse 云端快速使用
```bash
git clone https://github.com/YunGuQi/xhs-muse-kit.git ~/workspace/xhs-muse-kit
cd ~/workspace/xhs-muse-kit
node ".agent/skills/xhs-note-operator/scripts/make-workpack.js" --test 性格城市匹配 --pick 6 --seed auto
node ".agent/skills/xhs-note-operator/scripts/make-plan.js" --test 性格城市匹配 --pick 6 --seed auto
node ".agent/skills/xhs-note-operator/scripts/refine-notes.js" --file <文案文件路径>
```