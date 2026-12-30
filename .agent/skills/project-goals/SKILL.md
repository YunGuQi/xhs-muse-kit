---
name: project-goals
description: 本项目及各子系统的量化验收门槛、无头 JSON 报告规范与实测基线。用于衡量改动是否达标、门禁是否放行。
---

# 项目目标与量化验收门槛 (Project Goals)

本文件定义各子系统的成功标准与硬性验收指标。所有子系统改造必须以无头实测数据为准，拒绝主观体感判断。

## 1. 统一无头验证报告规范 (Headless JSON Report)
所有子系统的自动化自检或实证脚本，均需支持输出结构化 JSON 摘要（或标准测试框架 JSON 报告），核心字段统一为：
```json
{
  "subsystem": "<子系统名称>",
  "scope": "single | full",
  "passed": true,
  "duration_ms": 0,
  "metrics": {
    "determinism_rate": 1.0,
    "error_interception_rate": 1.0,
    "case_total": 0,
    "case_failed": 0
  },
  "timestamp": "YYYY-MM-DDTHH:mm:ssZ"
}
```

## 2. 核心量化门槛 (Hard Gates)
| 维度 | 验收门槛 | 说明 |
| :--- | :--- | :--- |
| **确定性一致率** | `100%` | 相同输入/种子重复执行核心逻辑，结果哈希或结构必须完全一致 |
| **异常拦截率** | `100%` | 非法激活码、越界输入、缺失字段、敏感词违规必须被显式拦截，零静默放行 |
| **单步自检耗时** | `<= 20s` | 单个模块/单文件的单元测试或契约校验耗时上限（含 S2 冷启动余量，防贴线抖动） |
| **全套自检耗时** | `<= 60s` | 单个子系统全量无头回归套件（`check:full`，不含重型构建与浏览器真机渲染）耗时上限 |
| **构建与打包门禁** | `0 Error` | TypeScript 编译、Next.js 构建（`check:build` / `next build`）及 DLP 脱壳打包独立以 `0 Error` 验收，不套用 `<= 60s` 门槛 |

## 3. 子系统覆盖与最新实测基线
> 注：全项目各子系统实证基线（最后复验：2026-12-30）。

| 子系统 | 验证入口 | 单步/全套耗时 | 负例来源 | 最后复验日期 | 最新实测状态 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **S1 测算引擎与分发矩阵** (`s1-test-platform`) | `cd design/test-platform && npm run check:single` / `npm run check:full` | 单步 `1.4s` (`<= 20s`)；全套无头 `check:full` `4.0s` (`<= 60s`) | 既有事故回放 + 自造负例 | 2026-12-30 | `PASS` (`determinism_rate: 1.0`, `error_interception_rate: 1.0`, `39/39` 通过, 含 `destined-lover-quiz` vitest 联动与冻结/DLP守卫) |
| **S2 草稿发布中控台** (`s2-draft-console`) | `cd design/xhs-draft-console && npm run check:single` / `npm run check:full` / `npm run check:build` | 单步 `14.6s` (`<= 20s`)；全套无头 `check:full` `24.6s` (`<= 60s`)；独立构建 `check:build` `63.1s` (独立以 `0 Error` 验收) | 盲审新增 + 既有事故回放 | 2026-12-30 | `PASS` (`determinism_rate: 1.0`, `error_interception_rate: 1.0`, `154/154` 通过, `build 0 Error`) |
| **S3 监控与数据漏斗** (`s3-ops-monitor`) | `cd design/xhs-ops-monitor && npm run check:single` / `npm run check:full` | 单步 `2.4s` (`<= 20s`)；全套无头 `check:full` `4.2s` (`<= 60s`) | 自造负例 + 盲审新增 | 2026-12-30 | `PASS` (`determinism_rate: 1.0`, `error_interception_rate: 1.0`, `53/53` 通过) |
| **RO 发布与合规工作流** (`redbook-operate`) | `cd redbook-operate && uv run python scripts/headless_check.py --scope single` / `--scope full` | 单步 `0.6s` (`<= 20s`)；全套无头 `full` `28.5s` (`<= 60s`) | 既有事故回放 + 自造负例 | 2026-12-30 | `PASS` (`determinism_rate: 1.0`, `error_interception_rate: 1.0`, `95/95` 通过, 含跨盘符预检/合规/防风控/CDP前熔断) |
| **双层园丁查形** (`gardener-shape-check`) | `node scripts/gardener-check.mjs --root . --json` | `0.84s` (`<= 5s`) | 自造负例 + 盲审新增 | 2026-12-30 | `PASS` (全量扫描 `SKILL.md` 与 `references/*.md`（按需参考库白名单豁免）全数达标，核心接缝快检、基线新鲜度守卫与快照校验通过，零临时文件残留) |
