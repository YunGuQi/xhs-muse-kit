// refine-notes.js · 通用发帖文案一键排版规整、红线排查与格式核验工具
//
// 适用全业务 5 大测试：
//   - 命定恋人 / 深度情绪内耗 / 恋爱物种领养中心 / 大女主觉醒测试 / 性格城市匹配
//
// 核心原则与门禁设计：
//   【四大硬门禁】（唯一阻断 process.exit(1) 的机审红线）：
//     1. SSOT 真源防编造：结果名、数值雷达维度与得分、quote 金句必须严格对齐数据源（family-origin-data.ts 等），绝不捏造（如严禁编造“内核90+”）；
//     2. 医疗与平台合规红线：严禁 4 个 0 词表（产品词、测试术语、具体临床诊疗词[脱敏/系统脱敏/确诊/抑郁等]、机械营销封杀词[赶紧去查查/快去测测看吧等]）；严格放行“心理/心理测试”合规通用词；
//     3. 草稿铁律绝不自动发布：只做草稿绝不发布，严禁任何浏览器 CDP/自动化发帖调用；
//     4. 基础版式与标签规范：封面 2~3 行且总字数 ≤ 16 字；标题 ≤ 20 字；标签严格 5 个（位1品牌、位2品类、位3结果名）；纯文本无 emoji。
//   【非阻塞灵感参考看板】（全面剥离风格管制，绝不判红、不阻断）：
//     - 热梗雷达覆盖度、口语虚词数量、≤6字短行停顿、5大场域场景道具、末行词表、STYLE_ADVISORY风格建议等全部降为参考，以 💡 建议形式展示；
//   【批次去同构两项硬门禁】：
//     1. 原声对话与开篇事件不跨篇复用；
//     2. 连续 3 篇句式骨架结构模式不完全相同。

const fs = require('fs');
const path = require('path');
const SD = require(path.join(__dirname, 'skill-data.js'));

