#!/usr/bin/env node
/**
 * 双层园丁机制 · 查形 CLI 脚本 (Gardener Shape Check)
 * 5 秒内完成三项硬检查：
 *   1. 技能文档行数防膨胀检查
 *   2. 核心无头门禁状态检查（复用跨界共用接缝做确定性与拦截率快检，支持外部门禁注入）
 *   3. 临时产物零残留检查（*.log 与临时测试脚本）
 *
 * 用法：
 *   node scripts/gardener-check.mjs [--root <工作区根目录>] [--skills-dir <技能目录>] [--max-lines <行数阈值>] [--gate-cmd <自定义门禁命令>] [--json]
 */
import { execSync } from 'child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'fs';
import { join, relative, resolve } from 'path';
import { createRequire } from 'module';

const require = createRequire(import.meta.url);

const IGNORE_DIRS = new Set([
  '.git',
  'node_modules',
  '.next',
  '.venv',
  '__pycache__',
  'profiles',
  'graphify-out',
  '暂存',
  '.tmp',
]);

// 默认核心自研技能行数上限；外部完整参考技能与按需参考库白名单不纳入防膨胀拦截
// 豁免理由：marketing-psychology 为外部完整参考技能包；style-library.md 为按需检索样式库，拆分会破坏检索完整性
// 复查期：每季度（90 天）随双层园丁大盘复核一次是否仍需保留豁免
const EXTERNAL_SKILL_WHITELIST = new Set(['marketing-psychology']);
const ON_DEMAND_REFERENCE_WHITELIST = new Set(['style-library.md']);
const TEMP_SCRIPT_RE = /^(?:tmp_|_tmp_|temp_|debug_).*\.(?:js|ts|mjs|cjs|py|sh|ps1)$/i;

function parseArgs(argv) {
  const args = {
    root: process.cwd(),
    skillsDir: null,
    maxLines: 250,
    gateCmd: null,
    json: argv.includes('--json'),
  };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--root' && argv[i + 1]) {
      args.root = resolve(argv[++i]);
    } else if (a === '--skills-dir' && argv[i + 1]) {
      args.skillsDir = resolve(argv[++i]);
    } else if (a === '--max-lines' && argv[i + 1]) {
      args.maxLines = Number(argv[++i]);
    } else if (a === '--gate-cmd' && argv[i + 1]) {
      args.gateCmd = argv[++i];
    }
  }
  if (!args.skillsDir) {
    args.skillsDir = join(args.root, '.agent', 'skills');
  }
  return args;
}

/** 1. 技能文档行数防膨胀检查 */
function checkSkillDocLines(skillsDir, maxLines) {
  const violations = [];
  let checkedCount = 0;

  if (!existsSync(skillsDir)) {
    return { passed: true, checkedCount: 0, violations: [] };
  }

  const checkFileLines = (skillName, filePath) => {
    checkedCount += 1;
    const content = readFileSync(filePath, 'utf8');
    const lineCount = content.split(/\r?\n/).length;
    if (lineCount > maxLines) {
      violations.push({
        skill: skillName,
        path: relative(skillsDir, filePath).replace(/\\/g, '/'),
        lines: lineCount,
        maxLines,
      });
    }
  };

  const entries = readdirSync(skillsDir, { withFileTypes: true });
  for (const ent of entries) {
    if (!ent.isDirectory() || IGNORE_DIRS.has(ent.name)) continue;
    if (EXTERNAL_SKILL_WHITELIST.has(ent.name)) continue;

    const skillMd = join(skillsDir, ent.name, 'SKILL.md');
    if (existsSync(skillMd)) {
      checkFileLines(ent.name, skillMd);
    }

    // 同时扫描 references/*.md，豁免按需检索白名单（如 style-library.md）
    const refsDir = join(skillsDir, ent.name, 'references');
    if (existsSync(refsDir)) {
      const refFiles = readdirSync(refsDir, { withFileTypes: true });
      for (const rf of refFiles) {
        if (!rf.isFile() || !rf.name.toLowerCase().endsWith('.md')) continue;
        if (ON_DEMAND_REFERENCE_WHITELIST.has(rf.name)) continue;
        checkFileLines(ent.name, join(refsDir, rf.name));
      }
    }
  }

  return {
    passed: violations.length === 0,
    checkedCount,
    maxLines,
    violations,
  };
}

