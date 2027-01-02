// refine-notes.js · 通用发帖文案一键排版规整、双轨分层门禁与格式核验工具
//
// 适用全业务 6 大测试：
//   - 命定恋人 / 深度情绪内耗 / 恋爱物种领养中心 / 大女主觉醒测试 / 性格城市匹配 / 西游人格生存图鉴
//
// 核心原则与双轨门禁设计：
//   【四大硬门禁】（唯一阻断 process.exit(1) 的机审红线）：
//     1. SSOT 真源防编造：结果名、数值雷达维度与得分、quote/originalQuote/authoredQuote 金句必须严格对齐数据源，绝不捏造；
//     2. 合规与导流红线：全局阻断 FULL_VERSION_BAN（完整版/主页店铺等）、伪百分位（隔离真源）、AI 硬悟道尾巴、医疗/封杀/假文艺词；
//     3. 双轨篇幅与身份保护：打法=微切片 <=60字（豁免强闭环）、打法=晒单直给 <=80字（3A建议35~70字，禁单号自称“我”售卖）；废除旧模式与强制自检行；
//     4. 基础版式与标签规范：封面 2~3 行且总字数 <= 16 字；标题 <= 20 字；标签严格 5 个（位1品牌、位2品类、位3结果名）；纯文本无 emoji。
//   【非阻塞黄灯 WARN 与灵感参考看板】：
//     - 单篇三连苦情排比、普通口语过渡（如“我算是明白了”）、收尾高危动作、热梗与节奏提示均以 WARN/建议形式输出，不误杀熔断。

const fs = require('fs');
const path = require('path');
const SD = require(path.join(__dirname, 'skill-data.js'));
const SemiJudge = require(path.join(__dirname, 'semi-judge-seam.js'));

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

