import { prisma } from '../prisma';
import {
  XIYOU_LOVE_NORM,
  XIYOU_TEST_ID,
  XIYOU_WORK_NORM,
  XiyouBranchMode,
  xiyouLoveQuestions,
  xiyouResults,
  xiyouWorkQuestions,
  XiyouResultProfile,
} from '../xiyou-data';
import { CalculateParams, FinalResult, IScoringEngine } from './engine.interface';

/**
 * 标准正态累积分布函数 Φ(z) 多项式逼近（Abramowitz & Stegun 7.1.26）
 */
function normCDF(z: number): number {
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1.0 / (1.0 + 0.3275911 * x);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const erf = 1.0 - (((((a5 * t + a4) * t + a3) * t + a2) * t + a1) * t) * Math.exp(-x * x);
  return 0.5 * (1.0 + sign * erf);
}

/**
 * 基于作答 ID 列表生成确定性伪随机微扰（范围 [-0.5, +0.5]），防止同分撞车
 */
function deterministicJitter(optionIds: string[], dimIndex: number): number {
  const seedStr = `${optionIds.join('|')}#${dimIndex}`;
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const normalized = ((hash >>> 0) % 1001) / 1000; // 0.000 ~ 1.000
  return normalized - 0.5; // -0.500 ~ +0.500
}

/**
 * 西游人格生存图鉴 6 维常模精算引擎
 */