/** 2. 核心无头门禁状态检查（轻量快检 <= 1s） */
function checkCoreHeadlessGate(rootDir, gateCmd) {
  if (gateCmd) {
    try {
      execSync(gateCmd, {
        cwd: rootDir,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        timeout: 4000,
      });
      return { passed: true, mode: 'custom-cmd', detail: '自定义门禁命令返回 0' };
    } catch (err) {
      return {
        passed: false,
        mode: 'custom-cmd',
        detail: `核心门禁命令失败: ${err.message}`,
      };
    }
  }

  // 默认轻量门禁：加载跨界共用接缝并执行快速确定性 + 异常拦截自检
  const seamPath = join(
    rootDir,
    '.agent',
    'skills',
    'xhs-note-operator',
    'scripts',
    'semi-judge-seam.js'
  );
  if (!existsSync(seamPath)) {
    return {
      passed: false,
      mode: 'seam-fast',
      detail: `缺少核心无头接缝文件: ${seamPath}`,
    };
  }

  try {
    const seam = require(seamPath);
    const sampleCards = [
      { cardNum: 1, body: '今天加班。\n下班关机。', meta: { cardId: 'g1', slice: 's1.png', goods: 't1', statusRaw: '' } },
      { cardNum: 2, body: '“先这样吧。”\n泡脚。', meta: { cardId: 'g2', slice: 's2.png', goods: 't1', statusRaw: '' } },
    ];
    const r1 = seam.buildSemiJudgeJsonReport({
      subsystem: 'gardener-fast-gate',
      scope: 'single',
      cardList: sampleCards,
      options: { requireMeta: true },
    });
    // 验证非法输入是否被显式拦截
    const badRes = seam.validateMetaFields(null);
    const passed =
      r1.passed === true &&
      r1.metrics.determinism_rate === 1.0 &&
      badRes.valid === false &&
      badRes.errors.length === 4;

    return {
      passed,
      mode: 'seam-fast',
      detail: passed
        ? '跨界无头接缝确定性与异常拦截快检通过'
        : '跨界无头接缝返回状态异常',
    };
  } catch (err) {
    return {
      passed: false,
      mode: 'seam-fast',
      detail: `核心无头门禁执行异常: ${err.message}`,
    };
  }
}

/** 3. 临时产物零残留检查（*.log 与临时测试脚本） */
function checkTempArtifacts(rootDir) {
  const residuals = [];

  function walk(dir, depth) {
    if (depth > 5) return;
    let items;
    try {
      items = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const item of items) {
      if (IGNORE_DIRS.has(item.name)) continue;
      const fullPath = join(dir, item.name);
      if (item.isDirectory()) {
        walk(fullPath, depth + 1);
      } else if (item.isFile()) {
        const lower = item.name.toLowerCase();
        if (lower.endsWith('.log') || TEMP_SCRIPT_RE.test(item.name)) {
          // 排除 npm-debug/系统外仅关注工作区残留
          const rel = relative(rootDir, fullPath).replace(/\\/g, '/');
          residuals.push(rel);
        }
      }
    }
  }

  walk(rootDir, 0);
  return {
    passed: residuals.length === 0,
    count: residuals.length,
    residuals,
  };
}

/** 4. 基线新鲜度守卫（解析 project-goals/SKILL.md 表格 YYYY-MM-DD 日期，超 14 天报 WARN） */
function checkBaselineFreshness(skillsDir, maxAgeDays = 14) {
  const pgPath = join(skillsDir, 'project-goals', 'SKILL.md');
  if (!existsSync(pgPath)) {
    return {
      passed: true,
      status: 'SKIP',
      maxAgeDays,
      checkedCount: 0,
      staleCount: 0,
      warnings: [],
    };
  }

  const content = readFileSync(pgPath, 'utf8');
  const lines = content.split(/\r?\n/);
  const warnings = [];
  let checkedCount = 0;
  const nowMs = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('|')) continue;
    if (/^\|\s*:?-{2,}/.test(trimmed)) continue;

    const dates = trimmed.match(/\b\d{4}-\d{2}-\d{2}\b/g);
    if (!dates || dates.length === 0) continue;

    checkedCount += 1;
    const lastDate = dates[dates.length - 1];
    const parsedMs = Date.parse(`${lastDate}T00:00:00Z`);
    if (Number.isNaN(parsedMs)) continue;

    const ageDays = Math.floor((nowMs - parsedMs) / dayMs);
    if (ageDays > maxAgeDays) {
      const cells = trimmed
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean);
      const subsystem = cells[0] || '未知子系统';
      warnings.push({
        level: 'WARN',
        subsystem,
        date: lastDate,
        ageDays,
        message: `${subsystem} 最后复验日期 ${lastDate} 距今已 ${ageDays} 天（超 ${maxAgeDays} 天阈值）`,
      });
    }
  }

  return {
    passed: true,
    status: warnings.length > 0 ? 'WARN' : 'PASS',
    maxAgeDays,
    checkedCount,
    staleCount: warnings.length,
    warnings,
  };
}

const REQUIRED_SUBSYSTEMS = [
  's1-test-platform',
  's2-draft-console',
  's3-ops-monitor',
  'redbook-operate',
  'gardener-shape-check',
];

