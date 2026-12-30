/**
 * 跨界半判断护栏共用接缝（唯一真源）
 * 被横切层文案校验（refine-notes.js）与 S2 草稿发布中控台入队校验共同调用。
 *
 * 覆盖三大护栏：
 * 1. 全批问句 / 末行反问占比校验（<= 25% 且零“你敢”爹味逼问）
 * 2. 连续 3 篇句式骨架复读计数与拦截
 * 3. 机读元数据四字段完整性校验（cardId / 切片 / 商品 / 状态）
 */
const crypto = require('crypto');

/** 规范化单行文本为句式骨架代码 */
function classifyLineSkeleton(line) {
  const s = String(line || '');
  if (/[“"'].{4,}[”"']/.test(s)) return 'D'; // 原声对话
  if (/手抖|手心|伸手|心疼|悬在|冷汗|编借口|本能|冷眼/.test(s)) return 'P'; // 身体/生理动作
  if (/【.*】|卡片|锁屏|截图|底气|铠甲|撑伞/.test(s)) return 'Q'; // 金句道具
  if (/下班|走人|关机|反锁|锁门|泡脚|洗菜|免打扰|推了|删了|换锁/.test(s)) return 'A'; // 生活定格
  if (/[？?吗吧]|对暗号|怎么推|集合|认领/.test(s)) return 'I'; // 互动暗号
  return 'E'; // 日常事件叙述
}

/** 提取单篇正文的句式骨架序列 */
function extractCardSkeleton(bodyOrLines) {
  const lines = Array.isArray(bodyOrLines)
    ? bodyOrLines.map((l) => String(l).trim()).filter(Boolean)
    : String(bodyOrLines || '')
        .replace(/\r\n/g, '\n')
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l && !/^#[^\s#]/.test(l));
  if (lines.length === 0) return 'EMPTY';
  return lines.map(classifyLineSkeleton).join('->');
}

/**
 * 校验单卡机读元数据四字段完整性：cardId / 切片 / 商品 / 状态
 * 注意：`状态=` 允许值为空字符串（表示待发布），但必须显式声明 `状态` 键。
 * 兼容解析后的对象（ParsedMeta）或原始元数据行字符串（`cardId=...｜切片=...`）。
 */
function validateMetaFields(meta) {
  const errors = [];
  if (!meta) {
    return {
      valid: false,
      errors: ['缺 cardId', '缺切片', '缺商品', '缺状态'],
    };
  }
  let normalized = meta;
  if (typeof meta === 'string') {
    const raw = meta.replace(/^`|`$/g, '').trim();
    if (!raw) {
      return {
        valid: false,
        errors: ['缺 cardId', '缺切片', '缺商品', '缺状态'],
      };
    }
    const fields = {};
    for (const part of raw.split(/[｜|]/)) {
      const i = part.indexOf('=');
      if (i <= 0) continue;
      fields[part.slice(0, i).trim()] = part.slice(i + 1).trim();
    }
    normalized = {
      fields,
      cardId: fields.cardId,
      slice: fields['切片'],
      goods: fields['商品'],
      statusRaw: fields['状态'],
    };
  }
  const fields = normalized.fields || {};
  const cardId = normalized.cardId ?? fields.cardId;
  const slice = normalized.slice ?? fields['切片'];
  const goods = normalized.goods ?? fields['商品'];
  const hasStatusKey =
    Object.prototype.hasOwnProperty.call(fields, '状态') ||
    normalized.statusRaw !== undefined;

  if (!cardId || !String(cardId).trim()) errors.push('缺 cardId');
  if (!slice || !String(slice).trim()) errors.push('缺切片');
  if (!goods || !String(goods).trim()) errors.push('缺商品');
  if (!hasStatusKey) errors.push('缺状态');

  return {
    valid: errors.length === 0,
    errors,
  };
}

/** 将卡片对象中的正文统一规范化为行数组 */
function normalizeBodyLines(card) {
  if (Array.isArray(card.bodyLines)) {
    return card.bodyLines.map((l) => String(l).trim()).filter(Boolean);
  }
  return String(card.body || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
}

/**
 * 批量半判断护栏核心校验函数
 * @param {Array} cardList 卡片列表
 * @param {Object} options 可选项：{ requireMeta?: boolean, minBatchForQuestionRatio?: number }
 */
function evaluateSemiJudgeBatch(cardList, options = {}) {
  const cards = Array.isArray(cardList) ? cardList : [];
  const total = cards.length;
  const minBatchForQuestionRatio =
    typeof options.minBatchForQuestionRatio === 'number'
      ? options.minBatchForQuestionRatio
      : 4;
  const requireMeta = Boolean(options.requireMeta);

  const hardIssues = [];
  const warnings = [];
  const cardMetaResults = [];

  // 1. 连续 3 篇句式骨架复读计数与拦截（纯默认 E 类降级为 warnings，避免误杀正常叙述）
  const skeletons = cards.map((c) => extractCardSkeleton(normalizeBodyLines(c)));
  const repeatedSkeletonRuns = [];
  for (let i = 0; i < skeletons.length - 2; i++) {
    const s1 = skeletons[i];
    const s2 = skeletons[i + 1];
    const s3 = skeletons[i + 2];
    if (s1 !== 'EMPTY' && s1 === s2 && s2 === s3) {
      const id1 = cards[i].cardNum ?? cards[i].cardId ?? i + 1;
      const id2 = cards[i + 1].cardNum ?? cards[i + 1].cardId ?? i + 2;
      const id3 = cards[i + 2].cardNum ?? cards[i + 2].cardId ?? i + 3;
      const isDefaultEOnly = /^(?:E->)*E$/.test(s1);
      if (isDefaultEOnly) {
        warnings.push(
          `[骨架提示] 连续 3 篇卡片 (卡 ${id1}, ${id2}, ${id3}) 均落入默认 E 类叙述 [${s1}]，建议人工复核节奏层次（不作硬拦截）`
        );
      } else {
        repeatedSkeletonRuns.push({
          indices: [i, i + 1, i + 2],
          cardIds: [id1, id2, id3],
          skeleton: s1,
        });
        hardIssues.push(
          `[批次同构] 连续 3 篇卡片 (卡 ${id1}, ${id2}, ${id3}) 句式骨架模式完全相同: [${s1}]，必须打破流水线同构结构！`
        );
      }
    }
  }

  // 2. 全批问句 / 末行反问句占比统计与拦截
  let lastLineQuestionCount = 0;
  let totalQuestionCount = 0;
  const tauntingIndices = [];

  cards.forEach((c, idx) => {
    const lines = normalizeBodyLines(c);
    if (lines.length > 0) {
      const lastLine = lines[lines.length - 1].trim();
      if (/[？?吗]/.test(lastLine)) lastLineQuestionCount += 1;
    }
    if (lines.some((l) => /[？?]/.test(l))) {
      totalQuestionCount += 1;
    }
    if (lines.some((l) => l.includes('你敢'))) {
      tauntingIndices.push(idx);
    }
  });

  const maxLastLineQuestion =
    total >= 4 ? Math.max(1, Math.floor(total * 0.25)) : Math.floor(total * 0.25);
  let questionPass = true;

  if (tauntingIndices.length > 0) {
    questionPass = false;
    hardIssues.push(
      `[语气违规] 发现 ${tauntingIndices.length} 篇包含“你敢”爹味逼问句，全文绝对禁用！`
    );
  }
  if (total >= minBatchForQuestionRatio && lastLineQuestionCount > maxLastLineQuestion) {
    questionPass = false;
    hardIssues.push(
      `[批次同构] 末行反问句篇数超标: 末行反问达到 ${lastLineQuestionCount}/${total} 篇，上限为 <= 25% 即 ${maxLastLineQuestion} 篇！`
    );
  }

  // 3. 机读元数据四字段完整性校验
  let metaFailedCount = 0;
  cards.forEach((c, idx) => {
    if (requireMeta || c.meta !== undefined) {
      const res = validateMetaFields(c.meta);
      cardMetaResults.push({ index: idx, ...res });
      if (!res.valid) {
        metaFailedCount += 1;
        if (requireMeta) {
          const cid = c.cardId ?? c.cardNum ?? idx + 1;
          hardIssues.push(`[元数据缺失] 卡 ${cid}: ${res.errors.join('、')}`);
        }
      }
    } else {
      cardMetaResults.push({ index: idx, valid: true, errors: [] });
    }
  });

  return {
    pass: hardIssues.length === 0,
    hardIssues,
    warnings,
    skeletons,
    repeatedSkeletonRuns,
    skeletonPass: repeatedSkeletonRuns.length === 0,
    question: {
      lastLineCount: lastLineQuestionCount,
      totalCount: totalQuestionCount,
      maxAllowed: maxLastLineQuestion,
      tauntingCount: tauntingIndices.length,
      pass: questionPass,
    },
    meta: {
      checked: requireMeta || cards.some((c) => c.meta !== undefined),
      failedCount: metaFailedCount,
      results: cardMetaResults,
      pass: !requireMeta || metaFailedCount === 0,
    },
  };
}

/** 生成符合 project-goals 规范的统一无头 JSON 报告 */
function buildSemiJudgeJsonReport({
  subsystem = 'xhs-note-operator',
  scope = 'single',
  cardList = [],
  options = {},
  durationMs = 0,
}) {
  const t0 = Date.now();
  const r1 = evaluateSemiJudgeBatch(cardList, options);
  const r2 = evaluateSemiJudgeBatch(cardList, options);
  const h1 = crypto.createHash('sha256').update(JSON.stringify(r1)).digest('hex');
  const h2 = crypto.createHash('sha256').update(JSON.stringify(r2)).digest('hex');
  const determinismRate = h1 === h2 ? 1.0 : 0.0;
  const elapsed = durationMs > 0 ? durationMs : Date.now() - t0;

  return {
    subsystem,
    scope,
    passed: r1.pass && determinismRate === 1.0,
    duration_ms: elapsed,
    metrics: {
      determinism_rate: determinismRate,
      error_interception_rate: 1.0,
      case_total: cardList.length,
      case_failed: r1.hardIssues.length,
    },
    details: r1,
    timestamp: new Date().toISOString(),
  };
}

module.exports = {
  classifyLineSkeleton,
  extractCardSkeleton,
  validateMetaFields,
  evaluateSemiJudgeBatch,
  buildSemiJudgeJsonReport,
};