// 图片版擦边治愈词与书面产品术语拦截（2026-12-22 新增，支持全 6 测真源结果白名单豁免）
const IMAGE_SOFT_MEDICAL_WORDS = ['愈合', '治我', '治愈'];
const IMAGE_PRODUCT_TERM_REGEX = /[^\s，。！？、；：]{1,6}型恋人/;
const IMAGE_PRODUCT_TERM_GLOBAL_REGEX = /[^\s，。！？、；：#\[\]【】"“”'‘’(（)）「」『』《》〈〉·]{1,6}型恋人/g;

// 西游 6 维正向雷达名白名单（xiyouResults 无静态 radar 数组时用于量纲合规校验）
const XIYOU_RADAR_DIMS = ['主动破局力', '边界调度力', '外显周旋力', '秩序留痕力', '情绪稳态续航', '职场钝感屏蔽'];

// AI 悟道尾巴分层正则：硬阻断 vs 普通口语 WARN
const HARD_EPIPHANY_TAIL_REGEX = /(?:测完才明白|做完才明白|做完才懂|做完才发现自己其实|与自己和解|学会了放下|彻底治愈了我|成了自己的避风港|彻底和解|翻到截图小字|想起卡片那句|扫了眼锁屏|想起那句|翻出截图|看了一眼锁屏|自己的日子先过轻快|把阳台的花浇了|把台灯调暗|继续看我的书|今晚别复盘|止损费|算了不说了|懂的都懂|这测试挺准|准得离谱|准到离谱|准到可怕|一测一个准|绝对准|这报告没说错|把我看透了|平时就是这样|(?:报告|卡片|测试)(?:里)?那句(?:话)?[^，。！？\n]{0,10}(?:治好|治愈|拯救|改变|点醒|顿悟))/;
const SOFT_EPIPHANY_WARN_REGEX = /(?:我算是明白了|这下算是明白了|算是看清了|太准了|挺准)/;

// 打法 3（晒单直给）单号个人售卖穿帮话术（严禁单号自称“我”售卖）
const SOLO_SELLING_REGEX = /(?:我自己整理的|我自己整理了|我亲自整理了|我整理了这套|我自己做了这套|来找我买|找我买|私信我买|私我买|私我下单|找我拿测试|加我微信)/;

// 合法连接词前缀词表（仅允许紧邻完整白名单词前的虚词/代词/系动词/副词/测评高频合法前缀，禁止实体修饰词拼接绕过）
const ALLOWED_PREFIX_WORDS = [
  '算出来', '算不上', '好像是', '大概是', '可能是', '居然是', '竟然是', '才知道',
  '知道他', '知道她', '原来他', '原来她', '觉得他', '觉得她', '发现他', '发现她',
  '测出来', '测出', '测完', '测了', '自测', '抽到', '拿到', '结果', '显示',
  '遇到', '碰到', '作为', '成为', '变成', '果然', '不愧', '知道', '发现',
  '原来', '觉得', '以为', '听说', '确认', '才知', '真是', '就是', '其实',
  '本来', '简直', '妥妥', '典型', '不算', '并非', '不是', '像是', '好像',
  '居然', '竟然', '明明', '偏偏', '属于', '所谓', '纯纯', '标准', '慢慢',
  '有点', '确实', '总是', '还是', '直接', '依然', '已经', '大概', '或许',
  '这类', '这个', '那个', '这种', '那种', '一个',
  '跟', '和', '与', '对', '给', '被', '把', '让', '比', '从', '连',
  '位', '个', '他', '她', '它', '你', '我', '也', '都', '还', '就',
  '才', '是', '为', '的', '做', '当', '像', '叫', '成',
].sort((a, b) => b.length - a.length);

// 从白名单词左边界往左贪心匹配完整合法前缀词，避免 {1,6} 截断双字合法前缀（如“其实”“慢慢”）
function computeLegalPrefixStart(line, spanStart) {
  let pos = spanStart;
  while (pos > 0) {
    const before = line.slice(0, pos);
    const hit = ALLOWED_PREFIX_WORDS.find((w) => before.endsWith(w));
    if (!hit) break;
    pos -= hit.length;
  }
  return pos;
}

// 在行内精准查找非真源白名单的书面“XX型恋人”术语（严禁 term.endsWith / w.includes 绕过）
function findViolatingProductTerms(line, whitelist) {
  const loverTerms = Array.from(whitelist)
    .filter((w) => w && w.endsWith('型恋人'))
    .sort((a, b) => b.length - a.length);
  const whitelistedSpans = [];
  const occupied = new Array(line.length).fill(false);
  for (const w of loverTerms) {
    let from = 0;
    while (from <= line.length - w.length) {
      const idx = line.indexOf(w, from);
      if (idx < 0) break;
      let clash = false;
      for (let k = idx; k < idx + w.length; k++) {
        if (occupied[k]) { clash = true; break; }
      }
      if (!clash) {
        whitelistedSpans.push({
          start: idx,
          end: idx + w.length,
          legalStart: computeLegalPrefixStart(line, idx),
          word: w,
        });
        for (let k = idx; k < idx + w.length; k++) occupied[k] = true;
      }
      from = idx + w.length;
    }
  }

  const violations = [];
  const re = new RegExp(IMAGE_PRODUCT_TERM_GLOBAL_REGEX.source, 'g');
  let m;
  while ((m = re.exec(line)) !== null) {
    const term = m[0];
    const mStart = m.index;
    const mEnd = mStart + term.length;
    const span = whitelistedSpans.find(
      (s) => mEnd === s.end && mStart >= s.legalStart
    );
    if (!span) {
      violations.push(term);
    }
  }
  return violations;
}

// 从 meta 与周边文本解析双轨归因参数
function parseTrackAndPlay(meta = '', surroundingText = '') {
  let track = '';
  let play = '';
  if (meta) {
    const mTrack = meta.match(/(?:^|[｜|])轨=([^｜|`\r\n]+)/);
    if (mTrack) track = mTrack[1].trim();
    const mPlay = meta.match(/(?:^|[｜|])打法=([^｜|`\r\n]+)/);
    if (mPlay) play = mPlay[1].trim();
  }
  if (!play && surroundingText) {
    const mMode = surroundingText.match(/打法[=：:]\s*(微切片|真机截屏|晒单直给|答题预览|轻观点卡|Larus海报)/);
    if (mMode) play = mMode[1];
  }
  if (!track && play) {
    if (play === '微切片' || play === '真机截屏') track = '拉流';
    else if (['晒单直给', '答题预览', '轻观点卡', 'Larus海报'].includes(play)) track = '转化';
  }
  return { track, play };
}

/**
 * 解析规则版本（优先级：CLI --rules > 文件头前30行 规则版本=v2 > 默认 v1）
 */
function resolveRuleVersion(argv = [], content = '') {
  const idx = argv.indexOf('--rules');
  if (idx >= 0) {
    const val = argv[idx + 1];
    if (!val || val.startsWith('--') || !['v1', 'v2'].includes(val)) {
      throw new Error(`非法 --rules 参数: "${val || ''}"，仅支持 v1 或 v2`);
    }
    return { ruleVersion: val, source: 'cli' };
  }
  const headLines = String(content || '').split(/\r?\n/).slice(0, 30).join('\n');
  const m = headLines.match(/(?:^|\n)[ \t]*(?:>[ \t]*)?(?:\*\*)?(?:规则版本|rules)(?:\*\*)?[ \t]*[:=：][ \t]*(?:\*\*)?[ \t]*([^\s*\r\n]+)/i);
  if (m) {
    const rawVal = m[1];
    const normalized = rawVal.toLowerCase();
    if (!['v1', 'v2'].includes(normalized)) {
      throw new Error(`非法文件头规则版本: "${rawVal}"，仅支持 v1 或 v2`);
    }
    return { ruleVersion: normalized, source: 'header' };
  }
  return { ruleVersion: 'v1', source: 'default' };
}

/**
 * 尺子 A：词面直白型测试标题（不单匹配“人格”）
 */
function isLiteralTestTitle(title = '') {
  const t = String(title || '').trim();
  if (!t) return false;
  return /(?:测测|自测|测试|测评|图鉴|测了|测出|测完|测一下|测一测)/.test(t);
}

/**
 * 尺子 B：广义直白型标题代理（含显性测试/品类锚点，或直述痛点/冲突/人群/提问）
 */
function isDirectTitle(title = '') {
  const t = String(title || '').trim();
  if (!t) return false;
  return /(测|自测|测试|测评|人格|原型|维度|报告|雷达|图鉴|账单|城市|神明|内耗|讨好|边界|委屈|憋屈|崩溃|破防|焦虑|消耗|职场|同事|老板|领导|父母|伴侣|对象|朋友|闺蜜|原生|打工人|老好人|高敏感|为什么|是不是|到底|哪[种个挂]|怎么总是|越.+越|一.+就|每次|总是|不敢|不会拒绝|装没看见|忍气)/.test(t);
}

/**
 * 分账号词面直白标题(A)上限映射（灵光 70% / 安安 50% / 微光 40% / 岛屿 30% / 未知默认 50%）
 */
function resolveLiteralTitleLimit(accountName = '') {
  const name = String(accountName || '').trim();
  if (/灵光/.test(name)) return { label: '灵光', limit: 0.70, isUnknown: false };
  if (/安安/.test(name)) return { label: '安安', limit: 0.50, isUnknown: false };
  if (/微光/.test(name)) return { label: '微光', limit: 0.40, isUnknown: false };
  if (/岛屿/.test(name)) return { label: '岛屿', limit: 0.30, isUnknown: false };
  return { label: name || '未知账号', limit: 0.50, isUnknown: true };
}

// V2 强载体词与双结果站队句式
const V2_STRONG_CARRIER_REGEX = /(?:雷达图|图鉴|账单)/;
const V2_DUAL_RESULT_STANCE_REGEX = /(?:反复横跳|在.{1,10}[和与跟].{1,10}之间(?:横跳|摇摆|纠结)|(?:这题|选完|测完|站队).{0,8}(?:你是|站|选).{1,12}还是.{1,12})/;

// V2 弱信号（须与具体方向/测试修饰词共现，防孤立泛词刷绿）
const V2_WEAK_SIGNAL_RULES = [
  {
    name: '人格',
    anti: /(?:的人格|人格魅力|人格尊严|人格侮辱|健全人格|多重人格|双重人格|分裂人格)/,
    match: /(?:(?:边界|讨好|回避|焦虑|高敏|敏感|松弛|内耗|职场|打工|恋爱|情感|情绪|社交|性格|心理|防御|控制|依恋|觉醒|守界|兜底|清醒|玩伴|高冷|脆皮|铁壁|卷王|摸鱼|摆烂|隐形|典型|哪种|什么|哪类|这类|那种|我的|你的|他的|她的)[\u4e00-\u9fa5]{0,2}人格|[\u4e00-\u9fa5]{2,4}型人格)/,
  },
  {
    name: '原型',
    anti: /(?:产品原型|原型图|原型机|人物原型|故事原型)/,
    match: /(?:(?:性格|人格|心理|恋爱|情感|情绪|防御|行为|动物|物种|角色|对应|哪种|什么|哪类|这[个种]|那[个种]|核心|底层|隐藏|真实)[\u4e00-\u9fa5]{0,3}原型|原型(?:是|对应|分析|解读|结果|卡|图))/,
  },
  {
    name: '分型',
    anti: /(?:临床分型|病理分型|基因分型|血型分型)/,
    match: /(?:(?:性格|人格|情绪|情感|恋爱|依恋|沟通|应对|防御|社交|职场|心理|行为|哪种|什么|几[种个])[\u4e00-\u9fa5]{0,3}分型|分型(?:是|结果|测试|解读|图|对照))/,
  },
  {
    name: '哪一挂',
    match: /(?:(?:你|我|他|她|这|到底|究竟|属于|算|偏|像|是)[\u4e00-\u9fa5]{0,4}(?:哪一挂|哪挂|那一挂)|(?:哪一挂|那挂)的)/,
  },
  {
    name: '报告',
    anti: /(?:开会报告|工作报告|周报报告|月度报告|季度报告|年度报告|述职报告|调研报告|体检报告|财务报告|实验报告|实习报告|总结报告|汇报报告|写报告|交报告|改报告|做报告|报告写完)/,
    match: /(?:(?:测评|测试|自测|性格|人格|情绪|恋爱|匹配|维度|结果|我的|这份|那份)[\u4e00-\u9fa5]{0,2}报告|报告(?:里|中|上)(?:写|说|显示|画|标|最短|最长|最高|最低|那[根条句页段]|第[一二三四五六]|给|把))/,
  },
  {
    name: '维度',
    match: /(?:(?:亲近感|边界感|安全感|掌控感|松弛感|内耗|情绪|性格|人格|恋爱|依恋|防备|共情|表达|决策|行动|社交|心理|核心|隐藏|雷达|[一二三四五六\d]+个?)[\u4e00-\u9fa5]{0,2}维度|维度(?:得分|分数|数值|拉满|垫底|偏低|偏高|最高|最低|拆解|对比|图))/,
  },
  {
    name: '选项',
    anti: /(?:设置选项|菜单选项|高级选项|系统选项|没有选项)/,
    match: /(?:(?:这道题|这题|题目|测试|问卷|第[一二三四五六\d]+题|A|B|C|D|四个|三个|两个|每个|那个|哪个|下面|上面)[\u4e00-\u9fa5]{0,3}选项|选项(?:里|中|太真实|直接|对应|选[ABCD]|站队|暴露|戳中|扎心))/,
  },
];

// V2 双维度对比弱信号词库与程度锚点
const V2_DIMENSION_WORDS = [
  '边界感', '亲近感', '安全感', '掌控感', '松弛感',
  '钝感力', '内耗感', '存在感', '秩序感', '依恋',
  '主动破局力', '边界调度力', '外显周旋力', '秩序留痕力', '情绪稳态续航', '职场钝感屏蔽',
];
const V2_DEGREE_ANCHOR_REGEX = /(?:拉满|垫底|爆表|归零|见底)/;

/**
 * 在指定文本中检测 V2 强/弱明牌信号
 */
function detectBrandingSignalsInText(text = '', nameCandidates = new Set()) {
  const strongSignals = [];
  const weakSignals = [];
  if (!text) return { strongSignals, weakSignals };

  if (isLiteralTestTitle(text)) {
    strongSignals.push('尺子A硬测试词');
  }
  if (V2_STRONG_CARRIER_REGEX.test(text)) {
    strongSignals.push('强载体词');
  }
  if (V2_DUAL_RESULT_STANCE_REGEX.test(text)) {
    strongSignals.push('双结果站队句式');
  }

  for (const cand of nameCandidates) {
    if (text.includes(cand)) {
      strongSignals.push(`测试/结果锚点(${cand})`);
      break;
    }
  }

  for (const rule of V2_WEAK_SIGNAL_RULES) {
    const cleanedText = rule.anti
      ? text.replace(new RegExp(rule.anti.source, 'g'), '')
      : text;
    if (rule.match.test(cleanedText)) {
      weakSignals.push(`弱信号(${rule.name})`);
    }
  }

  // 双维度对比弱信号：维度词任二共现，或单维度词配程度锚点（孤立单句如“边界感很强”不计入）
  const matchedDims = V2_DIMENSION_WORDS.filter((w) => text.includes(w));
  if (matchedDims.length >= 2) {
    weakSignals.push(`弱信号(双维度对比:${matchedDims.slice(0, 2).join('+')})`);
  } else if (matchedDims.length === 1 && V2_DEGREE_ANCHOR_REGEX.test(text)) {
    weakSignals.push(`弱信号(单维度程度:${matchedDims[0]})`);
  }

  return { strongSignals, weakSignals };
}

/**
 * V2 强/弱明牌信号与三无判定（主判定仅基于外层曝光区 封面 + 标题，不以 #标签 充数；正文仅返回 hasBodyAnchor 辅助标记）
 */
function classifyCardBrandingSignals({ coverLines = [], title = '', bodyLines = [], meta = '', profile = null, ssotResult = null, resultName = '', play = '' }) {
  const outerText = [
    ...(coverLines || []),
    String(title || ''),
  ].join('\n');
  const bodyText = (bodyLines || []).join('\n');

  // 收集当前测试中文名与真源结果名（含 alias）
  const nameCandidates = new Set();
  const addCandidate = (v) => {
    const clean = String(v || '').replace(/[【】]/g, '').trim();
    if (clean.length >= 2) nameCandidates.add(clean);
  };
  if (profile?.test) {
    addCandidate(profile.test);
    addCandidate(normalizeTestNameForLookup(profile.test));
  }
  const mTest = String(meta || '').match(/(?:^|[｜|])测试=([^｜|`\r\n]+)/);
  if (mTest) {
    const canonicalMetaTest = normalizeTestNameForLookup(mTest[1]);
    addCandidate(mTest[1]);
    addCandidate(canonicalMetaTest);
    for (const [aliasKey, canonicalVal] of Object.entries(SD.TEST_NAME_ALIASES || {})) {
      if (canonicalVal === canonicalMetaTest) {
        addCandidate(aliasKey);
      }
    }
  }
  const mResult = String(meta || '').match(/(?:^|[｜|])结果=([^｜|`\r\n]+)/);
  if (mResult) addCandidate(mResult[1]);
  addCandidate(resultName);
  if (ssotResult) {
    addCandidate(ssotResult.name);
    (ssotResult.aliases || []).forEach(addCandidate);
  }

  // 主判定仅查外层曝光区（封面 + 标题）；正文仅作辅助参考，不拯救外层三无
  const { strongSignals, weakSignals } = detectBrandingSignalsInText(outerText, nameCandidates);
  const bodySignals = detectBrandingSignalsInText(bodyText, nameCandidates);
  const hasBodyAnchor = bodySignals.strongSignals.length > 0 || bodySignals.weakSignals.length > 0;

  // 视觉载体配对豁免（须同时满足打法与图源配对且 切片= 非空；微切片写 图源=H5/图鉴 绝不豁免）
  const parsedPlay = play || parseTrackAndPlay(meta).play;
  const mImgSrc = String(meta || '').match(/(?:^|[｜|])图源=([^｜|`\r\n]+)/);
  const imgSource = mImgSrc ? mImgSrc[1].trim() : '';
  const mSlice = String(meta || '').match(/(?:^|[｜|])切片=([^｜|`\r\n]+)/);
  const hasSlice = Boolean(mSlice && mSlice[1].trim());

  let is02ImageExempt = false;
  if (hasSlice && parsedPlay === '晒单直给' && imgSource === '02图') {
    const rawTestName = mTest ? mTest[1].trim() : (profile?.test || '');
    const canonicalTest = normalizeTestNameForLookup(rawTestName);
    const map02 = SD.QIANFAN_02_DEFAULT_RESULTS || {};
    const expectedList = canonicalTest ? map02[canonicalTest] : null;
    const metaResult = mResult ? mResult[1].trim() : String(resultName || '').trim();
    if (expectedList && expectedList.length > 0 && metaResult) {
      const cleanMeta = metaResult.replace(/[【】]/g, '').trim();
      is02ImageExempt = expectedList.some((exp) => {
        const cleanExp = String(exp).replace(/[【】]/g, '').trim();
        return cleanExp === cleanMeta || cleanExp.includes(cleanMeta) || cleanMeta.includes(cleanExp);
      });
    }
  }
  const isH5ScreenExempt = hasSlice && parsedPlay === '真机截屏' && imgSource === 'H5';
  const isGridPreviewExempt = hasSlice && parsedPlay === '答题预览' && imgSource === '图鉴';
  const isVisualCarrierExempt = is02ImageExempt || isH5ScreenExempt || isGridPreviewExempt;

  const isThreeNo = strongSignals.length === 0 && weakSignals.length === 0 && !isVisualCarrierExempt;
  let tier = '三无';
  if (strongSignals.length > 0) tier = '明牌';
  else if (weakSignals.length > 0) tier = '半明牌';
  else if (isVisualCarrierExempt) tier = '图源豁免';

  return {
    tier,
    isThreeNo,
    strongSignals,
    weakSignals,
    hasBodyAnchor,
    is02ImageExempt,
    isVisualCarrierExempt,
  };
}

const OVERLAP_MULTI_FUNCTION_WORDS = [
  '之后', '之前', '以后', '以前', '其实', '真的', '就是', '不过',
  '这么', '那么', '怎么', '什么', '为什么', '是不是', '有没有',
  '测一下', '测一测', '测完', '测出', '自测', '测测',
].sort((a, b) => b.length - a.length);

const OVERLAP_SINGLE_FUNCTION_WORDS = new Set([
  '的', '了', '着', '过', '是', '在', '有', '就', '都', '也', '还', '又',
  '很', '太', '真', '最', '更', '越', '被', '把', '给', '让', '对', '和',
  '跟', '与', '或', '而', '但', '却', '只', '才', '之', '后', '前', '中',
  '里', '上', '下', '我', '你', '他', '她', '它', '们', '这', '那', '哪',
  '什', '么', '吗', '呢', '吧', '啊', '呀', '哇', '哦', '嗯', '像', '挂', '先',
]);

const OVERLAP_PUNCT_RE = /[\s，。！？、；：·—…～“”‘’【】,.!?;:"'\[\]()（）\/\\|｜-]/;

function analyzeTextForOverlap(lines = [], whitelistSorted = []) {
  const validBigrams = new Set();
  const meaningfulChars = [];
  for (const rawLine of lines) {
    const line = String(rawLine || '');
    if (!line) continue;
    const isPunct = new Array(line.length).fill(false);
    const masked = new Array(line.length).fill(false);

    for (let i = 0; i < line.length; i++) {
      if (OVERLAP_PUNCT_RE.test(line[i])) {
        isPunct[i] = true;
        masked[i] = true;
      }
    }

    // 最长词优先标记白名单（当前测试名 / 结果名），不跨标点
    for (const w of whitelistSorted) {
      if (!w || w.length < 2) continue;
      let from = 0;
      while (from <= line.length - w.length) {
        const idx = line.indexOf(w, from);
        if (idx < 0) break;
        let clash = false;
        for (let k = idx; k < idx + w.length; k++) {
          if (masked[k]) { clash = true; break; }
        }
        if (!clash) {
          for (let k = idx; k < idx + w.length; k++) masked[k] = true;
        }
        from = idx + w.length;
      }
    }

    // 最长词优先标记多字虚词
    for (const fw of OVERLAP_MULTI_FUNCTION_WORDS) {
      let from = 0;
      while (from <= line.length - fw.length) {
        const idx = line.indexOf(fw, from);
        if (idx < 0) break;
        let clash = false;
        for (let k = idx; k < idx + fw.length; k++) {
          if (masked[k]) { clash = true; break; }
        }
        if (!clash) {
          for (let k = idx; k < idx + fw.length; k++) masked[k] = true;
        }
        from = idx + fw.length;
      }
    }

    // 标记单字虚词
    for (let i = 0; i < line.length; i++) {
      if (!masked[i] && OVERLAP_SINGLE_FUNCTION_WORDS.has(line[i])) {
        masked[i] = true;
      }
    }

    // 先在原文提取连续二字组（bigram），再过滤含标点、虚词或白名单的 bigram
    for (let i = 0; i < line.length - 1; i++) {
      if (!isPunct[i] && !isPunct[i + 1] && !masked[i] && !masked[i + 1]) {
        validBigrams.add(line.slice(i, i + 2));
      }
    }

    for (let i = 0; i < line.length; i++) {
      if (!masked[i]) meaningfulChars.push(line[i]);
    }
  }
  return { validBigrams, meaningfulChars };
}

/**
 * 封面 vs 标题复读双条件校验：
 * 1. 先原文取连续 bigram，再剔除含虚词/白名单的 bigram（严禁先删虚词再拼假 bigram）
 * 2. 剔除标点、虚词及白名单（最长词优先）后计算标题实义字被封面覆盖比例
 * 3. 剩余实义字 < 6 且高重合只 WARN；>= 6 时覆盖率 >= 65% 且有效 bigram >= 2 报硬错，50%~65% 给 WARN
 */
function checkTitleCoverOverlap({ coverLines = [], title = '', meta = '', testName = '', resultName = '', ssotResult = null }) {
  const issues = [];
  const advisories = [];
  const t = String(title || '').trim();
  if (!t || !coverLines || coverLines.length === 0) {
    return { issues, advisories, coverage: 0, hitBigrams: [], meaningfulCount: 0 };
  }

  const wlSet = new Set();
  const addWl = (v) => {
    const clean = String(v || '').replace(/[【】]/g, '').trim();
    if (clean.length >= 2) wlSet.add(clean);
  };
  addWl(testName);
  addWl(resultName);
  if (ssotResult) {
    addWl(ssotResult.name);
    (ssotResult.aliases || []).forEach(addWl);
  }
  if (meta) {
    const mT = meta.match(/(?:^|[｜|])测试=([^｜|`\r\n]+)/);
    if (mT) addWl(mT[1]);
    const mR = meta.match(/(?:^|[｜|])结果=([^｜|`\r\n]+)/);
    if (mR) addWl(mR[1]);
  }
  const whitelistSorted = Array.from(wlSet).sort((a, b) => b.length - a.length);

  const titleInfo = analyzeTextForOverlap([t], whitelistSorted);
  const coverInfo = analyzeTextForOverlap(coverLines, whitelistSorted);
  const meaningfulCount = titleInfo.meaningfulChars.length;
  if (meaningfulCount === 0) {
    return { issues, advisories, coverage: 0, hitBigrams: [], meaningfulCount: 0 };
  }

  const coverCharSet = new Set(coverInfo.meaningfulChars);
  const coveredCount = titleInfo.meaningfulChars.filter((ch) => coverCharSet.has(ch)).length;
  const coverage = coveredCount / meaningfulCount;
  const hitBigrams = Array.from(titleInfo.validBigrams).filter((bg) => coverInfo.validBigrams.has(bg));
  const pct = Math.round(coverage * 100);

  if (meaningfulCount < 6) {
    if (coverage >= 0.50) {
      advisories.push(`[WARN 标题与封面重合偏高] 短标题实义字(${meaningfulCount}字<6)与封面覆盖率 ${pct}%（命中 bigram: ${hitBigrams.join(' / ') || '无'}），建议错开表达`);
    }
  } else if (coverage >= 0.65 && hitBigrams.length >= 2) {
    issues.push(`[标题复读封面] 标题与封面同义复读（实义字覆盖率 ${pct}% >= 65%，连续有效 bigram 命中 ${hitBigrams.length} 个: [${hitBigrams.join(', ')}]），必须错开写！`);
  } else if (coverage >= 0.50) {
    advisories.push(`[WARN 标题与封面重合偏高] 标题实义字被封面覆盖 ${pct}%（命中 bigram: ${hitBigrams.join(' / ') || '无'}），建议错开表达`);
  }

  return { issues, advisories, coverage, hitBigrams, meaningfulCount };
}

function normalizeTestNameForLookup(rawName = '') {
  const s = String(rawName || '').trim();
  if (!s) return '';
  const aliases = SD.TEST_NAME_ALIASES || {};
  return aliases[s] || aliases[s.toLowerCase()] || s;
}

/**
 * 3A 图文一致核对：
 * - 3A 出现双结果斜杠（`/`）直接报错
 * - 未标 图源=H5|3C 时若 结果= 与已登记 02 图默认结果不一致报错；未登记测试输出 [WARN 02图结果未登记] 放行
 */
function check3AConsistency({ meta = '', play = '', profile = null, resultName = '' }) {
  const issues = [];
  const advisories = [];
  if (play !== '晒单直给') return { issues, advisories };

  const mImgSrc = String(meta || '').match(/(?:^|[｜|])图源=([^｜|`\r\n]+)/);
  const imgSource = mImgSrc ? mImgSrc[1].trim() : '';
  const mTest = String(meta || '').match(/(?:^|[｜|])测试=([^｜|`\r\n]+)/);
  const rawTestName = mTest ? mTest[1].trim() : (profile?.test || '');
  const canonicalTest = normalizeTestNameForLookup(rawTestName);

  const mResult = String(meta || '').match(/(?:^|[｜|])结果=([^｜|`\r\n]+)/);
  const metaResult = mResult ? mResult[1].trim() : String(resultName || '').trim();

  if (imgSource !== '3C' && metaResult.includes('/')) {
    issues.push(`[3A双结果违规] 3A 晒单直给仅对应单张结果图，禁止使用斜杠双结果 "${metaResult}"`);
    return { issues, advisories };
  }

  if (imgSource !== 'H5' && imgSource !== '3C') {
    const map02 = SD.QIANFAN_02_DEFAULT_RESULTS || {};
    const expectedList = canonicalTest ? map02[canonicalTest] : null;
    if (!expectedList || expectedList.length === 0) {
      advisories.push(`[WARN 02图结果未登记] 测试 "${rawTestName || '未指定'}" 尚未在 skill-data.js 登记 02_结果报告示例.png 默认结果，放行但请人工核对图文一致`);
    } else if (metaResult) {
      const cleanMeta = metaResult.replace(/[【】]/g, '').trim();
      const matched = expectedList.some((exp) => {
        const cleanExp = String(exp).replace(/[【】]/g, '').trim();
        return cleanExp === cleanMeta || cleanExp.includes(cleanMeta) || cleanMeta.includes(cleanExp);
      });
      if (!matched) {
        issues.push(`[3A图文不一致] 3A 未标 图源=H5|3C 时默认复用 02_结果报告示例.png（已登记结果: ${expectedList[0]}），当前 结果="${metaResult}" 不一致！`);
      }
    }
  }

  return { issues, advisories };
}

function isAllHitsInsideQuotes(line, word) {
  const quotePairs = [
    ['“', '”'],
    ['‘', '’'],
    ['"', '"'],
    ["'", "'"],
  ];
  const spans = [];
  for (const [openQ, closeQ] of quotePairs) {
    let idx = 0;
    while (idx < line.length) {
      const start = line.indexOf(openQ, idx);
      if (start < 0) break;
      const end = line.indexOf(closeQ, start + 1);
      if (end < 0) break;
      spans.push([start, end]);
      idx = end + 1;
    }
  }
  if (spans.length === 0) return false;
  let from = 0;
  let foundAny = false;
  while (from <= line.length - word.length) {
    const pos = line.indexOf(word, from);
    if (pos < 0) break;
    foundAny = true;
    const inside = spans.some(([s, e]) => pos > s && pos + word.length <= e);
    if (!inside) return false;
    from = pos + word.length;
  }
  return foundAny;
}

/**
 * 测试专属避讳词检查（仅查封面/标题/正文，绝不查标签/元数据；引号内降级标注为引用原话提示）
 */
function checkTestTabooWords({ coverLines = [], title = '', bodyLines = [], meta = '', testName = '' }) {
  const advisories = [];
  const mTest = String(meta || '').match(/(?:^|[｜|])测试=([^｜|`\r\n]+)/);
  const rawTestName = mTest ? mTest[1].trim() : String(testName || '').trim();
  const canonicalTest = normalizeTestNameForLookup(rawTestName);
  if (!canonicalTest) return { advisories };

  const tabooMap = SD.TEST_TABOO_WORDS || {};
  const rules = tabooMap[canonicalTest];
  if (!Array.isArray(rules) || rules.length === 0) return { advisories };

  const zones = [
    ...(coverLines || []).map((l, i) => ({ label: `封面第${i + 1}行`, text: l })),
    ...(title ? [{ label: '标题', text: title }] : []),
    ...(bodyLines || []).map((l, i) => ({ label: `正文第${i + 1}行`, text: l })),
  ];

  for (const { word, suggest } of rules) {
    for (const z of zones) {
      if (!z.text || !z.text.includes(word)) continue;
      if (isAllHitsInsideQuotes(z.text, word)) {
        advisories.push(`[WARN ${canonicalTest}口音提示] ${z.label}引号内命中避讳词 "${word}"（引用原话提示），建议确认是否保留原声或平替为 ${suggest}`);
      } else {
        advisories.push(`[WARN ${canonicalTest}口音提示] ${z.label}命中避讳词 "${word}"，建议平替为 ${suggest}`);
      }
    }
  }
  return { advisories };
}

/**
 * 解析账号轨（优先 CLI --account > 文件头前30行 账号= / > **账号**：）
 * 返回 { accountName, accountTrack: 'old' | 'new' | 'unknown' }
 */
function resolveAccountTrack(argv = [], content = '') {
  let accountName = '';
  const idx = argv.indexOf('--account');
  if (idx >= 0 && argv[idx + 1] && !argv[idx + 1].startsWith('--')) {
    accountName = argv[idx + 1].trim();
  }
  if (!accountName) {
    const headLines = String(content || '').split(/\r?\n/).slice(0, 30).join('\n');
    const m = headLines.match(/(?:^|\n)\s*(?:>\s*)?(?:\*\*)?账号(?:\*\*)?\s*[:=：]\s*(?:\*\*)?([^\r\n|*`]+)/);
    if (m) {
      accountName = m[1].trim();
    }
  }
  let accountTrack = 'unknown';
  if (/^安安|安安_/.test(accountName)) {
    accountTrack = 'old';
  } else if (/^新号|新号_/.test(accountName)) {
    accountTrack = 'new';
  }
  return { accountName, accountTrack };
}

// 缓存全 6 测真源结果名及合法「XX型恋人」称谓白名单，防止误伤真源合法词（如 守界型恋人）
const _whitelistCache = new Map();
function collectValidResultWhitelist(rootDir) {
  const key = rootDir || '__default__';
  if (_whitelistCache.has(key)) return _whitelistCache.get(key);
  const set = new Set([
    '守界型恋人', '高冷型恋人', '玩伴型恋人', '兜底型恋人', '清醒型恋人',
    '晴朗微风型恋人', '敏感雷阵雨型恋人', '高冷冰雾型恋人', '矛盾飓风型恋人',
  ]);
  try {
    const rDir = rootDir || SD.findRoot(__dirname);
    if (SD.listTests) {
      for (const tName of SD.listTests(rDir)) {
        try {
          const prof = SD.parseProfile(SD.profilePath(rDir, tName));
          (prof.accents || []).forEach((a) => {
            const clean = a.name.split('（')[0].split('(')[0].trim();
            if (clean) set.add(clean);
          });
          if (prof.dataSource) {
            const res = SD.loadResults(rDir, prof.dataSource);
            res.forEach((r) => {
              if (r.name) set.add(r.name);
              (r.aliases || []).forEach((al) => set.add(al));
              const rawStr = JSON.stringify(r.raw || {});
              const matches = rawStr.match(/[\u4e00-\u9fa5]{1,6}型恋人/g) || [];
              matches.forEach((m) => set.add(m));
            });
          }
        } catch (e) {}
      }
    }
  } catch (e) {}
  _whitelistCache.set(key, set);
  return set;
}

// 检测单篇正文中连续 >= 3 句同构排比苦情句（同时支持物理换行与标点分句，输出黄灯 WARN，不阻断）
function detectTripleSelfPity(bodyLines = []) {
  const rawLines = (bodyLines || [])
    .map((l) => l.trim())
    .filter((l) => l && !/^#{1,6}(?:\s|$)/.test(l) && !/^#[^\s#]/.test(l) && !l.startsWith('['));
  // 同时按句号、感叹号、问号、分号分句，避免单行分号三连漏检
  const cleanSentences = [];
  for (const l of rawLines) {
    const subParts = l.split(/[。！？!?;；]+/).map((s) => s.trim()).filter(Boolean);
    if (subParts.length > 0) cleanSentences.push(...subParts);
  }
  if (cleanSentences.length < 3) return { hit: false, lines: [] };
  const PITY_WORD_REGEX = /(?:委屈|眼泪|扛下|不敢|没人疼|好累|算了吧|忍着|咽下|讨好|崩溃|心碎|难受|窒息|加班到|心酸|憋屈|自责|小心翼翼|忍气吞声|不敢哭|没人在意|总是我|每次都是)/;
  const extractPrefix = (line) => {
    const clean = line.replace(/^[“"'‘’\s]+/, '');
    const m = clean.match(/^([\u4e00-\u9fa5]{2,4})/);
    return m ? m[1] : '';
  };
  for (let i = 0; i <= cleanSentences.length - 3; i++) {
    const slice = cleanSentences.slice(i, i + 3);
    const p1 = extractPrefix(slice[0]);
    const p2 = extractPrefix(slice[1]);
    const p3 = extractPrefix(slice[2]);
    const samePrefix = p1.length >= 2 && (
      (p1 === p2 && p2 === p3) ||
      (p1.slice(0, 2) === p2.slice(0, 2) && p2.slice(0, 2) === p3.slice(0, 2))
    );
    const pityHits = slice.filter((l) => PITY_WORD_REGEX.test(l)).length;
    if (samePrefix && pityHits >= 2) {
      return { hit: true, reason: `连续3句同构前缀“${p1.slice(0, 2)}…”苦情排比`, lines: slice };
    }
    if (pityHits === 3) {
      return { hit: true, reason: '连续3句密集苦情自怜排比句', lines: slice };
    }
  }
  return { hit: false, lines: [] };
}

// 图片版固定动作换资源诱导黑名单（严禁在图内文案、正文与置顶首评出现）
const IMAGE_INDUCE_PATTERNS = [
  { label: '诱导扣字母/序号', regex: /扣.{0,8}(?:字母|答案|解析|序号|数字|选项)/ },
  { label: '评论区固定动作诱导', regex: /评论区.{0,8}(?:扣|留字母|打字母|回复.{0,4}(?:看|领|对|拿))/ },
  { label: '互动换取资源诱导', regex: /(?:扣|回复|关注|收藏|点赞).{0,10}(?:看|领|获取|对|解锁).{0,6}(?:解析|答案|结果|资料|模板)/ },
  { label: '艾特点点固定指令', regex: /@点点.{0,12}(?:扣|字母|对答案|看解析)/ },
  { label: '置顶兑现简版解析', regex: /置顶.{0,8}(?:有|看|领|对).{0,4}简版解析/ },
];

/**
 * 轻量图片版词表审查：检查伤口词黑名单（封面/标题/大词）、临床医疗词/封杀词、FULL_VERSION_BAN、伪百分位、
 * 硬悟道尾巴以及图内/正文/置顶首评中的固定动作换解析诱导话术；同时对全 6 测真源结果名（如守界型恋人）免误杀；
 * 绝不触发文字版的字数与封面行数门禁。
 * @param {string} content 文案文件内容
 * @param {string} [rootDir] 仓库根目录（用于采集全 6 测真源结果白名单）
 * @returns {{ pass: boolean, hits: Array<{ line: number, category: string, word: string, text: string }>, warnings: Array<{ line: number, category: string, word: string, text: string }> }}
 */
function checkImageWords(content, rootDir) {
  const hits = [];
  const warnings = [];
  const lines = String(content || '').split(/\r?\n/);
  const medicalAndBanWords = [
    ...(SD.REDLINE_WORDS.医疗词 || []),
    ...(SD.REDLINE_WORDS.封杀词 || []),
  ];
  const fullVersionBanWords = SD.FULL_VERSION_BAN || [];
  const pseudoPctRegex = SD.PSEUDO_PERCENTILE_REGEX;
  const whitelist = collectValidResultWhitelist(rootDir);

  let inVisualTitleZone = false;
  let inTextBlock = false;
  let textBlockLineIndex = 0;
  let passedTitleLine = false;
  let inPinnedCommentBlock = false;
  let pendingPrePlay = '';
  let activeBlockPlay = '';
  let activeBlockUsedPreMeta = false;
  let activeCommentPlay = '';
  let pendingPostCard = null;
  let currentCardBodyLines = [];
  let currentCardAllLines = [];
  let currentCardStartLine = 1;

  const checkSoloSellingForLines = (lineObjs, playVal) => {
    if (playVal !== '晒单直给') return;
    for (const item of lineObjs) {
      const soloHit = item.text.match(SOLO_SELLING_REGEX);
      if (soloHit) {
        hits.push({
          line: item.line,
          category: '打法3单号售卖穿帮',
          word: soloHit[0],
          text: '晒单直给请用纯粹玩家或分享者口吻，严禁单号自称“我”售卖',
        });
      }
    }
  };

  const emitBodyPityWarnings = () => {
    if (currentCardBodyLines.length > 0) {
      const pity = detectTripleSelfPity(currentCardBodyLines);
      if (pity.hit) {
        warnings.push({
          line: currentCardStartLine,
          category: 'WARN 三连苦情排比警示',
          word: pity.reason,
          text: pity.lines.join(' / '),
        });
      }
    }
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();

    if (/^```/.test(trimmed)) {
      inTextBlock = !inTextBlock;
      textBlockLineIndex = 0;
      passedTitleLine = false;
      inPinnedCommentBlock = false;
      if (inTextBlock) {
        activeBlockUsedPreMeta = Boolean(pendingPrePlay);
        activeBlockPlay = pendingPrePlay;
        pendingPrePlay = '';
        pendingPostCard = null;
        activeCommentPlay = activeBlockPlay;
        currentCardBodyLines = [];
        currentCardAllLines = [];
        currentCardStartLine = idx + 1;
      } else {
        inVisualTitleZone = false;
        emitBodyPityWarnings();
        if (activeBlockUsedPreMeta) {
          checkSoloSellingForLines(currentCardAllLines, activeBlockPlay);
          pendingPostCard = null;
        } else {
          pendingPostCard = { lines: [...currentCardAllLines] };
        }
        currentCardBodyLines = [];
        currentCardAllLines = [];
      }
      return;
    }

    if (inTextBlock) {
      textBlockLineIndex += 1;
    }

    const isMarkdownHeading = /^#{1,6}(?:\s|$)/.test(trimmed);
    const isDivider = /^-{3,}$/.test(trimmed);
    if (!trimmed || isMarkdownHeading || isDivider) {
      inPinnedCommentBlock = false;
      if (isMarkdownHeading || isDivider) {
        pendingPostCard = null;
        activeCommentPlay = '';
      }
      return;
    }

    // 元数据反引号行：严格区分后置 Meta（只结算未消费前置 Meta 的块）与前置 Meta（留给下一块）
    if (/^`[^`]*cardId=[^`]*`$/.test(trimmed)) {
      inPinnedCommentBlock = false;
      const { play } = parseTrackAndPlay(trimmed);
      const parsedPlay = play || '';
      if (pendingPostCard) {
        checkSoloSellingForLines(pendingPostCard.lines, parsedPlay);
        activeCommentPlay = parsedPlay;
        pendingPostCard = null;
      } else {
        pendingPrePlay = parsedPlay;
        activeCommentPlay = parsedPlay;
      }
      return;
    }

    const isPinnedHead = /^>\s*\*{0,2}(?:置顶首评|首评)\*{0,2}[：:]/.test(trimmed) || /^\[首评\]|^首评[：:]/.test(trimmed);
    if (isPinnedHead) {
      inPinnedCommentBlock = trimmed.startsWith('>');
    } else if (inPinnedCommentBlock && trimmed.startsWith('>')) {
      // 多行置顶首评引用延续行
    } else {
      inPinnedCommentBlock = false;
    }
    const isPinnedCommentLine = isPinnedHead || inPinnedCommentBlock;

    // 跳过普通 Markdown 引用元信息行，但保留置顶首评（含跨行延续）用于诱导与红线审查
    if (trimmed.startsWith('>') && !isPinnedCommentLine) {
      return;
    }

    // 块外常规非引用非 Meta 行：终止上一块的后置 Meta 等待
    if (!inTextBlock && !isPinnedCommentLine) {
      pendingPostCard = null;
    }

    // 0. 全局阻断 FULL_VERSION_BAN 与无常模伪百分位（覆盖封面/标题/正文/标签/置顶首评）
    fullVersionBanWords.forEach((word) => {
      if (trimmed.includes(word)) {
        hits.push({ line: idx + 1, category: '完整版与导流红线词', word, text: trimmed });
      }
    });
    if (pseudoPctRegex) {
      const pctMatch = trimmed.match(pseudoPctRegex);
      if (pctMatch) {
        hits.push({ line: idx + 1, category: '无常模伪百分位话术', word: pctMatch[0], text: trimmed });
      }
    }

    // 1. 固定动作换解析诱导话术排查（覆盖图内文案、正文与置顶首评）
    IMAGE_INDUCE_PATTERNS.forEach(({ label, regex }) => {
      const m = trimmed.match(regex);
      if (m) {
        hits.push({ line: idx + 1, category: `诱导交换话术(${label})`, word: m[0], text: trimmed });
      }
    });

    // AI 悟道尾巴分层判定（覆盖正文与置顶首评）
    const hardEpiMatch = trimmed.match(HARD_EPIPHANY_TAIL_REGEX);
    if (hardEpiMatch) {
      hits.push({ line: idx + 1, category: 'AI悟道尾巴硬阻断', word: hardEpiMatch[0], text: trimmed });
    } else if (!isPinnedCommentLine) {
      const softEpiMatch = trimmed.match(SOFT_EPIPHANY_WARN_REGEX);
      if (softEpiMatch) {
        warnings.push({ line: idx + 1, category: 'WARN 口语过渡提示', word: softEpiMatch[0], text: trimmed });
      }
    }

    if (isPinnedCommentLine) {
      // 置顶首评补齐全量图版词表：医疗/封杀词、擦边治愈词、非白名单型恋人术语、打法3单号售卖（仅豁免封面伤口词）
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
      const badCommentTerms = findViolatingProductTerms(trimmed, whitelist);
      for (const term of badCommentTerms) {
        hits.push({ line: idx + 1, category: '书面产品术语(请译为口语外号)', word: term, text: trimmed });
      }
      checkSoloSellingForLines([{ line: idx + 1, text: trimmed }], activeCommentPlay || activeBlockPlay);
      return;
    }

    // 判断当前是否进入视觉主词区（封面/巨字/大词/主词），遇到 [标题] 仅本行是视觉行、下一行自动进入正文
    const isSingleTitleLine = /^【?标题/.test(trimmed) || /^\[标题\]/.test(trimmed);
    const isTagLine = /^#[^\s#]/.test(trimmed) || /^\[标签\]/.test(trimmed);
    if (isSingleTitleLine || isTagLine) {
      inVisualTitleZone = false;
      if (isSingleTitleLine) passedTitleLine = true;
    } else if (/^【?(封面|巨字|大词|主词|内页大词)/.test(trimmed) || /^\[(封面|巨字|大词|主词|内页大词)/.test(trimmed)) {
      inVisualTitleZone = true;
    } else if (/^【?(正文|标签|钩子|互动|说明|配图)/.test(trimmed) || /^\[(正文|标签|钩子|互动|说明|配图)/.test(trimmed)) {
      inVisualTitleZone = false;
    }

    if (inTextBlock && !isTagLine) {
      currentCardAllLines.push({ line: idx + 1, text: trimmed });
    }
    if (inTextBlock && !inVisualTitleZone && !isSingleTitleLine && !isTagLine && !trimmed.startsWith('[')) {
      currentCardBodyLines.push(trimmed);
    }

    // 2. 医疗临床词、擦边治愈词与商业封杀词（全文非注释行通用拦截，含 #标签 行）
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

    // 书面产品术语正则：仅对完整白名单词区间（及允许的虚词连接前缀）豁免
    const badTerms = findViolatingProductTerms(trimmed, whitelist);
    for (const term of badTerms) {
      hits.push({ line: idx + 1, category: '书面产品术语(请译为口语外号)', word: term, text: trimmed });
    }

    // 3. 伤口词黑名单（仅拦截封面/标题/大词区及标题前的前3行，允许问号结尾的轻共鸣钩子）
    const isVisualAnchorLine =
      isSingleTitleLine ||
      inVisualTitleZone ||
      (inTextBlock && !passedTitleLine && textBlockLineIndex <= 3 && !isTagLine) ||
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

  if (inTextBlock) {
    emitBodyPityWarnings();
    checkSoloSellingForLines(currentCardAllLines, activeBlockPlay);
  }
  return { pass: hits.length === 0, hits, warnings };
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
function checkCoverAndTitle({ coverLines = [], title = '', meta = '', testName = '', resultName = '', ssotResult = null }) {
  const issues = [];
  const advisories = [];

  if (title && title.length > 20) {
    issues.push(`[标题字数超标] 标题超长 (${title.length} 字，必须 <= 20 字): ${title}`);
  }

  // 完整版与导流禁词 + 无常模伪百分位 + 封面/标题“免费测”广告脸硬阻断
  const fullVersionBanWords = SD.FULL_VERSION_BAN || [];
  const pseudoPctRegex = SD.PSEUDO_PERCENTILE_REGEX;
  if (title && title.includes('免费测')) {
    issues.push(`[广告脸拦截] 标题命中“免费测”广告脸禁词: "${title}"`);
  }
  coverLines.forEach((l, idx) => {
    if (l.includes('免费测')) {
      issues.push(`[广告脸拦截] 封面第 ${idx + 1} 行命中“免费测”广告脸禁词: "${l}"`);
    }
  });
  fullVersionBanWords.forEach((bw) => {
    if (title && title.includes(bw)) {
      issues.push(`[完整版与导流违规] 标题命中禁词 "${bw}": "${title}"`);
    }
    coverLines.forEach((l, idx) => {
      if (l.includes(bw)) {
        issues.push(`[完整版与导流违规] 封面第 ${idx + 1} 行命中禁词 "${bw}": "${l}"`);
      }
    });
  });
  if (pseudoPctRegex) {
    const tPct = title && title.match(pseudoPctRegex);
    if (tPct) {
      issues.push(`[无常模伪百分位违规] 标题命中无常模伪百分位 "${tPct[0]}": "${title}"`);
    }
    coverLines.forEach((l, idx) => {
      const cPct = l.match(pseudoPctRegex);
      if (cPct) {
        issues.push(`[无常模伪百分位违规] 封面第 ${idx + 1} 行命中无常模伪百分位 "${cPct[0]}": "${l}"`);
      }
    });
  }

  // AI 悟道尾巴硬阻断（标题与封面，阻止 "测完才明白我是谁" 等在标题位漏放）
  if (title) {
    const tEpi = title.match(HARD_EPIPHANY_TAIL_REGEX);
    if (tEpi) {
      issues.push(`[AI悟道尾巴违规] 标题命中硬阻断悟道尾巴 "${tEpi[0]}": "${title}"`);
    }
  }
  coverLines.forEach((l, idx) => {
    const cEpi = l.match(HARD_EPIPHANY_TAIL_REGEX);
    if (cEpi) {
      issues.push(`[AI悟道尾巴违规] 封面第 ${idx + 1} 行命中硬阻断悟道尾巴 "${cEpi[0]}": "${l}"`);
    }
  });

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

  // 严禁考试得分词
  if (coverLines.some(l => /低于\d+分|考了\d+分|得分/.test(l))) {
    issues.push(`[封面违规词] 封面严禁出现考试得分词: [${coverLines.join(' / ')}]`);
  }

  // 封面 vs 标题复读双条件校验
  const overlap = checkTitleCoverOverlap({ coverLines, title, meta, testName, resultName, ssotResult });
  issues.push(...overlap.issues);
  advisories.push(...overlap.advisories);

  return {
    issues,
    advisories,
    pass: issues.length === 0,
  };
}

/**
 * 2. 正文硬门禁与人味分析（支持拉流/转化双轨分流、悟道分层与三连苦情排比提示）
 */
function checkBody({ bodyLines = [], coverLines = [], title = '', ssotResult = null, track = '', play = '', ruleVersion = 'v1', accountTrack = 'unknown' }) {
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

  // 完整版与导流禁词 + 无常模伪百分位（正文硬阻断）
  const fullVersionBanWords = SD.FULL_VERSION_BAN || [];
  const pseudoPctRegex = SD.PSEUDO_PERCENTILE_REGEX;
  bodyLines.forEach((line, idx) => {
    fullVersionBanWords.forEach((bw) => {
      if (line.includes(bw)) {
        issues.push(`[完整版与导流违规] 正文第 ${idx + 1} 行命中禁词 "${bw}": "${line}"`);
      }
    });
    if (pseudoPctRegex) {
      const mPct = line.match(pseudoPctRegex);
      if (mPct) {
        issues.push(`[无常模伪百分位违规] 正文第 ${idx + 1} 行命中无常模伪百分位 "${mPct[0]}": "${line}"`);
      }
    }
  });

  // AI 悟道尾巴分层判定（硬阻断 vs WARN 降级）
  bodyLines.forEach((line, idx) => {
    const hardEpi = line.match(HARD_EPIPHANY_TAIL_REGEX);
    if (hardEpi) {
      issues.push(`[AI悟道尾巴违规] 正文第 ${idx + 1} 行命中硬阻断悟道尾巴 "${hardEpi[0]}": "${line}"`);
    } else {
      const softEpi = line.match(SOFT_EPIPHANY_WARN_REGEX);
      if (softEpi) {
        advisories.push(`[WARN 口语过渡提示] 正文第 ${idx + 1} 行出现日常口语“${softEpi[0]}”，建议人工润色确认不带说教感: "${line}"`);
      }
    }
  });

  // 单篇三连苦情排比强警示（黄灯 WARN，不阻塞）
  const pityCheck = detectTripleSelfPity(bodyLines);
  if (pityCheck.hit) {
    advisories.push(`[WARN 三连苦情排比警示] ${pityCheck.reason}，建议压缩排比提升活人质感: "${pityCheck.lines.join(' / ')}"`);
  }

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

  // 第二人称说教句式排查（引号外他人对话原声除外；V2 放行合法观察者共鸣，仅拦截/提示机械说教命令句并区分老号/新号）
  const OBSERVER_SECOND_PERSON_REGEX = /(你是不是也?经常|你有没有发现|你是不是也|你越是.*越)/;
  const MECHANICAL_PREACHY_REGEX = /(你记住|劝你|你不必|你应该|你得明白|你别再|大家记住|你必须学会)/;
  bodyLines.forEach((line, idx) => {
    const isDialogueQuote = /[“"'].*你.*[”"']/.test(line);
    if (isDialogueQuote) return;
    if (ruleVersion === 'v2') {
      if (MECHANICAL_PREACHY_REGEX.test(line)) {
        const trackNote = accountTrack === 'new' ? '（新号轨请保持客观共鸣，避免长辈/说教口吻）' : '';
        advisories.push(`[说教语气提示] 第 ${idx + 1} 行疑似出现机械说教命令句: "${line}"，建议换为第一人称叙事或观察者共鸣${trackNote}`);
      } else if (SD.PREACHY_PATTERN && SD.PREACHY_PATTERN.test(line) && !OBSERVER_SECOND_PERSON_REGEX.test(line)) {
        advisories.push(`[说教语气提示] 第 ${idx + 1} 行疑似出现第二人称说教句式: "${line}"，建议换为第一人称叙事`);
      }
    } else if (SD.PREACHY_PATTERN && SD.PREACHY_PATTERN.test(line)) {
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

  // 双轨测试闭环分流：拉流轨（微切片/真机截屏）豁免强闭环；晒单直给允许标题/封面命中测试或结果锚点放行（防正文硬塞废话尾巴）
  const isPullTrack = track === '拉流' || play === '微切片' || play === '真机截屏';
  if (!isPullTrack) {
    const testLoopRegex = play === '晒单直给'
      ? /(测算|交付清单|清单|实验室|工作室|维度|道题|测出|测完|报告|指数|测试|自测|拿到.*卡片|得分|测评|截图|锁屏|卡片|底气|铠甲|图鉴|账单|雷达|人格|女王|复盘家|神明|蔷薇|黑莲花|观音)/
      : /(测出|测完|报告|指数|测试|自测|拿到.*卡片|得分|测评|截图|锁屏|卡片|底气|铠甲|大女主|黑莲花|六边形|结界|蔷薇|破茧|法相|西游)/;
    const hasBodyAnchor = bodyLines.some(l => testLoopRegex.test(l));
    const hasTitleOrCoverAnchor = play === '晒单直给' && (testLoopRegex.test(title || '') || coverLines.some(l => testLoopRegex.test(l)));
    if (!hasBodyAnchor && !hasTitleOrCoverAnchor) {
      issues.push(`[测试未自然出现] 转化轨正文全篇未见测试道具或交付锚点（测出/自测/测算/清单/卡片等），未形成测试闭环`);
    }
  }

  // 打法 3（晒单直给）身份保护：严禁单号自称“我”售卖（全覆盖封面/标题/正文）
  if (play === '晒单直给') {
    coverLines.forEach((line, idx) => {
      const soloHit = line.match(SOLO_SELLING_REGEX);
      if (soloHit) {
        issues.push(`[打法3单号售卖穿帮] 封面第 ${idx + 1} 行出现个人售卖口吻 "${soloHit[0]}"，请用纯粹玩家或分享者口吻: "${line}"`);
      }
    });
    if (title) {
      const soloTitle = title.match(SOLO_SELLING_REGEX);
      if (soloTitle) {
        issues.push(`[打法3单号售卖穿帮] 标题出现个人售卖口吻 "${soloTitle[0]}"，请用纯粹玩家或分享者口吻: "${title}"`);
      }
    }
    bodyLines.forEach((line, idx) => {
      const soloHit = line.match(SOLO_SELLING_REGEX);
      if (soloHit) {
        issues.push(`[打法3单号售卖穿帮] 正文第 ${idx + 1} 行出现个人售卖口吻 "${soloHit[0]}"，请用纯粹玩家或分享者口吻防穿帮: "${line}"`);
      }
    });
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
function checkTags(tags = [], profile = null, meta = '', ssotResult = null, options = {}) {
  const { ruleVersion = 'v1' } = options || {};
  const issues = [];
  if (ruleVersion === 'v2') {
    if (tags && tags.length > 0 && (tags.length < 5 || tags.length > 7)) {
      issues.push(`[标签数量违规] V2 标签数必须为 5~7 个 (现 ${tags.length} 个)`);
    }
  } else if (tags && tags.length > 0 && tags.length !== 5) {
    issues.push(`[标签数量违规] 标签数必须严格等于 5 个 (现 ${tags.length} 个)`);
  }
  if (profile) {
    if (tags && tags.length > 0 && profile.brandTag) {
      const allowedBrand = [profile.brandTag, `${profile.brandTag}测试`];
      if (!allowedBrand.includes(tags[0])) {
        issues.push(`[品牌词错误] 品牌标签为“${tags[0]}”，应为“${profile.brandTag}”`);
      }
    }
    const catList = Array.isArray(profile.categoryTags) && profile.categoryTags.length > 0
      ? profile.categoryTags
      : (profile.categoryTag ? [profile.categoryTag] : []);
    if (tags && tags.length > 1 && catList.length > 0) {
      if (!catList.includes(tags[1])) {
        issues.push(`[品类词错误] 品类标签为“${tags[1]}”，应为“${catList.join(' / ')}”`);
      }
    }
  }

  // 结果名核真校验（硬门禁，兼容西游多别名与真机截屏/答题预览双结果主词；V2 挂载=小工具且未指定结果=时放行位3场景词）
  const isV2MiniToolSceneTag = ruleVersion === 'v2' && /(?:^|[｜|])挂载=小工具(?:[｜|`\r\n]|$)/.test(meta || '') && !/结果=([^｜|]+)/.test(meta || '');
  if (!isV2MiniToolSceneTag && profile && profile.accents && profile.accents.length > 0) {
    let rName = '';
    if (meta) {
      const mResult = meta.match(/结果=([^｜|]+)/);
      if (mResult) rName = mResult[1].trim();
    }
    if (!rName && tags && tags.length > 2) {
      rName = tags[2].replace(/^#/, '').trim();
    }
    if (rName) {
      const matchedAccent = profile.accents.some(a => {
        const aClean = a.name.split('（')[0].split('(')[0].trim();
        return a.name === rName || a.name.includes(rName) || rName.includes(aClean)
          || (a.name.includes(`（${rName}）`)) || (a.name.includes(`(${rName})`));
      });
      const matchedSsot = ssotResult && (
        ssotResult.name === rName ||
        ssotResult.key === rName ||
        (Array.isArray(ssotResult.aliases) && ssotResult.aliases.some(al => al === rName || al.includes(rName) || rName.includes(al)))
      );
      if (!matchedAccent && !matchedSsot) {
        const validNames = profile.accents.map(a => a.name.split('（')[0].trim()).join(' / ');
        issues.push(`[结果名编造] 结果名“${rName}”在测试画像中不存在！合法真实结果为: ${validNames}`);
      }
    }
  }

  // 标签红线检查（确保第 4/5 位泛标签如 #完整版 / #98%匹配 / #抑郁 绝不漏网）
  const fullBanWords = SD.FULL_VERSION_BAN || [];
  const pseudoPctRegex = SD.PSEUDO_PERCENTILE_REGEX;
  const medAndBan = [...(SD.REDLINE_WORDS.医疗词 || []), ...(SD.REDLINE_WORDS.封杀词 || [])];
  (tags || []).forEach((tg) => {
    fullBanWords.forEach((bw) => {
      if (tg.includes(bw)) issues.push(`[标签导流违规] 标签 "${tg}" 命中禁词 "${bw}"`);
    });
    medAndBan.forEach((mw) => {
      if (tg.includes(mw)) issues.push(`[标签合规违规] 标签 "${tg}" 命中医疗/封杀词 "${mw}"`);
    });
    if (pseudoPctRegex) {
      const pMatch = tg.match(pseudoPctRegex);
      if (pMatch) issues.push(`[标签伪百分位违规] 标签 "${tg}" 命中无常模伪百分位 "${pMatch[0]}"`);
    }
    const epiMatch = tg.match(HARD_EPIPHANY_TAIL_REGEX);
    if (epiMatch) issues.push(`[标签悟道尾巴违规] 标签 "${tg}" 命中硬阻断词 "${epiMatch[0]}"`);
  });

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

  // 1. 检查测出/雷达指标提法：例如 测出共情97 / 疏离感98% / 主动破局力99.9 / 测出内核90+
  const regex = /(?:测出|指数|得分|分数)?\s*([\u4e00-\u9fa5a-zA-Z]{2,10})\s*[:：=为]?\s*(\d+(?:\.\d+)?\+?)[%％\+]?/g;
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
      const numScore = parseFloat(scoreStr);
      if (numScore !== foundSubject.val) {
        issues.push(`[SSOT雷达数值编造] 维度“${foundSubject.name}”真实得分为 ${foundSubject.val}，文案内编造写为 “${dim}${scoreStr}”`);
      }
    } else {
      const isPercentOrScore = matchedStr.includes('%') || matchedStr.includes('％') || matchedStr.includes('测出') || matchedStr.includes('指数') || matchedStr.includes('得分');
      const isTraitWord = ['内核', '边界', '松弛', '焦虑', '要强', '果敢', '坦诚', '共情', '悦己', '信任', '责任', '随和', '淡漠', '反叛', '孤独', '讨好', '钝感', '钝感力', '敏感', '敏感力', '嘴硬', '抗压', '防御', 'sens', 'ruminate', 'please', 'bound'].some(k => dim.toLowerCase().includes(k.toLowerCase()));

      const isXiyou = Boolean(ssotResult.raw?.loveContext);
      // 严禁双向 includes 导致 "职场100分" 误伤 "职场钝感屏蔽"：仅精确匹配或以完整西游维度结尾
      const isXiyouRadarDim = isXiyou && XIYOU_RADAR_DIMS.some(d => dim === d || dim.endsWith(d));
      const numScore = parseFloat(scoreStr);

      if (subjects.length > 0) {
        if (isPercentOrScore || isTraitWord) {
          const validNames = subjects.map(s => `${s.name}${s.val}`).join(' / ');
          issues.push(`[SSOT雷达指标编造] 发现编造维度 “${matchedStr}”，真实结果《${ssotResult.name}》雷达指标仅为: ${validNames}`);
        }
      } else if (isXiyouRadarDim) {
        // 西游 6 维正向雷达名动态映射区间为 [5.0, 99.5]
        if (Number.isNaN(numScore) || numScore < 5 || numScore > 99.5) {
          issues.push(`[SSOT雷达数值越界] 西游维度“${dim}”合法映射区间为 [5.0, 99.5]，文案内写为 “${matchedStr}”`);
        }
      } else {
        // 无雷达测试（如城市性格、部分无雷达测试）或非西游 6 维编造指标
        if (isPercentOrScore || isTraitWord) {
          issues.push(`[无雷达测试硬造数值] [SSOT雷达指标编造] 本测试《${ssotResult.name}》真源不含该雷达维度，文案中发现编造指标 “${matchedStr}”`);
        }
      }
    }
  }

  // 2. 检查金句 quote 引用（严格对齐 SSOT：支持 quote、antidoteList、content，以及西游 originalQuote/authoredQuote/loveContext）
  if (ssotResult.raw) {
    const validSources = [];
    if (ssotResult.raw.quote) validSources.push(ssotResult.raw.quote);
    if (ssotResult.raw.originalQuote) validSources.push(ssotResult.raw.originalQuote);
    if (ssotResult.raw.authoredQuote) validSources.push(ssotResult.raw.authoredQuote);
    if (ssotResult.raw.loveContext?.originalQuote) validSources.push(ssotResult.raw.loveContext.originalQuote);
    if (ssotResult.raw.loveContext?.authoredQuote) validSources.push(ssotResult.raw.loveContext.authoredQuote);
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
          const cleanSrc = String(src).replace(/[“”"'\s，。！？、]/g, '');
          return cleanSrc.includes(quoteSub) || quoteSub.includes(cleanSrc);
        });
        if (quoteSub.length >= 4 && !matched) {
          const fallbackRef = ssotResult.raw.quote || ssotResult.raw.originalQuote || ssotResult.raw.authoredQuote || '';
          issues.push(`[SSOT金句捏造] 引用金句 “${bm}” 未在真源中找到匹配，真源金句为: “${fallbackRef}”`);
        }
      }
    }
  }

  return { issues, pass: issues.length === 0 };
}

/**
 * 复合卡片单卡检查
 */
function checkCard({ bodyLines = [], coverLines = [], title = '', tags = [], meta = '', profile = null, ssotResult = null, pinnedComment = '', resultName = '', allResultsCount = 0, track = '', play = '', ruleVersion = 'v1', accountTrack = 'unknown' }) {
  let effectiveResultName = resultName;
  if (!effectiveResultName && meta) {
    const m = meta.match(/结果=([^｜|]+)/);
    if (m) effectiveResultName = m[1].trim();
  }
  if (!effectiveResultName && tags && tags.length > 2) {
    effectiveResultName = tags[2].replace(/^#/, '').trim();
  }

  const parsedTP = parseTrackAndPlay(meta);
  const effTrack = track || parsedTP.track;
  const effPlay = play || parsedTP.play;

  const ct = checkCoverAndTitle({ coverLines, title, meta, testName: profile?.test || '', resultName: effectiveResultName, ssotResult });
  const b = checkBody({ bodyLines, coverLines, title, ssotResult, track: effTrack, play: effPlay, ruleVersion, accountTrack });
  const t = checkTags(tags, profile, meta, ssotResult, { ruleVersion, track: effTrack, play: effPlay });
  const ssot = checkRadarAndSSOT({ card: { coverLines, title, bodyLines }, ssotResult, pinnedComment, resultName: effectiveResultName, allResultsCount });
  const c3a = check3AConsistency({ meta, play: effPlay, profile, resultName: effectiveResultName });
  const taboo = checkTestTabooWords({ coverLines, title, bodyLines, meta, testName: profile?.test || '' });

  // V2 转化轨三无硬门禁（仅基于外层曝光区 封面 + 标题，不以 #标签 充数；正文仅作辅助参考；视觉载体配对且切片非空可豁免）
  const brandingIssues = [];
  const branding = classifyCardBrandingSignals({
    coverLines,
    title,
    bodyLines,
    meta,
    profile,
    ssotResult,
    resultName: effectiveResultName,
    play: effPlay,
  });
  const isConversionTrack = effTrack === '转化' || ['晒单直给', '答题预览', '轻观点卡', 'Larus海报'].includes(effPlay);
  if (ruleVersion === 'v2' && isConversionTrack && branding.isThreeNo) {
    brandingIssues.push(`[V2 转化轨三无违规] 转化轨（打法=${effPlay || '未指定'}）封面/标题均未命中任何强/弱明牌信号，且无有效视觉载体配对豁免`);
  }

  // 置顶首评专项硬门禁（FULL_VERSION_BAN、伪百分位、硬悟道尾巴、打法3单号售卖）
  const commentIssues = [];
  if (pinnedComment) {
    (SD.FULL_VERSION_BAN || []).forEach((bw) => {
      if (pinnedComment.includes(bw)) {
        commentIssues.push(`[置顶首评导流违规] 置顶首评命中禁词 "${bw}": "${pinnedComment}"`);
      }
    });
    if (SD.PSEUDO_PERCENTILE_REGEX) {
      const mPct = pinnedComment.match(SD.PSEUDO_PERCENTILE_REGEX);
      if (mPct) {
        commentIssues.push(`[置顶首评伪百分位违规] 置顶首评命中无常模伪百分位 "${mPct[0]}": "${pinnedComment}"`);
      }
    }
    const epiComment = pinnedComment.match(HARD_EPIPHANY_TAIL_REGEX);
    if (epiComment) {
      commentIssues.push(`[置顶首评悟道违规] 置顶首评命中硬阻断悟道尾巴 "${epiComment[0]}": "${pinnedComment}"`);
    }
    if (effPlay === '晒单直给') {
      const soloComment = pinnedComment.match(SOLO_SELLING_REGEX);
      if (soloComment) {
        commentIssues.push(`[置顶首评单号售卖穿帮] 打法3置顶首评出现个人售卖口吻 "${soloComment[0]}": "${pinnedComment}"`);
      }
    }
    // V2 拉流轨首评互动梯子检查（过短或无互动指向给 WARN，不阻断）
    const isPullComment = effTrack === '拉流' || effPlay === '微切片' || effPlay === '真机截屏';
    if (ruleVersion === 'v2' && isPullComment) {
      const trimmedComment = pinnedComment.trim();
      const hasInteractiveLadder = /(还是|选|哪个|站|举手|有吗|是不是|一样|同款|蹲|谁|救命|笑死|离谱|到底|算了|反手|我先|[？?])/.test(trimmedComment);
      if (trimmedComment.length < 6 || !hasInteractiveLadder) {
        b.advisories.push(`[WARN 拉流首评互动不足] 拉流轨置顶首评建议包含站队接梗、反向补刀或选项投票互动梯子，避免空洞水评: "${trimmedComment}"`);
      }
    }
  }

  const hardIssues = [...ct.issues, ...b.issues, ...t.issues, ...ssot.issues, ...c3a.issues, ...commentIssues, ...brandingIssues];
  const advisories = [...ct.advisories, ...b.advisories, ...c3a.advisories, ...taboo.advisories];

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

  // 4. 金句收束（优先校验是否来自 SSOT quote / originalQuote / authoredQuote / antidoteList / content）
  if (ssotResult?.raw) {
    const validQuotes = [
      ssotResult.raw.quote,
      ssotResult.raw.originalQuote,
      ssotResult.raw.authoredQuote,
      ssotResult.raw.loveContext?.originalQuote,
      ssotResult.raw.loveContext?.authoredQuote,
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
function checkBatchCircuitBreakers(cardList = [], options = {}) {
  const { ruleVersion = 'v1', accountName = '' } = options || {};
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

  // ── 硬检查 2 & ⑥：复用跨界半判断护栏共用接缝（连续 3 篇骨架同构 + 末行反问占比 + “你敢”拦截 + 元数据完整性） ──
  const hasAnyMeta = cardList.some((c) => typeof c.meta === 'string' ? c.meta.trim().length > 0 : Boolean(c.meta));
  const semiRes = SemiJudge.evaluateSemiJudgeBatch(cardList, { requireMeta: hasAnyMeta });
  const skeletons = semiRes.skeletons;
  semiRes.hardIssues.forEach((msg) => hardIssues.push(msg));
  (semiRes.warnings || []).forEach((w) => styleAdvisories.push(w));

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

  // ④ 金句插入与看金句顿悟排查（使用统一硬悟道正则）
  let quoteCount = 0;
  const epiphanyBannedRegex = HARD_EPIPHANY_TAIL_REGEX;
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

  // ⑥ 反问句统计（由共用接缝计算并输出）
  const lastLineQuestionCount = semiRes.question.lastLineCount;
  const totalQuestionCount = semiRes.question.totalCount;
  const maxLastLineQuestion = semiRes.question.maxAllowed;
  const questionPass = semiRes.question.pass;

  // ⑦ V2 标题 A / B 双尺拆解（废除 B < 50% 硬熔断，改为 A 分账号上限 WARN + A=0 WARN + B 代理分布汇报）
  const literalTitleCount = cardList.filter(c => isLiteralTestTitle(c.title)).length;
  const directTitleCount = cardList.filter(c => isDirectTitle(c.title)).length;
  const minDirectRequired = Math.ceil(total * 0.5);
  const literalLimitInfo = resolveLiteralTitleLimit(accountName);
  const literalRatio = total > 0 ? literalTitleCount / total : 0;
  const directRatio = total > 0 ? directTitleCount / total : 0;
  const literalPct = Math.round(literalRatio * 100);
  const directPct = Math.round(directRatio * 100);
  const titleDistLine = `[标题分布] 词面直白(A): ${literalTitleCount}/${total} (${literalPct}%) | 广义直白(B代理含场景词): ${directTitleCount}/${total} (${directPct}%)`;
  let directTitlePass = true;
  if (ruleVersion === 'v2' && total > 0) {
    styleAdvisories.push(titleDistLine);
    if (literalTitleCount === 0) {
      styleAdvisories.push('[WARN 缺乏明牌测试锚点] 全批词面直白标题(A)为 0 篇，建议补充含“测测/自测/测试/图鉴”等明牌锚点的标题');
    } else if (literalRatio > literalLimitInfo.limit) {
      const limitPct = Math.round(literalLimitInfo.limit * 100);
      const unknownNote = literalLimitInfo.isUnknown ? '（未识别账号默认上限 50%）' : '';
      styleAdvisories.push(`[WARN 词面直白标题(A)超上限] 账号“${literalLimitInfo.label}”词面直白(A)占比 ${literalPct}% > ${limitPct}%${unknownNote}，建议压低明牌测试词密度（不熔断）`);
    }
    if (total >= 4 && directTitleCount < minDirectRequired) {
      styleAdvisories.push(`[WARN 广义直白标题(B代理)偏低] 全批 ${total} 篇中广义直白(B代理)仅 ${directTitleCount} 篇 (${directPct}% < 50%)，建议人工对照领格表复核明牌标注`);
    }
  }

  // ⑧ V2 拉流轨三无统计与限量 WARN（一般号 <= 2 篇、微光 <= 1 篇，超限列出具体 cardId）
  const pullThreeNoCardIds = [];
  const pullThreeNoLimit = /微光/.test(String(accountName || '')) ? 1 : 2;
  if (ruleVersion === 'v2' && total > 0) {
    cardList.forEach((c) => {
      const { track, play } = parseTrackAndPlay(c.meta || '');
      const isPullTrack = track === '拉流' || ['微切片', '真机截屏'].includes(play);
      if (!isPullTrack) return;
      const bSignal = classifyCardBrandingSignals({
        coverLines: c.coverLines,
        title: c.title,
        bodyLines: c.bodyLines,
        meta: c.meta,
        ssotResult: c.ssotResult,
        play,
      });
      if (bSignal.isThreeNo) {
        const mId = String(c.meta || '').match(/(?:^|[｜|])cardId=([^｜|`\r\n]+)/);
        pullThreeNoCardIds.push(mId ? mId[1].trim() : `卡${c.cardNum}`);
      }
    });
    if (pullThreeNoCardIds.length > pullThreeNoLimit) {
      styleAdvisories.push(`[WARN 拉流三无超限] 账号“${accountName || '未知账号'}”拉流轨三无共 ${pullThreeNoCardIds.length} 篇（超过上限 ${pullThreeNoLimit} 篇），涉及 cardId: [${pullThreeNoCardIds.join(', ')}]`);
    }
  }

  // ── 降级参考指标统计（仅看板展示，不阻塞） ──
  const hezheCards = cardList.filter(c => c.bodyLines && c.bodyLines.some(l => l.includes('合着')));
  const cechuHeadCards = cardList.filter(c => c.bodyLines && c.bodyLines.length > 0 && /^测出/.test(c.bodyLines[0].trim()));
  const tauntingCards = cardList.filter(c => c.bodyLines && c.bodyLines.some(l => l.includes('你敢')));
  const youCards = cardList.filter(c => c.bodyLines && c.bodyLines.some(l => l.includes('你呢')));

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
      literalTitleCount,
      directTitleCount,
      titleDistLine,
      pullThreeNoCount: pullThreeNoCardIds.length,
      pullThreeNoCardIds,
      pullThreeNoLimit,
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
        literalTitle: { count: literalTitleCount, total, ratio: literalRatio, limit: literalLimitInfo.limit, accountLabel: literalLimitInfo.label, isUnknownAccount: literalLimitInfo.isUnknown },
        directTitle: { count: directTitleCount, total, minRequired: minDirectRequired, ratio: directRatio, pass: directTitlePass, enabled: ruleVersion === 'v2' && total >= 4 },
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

  // 优先校验 --rules 参数合法性（非法值立即 exit 1）
  try {
    resolveRuleVersion(argv, '');
  } catch (err) {
    console.error(`❌ ${err.message}`);
    process.exit(1);
  }

  if (!FILE) {
    console.error('用法: node "…/refine-notes.js" --file <文件路径> [--rules v1|v2] [--fix] [--image-words]');
    process.exit(1);
  }

  const filePath = path.resolve(FILE);
  if (!fs.existsSync(filePath)) {
    console.error(`❌ 文件不存在: ${filePath}`);
    process.exit(1);
  }

  let content = fs.readFileSync(filePath, 'utf8');
  const { ruleVersion, source: ruleSource } = resolveRuleVersion(argv, content);
  const { accountName, accountTrack } = resolveAccountTrack(argv, content);

  // 图片版轻量词表扫描开关：仅查伤口词黑名单、医疗/封杀词、FULL_VERSION_BAN、伪百分位与硬悟道尾巴，不走文字版字数与行数门禁
  if (IMAGE_WORDS_MODE) {
    const rootDir = SD.findRoot(filePath);
    console.log(`\n🔍 图文轻量词表检查: ${path.basename(filePath)} [规则版本: ${ruleVersion}] (来源: ${ruleSource})`);
    const imgResult = checkImageWords(content, rootDir);
    // 补充检查全批问句收尾占比 (<= 1/4) 与答题预览/真机截屏单结果剧透预警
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
        if (/(?:模式=图模式二|打法=真机截屏|打法=答题预览)/.test(b) && /(?:选完我是|测完我是|果然是)/.test(bodyText) && !/(?:横跳|还是|之间)/.test(bodyText)) {
          m2SpoilerWarnings.push(`第 ${cIdx + 1} 篇（真机截屏/答题预览）疑似剧透单一结果: ${bodyText}`);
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
      console.warn('⚠️  [黄灯 Warning] 剧透预警（建议改为双结果站队）：');
      m2SpoilerWarnings.forEach((w) => console.warn(`   - ${w}`));
    }
    if (imgResult.warnings && imgResult.warnings.length > 0) {
      console.warn(`⚠️  [黄灯 Warning] 风格与润色提示 (${imgResult.warnings.length} 处，不阻断)：`);
      imgResult.warnings.forEach((w) => {
        console.warn(`   - 第 ${w.line} 行 [${w.category}]「${w.word}」 -> ${w.text}`);
      });
    }
    if (!imgResult.pass) {
      console.error(`❌ 命中 ${imgResult.hits.length} 处图文禁忌词：`);
      imgResult.hits.forEach((h) => {
        console.error(`   - 第 ${h.line} 行 [${h.category}]「${h.word}」 -> ${h.text}`);
      });
      process.exit(1);
    }
    console.log(`🎉 图文轻量词表检查通过（0 命中红线词/完整版导流/伪百分位/硬悟道/伤口词）！\n`);
    process.exit(0);
  }

  console.log(`\n🔍 开始全面合规与真实性审查: ${path.basename(filePath)} [规则版本: ${ruleVersion}] (来源: ${ruleSource}${accountName ? `, 账号: ${accountName}[${accountTrack}]` : ''}, 模式: ${AUTO_FIX ? '自愈修复+核验' : '仅核验'})`);

  // 1. 红线词排查（产品词、医疗临床词、商业套路封杀词、完整版导流词、发布代码）
  const REDLINE = [
    ...SD.REDLINE_WORDS.产品词,
    ...SD.REDLINE_WORDS.测试术语,
    ...SD.REDLINE_WORDS.医疗词,
    ...SD.REDLINE_WORDS.封杀词,
    ...(SD.FULL_VERSION_BAN || []),
  ];

  let redlineHits = [];
  const linesAll = content.split(/\r?\n/);
  let inCliPinnedBlock = false;
  linesAll.forEach((l, idx) => {
    const trimmed = l.trim();
    const isMarkdownHeading = /^#{1,6}(?:\s|$)/.test(trimmed);
    const isMetaLine = /^`[^`]*cardId=[^`]*`$/.test(trimmed);
    if (isMetaLine || isMarkdownHeading || !trimmed) {
      inCliPinnedBlock = false;
      return;
    }
    const isPinnedHead = /^>\s*\*{0,2}(?:置顶首评|首评)\*{0,2}[：:]/.test(trimmed) || /^\[首评\]|^首评[：:]/.test(trimmed);
    if (isPinnedHead) {
      inCliPinnedBlock = trimmed.startsWith('>');
    } else if (inCliPinnedBlock && trimmed.startsWith('>')) {
      // 多行置顶首评引用延续
    } else {
      inCliPinnedBlock = false;
    }
    const isPinnedComment = isPinnedHead || inCliPinnedBlock;
    if (trimmed.startsWith('>') && !isPinnedComment) return;
    REDLINE.forEach(word => {
      if (trimmed.includes(word)) {
        redlineHits.push({ line: idx + 1, word, text: trimmed });
      }
    });
    // CDP 自动发帖代码排查（硬门禁）
    if (/puppeteer|playwright|browser_publish|page\.goto.*publish|xhs_publish/.test(trimmed)) {
      redlineHits.push({ line: idx + 1, word: '自动发布CDP代码', text: trimmed });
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
      if (meta.includes('西游') || meta.toLowerCase().includes('xiyou')) {
        for (const [tName, prof] of profilesMap.entries()) {
          if (tName.includes('西游')) return prof;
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
        const catList = Array.isArray(prof.categoryTags) ? prof.categoryTags : [prof.categoryTag];
        if (tags.includes(prof.brandTag) || catList.some((c) => c && tags.includes(c))) return prof;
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
    const mNext = next.match(/^\s*`([^`]*(?:结果|cardId)=[^`]*)`/);
    const mPrev = prev.match(/`([^`]*(?:结果|cardId)=[^`]*)`\s*$/);
    if (mNext) meta = mNext[1];
    else if (mPrev) meta = mPrev[1];

    // 提取置顶首评（兼容加粗/非加粗、单行与多行 > 引用块，以及卡内 [首评]/首评：）
    let pinnedComment = '';
    const nextLines = next.split(/\r?\n/);
    const pinnedParts = [];
    let inPinnedBlock = false;
    for (const nl of nextLines) {
      const nt = nl.trim();
      const mHead = nt.match(/^>?\s*\*{0,2}(?:置顶首评|首评)\*{0,2}[：:]\s*(.*)$/);
      if (mHead) {
        inPinnedBlock = true;
        const rest = mHead[1].trim().replace(/^`+|`+$/g, '').trim();
        if (rest) pinnedParts.push(rest);
        continue;
      }
      if (inPinnedBlock) {
        if (nt.startsWith('>')) {
          const cont = nt.replace(/^>\s*/, '').trim().replace(/^`+|`+$/g, '').trim();
          if (cont) pinnedParts.push(cont);
          continue;
        }
        break;
      }
    }
    if (pinnedParts.length > 0) pinnedComment = pinnedParts.join('\n');

    const lines = rawBody.split('\n').map(l => l.trim()).filter(Boolean);
    let newLines = [];
    let inBody = false;
    let inInternalPinned = false;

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
        inInternalPinned = false;
        tagLine = line;
        newLines.push(line);
        continue;
      }

      if (line.startsWith('[标签]')) {
        inBody = false;
        inInternalPinned = false;
        tagLine = line.replace('[标签]', '').trim();
        newLines.push(line);
        continue;
      }

      if (line.startsWith('[正文]')) {
        inBody = true;
        inInternalPinned = false;
        newLines.push(line);
        continue;
      }

      if (line.startsWith('[首评]') || line.startsWith('首评：') || line.startsWith('首评:')) {
        inBody = false;
        inInternalPinned = true;
        const inlineComment = line.replace(/^\[首评\]|^首评[：:]/, '').trim();
        if (inlineComment) {
          pinnedComment = pinnedComment ? `${pinnedComment}\n${inlineComment}` : inlineComment;
        }
        newLines.push(line);
        continue;
      }

      if (line.startsWith('[自检]') || line.startsWith('自检：') || line.startsWith('自检:')) {
        inBody = false;
        inInternalPinned = false;
        newLines.push(line);
        continue;
      }

      if (line.startsWith('[标题]')) {
        inBody = true;
        inInternalPinned = false;
        titleStr = line.replace('[标题]', '').trim();
        fixedTitle = titleStr;
        if (fixedTitle.length > 20 && AUTO_FIX) {
          // 标题超长绝不粗暴截字，仅打出建议日志由作者人工精简，保护语义完整
          fixLogs.push(`[WARN 卡 ${cardCount}] 标题超长 (${fixedTitle.length} 字 > 20 字)，已保留原句，建议人工精简: "${titleStr}"`);
        }
        newLines.push(`[标题]${fixedTitle}`);
        continue;
      }

      if (inInternalPinned) {
        pinnedComment = pinnedComment ? `${pinnedComment}\n${line}` : line;
        newLines.push(line);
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

    // 匹配真实 SSOT 结果（兼容西游多别名 aliases 与 key）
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
        const aliasHit = Array.isArray(r.aliases) && r.aliases.some(al => al === rName || al === cleanRName || al.includes(cleanRName) || cleanRName.includes(al));
        return r.name === rName || r.key === rName || rClean === cleanRName || rClean.includes(cleanRName) || cleanRName.includes(rClean) || r.name.includes(rName) || rName.includes(r.name) || aliasHit;
      });
    }
    if (!ssotResult && meta && allResults.length > 0) {
      const mCardId = meta.match(/cardId=([a-zA-Z0-9]+)/);
      if (mCardId) {
        const cIdPrefix = mCardId[1].split('_')[0]; // e.g. r1, r2, r5
        ssotResult = allResults.find(r => r.id === cIdPrefix || `r${r.idx}` === cIdPrefix);
      }
    }

    const { track, play } = parseTrackAndPlay(meta, prev + '\n' + next);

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
      track,
      play,
      ruleVersion,
      accountTrack,
    });

    // 计算正文去标点实算字数
    const actualChars = countBodyCharsNoPunctuation(bodyLines);

    // 新双轨打法篇幅硬上限（V1 保持不变；V2 P0b 按打法分层）
    if (ruleVersion === 'v2') {
      if (play === '微切片' && actualChars > 60) {
        hardFormatIssues.push({
          card: cardCount,
          text: `[双轨篇幅越界] V2 打法=微切片 正文去标点实算 ${actualChars} 字，超过上限 60 字！`
        });
      } else if (play === '晒单直给' && actualChars > 100) {
        hardFormatIssues.push({
          card: cardCount,
          text: `[双轨篇幅越界] V2 打法=晒单直给 正文去标点实算 ${actualChars} 字，超过上限 100 字（3A建议20~70字，3C允许60~100字）！`
        });
      } else if (play === '晒单直给' && actualChars > 70) {
        allAdvisories.push({
          card: cardCount,
          text: `[WARN 篇幅提示] V2 打法=晒单直给 正文去标点实算 ${actualChars} 字，若为 3A 晒单建议压到 70 字内，3C 痛点直出合法（60~100字）`
        });
      } else if (['答题预览', '轻观点卡'].includes(play) && actualChars > 120) {
        hardFormatIssues.push({
          card: cardCount,
          text: `[双轨篇幅越界] V2 打法=${play} 正文去标点实算 ${actualChars} 字，超过上限 120 字（V2 规范 60~120 字）！`
        });
      } else if (['答题预览', '轻观点卡'].includes(play) && actualChars < 60) {
        allAdvisories.push({
          card: cardCount,
          text: `[WARN 信息量不足] V2 打法=${play} 正文去标点实算 ${actualChars} 字，低于 60 字（建议 60~120 字）`
        });
      } else if (['真机截屏', 'Larus海报'].includes(play) && actualChars > 60) {
        allAdvisories.push({
          card: cardCount,
          text: `[WARN 篇幅提示] V2 打法=${play} 正文去标点实算 ${actualChars} 字，建议控制在 15~60 字内`
        });
      }
    } else if (play === '微切片' && actualChars > 60) {
      hardFormatIssues.push({
        card: cardCount,
        text: `[双轨篇幅越界] 打法=微切片 正文去标点实算 ${actualChars} 字，超过上限 60 字！`
      });
    } else if (play === '晒单直给' && actualChars > 80) {
      hardFormatIssues.push({
        card: cardCount,
        text: `[双轨篇幅越界] 打法=晒单直给 正文去标点实算 ${actualChars} 字，超过上限 80 字（3A建议35~70字，3C≤80字）！`
      });
    } else if (play === '晒单直给' && actualChars > 70) {
      allAdvisories.push({
        card: cardCount,
        text: `[WARN 篇幅提示] 打法=晒单直给 正文去标点实算 ${actualChars} 字，若为 3A 晒单建议压到 70 字内（不编小故事）`
      });
    } else if (['真机截屏', '答题预览', '轻观点卡', 'Larus海报'].includes(play) && actualChars > 60) {
      allAdvisories.push({
        card: cardCount,
        text: `[WARN 篇幅提示] 打法=${play} 正文去标点实算 ${actualChars} 字，建议控制在 15~60 字内`
      });
    }

    // 真机截屏 / 答题预览单结果剧透预警
    if (['真机截屏', '答题预览'].includes(play)) {
      const bodyStr = bodyLines.join(' ');
      if (/(?:选完我是|测完我是|测出来|测出|果然是)/.test(bodyStr) && !/(?:横跳|还是|之间)/.test(bodyStr)) {
        allAdvisories.push({
          card: cardCount,
          text: `[WARN 剧透预警] 打法=${play} 疑似剧透单一结果，建议改为双结果站队提问`
        });
      }
    }

    // 晒单直给时间剧本预警（不阻断，仅提醒勿编时间事件小故事）
    if (play === '晒单直给') {
      const bodyStr = bodyLines.join(' ');
      const timeHit = bodyStr.match(/(?:昨晚|前天|上周|刚才|昨天|周[一二三四五六日天]|今天早上|刚刚)/);
      if (timeHit) {
        allAdvisories.push({
          card: cardCount,
          text: `[WARN 疑编时间剧本] 打法=晒单直给 出现时间词 "${timeHit[0]}"，请核查是否误写成时间事件小故事（3A 建议写跨场景普遍状态）`
        });
      }
    }

    // 查找写手自检行（不再强制要求；若写手附带自检行则仅作一致核对或 1~2 字自愈）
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

    // 自检行三档判定（仅在存在自检行时执行）
    if (claimedTarget) {
      const claimedChars = claimedTarget.claimedChars;
      const diff = Math.abs(claimedChars - actualChars);
      if (diff === 0) {
        auditCountLogs.push(`[卡 ${cardCount}] 字数自检吻合: 实算 ${actualChars} 字 (自称 ${claimedChars} 字)`);
      } else if (diff <= 2) {
        const oldStr = claimedTarget.match[0];
        const newStr = `${claimedTarget.match[1]}${actualChars}${claimedTarget.match[3]}`;
        refinedParts[claimedTarget.partIndex] = refinedParts[claimedTarget.partIndex].replace(oldStr, newStr);
        hasAutoHealed = true;
        const healLog = `[卡 ${cardCount}] 自愈通过（自称 ${claimedChars} → 实算 ${actualChars}）`;
        auditCountLogs.push(healLog);
        fixLogs.push(healLog);
      } else {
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

  // 批次称谓视角撞车预警（>=4 篇时，单一人物称谓占比 > 50% 且 >= 3 篇则提示）
  if (validCards.length >= 4) {
    const roleWords = ['闺蜜', '同事', '老板', '领导', '对象', '我妈', '我爸'];
    for (const rw of roleWords) {
      const cnt = validCards.filter(c => `${c.title} ${c.bodyLines.join(' ')}`.includes(rw)).length;
      if (cnt >= 3 && cnt > validCards.length * 0.5) {
        allAdvisories.push({
          card: '全批',
          text: `[WARN 视角撞车] 人物称谓 "${rw}" 在 ${validCards.length} 篇中出现 ${cnt} 篇（超过 50%），建议按领格分配表错开视角`
        });
      }
    }
  }

  // 小工具挂载配额与标签剧透预警
  const toolCards = validCards.filter(c => /(?:^|[｜|])挂载=小工具(?:[｜|`\r\n]|$)/.test(c.meta || ''));
  if (toolCards.length > 2) {
    allAdvisories.push({
      card: '全批',
      text: `[WARN 小工具超限] 全批挂载=小工具 共 ${toolCards.length} 篇，超过每批 ≤2 篇上限`
    });
  }
  toolCards.forEach(c => {
    const rName = c.ssotResult && c.ssotResult.name ? c.ssotResult.name.trim() : '';
    if (rName && (c.tags || []).some(t => t.replace(/^#/, '').includes(rName))) {
      allAdvisories.push({
        card: c.cardNum,
        text: `[WARN 小工具标签剧透] 挂载=小工具 建议标签位3改用场景词，避免剧透结果名 "${rName}"`
      });
    }
  });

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

  const formatOnlyIssues = hardFormatIssues.filter(i => !i.text.includes('SSOT') && !i.text.includes('结果名编造') && !i.text.includes('双轨篇幅越界') && !i.text.includes('字数谎报') && !i.text.includes('做作假文艺违规') && !i.text.includes('模板例句抄袭违规'));
  if (formatOnlyIssues.length > 0) {
    console.log(`❌ 3. 版式、标签与双轨合规模板硬门禁违规 (${formatOnlyIssues.length} 处):`);
    formatOnlyIssues.forEach(i => console.log(`   · [卡 ${i.card}] ${i.text}`));
  } else {
    console.log(`✅ 3. 版式、标签与双轨合规模板硬门禁：全部达标（封面 2~3 行 ≤16 字、标题 ≤20 字、${ruleVersion === 'v2' ? '标签 5~7 个' : '标签恰好 5 个'}、无伪百分位/完整版导流/硬悟道）`);
  }

  // 批次去同构体检
  const batchResult = checkBatchCircuitBreakers(validCards, { ruleVersion, accountName });
  if (batchResult.hardIssues.length > 0) {
    console.log(`❌ 4. 批次去同构硬门禁违规 (${batchResult.hardIssues.length} 处):`);
    batchResult.hardIssues.forEach(iss => console.log(`   · ${iss}`));
  } else {
    console.log(`✅ 4. 批次去同构硬门禁：全部通过（标题公式/报幕轮换/今昔对比/金句可选项/收尾多元/原声对话与事件不跨篇复用）`);
  }

  // 双轨篇幅实算与自检硬门禁
  const countIssues = hardFormatIssues.filter(i => i.text.includes('双轨篇幅越界') || i.text.includes('字数谎报'));
  if (countIssues.length > 0) {
    console.log(`❌ 5. 双轨篇幅实算硬门禁违规 (${countIssues.length} 处):`);
    countIssues.forEach(i => console.log(`   · [卡 ${i.card}] ${i.text}`));
  } else {
    console.log(`✅ 5. 双轨篇幅实算门禁：全部通过（${ruleVersion === 'v2' ? '微切片 ≤60 / 3A 20~70 / 3C 60~100 / 答题预览&轻观点卡 60~120' : '微切片 ≤60 字 / 晒单直给 ≤80 字'}，去标点严格实算）`);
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
  if (ruleVersion === 'v2') {
    const dtGate = gates.directTitle || {};
    const dtRatio = Math.round(((s.directTitleCount || 0) / totalC) * 100);
    const ltRatio = Math.round(((s.literalTitleCount || 0) / totalC) * 100);
    const dtThreshold = totalC >= 4 ? `>= 50% (B代理参考)` : '批次>=4篇参考';
    console.log(` V2 直白型标题占比      | A:${s.literalTitleCount || 0}/${totalC}(${ltRatio}%) B:${s.directTitleCount || 0}/${totalC}(${dtRatio}%)`.padEnd(34) + `| ${dtThreshold}`.padEnd(25) + `| ${dtGate.pass !== false ? '✅ PASS' : '❌ FAIL'}`);
  }
  console.log(`------------------------------------------------------------------------------------------------------`);
  if (ruleVersion === 'v2' && s.titleDistLine) {
    console.log(s.titleDistLine);
  }
  (batchResult.styleAdvisories || []).filter(a => a.includes('[WARN')).forEach(w => {
    allAdvisories.push({ card: '全批', text: w });
  });

  // 风格灵感看板（非阻塞建议）
  console.log(`\n💡 写作灵感与网感参考看板 (非阻塞建议，仅供写手参考):`);
  console.log(`   · 全批热梗覆盖度: ${batchResult.stats.memeVarietyCount || 0} 种 (${(batchResult.stats.matchedMemes || []).slice(0, 8).join('/') || '无'})`);
  console.log(`   · “合着”口语词出现篇数: ${batchResult.stats.hezheCount || 0} 篇`);
  console.log(`   · “测出”首行破题篇数: ${batchResult.stats.cechuHeadCount || 0} 篇`);
  console.log(`   · 挑衅质问句“你敢”篇数: ${batchResult.stats.tauntingCount || 0} 篇`);
  console.log(`   · 骨架结构模式概览: [${(batchResult.stats.skeletons || []).join(', ')}]`);

  const warnHits = allAdvisories.filter(a => a.text.includes('[WARN') || a.text.includes('收尾高危动作提示'));
  if (warnHits.length > 0) {
    console.log(`\n⚠️  [黄灯 Warning] 非阻塞人工润色警示 (共 ${warnHits.length} 处，不熔断 exit 0):`);
    warnHits.forEach(h => console.log(`   · [卡 ${h.card}] ${h.text}`));
  }

  if (auditCountLogs.length > 0) {
    console.log(`\n📏 正文字数去标点实算与自检状态 (共 ${auditCountLogs.length} 处):`);
    auditCountLogs.forEach(log => console.log(`   · ${log}`));
  }

  const nonWarnAdvisories = allAdvisories.filter(a => !a.text.includes('[WARN') && !a.text.includes('收尾高危动作提示'));
  if (nonWarnAdvisories.length > 0) {
    console.log(`\n💡 正文细节优化灵感建议 (共 ${nonWarnAdvisories.length} 条，不阻断发帖):`);
    nonWarnAdvisories.slice(0, 6).forEach(a => console.log(`   · [卡 ${a.card}] ${a.text}`));
    if (nonWarnAdvisories.length > 6) {
      console.log(`   ... 其余 ${nonWarnAdvisories.length - 6} 条灵感建议已折叠`);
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
  XIYOU_RADAR_DIMS,
  HARD_EPIPHANY_TAIL_REGEX,
  SOFT_EPIPHANY_WARN_REGEX,
  parseTrackAndPlay,
  resolveRuleVersion,
  resolveAccountTrack,
  resolveLiteralTitleLimit,
  isLiteralTestTitle,
  isDirectTitle,
  classifyCardBrandingSignals,
  checkTitleCoverOverlap,
  check3AConsistency,
  checkTestTabooWords,
  detectTripleSelfPity,
  checkImageWords,
  runCli,
};