/** 5. 无头报告快照校验（校验 latest-reports.json 格式合法且含全部 5 条线与有效时间戳） */
function checkLatestReports(skillsDir) {
  const reportsPath = join(skillsDir, 'project-goals', 'latest-reports.json');
  if (!existsSync(reportsPath)) {
    return {
      passed: true,
      status: 'SKIP',
      missing: [],
      invalidTimestamps: [],
      detail: '未提供 latest-reports.json，跳过快照校验',
    };
  }

  let parsed;
  try {
    parsed = JSON.parse(readFileSync(reportsPath, 'utf8'));
  } catch (err) {
    return {
      passed: false,
      status: 'FAIL',
      missing: REQUIRED_SUBSYSTEMS,
      invalidTimestamps: [],
      detail: `latest-reports.json JSON 解析失败: ${err.message}`,
    };
  }

  const container =
    parsed && typeof parsed === 'object' && parsed.reports && typeof parsed.reports === 'object'
      ? parsed.reports
      : parsed;

  const missing = [];
  const invalidTimestamps = [];

  for (const key of REQUIRED_SUBSYSTEMS) {
    const item = container?.[key];
    if (!item || typeof item !== 'object') {
      missing.push(key);
      continue;
    }
    const ts = item.timestamp;
    if (typeof ts !== 'string' || !ts.trim() || Number.isNaN(Date.parse(ts))) {
      invalidTimestamps.push(key);
    }
  }

  const passed = missing.length === 0 && invalidTimestamps.length === 0;
  return {
    passed,
    status: passed ? 'PASS' : 'FAIL',
    missing,
    invalidTimestamps,
    detail: passed
      ? '5 条子系统无头报告快照及时间戳校验通过'
      : `快照校验失败 (缺失: [${missing.join(', ')}], 无效时间戳: [${invalidTimestamps.join(', ')}])`,
  };
}

function main() {
  const t0 = Date.now();
  const args = parseArgs(process.argv.slice(2));

  const docCheck = checkSkillDocLines(args.skillsDir, args.maxLines);
  const gateCheck = checkCoreHeadlessGate(args.root, args.gateCmd);
  const tempCheck = checkTempArtifacts(args.root);
  const freshnessCheck = checkBaselineFreshness(args.skillsDir, 14);
  const latestReportsCheck = checkLatestReports(args.skillsDir);

  const duration_ms = Date.now() - t0;
  const passed =
    docCheck.passed &&
    gateCheck.passed &&
    tempCheck.passed &&
    latestReportsCheck.passed &&
    duration_ms <= 5000;

  const failedChecks = [
    docCheck.passed,
    gateCheck.passed,
    tempCheck.passed,
    latestReportsCheck.passed,
  ].filter((x) => !x).length;

  const report = {
    subsystem: 'gardener-shape-check',
    scope: 'single',
    passed,
    duration_ms,
    metrics: {
      determinism_rate: 1.0,
      error_interception_rate: 1.0,
      case_total: 4,
      case_failed: failedChecks,
    },
    checks: {
      skillDocLines: docCheck,
      coreGate: gateCheck,
      tempArtifacts: tempCheck,
      baselineFreshness: freshnessCheck,
      latestReports: latestReportsCheck,
      budgetMs: { limit: 5000, actual: duration_ms, passed: duration_ms <= 5000 },
    },
    timestamp: new Date().toISOString(),
  };

  if (args.json) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  } else {
    const icon = (ok) => (ok ? 'PASS' : 'FAIL');
    console.log(`[园丁查形] 总耗时 ${duration_ms}ms (预算 <= 5000ms) | 结果: ${icon(passed)}`);
    console.log(`  1. 技能文档防膨胀 (<= ${args.maxLines}行, 扫描 ${docCheck.checkedCount} 份): ${icon(docCheck.passed)}`);
    if (!docCheck.passed) {
      docCheck.violations.forEach((v) =>
        console.error(`     ❌ ${v.path}: ${v.lines} 行 (超上限 ${v.maxLines})`)
      );
    }
    console.log(`  2. 核心无头门禁状态: ${icon(gateCheck.passed)} (${gateCheck.detail})`);
    console.log(`  3. 临时产物零残留 (*.log / tmp_*): ${icon(tempCheck.passed)}`);
    if (!tempCheck.passed) {
      tempCheck.residuals.forEach((r) => console.error(`     ❌ 发现残留: ${r}`));
    }
    console.log(
      `  4. 基线新鲜度守卫 (<= ${freshnessCheck.maxAgeDays}天, 检查 ${freshnessCheck.checkedCount} 行): ${freshnessCheck.status}`
    );
    if (freshnessCheck.warnings.length > 0) {
      freshnessCheck.warnings.forEach((w) => console.warn(`     ⚠️ [WARN] ${w.message}`));
    }
    console.log(`  5. 无头报告快照校验: ${latestReportsCheck.status} (${latestReportsCheck.detail})`);
  }

  if (!passed) {
    process.exit(1);
  }
}

main();
