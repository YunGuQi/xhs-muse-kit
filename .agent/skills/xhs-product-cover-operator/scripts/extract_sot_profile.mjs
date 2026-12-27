/**
 * 真源数据提取与计分引擎留档脚本 (extract_sot_profile.mjs)
 * 功能：真实加载 design/test-platform/lib 下的题库与 *Engine.calculate()，
 *       运行典型答卷算出真源结果与维度分值，自动清洗伪百分位字段，输出 sot_snapshot.json。
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const PLATFORM_DIR = path.join(REPO_ROOT, 'design', 'test-platform');
const TSX_CLI = path.join(PLATFORM_DIR, 'node_modules', 'tsx', 'dist', 'cli.mjs');

// 若直接以 node 启动而未在 tsx 运行时中，自动通过本地 tsx 透明拉起自身以解析 .ts 模块
if (!process.argv.includes('--_tsx')) {
  if (!fs.existsSync(TSX_CLI)) {
    console.error(`[错误] 未找到 tsx 运行时：${TSX_CLI}，请先在 design/test-platform 安装依赖。`);
    process.exit(1);
  }
  const res = spawnSync(
    process.execPath,
    [TSX_CLI, __filename, ...process.argv.slice(2), '--_tsx'],
    { stdio: 'inherit', cwd: REPO_ROOT }
  );
  process.exit(res.status ?? 1);
}

/**
 * 解析命令行参数
 */
function parseArgs(argv) {
  const args = { test: 'xiyou', branch: 'work', target: '', out: '' };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--test' && argv[i + 1]) args.test = argv[++i];
    else if (token === '--branch' && argv[i + 1]) args.branch = argv[++i];
    else if (token === '--target' && argv[i + 1]) args.target = argv[++i];
    else if (token === '--out' && argv[i + 1]) args.out = argv[++i];
  }
  return args;
}

/**
 * 清洗文本中的伪百分位或排名话术（如 "98%"、"击败99%"），遵守防伪百分位硬禁令
 */
