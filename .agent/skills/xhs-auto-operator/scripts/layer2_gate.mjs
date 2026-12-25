#!/usr/bin/env node
/**
 * Layer 2 自动化质检硬闸 (layer2_gate.mjs) - 定版
 * 零外部依赖 (Node.js >= 18)
 *
 * 融合能力：
 *  - 借鉴 quiz-factory (MIT) GATE-3 槽位均衡矩阵（含 total < 4 护栏）、GATE-4 全选同槽位反作弊、GATE-5 定向极化探针
 *  - 落实 xhs-auto-operator Layer 2：20,000 次纯随机（动态阈值缩放）+ 20,000 次小红书心智加权双峰仿真
 *
 * 用法：
 *   node layer2_gate.mjs --xiyou [--root <test-platform路径>] [--samples 20000] [--weights 0.35,0.25,0.25,0.15] [--json]
 *   node layer2_gate.mjs --help
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const MAIN_AXES = ['F_R', 'C_D', 'H_E', 'O_S'];
const AXIS_POLES = [
  ['F', 'R'],
  ['C', 'D'],
  ['H', 'E'],
  ['O', 'S'],
];

// 确定性伪随机数生成器 (Mulberry32)
function createRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseArgs(argv) {
  const args = {
    xiyou: false,
    root: '',
    samples: 20000,
    slotThreshold: 0.75,
    weights: [0.35, 0.25, 0.25, 0.15],
    json: false,
    help: false,
  };
  for (let i = 2; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--xiyou') args.xiyou = true;
    else if (k === '--root' && argv[i + 1]) args.root = argv[++i];
    else if (k === '--samples' && argv[i + 1]) args.samples = Number(argv[++i]) || 20000;
    else if (k === '--slot-threshold' && argv[i + 1]) args.slotThreshold = Number(argv[++i]) || 0.75;
    else if (k === '--weights' && argv[i + 1]) {
      const parsed = argv[++i].split(',').map((v) => Number(v.trim()));
      if (parsed.length === 4 && parsed.every((n) => !Number.isNaN(n) && n >= 0)) args.weights = parsed;
    } else if (k === '--json') args.json = true;
    else if (k === '-h' || k === '--help') args.help = true;
  }
  return args;
}

function printHelp() {
  console.log(`Layer 2 自动化质检硬闸 (零依赖, Node.js >= 18)

用法：
  node layer2_gate.mjs --xiyou [--root <dir>] [--samples 20000] [--weights 0.35,0.25,0.25,0.15] [--json]

选项：
  --xiyou                  直读 design/test-platform/lib/xiyou-data.ts 进行双分支校验
  --root <dir>             指定 test-platform 根目录（默认自动探测）
  --samples <n>            蒙特卡洛抽样次数（默认 20000）
  --slot-threshold <0..1>  槽位集中度 FAIL 阈值（默认 0.75，total < 4 时跳过熔断）
  --weights <w1,w2,w3,w4>  小红书心智加权比例（默认 0.35,0.25,0.25,0.15）
  --json                   输出结构化 JSON 报告
  -h, --help               显示帮助`);
}

// 直接动态导入 xiyou-data.ts（Node >= 22.6 原生支持 TS 类型剥离）
async function loadXiyouFromTs(tsPath) {
  const mod = await import(pathToFileURL(tsPath).href);
  return {
    work: mod.xiyouWorkQuestions || [],
    love: mod.xiyouLoveQuestions || [],
    results: mod.xiyouResults || [],
  };
}

function getPrimaryAxis(scores) {
  let bestAxis = MAIN_AXES[0];
  let bestVal = -1;
  for (const ax of MAIN_AXES) {
    const v = Math.abs(scores[ax] || 0);
    if (v > bestVal) {
      bestVal = v;
      bestAxis = ax;
    }
  }
  return bestAxis;
}

function matchResult(vec4, results) {
  const code =
    (vec4[0] >= 0 ? 'F' : 'R') +
    (vec4[1] >= 0 ? 'C' : 'D') +
    (vec4[2] >= 0 ? 'H' : 'E') +
    (vec4[3] >= 0 ? 'O' : 'S');
  return results.find((r) => r.key === code) || results[0];
}

// GATE-A：槽位均衡矩阵 + 覆盖度检查（含 total < 4 护栏）
function checkSlotAndCoverage(branchName, questions, threshold, logs) {
  const matrix = {};
  for (const ax of MAIN_AXES) matrix[ax] = [0, 0, 0, 0];

  for (const q of questions) {
    q.options.forEach((opt, idx) => {
      if (idx < 4) {
        const ax = getPrimaryAxis(opt.scores);
        matrix[ax][idx] += 1;
      }
    });
  }

  let failCount = 0;
  let warnCount = 0;
  logs.push(`\n[GATE-A 槽位均衡与覆盖度 · ${branchName}]`);
  for (const ax of MAIN_AXES) {
    const counts = matrix[ax];
    const total = counts.reduce((a, b) => a + b, 0);
    const maxC = Math.max(...counts);
    const minC = Math.min(...counts);
    const ratio = total > 0 ? maxC / total : 0;
    const diff = maxC - minC;

    let status = 'PASS';
    let note = '';
    if (total < 3) {
      status = 'WARN';
      note = ' (覆盖度不足<3)';
      warnCount++;
    } else if (total >= 4 && ratio >= threshold) {
      status = 'FAIL';
      failCount++;
    } else if (diff > 2) {
      status = 'WARN';
      warnCount++;
    }
    logs.push(`  ${ax.padEnd(4)} -> 槽位[A,B,C,D]=[${counts.join(',')}] (total=${total}) | 最高占比=${(ratio * 100).toFixed(1)}% | 极差=${diff} -> ${status}${note}`);
  }

  // 单轴低分化结构检查（4:0 全同向 或 3:1 对极且极差<=2 -> 报具体题号+轴名，只 WARN 不熔断）
  const lowDiffItems = [];
  for (const q of questions) {
    for (const ax of MAIN_AXES) {
      const vals = q.options.map((o) => o.scores[ax] || 0);
      const pos = vals.filter((v) => v > 0).length;
      const neg = vals.filter((v) => v < 0).length;
      const span = Math.max(...vals) - Math.min(...vals);
      const isAllSame = pos === 4 || neg === 4;
      const isOneSidedZero = ((pos >= 2 && neg === 0) || (neg >= 2 && pos === 0)) && span <= 2;
      const isWeakOppose = ((pos === 3 && neg === 1) || (neg === 3 && pos === 1)) && span <= 2;
      if (isAllSame || isOneSidedZero || isWeakOppose) lowDiffItems.push(`${q.id}.${ax}`);
    }
  }
  if (lowDiffItems.length > 0) {
    logs.push(`  [结构分化度 WARN] ${lowDiffItems.length} 处低分化选项 (${lowDiffItems.join(', ')})`);
    warnCount++;
  }
  const activeAxes = MAIN_AXES.map((ax, idx) => (matrix[ax].reduce((a, b) => a + b, 0) >= 3 ? idx : -1)).filter((i) => i >= 0);
  return { failCount, warnCount, matrix, activeAxes, lowDiffItems };
}

// 蒙特卡洛仿真
function simulateBranch(questions, results, samples, weights = null) {
  const rng = createRng(weights ? 2026 : 42);
  const rawList = [];

  for (let i = 0; i < samples; i++) {
    const raw = [0, 0, 0, 0];
    for (const q of questions) {
      let pick = 0;
      if (!weights) {
        pick = Math.floor(rng() * q.options.length);
      } else {
        const r = rng();
        let acc = 0;
        for (let idx = 0; idx < q.options.length; idx++) {
          acc += weights[idx] ?? 0.25;
          if (r <= acc) {
            pick = idx;
            break;
          }
        }
      }
      const s = q.options[pick].scores;
      raw[0] += s.F_R || 0;
      raw[1] += s.C_D || 0;
      raw[2] += s.H_E || 0;
      raw[3] += s.O_S || 0;
    }
    rawList.push(raw);
  }

  const mu = [0, 0, 0, 0];
  for (const r of rawList) for (let d = 0; d < 4; d++) mu[d] += r[d];
  for (let d = 0; d < 4; d++) mu[d] /= samples;

  const sd = [0, 0, 0, 0];
  for (const r of rawList) for (let d = 0; d < 4; d++) sd[d] += (r[d] - mu[d]) ** 2;
  for (let d = 0; d < 4; d++) sd[d] = Math.sqrt(sd[d] / samples) || 1;

  const dist = new Map(results.map((r) => [r.key, 0]));
  const zList = [];
  for (const r of rawList) {
    const z = [0, 1, 2, 3].map((d) => (r[d] - mu[d]) / sd[d]);
    zList.push(z);
    const matched = matchResult(z, results);
    dist.set(matched.key, (dist.get(matched.key) || 0) + 1);
  }
  // 计算四主轴两两相关系数 r（|r|>0.7 触发区分效度 WARN）
  const highCorrPairs = [];
  for (let i = 0; i < 4; i++) {
    for (let j = i + 1; j < 4; j++) {
      let cov = 0;
      for (const z of zList) cov += z[i] * z[j];
      const r = cov / samples;
      if (Math.abs(r) > 0.7) highCorrPairs.push(`${MAIN_AXES[i]}×${MAIN_AXES[j]}=${r.toFixed(2)}`);
    }
  }
  return { mu, sd, dist, zList, highCorrPairs };
}

// GATE-E：定向极化探针（全选某轴正/负最大方向，验落点是否符合预期）
function checkPolarization(branchName, questions, results, mu, sd, logs) {
  let failCount = 0;
  logs.push(`[GATE-E 定向极化探针 · ${branchName}]`);
  for (let d = 0; d < 4; d++) {
    const ax = MAIN_AXES[d];
    for (const dir of [1, -1]) {
      const expectedPole = dir > 0 ? AXIS_POLES[d][0] : AXIS_POLES[d][1];
      const raw = [0, 0, 0, 0];
      for (const q of questions) {
        let bestOpt = q.options[0];
        let bestScore = -Infinity;
        for (const opt of q.options) {
          const val = (opt.scores[ax] || 0) * dir;
          if (val > bestScore) {
            bestScore = val;
            bestOpt = opt;
          }
        }
        raw[0] += bestOpt.scores.F_R || 0;
        raw[1] += bestOpt.scores.C_D || 0;
        raw[2] += bestOpt.scores.H_E || 0;
        raw[3] += bestOpt.scores.O_S || 0;
      }
      const z = [0, 1, 2, 3].map((i) => (raw[i] - mu[i]) / sd[i]);
      const matched = matchResult(z, results);
      const ok = matched.key[d] === expectedPole;
      if (!ok) failCount++;
      logs.push(`  极化 ${ax}(${expectedPole}) -> 落位 ${matched.key}(${matched.name}) -> ${ok ? 'PASS' : 'FAIL'}`);
    }
  }
  return failCount;
}

async function main() {
  const args = parseArgs(process.argv);
  if (args.help || !args.xiyou) {
    printHelp();
    process.exit(args.help ? 0 : 1);
  }

  const rootDir = args.root || path.resolve(process.cwd(), 'design/test-platform');
  const tsPath = path.join(rootDir, 'lib/xiyou-data.ts');
  if (!fs.existsSync(tsPath)) {
    console.error(`未找到真源数据文件: ${tsPath}`);
    process.exit(1);
  }

  const data = await loadXiyouFromTs(tsPath);
  const logs = [];
  const report = { samples: args.samples, weights: args.weights, branches: {}, isolation: null, totalFails: 0, totalWarns: 0 };

  logs.push(`=== Layer 2 自动化质检硬闸 (samples=${args.samples}, weights=[${args.weights.join(',')}]) ===`);
  logs.push(`已加载《西游人格》真源：职场面 ${data.work.length} 题，恋爱面 ${data.love.length} 题，结果原型 ${data.results.length} 个`);

  // 双分支隔离校验
  const workIds = new Set(data.work.map((q) => q.id));
  const overlap = data.love.filter((q) => workIds.has(q.id)).map((q) => q.id);
  const isoPass = overlap.length === 0;
  if (!isoPass) report.totalFails++;
  report.isolation = { pass: isoPass, overlap };
  logs.push(`[双分支隔离校验] 交叉题目数=${overlap.length} -> ${isoPass ? 'PASS' : 'FAIL'}`);

  // 动态阈值缩放：下限 max(2%, 0.5/N)，上限 max(20%, 2.5/N)
  const N = data.results.length || 16;
  const minPct = Math.max(2, (0.5 / N) * 100);
  const maxPct = Math.max(20, (2.5 / N) * 100);
  logs.push(`[动态分布阈值] N=${N} -> 合理区间 [${minPct.toFixed(1)}%, ${maxPct.toFixed(1)}%]`);

  for (const [label, questions] of [['职场工位面', data.work], ['恋爱情感面', data.love]]) {
    const gateA = checkSlotAndCoverage(label, questions, args.slotThreshold, logs);
    report.totalFails += gateA.failCount;
    report.totalWarns += gateA.warnCount;

    const pure = simulateBranch(questions, data.results, args.samples, null);
    let deadCount = 0;
    const outList = [];
    for (const [key, cnt] of pure.dist.entries()) {
      const pct = (cnt / args.samples) * 100;
      if (cnt === 0) deadCount++;
      if (pct < minPct || pct > maxPct) outList.push(`${key}:${pct.toFixed(1)}%`);
    }
    if (deadCount > 0) report.totalFails++;
    if (outList.length > 0) report.totalWarns++;
    if (pure.highCorrPairs.length > 0) report.totalWarns++;
    logs.push(`\n[GATE-C ${args.samples} 次纯随机 · ${label}] 死结果=${deadCount}, 越界=${outList.length}${outList.length ? ` (${outList.join(', ')})` : ''}`);
    if (pure.highCorrPairs.length > 0) logs.push(`[轴间高相关 WARN] ${pure.highCorrPairs.join(', ')} (|r|>0.7)`);

    // 联合双魂阈值：仅在有效轴(total>=3)上计算 min(|z|) 的 25% 分位数，并统计实际触发率
    const active = gateA.activeAxes;
    const minAbsZ = pure.zList.map((z) => Math.min(...active.map((d) => Math.abs(z[d])))).sort((a, b) => a - b);
    const jointP25 = Number((minAbsZ[Math.floor(minAbsZ.length * 0.25)] || 0).toFixed(3));
    const actualDualPct = ((minAbsZ.filter((v) => v <= jointP25).length / minAbsZ.length) * 100).toFixed(1);
    logs.push(`[联合双魂阈值 · ${label}] 有效轴=[${active.map((d) => MAIN_AXES[d]).join(',')}] | min(|z|)<=${jointP25} (实际触发=${actualDualPct}%) | mu=[${pure.mu.map((v) => v.toFixed(2)).join(',')}] | sd=[${pure.sd.map((v) => v.toFixed(2)).join(',')}]`);

    // GATE-B 全选同槽位反作弊
    const sameSlotIds = new Set();
    for (let slot = 0; slot < 4; slot++) {
      const raw = [0, 0, 0, 0];
      for (const q of questions) {
        const s = q.options[slot].scores;
        raw[0] += s.F_R || 0;
        raw[1] += s.C_D || 0;
        raw[2] += s.H_E || 0;
        raw[3] += s.O_S || 0;
      }
      const z = [0, 1, 2, 3].map((d) => (raw[d] - pure.mu[d]) / pure.sd[d]);
      sameSlotIds.add(matchResult(z, data.results).key);
    }
    const gateBPass = sameSlotIds.size > 1;
    if (!gateBPass) report.totalFails++;
    logs.push(`[GATE-B 全选同槽位反作弊 · ${label}] 落位去重=${sameSlotIds.size} (${[...sameSlotIds].join(', ')}) -> ${gateBPass ? 'PASS' : 'FAIL'}`);

    // GATE-D 槽位偏倚仿真（按槽位 A/B/C/D 权重抽样）
    const weighted = simulateBranch(questions, data.results, args.samples, args.weights);
    const top3 = [...weighted.dist.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
    logs.push(`[GATE-D ${args.samples} 次槽位偏倚仿真 · ${label}] Top3=${top3.map(([k, c]) => `${k}:${((c / args.samples) * 100).toFixed(1)}%`).join(' | ')}`);

    // GATE-E 定向极化探针
    const gateEFails = checkPolarization(label, questions, data.results, pure.mu, pure.sd, logs);
    report.totalFails += gateEFails;

    report.branches[label] = {
      deadCount,
      outOfRange: outList,
      sameSlot: [...sameSlotIds],
      top3: top3.map(([k, c]) => ({ key: k, pct: Number(((c / args.samples) * 100).toFixed(2)) })),
      gateEFails,
      activeAxes: active.map((d) => MAIN_AXES[d]),
      jointP25,
      actualDualPct: Number(actualDualPct),
      mu: pure.mu.map((v) => Number(v.toFixed(4))),
      sd: pure.sd.map((v) => Number(v.toFixed(4))),
      lowDiffItems: gateA.lowDiffItems,
    };
  }

  logs.push(`\n=== 汇总：FAIL=${report.totalFails}, WARN=${report.totalWarns} ===`);
  if (args.json) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(logs.join('\n'));
  }
  process.exit(report.totalFails > 0 ? 1 : 0);
}

main();