// 去标点字符集（写死）：中文标点 ，。！？、；：·—…～“”‘’【】 ；英文标点 ,.!?;:"'[] ；所有空白字符（空格、换行、制表符）
const STRIP_PUNCT_REGEX = /[，。！？、；：·—…～“”‘’【】\,\.\!\?\;\:\"\'\[\]\s]/g;

function countBodyCharsNoPunctuation(textOrLines) {
  if (!textOrLines) return 0;
  const str = Array.isArray(textOrLines) ? textOrLines.join('') : String(textOrLines);
  return str.replace(STRIP_PUNCT_REGEX, '').length;
}

// 收尾摆拍高危动作清单（只放动作类；不含环境词如晚风；不含硬禁令的拎包走人、设免打扰/静音）
const RISKY_ENDING_ACTIONS = ['放钥匙', '合上电脑', '戴上耳机'];

// 机械假动作谢幕封杀池（硬阻断）：严禁脱离语境挂假动作补丁
const CLICHE_CURTAIN_CALLS = /(?:按灭手机|熄灯翻身|关掉台灯|关灯睡觉|熄灯睡觉|端起杯子喝茶|回家睡觉|倒头就睡|合上电脑回家|起身关灯|放下手机睡觉|翻身闭眼|躺平睡觉)/;

// 图片版伤口词黑名单（严禁用作封面巨字、内页大词与标题主词）
const IMAGE_WOUND_BLACKLIST = ['困住', '窒息', '咽下', '漏气', '装睡', '崩溃', '发烂', '内耗死了'];

// 图片版擦边治愈词与书面产品术语拦截（2026-12-22 新增）
const IMAGE_SOFT_MEDICAL_WORDS = ['愈合', '治我', '治愈'];
const IMAGE_PRODUCT_TERM_REGEX = /[^\s，。！？、；：]{1,6}型恋人/;

// 图片版固定动作换资源诱导黑名单（严禁在图内文案、正文与置顶首评出现）
const IMAGE_INDUCE_PATTERNS = [
  { label: '诱导扣字母/序号', regex: /扣.{0,8}(?:字母|答案|解析|序号|数字|选项)/ },
  { label: '评论区固定动作诱导', regex: /评论区.{0,8}(?:扣|留字母|打字母|回复.{0,4}(?:看|领|对|拿))/ },
  { label: '互动换取资源诱导', regex: /(?:扣|回复|关注|收藏|点赞).{0,10}(?:看|领|获取|对|解锁).{0,6}(?:解析|答案|结果|资料|模板)/ },
  { label: '艾特点点固定指令', regex: /@点点.{0,12}(?:扣|字母|对答案|看解析)/ },
  { label: '置顶兑现简版解析', regex: /置顶.{0,8}(?:有|看|领|对).{0,4}简版解析/ },
];

/**
 * 轻量图片版词表审查：检查伤口词黑名单（封面/标题/大词）、临床医疗词/封杀词，
 * 以及图内/正文/置顶首评中的固定动作换解析诱导话术；绝不触发文字版的字数与封面行数门禁。
 * @param {string} content 文案文件内容
 * @returns {{ pass: boolean, hits: Array<{ line: number, category: string, word: string, text: string }> }}
 */
function checkImageWords(content) {
  const hits = [];
  const lines = String(content || '').split(/\r?\n/);
  const medicalAndBanWords = [
    ...(SD.REDLINE_WORDS.医疗词 || []),
    ...(SD.REDLINE_WORDS.封杀词 || []),
  ];

  let inVisualTitleZone = false;
  let inTextBlock = false;
  let textBlockLineIndex = 0;

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();

    if (/^```/.test(trimmed)) {
      inTextBlock = !inTextBlock;
      textBlockLineIndex = 0;
      if (!inTextBlock) inVisualTitleZone = false;
      return;
    }

    if (inTextBlock) {
      textBlockLineIndex += 1;
    }

    if (!trimmed || trimmed.startsWith('#')) {
      return;
    }

    const isPinnedCommentLine = /^>\s*\*{0,2}(?:置顶首评|首评)\*{0,2}[：:]/.test(trimmed);

    // 跳过普通 Markdown 引用元信息行，但保留置顶首评行用于诱导与红线审查
    if (trimmed.startsWith('>') && !isPinnedCommentLine) {
      return;
    }

    // 1. 固定动作换解析诱导话术排查（覆盖图内文案、正文与置顶首评）
    IMAGE_INDUCE_PATTERNS.forEach(({ label, regex }) => {
      const m = trimmed.match(regex);
      if (m) {
        hits.push({ line: idx + 1, category: `诱导交换话术(${label})`, word: m[0], text: trimmed });
      }
    });

    if (isPinnedCommentLine) {
      // 置顶首评也需检查医疗/封杀词，但不走封面/大词伤口词逻辑
      medicalAndBanWords.forEach((word) => {
        if (trimmed.includes(word)) {
          hits.push({ line: idx + 1, category: '医疗/封杀红线词', word, text: trimmed });
        }
      });
      return;
    }

    // 判断当前是否进入视觉主词区（封面/标题/巨字/大词/主词），遇到正文/标签/钩子区退出
    if (/^【?(封面|标题|巨字|大词|主词|内页大词)/.test(trimmed) || /^\[(封面|标题|巨字|大词|主词|内页大词)/.test(trimmed)) {
      inVisualTitleZone = true;
    } else if (/^【?(正文|标签|钩子|互动|说明|配图)/.test(trimmed) || /^\[(正文|标签|钩子|互动|说明|配图)/.test(trimmed)) {
      inVisualTitleZone = false;
    }

    // 2. 医疗临床词、擦边治愈词与商业封杀词（全文非注释行通用拦截）
    medicalAndBanWords.forEach((word) => {
      if (trimmed.includes(word)) {
        hits.push({ line: idx + 1, category: '医疗/封杀红线词', word, text: trimmed });
      }
    });
    IMAGE_SOFT_MEDICAL_WORDS.forEach((word) => {
      if (trimmed.includes(word)) {
        hits.push({ line: idx + 1, category: '擦边医疗/治愈词(请换生活表达)', word, text: trimmed });
      }
    });
    const prodTermMatch = trimmed.match(IMAGE_PRODUCT_TERM_REGEX);
    if (prodTermMatch) {
      hits.push({ line: idx + 1, category: '书面产品术语(请译为口语外号)', word: prodTermMatch[0], text: trimmed });
    }

    // 3. 伤口词黑名单（仅拦截封面/标题/大词区及代码块前 3 行，允许问号结尾的轻共鸣钩子）
    const isVisualAnchorLine =
      inVisualTitleZone ||
      (inTextBlock && textBlockLineIndex <= 3) ||
      /(封面|标题|巨字|大词|主词)[：:]/.test(trimmed);
    const isHookQuestion = /[?？]$/.test(trimmed);

    if (isVisualAnchorLine && !isHookQuestion) {
      IMAGE_WOUND_BLACKLIST.forEach((word) => {
        if (trimmed.includes(word)) {
          hits.push({ line: idx + 1, category: '伤口词黑名单', word, text: trimmed });
        }
      });
    }
  });

  return { pass: hits.length === 0, hits };
}

// 做作假文艺高危词库（硬阻断）：严禁无病呻吟与虚假摆拍，须转向小红书真实人话流
const PRETENTIOUS_CLICHE_WORDS = /(?:泡脚桶|深夜泡脚|泡脚桶热气|热气腾腾的泡脚桶|剪黄叶|窗台绿萝|工位绿萝|浇透水|给绿萝浇水|看晚霞|街角看晚霞|独自看晚霞|晚霞吹风|冷风吹在脸上|吹冷风|砂锅热汤面|香薰蜡烛|划火柴|黑胶唱片|沙沙底噪)/;

// 模板例句抄袭封杀池（硬阻断）：严禁照抄旧技能中的具体例句与硬编码道具 (AC-20.1)
const TEMPLATE_CLICHE_WORDS = /(?:工学椅|二姑|一叠报表|报表推到我面前|泡脚桶|回家泡脚|剪黄叶|准点按停打卡|新户口页发群|打卡机指纹)/;

// 正文测试道具弹窗式硬插拦截（硬阻断）：严禁机械广告语式单句硬塞，测试须作为因果融入上下文 (AC-18.2)
const POPUP_TEST_INSERTION_REGEX = /^(?:看了一眼(?:测试)?截图|翻出抽到的.*卡片|看着抽到的.*卡片|自测.*(?:大女主|女王|黑莲花|蔷薇|满级|傲骨|结界|破茧|六边形)|测出.*(?:大女主|女王|黑莲花|蔷薇|满级|傲骨|结界|破茧|六边形)|拿着.*卡片)[。！]?$/;

function checkRiskyEndingActions(bodyLines) {
  const warnings = [];
  if (!bodyLines || bodyLines.length === 0) return warnings;
  const lastTwo = bodyLines.slice(-2);
  for (const action of RISKY_ENDING_ACTIONS) {
    for (const l of lastTwo) {
      if (l.includes(action)) {
        warnings.push(`正文末尾两行命中可能摆拍的高危动作 “${action}”，请确认是否为原生道具或属于摆拍收尾`);
        break;
      }
    }
  }
  return warnings;
}

// 五模式试点与常规执行档（支持极简超短流全面兼容）
const PATTERN_RANGES = {
  '模式一': { min: 10, max: 60, name: '模式一（数字标尺/极简原声）' },
  '模式二': { min: 10, max: 75, name: '模式二（反差自嘲/极简原声）' },
  '模式三': { min: 10, max: 135, name: '模式三（痛点自白/极简原声）' },
  '模式四': { min: 10, max: 80, name: '模式四（怪癖暗号/极简原声）' },
  '模式五': { min: 10, max: 35, name: '模式五（为为定格）' },
  '模式六': { min: 45, max: 120, name: '模式六（爆款情景白描/人设对照）' },
  'A档': { min: 10, max: 35, name: 'A档（纯自嘲微短帖）' },
};

// 模式五专属：反爽文逆袭、突然顿悟与说教鸡汤硬阻断词池
const SHUANGWEN_KEYWORDS = [
  '顿悟', '逆袭', '绝地反击', '打脸', '手撕', '翻盘', '支棱', '爽文', '觉醒了', '蜕变', '重生',
  '当场掀桌', '直接拉黑断亲', '直接拉黑', '断亲', '冷笑一声', '反手打脸', '霸气回怼', '摔在桌上',
  '突然顿悟', '彻底治愈', '拯救了我', '彻底觉醒', '明白了人生的真谛',
  '成为自己的太阳', '风雨自己扛', '劝大家', '记住了', '听我一句劝'
];

/** @returns {'双行对称大字'|'长短大字'|'短长大字'|'长短'|'短长'|'6-2-6夹心'|'长短长'|'短长短'|'递增错落'|'递减错落'|'参差错落'|'长短错落'|null} */
function detectCoverRhythm(lengths) {
  if (!lengths.length) return null;
  const total = lengths.reduce((a, b) => a + b, 0);
  const isS = (n) => n <= 4;
  const isL = (n) => n >= 6;

  // 2 行大字封面合规识别（单行 4~8 字，总字数 8~16 字）
  if (lengths.length === 2) {
    const [a, b] = lengths;
    if (a >= 4 && a <= 8 && b >= 4 && b <= 8 && total <= 16) {
      if (a === b) return '双行对称大字';
      return a > b ? '长短大字' : '短长大字';
    }
    if (isL(a) && isS(b)) return '长短';
    if (isS(a) && isL(b)) return '短长';
    return null;
  }

  // 3 行错落排版识别
  if (lengths.length === 3) {
    const [a, b, c] = lengths;
    if (a === 6 && b === 2 && c === 6) return '6-2-6夹心';
    if (isL(a) && isS(b) && isL(c)) return '长短长';
    if (isS(a) && isL(b) && isS(c)) return '短长短';
    if (a < b && b < c) return '递增错落';
    if (a > b && b > c) return '递减错落';
    // 允许各行在 2~8 字区间且具有差值波动的参差排版
    const min = Math.min(...lengths);
    const max = Math.max(...lengths);
    if (min >= 2 && max - min >= 1 && total <= 16) return '参差错落';
    return null;
  }

  if (lengths.length === 4) {
    const min = Math.min(...lengths);
    const max = Math.max(...lengths);
    if (min <= 4 && max >= 6 && max - min >= 3) return '长短错落';
    return null;
  }
  return null;
}

/**
 * 写作网感与呼吸节奏参考分析（纯参考看板，不判红、不阻塞）
 */
function checkCardRhythmAndPerturbation(bodyLines) {
  const oralWords = SD.ORAL_PERTURBATION_WORDS || [];
  const oralHits = oralWords.filter(w => bodyLines.some(l => l.includes(w)));
  const cleanLines = bodyLines.filter(l => !l.startsWith('#') && !l.startsWith('['));
  const shortLines = cleanLines.filter(l => l.length <= 6);
  const advisories = [];
  const issues = [];

  const minOral = bodyLines.length <= 3 ? 1 : 2;
  if (bodyLines.length > 0 && oralHits.length < minOral) {
    const msg = `[网感提示] 口语虚词建议覆盖 ${minOral} 种 (现 ${oralHits.length} 种)，参考虚词库: ${oralWords.slice(0, 4).join('/')}`;
    advisories.push(msg);
    issues.push(msg);
  }

  if (bodyLines.length >= 4 && shortLines.length === 0) {
    const msg = `[节奏提示] 正文行长过于匀称（缺少 ≤6 字短行节奏停顿），读感像一堵墙`;
    advisories.push(msg);
    issues.push(msg);
  }

  return {
    oralHits,
    shortLines,
    advisories,
    issues,
    pass: issues.length === 0,
  };
}

/**
 * 1. 封面与标题硬门禁（总字数<=16、标题<=20、行数2~3黄金法则、严禁单字成行、严禁生硬切词）
 */
function checkCoverAndTitle({ coverLines = [], title = '', meta = '' }) {
  const issues = [];
  const advisories = [];

  if (title && title.length > 20) {
    issues.push(`[标题字数超标] 标题超长 (${title.length} 字，必须 <= 20 字): ${title}`);
  }

  // 做作假文艺硬门禁拦截（标题与封面）
  const hitTitlePretentious = title && title.match(PRETENTIOUS_CLICHE_WORDS);
  if (hitTitlePretentious) {
    issues.push(`[做作假文艺违规] 标题命中机械文艺做作词汇 "${hitTitlePretentious[0]}"，严禁无病呻吟与虚假摆拍，须转向小红书真实人话流: "${title}"`);
  }
  coverLines.forEach((l, idx) => {
    const hitCover = l.match(PRETENTIOUS_CLICHE_WORDS);
    if (hitCover) {
      issues.push(`[做作假文艺违规] 封面第 ${idx + 1} 行命中做作假文艺词汇 "${hitCover[0]}": "${l}"`);
    }
  });

  // 模板例句抄袭硬门禁拦截（标题与封面）
  const hitTitleTemplate = title && title.match(TEMPLATE_CLICHE_WORDS);
  if (hitTitleTemplate) {
    issues.push(`[模板例句抄袭违规] 标题命中已废弃模板词汇 "${hitTitleTemplate[0]}"，严禁照抄旧技能例句，必须依据真实测试画像衍生生活场景: "${title}"`);
  }
  coverLines.forEach((l, idx) => {
    const hitCoverTemplate = l.match(TEMPLATE_CLICHE_WORDS);
    if (hitCoverTemplate) {
      issues.push(`[模板例句抄袭违规] 封面第 ${idx + 1} 行命中已废弃模板词汇 "${hitCoverTemplate[0]}": "${l}"`);
    }
  });

  const cLengths = coverLines.map(l => l.length);
  const totalCover = cLengths.reduce((a, b) => a + b, 0);

  if (coverLines.length < 2 || coverLines.length > 3) {
    issues.push(`[封面排版违规] 封面总行数限定 2~3 行黄金排版，当前为 ${coverLines.length} 行，已剔除 4 行版式: [${coverLines.join(' / ')}]`);
  }
  if (totalCover > 16) {
    issues.push(`[封面总字数超标] 封面总字数超16字 (${totalCover} 字): [${coverLines.join(' / ')}]`);
  }

  // 封面单字成行硬拦截（单行必须 >= 2 字）
  coverLines.forEach((l, idx) => {
    if (l.trim().length < 2) {
      issues.push(`[封面排版违规] 封面第 ${idx + 1} 行 “${l.trim()}” 仅单字成行，严禁单字单行（每行至少2字）: [${coverLines.join(' / ')}]`);
    }
  });

  // 跨行生硬切词硬拦截
  const PROTECTED_COMPOUNDS = [
    '大女主', '黑莲花', '结界女王', '六边形', '满级', '暗夜蔷薇', '破茧',
    '原生家庭', '老好人', '讨好型', '防盗门', '门禁卡', '智能锁', 'AA账单', '大冤种', '热汤面'
  ];
  for (let i = 0; i < coverLines.length - 1; i++) {
    const prev = coverLines[i].trim();
    const next = coverLines[i + 1].trim();
    // 1. 阿拉伯数字与量纲截断（如 \d$ 接 ^[%％分岁天年]）
    if (/\d$/.test(prev) && /^[%％分岁天年]/.test(next)) {
      issues.push(`[封面生硬切词违规] 封面在第 ${i + 1} 行与第 ${i + 2} 行间切断数值与量纲（“${prev.slice(-2)}” + “${next.slice(0, 2)}”），严禁拆散紧密词: [${coverLines.join(' / ')}]`);
    }
    // 2. 核心词汇跨行截断
    const combined = prev + next;
    for (const comp of PROTECTED_COMPOUNDS) {
      if (combined.includes(comp) && !prev.includes(comp) && !next.includes(comp)) {
        issues.push(`[封面生硬切词违规] 封面在第 ${i + 1} 行与第 ${i + 2} 行间切断专有名词（“${comp}”），严禁拆散紧密词: [${coverLines.join(' / ')}]`);
      }
    }
  }

  // 封面行间同词/车轱辘话复读硬拦截 (AC-18.1)
  const KEYWORDS_TO_CHECK = [
    '破防', '越想越气', '大女主', '崩溃', '搞钱', '算了', '凭什么', '倒贴', '包子', '讨好',
    '内耗', '觉醒', '委屈', '老好人', '大冤种', '大冤头', '翻盘', '窝囊', '面子薄', '发疯',
    '装好人', '装孙子', '擦屁股', '假笑', '心软', '硬撑', '迎合'
  ];
  const reportedKeywords = new Set();
  for (const kw of KEYWORDS_TO_CHECK) {
    const hitCount = coverLines.filter(l => l.includes(kw)).length;
    if (hitCount > 1 && !reportedKeywords.has(kw)) {
      reportedKeywords.add(kw);
      issues.push(`[封面车轱辘话复读违规] 封面行间重复出现核心词 "${kw}" (${hitCount} 行命中)，严禁同义词/车轱辘话堆叠: [${coverLines.join(' / ')}]`);
    }
  }

  // 动态检查跨行重复的 2 字及以上实词（避免同词复读）
  const STOP_GRAMS = new Set(['我们', '你们', '他们', '这个', '那个', '什么', '怎么', '如果', '因为', '所以', '虽然', '但是', '还是', '可以', '没有']);
  for (let i = 0; i < coverLines.length; i++) {
    for (let j = i + 1; j < coverLines.length; j++) {
      const lineA = coverLines[i];
      const lineB = coverLines[j];
      for (let len = 4; len >= 2; len--) {
        for (let s = 0; s <= lineA.length - len; s++) {
          const sub = lineA.substr(s, len);
          if (!STOP_GRAMS.has(sub) && /^[\u4e00-\u9fa5\w]{2,}$/.test(sub)) {
            if (lineB.includes(sub) && !reportedKeywords.has(sub)) {
              const alreadyCovered = Array.from(reportedKeywords).some(k => k.includes(sub));
              if (!alreadyCovered) {
                reportedKeywords.add(sub);
                issues.push(`[封面车轱辘话复读违规] 封面行间重复出现核心词 "${sub}"，严禁同义词/车轱辘话堆叠: [${coverLines.join(' / ')}]`);
              }
            }
          }
        }
      }
    }
  }

  // 封面口语失真与残缺拼凑语法拦截
  const SYNTAX_DISTORTION_REGEX = /(?:微笑好的|好的收到好的|微笑好的收到|白天微笑好的)/;
  coverLines.forEach((l, idx) => {
    const hitDistortion = l.match(SYNTAX_DISTORTION_REGEX);
    if (hitDistortion) {
      issues.push(`[封面口语失真违规] 封面第 ${idx + 1} 行命中残缺机器拼凑语病 "${hitDistortion[0]}"，封面必须为纯正地道的人类口语整句: "${l}"`);
    }
  });

  const rhythm = detectCoverRhythm(cLengths);
  if (!rhythm) {
    advisories.push(`[封面节奏提示] 建议封面采用长短长或短长短错落节奏 (现 [${cLengths.join('/')}]): [${coverLines.join(' / ')}]`);
  }

  // 模式一数字量纲提示（仅限有雷达或真实分值的测试，避免无雷达测试误导）
  if (meta && (meta.includes('模式=模式一') || meta.includes('模式一'))) {
    const hasNum = coverLines.some(l => /\d/.test(l) || /%|％/.test(l));
    if (!hasNum && !meta.includes('深度情绪内耗') && !meta.includes('性格城市')) {
      advisories.push(`[封面认领提示] 模式一建议封面展示数值或百分比量纲强化认领感: [${coverLines.join(' / ')}]`);
    }
  }

  // 严禁考试得分词
  if (coverLines.some(l => /低于\d+分|考了\d+分|得分/.test(l))) {
    issues.push(`[封面违规词] 封面严禁出现考试得分词: [${coverLines.join(' / ')}]`);
  }

  return {
    issues,
    advisories,
    pass: issues.length === 0,
  };
}

/**
 * 2. 正文硬门禁与人味分析
 * 硬门禁：无机械营销封杀词、纯文本无 emoji、测试自然出现一次闭环
 * 风格降级：场景实物、短行、末行词表全部降为灵感参考
 */
function checkBody({ bodyLines = [], coverLines = [], title = '', ssotResult = null }) {
  const issues = [];
  const advisories = [];
  if (!bodyLines || bodyLines.length === 0) return { issues, advisories, pass: true };

  // 单行字数提示（放宽至 <=35 字，保护原声对话与引用完整性，绝不机械切碎）
  bodyLines.forEach((l, idx) => {
    if (l.length > 35) {
      issues.push(`[正文单行超长] 第 ${idx + 1} 行单行超35字 (${l.length} 字)，建议人工断行: ${l}`);
    }
  });

  // 网感与口语分析（仅作建议）
  const rp = checkCardRhythmAndPerturbation(bodyLines);
  advisories.push(...rp.advisories);

  // 做作假文艺硬门禁拦截（正文全篇硬阻断）
  bodyLines.forEach((line, idx) => {
    const hit = line.match(PRETENTIOUS_CLICHE_WORDS);
    if (hit) {
      issues.push(`[做作假文艺违规] 正文第 ${idx + 1} 行命中做作假文艺词汇 "${hit[0]}"，严禁无病呻吟，须使用真实人话流: "${line}"`);
    }
  });

  // 模板例句抄袭硬门禁拦截（正文全篇）
  bodyLines.forEach((line, idx) => {
    const hitTemplate = line.match(TEMPLATE_CLICHE_WORDS);
    if (hitTemplate) {
      issues.push(`[模板例句抄袭违规] 正文第 ${idx + 1} 行命中已废弃模板词汇 "${hitTemplate[0]}"，严禁复读模板道具，须从真实测试画像与生活痛点原发生长: "${line}"`);
    }
  });

  // 第二人称说教句式排查（引号外他人对话原声除外）
  bodyLines.forEach((line, idx) => {
    const isDialogueQuote = /[“"'].*你.*[”"']/.test(line);
    if (!isDialogueQuote && SD.PREACHY_PATTERN && SD.PREACHY_PATTERN.test(line)) {
      advisories.push(`[说教语气提示] 第 ${idx + 1} 行疑似出现第二人称说教句式: "${line}"，建议换为第一人称叙事`);
    }
  });

  // 纯文本表情符号排查（硬门禁）
  const EMOJI_REGEX = /[\u{1F300}-\u{1F9FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1FA00}-\u{1FAFF}\u{FE00}-\u{FE0F}\u{1F000}-\u{1F02F}\u{1F0A0}-\u{1F0FF}]/u;
  bodyLines.forEach((line, idx) => {
    if (EMOJI_REGEX.test(line)) {
      issues.push(`[表情符号违规] 第 ${idx + 1} 行出现 emoji 表情符号: "${line}" (文案强制纯文本)`);
    }
  });

  // 测试自然出现一次闭环强检
  const testLoopRegex = /(测出|测完|报告|指数|测试|自测|拿到.*卡片|得分|测评|截图|锁屏|卡片|底气|铠甲|大女主|黑莲花|六边形|结界|蔷薇|破茧)/;
  const hasTestClosedLoop = bodyLines.some(l => testLoopRegex.test(l));
  if (!hasTestClosedLoop) {
    issues.push(`[测试未自然出现] 正文全篇未见测试道具或金句痕迹（测出/自测/卡片/截图/锁屏/金句等），未形成测试闭环`);
  }

  // 测试道具弹窗式硬插拦截 (AC-18.2)
  bodyLines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (POPUP_TEST_INSERTION_REGEX.test(trimmed)) {
      issues.push(`[测试道具弹窗式硬插违规] 正文第 ${idx + 1} 行出现独立机械广告句 "${trimmed}"，严禁弹窗式硬插，测试必须作为反击或自嘲的情绪催化剂融入因果上下文！`);
    }
  });

  // 末行检查：严禁机械营销套路词（硬门禁）、假动作谢幕与命名烂尾拦截
  if (bodyLines.length > 0) {
    const lastLine = bodyLines[bodyLines.length - 1].trim();
    if (CLICHE_CURTAIN_CALLS.test(lastLine)) {
      const hit = lastLine.match(CLICHE_CURTAIN_CALLS)[0];
      issues.push(`[机械假动作谢幕违规] 末行命中套路假动作补丁 "${hit}"，严禁挂机械谢幕假动作，正文须在真实自白、原声对话、自嘲或生活真实情境中自然收束: "${lastLine}"`);
    }
    const endingType = classifyEndingType(lastLine, ssotResult);
    if (endingType === '命名烂尾(违规)') {
      issues.push(`[命名烂尾违规] 末行 “${lastLine}” 仅单句报出测试结果名称，无生活微动作或原声对话承接，严禁命名烂尾`);
    }
    const marketingBanWords = [
      '敢不敢在评论区报个', '评论区报一下', '评论区报个', '快去测测看吧', '快去测测看',
      '快去测', '赶紧去查查', '快来测', '评论区留言', '评论区告诉我', '戳评论区',
      '快去试试', '测测你的', '测测你', '敢不敢'
    ];
    const hitBan = marketingBanWords.find(bw => lastLine.includes(bw));
    if (hitBan) {
      issues.push(`[末行机械营销违规] 末行违规命中机械营销套路词“${hitBan}”，严禁机械逼问，须改为部落接头暗号或动作定格`);
    } else if (!lastLine || /^[。，！？…—~#*\s]+$/.test(lastLine) || lastLine.length < 2) {
      issues.push(`[末行内容为空] 末行有效字符不足 ("${lastLine}")`);
    } else if (lastLine.length > 30) {
      issues.push(`[末行暗号超长] 末行超长 (${lastLine.length} 字，建议 <= 25 字): "${lastLine}"`);
    }
  }

  // 收尾摆拍高危动作池检查（Warning，不阻断）
  const riskyWarnings = checkRiskyEndingActions(bodyLines);
  riskyWarnings.forEach(w => advisories.push(`[收尾高危动作提示] ${w}`));

  return {
    issues,
    advisories,
    pass: issues.length === 0,
    oralHits: rp.oralHits,
    shortLines: rp.shortLines,
    sceneCheck: { hit: true },
  };
}

/**
 * 3. 标签与画像硬门禁（品牌词、品类词、结果名 SSOT 核真）
 */
function checkTags(tags = [], profile = null, meta = '') {
  const issues = [];
  if (tags && tags.length > 0 && tags.length !== 5) {
    issues.push(`[标签数量违规] 标签数必须严格等于 5 个 (现 ${tags.length} 个)`);
  }
  if (profile) {
    if (tags && tags.length > 0 && profile.brandTag) {
      const allowedBrand = [profile.brandTag, `${profile.brandTag}测试`];
      if (!allowedBrand.includes(tags[0])) {
        issues.push(`[品牌词错误] 品牌标签为“${tags[0]}”，应为“${profile.brandTag}”`);
      }
    }
    if (tags && tags.length > 1 && profile.categoryTag) {
      if (tags[1] !== profile.categoryTag) {
        issues.push(`[品类词错误] 品类标签为“${tags[1]}”，应为“${profile.categoryTag}”`);
      }
    }
  }

  // 结果名核真校验（硬门禁）
  if (profile && profile.accents && profile.accents.length > 0) {
    let rName = '';
    if (meta) {
      const mResult = meta.match(/结果=([^｜|]+)/);
      if (mResult) rName = mResult[1].trim();
    }
    if (!rName && tags && tags.length > 2) {
      rName = tags[2].replace(/^#/, '').trim();
    }
    if (rName) {
      const matched = profile.accents.some(a => {
        const aClean = a.name.split('（')[0].split('(')[0].trim();
        return a.name === rName || a.name.includes(rName) || rName.includes(aClean)
          || (a.name.includes(`（${rName}）`)) || (a.name.includes(`(${rName})`));
      });
      if (!matched) {
        const validNames = profile.accents.map(a => a.name.split('（')[0].trim()).join(' / ');
        issues.push(`[结果名编造] 结果名“${rName}”在测试画像中不存在！合法真实结果为: ${validNames}`);
      }
    }
  }

  return {
    issues,
    pass: issues.length === 0,
  };
}

/**
 * 4. SSOT 真源防编造强检门禁（雷达维度与得分、金句原文逐字核验）
 */
function checkRadarAndSSOT({ card, ssotResult, pinnedComment = '', resultName = '', allResultsCount = 0 }) {
  const issues = [];
  if (!ssotResult) {
    if (resultName || allResultsCount > 0) {
      issues.push(`[SSOT穿透失败] 结果名 “${resultName || '未指定'}” 未在真源中登记！`);
      return { issues, pass: false };
    }
    return { issues, pass: true };
  }

  const rawRadar = Array.isArray(ssotResult.raw?.radar)
    ? ssotResult.raw.radar
    : (ssotResult.raw?.radar && typeof ssotResult.raw.radar === 'object'
        ? Object.entries(ssotResult.raw.radar).map(([k, v]) => ({ label: k, value: v }))
        : []);
  const subjects = rawRadar.map(r => ({
    name: (r.subject || r.label || '').trim(),
    val: Number(r.A ?? r.value ?? 0)
  })).filter(s => s.name);

  const fullText = [
    ...(card.coverLines || []),
    card.title || '',
    ...(card.bodyLines || []),
    pinnedComment || ''
  ].join('\n');

  // 1. 检查测出/雷达指标提法：例如 测出共情97 / 疏离感98% / 测出内核90+
  const regex = /(?:测出|指数|得分|分数)?\s*([\u4e00-\u9fa5a-zA-Z]{2,10})\s*[:：=为]?\s*(\d{2,3}|\d{2}\+)[%％\+]?/g;
  let match;
  const rawTextSSOT = JSON.stringify(ssotResult.raw || {});

  while ((match = regex.exec(fullText)) !== null) {
    const dim = match[1];
    const scoreStr = match[2];
    const matchedStr = match[0].trim();
    const ignoredDims = ['二十', '三十', '四十', '五十', '九点', '十点', '一年', '两年', '半年', '几级', '前排', '第一', '第二', '第三', '年级', '几个', '一次', '两次', '小时', '三碗', '三个'];
    if (ignoredDims.some(d => dim.includes(d))) continue;

    // 如果真源的原始 JSON 里完全包含了这一串（例如 "82% 情绪电量" 或 "恋爱脑中毒指数：92%"），视为真源天然字段引用
    if (rawTextSSOT.includes(scoreStr) && (rawTextSSOT.includes(dim) || rawTextSSOT.includes(matchedStr))) {
      continue;
    }

    const foundSubject = subjects.find(s => s.name.includes(dim) || dim.includes(s.name));
    if (foundSubject) {
      const numScore = parseInt(scoreStr, 10);
      if (numScore !== foundSubject.val) {
        issues.push(`[SSOT雷达数值编造] 维度“${foundSubject.name}”真实得分为 ${foundSubject.val}，文案内编造写为 “${dim}${scoreStr}”`);
      }
    } else {
      const isPercentOrScore = matchedStr.includes('%') || matchedStr.includes('％') || matchedStr.includes('测出') || matchedStr.includes('指数') || matchedStr.includes('得分');
      const isTraitWord = ['内核', '边界', '松弛', '焦虑', '要强', '果敢', '坦诚', '共情', '悦己', '信任', '责任', '随和', '淡漠', '反叛', '孤独', '讨好', '钝感', '钝感力', '敏感', '敏感力', '嘴硬', '抗压', '防御', 'sens', 'ruminate', 'please', 'bound'].some(k => dim.toLowerCase().includes(k.toLowerCase()));

      if (subjects.length > 0) {
        if (isPercentOrScore || isTraitWord) {
          const validNames = subjects.map(s => `${s.name}${s.val}`).join(' / ');
          issues.push(`[SSOT雷达指标编造] 发现编造维度 “${matchedStr}”，真实结果《${ssotResult.name}》雷达指标仅为: ${validNames}`);
        }
      } else {
        // 无雷达测试（如城市性格、部分无雷达测试）
        if (isPercentOrScore || isTraitWord) {
          issues.push(`[无雷达测试硬造数值] [SSOT雷达指标编造] 本测试《${ssotResult.name}》真源不含雷达维度，文案中发现编造指标 “${matchedStr}”`);
        }
      }
    }
  }

  // 2. 检查金句 quote 引用（严格对齐 SSOT：支持 quote、antidoteList 建议金句与 content 结论）
  if (ssotResult.raw) {
    const validSources = [];
    if (ssotResult.raw.quote) validSources.push(ssotResult.raw.quote);
    if (Array.isArray(ssotResult.raw.antidoteList)) {
      validSources.push(...ssotResult.raw.antidoteList);
    }
    if (ssotResult.raw.content) {
      validSources.push(ssotResult.raw.content);
    }

    const cleanBody = (card.bodyLines || []).join('\n');
    const bracketMatches = cleanBody.match(/【(.*?)】/g);
    if (bracketMatches) {
      for (const bm of bracketMatches) {
        const quoteSub = bm.replace(/[【】“”"'\s，。！？、]/g, '');
        const matched = validSources.some(src => {
          const cleanSrc = src.replace(/[“”"'\s，。！？、]/g, '');
          return cleanSrc.includes(quoteSub) || quoteSub.includes(cleanSrc);
        });
        if (quoteSub.length >= 4 && !matched) {
          issues.push(`[SSOT金句捏造] 引用金句 “${bm}” 未在真源中找到匹配，真源金句为: “${ssotResult.raw.quote}”`);
        }
      }
    }
  }

  return { issues, pass: issues.length === 0 };
}

/**
 * 复合卡片单卡检查
 */
function checkCard({ bodyLines = [], coverLines = [], title = '', tags = [], meta = '', profile = null, ssotResult = null, pinnedComment = '', resultName = '', allResultsCount = 0 }) {
  let effectiveResultName = resultName;
  if (!effectiveResultName && meta) {
    const m = meta.match(/结果=([^｜|]+)/);
    if (m) effectiveResultName = m[1].trim();
  }
  if (!effectiveResultName && tags && tags.length > 2) {
    effectiveResultName = tags[2].replace(/^#/, '').trim();
  }

  const ct = checkCoverAndTitle({ coverLines, title, meta });
  const b = checkBody({ bodyLines, coverLines, title, ssotResult });
  const t = checkTags(tags, profile, meta);
  const ssot = checkRadarAndSSOT({ card: { coverLines, title, bodyLines }, ssotResult, pinnedComment, resultName: effectiveResultName, allResultsCount });

  const hardIssues = [...ct.issues, ...b.issues, ...t.issues, ...ssot.issues];
  const advisories = [...ct.advisories, ...b.advisories];

  return {
    coverPass: ct.pass,
    bodyPass: b.pass,
    tagPass: t.pass,
    ssotPass: ssot.pass,
    coverIssues: ct.issues,
    bodyIssues: b.issues,
    tagIssues: t.issues,
    ssotIssues: ssot.issues,
    issues: hardIssues,
    advisories,
    pass: hardIssues.length === 0,
    oralHits: b.oralHits,
    shortLines: b.shortLines,
    ht: { sceneCheck: b.sceneCheck },
  };
}

/**
 * 收尾类型分类器（支持 6 种健康类型与命名烂尾/机械假动作拦截）
 */
function classifyEndingType(lastLine, ssotResult = null) {
  if (!lastLine) return '未分类';
  const trimmed = lastLine.trim();

  // 0. 优先拦截机械假动作谢幕
  if (CLICHE_CURTAIN_CALLS.test(trimmed)) {
    return '机械假动作谢幕(违规)';
  }

  const actionPattern = /(?:关机|走人|拉黑|免打扰|推开|合上|撕掉|删掉|退群|锁门|拎包|喝茶|吹开|拿上|戴上|扣上|锁屏|扣手机|拍手机|熄屏|熄灯|站在原地|扫地|切菜|倒水|漱口|发呆|翻身|看窗|吸气|刹车|叹气|扒饭)/;
  const scenePattern = /(?:洗菜|买菜|开火|做饭|看剧|睡觉|躺下|打车|公园|看银杏|散步|沙发|夕阳|夜市|回家|进门|大街|街角|阳台|晒被子|路边摊)/;

  // 1. 拦截命名烂尾（例如末行无微动作/无场景直接以 "测完才知道我是XX"、"我测出来是XX"、"做完才发现我是XX" 等单句结束）
  if (/(?:测[出完得]|做[出完得]|自测|查了|读完|写完|原来我是|发现自己是)/.test(trimmed) && !/[“"']/.test(trimmed) && !actionPattern.test(trimmed) && !scenePattern.test(trimmed) && trimmed.length <= 30) {
    return '命名烂尾(违规)';
  }

  // 2. 原声对话收尾
  if (/[“"'].+[”"']/.test(trimmed) || /[”"']$/.test(trimmed)) {
    return '原声对话收尾';
  }

  // 3. 自然反问/暗号
  if (/[？?]|对暗号|怎么推|集合|认领/.test(trimmed)) {
    return '自然反问/暗号';
  }

  // 4. 金句收束（优先校验是否来自 SSOT quote / antidoteList / content）
  if (ssotResult?.raw) {
    const validQuotes = [
      ssotResult.raw.quote,
      ...(Array.isArray(ssotResult.raw.antidoteList) ? ssotResult.raw.antidoteList : []),
      ssotResult.raw.content
    ].filter(Boolean);
    const cleanLast = trimmed.replace(/[【】“”"'\s，。！？、]/g, '');
    const isQuote = validQuotes.some(q => {
      const cleanQ = q.replace(/[“”"'\s，。！？、]/g, '');
      return cleanQ.includes(cleanLast) || cleanLast.includes(cleanQ);
    });
    if (isQuote && cleanLast.length >= 4) {
      return '金句收束';
    }
  }

  // 5. 心理自白/真实自嘲定格
  const PSYCH_SELF_MOCKERY = /(?:合着|纯纯|原来我|大冤种|老好人|大冤头|心疼自己|也是醉了|真可笑|自嘲|自绝于|窝囊|包子|面子薄|替人擦屁股|受害者|冤大头)/;
  const PSYCH_ABSOLUTION = /(?:小心翼翼|心疼自己|踏实|挺好的|不用再讨好|没义务|算了|做回自己|放过自己|人间清醒|自爱|前所未有|值得被|太懂事|受过伤|狠心拒绝|守好自己的边界|不想再配合|只留给自己|道德绑架|委屈都是静音|善意都觉得烫手|防盗门|疲惫卸下来|立刻清静|委屈求全|体面掀桌|过好自己的日子|比啥都强|清静|窒息感|骨子里|关上门|自救|属于我|别抢|不可爱|讲道理|底气|不配得感|觉醒|掀桌|不讨好|别惹|痛快|治愈|松弛|自愈)/;
  if (PSYCH_SELF_MOCKERY.test(trimmed) || PSYCH_ABSOLUTION.test(trimmed)) {
    return '心理自白/真实自嘲定格';
  }

  // 6. 物理动作定格
  if (actionPattern.test(trimmed)) {
    return '物理动作定格';
  }

  // 7. 生活场景定格
  if (scenePattern.test(trimmed)) {
    return '生活场景定格';
  }

  return '未分类';
}

/**
 * 批次去同构引擎（仅保留 2 个硬检查，其余全部降为参考看板）
 * 硬检查 1: 原声对话与开篇事件不跨篇复用
 * 硬检查 2: 连续 3 篇句式骨架结构模式不完全相同
 */
function checkBatchCircuitBreakers(cardList = []) {
  const hardIssues = [];
  const styleAdvisories = [];
  const total = cardList ? cardList.length : 0;

  if (!cardList || cardList.length === 0) {
    return {
      hardIssues: [],
      styleAdvisories: [],
      pass: true,
      stats: {},
    };
  }

  // ── 硬检查 1：原声对话与开篇事件不跨篇复用 ──
  const dialogueMap = new Map();
  const eventHeadMap = new Map();

  cardList.forEach(c => {
    if (!c.bodyLines || c.bodyLines.length === 0) return;
    // 检查首行开篇事件
    const head = c.bodyLines[0].trim();
    if (head.length >= 6) {
      if (!eventHeadMap.has(head)) eventHeadMap.set(head, []);
      eventHeadMap.get(head).push(c.cardNum);
    }
    // 提取正文引号内的原声对话
    const fullBody = c.bodyLines.join(' ');
    const dialogueMatches = fullBody.match(/[“"']([^”"']{6,})[”"']/g) || [];
    dialogueMatches.forEach(d => {
      const cleanD = d.replace(/[“"']/g, '').trim();
      if (!dialogueMap.has(cleanD)) dialogueMap.set(cleanD, []);
      dialogueMap.get(cleanD).push(c.cardNum);
    });
  });

  dialogueMap.forEach((cardNums, diag) => {
    if (cardNums.length > 1) {
      hardIssues.push(`[批次同构] 原声对话跨篇复用违规: “${diag}” 在卡号 [${cardNums.join(', ')}] 中被重复使用，必须独一无二！`);
    }
  });

  eventHeadMap.forEach((cardNums, headText) => {
    if (cardNums.length > 1) {
      hardIssues.push(`[批次同构] 开篇事件跨篇复用违规: “${headText}” 在卡号 [${cardNums.join(', ')}] 中完全一致，必须各自独立！`);
    }
  });

  // ── 硬检查 2：连续 3 篇句式骨架结构模式不完全相同 ──
  const classifyLine = (line) => {
    if (/[“"'].{4,}[”"']/.test(line)) return 'D'; // Dialogue 原声对话
    if (/手抖|手心|伸手|心疼|悬在|冷汗|编借口|本能|冷眼/.test(line)) return 'P'; // Physical 身体/生理动作
    if (/【.*】|卡片|锁屏|截图|底气|铠甲|撑伞/.test(line)) return 'Q'; // Quote 金句道具
    if (/下班|走人|关机|反锁|锁门|泡脚|洗菜|免打扰|推了|删了|换锁/.test(line)) return 'A'; // Action 生活定格
    if (/[？?吗吧]|对暗号|怎么推|集合|认领/.test(line)) return 'I'; // Interaction 互动暗号
    return 'E'; // Narrative Event 日常事件叙述
  };

  const skeletons = cardList.map(c => {
    if (!c.bodyLines || c.bodyLines.length === 0) return 'EMPTY';
    return c.bodyLines.map(classifyLine).join('->');
  });

  for (let i = 0; i < skeletons.length - 2; i++) {
    const s1 = skeletons[i];
    const s2 = skeletons[i + 1];
    const s3 = skeletons[i + 2];
    if (s1 !== 'EMPTY' && s1 === s2 && s2 === s3) {
      hardIssues.push(`[批次同构] 连续 3 篇卡片 (卡 ${cardList[i].cardNum}, ${cardList[i + 1].cardNum}, ${cardList[i + 2].cardNum}) 句式骨架模式完全相同: [${s1}]，必须打破流水线同构结构！`);
    }
  }

  // ── 硬检查 3：封面结构统计与 6-2-6 夹心病批次熔断 (AC-20.3) ──
  let count626 = 0;
  let threeLineCount = 0;
  let twoLineBigCount = 0;
  const coverPatternsMap = {};

  cardList.forEach(c => {
    const lengths = (c.coverLines || []).map(l => l.length);
    const patKey = lengths.join('-');
    coverPatternsMap[patKey] = (coverPatternsMap[patKey] || 0) + 1;

    if (lengths.length === 3) {
      threeLineCount++;
      if (lengths[0] === 6 && lengths[1] === 2 && lengths[2] === 6) {
        count626++;
      }
    } else if (lengths.length === 2 && lengths[0] >= 4 && lengths[1] >= 4) {
      twoLineBigCount++;
    }
  });

  let cover626Pass = true;
  if (total >= 10 && threeLineCount >= 4) {
    const ratio626 = count626 / threeLineCount;
    if (ratio626 > 0.40) {
      cover626Pass = false;
      hardIssues.push(`[批次同构] 封面6-2-6夹心病违规: 3行封面中有 ${count626}/${threeLineCount} 篇 (${Math.round(ratio626 * 100)}%) 集中为刻板的 6-2-6 结构，超过 40% 上限！必须使用两行大字或更丰富的错落版式！`);
    }
  }

  // ── 3. 五大防模板硬门禁分析与判定 ──

  // ① 标题公式与结构分析
  function isTitleFormula(t) {
    if (!t || !/[，,]/.test(t)) return false;
    const parts = t.split(/[，,]/);
    const after = parts.slice(1).join('，');
    if (!/(?:测出|自测|拿到)/.test(after)) return false;
    // 标题含“，测出/自测/拿到”且后半句含动作（动词或“我+动词”）
    return /(?:我|直接|反手|干脆|立刻|装|关|买|推|设|拉|撕|走|回|泡|打|喝|看|睡|躺|做|换|整|开|放|卸|退|拒绝|闪人|静音|免打扰|开火|煮|泡脚)/.test(after);
  }

  let titleFormulaCount = 0;
  const titleStructureMap = {};

  cardList.forEach(c => {
    const t = c.title || '';
    const formulaMatch = isTitleFormula(t);
    if (formulaMatch) {
      titleFormulaCount++;
    }
    let struct = '场景+测出+动作公式';
    if (/[“"'].+[”"']/.test(t)) {
      struct = '对话直入';
    } else if (/^(?:直接|反手|关掉|推掉|拉黑|撕掉|不|换)/.test(t)) {
      struct = '动作先行';
    } else if (/[？?吗]/.test(t)) {
      struct = '疑问句';
    } else if (!/(?:测出|自测|拿到)/.test(t)) {
      struct = '无“测出”/场景白描';
    } else if (!formulaMatch) {
      struct = '其他变体结构';
    }
    titleStructureMap[struct] = (titleStructureMap[struct] || 0) + 1;
  });

  const distinctTitleStructures = Object.keys(titleStructureMap).length;
  const maxFormulaAllowed = Math.floor(total / 3);
  const minTitleStructures = 3;
  let titleFormulaPass = true;
  let titleStructurePass = true;

  if (total >= 4) {
    if (titleFormulaCount > maxFormulaAllowed) {
      titleFormulaPass = false;
      hardIssues.push(`[批次同构] 标题公式篇数超标: 命中“[场景]，测出[结果]我[动作]”共 ${titleFormulaCount}/${total} 篇，上限为 <= 1/3 即 ${maxFormulaAllowed} 篇！`);
    }
    if (distinctTitleStructures < minTitleStructures) {
      titleStructurePass = false;
      hardIssues.push(`[批次同构] 标题结构种类不足: 全批仅包含 ${distinctTitleStructures} 种标题结构，必须至少 ${minTitleStructures} 种以上（对话直入、无“测出”、动作先行、疑问、场景白描等）！`);
    }
  }

  // ② 结果报幕与位置轮换
  function isAnnouncementSentence(text, card) {
    if (!text || typeof text !== 'string') return false;
    if (!/(?:测出|自测|拿到|测评|报告)/.test(text)) return false;

    // 动态提取当前卡片及已知结果名（数字可有可无）
    const resultCandidates = new Set();
    if (card) {
      if (card.ssotResult && card.ssotResult.name) {
        resultCandidates.add(card.ssotResult.name);
      }
      if (card.meta) {
        const m = card.meta.match(/结果=([^｜|]+)/);
        if (m) resultCandidates.add(m[1].trim());
      }
      if (card.tags && card.tags.length > 2) {
        resultCandidates.add(card.tags[2].replace(/^#/, '').trim());
      }
    }
    ['满级大女主', '内核超稳大女主', '大女主', '傲骨黑莲花', '黑莲花', '六边形女王', '六边形长女', '结界女王', '清冷结界女王'].forEach(k => resultCandidates.add(k));

    for (const cand of resultCandidates) {
      if (!cand || cand.length < 2) continue;
      const shortCand = cand.replace(/^(?:带刺盛开的|内核超稳的|清冷|长女觉醒)/, '');
      const reg = new RegExp(`(?:测出|自测|拿到|测评|报告).*?(?:${cand}|${shortCand})`);
      if (reg.test(text)) return true;
    }

    if (/(?:测出|自测|拿到|报告).*?[\u4e00-\u9fa5]{2,6}(?:人格|女王|大女主|黑莲花|型|者|星|猫|犬|狐|狼|鹿|兔|熊|鸟)?(?:\s*[\u4e00-\u9fa5]{2,4}\d{2,3}[%％]|\s*\d{2,3}[%％]|\s*，|,|\s*$)/.test(text)) {
      return true;
    }
    return false;
  }

  let announcementCount = 0;
  const announcementPositions = [];
  const announcementPosMap = {};

  cardList.forEach(c => {
    const lines = c.bodyLines || [];
    let pos = '无完整报幕';
    if (lines.length > 0) {
      for (let idx = 0; idx < lines.length; idx++) {
        if (isAnnouncementSentence(lines[idx], c)) {
          announcementCount++;
          if (idx === 0) pos = '开头';
          else if (idx === lines.length - 1) pos = '末行';
          else pos = '中段';
          break;
        }
      }
    }
    if (pos === '无完整报幕') {
      const coverTitleText = [...(c.coverLines || []), c.title || '', c.pinnedComment || ''].join(' ');
      if (isAnnouncementSentence(coverTitleText, c)) {
        pos = '只在封面/标题/首评';
      }
    }
    announcementPositions.push(pos);
    announcementPosMap[pos] = (announcementPosMap[pos] || 0) + 1;
  });

  const maxAnnouncementAllowed = Math.floor(total * 0.5);
  let announcementPass = true;
  if (total >= 4) {
    if (announcementCount > maxAnnouncementAllowed) {
      announcementPass = false;
      hardIssues.push(`[批次同构] 完整报幕句篇数超标: 全批有 ${announcementCount}/${total} 篇在正文出现完整报幕句，上限为 <= 50% 即 ${maxAnnouncementAllowed} 篇！`);
    }
  }

  // 报幕位置检查
  let announcementPosPass = true;
  const maxPosAllowed = Math.ceil(total * 0.5);

  // 1. 同一位置不得连续 3 篇（从 total >= 3 起生效）
  if (total >= 3) {
    for (let i = 0; i < announcementPositions.length - 2; i++) {
      const p1 = announcementPositions[i];
      const p2 = announcementPositions[i + 1];
      const p3 = announcementPositions[i + 2];
      if (p1 !== '无完整报幕' && p1 !== '只在封面/标题/首评' && p1 === p2 && p2 === p3) {
        announcementPosPass = false;
        hardIssues.push(`[批次同构] 报幕位置连续同构: 卡 ${cardList[i].cardNum}, ${cardList[i + 1].cardNum}, ${cardList[i + 2].cardNum} 连续 3 篇都在“${p1}”报幕，位置必须轮换（开头/中段/末行/只在封面、标题、首评）！`);
        break;
      }
    }
  }

  // 2. 同一位置总数不得超过 ceil(total * 0.5)（从 total >= 4 起生效）
  if (total >= 4) {
    for (const [pos, count] of Object.entries(announcementPosMap)) {
      if (pos !== '无完整报幕' && pos !== '只在封面/标题/首评' && count > maxPosAllowed) {
        announcementPosPass = false;
        hardIssues.push(`[批次同构] 报幕位置过于集中: 报幕位置“${pos}”达到 ${count}/${total} 篇，上限为 <= ceil(total * 0.5) 即 ${maxPosAllowed} 篇！`);
      }
    }
  }

  // ③ 今昔对比转折
  const contrastRegex = /(?:要是以前|换以前|以前真的不敢|换做以前|搁以前|要是过去|以前我早|以前换我)/;
  let contrastCount = 0;
  cardList.forEach(c => {
    if (c.bodyLines && c.bodyLines.some(l => contrastRegex.test(l))) {
      contrastCount++;
    }
  });

  const maxContrastAllowed = Math.floor(total * 0.25);
  let contrastPass = true;
  if (total >= 4) {
    if (contrastCount > maxContrastAllowed) {
      contrastPass = false;
      hardIssues.push(`[批次同构] 今昔对比句式超标: 全批有 ${contrastCount}/${total} 篇出现“要是以前/换以前”转折，上限为 <= 25% 即 ${maxContrastAllowed} 篇！`);
    }
  }

  // ④ 金句插入与看金句顿悟排查
  let quoteCount = 0;
  const epiphanyBannedRegex = /(?:翻到截图小字|想起卡片那句|扫了眼锁屏|想起那句|翻出截图|看了一眼锁屏|(?:报告|卡片|测试)(?:里)?那句(?:话)?[^，。！？\n]{0,10}(?:治好|治愈|拯救|改变|点醒|顿悟))/;
  let epiphanyBannedHits = [];

  cardList.forEach(c => {
    const fullBody = (c.bodyLines || []).join('\n');
    if (/【.+?】/.test(fullBody)) {
      quoteCount++;
    }
    if (c.bodyLines) {
      c.bodyLines.forEach((l, idx) => {
        if (epiphanyBannedRegex.test(l)) {
          epiphanyBannedHits.push({ card: c.cardNum, line: idx + 1, text: l });
        }
      });
    }
  });

  let epiphanyPass = true;
  if (epiphanyBannedHits.length > 0) {
    epiphanyPass = false;
    epiphanyBannedHits.forEach(hit => {
      hardIssues.push(`[看金句顿悟禁用违规] 卡 ${hit.card} 第 ${hit.line} 行违规包含“看金句顿悟”句式: "${hit.text}"，全文禁用！`);
    });
  }

  const maxQuotesAllowed = Math.floor(total * 0.5);
  let quotePass = true;
  if (total >= 4) {
    if (quoteCount > maxQuotesAllowed) {
      quotePass = false;
      hardIssues.push(`[批次同构] 插金句篇数超标: 全批插金句共 ${quoteCount}/${total} 篇，上限为 <= 50% 即 ${maxQuotesAllowed} 篇！`);
    }
  }

  // ⑤ 收尾多元硬门禁
  const endingTypeMap = {};
  cardList.forEach(c => {
    const lines = c.bodyLines || [];
    let endType = '未分类';
    if (lines.length > 0) {
      const lastLine = lines[lines.length - 1].trim();
      endType = classifyEndingType(lastLine, c.ssotResult);
    }
    endingTypeMap[endType] = (endingTypeMap[endType] || 0) + 1;
  });

  if (endingTypeMap['单纯报菜名(违规)'] || endingTypeMap['命名烂尾(违规)'] || endingTypeMap['机械假动作谢幕(违规)']) {
    const badCount = (endingTypeMap['单纯报菜名(违规)'] || 0) + (endingTypeMap['命名烂尾(违规)'] || 0) + (endingTypeMap['机械假动作谢幕(违规)'] || 0);
    hardIssues.push(`[收尾禁用违规] 发现 ${badCount} 篇收尾采用违规套路（命名烂尾/单纯报菜名/机械假动作谢幕），正文须在真实自白、原声对话、自嘲或生活真实情境中自然收束！`);
  }

  const distinctEndingTypes = Object.keys(endingTypeMap).length;
  const maxEndingCount = Math.max(...Object.values(endingTypeMap), 0);
  const dominantEndingType = Object.keys(endingTypeMap).find(k => endingTypeMap[k] === maxEndingCount) || '';

  let endingTypePass = true;
  if (total >= 3 && maxEndingCount === total) {
    endingTypePass = false;
    hardIssues.push(`[批次同构] 收尾全批单一违规: 全批 ${total} 篇全部采用同一种收尾类型 [${dominantEndingType}]，禁止全批统一收尾！`);
  }

  const minEndingTypes = total >= 12 ? 4 : 3;
  const maxSingleEndingAllowed = Math.floor(total * 0.5);

  if (total >= 4) {
    if (distinctEndingTypes < minEndingTypes) {
      endingTypePass = false;
      hardIssues.push(`[批次同构] 收尾类型不足: 全批仅包含 ${distinctEndingTypes} 种收尾类型，必须至少包含 ${minEndingTypes} 种（原声对话收尾、物理动作定格、生活场景定格、自然反问/暗号、心理自白/真实自嘲定格、金句收束等）！`);
    }
    if (maxEndingCount > maxSingleEndingAllowed) {
      endingTypePass = false;
      hardIssues.push(`[批次同构] 单一收尾类型超标: 类型 [${dominantEndingType}] 达到 ${maxEndingCount}/${total} 篇，上限为 <= 50% 即 ${maxSingleEndingAllowed} 篇！`);
    }
  }

  // ⑥ 反问句统计（分两栏）
  let lastLineQuestionCount = 0;
  let totalQuestionCount = 0;
  cardList.forEach(c => {
    const lines = c.bodyLines || [];
    if (lines.length > 0) {
      const lastLine = lines[lines.length - 1].trim();
      if (/[？?吗]/.test(lastLine)) lastLineQuestionCount++;
    }
    if (lines.some(l => /[？?]/.test(l))) {
      totalQuestionCount++;
    }
  });

  // ── 降级参考指标统计（仅看板展示，不阻塞） ──
  const hezheCards = cardList.filter(c => c.bodyLines && c.bodyLines.some(l => l.includes('合着')));
  const cechuHeadCards = cardList.filter(c => c.bodyLines && c.bodyLines.length > 0 && /^测出/.test(c.bodyLines[0].trim()));
  const tauntingCards = cardList.filter(c => c.bodyLines && c.bodyLines.some(l => l.includes('你敢')));
  const youCards = cardList.filter(c => c.bodyLines && c.bodyLines.some(l => l.includes('你呢')));

  const maxLastLineQuestion = Math.max(1, Math.floor(total * 0.25));
  let questionPass = true;
  if (tauntingCards.length > 0) {
    questionPass = false;
    hardIssues.push(`[语气违规] 发现 ${tauntingCards.length} 篇包含“你敢”爹味逼问句，全文绝对禁用！`);
  }
  if (total >= 4 && lastLineQuestionCount > maxLastLineQuestion) {
    questionPass = false;
    hardIssues.push(`[批次同构] 末行反问句篇数超标: 末行反问达到 ${lastLineQuestionCount}/${total} 篇，上限为 <= 25% 即 ${maxLastLineQuestion} 篇！`);
  }

  const oralWords = SD.ORAL_PERTURBATION_WORDS || [];
  const matchedMemes = new Set();
  cardList.forEach(c => {
    if (!c.bodyLines) return;
    oralWords.forEach(w => {
      if (c.bodyLines.some(l => l.includes(w))) matchedMemes.add(w);
    });
  });

  if (hezheCards.length > 2) {
    styleAdvisories.push(`[词频建议] 全批卡片包含 ${hezheCards.length} 篇“合着”，建议控制在 1 篇内提升词汇多样性`);
  }
  if (cechuHeadCards.length > 3) {
    styleAdvisories.push(`[破题建议] 全批首行以“测出”破题共 ${cechuHeadCards.length} 篇，建议多用日常事件直入`);
  }
  if (tauntingCards.length > 0) {
    styleAdvisories.push(`[语气建议] 发现 ${tauntingCards.length} 篇包含“你敢”，建议消除质问爹味`);
  }

  return {
    hardIssues,
    styleAdvisories,
    pass: hardIssues.length === 0,
    stats: {
      totalCards: total,
      titleFormulaCount,
      titleStructures: titleStructureMap,
      distinctTitleStructures,
      announcementCount,
      announcementPositions: announcementPosMap,
      contrastCount,
      quoteCount,
      epiphanyBannedHits: epiphanyBannedHits.length,
      endingTypes: endingTypeMap,
      distinctEndingTypes,
      lastLineQuestionCount,
      totalQuestionCount,
      hezheCount: hezheCards.length,
      cechuHeadCount: cechuHeadCards.length,
      tauntingCount: tauntingCards.length,
      youCount: youCards.length,
      memeVarietyCount: matchedMemes.size,
      matchedMemes: Array.from(matchedMemes),
      skeletons,
      coverStats: {
        totalCovers: total,
        twoLineBigCount,
        threeLineCount,
        count626,
        ratio626: threeLineCount > 0 ? count626 / threeLineCount : 0,
        patterns: coverPatternsMap,
      },
      gates: {
        titleFormula: { count: titleFormulaCount, maxAllowed: maxFormulaAllowed, pass: titleFormulaPass },
        titleStructure: { count: distinctTitleStructures, minRequired: minTitleStructures, pass: titleStructurePass },
        announcement: { count: announcementCount, maxAllowed: maxAnnouncementAllowed, pass: announcementPass },
        announcementPos: { maxAllowed: maxPosAllowed, pass: announcementPosPass },
        contrast: { count: contrastCount, maxAllowed: maxContrastAllowed, pass: contrastPass },
        quote: { count: quoteCount, maxAllowed: maxQuotesAllowed, pass: quotePass },
        epiphany: { count: epiphanyBannedHits.length, pass: epiphanyPass },
        endingType: { distinct: distinctEndingTypes, minRequired: minEndingTypes, maxSingleAllowed: maxSingleEndingAllowed, pass: endingTypePass },
        question: { lastLineCount: lastLineQuestionCount, totalCount: totalQuestionCount, maxAllowed: maxLastLineQuestion, pass: questionPass },
        cover626: { count626, threeLineCount, pass: cover626Pass },
      },
    },
  };
}

function runCli() {
  const argv = process.argv.slice(2);
  const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
  const has = (k) => argv.includes(k);

  const FILE = arg('--file');
  const AUTO_FIX = has('--fix');
  const IMAGE_WORDS_MODE = has('--image-words');

  if (!FILE) {
    console.error('用法: node "…/refine-notes.js" --file <文件路径> [--fix] [--image-words]');
    process.exit(1);
  }

  const filePath = path.resolve(FILE);
  if (!fs.existsSync(filePath)) {
    console.error(`❌ 文件不存在: ${filePath}`);
    process.exit(1);
  }

  let content = fs.readFileSync(filePath, 'utf8');

  // 图片版轻量词表扫描开关：仅查伤口词黑名单与医疗/封杀词，不走文字版字数与行数门禁
  if (IMAGE_WORDS_MODE) {
    console.log(`\n🔍 图片版轻量词表检查: ${path.basename(filePath)}`);
    const imgResult = checkImageWords(content);
    // 补充检查全批问句收尾占比 (<= 1/4) 与图模式二单结果剧透预警
    const cardBlocks = content.split(/\n(?=##\s+)/).filter((b) => /cardId=/.test(b));
    let qEndingCount = 0;
    const m2SpoilerWarnings = [];
    cardBlocks.forEach((b, cIdx) => {
      const mTb = b.match(/```text\s*\n([\s\S]*?)\n```/);
      if (mTb) {
        const bodyLines = mTb[1]
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith('[封面]') && !l.startsWith('[标题]') && !l.startsWith('#'));
        const bodyText = bodyLines.join(' ');
        if (/[？?]\s*$/.test(bodyText)) qEndingCount++;
        if (/模式=图模式二/.test(b) && /(?:选完我是|测完我是|果然是)/.test(bodyText) && !/(?:横跳|还是|之间)/.test(bodyText)) {
          m2SpoilerWarnings.push(`第 ${cIdx + 1} 篇（图模式二）疑似剧透单一结果: ${bodyText}`);
        }
      }
    });
    if (cardBlocks.length >= 4 && qEndingCount > Math.ceil(cardBlocks.length / 4)) {
      imgResult.hits.push({
        line: 0,
        category: '问句收尾超标',
        word: `${qEndingCount}/${cardBlocks.length}篇问号结尾(上限<=1/4)`,
        text: '请减少正文问句收尾',
      });
      imgResult.pass = false;
    }
    if (m2SpoilerWarnings.length > 0) {
      console.warn('⚠️ 图模式二剧透预警（建议改为双结果站队）：');
      m2SpoilerWarnings.forEach((w) => console.warn(`   - ${w}`));
    }
    if (!imgResult.pass) {
      console.error(`❌ 命中 ${imgResult.hits.length} 处图片版禁忌词：`);
      imgResult.hits.forEach((h) => {
        console.error(`   - 第 ${h.line} 行 [${h.category}]「${h.word}」 -> ${h.text}`);
      });
      process.exit(1);
    }
    console.log(`🎉 图片版轻量词表检查通过（0 命中伤口词黑名单/医疗词/封杀词）！\n`);
    process.exit(0);
  }

  console.log(`\n🔍 开始全面合规与真实性审查: ${path.basename(filePath)} (模式: ${AUTO_FIX ? '自愈修复+核验' : '仅核验'})`);

  // 1. 红线词排查（产品词、医疗临床词、商业套路封杀词、发布代码）
  const REDLINE = [
    ...SD.REDLINE_WORDS.产品词,
    ...SD.REDLINE_WORDS.测试术语,
    ...SD.REDLINE_WORDS.医疗词,
    ...SD.REDLINE_WORDS.封杀词,
  ];

  let redlineHits = [];
  const linesAll = content.split('\n');
  linesAll.forEach((l, idx) => {
    if (l.startsWith('>') || l.startsWith('#')) return;
    REDLINE.forEach(word => {
      if (l.includes(word)) {
        redlineHits.push({ line: idx + 1, word, text: l.trim() });
      }
    });
    // CDP 自动发帖代码排查（硬门禁）
    if (/puppeteer|playwright|browser_publish|page\.goto.*publish|xhs_publish/.test(l)) {
      redlineHits.push({ line: idx + 1, word: '自动发布CDP代码', text: l.trim() });
    }
  });

  // 2. 切分各卡片并解析
  const parts = content.split(/(```text[\s\S]*?```)/g);
  let cardCount = 0;
  let hardFormatIssues = [];
  let allAdvisories = [];
  let fixLogs = [];
  let auditCountLogs = [];
  let hasAutoHealed = false;

  const rootDir = SD.findRoot(filePath);
  const loadAllProfiles = (r) => {
    const map = new Map();
    if (SD.listTests) {
      const tNames = SD.listTests(r);
      tNames.forEach(tName => {
        try {
          const pFile = SD.profilePath(r, tName);
          if (fs.existsSync(pFile)) {
            const prof = SD.parseProfile(pFile);
            map.set(tName, prof);
          }
        } catch (e) {}
      });
    }
    return map;
  };
  const profilesMap = loadAllProfiles(rootDir);

  // 缓存各测试数据源
  const resultsCache = new Map();
  const getResultsForProfile = (prof) => {
    if (!prof || !prof.dataSource) return [];
    if (resultsCache.has(prof.test)) return resultsCache.get(prof.test);
    try {
      const res = SD.loadResults(rootDir, prof.dataSource);
      resultsCache.set(prof.test, res);
      return res;
    } catch (e) {
      return [];
    }
  };

  const resolveCardProfile = ({ meta = '', tags = [], filePath = '', surroundingText = '' }) => {
    for (const [tName, prof] of profilesMap.entries()) {
      if (filePath.includes(tName)) return prof;
    }
    if (meta) {
      for (const [tName, prof] of profilesMap.entries()) {
        if (meta.includes(tName)) return prof;
      }
      if (meta.includes('大女主')) {
        for (const [tName, prof] of profilesMap.entries()) {
          if (tName.includes('大女主')) return prof;
        }
      }
      if (meta.includes('城市')) {
        for (const [tName, prof] of profilesMap.entries()) {
          if (tName.includes('城市')) return prof;
        }
      }
      if (meta.includes('命定') || meta.includes('恋人')) {
        for (const [tName, prof] of profilesMap.entries()) {
          if (tName.includes('恋人')) return prof;
        }
      }
      if (meta.includes('物种')) {
        for (const [tName, prof] of profilesMap.entries()) {
          if (tName.includes('物种')) return prof;
        }
      }
      if (meta.includes('内耗')) {
        for (const [tName, prof] of profilesMap.entries()) {
          if (tName.includes('内耗')) return prof;
        }
      }
    }
    if (surroundingText) {
      for (const [tName, prof] of profilesMap.entries()) {
        if (surroundingText.includes(tName)) return prof;
      }
    }
    if (tags && tags.length > 0) {
      for (const [, prof] of profilesMap.entries()) {
        if (tags.includes(prof.brandTag) || tags.includes(prof.categoryTag)) return prof;
      }
    }
    return null;
  };

  const validCards = [];
  const refinedParts = [...parts];
  for (let pIdx = 0; pIdx < refinedParts.length; pIdx++) {
    const part = refinedParts[pIdx];
    if (!part.startsWith('```text')) continue;
    cardCount++;

    const textMatch = part.match(/```text([\s\S]*?)```/);
    if (!textMatch) continue;

    const rawBody = textMatch[1].trim();
    let meta = '';
    const prev = parts[pIdx - 1] || '';
    const next = parts[pIdx + 1] || '';
    const mNext = next.match(/^\s*`([^`]*结果=[^`]*)`/);
    const mPrev = prev.match(/`([^`]*结果=[^`]*)`\s*$/);
    if (mNext) meta = mNext[1];
    else if (mPrev) meta = mPrev[1];

    // 提取置顶首评
    let pinnedComment = '';
    const mComment = next.match(/(?:置顶首评|首评)[：:]\s*(?:<br>|\n\s*)?>?\s*`?([^`\r\n]+)`?/);
    if (mComment) pinnedComment = mComment[1].trim();

    const lines = rawBody.split('\n').map(l => l.trim()).filter(Boolean);
    let newLines = [];
    let inBody = false;

    let coverLines = [];
    let titleStr = '';
    let fixedTitle = '';
    let tagLine = '';
    let bodyLines = [];

    for (let i = 0; i < lines.length; i++) {
      let line = lines[i];
      if (line.startsWith('<!--')) continue;

      if (line.startsWith('#')) {
        inBody = false;
        tagLine = line;
        newLines.push(line);
        continue;
      }

      if (line.startsWith('[标签]')) {
        inBody = false;
        tagLine = line.replace('[标签]', '').trim();
        newLines.push(line);
        continue;
      }

      if (line.startsWith('[正文]')) {
        inBody = true;
        newLines.push(line);
        continue;
      }

      if (line.startsWith('[首评]') || line.startsWith('首评：') || line.startsWith('首评:')) {
        inBody = false;
        newLines.push(line);
        continue;
      }

      if (line.startsWith('[自检]') || line.startsWith('自检：') || line.startsWith('自检:')) {
        inBody = false;
        newLines.push(line);
        continue;
      }

      if (line.startsWith('[标题]')) {
        inBody = true;
        titleStr = line.replace('[标题]', '').trim();
        fixedTitle = titleStr;
        if (fixedTitle.length > 20 && AUTO_FIX) {
          // 标题超长绝不粗暴截字，仅打出建议日志由作者人工精简，保护语义完整
          fixLogs.push(`[WARN 卡 ${cardCount}] 标题超长 (${fixedTitle.length} 字 > 20 字)，已保留原句，建议人工精简: "${titleStr}"`);
        }
        newLines.push(`[标题]${fixedTitle}`);
        continue;
      }

      if (!inBody) {
        coverLines.push(line.replace('[封面]', '').trim());
        newLines.push(line);
      } else {
        newLines.push(line);
        bodyLines.push(line);
      }
    }

    let tags = tagLine ? tagLine.split(/\s+/).filter(Boolean) : [];
    const surroundingText = prev + '\n' + next;
    const cardProfile = resolveCardProfile({ meta, tags, filePath, surroundingText });
    const allResults = getResultsForProfile(cardProfile);

    // 匹配真实 SSOT 结果
    let ssotResult = null;
    let rName = '';
    if (meta) {
      const mResult = meta.match(/结果=([^｜|]+)/);
      if (mResult) rName = mResult[1].trim();
    }
    if (!rName && tags && tags.length > 2) {
      rName = tags[2].replace(/^#/, '').trim();
    }
    if (rName && allResults.length > 0) {
      const cleanRName = rName.replace(/[【】]/g, '').trim();
      ssotResult = allResults.find(r => {
        const rClean = r.name.replace(/[【】]/g, '').trim();
        return r.name === rName || rClean === cleanRName || rClean.includes(cleanRName) || cleanRName.includes(rClean) || r.name.includes(rName) || rName.includes(r.name);
      });
    }
    if (!ssotResult && meta && allResults.length > 0) {
      const mCardId = meta.match(/cardId=([a-zA-Z0-9]+)/);
      if (mCardId) {
        const cIdPrefix = mCardId[1].split('_')[0]; // e.g. r1, r2, r5
        ssotResult = allResults.find(r => r.id === cIdPrefix || `r${r.idx}` === cIdPrefix);
      }
    }

    // 单卡门禁审查
    const cardCheck = checkCard({
      bodyLines,
      coverLines,
      title: fixedTitle || titleStr,
      tags,
      meta,
      profile: cardProfile,
      ssotResult,
      pinnedComment,
      resultName: rName,
      allResultsCount: allResults.length,
    });

    // 计算正文去标点实算字数
    const actualChars = countBodyCharsNoPunctuation(bodyLines);

    // 模式识别（从 meta、cardId 或周边自检文本推断）
    let detectedPattern = null;
    if (meta) {
      const mPat = meta.match(/模式=(模式[一二三四五六]|A档)/);
      if (mPat) detectedPattern = mPat[1];
    }
    if (!detectedPattern) {
      const mCardId = meta ? meta.match(/cardId=([a-zA-Z0-9_]+)/) : null;
      if (mCardId) {
        const mSub = mCardId[1].match(/_m([1-6])/);
        if (mSub) {
          const map = { '1': '模式一', '2': '模式二', '3': '模式三', '4': '模式四', '5': '模式五', '6': '模式六' };
          detectedPattern = map[mSub[1]];
        }
      }
    }
    if (!detectedPattern && surroundingText) {
      const mSurr = surroundingText.match(/(模式[一二三四五六]|A档)/);
      if (mSurr) detectedPattern = mSurr[1];
      if (!detectedPattern) {
        const mSub = surroundingText.match(/_m([1-6])\b/);
        if (mSub) {
          const map = { '1': '模式一', '2': '模式二', '3': '模式三', '4': '模式四', '5': '模式五', '6': '模式六' };
          detectedPattern = map[mSub[1]];
        }
      }
    }

    // 查找写手自检行（自检行格式冻结：必须包含“正文去标点实算 N 字”，脚本只改 N）
    const CLAIMED_REGEX = /(正文去标点实算\s*)(\d+)(\s*字)/;
    let claimedTarget = null;
    if (CLAIMED_REGEX.test(next)) {
      const m = next.match(CLAIMED_REGEX);
      claimedTarget = { partIndex: pIdx + 1, claimedChars: parseInt(m[2], 10), match: m };
    } else if (CLAIMED_REGEX.test(part)) {
      const m = part.match(CLAIMED_REGEX);
      claimedTarget = { partIndex: pIdx, claimedChars: parseInt(m[2], 10), match: m };
    } else if (CLAIMED_REGEX.test(prev)) {
      const m = prev.match(CLAIMED_REGEX);
      claimedTarget = { partIndex: pIdx - 1, claimedChars: parseInt(m[2], 10), match: m };
    }

    // 模式档位区间拦截：若识别到模式且有自检行或指定了执行档，越界强制 exit 1 阻断
    if (detectedPattern && PATTERN_RANGES[detectedPattern] && (detectedPattern === '模式五' || claimedTarget || meta || /四模式试点|五模式|试点执行档/.test(surroundingText))) {
      const pRange = PATTERN_RANGES[detectedPattern];
      if (actualChars < pRange.min || actualChars > pRange.max) {
        hardFormatIssues.push({
          card: cardCount,
          text: `[字数档位越界] ${detectedPattern} (${pRange.name}) 正文去标点实算 ${actualChars} 字，越出执行档 [${pRange.min}~${pRange.max} 字] 上下限！`
        });
      }
    }

    // 模式五专属：反爽文逆袭、突然顿悟与说教鸡汤硬阻断（强制 exit 1）
    if (detectedPattern === '模式五') {
      const fullBodyText = bodyLines.join('\n');
      const hitKeywords = SHUANGWEN_KEYWORDS.filter(kw => fullBodyText.includes(kw));
      if (hitKeywords.length > 0) {
        hardFormatIssues.push({
          card: cardCount,
          text: `[模式五反爽文硬阻断] 模式五（为为定格）正文命中禁忌爽文/顿悟/说教词: [${hitKeywords.join('、')}]，违背“绝不顿悟逆袭、极简无鸡汤、测试只做照妖镜”铁律！`
        });
      }
    }

    // 自检行三档判定
    if (claimedTarget) {
      const claimedChars = claimedTarget.claimedChars;
      const diff = Math.abs(claimedChars - actualChars);
      if (diff === 0) {
        // 误差 0：完美通过
        auditCountLogs.push(`[卡 ${cardCount}] 字数自检吻合: 实算 ${actualChars} 字 (自称 ${claimedChars} 字)`);
      } else if (diff <= 2) {
        // 误差 1~2 字：脚本自动把自检行里的“实算 N 字”纠偏为脚本实算值并写回文件，看板提示“自愈通过（自称 X → 实算 Y）”，不阻断流水线
        const oldStr = claimedTarget.match[0];
        const newStr = `${claimedTarget.match[1]}${actualChars}${claimedTarget.match[3]}`;
        refinedParts[claimedTarget.partIndex] = refinedParts[claimedTarget.partIndex].replace(oldStr, newStr);
        hasAutoHealed = true;
        const healLog = `[卡 ${cardCount}] 自愈通过（自称 ${claimedChars} → 实算 ${actualChars}）`;
        auditCountLogs.push(healLog);
        fixLogs.push(healLog);
      } else {
        // 误差 >2 字（谎报）：强制 exit 1 阻断
        hardFormatIssues.push({
          card: cardCount,
          text: `[字数谎报/计算错误] 自检行自称“正文去标点实算 ${claimedChars} 字”，脚本实算为 ${actualChars} 字 (误差 ${diff} > 2 字)，强制阻断！`
        });
      }
    }

    cardCheck.issues.forEach(iss => hardFormatIssues.push({ card: cardCount, text: iss }));
    cardCheck.advisories.forEach(adv => allAdvisories.push({ card: cardCount, text: adv }));

    validCards.push({
      cardNum: cardCount,
      coverLines: [...coverLines],
      title: fixedTitle || titleStr,
      bodyLines: [...bodyLines],
      tags: [...tags],
      meta,
      pinnedComment,
      ssotResult,
    });

    refinedParts[pIdx] = '```text\n' + newLines.join('\n') + '\n```';
  }

  if (AUTO_FIX || hasAutoHealed) {
    fs.writeFileSync(filePath, refinedParts.join(''), 'utf8');
    if (hasAutoHealed && !AUTO_FIX) {
      console.log(`💾 自检行字数已执行自愈纠偏并写回原文件。`);
    } else if (AUTO_FIX) {
      console.log(`💾 自动修复已规范写回原文件。`);
    }
    if (fixLogs.length > 0) {
      console.log(`\n🛠️  执行了以下 ${fixLogs.length} 项自愈调整:`);
      fixLogs.forEach(log => console.log(`   ${log}`));
    }
  }

  // 汇总硬门禁看板
  console.log(`\n📊 机审硬门禁看板 (扫描卡片: ${cardCount} 张):`);

  if (redlineHits.length) {
    console.log(`❌ 1. 0词表与合规违规 (${redlineHits.length} 处):`);
    redlineHits.forEach(h => console.log(`   第 ${h.line} 行 [${h.word}]: ${h.text}`));
  } else {
    console.log(`✅ 1. 0词表与合规门禁：0 违规（产品词/临床医疗词/商业套路词/CDP发布 全绿）`);
  }

  const ssotIssues = hardFormatIssues.filter(i => i.text.includes('SSOT') || i.text.includes('结果名编造'));
  if (ssotIssues.length > 0) {
    console.log(`❌ 2. SSOT 真源防编造违规 (${ssotIssues.length} 处):`);
    ssotIssues.forEach(i => console.log(`   · [卡 ${i.card}] ${i.text}`));
  } else {
    console.log(`✅ 2. SSOT 真源防编造门禁：0 违规（结果名/雷达维度与得分/金句原文 全部吻合真源）`);
  }

  const formatOnlyIssues = hardFormatIssues.filter(i => !i.text.includes('SSOT') && !i.text.includes('结果名编造') && !i.text.includes('字数档位越界') && !i.text.includes('字数谎报') && !i.text.includes('做作假文艺违规') && !i.text.includes('模板例句抄袭违规'));
  if (formatOnlyIssues.length > 0) {
    console.log(`❌ 3. 版式与标签硬门禁违规 (${formatOnlyIssues.length} 处):`);
    formatOnlyIssues.forEach(i => console.log(`   · [卡 ${i.card}] ${i.text}`));
  } else {
    console.log(`✅ 3. 版式与标签硬门禁：全部达标（封面 2~3 行 ≤16 字、标题 ≤20 字、标签恰好 5 个）`);
  }

  // 批次去同构体检
  const batchResult = checkBatchCircuitBreakers(validCards);
  if (batchResult.hardIssues.length > 0) {
    console.log(`❌ 4. 批次去同构硬门禁违规 (${batchResult.hardIssues.length} 处):`);
    batchResult.hardIssues.forEach(iss => console.log(`   · ${iss}`));
  } else {
    console.log(`✅ 4. 批次去同构硬门禁：全部通过（标题公式/报幕轮换/今昔对比/金句可选项/收尾多元/原声对话与事件不跨篇复用）`);
  }

  // 字数实算与自检硬门禁
  const countIssues = hardFormatIssues.filter(i => i.text.includes('字数档位越界') || i.text.includes('字数谎报'));
  if (countIssues.length > 0) {
    console.log(`❌ 5. 字数实算与自检硬门禁违规 (${countIssues.length} 处):`);
    countIssues.forEach(i => console.log(`   · [卡 ${i.card}] ${i.text}`));
  } else if (auditCountLogs.length > 0) {
    console.log(`✅ 5. 字数实算与自检门禁：全部通过（去标点严格实算，0 谎报，自愈纠偏正常）`);
  }

  // 做作假文艺拦截硬门禁
  const pretentiousIssues = hardFormatIssues.filter(i => i.text.includes('做作假文艺违规'));
  if (pretentiousIssues.length > 0) {
    console.log(`❌ 6. 做作假文艺硬门禁违规 (${pretentiousIssues.length} 处):`);
    pretentiousIssues.forEach(i => console.log(`   · [卡 ${i.card}] ${i.text}`));
  } else {
    console.log(`✅ 6. 做作假文艺拦截门禁：0 违规（无泡脚桶/绿萝剪叶/街角晚霞等无病呻吟与虚假摆拍）`);
  }

  // 模板例句抄袭硬门禁
  const templateClicheIssues = hardFormatIssues.filter(i => i.text.includes('模板例句抄袭违规'));
  if (templateClicheIssues.length > 0) {
    console.log(`❌ 7. 模板例句抄袭硬门禁违规 (${templateClicheIssues.length} 处):`);
    templateClicheIssues.forEach(i => console.log(`   · [卡 ${i.card}] ${i.text}`));
  } else {
    console.log(`✅ 7. 模板例句抄袭拦截门禁：0 违规（无工学椅/二姑/一叠报表/剪黄叶/准点按停打卡/新户口页发群等旧例句残留）`);
  }

  // 自检计数看板格式输出
  const s = batchResult.stats;
  const gates = s.gates || {};
  const totalC = s.totalCards || cardCount || 1;
  const formatMap = (m) => Object.entries(m || {}).map(([k, v]) => `${k}: ${v}`).join(' / ') || '无';
  console.log(`\n📋 批次防模板硬门禁自检计数看板 (统计篇数: ${totalC} 篇):`);
  console.log(`------------------------------------------------------------------------------------------------------`);
  console.log(` 指标项                 | 统计值                          | 规范阈值 (${totalC}篇实际生效)   | 状态`);
  console.log(`------------------------------------------------------------------------------------------------------`);
  console.log(` 标题公式篇数           | ${s.titleFormulaCount} 篇 (${Math.round((s.titleFormulaCount / totalC) * 100)}%)`.padEnd(34) + `| ≤ ${gates.titleFormula?.maxAllowed ?? 8} 篇 (${totalC}篇批量，≤1/3)`.padEnd(25) + `| ${gates.titleFormula?.pass ? '✅ PASS' : '❌ FAIL'}`);
  console.log(` 标题结构分布           | ${formatMap(s.titleStructures)} (共${s.distinctTitleStructures}种)`.padEnd(34) + `| ≥ ${gates.titleStructure?.minRequired ?? 3} 种`.padEnd(25) + `| ${gates.titleStructure?.pass ? '✅ PASS' : '❌ FAIL'}`);
  console.log(` 完整报幕句篇数         | ${s.announcementCount} 篇 (${Math.round((s.announcementCount / totalC) * 100)}%)`.padEnd(34) + `| ≤ ${gates.announcement?.maxAllowed ?? 12} 篇 (${totalC}篇批量，≤50%)`.padEnd(25) + `| ${gates.announcement?.pass ? '✅ PASS' : '❌ FAIL'}`);
  console.log(` 报幕位置分布           | ${formatMap(s.announcementPositions)}`.padEnd(34) + `| 轮换无连续3篇同位，单型≤${gates.announcementPos?.maxAllowed ?? 12} 篇`.padEnd(25) + `| ${gates.announcementPos?.pass ? '✅ PASS' : '❌ FAIL'}`);
  console.log(` 今昔对比篇数           | ${s.contrastCount} 篇 (${Math.round((s.contrastCount / totalC) * 100)}%)`.padEnd(34) + `| ≤ ${gates.contrast?.maxAllowed ?? 6} 篇 (${totalC}篇批量，≤25%)`.padEnd(25) + `| ${gates.contrast?.pass ? '✅ PASS' : '❌ FAIL'}`);
  console.log(` 金句插入篇数           | ${s.quoteCount} 篇 (${Math.round((s.quoteCount / totalC) * 100)}%)`.padEnd(34) + `| ≤ ${gates.quote?.maxAllowed ?? 12} 篇 (${totalC}篇批量，≤50%)`.padEnd(25) + `| ${gates.quote?.pass ? '✅ PASS' : '❌ FAIL'}`);
  console.log(` 看金句顿悟句式         | ${s.epiphanyBannedHits} 处`.padEnd(34) + `| 全文禁用 (0 处)`.padEnd(25) + `| ${gates.epiphany?.pass ? '✅ PASS' : '❌ FAIL'}`);
  console.log(` 收尾类型分布           | ${formatMap(s.endingTypes)} (共${s.distinctEndingTypes}种)`.padEnd(34) + `| ≥ ${gates.endingType?.minRequired ?? 4} 种，单型≤${gates.endingType?.maxSingleAllowed ?? 12} 篇`.padEnd(25) + `| ${gates.endingType?.pass ? '✅ PASS' : '❌ FAIL'}`);
  console.log(` 反问句篇数 (双栏)      | 末行反问: ${s.lastLineQuestionCount} 篇 ｜ 全篇问号: ${s.totalQuestionCount} 篇`.padEnd(34) + `| 末行≤${gates.question?.maxAllowed ?? 6} 篇，0 爹味逼问`.padEnd(25) + `| ${gates.question?.pass ? '✅ PASS' : '❌ FAIL'}`);
  console.log(` 封面6-2-6夹心病       | ${s.coverStats?.count626 || 0}/${s.coverStats?.threeLineCount || 0} 篇 (${Math.round((s.coverStats?.ratio626 || 0) * 100)}%)`.padEnd(34) + `| 3行封面中 ≤ 40%`.padEnd(25) + `| ${gates.cover626?.pass !== false ? '✅ PASS' : '❌ FAIL'}`);
  console.log(` 两行大字封面篇数       | ${s.coverStats?.twoLineBigCount || 0} 篇 (${Math.round(((s.coverStats?.twoLineBigCount || 0) / totalC) * 100)}%)`.padEnd(34) + `| 倡导 30%~50% 两行大字`.padEnd(25) + `| ✅ PASS`);
  console.log(`------------------------------------------------------------------------------------------------------`);

  // 风格灵感看板（非阻塞建议）
  console.log(`\n💡 写作灵感与网感参考看板 (非阻塞建议，仅供写手参考):`);
  console.log(`   · 全批热梗覆盖度: ${batchResult.stats.memeVarietyCount || 0} 种 (${(batchResult.stats.matchedMemes || []).slice(0, 8).join('/') || '无'})`);
  console.log(`   · “合着”口语词出现篇数: ${batchResult.stats.hezheCount || 0} 篇`);
  console.log(`   · “测出”首行破题篇数: ${batchResult.stats.cechuHeadCount || 0} 篇`);
  console.log(`   · 挑衅质问句“你敢”篇数: ${batchResult.stats.tauntingCount || 0} 篇`);
  console.log(`   · 骨架结构模式概览: [${(batchResult.stats.skeletons || []).join(', ')}]`);

  const riskyActionHits = allAdvisories.filter(a => a.text.includes('收尾高危动作提示'));
  if (riskyActionHits.length > 0) {
    console.log(`\n⚠️  [黄灯 Warning] 收尾摆拍高危动作提示 (共 ${riskyActionHits.length} 处，请人工核查是否原生道具):`);
    riskyActionHits.forEach(h => console.log(`   · [卡 ${h.card}] ${h.text}`));
  }

  if (auditCountLogs.length > 0) {
    console.log(`\n📏 正文字数去标点实算与自检状态 (共 ${auditCountLogs.length} 处):`);
    auditCountLogs.forEach(log => console.log(`   · ${log}`));
  }

  if (allAdvisories.length > 0) {
    console.log(`\n💡 正文细节优化灵感建议 (共 ${allAdvisories.length} 条，不阻断发帖):`);
    allAdvisories.slice(0, 6).forEach(a => console.log(`   · [卡 ${a.card}] ${a.text}`));
    if (allAdvisories.length > 6) {
      console.log(`   ... 其余 ${allAdvisories.length - 6} 条灵感建议已折叠`);
    }
  }

  console.log(``);

  const hasFatalErrors = redlineHits.length > 0 || hardFormatIssues.length > 0 || !batchResult.pass;
  if (hasFatalErrors) {
    console.error(`🛑 审查未通过：存在上述硬门禁违规，必须修正后方可进入下一流程！`);
    process.exit(1);
  } else {
    console.log(`🎉 恭喜！全项机审硬门禁 100% 满分通过！可以安全推进！\n`);
  }
}

if (require.main === module) {
  runCli();
}

module.exports = {
  detectCoverRhythm,
  checkCardRhythmAndPerturbation,
  checkCoverAndTitle,
  checkBody,
  checkTags,
  checkRadarAndSSOT,
  classifyEndingType,
  checkCard,
  checkBatchCircuitBreakers,
  countBodyCharsNoPunctuation,
  checkRiskyEndingActions,
  PATTERN_RANGES,
  SHUANGWEN_KEYWORDS,
  PRETENTIOUS_CLICHE_WORDS,
  POPUP_TEST_INSERTION_REGEX,
  IMAGE_WOUND_BLACKLIST,
  IMAGE_INDUCE_PATTERNS,
  checkImageWords,
  runCli,
};