function stripPercentText(text) {
  if (!text || typeof text !== 'string') return '';
  return text
    .replace(/\s*\([^)]*\d+(?:\.\d+)?%[^)]*\)/g, '')
    .replace(/\d+(?:\.\d+)?%/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

/**
 * 清洗简介文本：消除冗余“你，”断句残词并严格截断至最后一个完整句末标点
 */
function cleanIntroText(text) {
  let s = stripPercentText(text);
  s = s.replace(/([。！？])\s*你[，,]\s*/g, '$1');
  if (s && !/[。！？…”」]$/.test(s)) {
    const lastEnd = Math.max(s.lastIndexOf('。'), s.lastIndexOf('！'), s.lastIndexOf('？'));
    if (lastEnd > 0) s = s.slice(0, lastEnd + 1);
  }
  return s.trim();
}

/**
 * 动态加载 design/test-platform/lib 下指定模块
 */
async function loadLib(relPath) {
  const fullPath = path.join(PLATFORM_DIR, 'lib', relPath);
  return import(pathToFileURL(fullPath).href);
}

/**
 * 测试 1：西游人格生存图鉴 (xiyou) 真源提取与跑分
 */
async function runXiyou(targetKey = 'RDHS', branch = 'work') {
  const data = await loadLib('xiyou-data.ts');
  const { XiyouEngine } = await loadLib('engines/xiyou.engine.ts');

  const questions = branch === 'love' ? data.xiyouLoveQuestions : data.xiyouWorkQuestions;
  const norm = branch === 'love' ? data.XIYOU_LOVE_NORM : data.XIYOU_WORK_NORM;
  const engine = new XiyouEngine();

  // 根据目标 4 字母编码 [F|R, C|D, H|E, O|S] 贪心挑选贴合真源选项
  const wantPos = [
    targetKey[0] === 'F' ? 1 : -1,
    targetKey[1] === 'C' ? 1 : -1,
    targetKey[2] === 'H' ? 1 : -1,
    targetKey[3] === 'O' ? 1 : -1,
  ];

  // 构造自然均衡的典型作答向量：目标极性累计 Z 约 ±0.8~1.3（避免全部极端贴边到 5 / 99.5）
  const targetZ = wantPos.map((w) => w * 0.95);
  const targetRaw = [
    norm.mu[0] + targetZ[0] * norm.sigma[0],
    norm.mu[1] + targetZ[1] * norm.sigma[1],
    norm.mu[2] + targetZ[2] * norm.sigma[2],
    norm.mu[3] + targetZ[3] * norm.sigma[3],
    norm.mu[4] - 0.85 * norm.sigma[4], // 较低内耗 -> 较高情绪稳态续航
    norm.mu[5] + 1.05 * norm.sigma[5], // 较高职场钝感屏蔽
  ];

  const pickedIndices = [];
  const optionIds = [];
  const runningRaw = [0, 0, 0, 0, 0, 0];

  questions.forEach((q, qIdx) => {
    const progress = (qIdx + 1) / questions.length;
    let bestIdx = 0;
    let bestLoss = Infinity;
    q.options.forEach((opt, oIdx) => {
      const s = opt.scores;
      const cand = [
        runningRaw[0] + s.F_R,
        runningRaw[1] + s.C_D,
        runningRaw[2] + s.H_E,
        runningRaw[3] + s.O_S,
        runningRaw[4] + s.Fric,
        runningRaw[5] + s.Shield,
      ];
      // 追踪分步目标进度，算出既符合人物特征又自然有层次的作答
      let loss = 0;
      for (let d = 0; d < 6; d++) {
        const diff = cand[d] - targetRaw[d] * progress;
        const weight = d < 4 ? 1.5 : 0.9;
        loss += weight * diff * diff;
      }
      if (loss < bestLoss) {
        bestLoss = loss;
        bestIdx = oIdx;
      }
    });
    pickedIndices.push(bestIdx);
    const chosen = q.options[bestIdx];
    optionIds.push(chosen.id);
    runningRaw[0] += chosen.scores.F_R;
    runningRaw[1] += chosen.scores.C_D;
    runningRaw[2] += chosen.scores.H_E;
    runningRaw[3] += chosen.scores.O_S;
    runningRaw[4] += chosen.scores.Fric;
    runningRaw[5] += chosen.scores.Shield;
  });

  // 确保不全为同一顺位
  if (pickedIndices.every((v) => v === pickedIndices[0])) {
    const q0 = questions[0];
    const altIdx = (pickedIndices[0] + 1) % q0.options.length;
    pickedIndices[0] = altIdx;
    optionIds[0] = q0.options[altIdx].id;
  }

  // 若某个轴未翻过常模均值线，定向微调单题替换使其严格命中目标席位
  for (let attempt = 0; attempt < 20; attempt++) {
    const calcCheck = await engine.calculate({ optionIds, testId: 'xiyou' });
    if (calcCheck.key === targetKey) break;
    // 查找偏差最大的轴并替换一题
    let fixed = false;
    for (let axis = 0; axis < 4 && !fixed; axis++) {
      if (calcCheck.key[axis] !== targetKey[axis]) {
        const axisField = ['F_R', 'C_D', 'H_E', 'O_S'][axis];
        for (let qIdx = 0; qIdx < questions.length && !fixed; qIdx++) {
          const curOpt = questions[qIdx].options[pickedIndices[qIdx]];
          for (let oIdx = 0; oIdx < questions[qIdx].options.length; oIdx++) {
            const candOpt = questions[qIdx].options[oIdx];
            const delta = candOpt.scores[axisField] - curOpt.scores[axisField];
            if (wantPos[axis] * delta > 0) {
              pickedIndices[qIdx] = oIdx;
              optionIds[qIdx] = candOpt.id;
              fixed = true;
              break;
            }
          }
        }
      }
    }
    if (!fixed) break;
  }

  const res = await engine.calculate({ optionIds, testId: 'xiyou' });
  if (res.key !== targetKey) {
    throw new Error(`西游引擎实算结果为 ${res.key}，未能命中预设目标 ${targetKey}`);
  }

  const allResults = data.xiyouResults;
  const otherResultsPreview = allResults
    .filter((r) => r.key !== res.key)
    .map((r) => ({
      key: r.key,
      name: r.name,
      title: branch === 'love' && r.loveContext ? r.loveContext.title : r.title,
    }));

  return {
    testId: 'xiyou',
    testName: '西游人格生存图鉴',
    chineseDirName: '西游人格生存图鉴',
    specs: {
      questionCount: questions.length,
      dualBranchQuestionTotal: data.xiyouWorkQuestions.length + data.xiyouLoveQuestions.length,
      dimensionCount: res.radar.length,
      resultCount: allResults.length,
      estimatedMinutes: 3,
      specSummary: `${questions.length}道真实场景题 · 约3分钟 · ${allResults.length}席法相深度解析`,
    },
    dimensions: res.radar.map((d) => d.label),
    sampleAnswer: { branch, optionIds },
    sampleResult: {
      key: res.key,
      name: res.name,
      title: res.title,
      subtitle: stripPercentText(res.rarityLabel),
      tags: Array.isArray(res.tags) ? res.tags : [],
      quote: res.originalQuote || res.quote,
      authoredQuote: res.authoredQuote || '',
      introAnalysis: res.introAnalysis || res.description,
      trueFormName: res.trueFormName || '',
      dharmaStage: res.dharma?.stage || '',
      subPersona: res.subPersona ? { key: res.subPersona.key, name: res.subPersona.name, title: res.subPersona.title } : null,
      radar: res.radar.map((d) => ({
        key: d.key,
        label: d.label,
        value: d.value,
        poleHint: d.poleHint,
        isHighlight: Boolean(d.isHighlight),
      })),
    },
    otherResultsPreview,
  };
}

/**
 * 测试 2：性格城市匹配 (city-personality) 真源提取与跑分
 */
async function runCity(targetId = 'city_gz') {
  const data = await loadLib('city-fallback.ts');
  const { CityEngine } = await loadLib('engines/city.engine.ts');
  const engine = new CityEngine();

  const targetCityObj = data.CITY_RESULTS_FALLBACK.find((c) => c.id === targetId) || data.CITY_RESULTS_FALLBACK[3];
  const targetCoords = JSON.parse(targetCityObj.condition).coords;

  const optionIds = data.CITY_QUESTIONS_FALLBACK.map((q) => {
    let bestIdx = 0;
    let bestDot = -Infinity;
    q.options.forEach((opt, idx) => {
      const s = JSON.parse(opt.scores);
      const vec = [s.rhythm || 0, s.env || 0, s.temp || 0, s.social || 0, s.taste || 0];
      const dot = vec.reduce((acc, v, i) => acc + v * targetCoords[i], 0);
      if (dot > bestDot) {
        bestDot = dot;
        bestIdx = idx;
      }
    });
    return String(bestIdx);
  });

  const res = await engine.calculate({ optionIds, testId: 'city-personality' });
  const dimNames = ['节奏韵律', '城市场域', '烟火温度', '社交浓度', '审美格调'];
  const userCoords = res.rawScores?.userCoords || [0, 0, 0, 0, 0];
  // 将原始坐标 [-30, +30] 线性映射至 [15, 95] 以便可视化雷达展示
  const radar = dimNames.map((label, idx) => {
    const val = Number(Math.min(95, Math.max(15, 55 + userCoords[idx] * 2.2)).toFixed(1));
    return { key: `dim_${idx + 1}`, label, value: val, isHighlight: false };
  });
  let maxIdx = 0;
  radar.forEach((d, i) => {
    if (d.value > radar[maxIdx].value) maxIdx = i;
  });
  radar[maxIdx].isHighlight = true;

  const otherResultsPreview = data.CITY_RESULTS_FALLBACK
    .filter((c) => c.id !== res.id)
    .map((c) => {
      const cond = JSON.parse(c.condition);
      return { key: c.id, name: cond.name, title: c.title };
    });

  return {
    testId: 'city-personality',
    testName: '性格城市匹配',
    chineseDirName: '性格城市匹配',
    specs: {
      questionCount: data.CITY_QUESTIONS_FALLBACK.length,
      dimensionCount: 5,
      resultCount: data.CITY_RESULTS_FALLBACK.length,
      estimatedMinutes: 3,
      specSummary: `${data.CITY_QUESTIONS_FALLBACK.length}道场景题 · 约3分钟 · ${data.CITY_RESULTS_FALLBACK.length}座城市深度匹配`,
    },
    dimensions: dimNames,
    sampleAnswer: { branch: 'default', optionIds },
    sampleResult: {
      key: res.id,
      name: res.name,
      title: res.title,
      subtitle: res.residentId || '',
      tags: Array.isArray(res.tags) ? res.tags : [],
      quote: res.quote,
      introAnalysis: cleanIntroText((res.description || '').split('【')[0]),
      radar,
    },
    otherResultsPreview,
  };
}

/**
 * 测试 3：命定恋人 (destiny-lover) 真源提取与跑分
 */
async function runDestinyLover(targetKey = 'ldar') {
  const data = await loadLib('destiny-lover-data.ts');
  const { DestinyLoverEngine } = await loadLib('engines/destiny-lover.engine.ts');
  const engine = new DestinyLoverEngine();

  const wants = {
    L: targetKey[0] === 'l' ? 1 : -1,
    G: targetKey[0] === 'g' ? 1 : -1,
    D: targetKey[1] === 'd' ? 1 : -1,
    S: targetKey[1] === 's' ? 1 : -1,
    A: targetKey[2] === 'a' ? 1 : -1,
    C: targetKey[2] === 'c' ? 1 : -1,
    R: targetKey[3] === 'r' ? 1 : -1,
    P: targetKey[3] === 'p' ? 1 : -1,
  };

  const optionIds = data.destinyLoverQuestions.map((q) => {
    let bestOpt = q.options[0];
    let bestScore = -Infinity;
    for (const opt of q.options) {
      const s = opt.scores;
      const sc =
        wants.L * s.L + wants.G * s.G +
        wants.D * s.D + wants.S * s.S +
        wants.A * s.A + wants.C * s.C +
        wants.R * s.R + wants.P * s.P;
      if (sc > bestScore) {
        bestScore = sc;
        bestOpt = opt;
      }
    }
    return bestOpt.id;
  });

  const res = await engine.calculate({ optionIds, testId: 'destiny-lover' });
  const radarList = (res.radar || []).map((d) => ({
    key: d.label,
    label: d.label,
    value: d.value,
    isHighlight: false,
  }));
  if (radarList.length > 0) {
    let maxIdx = 0;
    radarList.forEach((d, i) => {
      if (d.value > radarList[maxIdx].value) maxIdx = i;
    });
    radarList[maxIdx].isHighlight = true;
  }

  // 注意：刻意不导出 synergy.score，严守防伪百分位禁令
  return {
    testId: 'destiny-lover',
    testName: '命定恋人',
    chineseDirName: '命定恋人',
    specs: {
      questionCount: data.destinyLoverQuestions.length,
      dimensionCount: 4,
      resultCount: data.destinyLoverResults.length,
      estimatedMinutes: 3,
      specSummary: `${data.destinyLoverQuestions.length}道心动题 · 约3分钟 · ${data.destinyLoverResults.length}型命定恋人`,
    },
    dimensions: radarList.map((d) => d.label),
    sampleAnswer: { branch: 'default', optionIds },
    sampleResult: {
      key: res.key,
      name: res.title,
      title: res.title,
      subtitle: res.subtitle || '',
      tags: Array.isArray(res.tags) ? res.tags : [],
      quote: res.quote,
      introAnalysis: cleanIntroText((res.description || '').split('【')[0]),
      radar: radarList,
    },
    otherResultsPreview: data.destinyLoverResults
      .filter((r) => r.key !== res.key)
      .map((r) => ({ key: r.key, name: r.title, title: r.subtitle })),
  };
}

/**
 * 测试 4：恋爱物种领养中心 (love-species) 真源提取与跑分
 */
async function runLoveSpecies(targetKey = 'AESI') {
  const data = await loadLib('love-species-data.ts');
  const { LoveSpeciesEngine } = await loadLib('engines/love-species.engine.ts');
  const engine = new LoveSpeciesEngine();

  const optionIds = data.loveSpeciesQuestions.map((q) => {
    let bestOpt = q.options[0];
    let bestScore = -Infinity;
    for (const opt of q.options) {
      const s = opt.scores || {};
      let sc = 0;
      for (const ch of targetKey) sc += s[ch] || 0;
      if (sc > bestScore) {
        bestScore = sc;
        bestOpt = opt;
      }
    }
    return bestOpt.id;
  });

  const res = await engine.calculate({ optionIds, testId: 'love-species' });
  const chart = (res.radar?.chart || []).map((c) => ({
    key: c.label,
    label: c.label,
    value: c.value,
    isHighlight: Boolean(c.isHighlight),
  }));

  return {
    testId: 'love-species',
    testName: '恋爱物种领养中心',
    chineseDirName: '恋爱物种领养中心',
    specs: {
      questionCount: data.loveSpeciesQuestions.length,
      dimensionCount: 6,
      resultCount: data.loveSpeciesResults.length,
      estimatedMinutes: 3,
      specSummary: `${data.loveSpeciesQuestions.length}道关系题 · 约3分钟 · ${data.loveSpeciesResults.length}种恋爱物种`,
    },
    dimensions: chart.map((c) => c.label),
    sampleAnswer: { branch: 'default', optionIds },
    sampleResult: {
      key: res.key,
      name: res.title,
      title: res.title,
      subtitle: res.emoji || '',
      tags: Array.isArray(res.tags) ? res.tags : [],
      quote: res.careGuide || '',
      introAnalysis: cleanIntroText(res.description || ''),
      radar: chart,
    },
    otherResultsPreview: data.loveSpeciesResults
      .filter((r) => r.key !== res.key)
      .map((r) => ({ key: r.key, name: r.title, title: r.emoji || '' })),
  };
}

/**
 * 测试 5：深度情绪内耗 (emotional-friction) 真源提取与跑分（彻底废弃常模百分位，采用纯个人归一化倾向分 0~100）
 */
async function runEmotionalFriction(targetKey = 'low') {
  const data = await loadLib('data.ts');
  const { EmoEngine } = await loadLib('engines/emo.engine.ts');
  const engine = new EmoEngine();

  // 目标均衡特征答卷：low 保持高边界防御的同时保留真实适度敏感/推演，避免出现 0 针刺
  const targetVec = targetKey === 'low' ? [11, 9, 6, 40] : [26, 30, 20, 12];
  const running = [0, 0, 0, 0];
  const optionIds = data.questions.map((q, idx) => {
    const progress = (idx + 1) / data.questions.length;
    let bestOpt = q.options[0];
    let bestLoss = Infinity;
    for (const opt of q.options) {
      const cand = [
        running[0] + (opt.senScore || 0),
        running[1] + (opt.rumScore || 0),
        running[2] + (opt.plsScore || 0),
        running[3] + (opt.bndScore || 0),
      ];
      let loss = 0;
      for (let d = 0; d < 4; d++) {
        const diff = cand[d] - targetVec[d] * progress;
        loss += diff * diff;
      }
      if (loss < bestLoss) {
        bestLoss = loss;
        bestOpt = opt;
      }
    }
    running[0] += bestOpt.senScore || 0;
    running[1] += bestOpt.rumScore || 0;
    running[2] += bestOpt.plsScore || 0;
    running[3] += bestOpt.bndScore || 0;
    return String(bestOpt.id);
  });

  const res = await engine.calculate({ optionIds, testId: 'emotional-friction' });
  const clamp = (v, lo = 5, hi = 98) => Math.max(lo, Math.min(hi, v));
  const round1 = (v) => Number(v.toFixed(1));
  const senNorm = clamp(round1((running[0] / 42) * 100));
  const rumNorm = clamp(round1((running[1] / 49) * 100));
  const plsNorm = clamp(round1((running[2] / 40) * 100));
  const bndNorm = clamp(round1((running[3] / 60) * 100));
  const avdNorm = clamp(Math.round(0.65 * bndNorm + 0.25 * (100 - plsNorm) + 0.1 * senNorm));
  const blmNorm = clamp(Math.round(0.6 * rumNorm + 0.3 * plsNorm + 0.1 * (100 - bndNorm)));

  const radar = [
    { key: 'sen', label: '感官敏感度', value: senNorm, isHighlight: false },
    { key: 'rum', label: '反复推演度', value: rumNorm, isHighlight: false },
    { key: 'pls', label: '社交迁就度', value: plsNorm, isHighlight: false },
    { key: 'bnd', label: '边界防御力', value: bndNorm, isHighlight: false },
    { key: 'avd', label: '抽离防卫度', value: avdNorm, isHighlight: false },
    { key: 'blm', label: '内归因倾向', value: blmNorm, isHighlight: false },
  ];
  let maxIdx = 0;
  radar.forEach((d, i) => {
    if (d.value > radar[maxIdx].value) maxIdx = i;
  });
  radar[maxIdx].isHighlight = true;

  // 严格剥离 overallRank 与 overallText，不进入快照
  return {
    testId: 'emotional-friction',
    testName: '深度情绪内耗',
    chineseDirName: '深度情绪内耗',
    specs: {
      questionCount: data.questions.length,
      dimensionCount: 6,
      resultCount: data.results.length,
      estimatedMinutes: 3,
      specSummary: `${data.questions.length}道场景题 · 约3分钟 · ${data.results.length}种情绪画像`,
    },
    dimensions: radar.map((d) => d.label),
    sampleAnswer: { branch: 'default', optionIds },
    sampleResult: {
      key: res.key,
      name: res.title,
      title: res.title,
      subtitle: '',
      tags: typeof res.tags === 'string' ? res.tags.split(',').map((t) => t.trim()) : (res.tags || []),
      quote: res.quote || '',
      introAnalysis: cleanIntroText(res.description || ''),
      radar,
    },
    otherResultsPreview: data.results
      .filter((r) => r.key !== res.key)
      .map((r) => ({ key: r.key, name: r.title, title: r.quote || '' })),
  };
}

/**
 * 测试 6：大女主觉醒测试 (family-origin) 真源提取与跑分
 */
async function runFamilyOrigin(targetId = 'r1') {
  const data = await loadLib('family-origin-data.ts');
  const { FamilyOriginEngine } = await loadLib('engines/family-origin.engine.ts');
  const engine = new FamilyOriginEngine();

  const optionIds = data.familyOriginQuestions.map((q) => {
    let bestOpt = q.options[0];
    let bestScore = Infinity;
    for (const opt of q.options) {
      const val = opt.scores?.score ?? 2;
      if (targetId === 'r1' ? val < bestScore : val > bestScore) {
        bestScore = val;
        bestOpt = opt;
      }
    }
    return bestOpt.id;
  });

  const res = await engine.calculate({ optionIds, testId: 'family-origin' });
  const radar = (res.radar || []).map((item, idx) => ({
    key: `dim_${idx + 1}`,
    label: item.subject,
    value: item.A,
    isHighlight: false,
  }));
  if (radar.length > 0) {
    let maxIdx = 0;
    radar.forEach((d, i) => {
      if (d.value > radar[maxIdx].value) maxIdx = i;
    });
    radar[maxIdx].isHighlight = true;
  }

  return {
    testId: 'family-origin',
    testName: '大女主觉醒测试',
    chineseDirName: '大女主觉醒测试',
    specs: {
      questionCount: data.familyOriginQuestions.length,
      dimensionCount: 3,
      resultCount: data.familyOriginResults.length,
      estimatedMinutes: 3,
      specSummary: `${data.familyOriginQuestions.length}道觉醒题 · 约3分钟 · ${data.familyOriginResults.length}型大女主画像`,
    },
    dimensions: radar.map((d) => d.label),
    sampleAnswer: { branch: 'default', optionIds },
    sampleResult: {
      key: res.key,
      name: res.name,
      title: res.subtitle || res.name,
      subtitle: stripPercentText(res.attachmentType || ''),
      tags: Array.isArray(res.tags) ? res.tags : [],
      quote: res.quote || '',
      introAnalysis: cleanIntroText((res.content || '').split('\n\n')[0]),
      radar,
    },
    otherResultsPreview: data.familyOriginResults
      .filter((r) => r.id !== res.key)
      .map((r) => ({ key: r.id, name: r.name, title: r.subtitle })),
  };
}

/**
 * 最终快照全局伪百分位自检，确保绝不夹带 "%" 或排名欺诈词
 */
function assertNoFakePercentile(snapshot) {
  const serialized = JSON.stringify(snapshot);
  if (/%|击败|全网前/.test(serialized)) {
    throw new Error('真源快照净化检查未通过：检测到疑似伪百分位或排名字段，请排查清洗规则！');
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  let snapshot;

  switch (args.test) {
    case 'xiyou':
      snapshot = await runXiyou(args.target || 'RDHS', args.branch || 'work');
      break;
    case 'city':
    case 'city-personality':
      snapshot = await runCity(args.target || 'city_gz');
      break;
    case 'destiny-lover':
      snapshot = await runDestinyLover(args.target || 'ldar');
      break;
    case 'love-species':
      snapshot = await runLoveSpecies(args.target || 'AESI');
      break;
    case 'emotional-friction':
      snapshot = await runEmotionalFriction(args.target || 'low');
      break;
    case 'family-origin':
      snapshot = await runFamilyOrigin(args.target || 'r1');
      break;
    default:
      throw new Error(`未知测试 ID: ${args.test}`);
  }

  snapshot.generatedAt = new Date().toISOString();
  snapshot.specVersion = 'SPEC-QIANFAN-3X4-V1';

  assertNoFakePercentile(snapshot);

  const defaultOut = path.join(
    REPO_ROOT,
    'design',
    'product-docs',
    snapshot.chineseDirName,
    'assets',
    '千帆',
    'v2_3x4',
    'sot_snapshot.json'
  );
  const outPath = args.out ? path.resolve(REPO_ROOT, args.out) : defaultOut;
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(snapshot, null, 2), 'utf-8');

  console.log(`[成功] 真源跑分快照已留档: ${outPath}`);
  console.log(
    `[核验] testId=${snapshot.testId} | 题量=${snapshot.specs.questionCount} | 维度=${snapshot.specs.dimensionCount} | 结果总数=${snapshot.specs.resultCount} | 示例=${snapshot.sampleResult.key}(${snapshot.sampleResult.name})`
  );
}

main().catch((err) => {
  console.error('[失败] 真源跑分提取异常:', err);
  process.exit(1);
});