export class XiyouEngine implements IScoringEngine {
  async calculate({ optionIds, testId }: CalculateParams): Promise<FinalResult> {
    const activeTestId = testId || XIYOU_TEST_ID;
    const raw = [0, 0, 0, 0, 0, 0]; // [F_R, C_D, H_E, O_S, Fric, Shield]
    const pickedOrders: number[] = [];

    // 0. 根据 optionIds[0] 前缀自动识别双分支（xyl- 为恋爱情感面，xyw-/xy- 为职场工位面）
    const firstOptId = String(optionIds[0] || '');
    let branchMode: XiyouBranchMode = firstOptId.startsWith('xyl-') ? 'love' : 'work';

    // 1. DB-First：尝试从数据库拉取选项权重（仅当提交 ID 为纯数字 DB 主键时）
    const numericIds = optionIds.map((id) => parseInt(id, 10)).filter((n) => !isNaN(n) && /^\d+$/.test(String(n)));
    let dbOptions: any[] = [];

    if (numericIds.length > 0 && !firstOptId.startsWith('xyl-') && !firstOptId.startsWith('xyw-')) {
      try {
        dbOptions = await prisma.option.findMany({
          where: { id: { in: numericIds } },
          include: { question: true },
        });
      } catch {
        console.warn('[XiyouEngine] DB 选项读取失败，降级使用本地题库。');
      }
    }

    if (dbOptions.length > 0) {
      // 按提交顺序累加分数并记录顺位
      const optMap = new Map<number, any>();
      dbOptions.forEach((o) => optMap.set(o.id, o));

      for (const idStr of optionIds) {
        const opt = optMap.get(parseInt(idStr, 10));
        if (!opt) continue;
        try {
          const s = opt.scores ? (typeof opt.scores === 'string' ? JSON.parse(opt.scores) : opt.scores) : {};
          if (s._mode === 'love' || s._mode === 'work') {
            branchMode = s._mode;
          }
          raw[0] += Number(s.F_R || 0);
          raw[1] += Number(s.C_D || 0);
          raw[2] += Number(s.H_E || 0);
          raw[3] += Number(s.O_S || 0);
          raw[4] += Number(s.Fric || 0);
          raw[5] += Number(s.Shield || 0);
          if (typeof s._order === 'number') {
            pickedOrders.push(s._order);
          }
        } catch {
          // 忽略单条解析异常
        }
      }
    } else {
      // 2. Local Fallback：按分支匹配本地 20 题常量题库
      const activeQuestions = branchMode === 'love' ? xiyouLoveQuestions : xiyouWorkQuestions;
      const optionSet = new Set(optionIds);
      for (const q of activeQuestions) {
        q.options.forEach((opt, idx) => {
          if (optionSet.has(opt.id)) {
            raw[0] += opt.scores.F_R;
            raw[1] += opt.scores.C_D;
            raw[2] += opt.scores.H_E;
            raw[3] += opt.scores.O_S;
            raw[4] += opt.scores.Fric;
            raw[5] += opt.scores.Shield;
            pickedOrders.push(idx + 1);
          }
        });
      }
    }

    // Level 1：全卷同顺位彩蛋拦截（20 题阈值 >= 20，不阻断出票）
    const isAllSameOrder =
      pickedOrders.length >= 20 && pickedOrders.every((ord) => ord === pickedOrders[0]);
    const easterEgg = isAllSameOrder
      ? {
          triggered: true,
          title: '齐天大圣·真假美猴王',
          message: '好家伙！二十难全选同一顺位，莫非你是六耳猕猴派来测算法的？不过真假美猴王终究同源，且看你的本命通关文牒！',
        }
      : {
          triggered: false,
          title: '',
          message: '',
        };

    // Level 2：按分支选用独立常模计算 6 维 Z-Score 并锁定 16 席主席
    const { mu, sigma } = branchMode === 'love' ? XIYOU_LOVE_NORM : XIYOU_WORK_NORM;
    const zScores = raw.map((val, i) => (val - mu[i]) / sigma[i]);

    const axisPairs: Array<[string, string, string]> = [
      ['F', 'R', '行动破局轴'],
      ['C', 'D', '担责边界轴'],
      ['H', 'E', '社交表达轴'],
      ['O', 'S', '秩序结果轴'],
    ];

    const mainChars = axisPairs.map(([pos, neg], idx) => (zScores[idx] >= 0 ? pos : neg));
    const mainKey = mainChars.join('');

    const profile: XiyouResultProfile =
      xiyouResults.find((r) => r.key === mainKey) || xiyouResults[0];

    // Level 3：锁定副席（前 4 轴中 |Z| 最小者极性反转）
    let minAbsIdx = 0;
    let minAbsVal = Math.abs(zScores[0]);
    for (let i = 1; i < 4; i++) {
      const absZ = Math.abs(zScores[i]);
      if (absZ < minAbsVal) {
        minAbsVal = absZ;
        minAbsIdx = i;
      }
    }

    const subChars = [...mainChars];
    const [posPole, negPole, axisLabel] = axisPairs[minAbsIdx];
    subChars[minAbsIdx] = subChars[minAbsIdx] === posPole ? negPole : posPole;
    const subKey = subChars.join('');
    const subProfile = xiyouResults.find((r) => r.key === subKey) || profile;

    let boundaryLabel = '双魂并存';
    if (minAbsVal < 0.25) {
      boundaryLabel = '极近临界·双魂无缝切换';
    } else if (minAbsVal < 0.6) {
      boundaryLabel = '弹性摇摆·遇强则变';
    } else {
      boundaryLabel = '主魂笃定·偶现副相';
    }

    // Level 4：法天象地三档显形度（按前 4 主轴平均极端值触发）
    const avgAbsZ = (Math.abs(zScores[0]) + Math.abs(zScores[1]) + Math.abs(zScores[2]) + Math.abs(zScores[3])) / 4;
    let dharmaStage: '初现' | '显形' | '法天象地' = '初现';
    let dharmaLevel = 1;
    let dharmaDesc = '灵光初露，真身轮廓隐现';
    if (avgAbsZ >= 1.05) {
      dharmaStage = '法天象地';
      dharmaLevel = 3;
      dharmaDesc = '极境共鸣，真身法相轰然显圣';
    } else if (avgAbsZ >= 0.55) {
      dharmaStage = '显形';
      dharmaLevel = 2;
      dharmaDesc = '气场全开，法相轮廓凝实';
    }

    // Level 5：6 维正向雷达映射 [5.0, 99.5]，第 5 轴 Fric 反向映射为“情绪稳态续航” / “情绪续航力”
    const radarDefs =
      branchMode === 'love'
        ? [
            { key: 'F_R', label: '冲突介入度', z: zScores[0], poleHint: '主动沟通/直面冲突 ↔ 退后冷静' },
            { key: 'C_D', label: '关系承接力', z: -zScores[1], poleHint: '主动包容/兜底 ↔ 边界清晰' },
            { key: 'H_E', label: '沟通外显度', z: zScores[2], poleHint: '直接倾诉/表达 ↔ 沉默内收' },
            { key: 'O_S', label: '原则边界感', z: zScores[3], poleHint: '讲理守底线 ↔ 随性顺其自然' },
            { key: 'Fric', label: '情绪续航力', z: -zScores[4], poleHint: '高敏稳态续航' },
            { key: 'Shield', label: '恋爱钝感力', z: zScores[5], poleHint: '防内耗屏蔽力' },
          ]
        : [
            { key: 'F_R', label: '主动破局力', z: zScores[0], poleHint: '主动破局 F ↔ 蓄力观察 R' },
            { key: 'C_D', label: '边界调度力', z: -zScores[1], poleHint: '亲自承接 C ↔ 边界调度 D' },
            { key: 'H_E', label: '外显周旋力', z: zScores[2], poleHint: '语言周旋 H ↔ 直球边界 E' },
            { key: 'O_S', label: '秩序留痕力', z: zScores[3], poleHint: '章程留痕 O ↔ 省事直给 S' },
            { key: 'Fric', label: '情绪稳态续航', z: -zScores[4], poleHint: '情绪稳态 ↔ 高敏细腻' },
            { key: 'Shield', label: '职场钝感屏蔽', z: zScores[5], poleHint: '反画饼屏蔽 ↔ 共情吸收' },
          ];

    let maxRadarVal = -Infinity;
    let maxRadarIdx = 0;

    const rawRadar = radarDefs.map((def, idx) => {
      const pct = normCDF(def.z) * 100 + deterministicJitter(optionIds, idx);
      const clamped = Math.min(99.5, Math.max(5.0, pct));
      const rounded = Number(clamped.toFixed(1));
      if (rounded > maxRadarVal) {
        maxRadarVal = rounded;
        maxRadarIdx = idx;
      }
      return {
        key: def.key,
        label: def.label,
        value: rounded,
        poleHint: def.poleHint,
        isHighlight: false,
      };
    });

    rawRadar[maxRadarIdx].isHighlight = true;

    // 尝试查询 DB ResultConfig（非阻断）
    try {
      await prisma.resultConfig.findFirst({
        where: { condition: profile.key, testId: activeTestId },
      });
    } catch {
      // 忽略 DB 查询异常，本地数据兜底
    }

    // 按分支选取对应场景文案（loveContext 优先于默认职场文案）
    const loveCtx = branchMode === 'love' ? profile.loveContext : undefined;
    const subLoveCtx = branchMode === 'love' ? subProfile.loveContext : undefined;

    return {
      id: profile.id,
      key: profile.key,
      branchMode,
      name: profile.name,
      title: loveCtx ? loveCtx.title : profile.title,
      tags: loveCtx ? loveCtx.tags : profile.tags,
      quote: loveCtx ? loveCtx.originalQuote : profile.originalQuote,
      originalQuote: loveCtx ? loveCtx.originalQuote : profile.originalQuote,
      authoredQuote: loveCtx ? loveCtx.authoredQuote : profile.authoredQuote,
      rarityLabel: loveCtx ? loveCtx.rarityLabel : profile.rarityLabel,
      description: loveCtx ? loveCtx.introAnalysis : profile.introAnalysis,
      introAnalysis: loveCtx ? loveCtx.introAnalysis : profile.introAnalysis,
      spoilerTeaser: loveCtx ? loveCtx.spoilerTeaser : profile.spoilerTeaser,
      previewTip: loveCtx ? loveCtx.previewTip : profile.previewTip,
      // 法天象地显形度（免费端展示轮廓与档位）
      dharma: {
        stage: dharmaStage,
        level: dharmaLevel,
        avgAbsZ: Number(avgAbsZ.toFixed(2)),
        desc: dharmaDesc,
      },
      // 副席人格
      subPersona: {
        key: subProfile.key,
        name: subProfile.name,
        title: subLoveCtx ? subLoveCtx.title : subProfile.title,
        boundaryAxis: axisLabel,
        boundaryStrength: Number(minAbsVal.toFixed(2)),
        boundaryLabel,
      },
      radar: rawRadar,
      rawScores: {
        F_R: raw[0],
        C_D: raw[1],
        H_E: raw[2],
        O_S: raw[3],
        Fric: raw[4],
        Shield: raw[5],
      },
      easterEgg,
      // 后 70% 付费字段（将由 /api/submit 物理剔除，由 /api/verify 动态组装返回）
      trueFormName: loveCtx ? loveCtx.trueFormName : profile.trueFormName,
      trueFormOrigin: loveCtx ? loveCtx.trueFormOrigin : profile.trueFormOrigin,
      psychAnalysis: loveCtx ? loveCtx.psychAnalysis : profile.psychAnalysis,
      officeScenes: loveCtx ? loveCtx.scenes : profile.officeScenes,
      nobleMatch: loveCtx ? loveCtx.nobleMatch : profile.nobleMatch,
      nemesisMatch: loveCtx ? loveCtx.nemesisMatch : profile.nemesisMatch,
      dualSoulStrategy: loveCtx ? loveCtx.dualSoulStrategy : profile.dualSoulStrategy,
      sanctuaryTips: loveCtx ? loveCtx.sanctuaryTips : profile.sanctuaryTips,
    };
  }
}
