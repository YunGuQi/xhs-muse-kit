/**
 * 《西游人格生存图鉴》单一真源数据（仅限服务端与引擎使用，严禁在 'use client' 组件中引入）
 */

export const XIYOU_TEST_ID = 'xiyou';

export type XiyouBranchMode = 'love' | 'work';

/**
 * 10,000 次蒙特卡洛实测常模参数（将在仿真校准后锁定最终均值与标准差）
 * 维度顺序：[F_R, C_D, H_E, O_S, Fric, Shield]
 */
export const XIYOU_WORK_NORM = {
  mu: [-0.427, -4.366, -1.846, -1.526, 1.743, 9.274] as readonly [number, number, number, number, number, number],
  sigma: [7.067, 6.952, 6.816, 6.601, 5.281, 5.717] as readonly [number, number, number, number, number, number],
};

export const XIYOU_LOVE_NORM = {
  mu: [-1.043, -2.477, -1.922, 2.25, 1.752, 9.432] as readonly [number, number, number, number, number, number],
  sigma: [7.076, 7.317, 7.182, 6.873, 5.865, 6.537] as readonly [number, number, number, number, number, number],
};

// 兼容旧版引用的默认常模别名
export const XIYOU_NORM_PARAMS = XIYOU_WORK_NORM;

export interface XiyouOption {
  id: string;
  text: string;
  scores: {
    F_R: number;
    C_D: number;
    H_E: number;
    O_S: number;
    Fric: number;
    Shield: number;
  };
}

export interface XiyouQuestion {
  id: string;
  order: number;
  text: string;
  options: XiyouOption[];
}

export interface XiyouMatchRef {
  key: string;
  name: string;
  brief: string;
  script: string;
}

/**
 * 双分支场景化文案结构（职场工位面 / 恋爱情感面）
 */
export interface XiyouBranchContext {
  title: string;
  tags: string[];
  originalQuote: string;
  authoredQuote: string;
  rarityLabel: string;
  // 前 30% 免费导语与试读锦囊
  introAnalysis: string;
  spoilerTeaser: string;
  previewTip: string;
  // 后 70% 付费解锁内容
  trueFormName: string;
  trueFormOrigin: string;
  psychAnalysis: string;
  scenes: Array<{ scene: string; reaction: string }>;
  nobleMatch: XiyouMatchRef;
  nemesisMatch: XiyouMatchRef;
  dualSoulStrategy: string;
  sanctuaryTips: string[];
}

export interface XiyouResultProfile {
  id: number;
  key: string;
  name: string;
  title: string;
  tags: string[];
  originalQuote: string;
  authoredQuote: string;
  rarityLabel: string;
  // Golden 6-Pack 第 3 层前导（免费 30%）
  introAnalysis: string;
  // 逼单半句剧透 + 1 条免费试读策略（免费 30% 末尾）
  spoilerTeaser: string;
  previewTip: string;
  // 以下为后 70% 付费字段（stripPremiumContent 物理剔除）
  trueFormName: string; // 法天象地真身名号
  trueFormOrigin: string; // 法天象地真身来历解析
  psychAnalysis: string; // 完整底层心理剖析
  officeScenes: Array<{ scene: string; reaction: string }>; // 具象工位名场面 TOP3
  nobleMatch: XiyouMatchRef; // 天生贵人
  nemesisMatch: XiyouMatchRef; // 宿命克星
  dualSoulStrategy: string; // 主席×副席双魂联动策略
  sanctuaryTips: string[]; // 避难所反内耗锦囊
  // 恋爱情感面双栖独立文案（付费部分随 stripPremiumContent 一并剔除）
  loveContext?: XiyouBranchContext;
}

/**
 * 职场工位面：20 道全场景选择题（纯正打工人大白话，0 禁词、0 书面腔、顺位与字数均衡）
 */
export const xiyouWorkQuestions: XiyouQuestion[] = [
  {
    id: 'xyw-q1',
    order: 1,
    text: '周五下班前十分钟，工作群突然丢来一个周一就要的急活，你会？',
    options: [
      { id: 'xyw-q1-o1', text: '群里回个收到，顺手问清谁给原始素材', scores: { F_R: 1, C_D: -2, H_E: -1, O_S: 2, Fric: 0, Shield: 1 } },
      { id: 'xyw-q1-o2', text: '先顾好周末休息，排不开就周一再商量', scores: { F_R: -2, C_D: -1, H_E: 1, O_S: -1, Fric: -1, Shield: 2 } },
      { id: 'xyw-q1-o3', text: '叹口气打开电脑，先把最急的部分赶完', scores: { F_R: 2, C_D: 2, H_E: -1, O_S: 0, Fric: 1, Shield: -1 } },
      { id: 'xyw-q1-o4', text: '先私聊熟人吐个槽，再一起商量怎么分', scores: { F_R: -1, C_D: 1, H_E: 2, O_S: -1, Fric: 1, Shield: 0 } },
    ],
  },
  {
    id: 'xyw-q2',
    order: 2,
    text: '项目出了岔子，会上被点名问是谁的错，明明不是你的锅，你会？',
    options: [
      { id: 'xyw-q2-o1', text: '先笑着打个圆场，把话题引回怎么补救', scores: { F_R: 1, C_D: 1, H_E: 2, O_S: 1, Fric: 0, Shield: 0 } },
      { id: 'xyw-q2-o2', text: '稳住心态不接茬，没点到名字绝不多嘴', scores: { F_R: -2, C_D: -2, H_E: -1, O_S: -1, Fric: -1, Shield: 2 } },
      { id: 'xyw-q2-o3', text: '当场翻出聊天记录，把各自责任说清楚', scores: { F_R: 2, C_D: -1, H_E: -2, O_S: 2, Fric: 0, Shield: 1 } },
      { id: 'xyw-q2-o4', text: '怕耽误整体进度，顺手揽下收尾的活儿', scores: { F_R: -1, C_D: 2, H_E: -1, O_S: 1, Fric: 2, Shield: -2 } },
    ],
  },
  {
    id: 'xyw-q3',
    order: 3,
    text: '领导半夜十一点连发三条六十秒语音，让你明早给个说法，你会？',
    options: [
      { id: 'xyw-q3-o1', text: '先安心睡个好觉，明早到工位再回消息', scores: { F_R: -2, C_D: -2, H_E: -1, O_S: -1, Fric: -2, Shield: 2 } },
      { id: 'xyw-q3-o2', text: '心里一紧赶紧听完，连夜查资料写回复', scores: { F_R: 1, C_D: 2, H_E: -1, O_S: 2, Fric: 2, Shield: -2 } },
      { id: 'xyw-q3-o3', text: '先回一句收到在看，明早挑重点简短回', scores: { F_R: 0, C_D: -1, H_E: 2, O_S: -1, Fric: -1, Shield: 1 } },
      { id: 'xyw-q3-o4', text: '转成文字瞄一眼，只回两句最关键结论', scores: { F_R: 2, C_D: -1, H_E: -2, O_S: -2, Fric: 0, Shield: 1 } },
    ],
  },
  {
    id: 'xyw-q4',
    order: 4,
    text: '明明是你熬夜做出来的方案，开会时同事却抢先拿去邀功，你会？',
    options: [
      { id: 'xyw-q4-o1', text: '直接开口打断他，顺势把核心细节讲透', scores: { F_R: 2, C_D: -1, H_E: -2, O_S: 0, Fric: 0, Shield: 1 } },
      { id: 'xyw-q4-o2', text: '先笑着顺着他夸几句，会后再私下找补', scores: { F_R: 0, C_D: -1, H_E: 2, O_S: -1, Fric: 1, Shield: 0 } },
      { id: 'xyw-q4-o3', text: '把原始底稿发进大群，客气请大家指正', scores: { F_R: 1, C_D: -2, H_E: 1, O_S: 2, Fric: 0, Shield: 1 } },
      { id: 'xyw-q4-o4', text: '懒得为这点事扯皮，下次重要东西藏一手', scores: { F_R: -2, C_D: 1, H_E: -1, O_S: -2, Fric: -1, Shield: 2 } },
    ],
  },
  {
    id: 'xyw-q5',
    order: 5,
    text: '周末好不容易休息，却被拉去一个全员尬聊的团建聚餐，你会？',
    options: [
      { id: 'xyw-q5-o1', text: '全程紧挨着熟人坐，只和自己圈里人聊', scores: { F_R: -1, C_D: 1, H_E: 2, O_S: -1, Fric: 1, Shield: 0 } },
      { id: 'xyw-q5-o2', text: '找个角落专心干饭，没人叫绝不主动说', scores: { F_R: -1, C_D: 1, H_E: -2, O_S: 0, Fric: 1, Shield: 1 } },
      { id: 'xyw-q5-o3', text: '主动起身敬杯茶水，顺便打听几条消息', scores: { F_R: 2, C_D: -1, H_E: 2, O_S: -1, Fric: 0, Shield: 1 } },
      { id: 'xyw-q5-o4', text: '礼貌找个理由先撤，把周末还给自己躺', scores: { F_R: -2, C_D: -2, H_E: -1, O_S: -2, Fric: -2, Shield: 2 } },
    ],
  },
  {
    id: 'xyw-q6',
    order: 6,
    text: '正埋头赶工时，旁边的人每隔十分钟就催一次“好了没”，你会？',
    options: [
      { id: 'xyw-q6-o1', text: '越被催心里越发毛，生怕手忙脚乱出错', scores: { F_R: -1, C_D: 2, H_E: -1, O_S: 2, Fric: 2, Shield: -2 } },
      { id: 'xyw-q6-o2', text: '笑眯眯回他快好了，手里还是按自己来', scores: { F_R: -1, C_D: 0, H_E: 2, O_S: -1, Fric: -1, Shield: 1 } },
      { id: 'xyw-q6-o3', text: '直接停手回他一句，要快你干脆自己来', scores: { F_R: 2, C_D: -1, H_E: -2, O_S: -1, Fric: 1, Shield: 0 } },
      { id: 'xyw-q6-o4', text: '摊手说这么赶着交，质量出了问题别怪', scores: { F_R: -2, C_D: -2, H_E: 1, O_S: 1, Fric: -1, Shield: 2 } },
    ],
  },
  {
    id: 'xyw-q7',
    order: 7,
    text: '办一件芝麻大的小事，非要找五个八竿子打不着的人点头签字，你会？',
    options: [
      { id: 'xyw-q7-o1', text: '卡在哪一关就先歇，正好趁机喘口气儿', scores: { F_R: -2, C_D: -2, H_E: 1, O_S: -2, Fric: -2, Shield: 2 } },
      { id: 'xyw-q7-o2', text: '老老实实走完流程，真出事起码有凭据', scores: { F_R: 1, C_D: -2, H_E: -1, O_S: 2, Fric: 0, Shield: 1 } },
      { id: 'xyw-q7-o3', text: '嫌太麻烦直接敲门，找能拍板的人定夺', scores: { F_R: 2, C_D: 1, H_E: -1, O_S: -2, Fric: 0, Shield: 0 } },
      { id: 'xyw-q7-o4', text: '心里觉得真够折腾，还是逐个找齐签名', scores: { F_R: -1, C_D: 2, H_E: -1, O_S: 2, Fric: 1, Shield: -1 } },
    ],
  },
  {
    id: 'xyw-q8',
    order: 8,
    text: '临时被拉进一个毫无意义的扯皮大会，一坐就是两小时，你会？',
    options: [
      { id: 'xyw-q8-o1', text: '强打精神记下要点，怕漏掉什么重要事', scores: { F_R: -1, C_D: 2, H_E: -1, O_S: 2, Fric: 2, Shield: -2 } },
      { id: 'xyw-q8-o2', text: '表面点头做笔记，其实脑子早开始神游', scores: { F_R: -2, C_D: -2, H_E: 1, O_S: -2, Fric: -2, Shield: 2 } },
      { id: 'xyw-q8-o3', text: '实在听不下去废话，直接打断问结论是啥', scores: { F_R: 2, C_D: -1, H_E: -2, O_S: 1, Fric: 1, Shield: 0 } },
      { id: 'xyw-q8-o4', text: '看气氛差不多了，主动递个台阶帮着收尾', scores: { F_R: 1, C_D: 1, H_E: 2, O_S: 1, Fric: 0, Shield: 0 } },
    ],
  },
  {
    id: 'xyw-q9',
    order: 9,
    text: '遇到一个从来没碰过的棘手难题，完全不知道从哪下手，你会？',
    options: [
      { id: 'xyw-q9-o1', text: '立刻群里摇人求援，找个懂行大腿带飞', scores: { F_R: 1, C_D: -2, H_E: 2, O_S: 1, Fric: 0, Shield: 1 } },
      { id: 'xyw-q9-o2', text: '先掂量下后果轻重，不急的事别硬死磕', scores: { F_R: -2, C_D: -2, H_E: -1, O_S: -2, Fric: -2, Shield: 2 } },
      { id: 'xyw-q9-o3', text: '自己闷头翻遍资料，不到绝境绝不求人', scores: { F_R: 1, C_D: 2, H_E: -2, O_S: -1, Fric: 1, Shield: 0 } },
      { id: 'xyw-q9-o4', text: '先找好友吐槽几句，心情顺了再慢慢捋', scores: { F_R: -1, C_D: 1, H_E: 2, O_S: 1, Fric: 1, Shield: -1 } },
    ],
  },
  {
    id: 'xyw-q10',
    order: 10,
    text: '接手前任留下的超级烂摊子，文件乱七八糟、账也对不上，你会？',
    options: [
      { id: 'xyw-q10-o1', text: '先把现状拍个照，发消息说清非我弄乱', scores: { F_R: -1, C_D: -2, H_E: -1, O_S: 2, Fric: 0, Shield: 1 } },
      { id: 'xyw-q10-o2', text: '只要还能勉强运转，绝不多动一根手指', scores: { F_R: -2, C_D: -1, H_E: -1, O_S: -2, Fric: -1, Shield: 2 } },
      { id: 'xyw-q10-o3', text: '先列张轻重缓急表，按顺序一件件理顺', scores: { F_R: 2, C_D: -1, H_E: 0, O_S: 2, Fric: 0, Shield: 0 } },
      { id: 'xyw-q10-o4', text: '边小声骂街边狂改，抓大放小先跑通再说', scores: { F_R: 2, C_D: 2, H_E: -1, O_S: -2, Fric: 1, Shield: 0 } },
    ],
  },
  {
    id: 'xyw-q11',
    order: 11,
    text: '隔壁工位同事总爱把自己的麻烦事顺手塞给你帮忙，你会？',
    options: [
      { id: 'xyw-q11-o1', text: '干脆利落直接拒绝，说自己手头也忙着', scores: { F_R: 2, C_D: -1, H_E: -2, O_S: 1, Fric: 0, Shield: 1 } },
      { id: 'xyw-q11-o2', text: '嘴上说着真拿你没办法，手底还是全帮完', scores: { F_R: 1, C_D: 2, H_E: 2, O_S: 1, Fric: 1, Shield: -1 } },
      { id: 'xyw-q11-o3', text: '看心情决定回不回，太费劲就装没看见', scores: { F_R: -2, C_D: -2, H_E: -1, O_S: -2, Fric: -2, Shield: 2 } },
      { id: 'xyw-q11-o4', text: '客气指条明路给他，顺手把事转给别人', scores: { F_R: 1, C_D: -2, H_E: 2, O_S: -1, Fric: 0, Shield: 1 } },
    ],
  },
  {
    id: 'xyw-q12',
    order: 12,
    text: '在熟人眼里，你在朋友圈子或团队里的画风更像哪种人？',
    options: [
      { id: 'xyw-q12-o1', text: '特别会来事儿，跟谁都能处成自己人', scores: { F_R: 1, C_D: 0, H_E: 2, O_S: -1, Fric: 0, Shield: 1 } },
      { id: 'xyw-q12-o2', text: '刀子嘴豆腐心，脾气直但扛事儿最靠谱', scores: { F_R: 2, C_D: 2, H_E: -1, O_S: -1, Fric: 1, Shield: 0 } },
      { id: 'xyw-q12-o3', text: '平时存在感不高，关键时刻出手一锤定音', scores: { F_R: -1, C_D: 1, H_E: -2, O_S: -1, Fric: 0, Shield: 1 } },
      { id: 'xyw-q12-o4', text: '情绪稳得一批，天塌下来也很少见你慌', scores: { F_R: -2, C_D: -1, H_E: -2, O_S: 1, Fric: -2, Shield: 2 } },
    ],
  },
  {
    id: 'xyw-q13',
    order: 13,
    text: '面对每天按点打卡、周末交流水账总结这类日常琐事，你会？',
    options: [
      { id: 'xyw-q13-o1', text: '经常卡点赶工，直接套上周的改改数字', scores: { F_R: -2, C_D: -1, H_E: 1, O_S: -2, Fric: -1, Shield: 2 } },
      { id: 'xyw-q13-o2', text: '到点老实提交，生怕漏了被点名或扣钱', scores: { F_R: -1, C_D: 2, H_E: -1, O_S: 2, Fric: 2, Shield: -2 } },
      { id: 'xyw-q13-o3', text: '最烦这种形式主义，三句话写完绝不多字', scores: { F_R: 1, C_D: -1, H_E: -2, O_S: -2, Fric: 0, Shield: 1 } },
      { id: 'xyw-q13-o4', text: '写得漂漂亮亮，顺便向上展示最近成果', scores: { F_R: 2, C_D: -2, H_E: 2, O_S: 2, Fric: 0, Shield: 0 } },
    ],
  },
  {
    id: 'xyw-q14',
    order: 14,
    text: '部门里乱成一锅粥、大家互相埋怨甩锅的时候，你在干嘛？',
    options: [
      { id: 'xyw-q14-o1', text: '两头说句软话，劝大家先把眼前的事过了', scores: { F_R: -1, C_D: 2, H_E: 2, O_S: 1, Fric: 1, Shield: -1 } },
      { id: 'xyw-q14-o2', text: '闷头把最要命的洞补上，弄完深藏功与名', scores: { F_R: 1, C_D: 2, H_E: -2, O_S: -2, Fric: 0, Shield: 1 } },
      { id: 'xyw-q14-o3', text: '站出来喊停吵架，重新分派任务稳住局面', scores: { F_R: 2, C_D: -2, H_E: 1, O_S: 2, Fric: 0, Shield: 0 } },
      { id: 'xyw-q14-o4', text: '退后一步安静吃瓜，护好自己别被溅一身', scores: { F_R: -2, C_D: -2, H_E: 1, O_S: -1, Fric: -1, Shield: 2 } },
    ],
  },
  {
    id: 'xyw-q15',
    order: 15,
    text: '领导在大会上激情画大饼，说“今年好好干明年人人涨薪翻倍”，你想？',
    options: [
      { id: 'xyw-q15-o1', text: '表面跟着鼓掌叫好，暗地里早看起新坑位', scores: { F_R: 1, C_D: -2, H_E: 2, O_S: -1, Fric: 0, Shield: 1 } },
      { id: 'xyw-q15-o2', text: '心里有点心动，又暗暗担心自己接不住', scores: { F_R: -1, C_D: 2, H_E: -1, O_S: 1, Fric: 2, Shield: -2 } },
      { id: 'xyw-q15-o3', text: '先把当下生活过好，远方大饼看看就行', scores: { F_R: -2, C_D: -1, H_E: 1, O_S: -2, Fric: -1, Shield: 2 } },
      { id: 'xyw-q15-o4', text: '认真记下明年目标，盘算怎么带人干出来', scores: { F_R: 2, C_D: -1, H_E: 1, O_S: 2, Fric: 0, Shield: 0 } },
    ],
  },
  {
    id: 'xyw-q16',
    order: 16,
    text: '白天不小心把一个小细节弄错了，晚上坐地铁回家的路上你会？',
    options: [
      { id: 'xyw-q16-o1', text: '一路来回想刚才，生怕明天还有连环雷', scores: { F_R: -1, C_D: 2, H_E: -1, O_S: 2, Fric: 2, Shield: -2 } },
      { id: 'xyw-q16-o2', text: '气自己当时嘴笨，没当场把话说清楚', scores: { F_R: 1, C_D: 1, H_E: -2, O_S: -1, Fric: 1, Shield: -1 } },
      { id: 'xyw-q16-o3', text: '盘算好明天汇报说法，一早把影响兜住', scores: { F_R: 2, C_D: -1, H_E: 2, O_S: 1, Fric: 1, Shield: 0 } },
      { id: 'xyw-q16-o4', text: '买杯喜欢的甜饮，天大的事睡醒再说吧', scores: { F_R: -2, C_D: -1, H_E: 1, O_S: -2, Fric: -2, Shield: 2 } },
    ],
  },
  {
    id: 'xyw-q17',
    order: 17,
    text: '两百人的大群里突然弹出一句“@部分人 请注意做事分寸”，你会？',
    options: [
      { id: 'xyw-q17-o1', text: '立刻私戳熟人搭子，打听究竟是谁撞枪口', scores: { F_R: 1, C_D: -1, H_E: 2, O_S: -1, Fric: 0, Shield: 1 } },
      { id: 'xyw-q17-o2', text: '觉得针对自己就私信问，别在群里绕弯子', scores: { F_R: 2, C_D: 0, H_E: -2, O_S: 1, Fric: 1, Shield: 0 } },
      { id: 'xyw-q17-o3', text: '只要没点我大名，一律当成与我无关', scores: { F_R: -2, C_D: -2, H_E: -1, O_S: -1, Fric: -2, Shield: 2 } },
      { id: 'xyw-q17-o4', text: '心里咯噔一下，赶紧翻记录看是不是说我', scores: { F_R: -1, C_D: 2, H_E: -1, O_S: 1, Fric: 2, Shield: -2 } },
    ],
  },
  {
    id: 'xyw-q18',
    order: 18,
    text: '忍到什么地步，你会二话不说决定“卷铺盖走人或彻底绝交”？',
    options: [
      { id: 'xyw-q18-o1', text: '队友太坑一直拖后腿，忍到极限直接掀桌', scores: { F_R: 2, C_D: 1, H_E: -2, O_S: 1, Fric: 1, Shield: 0 } },
      { id: 'xyw-q18-o2', text: '嘴上天天喊着要走，真动身又有点舍不得', scores: { F_R: -1, C_D: 2, H_E: 2, O_S: 1, Fric: 2, Shield: -2 } },
      { id: 'xyw-q18-o3', text: '钱不到位还天天画饼，多待一秒都懒得忍', scores: { F_R: -2, C_D: -1, H_E: -2, O_S: -2, Fric: -1, Shield: 2 } },
      { id: 'xyw-q18-o4', text: '觉得彻底没意思了，悄无声息体面退场', scores: { F_R: -2, C_D: -2, H_E: -2, O_S: -1, Fric: -1, Shield: 1 } },
    ],
  },
  {
    id: 'xyw-q19',
    order: 19,
    text: '午休刚趴下想眯十分钟，隔壁工位非拉着你聊八卦吐苦水，你会？',
    options: [
      { id: 'xyw-q19-o1', text: '礼貌笑着敷衍两句，戴上眼罩继续补觉', scores: { F_R: -2, C_D: -2, H_E: 2, O_S: -1, Fric: -1, Shield: 2 } },
      { id: 'xyw-q19-o2', text: '顺着话头聊得起劲，顺便打听几条消息', scores: { F_R: 2, C_D: -1, H_E: 2, O_S: -2, Fric: 0, Shield: 1 } },
      { id: 'xyw-q19-o3', text: '直接摆手说太困了，下午还有硬仗要打', scores: { F_R: 2, C_D: 1, H_E: -2, O_S: 1, Fric: 0, Shield: 1 } },
      { id: 'xyw-q19-o4', text: '不好意思打断别人，强撑着听完再干活', scores: { F_R: -1, C_D: 2, H_E: -1, O_S: 2, Fric: 2, Shield: -2 } },
    ],
  },
  {
    id: 'xyw-q20',
    order: 20,
    text: '年底评优述职，明明你干了最多苦活，PPT 却没别人花哨，你会？',
    options: [
      { id: 'xyw-q20-o1', text: '把踩过的坑和实绩列成一二三摆上台面', scores: { F_R: 2, C_D: 1, H_E: -2, O_S: 2, Fric: 0, Shield: 1 } },
      { id: 'xyw-q20-o2', text: '提前找几个熟人搭子帮腔把场子撑起来', scores: { F_R: 1, C_D: -2, H_E: 2, O_S: -1, Fric: 0, Shield: 1 } },
      { id: 'xyw-q20-o3', text: '懒得跟人比花哨，该拿多少钱心里有数', scores: { F_R: -2, C_D: -2, H_E: -1, O_S: -2, Fric: -2, Shield: 2 } },
      { id: 'xyw-q20-o4', text: '嘴上说着无所谓，心里还是憋屈一整晚', scores: { F_R: -1, C_D: 2, H_E: 1, O_S: 1, Fric: 2, Shield: -2 } },
    ],
  },
];

// 兼容旧版引用
export const xiyouQuestions = xiyouWorkQuestions;

/**
 * 恋爱情感面：20 道亲密关系选择题（纯正口语大白话，0 禁词、0 书面腔、A/B/C/D 顺位打散、字数均衡 14~20 字）
 */
export const xiyouLoveQuestions: XiyouQuestion[] = [
  {
    id: 'xyl-q1',
    order: 1,
    text: '消息发出去两小时对方还没回，但刚才刷到他在别人下面点了赞，你会？',
    options: [
      { id: 'xyl-q1-o1', text: '直接发个问号过去，问他是不是装没看见', scores: { F_R: 2, C_D: -1, H_E: -2, O_S: 1, Fric: 1, Shield: 0 } },
      { id: 'xyl-q1-o2', text: '先放着不管继续忙，反正他晚点自然会回', scores: { F_R: -2, C_D: -2, H_E: -1, O_S: -2, Fric: -2, Shield: 2 } },
      { id: 'xyl-q1-o3', text: '心里有点堵得慌，忍住不问但悄悄记一笔', scores: { F_R: -1, C_D: 2, H_E: -1, O_S: 2, Fric: 2, Shield: -2 } },
      { id: 'xyl-q1-o4', text: '发个搞笑表情包过去，顺便撒个娇刷存在', scores: { F_R: 1, C_D: 1, H_E: 2, O_S: -1, Fric: 0, Shield: 1 } },
    ],
  },
  {
    id: 'xyl-q2',
    order: 2,
    text: '每次一吵架对方就甩出一句“要不咱俩算了吧”，听完你会？',
    options: [
      { id: 'xyl-q2-o1', text: '先笑着递个台阶，等气消了再好好聊清楚', scores: { F_R: -1, C_D: 2, H_E: 2, O_S: 1, Fric: 1, Shield: -1 } },
      { id: 'xyl-q2-o2', text: '直接冷下来回句行啊，拿分手吓唬谁呢', scores: { F_R: 2, C_D: -2, H_E: -2, O_S: -1, Fric: 0, Shield: 1 } },
      { id: 'xyl-q2-o3', text: '当场定下规矩，以后吵架再提这词就真散', scores: { F_R: 2, C_D: 1, H_E: -2, O_S: 2, Fric: 0, Shield: 1 } },
      { id: 'xyl-q2-o4', text: '懒得接这句气话，转身去吃顿好的冷静下', scores: { F_R: -2, C_D: -2, H_E: 1, O_S: -2, Fric: -2, Shield: 2 } },
    ],
  },
  {
    id: 'xyl-q3',
    order: 3,
    text: '因为一件鸡毛蒜皮的小事冷战一整天，谁也不肯先开口，你会？',
    options: [
      { id: 'xyl-q3-o1', text: '自己先找个借口搭话，顺手带杯奶茶回家', scores: { F_R: 1, C_D: 2, H_E: 2, O_S: -1, Fric: 0, Shield: 0 } },
      { id: 'xyl-q3-o2', text: '谁先低头谁就输了，比耐心我还没怕过谁', scores: { F_R: -2, C_D: -2, H_E: -2, O_S: 1, Fric: -1, Shield: 2 } },
      { id: 'xyl-q3-o3', text: '直接拉着坐下来，把刚才别扭的点一次性聊透', scores: { F_R: 2, C_D: 1, H_E: -2, O_S: 2, Fric: 0, Shield: 1 } },
      { id: 'xyl-q3-o4', text: '找闺蜜或兄弟吐一通槽，心里顺了再回去哄', scores: { F_R: -1, C_D: 1, H_E: 2, O_S: 1, Fric: 2, Shield: -1 } },
    ],
  },
  {
    id: 'xyl-q4',
    order: 4,
    text: '情人节或纪念日快到了，对方却像失忆一样完全没提怎么过，你会？',
    options: [
      { id: 'xyl-q4-o1', text: '直接发两家餐厅链接，让他选一家去订位子', scores: { F_R: 2, C_D: -1, H_E: 1, O_S: 2, Fric: 0, Shield: 1 } },
      { id: 'xyl-q4-o2', text: '心里默默倒计时，想看看他到底记不记得', scores: { F_R: -1, C_D: 2, H_E: -2, O_S: 1, Fric: 2, Shield: -2 } },
      { id: 'xyl-q4-o3', text: '无所谓过不过节，两个人平时舒服最重要', scores: { F_R: -2, C_D: -2, H_E: -1, O_S: -2, Fric: -2, Shield: 2 } },
      { id: 'xyl-q4-o4', text: '拐弯抹角暗示他，看身边朋友都收了什么礼', scores: { F_R: 1, C_D: -2, H_E: 2, O_S: -1, Fric: 0, Shield: 1 } },
    ],
  },
  {
    id: 'xyl-q5',
    order: 5,
    text: '恋爱半年了，对方朋友圈里依然半张你的照片都没有，你会？',
    options: [
      { id: 'xyl-q5-o1', text: '挑张好看合照直接发给他，让他顺手发一下', scores: { F_R: 2, C_D: -1, H_E: 2, O_S: -1, Fric: 0, Shield: 1 } },
      { id: 'xyl-q5-o2', text: '直截了当问他，是不是不想让别人知道有我', scores: { F_R: 2, C_D: 1, H_E: -2, O_S: 2, Fric: 1, Shield: 0 } },
      { id: 'xyl-q5-o3', text: '我本来也不爱秀恩爱，发不发朋友圈无所谓', scores: { F_R: -2, C_D: -2, H_E: -2, O_S: -2, Fric: -2, Shield: 2 } },
      { id: 'xyl-q5-o4', text: '嘴上说没关系，心里总觉得他是不是留后路', scores: { F_R: -1, C_D: 2, H_E: 1, O_S: 1, Fric: 2, Shield: -2 } },
    ],
  },
  {
    id: 'xyl-q6',
    order: 6,
    text: '聊到过年去谁家或者见家长，两边长辈的说法完全拧不到一块儿，你会？',
    options: [
      { id: 'xyl-q6-o1', text: '先稳住两边老人情绪，再私下跟对象商量', scores: { F_R: 1, C_D: 2, H_E: 2, O_S: 2, Fric: 1, Shield: -1 } },
      { id: 'xyl-q6-o2', text: '各自管好自家爸妈，谁的家务事谁去沟通', scores: { F_R: 1, C_D: -2, H_E: -2, O_S: 2, Fric: 0, Shield: 2 } },
      { id: 'xyl-q6-o3', text: '太麻烦干脆谁家都不去，咱俩出去旅游过年', scores: { F_R: -1, C_D: -2, H_E: 1, O_S: -2, Fric: -2, Shield: 2 } },
      { id: 'xyl-q6-o4', text: '硬着头皮按老规矩办，生怕长辈对我有意见', scores: { F_R: -2, C_D: 2, H_E: -1, O_S: 2, Fric: 2, Shield: -2 } },
    ],
  },
  {
    id: 'xyl-q7',
    order: 7,
    text: '你白天受了委屈想找他吐吐槽，他却只顾着给你讲大道理，你会？',
    options: [
      { id: 'xyl-q7-o1', text: '直接喊停让他闭嘴，说我现在只要你抱抱我', scores: { F_R: 2, C_D: -1, H_E: -2, O_S: -1, Fric: 0, Shield: 1 } },
      { id: 'xyl-q7-o2', text: '瞬间没了聊天的兴致，自己点杯奶茶看剧去', scores: { F_R: -2, C_D: -2, H_E: -1, O_S: -2, Fric: -1, Shield: 2 } },
      { id: 'xyl-q7-o3', text: '顺着他点头应两声，转头找闺蜜接着吐槽', scores: { F_R: -1, C_D: 1, H_E: 2, O_S: -1, Fric: 0, Shield: 1 } },
      { id: 'xyl-q7-o4', text: '虽然心里觉得委屈，还是听他把道理讲完', scores: { F_R: -1, C_D: 2, H_E: 1, O_S: 2, Fric: 2, Shield: -2 } },
    ],
  },
  {
    id: 'xyl-q8',
    order: 8,
    text: '发现对象和关系不错的异性朋友半夜还在连麦打游戏，你会？',
    options: [
      { id: 'xyl-q8-o1', text: '立好死规矩：半夜十一点后不准跟异性连麦', scores: { F_R: 2, C_D: 1, H_E: -2, O_S: 2, Fric: 1, Shield: 0 } },
      { id: 'xyl-q8-o2', text: '笑着凑过去喊一声，我也上号一起带我飞', scores: { F_R: 2, C_D: -1, H_E: 2, O_S: -2, Fric: -1, Shield: 1 } },
      { id: 'xyl-q8-o3', text: '只要没越线懒得管，我自己睡觉香着呢', scores: { F_R: -2, C_D: -2, H_E: -1, O_S: -2, Fric: -2, Shield: 2 } },
      { id: 'xyl-q8-o4', text: '躺床上翻来覆去睡不着，越想心里越不是味', scores: { F_R: -1, C_D: 2, H_E: -1, O_S: 1, Fric: 2, Shield: -2 } },
    ],
  },
  {
    id: 'xyl-q9',
    order: 9,
    text: '出去吃饭看电影，对方总在算小账或者习惯性等你掏钱，你会？',
    options: [
      { id: 'xyl-q9-o1', text: '嘴上不说破，下次约会自己也开始精确 AA', scores: { F_R: -2, C_D: -2, H_E: 1, O_S: 2, Fric: -1, Shield: 2 } },
      { id: 'xyl-q9-o2', text: '直接开口把账算清，省得以后为钱闹别扭', scores: { F_R: 2, C_D: -1, H_E: -2, O_S: 2, Fric: 0, Shield: 1 } },
      { id: 'xyl-q9-o3', text: '觉得真没劲，心里悄悄给这段关系扣大分', scores: { F_R: -2, C_D: -1, H_E: -2, O_S: -2, Fric: 0, Shield: 2 } },
      { id: 'xyl-q9-o4', text: '怕伤他自尊心，先自己默默把单买了再说', scores: { F_R: -1, C_D: 2, H_E: 2, O_S: -1, Fric: 2, Shield: -2 } },
    ],
  },
  {
    id: 'xyl-q10',
    order: 10,
    text: '对象洗澡时手机放桌上一直亮屏弹出消息，你的第一反应是？',
    options: [
      { id: 'xyl-q10-o1', text: '看都不看一眼，各人有各人的隐私边界', scores: { F_R: -2, C_D: -2, H_E: -2, O_S: 1, Fric: -2, Shield: 2 } },
      { id: 'xyl-q10-o2', text: '顺手把手机扣过来，等他出来让他自己回', scores: { F_R: 1, C_D: 1, H_E: 1, O_S: 2, Fric: -1, Shield: 1 } },
      { id: 'xyl-q10-o3', text: '好奇心上头凑近瞄一眼，但绝不伸手去翻', scores: { F_R: -1, C_D: 1, H_E: 2, O_S: -1, Fric: 1, Shield: 0 } },
      { id: 'xyl-q10-o4', text: '心里直打鼓，他一出来就追问是谁发的消息', scores: { F_R: 2, C_D: 2, H_E: -1, O_S: 0, Fric: 2, Shield: -2 } },
    ],
  },
  {
    id: 'xyl-q11',
    order: 11,
    text: '提前一周约好周末去吃那家网红店，临出门他突然说兄弟叫喝酒，你会？',
    options: [
      { id: 'xyl-q11-o1', text: '当场炸毛，说好陪我的局说鸽就鸽算什么', scores: { F_R: 2, C_D: 1, H_E: -2, O_S: 2, Fric: 1, Shield: 0 } },
      { id: 'xyl-q11-o2', text: '太好了我正好自己去吃，顺便逛个街更自在', scores: { F_R: -2, C_D: -2, H_E: -1, O_S: -2, Fric: -2, Shield: 2 } },
      { id: 'xyl-q11-o3', text: '笑着放他去，条件是下周他全包请吃顿大餐', scores: { F_R: 1, C_D: -2, H_E: 2, O_S: -1, Fric: -1, Shield: 2 } },
      { id: 'xyl-q11-o4', text: '虽然有点失落，还是懂事地说你去吧别喝多', scores: { F_R: -1, C_D: 2, H_E: 1, O_S: 1, Fric: 2, Shield: -2 } },
    ],
  },
  {
    id: 'xyl-q12',
    order: 12,
    text: '同居或者一起过周末时，脏碗总是堆到水池满了都没人洗，你会？',
    options: [
      { id: 'xyl-q12-o1', text: '直接分配好：我做饭你洗碗，谁赖账谁请客', scores: { F_R: 2, C_D: -2, H_E: -1, O_S: 2, Fric: 0, Shield: 1 } },
      { id: 'xyl-q12-o2', text: '实在看不下去，边念叨两句边自己全洗完', scores: { F_R: 1, C_D: 2, H_E: -1, O_S: 1, Fric: 1, Shield: -1 } },
      { id: 'xyl-q12-o3', text: '撒个娇拉着他一起洗，顺便聊聊天也不累', scores: { F_R: 1, C_D: 1, H_E: 2, O_S: -1, Fric: 0, Shield: 0 } },
      { id: 'xyl-q12-o4', text: '眼不见为净直接点外卖，一次性碗筷最省心', scores: { F_R: -2, C_D: -2, H_E: 1, O_S: -2, Fric: -2, Shield: 2 } },
    ],
  },
  {
    id: 'xyl-q13',
    order: 13,
    text: '对象带你去见他的发小聚会，一屋子人聊的梗你完全插不上话，你会？',
    options: [
      { id: 'xyl-q13-o1', text: '专心干饭玩手机，没人叫我就当个安静背景板', scores: { F_R: -2, C_D: -1, H_E: -2, O_S: -1, Fric: -1, Shield: 2 } },
      { id: 'xyl-q13-o2', text: '主动找话题接茬，没十分钟跟大家打成一片', scores: { F_R: 2, C_D: -1, H_E: 2, O_S: -1, Fric: 0, Shield: 1 } },
      { id: 'xyl-q13-o3', text: '悄悄捏他胳膊提醒他，让他照顾下我的感受', scores: { F_R: 1, C_D: 1, H_E: 1, O_S: 1, Fric: 1, Shield: 0 } },
      { id: 'xyl-q13-o4', text: '坐得如坐针毡，勉强陪笑撑到散场才松口气', scores: { F_R: -1, C_D: 2, H_E: 1, O_S: 1, Fric: 2, Shield: -2 } },
    ],
  },
  {
    id: 'xyl-q14',
    order: 14,
    text: '明明在说今天的事，对方突然把半年前你做错的一件旧事翻出来说，你会？',
    options: [
      { id: 'xyl-q14-o1', text: '当场喊停：一码归一码，今天只聊今天的事', scores: { F_R: 2, C_D: -1, H_E: -2, O_S: 2, Fric: 0, Shield: 1 } },
      { id: 'xyl-q14-o2', text: '先顺毛哄两句认个错，先把眼前火气降下来', scores: { F_R: -1, C_D: 2, H_E: 2, O_S: -1, Fric: 1, Shield: -1 } },
      { id: 'xyl-q14-o3', text: '左耳进右耳出，翻旧账说明他没别的话说了', scores: { F_R: -2, C_D: -2, H_E: 1, O_S: -2, Fric: -2, Shield: 2 } },
      { id: 'xyl-q14-o4', text: '心里瞬间委屈起来，觉得之前道过的歉全白费', scores: { F_R: -1, C_D: 2, H_E: -1, O_S: 1, Fric: 2, Shield: -2 } },
    ],
  },
  {
    id: 'xyl-q15',
    order: 15,
    text: '周末你只想一个人窝在沙发打游戏看剧，对象却非要拉你出门逛街，你会？',
    options: [
      { id: 'xyl-q15-o1', text: '直说今天电量耗尽了，你找闺蜜去我给你报销', scores: { F_R: 1, C_D: -2, H_E: -1, O_S: -1, Fric: -1, Shield: 2 } },
      { id: 'xyl-q15-o2', text: '嘴上喊着好累不想动，还是乖乖换鞋陪着出门', scores: { F_R: 1, C_D: 2, H_E: 1, O_S: -1, Fric: 1, Shield: -1 } },
      { id: 'xyl-q15-o3', text: '谈好条件：逛两小时就回来，剩下时间归我自己', scores: { F_R: 2, C_D: -1, H_E: 1, O_S: 2, Fric: 0, Shield: 1 } },
      { id: 'xyl-q15-o4', text: '死活赖在沙发不起来，谁也别想抢走我休息日', scores: { F_R: -2, C_D: -2, H_E: -2, O_S: -2, Fric: -2, Shield: 2 } },
    ],
  },
  {
    id: 'xyl-q16',
    order: 16,
    text: '对象嘴上经常许诺“等忙完这阵就带你去旅游”，每次到头却又没影了，你会？',
    options: [
      { id: 'xyl-q16-o1', text: '早就听听算了，想玩我自己直接订票带人走', scores: { F_R: 2, C_D: -2, H_E: -1, O_S: -2, Fric: -1, Shield: 2 } },
      { id: 'xyl-q16-o2', text: '直接拿出日历让他选日子，今天就把机票定下', scores: { F_R: 2, C_D: 1, H_E: -2, O_S: 2, Fric: 0, Shield: 1 } },
      { id: 'xyl-q16-o3', text: '嘴上打趣他画大饼，顺手撒娇让他先买个礼物', scores: { F_R: 0, C_D: -1, H_E: 2, O_S: -1, Fric: -1, Shield: 1 } },
      { id: 'xyl-q16-o4', text: '每次都认真期待，落空了又一个人闷着难受', scores: { F_R: -2, C_D: 2, H_E: -1, O_S: 2, Fric: 2, Shield: -2 } },
    ],
  },
  {
    id: 'xyl-q17',
    order: 17,
    text: '你们俩闹点小矛盾，对方转身就去跟家里人或哥们儿吐槽你，你会？',
    options: [
      { id: 'xyl-q17-o1', text: '极其反感！当场定下两条人之间不许外人插嘴', scores: { F_R: 2, C_D: 1, H_E: -2, O_S: 2, Fric: 1, Shield: 1 } },
      { id: 'xyl-q17-o2', text: '他吐他的我吐我的，谁还没几个撑腰的朋友', scores: { F_R: -1, C_D: -2, H_E: 2, O_S: -2, Fric: -1, Shield: 2 } },
      { id: 'xyl-q17-o3', text: '觉得特别丢人委屈，担心别人怎么在背后看我', scores: { F_R: -2, C_D: 2, H_E: -1, O_S: 1, Fric: 2, Shield: -2 } },
      { id: 'xyl-q17-o4', text: '笑着敲打他两句，下次再乱说就罚请吃大餐', scores: { F_R: 1, C_D: -1, H_E: 2, O_S: -1, Fric: 0, Shield: 1 } },
    ],
  },
  {
    id: 'xyl-q18',
    order: 18,
    text: '生日满心欢喜拆开对方送的礼物，结果发现是个完全不合心意的东西，你会？',
    options: [
      { id: 'xyl-q18-o1', text: '先狠狠夸他有心，过两天再发心愿清单给他', scores: { F_R: 1, C_D: -1, H_E: 2, O_S: 1, Fric: 0, Shield: 1 } },
      { id: 'xyl-q18-o2', text: '直说这风格我不太用得上，下次直接买清单里的', scores: { F_R: 2, C_D: -1, H_E: -2, O_S: 1, Fric: 0, Shield: 1 } },
      { id: 'xyl-q18-o3', text: '只要送了就开心，放在角落里留个纪念也行', scores: { F_R: -2, C_D: -2, H_E: 1, O_S: -2, Fric: -2, Shield: 2 } },
      { id: 'xyl-q18-o4', text: '怕打击他积极性，笑着说喜欢其实转头收进箱底', scores: { F_R: -1, C_D: 2, H_E: 1, O_S: 1, Fric: 1, Shield: -1 } },
    ],
  },
  {
    id: 'xyl-q19',
    order: 19,
    text: '认真聊到以后买房定居或者要不要结婚，对方总是打哈哈绕过去，你会？',
    options: [
      { id: 'xyl-q19-o1', text: '给个明确时间线，半年内没准信我就撤退', scores: { F_R: 2, C_D: -2, H_E: -2, O_S: 2, Fric: 0, Shield: 2 } },
      { id: 'xyl-q19-o2', text: '当下开心最重要，以后走一步看一步也不急', scores: { F_R: -2, C_D: -2, H_E: 1, O_S: -2, Fric: -2, Shield: 2 } },
      { id: 'xyl-q19-o3', text: '嘴上跟着打哈哈，心里早默默重新评估这段情', scores: { F_R: -1, C_D: -1, H_E: 2, O_S: 1, Fric: 1, Shield: 1 } },
      { id: 'xyl-q19-o4', text: '心里没底睡不好觉，总忍不住想他是不是不爱', scores: { F_R: -1, C_D: 2, H_E: -1, O_S: 1, Fric: 2, Shield: -2 } },
    ],
  },
  {
    id: 'xyl-q20',
    order: 20,
    text: '谈到什么地步，你会二话不说决定“收拾行李彻底走人”？',
    options: [
      { id: 'xyl-q20-o1', text: '触碰到原则底线或敷衍欺骗，立刻拉黑不回头', scores: { F_R: 2, C_D: 1, H_E: -2, O_S: 2, Fric: 0, Shield: 1 } },
      { id: 'xyl-q20-o2', text: '嘴上天天喊着要分，真收拾行李又舍不得走', scores: { F_R: -1, C_D: 2, H_E: 2, O_S: 1, Fric: 2, Shield: -2 } },
      { id: 'xyl-q20-o3', text: '相处太累还天天找茬，多待一秒都觉得亏', scores: { F_R: -2, C_D: -1, H_E: -2, O_S: -2, Fric: -1, Shield: 2 } },
      { id: 'xyl-q20-o4', text: '攒够失望彻底心凉，悄无声息体面说再见', scores: { F_R: -2, C_D: -2, H_E: -2, O_S: -1, Fric: -1, Shield: 1 } },
    ],
  },
];

/**
 * 16 席 Golden 6-Pack 完整人格配置（FCHO ~ RDES）
 */
export const xiyouResults: XiyouResultProfile[] = [
  {
    id: 1,
    key: 'FCHO',
    name: '观音人格',
    title: '全村人的救火总管',
    tags: ['#全能兜底王', '#团队定海神针', '#温和有底线'],
    originalQuote: '一遇到难题大家第一个想到你：“真拿你没办法，我来协调吧。”',
    authoredQuote: '嘴上说着下不为例，手里早已悄悄备好了三套兜底预案。',
    rarityLabel: '天庭稀缺·定海神针型',
    introAnalysis: '你天生具备极强的全局托底气场，既能主动下场破局（F），又习惯亲自扛起收尾担子（C），同时懂得用温和周旋（H）和章程留痕（O）把混乱局面拉回正轨。',
    spoilerTeaser: '你的宿命工位克星正是【奔波儿灞型】，面对他“油盐不进的礼貌免责”，你的破局关键其实在于……',
    previewTip: '【免费先看 1 条锦囊】接到跨部门甩来的急活时，先用“我需要 XX 在几点前给到前置输入”锁定责任链，别一上来就独自扛下全流程。',
    trueFormName: '南海大士·净瓶莲台法相',
    trueFormOrigin: '紫竹林中现千手千眼法相，执杨柳净瓶专治三界疑难杂症。在工位生态里，你就是那个表面从容慈悲、实则手里握着全公司资源调度表与最终豁免权的隐藏大总管。',
    psychAnalysis: '你的核心驱动力是“秩序感下的掌控与善意”。你很难眼睁睁看着事情烂尾，因此总在关键时刻成为大家的心理依靠。但长期充当救火总管会让你在无形中吸纳过多他人焦虑，容易出现“能者多劳却被当成理所当然”的能量透支。',
    officeScenes: [
      { scene: '周五大群突发连环报错，各方开始互相甩锅', reaction: '深吸一口气，三分钟内拉起对齐小群，按节点指派负责人并顺手把最难那块揽到自己手里。' },
      { scene: '新人哭唧唧说搞不定客户需求', reaction: '嘴上念叨“下次提前说”，转身把自己的模板、话术和备用联系人全套打包发过去。' },
      { scene: '跨团队扯皮半小时毫无进展', reaction: '笑眯眯打断：“大家核心目标都一致，不如按这个折中方案先跑起来，风险我来签字。”' },
    ],
    nobleMatch: {
      key: 'FCES',
      name: '孙悟空人格',
      brief: '指哪打哪的超级破局手，你定方向他冲锋，配合起来所向披靡。',
      script: '“这事儿只有你能镇得住场，规矩和后勤我给你兜底，你只管放手去冲！”',
    },
    nemesisMatch: {
      key: 'RCHS',
      name: '奔波儿灞人格',
      brief: '表面客客气气，实则滴水不漏地把皮球踢回给你，专克你的心软。',
      script: '“这件事的交付节点已写在邮件里，如果周三前未收到你的确认，我将默认按原方案推进并抄送主管。”',
    },
    dualSoulStrategy: '当你的主魂【观音】遇上副席波动时，切忌“既想面面俱到又想独自扛完”。用好你的秩序留痕（O），把“帮忙”变成“可追踪的授权协同”，才能守住精力水位。',
    sanctuaryTips: [
      '建立“救火收费站”：每次帮他人兜底前，明确要求对方先完成 30% 的基础材料整理。',
      '每周固定留出 2 小时“无净瓶时段”：关闭群消息免打扰，只推进自己最核心的产出来巩固护城河。',
      '学会把“我来吧”替换成“我给你提供参考框架，具体执行由你来跟进”。',
    ],
    loveContext: {
      title: '亲密关系兜底总管',
      tags: ['#爱情定海神针', '#操心命恋人', '#温柔立规矩'],
      originalQuote: '每次吵架都忍不住先善后：“真拿你没办法，先抱一下，下不为例。”',
      authoredQuote: '嘴上说着懒得管你，转身已经悄悄把两个人的后路和周末安排得明明白白。',
      rarityLabel: '红尘稀缺·兜底恋人型',
      introAnalysis: '在恋爱里你是天生的关系托底者：遇到冷战主动破冰（F），习惯把伴侣的小情绪和麻烦事全扛下来（C），懂得温和沟通（H）又会给关系立下明确规矩（O）。',
      spoilerTeaser: '你的恋爱宿命克星正是【奔波儿灞型恋人】，面对他“油盐不进的装傻撤退”，你的破局关键其实在于……',
      previewTip: '【恋爱避坑先看 1 条】别把伴侣当成需要你24小时照顾的巨婴，偶尔装一次傻、把出主意的机会让给他，他才会真正心疼你的辛苦。',
      trueFormName: '紫竹林·红尘渡情净瓶法相',
      trueFormOrigin: '在亲密关系里，你就像手持净瓶的救火大总管，既能接住对方的情绪崩盘，又能理智稳住两人的现实生活，是公认最让人有安全感的伴侣。',
      psychAnalysis: '你在爱情里的核心驱动力是“掌控感下的温柔守护”。你很怕关系失控或互相折磨，所以习惯提前把坑填好、把架劝住。但长期单方面兜底，容易让另一半产生依赖甚至把你的付出当成理所当然。',
      scenes: [
        { scene: '两个人大吵一架陷入僵局，对方气鼓鼓不说话', reaction: '深吸一口气，先倒杯温水递过去：“行了先别气了，咱们把刚才卡住的点捋清楚再睡。”' },
        { scene: '纪念日或双方家长见面这种大事临近', reaction: '提前一周把餐厅、礼物、双方长辈忌口全列好清单，连备选方案都准备了两套。' },
        { scene: '伴侣突然工作受挫或家里出急事慌了神', reaction: '嘴上吐槽他平时不注意，手里早已开始联系熟人、出谋划策帮他把烂摊子稳稳接住。' },
      ],
      nobleMatch: {
        key: 'FCES',
        name: '孙悟空人格',
        brief: '嘴硬心软的直球恋人，你给足他安全感和台阶，他就会把全世界的偏爱都护给你。',
        script: '“外面的风雨你只管去闯，家里的事和情绪我来兜底，但回来记得要抱抱。”',
      },
      nemesisMatch: {
        key: 'RCHS',
        name: '奔波儿灞人格',
        brief: '一遇到正经矛盾就礼貌装傻打太极，专克你的操心与心软。',
        script: '“这件事的解决截止时间是今晚十点，你不表态我就按我的决定直接定了哦。”',
      },
      dualSoulStrategy: '当你的主魂遇上副席波动时，切忌“既想大度包容又憋着一肚子委屈”。把你的规矩意识（O）用在前头，约法三章后就放心撒手，别再替对方做完所有功课。',
      sanctuaryTips: [
        '立下“情绪AA制”：你可以安抚他的低落，但绝不无底线替他消化烂脾气。',
        '每周留出半天“只爱自己时间”，不回消息不操心对方的日程，专心充自己的电。',
        '把“没事我来弄”换成“这件事你打算怎么解决？需要我搭把手时叫我”。',
      ],
    },
  },
  {
    id: 2,
    key: 'FCHS',
    name: '白骨精人格',
    title: '高段位戏精社交派',
    tags: ['#高段位社交', '#情绪反击', '#灵活拿结果'],
    originalQuote: '懂示弱也会拿资源，被拆穿也不慌，优雅转身直奔下一站。',
    authoredQuote: '工位不是修道场，能用三句赞美撬动的资源绝不自己硬扛。',
    rarityLabel: '灵山稀缺·百变破局型',
    introAnalysis: '你是极少数把“主动破局（F）+ 结果导向（S）”与“高段位语言周旋（H）”融合得丝滑无比的人。你能精准捕捉人情缝隙，不吃哑巴亏，也绝不陷入死磕。',
    spoilerTeaser: '你的宿命工位克星正是【二郎神型】，他那双专治花哨的火眼金睛一旦盯上你，你必须立刻……',
    previewTip: '【免费先看 1 条锦囊】向上争取资源时，把“我需要帮助”包装成“这个项目能帮领导出彩，只差您这临门一脚”。',
    trueFormName: '白虎岭·千面幻形法相',
    trueFormOrigin: '三变真身只为破局取势，不拘一格。你在职场中的真身本质是“极高情商的资源转译者”，看透规则却不被僵化规则绑架，永远为自己留好下一站退路。',
    psychAnalysis: '你的内心比外表更清醒务实。你深知职场本质是价值交换与情绪价值博弈，因此擅长用“示弱、捧场、给台阶”换取实际利益（C）。但遇到极度较真、只认死理的对手时，过度包装反而容易引起对方戒备。',
    officeScenes: [
      { scene: '预算被砍半，其他组都在抱怨', reaction: '转头给财务和大老板递了杯咖啡，顺便把方案拆成“一阶段高光试点”，成功保住核心预算。' },
      { scene: '被同事当众质疑方案数据不够扎实', reaction: '立刻微笑点头：“老师看得真准！这块正好需要您那边的口径对齐，会后我单独向您请教。”' },
      { scene: '发现当前项目已经没有油水和晋升空间', reaction: '表面依旧积极配合，私下早已把人脉铺到新业务线，无缝丝滑转岗。' },
    ],
    nobleMatch: {
      key: 'FDHS',
      name: '太白金星人格',
      brief: '最懂你言外之意的顶级外联官，一唱一和能把全公司资源盘活。',
      script: '“太白老师，这事儿还得靠您出面递个话，事成之后功劳算咱们一起的！”',
    },
    nemesisMatch: {
      key: 'FDEO',
      name: '二郎神人格',
      brief: '冷面规矩控场派，完全不吃情绪价值这一套，专拆你的台。',
      script: '面对二郎神，立刻收起铺垫与客套，直接甩出三行加粗数据和明确交付时间表。',
    },
    dualSoulStrategy: '你的灵活性是最大武器，但在高规矩场合（O 轴）需要适度收敛“戏份”。留好关键节点的书面确认，既保住人情面子，又防住事后翻脸。',
    sanctuaryTips: [
      '面对强硬派或技术派，少用形容词，多用“时间+数字+交付物”建立可信度。',
      '建立自己的“硬核底牌技能”，让社交周旋成为放大器而非唯一依靠。',
      '情绪波动时先离开工位五分钟，绝不在气头上把牌打明。',
    ],
    loveContext: {
      title: '高段位钓系恋爱大师',
      tags: ['#钓系天花板', '#高情商拿捏', '#清醒不恋爱脑'],
      originalQuote: '懂撒娇也会给甜头，察觉不对劲就优雅抽身，绝不吊死在一棵树上。',
      authoredQuote: '谈恋爱讲究的是势均力敌的推拉，能用三句夸奖哄来的偏爱绝不苦苦哀求。',
      rarityLabel: '红尘稀缺·千面钓系型',
      introAnalysis: '在亲密关系里你是把“主动出击（F）+ 看重体验结果（S）”与“高段位话术推拉（H）”玩得最丝滑的人。你很懂怎么提供情绪价值，也永远为自己留着体面退场的主动权。',
      spoilerTeaser: '你的恋爱宿命克星正是【二郎神型恋人】，他那套“完全不吃撒娇只讲冷冰冰事实”的直男直女逻辑，最容易……',
      previewTip: '【恋爱避坑先看 1 条】遇到真正想长久走下去的真诚木讷派，适当收起一半试探与小剧场，直接说想要什么反而更管用。',
      trueFormName: '白虎岭·千面红尘幻形法相',
      trueFormOrigin: '恋爱中的你像一只自带氛围感滤镜的九尾灵狐，能精准捕捉对方的软肋与需求，既让人欲罢不能，又在核心利益上保持绝对清醒。',
      psychAnalysis: '你的内心比外表看起来更理智独立。你享受恋爱带来的悸动与偏爱，但绝不允许自己沦为卑微的讨好者。唯一需要注意的是，过多的包装与推拉有时会让慢热的伴侣感到捉摸不透、缺乏安全感。',
      scenes: [
        { scene: '想要对方买单某个心仪礼物或安排约会', reaction: '先狠狠夸赞他上次眼光绝佳，再顺手发去链接：“你挑的肯定比我好看，帮我选一个呗。”' },
        { scene: '吵架被对方指出小毛病有点下不来台', reaction: '眼眶微红笑着认怂：“哎呀还不都是太在乎你才这样，你就这么凶我呀？”瞬间反客为主。' },
        { scene: '发现对方开始敷衍冷淡、明显没那么上心', reaction: '表面依旧笑嘻嘻不吵不闹，私下早已收回所有真心和精力，随时准备丝滑换人。' },
      ],
      nobleMatch: {
        key: 'FDHS',
        name: '太白金星人格',
        brief: '最懂你言外之意与小情趣的顶级搭档，你们俩谈恋爱每天都像演偶像剧，氛围感拉满。',
        script: '“宝贝今天辛苦啦，想吃哪家餐厅？我早就把位置和惊喜都备好啦！”',
      },
      nemesisMatch: {
        key: 'FDEO',
        name: '二郎神人格',
        brief: '铁面无私的直线条恋人，你的撒娇和话术在他面前统统失效，分分钟给你冷场。',
        script: '面对直线条恋人，收起弯弯绕绕的暗示，直接把诉求摊开说反而能赢得他的尊重。',
      },
      dualSoulStrategy: '你的高情商是亲密关系的润滑剂，但真正稳固的长久关系不能只靠“技巧”。在值得信赖的人面前露出一半笨拙的真心，你会收获更踏实的偏爱。',
      sanctuaryTips: [
        '面对真诚木讷的伴侣，少用反话试探，直白表达“我需要你抱抱/陪我”。',
        '保留自己的独立圈子与财务底气，这是你永远保持松弛魅力的根基。',
        '别为了赢下某次推拉博弈而错失真正对你好的人。',
      ],
    },
  },
  {
    id: 3,
    key: 'FCEO',
    name: '铁扇公主人格',
    title: '暴躁护短掀桌派',
    tags: ['#边界感天花板', '#不好惹实干派', '#护短第一名'],
    originalQuote: '平日自己扛下所有烂摊子，被奇葩踩到底线直接一芭蕉扇扇飞。',
    authoredQuote: '我的温柔只留给懂规矩的自己人，踩过红线就别怪芭蕉扇不长眼。',
    rarityLabel: '火焰山·镇山烈焰型',
    introAnalysis: '你是团队里最靠谱也最不好惹的实力派。平时自己扛事（C）、按规矩留痕（O），但只要有人试图占便宜或越界甩锅，你的直球反击（E+F）会瞬间教对方做人。',
    spoilerTeaser: '你的宿命工位克星正是【牛魔王型】，他那种“家里着火还出门喝酒”的顶级钝感，会把你气到……',
    previewTip: '【免费先看 1 条锦囊】在暴怒掀桌前先默数三秒：把“你这人怎么这样”换成“按制度第 X 条，这事不在我职责内”，杀伤力翻倍且不留把柄。',
    trueFormName: '翠云山·罗刹女芭蕉法相',
    trueFormOrigin: '罗刹女真身坐镇芭蕉洞，一扇熄火、二扇生风、三扇直上九霄。你从不主动挑事，但自带“惹我代价极高”的威慑气场，是自己人最稳的靠山。',
    psychAnalysis: '你的高标准既是对自己（C+O），也是对周围人的要求。你痛恨虚伪、拖延和不守承诺，因此容易被“不靠谱的猪队友”点燃怒火。学会把情绪火力精准转化为制度施压，你的职场权威感会更上一层楼。',
    officeScenes: [
      { scene: '外包或合作方交了一坨糊弄人的初稿', reaction: '当场在群里逐条标红打回：“按合同标准重做，今晚十点前我看不到修改版就直接走违约流程。”' },
      { scene: '自家组员被别的部门欺负背锅', reaction: '立刻冲到对方工位或拉大会对线：“我的人我来教，轮不到外人指手画脚，把证据拿出来！”' },
      { scene: '长期忍受某个奇葩同事的甩锅', reaction: '忍到临界点后整理好完整时间线邮件抄送全员，一战封神让对方彻底闭嘴。' },
    ],
    nobleMatch: {
      key: 'FCHO',
      name: '观音人格',
      brief: '唯一能真正读懂你背后委屈与辛苦的人，既能帮你顺毛又能替你兜底。',
      script: '“这事按规矩确实对方理亏，不过咱们先把核心结果拿稳，剩下的我来帮你协调。”',
    },
    nemesisMatch: {
      key: 'RDEO',
      name: '牛魔王人格',
      brief: '任你急得跳脚他自岿然不动约酒局，一拳打在棉花上的无力感拉满。',
      script: '对付牛魔王千万别指望他主动着急，直接设定“逾期自动升级汇报”的硬性闹钟机制。',
    },
    dualSoulStrategy: '你的护短与实干让你极受信任，但别因为“看不过眼”就把所有烂活都揽回自己洞府。把芭蕉扇用来“挡掉无理需求”，而不是“自己熬夜善后”。',
    sanctuaryTips: [
      '把发火前的话先敲在记事本里冷却 5 分钟，删掉情绪词只留事实与规则，照样一击必杀。',
      '护短也要设限：帮组员挡外部冷箭，但内部复盘必须让他们自己学会扛责。',
      '下班后彻底切断工作群，用高强度运动或美食快速排空白天积攒的火气。',
    ],
    loveContext: {
      title: '护短直球小辣椒',
      tags: ['#恋爱护短狂魔', '#零容忍底线', '#嘴硬心软'],
      originalQuote: '平时把家里打理得妥妥帖帖，踩到我底线直接一脚踢出家门。',
      authoredQuote: '我的人只有我能欺负，外人敢说半句不是直接掀桌；但你也别拿我的好当软柿子。',
      rarityLabel: '火焰山·炽烈护短型',
      introAnalysis: '在感情里你是极其靠谱又不好惹的烈焰恋人。平时自己扛下生活琐事（C）、守住忠贞底线（O），但只要对方敷衍越界或异性边界不清，你的直球开火（E+F）会瞬间让他清醒。',
      spoilerTeaser: '你的恋爱宿命克星正是【牛魔王型恋人】，他那种“你气得跳脚他还在外面淡定喝酒”的钝感，会把你气到……',
      previewTip: '【恋爱避坑先看 1 条】发火前先把“你每次都这样”换成“今天这件事让我很受伤”，刀子嘴少说两句狠话，伴侣才听得进你的委屈。',
      trueFormName: '翠云山·炽焰护心罗刹法相',
      trueFormOrigin: '坐镇两人小窝的绝对女皇/男主，爱憎分明从不玩虚的。对内护短到极致、把伴侣宠成宝，对外寸步不让，专治各种装傻与欺负。',
      psychAnalysis: '你在爱情里最看重“忠诚、担当与确定性”。因为自己付出了十成真心，所以极度痛恨敷衍和欺骗。但脾气一上来容易口不择言，事后自己又偷偷心疼对方，学会把火气变成清晰的需求表达是关键。',
      scenes: [
        { scene: '伴侣在外面受了长辈或朋友的委屈', reaction: '二话不说直接冲在最前面帮他怼回去：“我的人轮得到你们指手画脚？”护短值拉满。' },
        { scene: '发现对象半夜还跟暧昧不清的异性聊天', reaction: '当场把手机拍在桌上：“要么现在当面删了立规矩，要么今天咱俩收拾行李各走各的！”' },
        { scene: '冷战没超过两小时看着对方可怜巴巴的样子', reaction: '嘴上还骂着“活该”，手里已经顺手给他点好了最爱吃的夜宵。' },
      ],
      nobleMatch: {
        key: 'FCHO',
        name: '观音人格',
        brief: '唯一能接住你全部小脾气、又能看穿你强硬外表下委屈的人，既能顺毛又能给你稳稳的家。',
        script: '“我知道你是急了才说重话，先喝口水消消气，这件事确实是我疏忽了。”',
      },
      nemesisMatch: {
        key: 'RDEO',
        name: '牛魔王人格',
        brief: '任你急得原地爆炸他自岿然不动去约酒局，一拳打在棉花上的窒息感拉满。',
        script: '对付钝感恋人别靠吼，直接给他发明确的时间表和后果底线，逾期直接执行。',
      },
      dualSoulStrategy: '你的热烈与坦荡是感情里最珍贵的火种，但别用“翻脸威胁”代替“撒娇示弱”。偶尔承认一句“我其实很怕你不重视我”，比扇十次芭蕉扇更能拿捏对方。',
      sanctuaryTips: [
        '吵架时不翻旧账、不说“分手/滚”，只针对眼前这一件事把委屈说透。',
        '别因为看不惯对方动作慢就大包大揽全部家务，留一半让他自己学会照顾你。',
        '火气上头时先出门散步十五分钟，冷静下来再沟通效率翻倍。',
      ],
    },
  },
  {
    id: 4,
    key: 'FCES',
    name: '孙悟空人格',
    title: '傲娇破局卷王',
    tags: ['#能力天花板', '#口嫌体正直', '#直球破局'],
    originalQuote: '嘴上天天喊“烦死了不干了”，手底下还是最快把事摆平。',
    authoredQuote: '别跟我谈虚头巴脑的流程，把最硬的骨头指给我，三分钟啃完收工。',
    rarityLabel: '花果山·齐天破局型',
    introAnalysis: '你是天生的硬核破局者（F+C+S），讨厌冗长繁文缛节（S），习惯直球表达（E）。虽然嘴上总吐槽想回花果山，但一旦遇到真难题，你的好胜心和责任感会让你最快交出漂亮答卷。',
    spoilerTeaser: '你的宿命工位克星正是【如来佛祖型】，他那套“八十一难顶层大流程”会把你困在五指山下……',
    previewTip: '【免费先看 1 条锦囊】每次又想“全包全揽最快搞定”时，先留 20% 给需求方自己填表，别让你的高效率变成别人摸鱼的温床。',
    trueFormName: '花果山·齐天大圣斗战法相',
    trueFormOrigin: '如意金箍棒在手，上闹凌霄下定妖魔，真身乃是天地灵石所化的纯阳战力。你不怕苦不怕难，唯独受不了委屈、画饼和低效官僚。',
    psychAnalysis: '你的核心痛点是“能力太强但极度讨厌被束缚与不被尊重”。只要领导给足信任和空间，你能以一当十；一旦被微管理、天天填无意义表格，你的反骨就会瞬间觉醒。',
    officeScenes: [
      { scene: '项目卡死三天没人解决', reaction: '皱着眉骂了句“真麻烦”，然后戴上耳机狂敲两小时直接把核心代码/方案跑通。' },
      { scene: '领导开会又在画空泛大饼', reaction: '当场忍不住举手打断：“老板，这事儿落地到底需要几个人、给多少预算、谁拍板？”' },
      { scene: '明明想摸鱼，看到同事做得太烂实在看不下去', reaction: '抢过键盘：“算了算了放着我来，看你弄得我都着急！”' },
    ],
    nobleMatch: {
      key: 'FDHO',
      name: '唐僧人格',
      brief: '能给你明确价值感与大方向的领路人，把你从琐碎杂事里解放出来。',
      script: '“大方向和外部汇报我来顶着，这块最难的攻坚战，非你出手不可！”',
    },
    nemesisMatch: {
      key: 'RDHO',
      name: '如来佛祖人格',
      brief: '永远高坐灵山用宏观流程和八十一难考核把你拿捏得死死的。',
      script: '在顶层架构面前硬顶吃亏，学会用“已完成阶段战果”去换取流程豁免权。',
    },
    dualSoulStrategy: '你的战斗力冠绝三界，但要警惕“只顾低头打怪，忘了抬头留痕（O 轴）”。关键战果一定要发邮件同步大群，别让功劳被会写周报的人摘桃子。',
    sanctuaryTips: [
      '把“口头解决”升级为“群里发一句战果总结”，只需 30 秒就能防住 90% 的甩锅与抢功。',
      '拒绝无效内卷：分清哪些是“核心战功”，哪些是“打杂消耗”，后者直接按标准推掉。',
      '给自己找一个只看结果、不废话的舞台，你才能发挥出 200% 的神通。',
    ],
    loveContext: {
      title: '嘴硬心软直球恋人',
      tags: ['#口嫌体正直', '#直球偏爱王', '#霸道护短'],
      originalQuote: '嘴上天天喊“烦死了别粘着我”，行动上却最快把你想要的送到手边。',
      authoredQuote: '别跟我玩那些猜来猜去的恋爱套路，喜欢就是喜欢，不爽就当场说开。',
      rarityLabel: '花果山·炽烈直球型',
      introAnalysis: '恋爱中的你是个十足的“行动派傲娇”。不喜欢磨磨唧唧的仪式感（S），有话直说从不憋着（E），嘴上嫌对方麻烦，真出事时永远第一个冲上去扛下所有（F+C）。',
      spoilerTeaser: '你的恋爱宿命克星正是【如来佛祖型恋人】，他那种“永远高高在上用大道理和规矩框住你”的姿态，会让你……',
      previewTip: '【恋爱避坑先看 1 条】直球固然爽快，但伴侣难过时别急着帮他解决问题，先闭嘴抱一抱、顺着他说两句软话，效果翻倍。',
      trueFormName: '花果山·齐天赤诚斗战法相',
      trueFormOrigin: '真心爱上一个人时，你会恨不得把整个花果山的果子都摘来塞给他，唯独受不了被冷暴力、被敷衍和被条条框框管死。',
      psychAnalysis: '你的爱意炽烈且纯粹，最讨厌猜忌和弯弯绕绕。你用“解决实际问题”来表达爱，但有时语气太冲、缺乏耐心，容易让敏感型的伴侣误以为你在嫌弃他。',
      scenes: [
        { scene: '对象深夜加班没吃晚饭或突然生病', reaction: '嘴上念叨“怎么这么不会照顾自己”，转头二十分钟已经拎着热粥和药站在他楼下。' },
        { scene: '吵架时对方一言不发开始冷暴力', reaction: '直接忍不了冲过去：“有话当面吵个痛快，摆着一张臭脸给谁看呢！”' },
        { scene: '被伴侣随口夸了一句“今天真靠谱”', reaction: '表面装作云淡风轻“小意思”，嘴角却早就忍不住翘到天上去了。' },
      ],
      nobleMatch: {
        key: 'FDHO',
        name: '唐僧人格',
        brief: '唯一能用温柔与坚定念住你心猿意马的人，他懂你的骄傲，也给你最踏实的归属。',
        script: '“外面的世界太吵了，只要你回头，我一直都在这儿等着你。”',
      },
      nemesisMatch: {
        key: 'RDHO',
        name: '如来佛祖人格',
        brief: '永远居高临下用宏观大道理压你一头，让你觉得自己像被压在五指山下喘不过气。',
        script: '遇到说教型伴侣千万别硬顶消耗，直接约法三章“不许当老师给我上课”。',
      },
      dualSoulStrategy: '你的赤诚和行动力无人能敌，但恋爱不是打怪升级。学会在伴侣面前示弱一两次，让对方也有机会保护你，这段关系才会更平衡长久。',
      sanctuaryTips: [
        '把“怎么这么笨”换成“放着我来，你去歇着”，少一句吐槽多十倍甜蜜。',
        '遇到冷战别硬逼对方立刻开口，给自己和对方留半小时喘息空间。',
        '找一个能接住你直球热情、不爱玩心眼的伴侣，你们会甜到发齁。',
      ],
    },
  },
  {
    id: 5,
    key: 'FDHO',
    name: '唐僧人格',
    title: '愿景定调指挥官',
    tags: ['#精神领袖', '#原则定调者', '#调度大师'],
    originalQuote: '自己坚定守住核心底线，遇事擅长调度强力队友去破局。',
    authoredQuote: '我不一定亲自挥棒打怪，但我能决定这支队伍究竟去不去西天。',
    rarityLabel: '大唐东土·金蝉定调型',
    introAnalysis: '你拥有极强的原则定力与大局推进欲（F+O），同时懂得通过调度外援（D）与高频沟通（H）凝聚团队。你不轻易被琐碎细节带偏，天生适合做团队的定海方向盘。',
    spoilerTeaser: '你的宿命工位克星正是【哪吒型】，遇到这位“不吃画饼当场翻脸”的反骨顶流，你必须……',
    previewTip: '【免费先看 1 条锦囊】给硬核队友派活时，少讲宏大愿景，直接给“明确边界 + 实打实的资源/回报承诺”。',
    trueFormName: '灵山二弟子·金蝉子法相',
    trueFormOrigin: '九环锡杖定风波，锦襕袈裟护心脉。真身乃如来座下二弟子金蝉子转世，核心天赋在于“在极其混乱的取经路上，用坚定信念把一群散兵游勇捏成铁军”。',
    psychAnalysis: '你的优势在于“看得远、守得住、能聚人”，但盲区在于有时会因为过于执着理想蓝图（O）与说教沟通（H），让实干派觉得“不够接地气”甚至产生抵触情绪。',
    officeScenes: [
      { scene: '团队连续加班士气低落', reaction: '立刻组织复盘对齐会，重申项目长期价值，同时精准安抚每位核心骨干的情绪。' },
      { scene: '客户提出违背底线的无理要求', reaction: '温和但极其坚定地回绝：“这一步我们可以配合优化，但核心原则绝不退让。”' },
      { scene: '新项目千头万绪不知从何下手', reaction: '迅速画出目标路线图，把技术、运营、设计各路神仙按特长排兵布阵。' },
    ],
    nobleMatch: {
      key: 'RCHO',
      name: '沙悟净人格',
      brief: '最稳健的托底搭档，你说东他绝不往西，默默把你的想法变成现实。',
      script: '“这件事的节奏和细节全靠你把关，有你在后面托底我才敢往前冲。”',
    },
    nemesisMatch: {
      key: 'FDES',
      name: '哪吒人格',
      brief: '完全不吃愿景与道理这一套，一句话不对付当场给你掀翻会议室。',
      script: '对哪吒直接用“目标结果 + 自由度授权”交换，千万别开启长篇大论说教模式。',
    },
    dualSoulStrategy: '作为指挥官，要时刻警惕“只定调不下场”带来的悬浮感。关键时刻亲自下场帮团队解决一两次具体卡点，凝聚力会瞬间翻倍。',
    sanctuaryTips: [
      '把“为什么做”压缩到 3 分钟讲完，把 80% 篇幅留给“谁来做、怎么赏”。',
      '允许不同性格的队友用他们自己的方式完成目标，抓大放小。',
      '定期倾听一线实干者的吐槽，避免陷入信息茧房。',
    ],
    loveContext: {
      title: '走心长情定调者',
      tags: ['#奔着结婚去', '#深情原则派', '#精神共鸣控'],
      originalQuote: '自己坚定守住爱情底线，遇事擅长拉着伴侣对齐未来的每一步。',
      authoredQuote: '不以长远走下去为目的的恋爱，对我来说都是在浪费彼此的真心。',
      rarityLabel: '大唐东土·长情定调型',
      introAnalysis: '在亲密关系里，你是极其看重精神契合与长远规划的人（F+O）。你愿意高频沟通磨合（H），也懂得给足伴侣信任去各自成长（D），只要底线不破，就能一直坚定走下去。',
      spoilerTeaser: '你的恋爱宿命克星正是【哪吒型恋人】，他那种“听不进半句道理、一言不合就掀翻桌子”的性子，会让你……',
      previewTip: '【恋爱避坑先看 1 条】伴侣下班只想躺平放空时，千万别开启“深度谈心模式”给他规划未来三年，先陪他吃顿火锅比啥都强。',
      trueFormName: '灵山二弟子·金蝉长情法相',
      trueFormOrigin: '取经路上九死一生也不改初衷，对应到爱情里就是“一旦认定一个人，就会把两个人的未来蓝图刻在心里认真经营”。',
      psychAnalysis: '你渴望有深度、有原则、能共同成长的伴侣关系。你的安全感来源于“双方目标一致”，但有时因为太爱讲道理、太看重“应该怎样”，容易让伴侣觉得像在面对班主任，产生无形的压迫感。',
      scenes: [
        { scene: '刚恋爱几个月聊到以后', reaction: '认真拉着对方坐下来，从城市定居、消费观念到要不要养猫聊了个遍。' },
        { scene: '两个人吵架陷入情绪旋涡', reaction: '先稳住情绪温柔开口：“咱们先不发脾气，把各自的底线和想法摊开对齐一下。”' },
        { scene: '遇到家里长辈反对这段感情', reaction: '表面温和有礼，内心极其坚定地握紧伴侣的手，绝不动摇半分。' },
      ],
      nobleMatch: {
        key: 'RCHO',
        name: '沙悟净人格',
        brief: '最稳健踏实的伴侣，你规划未来他默默落地，把柴米油盐过成最安心的日常。',
        script: '“你定的方向我都支持，家里琐事有我在后面稳稳托着呢。”',
      },
      nemesisMatch: {
        key: 'FDES',
        name: '哪吒人格',
        brief: '最烦听长篇大论和未来画饼，你一讲道理他当场甩门而出。',
        script: '跟反骨恋人沟通，直接把长篇大论压缩成三句实实在在的承诺和行动。',
      },
      dualSoulStrategy: '走心长情固然难得，但爱情也需要“没心没肺的废话和玩闹”。偶尔放下那些宏大的未来规划，陪对方做一件毫无意义但很快乐的小事吧。',
      sanctuaryTips: [
        '把“你应该怎么改”换成“我这样感受会舒服很多”，减少说教感。',
        '允许伴侣有偶尔偷懒、不想进步的摆烂时刻，别用高标准绑架彼此。',
        '找一个同样看重承诺与沟通的伴侣，你们的感情会越陈越香。',
      ],
    },
  },
  {
    id: 6,
    key: 'FDHS',
    name: '太白金星人格',
    title: '顶级端水外联大师',
    tags: ['#顶级端水大师', '#资源协调官', '#人脉润滑剂'],
    originalQuote: '哪里有火往哪跑，擅长拉通各方给台阶：“他也不容易，先这么着。”',
    authoredQuote: '世上没有摆不平的局，如果有，那一定是台阶铺得还不够宽。',
    rarityLabel: '凌霄殿·金牌和事佬型',
    introAnalysis: '你是天生的跨界连接器（F+D+H+S）。你厌恶死板流程（S），擅长在各方利益冲突时迅速递出台阶（H），把死局盘活，同时绝不傻傻地把麻烦揽到自己身上（D）。',
    spoilerTeaser: '你的宿命工位克星正是【铁扇公主型】，你习惯性的端水安抚在她眼里就是“和稀泥”，下一秒就会……',
    previewTip: '【免费先看 1 条锦囊】两边劝架时，别只说“都不容易”，要明确给出“各自让一步后能共同拿到的好处”。',
    trueFormName: '天庭御前·长庚星君法相',
    trueFormOrigin: '手执拂尘游走天庭与花果山之间，既能代表玉帝招安，又能让猴王觉得倍有面子。真身核心在于“把对立冲突转化为合作共赢的顶级外交艺术”。',
    psychAnalysis: '你极度擅长察言观色与利益撮合，因此在复杂组织中极度吃香。但长期习惯“端水”与“灵活变通（S）”，容易让原则性强的人觉得你缺少立场，甚至在两边不讨好时陷入两头受气。',
    officeScenes: [
      { scene: '产品经理和研发在群里吵得不可开交', reaction: '分别私聊两人递台阶，十分钟后拉了个小会，两边居然握手言和开始改需求。' },
      { scene: '大老板丢来一个几乎不可能完成的跨部门指标', reaction: '笑呵呵应下，转头就找各路熟人置换资源，硬是拼凑出一套可落地的折中方案。' },
      { scene: '遇到难缠的甲方爸爸卡验收', reaction: '一通电话聊得对方心花怒放，顺手把尾款签字流程给推进了。' },
    ],
    nobleMatch: {
      key: 'RDHO',
      name: '如来佛祖人格',
      brief: '顶层掌舵者最需要你这种能把高层意图丝滑落地、又不惹乱子的外联官。',
      script: '“领导的全局思路非常高明，下面具体沟通磨合的苦差事交给我来跑！”',
    },
    nemesisMatch: {
      key: 'FCEO',
      name: '铁扇公主人格',
      brief: '暴躁护短且死认规矩，你一和稀泥她直接抄起芭蕉扇连你一起扇飞。',
      script: '面对铁扇公主绝不端水，先站在她的立场承认对方确实过分，再谈怎么帮她出气。',
    },
    dualSoulStrategy: '端水是一门艺术，但前提是你自己手里得有一块“不可替代的核心业务/资源”。别只做传话筒，要把每次撮合都沉淀成自己的影响力资产。',
    sanctuaryTips: [
      '重要的跨部门口头约定，会后一定要发一句群确认，避免事后两边翻脸你不占理。',
      '遇到纯粹的恶意甩锅，学会礼貌但坚定地说“这块超出了我的协调权限”。',
      '保护好自己的情绪能量，下班后别再帮别人当免费情绪垃圾桶。',
    ],
    loveContext: {
      title: '高甜端水哄人精',
      tags: ['#顶级情绪价值', '#哄人天花板', '#人情练达'],
      originalQuote: '哪里有火往哪哄，两边长辈和对象都被你伺候得舒舒服服：“他也不容易嘛。”',
      authoredQuote: '谈恋爱讲究的是开开心心，能用一句甜话和一顿宵夜解决的矛盾绝不过夜。',
      rarityLabel: '凌霄殿·蜜糖和事佬型',
      introAnalysis: '你是恋爱里的顶级氛围组与润滑剂（F+D+H+S）。你最烦死板教条和冷战（S），极度擅长察言观色、给足情绪价值（H），既能哄得对象心花怒放，又能摆平双方朋友圈与长辈。',
      spoilerTeaser: '你的恋爱宿命克星正是【铁扇公主型恋人】，你习惯性的打圆场和稀泥在她眼里就是“没立场”，下一秒就会……',
      previewTip: '【恋爱避坑先看 1 条】遇到原则性冲突时千万别两边讨好和稀泥，坚定地站在伴侣这边表个态，比送十份礼物都管用。',
      trueFormName: '天庭御前·长庚月老法相',
      trueFormOrigin: '手执拂尘笑看红尘，最懂人情冷暖与言语分寸。和你谈恋爱几乎没有尴尬冷场的时候，如沐春风。',
      psychAnalysis: '你天生擅长营造轻松愉快的恋爱氛围，非常照顾别人的面子和情绪。但因为习惯性“端水”和回避正面冲突（D），有时会让伴侣觉得你不够交心，或者在婆媳/亲友矛盾里显得缺少担当。',
      scenes: [
        { scene: '伴侣和你的好朋友/家人之间气氛有点微妙', reaction: '左右逢源几句俏皮话外加互相送小礼物，十分钟后两边相谈甚欢。' },
        { scene: '对象生气鼓着腮帮子不理人', reaction: '笑嘻嘻凑上去递台阶：“哎呀小祖宗别气了，今天错全在我，罚我请你吃大餐好不好？”' },
        { scene: '聊到未来沉重现实问题时', reaction: '巧妙把话题引向轻松有趣的日常，既不冷场又完美避开正面交锋。' },
      ],
      nobleMatch: {
        key: 'RDHS',
        name: '猪八戒人格',
        brief: '两个追求快乐和松弛的灵魂凑一起，每天吃喝玩乐绝不闹心，神仙眷侣不过如此。',
        script: '“别提那些烦心事了，今晚去吃顿好的，咱们开心最重要！”',
      },
      nemesisMatch: {
        key: 'FCEO',
        name: '铁扇公主人格',
        brief: '最讨厌你打太极和稀泥，她要的是明确态度，你越哄她火越大。',
        script: '面对烈焰恋人先收起俏皮话，明确表态“这件事确实对方不对，我站你这边”。',
      },
      dualSoulStrategy: '高情商哄人能维持表面和平，但亲密关系需要偶尔的“真刀真枪把委屈说透”。别总当那个只负责笑的开心果，允许自己也有不高兴的权利。',
      sanctuaryTips: [
        '关键时刻必须明确护着自己人，绝不在外人面前为了面子委屈伴侣。',
        '别把自己的真实委屈都藏在笑脸后面，憋久了照样会突然想撤退。',
        '找一个能看穿你强颜欢笑、反过来哄你开心的人，你会爱得更松弛。',
      ],
    },
  },
  {
    id: 7,
    key: 'FDEO',
    name: '二郎神人格',
    title: '冷面规矩控场派',
    tags: ['#冷面控场王', '#高阶边界感', '#只认专业'],
    originalQuote: '听调不听宣，按自己原则稳准狠控场，无意义会议一律静默屏蔽。',
    authoredQuote: '少跟我套近乎，拿事实、数据和规矩说话，我的时间只留给硬核对手。',
    rarityLabel: '灌江口·显圣真君型',
    introAnalysis: '你是团队里气场最冷峻清醒的秩序掌控者（F+D+E+O）。你从不搞虚头巴脑的社交周旋（E），只按专业标准与制度规则办事（O），该出手时稳准狠（F），该切割时毫不手软（D）。',
    spoilerTeaser: '你的宿命工位克星正是【白骨精型】，面对她层出不穷的情绪套路与花哨包装，你最容易……',
    previewTip: '【免费先看 1 条锦囊】对不靠谱的同事不必当众黑脸冷嘲，直接发一份“带截止时间的书面 checklist”，既专业又能把他逼入绝境。',
    trueFormName: '灌江口·清源妙道真君法相',
    trueFormOrigin: '额间天眼洞穿虚妄，三尖两刃刀斩断纠缠，身旁哮天犬紧盯细节漏洞。真身象征“绝对理性、高阶边界感与不依附强权的独立专业权威”。',
    psychAnalysis: '你天生反感低效社交与情绪绑架，安全感来源于“专业过硬”与“规则清晰”。这让你极难被 PUA，但也容易因为太冷面、太直接，让玻璃心同事觉得难以接近甚至误以为你有敌意。',
    officeScenes: [
      { scene: '长达两小时的务虚洗脑会', reaction: '全程面无表情静音处理手头核心业务，被点名时用三句话精准直击要害结束战斗。' },
      { scene: '有人拿着漏洞百出的方案来求过审', reaction: '天眼一扫标出五处硬伤：“逻辑不闭环，改完再来找我，下一位。”' },
      { scene: '上面试图用人情关系塞个不靠谱的人进来', reaction: '冷冷按考核标准打分，丝毫不留情面：“能力不达标，我这里不收。”' },
    ],
    nobleMatch: {
      key: 'RCES',
      name: '小白龙人格',
      brief: '同样高冷、靠谱、不废话的沉默大 C 位，你们之间一个眼神就能达成默契。',
      script: '“需求文档发你了，按老规矩办，有任何卡点直接找我。”',
    },
    nemesisMatch: {
      key: 'FCHS',
      name: '白骨精人格',
      brief: '最烦满嘴跑火车、靠套路和示弱拿资源的戏精，看一次血压飙升一次。',
      script: '拒绝私下口头沟通，所有要求一律走正式工单和邮件记录，让她无空可钻。',
    },
    dualSoulStrategy: '你的高冷专业是极强的护城河，但偶尔在关键战友面前展现 10% 的“冷幽默”或一句简单认可，能让你省去很多不必要的沟通阻力。',
    sanctuaryTips: [
      '把“这方案不行”升级为“满足 A 和 B 两个条件即可通过”，减少无谓对立。',
      '保持“听调不听宣”的独立性，同时学会向上级简短同步你的核心战果。',
      '独处是你最好的充电方式，周末尽量谢绝无效饭局。',
    ],
    loveContext: {
      title: '高冷专一守界派',
      tags: ['#高阶边界感', '#清醒深情', '#行动派专一'],
      originalQuote: '不爱说甜言蜜语，无意义醋局一律免谈，但认定了就稳准狠护你周全。',
      authoredQuote: '少跟我玩欲擒故纵的小把戏，我的真心只留给同样坦荡靠谱的人。',
      rarityLabel: '灌江口·冷面专一型',
      introAnalysis: '在爱情里你是极其清醒、自带结界的独立恋人（F+D+E+O）。你不吃情绪绑架和套路（E），讲究互相尊重的边界与底线（O），嘴上冷峻话不多，但该出手护短时绝不手软（F）。',
      spoilerTeaser: '你的恋爱宿命克星正是【白骨精型恋人】，面对她层出不穷的撒娇试探与恋爱小剧场，你最容易……',
      previewTip: '【恋爱避坑先看 1 条】在伴侣面前不必时刻保持“绝对理性法官”人设，偶尔一句笨拙的“我想你了”，能瞬间融化他积攒半个月的委屈。',
      trueFormName: '灌江口·清源守界真君法相',
      trueFormOrigin: '听调不听宣的独立神君，在感情里从不依附谁，也不允许谁乱闯自己的精神领地；一旦动了真情，就是一辈子不动摇的铁汉柔情。',
      psychAnalysis: '你对安全感的需求建立在“彼此独立且忠诚”之上。你极度反感查岗、翻手机和情绪化作闹，因此有时会显得过于冷漠。其实你的深情全藏在实打实的行动与细节记挂里。',
      scenes: [
        { scene: '对象半夜突然发来一大段小作文试探你的态度', reaction: '皱眉看完直击重点：“你到底想让我做什么？直接说，别拐弯抹角。”' },
        { scene: '两人各自忙工作一整天没发消息', reaction: '完全不觉得焦虑，晚上视频时简短分享两句重点，安稳又省心。' },
        { scene: '发现有人在背后欺负或算计你的另一半', reaction: '冷着脸不动声色收集好证据，直接替对方把麻烦彻底摆平。' },
      ],
      nobleMatch: {
        key: 'RCES',
        name: '小白龙人格',
        brief: '同样高冷、纯粹、不爱废话的灵魂伴侣，彼此给足独立空间，默契度拉满。',
        script: '“不用天天汇报行踪，我知道你忙，晚上回来吃顿热饭就行。”',
      },
      nemesisMatch: {
        key: 'FCHS',
        name: '白骨精人格',
        brief: '天天玩推拉试探和情绪小剧场，看一次你头疼一次，完全不在一个频道。',
        script: '面对戏精恋人，直接用最平静的语气设定底线：“有事直说，我不猜心思。”',
      },
      dualSoulStrategy: '高冷和边界感能帮你过滤掉 90% 的烂桃花，但面对真心爱你的人，记得多给出一点口头肯定与温度。爱不仅要心里有，还得让对方听得见。',
      sanctuaryTips: [
        '把“这有什么好哭的”换成“先别哭，我在这儿听你说”。',
        '每周固定留出一段完全放下工作和手机的二人独处时光。',
        '学会用行动之外的小惊喜（哪怕只是一句直白夸奖）来给感情保温。',
      ],
    },
  },
  {
    id: 8,
    key: 'FDES',
    name: '哪吒人格',
    title: '直球破局反骨顶流',
    tags: ['#我命由我不由老板', '#直球破局', '#反画饼先锋'],
    originalQuote: '不吃画饼那一套，遇事直接直球开麦破局，拒绝一切虚头巴脑。',
    authoredQuote: '别跟我讲什么行业大势和长期主义，先把今天的尊严和钱算清楚。',
    rarityLabel: '陈塘关·莲花反骨型',
    introAnalysis: '你是天生的破壁者（F+D+E+S），对虚伪流程（S）和职场画饼有着本能的生理厌恶。你敢于直球开麦（E），行动果断（F），绝不替别人背不属于自己的黑锅（D）。',
    spoilerTeaser: '你的宿命工位克星正是【土地公型】，看着他“锅还没掉下来就先道歉”的样子，你会急到……',
    previewTip: '【免费先看 1 条锦囊】直球开麦前先确认“自己手里有筹码或退路”，把情绪化顶撞变成“有理有据的掀桌”。',
    trueFormName: '乾坤圈·三头六臂莲花法相',
    trueFormOrigin: '脚踏风火轮，身披混天绫，剔骨还父重塑莲花真身。象征“不被任何既得利益与道德绑架驯化的极致独立生命力”。',
    psychAnalysis: '你的生命力极其旺盛，最痛恨“憋屈”二字。你宁可当场吵一架把话摊开，也绝不回家生闷气。这种特质让你活得极度痛快，但在讲究人情世故的传统组织里，容易因为太刚烈而伤敌一千自损八百。',
    officeScenes: [
      { scene: '领导在群里阴阳怪气暗指大家不够努力', reaction: '直接退一步把实打实的加班和产出截图甩出来，一句废话都不多说。' },
      { scene: '强迫参加毫无意义的团建或形式主义', reaction: '礼貌但极其干脆地拒绝：“我手头还有正事，这种活动就不凑热闹了。”' },
      { scene: '遇到同事被无良上司当众 PUA', reaction: '实在看不下去直接帮腔怼回去，瞬间成为全组人心中的英雄。' },
    ],
    nobleMatch: {
      key: 'FCES',
      name: '孙悟空人格',
      brief: '两个反骨顶流凑一起，天庭都能给你掀个底朝天，爽感拉满。',
      script: '“别理那些条条框框，咱俩直接把这事儿干漂亮，让闭嘴的人没话说！”',
    },
    nemesisMatch: {
      key: 'RCEO',
      name: '土地公人格',
      brief: '越看他唯唯诺诺先认错越来气，恨不得摇着他的肩膀喊“硬气一点”。',
      script: '别逼土地公跟你一样硬刚，帮他把事实清单列好，让他照着念就行。',
    },
    dualSoulStrategy: '你的直球是稀缺品质，但要分清“值得掀桌的底线原则”和“不值一提的鸡毛蒜皮”。把风火轮的火力留给关键战役，平时学会战略性省力。',
    sanctuaryTips: [
      '养成“先留证据再开麦”的习惯，手里握着实锤时你的每一句话都是降维打击。',
      '寻找扁平化、只看硬实力的团队或自由职业赛道，那里才是你的主场。',
      '学会用幽默自嘲包裹锋芒，既表达了态度，又让对手抓不到把柄。',
    ],
    loveContext: {
      title: '反画饼直球恋人',
      tags: ['#拒绝PUA恋爱', '#直球打脸', '#自由灵魂'],
      originalQuote: '不吃画大饼那一套，感情里受不了一点委屈，不合适当场就摊牌。',
      authoredQuote: '别跟我画什么以后买房娶你的大饼，先把今天的尊重和偏爱拿出来。',
      rarityLabel: '陈塘关·莲花直球型',
      introAnalysis: '你是亲密关系里的“反 PUA 先锋”（F+D+E+S）。你最讨厌虚伪的敷衍（S）和道德绑架（D），有不满当场直球开麦（E），绝不为了所谓的体面委屈自己（F）。',
      spoilerTeaser: '你的恋爱宿命克星正是【土地公型恋人】，看着他“明明没错还一直唯唯诺诺先道歉”的样子，你会急到……',
      previewTip: '【恋爱避坑先看 1 条】直球表达态度前，先确认自己是在“沟通解决问题”而不是“用狠话把爱人推远”，留三分余地更好转圜。',
      trueFormName: '乾坤圈·红尘破妄莲花法相',
      trueFormOrigin: '脚踏风火轮的炽热灵魂，爱得轰轰烈烈、分得干干脆脆，宁可当场吵一架把话摊开，也绝不谈一场憋屈压抑的恋爱。',
      psychAnalysis: '你的生命力极其旺盛且自尊心极强。只要对方真诚坦荡，你能拿出十二分的热情；一旦对方试图用冷暴力或贬低打压你，你的反骨会瞬间觉醒，头也不回地踩着风火轮离开。',
      scenes: [
        { scene: '对方试图用“都是为你好”来限制你的穿衣或交友', reaction: '当场冷笑怼回去：“我的人生我做主，少拿关心当借口管东管西。”' },
        { scene: '发现对象嘴上说忙其实在打游戏敷衍你', reaction: '直接截图甩过去：“不想聊直说，没必要编借口骗人，我也懒得陪演。”' },
        { scene: '遇到真心待你、同样坦荡热烈的对象', reaction: '瞬间收起全身刺，变成全世界最热烈、最讲义气的宝藏恋人。' },
      ],
      nobleMatch: {
        key: 'FCES',
        name: '孙悟空人格',
        brief: '两个坦荡直球的热血灵魂撞一起，绝不猜忌不憋屈，谈起恋爱爽感拉满。',
        script: '“有啥事咱俩当面说清，绝不过夜，明天照样一起去吃遍全城！”',
      },
      nemesisMatch: {
        key: 'RCEO',
        name: '土地公人格',
        brief: '你稍微大声点他就吓得先道歉，让你感觉自己像个大反派，越哄越来气。',
        script: '面对高敏感恋人，先把音量降下来一半，告诉他“我没生你气，只是就事论事”。',
      },
      dualSoulStrategy: '你的坦荡能帮你迅速筛掉虚伪的人，但真爱之间有时也需要一点“糊涂”和温柔台阶。别把每一次小分歧都当成原则之战。',
      sanctuaryTips: [
        '生气时先深呼吸五秒，把“算了分吧”咽回去，换成“我现在很生气，需要你哄我”。',
        '远离任何试图打压你自信、控制你社交圈的伴侣。',
        '找一个能接得住你的直球、又懂得欣赏你生命力的伴侣。',
      ],
    },
  },
  {
    id: 9,
    key: 'RCHO',
    name: '沙悟净人格',
    title: '稳健托底抱团派',
    tags: ['#团队稳定器', '#抱团取暖体质', '#靠谱托底'],
    originalQuote: '默默挑好自己的担子走流程，遇大事先找兄弟/闺蜜吐槽对齐。',
    authoredQuote: '大师兄降妖，二师兄散伙，只有我在默默数着行李一件没少。',
    rarityLabel: '流沙河·九锡托底型',
    introAnalysis: '你是整个团队最不可或缺的压舱石。你偏爱低介入保存精力（R），但一旦接手就会稳稳扛起（C）、严格按规矩执行（O），遇到压力时习惯找信得过的搭子倾诉抱团（H）。',
    spoilerTeaser: '你的宿命工位克星正是【唐僧型】，他每天不停地碎碎念和加码愿景，会让你感到……',
    previewTip: '【免费先看 1 条锦囊】默默挑担子可以，但每周五务必把“本周完成了哪些隐形脏活累活”发一份简报，别让稳定变成隐形。',
    trueFormName: '流沙河·卷帘大将金身法相',
    trueFormOrigin: '曾为天庭卷帘大将，后于取经路上挑担牵马从不掉链。真身本质是“极致的执行韧性与对集体归属感的守护”。',
    psychAnalysis: '你不争不抢，最看重“安稳、踏实、人和”。因为太过老实靠谱，大家往往把最琐碎、最需要耐心的基础盘交给你。你的委屈通常不会当场爆发，而是消化在和闺蜜/兄弟的吐槽里。',
    officeScenes: [
      { scene: '项目上线前夜全组乱作一团', reaction: '默默把所有上线清单、备份文件和联系方式再核对一遍，确保不出低级失误。' },
      { scene: '被奇葩客户气到血压升高', reaction: '表面依然稳重回应，转头在三人小群里狂发 60 秒语音疯狂吐槽回血。' },
      { scene: '大家都在争抢高光汇报模块', reaction: '微笑退后一步，把最稳妥的日常运维和文档归档稳稳接住。' },
    ],
    nobleMatch: {
      key: 'FCHO',
      name: '观音人格',
      brief: '最能看见你的默默付出，且会给你清晰指令和安全感的大靠山。',
      script: '“这一摊事有你看着我就彻底放心了，按咱们定好的节奏稳步推进就行。”',
    },
    nemesisMatch: {
      key: 'FDHO',
      name: '唐僧人格',
      brief: '天天在你耳边念经画大饼、不停加新要求，让你本就紧绷的神经更焦虑。',
      script: '面对不断加码的新需求，礼貌拿出排期表：“目前担子已满，加这项需要延后哪一项？”',
    },
    dualSoulStrategy: '你的稳健极度珍贵，但“老实人”不能只靠吐槽回血。适时调动边界调度力（D 轴），把不属于你的杂活礼貌挡在门外，才能走得更远。',
    sanctuaryTips: [
      '建立专属“功劳簿”：哪怕是帮别人修格式、核数据，也随手记在周报里。',
      '学会对临时插队说“我手里目前有三件急事，您看先暂停哪一件？”。',
      '多和能给你正向情绪价值的搭子抱团，远离只知道索取的能量吸血鬼。',
    ],
    loveContext: {
      title: '踏实挑担稳健伴侣',
      tags: ['#靠谱托底王', '#受委屈找闺蜜', '#细水长流'],
      originalQuote: '默默包揽家里大小琐事，受了委屈不吵不闹，转头找闺蜜/兄弟吐槽回血。',
      authoredQuote: '轰轰烈烈的承诺我不爱说，但只要你在我身边，伞永远往你那边倾斜。',
      rarityLabel: '流沙河·九锡稳健型',
      introAnalysis: '在亲密关系里，你是最让人安心的压舱石。你不爱主动折腾搞事（R），但一旦认定就会默默扛起照顾对方的责任（C）并守好规矩承诺（O），遇到委屈习惯找密友倾诉抱团（H）。',
      spoilerTeaser: '你的恋爱宿命克星正是【唐僧型恋人】，他每天没完没了的理想说教和情绪加码，会让你感到……',
      previewTip: '【恋爱避坑先看 1 条】受了委屈别只顾着在闺蜜群里吐槽，直接把你今天不开心的地方告诉伴侣，他才知道怎么心疼你。',
      trueFormName: '流沙河·深情守望金身法相',
      trueFormOrigin: '取经路上永远默默挑着担子不掉链，在感情里你是那种“平时话不多、但所有纪念日、生活账单和家里备品全由你悄悄操心”的绝世好伴侣。',
      psychAnalysis: '你最看重一段关系的“安稳、真诚与长久”。你极度厌恶争吵和戏剧化冲突，因此哪怕心里委屈也常选择退一步海阔天空。长此以往容易让伴侣忽略你的情绪需求，以为你永远不会生气。',
      scenes: [
        { scene: '周末对象突然想吃某家店或临时要出远门', reaction: '一声不吭把天气预报查好、充电宝备齐，顺手把两人份的行程都安排妥当。' },
        { scene: '伴侣发脾气说了句重话让你心里一凉', reaction: '表面依然稳稳帮他把热汤端上桌，夜里却在闺蜜/兄弟小群里连发十条语音吐苦水。' },
        { scene: '面对身边朋友炫耀各种抓马的浪漫礼物', reaction: '淡定笑笑，心里觉得平平淡淡每天有人陪着吃晚饭才最踏实。' },
      ],
      nobleMatch: {
        key: 'FCHO',
        name: '观音人格',
        brief: '最懂你默默付出的人，不仅能看见你的辛苦，还会反过来把你宠成小孩。',
        script: '“今天家里这些琐事放着别管了，过来歇会儿，换我来照顾你。”',
      },
      nemesisMatch: {
        key: 'FDHO',
        name: '唐僧人格',
        brief: '天天给你灌输宏大规划和完美要求，让你本就操心的神经绷得更紧。',
        script: '面对伴侣不断加码的期待，温和但坚定地说出“我现在精力有限，这件事咱们缓一缓”。',
      },
      dualSoulStrategy: '踏实可靠是你最大的魅力，但“懂事”不等于“没有脾气”。学会适度表达自己的小任性和需求，让对方有机会为你付出，感情才能双向奔赴。',
      sanctuaryTips: [
        '每周向伴侣提出一个具体的“小要求”（比如帮拿快递、陪散步），培养他的付出习惯。',
        '别把所有委屈都留在闺蜜群消化，当面沟通才是解决问题的根本。',
        '拒绝无限度的情绪索取，你的温柔只留给懂得珍惜和回馈你的人。',
      ],
    },
  },
  {
    id: 10,
    key: 'RCHS',
    name: '奔波儿灞人格',
    title: '礼貌免责自保派',
    tags: ['#反PUA专家', '#清醒免责', '#打工人嘴替'],
    originalQuote: '“你把这么重要的事交给我，说明你本来也没太当回事。”',
    authoredQuote: '态度永远满分礼貌，责任永远精准切割，主打一个谁也别想 PUA 我。',
    rarityLabel: '碧波潭·人间清醒型',
    introAnalysis: '你是打工人反 PUA 的终极嘴替！表面配合接活（C）、说话客气幽默（H），实则内心门清、绝不硬扛多余消耗（R+S）。你最擅长用“高度自谦的礼貌”让甩锅者无地自容。',
    spoilerTeaser: '你的宿命工位克星正是【唐僧型】，他每天精准查岗外加道德感化，让你这套免责话术……',
    previewTip: '【免费先看 1 条锦囊】接到离谱需求时，先用“我能力有限怕耽误您大事”做挡箭牌，把决定权和风险踢回给对方。',
    trueFormName: '碧波潭·巡潭灵鱼法相',
    trueFormOrigin: '乱石山碧波潭头号清醒打工人，深谙“小妖不扛大雷、遇事礼貌退后”的千年保命哲学。真身代表“极致的职场自保智慧与反内耗清醒”。',
    psychAnalysis: '你拥有极高的心理防御智慧。你看透了职场的荒诞与草台班子本质，因此绝不用别人的错误惩罚自己。你的“顺从”往往是表面功夫，核心目的是用最低成本换取下班后的绝对自由。',
    officeScenes: [
      { scene: '领导临时丢来一个根本不可能按时完成的大活', reaction: '诚恳微笑：“您这么看重这个项目，交给我这种小兵实在太冒险了，要不您再斟酌下？”' },
      { scene: '同事试图让你背黑锅', reaction: '立刻一脸无辜地把聊天截图发出来：“哎呀我记性不好，幸好当时留了个记录。”' },
      { scene: '到点下班却发现大家都在假装加班', reaction: '礼貌挥手道别：“各位老师辛苦，我先撤一步明天继续战斗！”' },
    ],
    nobleMatch: {
      key: 'RDHS',
      name: '猪八戒人格',
      brief: '全网最佳摸鱼撤退搭子，一拍即合分行李回高老庄，快乐翻倍。',
      script: '“走走走，这破活儿爱谁干谁干，下班咱们先去吃顿好的！”',
    },
    nemesisMatch: {
      key: 'FDHO',
      name: '唐僧人格',
      brief: '专治各种摸鱼划水，天天查岗念经外加精神感化，让你浑身不自在。',
      script: '面对查岗狂魔，提前准备好三句标准进度汇报模板，准时上交保平安。',
    },
    dualSoulStrategy: '礼貌自保能让你活得极度轻松，但在真正关乎自身核心利益或晋升的机会面前，记得适时露出一两手硬功夫，别真把自己演成了“纯小透明”。',
    sanctuaryTips: [
      '把“反 PUA 金句”内化为温和的职场话术，既爽了又不得罪人。',
      '保留一项别人拿不走的硬核小技能，作为你随时体面撤退的底气。',
      '下班后彻底忘记工位上的所有荒诞事，把精力留给自己的真实生活。',
    ],
    loveContext: {
      title: '反PUA人间清醒恋人',
      tags: ['#反恋爱脑大师', '#礼貌装傻自保', '#绝对不委屈自己'],
      originalQuote: '“你都说我不够懂事了，那要不咱俩还是先当回普通朋友比较稳妥？”',
      authoredQuote: '哄我可以，要我卑微绝对不行；态度满分礼貌，真心只留给不内耗的人。',
      rarityLabel: '碧波潭·清醒防卫型',
      introAnalysis: '你是亲密关系里的“反 PUA 终极嘴替”！表面乖巧配合哄着你（C+H），实则心里门清、绝不为一段不健康的感情消耗半点精气神（R+S）。只要对方敢玩打压套路，你立刻用高度自谦的礼貌把皮球踢回去。',
      spoilerTeaser: '你的恋爱宿命克星正是【唐僧型恋人】，他那种“动不动就开启道德说教和深情查岗”的模式，让你这套打太极话术……',
      previewTip: '【恋爱避坑先看 1 条】清醒自保很棒，但遇到真正满眼都是你的笨拙直男/直女时，别用防御话术把人吓跑，试着真诚夸他一句。',
      trueFormName: '碧波潭·红尘清醒灵鱼法相',
      trueFormOrigin: '看透了各种恋爱画饼与情绪绑架的套路，深谙“谈恋爱是为了开心，而不是给自己找个祖宗”的保命真理。',
      psychAnalysis: '你拥有极强的心理防御机制和边界意识。你很少陷入撕心裂肺的恋爱脑，一旦察觉到控制欲或冷暴力苗头，就会本能地启动“礼貌免责+战略性后撤”模式来保护自己。',
      scenes: [
        { scene: '对方阴阳怪气指责你“看看人家对象多体贴”', reaction: '立刻诚恳点头微笑：“对呀我确实差远了，怕耽误你幸福，要不你考虑换个更体贴的？”' },
        { scene: '吵架时对方试图翻旧账进行道德绑架', reaction: '面带微笑把上次的聊天记录和转账记录顺手翻出来：“哎呀我记性不好，咱们对照看看？”' },
        { scene: '遇到需要消耗大量情绪去哄的无理取闹', reaction: '先礼貌顺毛安抚两句，然后直接手机静音打游戏/追剧，绝不被拖进情绪泥潭。' },
      ],
      nobleMatch: {
        key: 'RDHS',
        name: '猪八戒人格',
        brief: '全宇宙最合拍的快乐躺平恋人，俩人都不爱较真，每天只琢磨去哪吃顿好的。',
        script: '“哎呀别纠结谁对谁错了，走，我请你吃小龙虾去！”',
      },
      nemesisMatch: {
        key: 'FDHO',
        name: '唐僧人格',
        brief: '动不动就认真找你谈心、念经式剖析这段感情，让你觉得像在上政治课。',
        script: '面对认真说教的伴侣，先给足他“我认真听着呢”的情绪反馈，再简短表个态。',
      },
      dualSoulStrategy: '礼貌自保能让你在感情里立于不败之地，但过度防备也可能让你错过最热烈的偏爱。在确认对方安全可靠后，试着卸下半分盔甲去投入吧。',
      sanctuaryTips: [
        '分清“对方无心之言”和“恶意打压”，前者可以坦诚沟通，没必要一刀切冷处理。',
        '保留自己的独立财务与精神世界，这是你永远清醒不卑微的底气。',
        '找一个同样松弛幽默、不玩苦情戏的伴侣，你们会处成最好的玩伴。',
      ],
    },
  },
  {
    id: 11,
    key: 'RCEO',
    name: '土地公人格',
    title: '高敏先认错内耗体',
    tags: ['#高敏感打工人', '#细致守门员', '#温柔负责'],
    originalQuote: '锅还没掉下来先说“不好意思我核对一下”，极度负责但易内耗。',
    authoredQuote: '其实你已经做得比 90% 的人都细致，只是总习惯把别人的错先往自己身上揽。',
    rarityLabel: '三界守土·高敏共情型',
    introAnalysis: '你是团队里最细致、最怕给别人添麻烦的好人。你习惯低调守好一亩三分地（R+E），一旦出事本能先承担责任（C）并反复核对细节（O），但也因此最容易在无形中消耗大量心力。',
    spoilerTeaser: '你的宿命工位克星正是【铁扇公主型】，她嗓门稍微大一点或语气急一点，你就忍不住……',
    previewTip: '【免费先看 1 条锦囊】把口头禅“不好意思”全部替换成“感谢提醒”，每天至少能帮你省下 50% 的无谓自我消耗。',
    trueFormName: '一方水土·地脉守正法相',
    trueFormOrigin: '随叫随到、勤勤恳恳守护一方平安的土地神仙。你的真身其实拥有极其珍贵的“极致共情力与细节洞察力”，只是常常因为太善良而忘了保护自己。',
    psychAnalysis: '你的高敏感（Fric 偏高）源于过度的责任感与对他人的善意体谅。你害怕冲突、害怕出错、害怕别人失望，所以总是提前把所有风险揽在自己身上。但请记住：不是所有风吹草动都是你的错。',
    officeScenes: [
      { scene: '群里领导发了一句“@所有人 注意一下格式”', reaction: '心脏猛跳，立刻把过去一周发的文件全部打开逐行检查三遍。' },
      { scene: '明明是上游给错数据导致报错', reaction: '对方还没说话，你先回了一句：“抱歉抱歉，我这边刚才没核对出来，马上改。”' },
      { scene: '下班路上突然想起好像有个邮件忘了标点', reaction: '纠结了整整一晚上，恨不得半夜爬起来看一眼。' },
    ],
    nobleMatch: {
      key: 'RDES',
      name: '小钻风人格',
      brief: '全宇宙最没心没肺的快乐小妖，待在他身边你能被传染到松弛感。',
      script: '“哎呀天塌不下来！走，跟我去巡山买杯奶茶压压惊！”',
    },
    nemesisMatch: {
      key: 'FCEO',
      name: '铁扇公主人格',
      brief: '对方一急眼嗓门大一点，你就吓得瞬间大脑空白先认错，气场被压死。',
      script: '和急脾气对接前先深呼吸，把要说的话写成 1、2、3 条备忘录照着读，不被气势带偏。',
    },
    dualSoulStrategy: '你的细致和靠谱是巨大优势，现在最需要的是刻意练习“钝感屏蔽力”。把别人的情绪还给别人，把“完美主义”降级为“60 分先交付”。',
    sanctuaryTips: [
      '严禁在非自己过错的场合说“抱歉/不好意思”，改用“收到，我们一起来核对”。',
      '每天下班关机仪式：告诉自己“今天所有的事到此为止，天大的事明天十点再说”。',
      '把你细腻的洞察力用在“预判风险、提前留痕”上，而不是“事后自我攻击”上。',
    ],
    loveContext: {
      title: '高敏先低头恋爱体',
      tags: ['#恋爱高敏感', '#先道歉体质', '#温柔又心软'],
      originalQuote: '对方还没开口生气先说“是不是我哪里没做好”，极其体贴但最易委屈。',
      authoredQuote: '你已经把伴侣的冷暖记在了骨子里，只是总习惯把对方的小脾气当成自己的错。',
      rarityLabel: '三界守土·高敏共情型',
      introAnalysis: '在感情里，你是最细腻、最会照顾对方情绪的温柔伴侣。你习惯低姿态守护这段关系（R+E），一旦气氛不对本能先揽责（C）并反复琢磨细节（O），但也最容易因为对方的一句无心之言胡思乱想。',
      spoilerTeaser: '你的恋爱宿命克星正是【铁扇公主型恋人】，她只要语气急一点、嗓门大一点，你就忍不住……',
      previewTip: '【恋爱避坑先看 1 条】把“对不起是不是我惹你不开心了”换成“你今天好像有点累，需要我抱抱吗？”，别把所有冷脸都往自己身上揽。',
      trueFormName: '一方水土·红尘守心温柔法相',
      trueFormOrigin: '把伴侣的一颦一笑都放在心尖上，拥有极度珍贵的共情力与长情，唯独忘了在爱别人之前先好好护住自己的心。',
      psychAnalysis: '你的高敏感源于太害怕失去、太在意对方感受。对方回消息慢了半小时、语气少了个波浪号，你就能在脑海里演完一整部悲情剧。记住：很多时候对方只是单纯在忙或打游戏，真的不是讨厌你。',
      scenes: [
        { scene: '对方微信回了一个简短的“嗯”或者“好”', reaction: '心脏瞬间咯噔一下，把刚才发的三句话来回读五遍，想是不是自己说错了什么。' },
        { scene: '明明是伴侣忘了纪念日或做错了事', reaction: '他刚一皱眉叹气，你反而先心软妥协：“算了算了，我也有不对的地方。”' },
        { scene: '吵完架躺在床上翻来覆去到凌晨三点', reaction: '脑子里把白天每一句对话重新放一遍，心疼对方又心疼自己，越想越睡不着。' },
      ],
      nobleMatch: {
        key: 'RDES',
        name: '小钻风人格',
        brief: '全宇宙最没心没肺、阳光开朗的快乐小妖，待在他身边你能被传染到松弛感。',
        script: '“哎呀别瞎想啦！我刚才就是打游戏忘了看手机，走，带你去吃炸鸡！”',
      },
      nemesisMatch: {
        key: 'FCEO',
        name: '铁扇公主人格',
        brief: '对方一急眼嗓门大一点，你就吓得瞬间大脑空白先认错，气场被压得死死的。',
        script: '和急脾气伴侣相处，把你想说的话直接打字发微信，比当面对峙更不容易慌乱。',
      },
      dualSoulStrategy: '你的细腻温柔是无价之宝，但必须配上一副“恋爱钝感盾牌”。把对方的情绪还给对方，允许自己偶尔不完美、偶尔发脾气，真爱你的人不会因此离开。',
      sanctuaryTips: [
        '严禁在自己没做错时先道歉，先问一句“你是不是心情不好？”把问题界定清楚。',
        '对方超过一小时没回消息时，强制自己放下手机去看剧或运动，别干等。',
        '找一个情绪稳定、习惯给你直白肯定与偏爱的伴侣，你会立刻变成最幸福的小太阳。',
      ],
    },
  },
  {
    id: 12,
    key: 'RCES',
    name: '小白龙人格',
    title: '沉默隐形大C位',
    tags: ['#闷声干大事', '#低存在感王者', '#关键一击'],
    originalQuote: '平常开会隐身不抢风头，实在没人顶得住才默默出手一锤定音。',
    authoredQuote: '不抢话筒、不爱凑热闹，但真正到了悬崖边上，能驮着所有人过河的只有我。',
    rarityLabel: '西海鹰愁·潜龙隐忍型',
    introAnalysis: '你是典型的“低存在感高战力”选手。你厌恶无效社交和形式主义（E+S），平时习惯隐身保存精力（R），但骨子里极其扛事（C），关键时刻总能稳稳兜住全盘。',
    spoilerTeaser: '你的宿命工位克星正是【白骨精型】，最烦那种莫名其妙的社交试探和虚头巴脑，遇到她你只想……',
    previewTip: '【免费先看 1 条锦囊】沉默干完大事后，哪怕只发一句“已处理完，结果如下”并附上截图，也比完全深藏功与名强十倍。',
    trueFormName: '西海玉龙·潜渊化龙法相',
    trueFormOrigin: '白马形态沉默驮行十万八千里，唯有危急关头化作西海玉龙破水而出。真身象征“深藏不露的硬核实力与极度纯粹的实干精神”。',
    psychAnalysis: '你极其讨厌虚伪的职场表演，信奉“少说话多做事”。这种特质让你在专业圈层备受尊敬，但在信息不对称的大组织里，过分低调容易让你沦为“干最累的活、拿最少的声量”的隐形人。',
    officeScenes: [
      { scene: '两小时的部门头脑风暴会', reaction: '全程安静喝水做笔记，在大家彻底卡壳时默默抛出一个直击本质的方案。' },
      { scene: '系统半夜崩盘，群里炸锅', reaction: '一声不吭爬起来十分钟修复上线，然后发个“好了”继续倒头大睡。' },
      { scene: '面对同事拉帮结派搞小团体', reaction: '完全不感兴趣，戴上耳机沉浸在自己的专业世界里。' },
    ],
    nobleMatch: {
      key: 'FDEO',
      name: '二郎神人格',
      brief: '同样不废话、只认硬实力的顶级搭档，互相尊重边界，合作效率爆表。',
      script: '“这事交给你我放心，需要什么权限直接提，我来开绿灯。”',
    },
    nemesisMatch: {
      key: 'FCHS',
      name: '白骨精人格',
      brief: '最受不了莫名其妙的情绪试探和过度包装，只想连夜逃离现场。',
      script: '直接用技术/客观事实边界把她的社交套路弹回去：“具体需求请写进文档，我看完回复。”',
    },
    dualSoulStrategy: '你的实力毋庸置疑，但请记住：职场不仅要“把事做成”，还要“让关键决策者知道是你做成”。学会把战果可视化，是你破局升维的关键。',
    sanctuaryTips: [
      '每周挑一件你解决的最难的问题，用三行字发给直属上级做“极简战报”。',
      '不要把所有时间都用来帮别人默默擦屁股，优先把自己的核心壁垒筑高。',
      '找到欣赏你纯粹实干的伯乐，比拼命迎合社交圈重要得多。',
    ],
    loveContext: {
      title: '沉默深情大C位',
      tags: ['#闷声疼你王', '#不爱秀恩爱', '#关键时刻最稳'],
      originalQuote: '平常不爱说肉麻情话，真遇到难事二话不说扛起所有，稳稳护你周全。',
      authoredQuote: '朋友圈里找不到半句甜言蜜语，但银行卡密码、深夜热粥和兜底肩膀全归你。',
      rarityLabel: '西海鹰愁·潜龙深情型',
      introAnalysis: '在亲密关系里，你是典型的“少说多做型”宝藏恋人。你不爱发朋友圈秀恩爱或搞繁琐惊喜（E+S），平时安安静静守在一旁（R），但骨子里极其护短扛事（C），关键时刻永远是最稳的依靠。',
      spoilerTeaser: '你的恋爱宿命克星正是【白骨精型恋人】，最怕那种天天要你配合演戏、试探来试探去的模式，遇到她你只想……',
      previewTip: '【恋爱避坑先看 1 条】默默付出固然感人，但偶尔把“我买了你爱吃的”或“我想你了”说出口，能省掉 80% 的无谓误会。',
      trueFormName: '西海玉龙·潜渊守爱法相',
      trueFormOrigin: '平日像一匹沉默的白马安静陪在身旁，唯有风雨来袭时才化作巨龙为你遮风挡雨，把所有的爱都写在漫长岁月的实际行动里。',
      psychAnalysis: '你极其讨厌虚伪的恋爱表演，认为“爱是做出来的，不是嘴上喊出来的”。但在快节奏的现代恋爱里，过分沉默低调容易让伴侣误以为你不够热情甚至觉得被冷落。',
      scenes: [
        { scene: '纪念日别人在晒九十九朵玫瑰和长篇小作文', reaction: '你默默把家里坏了半个月的水龙头修好，顺手把她购物车里念叨过的东西清空了。' },
        { scene: '伴侣深夜突感身体不适或工作崩盘大哭', reaction: '一句多余废话没有，直接开车接回家、煮好热汤静静陪在旁边直到天亮。' },
        { scene: '面对对象朋友聚会时的起哄和八卦试探', reaction: '礼貌微笑保持安静，只负责安静剥虾夹菜照顾好身边这一位。' },
      ],
      nobleMatch: {
        key: 'FDEO',
        name: '二郎神人格',
        brief: '同样高冷、纯粹、不爱废话的灵魂伴侣，彼此尊重空间且绝对忠诚，相处极度舒服。',
        script: '“不用天天黏在一起说废话，但只要你需要我，我随时都在。”',
      },
      nemesisMatch: {
        key: 'FCHS',
        name: '白骨精人格',
        brief: '最受不了莫名其妙的推拉试探和情绪小剧场，只想连夜遁回西海龙宫。',
        script: '面对高情商试探，直接用直白朴素的事实回应：“我不懂暗示，你直接说想要什么。”',
      },
      dualSoulStrategy: '你的深情厚重如山，但请记住：很多时候伴侣要的不是你“解决所有问题”，而是“听见你亲口说爱他”。试着每周多说一句直白的情话吧。',
      sanctuaryTips: [
        '把“顺手帮他做的事”用一句轻描淡写的话提一下，让你的好被看见。',
        '偶尔配合伴侣拍张合照或过个简单仪式，对他来说意义重大。',
        '找一个能读懂你沉默温柔、不爱无理取闹的伴侣，你们能稳稳走一辈子。',
      ],
    },
  },
  {
    id: 13,
    key: 'RDHO',
    name: '如来佛祖人格',
    title: '坐镇灵山大局观',
    tags: ['#全局掌舵者', '#顶层节奏控', '#不动声色'],
    originalQuote: '不轻易亲自下场，擅长统筹全局节奏、搭好八十一难的成长框架。',
    authoredQuote: '真正的掌控者从不亲自下场救火，而是定好规则让各路神仙自己去跑。',
    rarityLabel: '大雷音寺·掌局如来型',
    introAnalysis: '你拥有极强的顶层架构思维与节奏掌控力（R+D+O），同时懂得用温和宏大的话术定调安抚（H）。你很少被一线琐事消耗精力，擅长站在高维视角分配资源与设计考核机制。',
    spoilerTeaser: '你的宿命工位克星正是【哪吒型】，遇到这种动不动就想掀翻你棋盘的刺头，你必须……',
    previewTip: '【免费先看 1 条锦囊】搭好宏观框架后，务必给一线执行人留出足够明确的实操抓手，别让顶层设计变成空头支票。',
    trueFormName: '大雷音寺·万佛之祖法相',
    trueFormOrigin: '端坐九品莲台，掌中化出五指山，一念定三界因果。真身核心在于“超越局部细节的顶层战略眼光与生态规则制定权”。',
    psychAnalysis: '你天生具备管理者与操盘手的视角，善于抽离情绪看大局。你的钝感屏蔽力极高，但潜在风险在于“离一线太远”，有时容易用过于理想的框架去套复杂多变的现实。',
    officeScenes: [
      { scene: '团队遇到瓶颈陷入混乱', reaction: '不慌不忙泡好茶，把大家叫到白板前重新梳理底层逻辑与阶段里程碑。' },
      { scene: '下属跑来告状说资源不够', reaction: '微笑点拨：“资源是有限的，但你们可以换个思路去整合 XX 部门的存量。”' },
      { scene: '行业突发剧变，全员焦虑', reaction: '稳坐钓鱼台，迅速定下“稳住基本盘、小步试错新方向”的定海基调。' },
    ],
    nobleMatch: {
      key: 'FDHS',
      name: '太白金星人格',
      brief: '最懂你战略意图的顶级传话筒与落地官，能帮你把宏大蓝图丝滑推行下去。',
      script: '“我的大方向已经定好，具体各方的协调安抚就全权交给你去运作。”',
    },
    nemesisMatch: {
      key: 'FDES',
      name: '哪吒人格',
      brief: '完全不买你宏大框架的账，动不动当场掀翻你的棋盘，让你极其头疼。',
      script: '对付刺头千万别讲大道理，直接划一块独立试验田让他自负盈亏去折腾。',
    },
    dualSoulStrategy: '坐镇灵山虽好，但要定期下山看看一线真实泥泞。保持对基层痛点的敏锐度，你的顶层设计才能真正落地生根。',
    sanctuaryTips: [
      '每月至少找一两位一线核心骨干吃顿午饭，听听真实的执行阻力。',
      '少说空泛的概念词，多给具体的资源支持和明确的奖惩标准。',
      '继续保持你天塌不惊的定力，你是整个团队情绪稳定的最高天花板。',
    ],
    loveContext: {
      title: '坐镇灵山掌局恋人',
      tags: ['#情绪稳如泰山', '#高维恋爱观', '#不动声色'],
      originalQuote: '很少跟着伴侣情绪大起大落，总能淡定稳住局面、把关系带往长远方向。',
      authoredQuote: '小打小闹随你去折腾，只要不触及原则大局，我永远是你最稳的后盾。',
      rarityLabel: '大雷音寺·掌局如来型',
      introAnalysis: '在亲密关系里，你拥有极罕见的“高维定力与大局观”（R+D+O）。你懂得用温和的语言安抚伴侣（H），很少被鸡毛蒜皮的小吵小闹带偏情绪，擅长站在长远视角经营两个人的生活。',
      spoilerTeaser: '你的恋爱宿命克星正是【哪吒型恋人】，遇到这种动不动就当场掀翻情绪棋盘的刺头，你最容易……',
      previewTip: '【恋爱避坑先看 1 条】伴侣生气闹情绪时，先别急着当“人生导师”帮他分析全局，先顺毛哄十分钟再讲道理。',
      trueFormName: '大雷音寺·红尘定海掌局法相',
      trueFormOrigin: '端坐莲台看淡鸡毛蒜皮的琐碎争执，在感情里你是那个“天塌下来也能微笑着把局面稳稳接住”的高阶掌舵者。',
      psychAnalysis: '你的情绪稳定性极高，很难被伴侣的小脾气激怒。但潜在风险在于有时显得“太像长辈或导师”，容易让对方觉得你高高在上、不够接地气，甚至误以为你其实没那么在乎他。',
      scenes: [
        { scene: '伴侣因为一点小事急得像热锅上的蚂蚁', reaction: '不慌不忙泡好茶递过去：“多大点事儿，坐下来喝口水，听我给你捋一捋。”' },
        { scene: '吵架时对方气急败坏抛出狠话试探', reaction: '淡定微笑看着他：“气消了吗？消了咱们聊聊正事，晚饭想吃点啥？”' },
        { scene: '面对买房、攒钱、职业规划等大事', reaction: '早早把五年规划和风险兜底都算得清清楚楚，让伴侣彻底省心。' },
      ],
      nobleMatch: {
        key: 'FDHS',
        name: '太白金星人格',
        brief: '最懂你言外之意与格局的高情商搭档，一个定调一个哄人，日子过得顺风顺水。',
        script: '“这事儿你拿主意就行，家里人和朋友那边我去沟通安抚，保证妥妥帖帖。”',
      },
      nemesisMatch: {
        key: 'FDES',
        name: '哪吒人格',
        brief: '完全不买你居高临下大道理的账，你越淡定讲道理他越想掀桌子。',
        script: '面对烈性直球恋人，收起导师架子，用平视的撒娇或直接给甜头来化解。',
      },
      dualSoulStrategy: '情绪稳定是顶级魅力，但恋爱偶尔也需要一点“失控的烟火气”。在伴侣面前展露一点嫉妒、吃醋或幼稚，反而会让他觉得你更真实可爱。',
      sanctuaryTips: [
        '把“你这样想太片面了”换成“我理解你的委屈，抱抱”，先共情再讲理。',
        '偶尔陪伴侣做一些没头脑但很快乐的小事，打破端庄人设。',
        '继续保持你天塌不惊的定力，你是这段关系最稳的安全感来源。',
      ],
    },
  },
  {
    id: 14,
    key: 'RDHS',
    name: '猪八戒人格',
    title: '高老庄撤退主理人',
    tags: ['#反内耗天花板', '#及时行乐', '#高老庄主理人'],
    originalQuote: '一遇到无意义内耗就想分行李回高老庄，绝不委屈自己半秒。',
    authoredQuote: '取经是老板的理想，下班去高老庄吃顿好的才是自己的人生。',
    rarityLabel: '高老庄·快乐撤退型',
    introAnalysis: '你是全网打工人最羡慕的“反内耗天花板”！遇到无意义消耗果断低介入（R）、迅速切割边界（D）、表面笑嘻嘻哄好所有人（H），一切以省事和自己开心为最高准则（S）。',
    spoilerTeaser: '你的宿命工位克星正是【孙悟空型】，他天天拎着棒子催进度不准你回高老庄，你唯一的对策是……',
    previewTip: '【免费先看 1 条锦囊】想摸鱼撤退时，先把“最容易被检查的 20% 表面功夫”做到位，剩下的 80% 时间就能安稳回高老庄。',
    trueFormName: '天河水军·天蓬元帅法相',
    trueFormOrigin: '昔日统领八万水军的天蓬元帅，深谙世事后选择落户高老庄做个快乐凡人。你的松弛不是真傻，而是看透名利浮云后的大智若愚。',
    psychAnalysis: '你的精神内核极其健康稳固！你绝不自我攻击，也不吃画饼那一套，懂得用幽默化解尴尬，用美食和休息快速治愈自己。唯一需要注意的是：别在真正需要拼一把的窗口期习惯性撤退，错失本该属于你的大蛋糕。',
    officeScenes: [
      { scene: '项目突然出现重大变故，大家急得团团转', reaction: '脑子里已经开始看回高老庄的机票，嘴上安慰大家：“要不咱先吃个午饭再说？”' },
      { scene: '领导画了一个极其离谱的加班大饼', reaction: '带头鼓掌喊“老板英明”，转头收拾好背包准点打卡溜号。' },
      { scene: '同事之间勾心斗角争抢头功', reaction: '在旁边美滋滋嗑瓜子看戏：“你们先争，我挑点轻松的辅助活干干就行。”' },
    ],
    nobleMatch: {
      key: 'RDEO',
      name: '牛魔王人格',
      brief: '江湖派松弛大佬，下班准点一起约酒局吃烤串，绝不聊半句工作。',
      script: '“走啊牛哥！今天那点破事儿别理了，咱们老地方不见不散！”',
    },
    nemesisMatch: {
      key: 'FCES',
      name: '孙悟空人格',
      brief: '全宇宙最卷的破局狂魔，天天揪着你耳朵催进度，完全不给你回高老庄的机会。',
      script: '遇到猴哥催命，立刻乖巧认怂并递上一份他最爱看的极简进度条，稳住他再悄悄撤退。',
    },
    dualSoulStrategy: '高老庄的快乐固然无价，但偶尔展现一次“天蓬元帅”的真本事（比如关键时刻扛住一次大活），能让你在团队里的地位稳如泰山，以后摸鱼更没人敢管。',
    sanctuaryTips: [
      '学会“精准交差术”：摸清老板最在意的 1 个核心指标做到 80 分，其余琐事果断放水。',
      '继续保持你“绝不委屈自己”的顶级天赋，你就是身边焦虑朋友们的心理医生。',
      '如果真遇到了值得投入的好项目，不妨偶尔收起行李箱，惊艳所有人一次。',
    ],
    loveContext: {
      title: '分行李回高老庄主理人',
      tags: ['#一吵架就分行李', '#快乐至上恋人', '#绝不委屈自己'],
      originalQuote: '一吵架闹心就想分行李回高老庄，吃顿好的立马哄好，绝不纠结隔夜。',
      authoredQuote: '谈恋爱图的就是开心省事，要是每天都像上刑一样累，那我宁可回高老庄啃猪蹄。',
      rarityLabel: '高老庄·快乐松弛型',
      introAnalysis: '你是恋爱里最懂“反消耗”的快乐选手！遇到沉重说教或无理取闹就想战略撤退（R+D），平时嘴甜会哄人（H），一切以两个人吃好睡香、开心省事为最高准则（S）。',
      spoilerTeaser: '你的恋爱宿命克星正是【孙悟空型恋人】，他天天盯着你查岗催成长、不准你躺平摆烂，你唯一的对策是……',
      previewTip: '【恋爱避坑先看 1 条】每次闹别扭别动不动真把“分行李”挂在嘴边，把“我不干了”换成“我需要吃顿好的回血”，既撒了娇又不会伤感情。',
      trueFormName: '天河水军·红尘享乐天蓬法相',
      trueFormOrigin: '看透了繁文缛节不如一碗热腾腾的排骨汤实在。和你谈恋爱几乎没有沉重的精神压力，永远充满烟火气与欢声笑语。',
      psychAnalysis: '你的精神内核健康得让人羡慕！你绝不内耗自我攻击，也不吃情绪勒索那一套，懂得用美食、睡觉和幽默瞬间自愈。唯一要注意的是别在伴侣真正需要你认真扛事时，习惯性开玩笑糊弄过去。',
      scenes: [
        { scene: '两个人因为生活琐事吵得不可开交', reaction: '脑子里已经开始看回家车票，嘴上却笑着说：“要不咱俩先点个烤串边吃边吵？”' },
        { scene: '伴侣非要拉着你聊沉重的人生规划与上进心', reaction: '连连点头说“宝贝说得对”，转头就拉着他窝进沙发看喜剧电影。' },
        { scene: '被对象误会或者惹生气了', reaction: '绝不憋着生闷气，当场买份最爱吃的甜品吃完，睡一觉第二天又笑嘻嘻的了。' },
      ],
      nobleMatch: {
        key: 'RDEO',
        name: '牛魔王人格',
        brief: '同样松弛自在、不爱管东管西的江湖派伴侣，俩人凑一起每天只有快乐没有焦虑。',
        script: '“别理那些乱七八糟的事了，今晚去老地方吃烤肉喝两杯！”',
      },
      nemesisMatch: {
        key: 'FCES',
        name: '孙悟空人格',
        brief: '全宇宙最较真的行动派，天天揪着你耳朵不准偷懒敷衍，完全不给你回高老庄的机会。',
        script: '遇到较真伴侣，先把他最在意的两件核心事麻利办妥，剩下的时间就能安心躺平。',
      },
      dualSoulStrategy: '松弛快乐固然是恋爱顶级天赋，但在伴侣脆弱或遭遇大事时，偶尔收起行李箱、认真稳重地站出来为他撑一次伞，他会死心塌地爱你一辈子。',
      sanctuaryTips: [
        '记住伴侣最在意的 1-2 个核心底线（比如纪念日或报备），其余小事开心就好。',
        '别拿“分行李/散伙”当口头禅，说多了容易让缺乏安全感的伴侣当真。',
        '继续保持你“绝不委屈自己”的天赋，你就是这段关系里的快乐源泉。',
      ],
    },
  },
  {
    id: 15,
    key: 'RDEO',
    name: '牛魔王人格',
    title: '江湖派松弛大佬',
    tags: ['#顶配钝感力', '#天塌不惊', '#准点下班'],
    originalQuote: '按自己的生活节奏走，外头风浪再大也不耽误下班准点约酒局。',
    authoredQuote: '天塌下来有高个子顶着，我只负责按自己的规矩活得潇洒自在。',
    rarityLabel: '积雷山·平天松弛型',
    introAnalysis: '你是职场江湖里气场最稳的松弛大佬。你极少主动卷入是非（R），边界切割干脆（D），不爱搞虚头巴脑的迎合（E），但极其看重自己的原则与生活节奏（O）。',
    spoilerTeaser: '你的宿命工位克星正是【铁扇公主型】，你越是云淡风轻出门约酒局，她那把芭蕉扇就越容易……',
    previewTip: '【免费先看 1 条锦囊】你的松弛感是顶级天赋，但遇到急脾气搭档时，临走前留一句“明天上午十点准时给你”，能少挨 90% 的骂。',
    trueFormName: '翠云积雷·平天大圣法相',
    trueFormOrigin: '七大圣之首平天大圣，号令一方妖王却从不轻易出山。真身代表“极度自洽的江湖大佬定力，不依附、不内耗、按自己时区生活”。',
    psychAnalysis: '你的 Shield（职场钝感屏蔽力）几乎点满，情绪极其稳定，很难被外界焦虑传染。但过度的“按自己节奏走”，在高压协作团队里容易让搭档觉得你不够上心，甚至引发信任危机。',
    officeScenes: [
      { scene: '大群里为了一个紧急需求吵翻了天', reaction: '淡定喝完手里的茶，确认没 @ 到自己核心职责后，准点拎包赴约。' },
      { scene: '领导半夜两点在群里发长篇大论', reaction: '睡眠质量毫无影响，第二天上午十点慢悠悠回一个“收到”。' },
      { scene: '面对复杂的人际站队和利益纠葛', reaction: '谁也不站，谁也不得罪，凭自己的一身硬功夫和江湖口碑稳坐钓鱼台。' },
    ],
    nobleMatch: {
      key: 'RDHS',
      name: '猪八戒人格',
      brief: '最懂享受生活的酒肉知己，凑一起永远只有快乐没有焦虑。',
      script: '“别提工作那些扫兴事，今晚这顿算我的，喝完再说！”',
    },
    nemesisMatch: {
      key: 'FCEO',
      name: '铁扇公主人格',
      brief: '家里着火你还出门喝酒，她不抄芭蕉扇追着你满山跑才怪。',
      script: '遇到铁扇公主催活，千万别装死，先给她一个明确的完成时间点稳住军心。',
    },
    dualSoulStrategy: '江湖大佬的松弛感需要“关键时刻一诺千金”来支撑。只要承诺过的节点绝不掉链，平时再怎么潇洒准点下班也没人敢有半句怨言。',
    sanctuaryTips: [
      '和队友对齐时，把“大概/回头”换成具体的时间点，既保住自由又给足对方安全感。',
      '保持你对生活的热爱与社交圈，工作只是人生的一小部分。',
      '在关键节点偶尔露一手大佬级兜底实力，就能一直稳坐积雷山。',
    ],
    loveContext: {
      title: '顶配钝感江湖恋人',
      tags: ['#顶配钝感力', '#按自己节奏爱', '#天塌不惊'],
      originalQuote: '外头风浪再大也不耽误约朋友喝酒打牌，按自己节奏稳稳过日子。',
      authoredQuote: '爱你是真的，但我也有自己的江湖和哥们儿，别想用粘人把我绑死。',
      rarityLabel: '积雷山·平天松弛型',
      introAnalysis: '在亲密关系里，你是气场最稳、钝感力最强的江湖大佬（R+D+E+O）。你不爱玩虚头巴脑的浪漫（E），极其看重自己的私人空间与生活原则（O），很难被伴侣的情绪小风浪掀翻。',
      spoilerTeaser: '你的恋爱宿命克星正是【铁扇公主型恋人】，你越是云淡风轻出门约酒局不回消息，她那把芭蕉扇就越容易……',
      previewTip: '【恋爱避坑先看 1 条】你的松弛感是好事，但出门跟朋友聚会前提前发一句“大概十一点回”，能直接减少 90% 的家庭战争。',
      trueFormName: '翠云积雷·平天自在法相',
      trueFormOrigin: '七大圣之首平天大圣，在感情里从不黏黏糊糊、也不爱猜来猜去，只要各自守好规矩，就能潇洒自在地长久相处。',
      psychAnalysis: '你的情绪屏蔽力几乎拉满，不会因为对方少回一条消息就胡思乱想。但过度的“慢半拍”和“各过各的”，容易让需要高浓度陪伴的伴侣感到被忽视，觉得你像一块捂不热的石头。',
      scenes: [
        { scene: '伴侣气鼓鼓发了一连串质问消息', reaction: '淡定喝完手里的茶，过半小时慢悠悠回一句：“先别急，我晚上回来买份宵夜给你。”' },
        { scene: '面对对象各种暗示想收礼物或过节', reaction: '完全没听懂弦外之音，直到对方直白说出口才恍然大悟：“早说嘛，买！”' },
        { scene: '家里真遇到买房、借钱或外部麻烦等硬仗', reaction: '平时看似散漫，关键时刻一声不吭稳稳把事办妥，大佬气场瞬间拉满。' },
      ],
      nobleMatch: {
        key: 'RDHS',
        name: '猪八戒人格',
        brief: '同样爱吃爱玩、不爱胡思乱想的快乐伴侣，俩人凑一起绝不互相折磨，松弛感拉满。',
        script: '“今天别做饭了，走，带你去吃那家新开的烧烤摊！”',
      },
      nemesisMatch: {
        key: 'FCEO',
        name: '铁扇公主人格',
        brief: '家里火烧眉毛你还在外面淡定约酒局，她不抄起芭蕉扇追着你满山跑才怪。',
        script: '遇到急脾气伴侣，千万别装死不回消息，先给一个明确的回家时间点稳住对方。',
      },
      dualSoulStrategy: '江湖大佬的松弛需要“言出必行”来撑腰。只要答应伴侣的事绝不放鸽子，平时多给自己留点自由空间对方也不会有怨言。',
      sanctuaryTips: [
        '把“一会儿/回头”换成具体时间点，给足伴侣确定感。',
        '偶尔放下哥们儿局和手机，专心陪对方看一场电影、吃一顿安静的晚饭。',
        '保持你的大气与担当，在关键时刻做伴侣最稳的靠山。',
      ],
    },
  },
  {
    id: 16,
    key: 'RDES',
    name: '小钻风人格',
    title: '独自巡山自洽摸鱼王',
    tags: ['#独自自洽', '#快乐摸鱼王', '#精神零内耗'],
    originalQuote: '智力随缘、心地善良，只要没人催就独自快乐巡山、精神零内耗。',
    authoredQuote: '大王叫我来巡山，我把人间转一转；只要不点我名，风吹草动全当风景看。',
    rarityLabel: '狮驼岭·零内耗巡山型',
    introAnalysis: '你是全书最纯真快乐的“精神零内耗”物种！你不卷不抢（R），不揽多余责任（D），不喜欢复杂社交（E），一切怎么省心自在怎么来（S），每天都能在自己的小世界里自洽发芽。',
    spoilerTeaser: '你的宿命工位克星正是【如来佛祖型】，他那套宏大无比的八十一难大流程一旦砸下来，你当场就会……',
    previewTip: '【免费先看 1 条锦囊】巡山摸鱼也要带好“巡山小本本”，把每天做完的小事随手打个勾，大王查岗时才不会慌。',
    trueFormName: '狮驼岭·无忧巡山小妖法相',
    trueFormOrigin: '狮驼岭最快乐的小钻风，没有称霸三界的野心，只求每天拎着铜锣快乐巡山。真身象征“剥离一切功利焦虑后，最本真轻盈的生命松弛感”。',
    psychAnalysis: '你的快乐阈值极低，一杯奶茶、准点下班、没人催活就能让你开心一整天。你从不主动害人，也不爱听人画饼。唯一的风险是如果长期处于“纯巡山状态”，在公司大裁员或组织剧变时抗风险能力较弱。',
    officeScenes: [
      { scene: '大王（老板）派了一堆人去开复杂战略会', reaction: '完美躲在工位角落，戴上耳机一边摸鱼一边把自己的小任务慢悠悠做完。' },
      { scene: '听说隔壁部门又在通宵内卷冲业绩', reaction: '真心佩服但绝不加入，转身去楼下买了个烤红薯开心回家。' },
      { scene: '突然被点名问最近在忙什么', reaction: '瞪大无辜的双眼，老老实实把巡山记录念了一遍，居然莫名蒙混过关。' },
    ],
    nobleMatch: {
      key: 'RCHS',
      name: '奔波儿灞人格',
      brief: '全三界最合拍的巡山摸鱼搭子，一个巡山一个巡潭，快乐无边。',
      script: '“走啊兄弟，前面那条街新开了家店，咱们巡完这圈去尝尝！”',
    },
    nemesisMatch: {
      key: 'RDHO',
      name: '如来佛祖人格',
      brief: '八十一难宏大流程和顶层 KPI 砸下来，当场把你吓得铜锣都掉了。',
      script: '远离过度宏大叙事与高压 KPI 团队，找一个节奏舒缓、按部就班的岗位才是天堂。',
    },
    dualSoulStrategy: '你的零内耗体质是现代社会最稀缺的宝藏。只需要在快乐巡山之余，偷偷攒一点硬核生存小技能（O 轴留痕），就能一辈子安稳快乐地摸鱼下去。',
    sanctuaryTips: [
      '把每天的常规工作流程标准化，2 小时干完就能心安理得快乐摸鱼 6 小时。',
      '保护好你那份纯粹与善良，但遇到明显甩锅时记得学奔波儿灞礼貌躲开。',
      '永远不要为没发生的事提前焦虑，你的松弛感本身就是最好的护身符。',
    ],
    loveContext: {
      title: '零内耗佛系小甜妖',
      tags: ['#恋爱零内耗', '#不猜不疑', '#快乐小太阳'],
      originalQuote: '不查岗、不翻旧账、不胡思乱想，只要没人找茬就自己乐呵呵过日子。',
      authoredQuote: '大王在忙我也乐得清闲，刷刷剧喝杯奶茶，谈恋爱嘛开心最要紧！',
      rarityLabel: '狮驼岭·零内耗巡山型',
      introAnalysis: '你是恋爱市场里最稀缺的“精神零内耗”物种！你不爱黏人查岗（R+D），懒得玩猜心思的套路（E），怎么舒服自在怎么谈（S），心态好到连天塌下来都能当被子盖。',
      spoilerTeaser: '你的恋爱宿命克星正是【如来佛祖型恋人】，他那套动不动就规划五年十年、考核恋爱质量的宏大框架，会把你吓到……',
      previewTip: '【恋爱避坑先看 1 条】佛系不代表不关心，伴侣生病或难过时记得主动发句关心并多抱抱他，别让他误以为你在敷衍。',
      trueFormName: '狮驼岭·无忧自在巡山法相',
      trueFormOrigin: '没有那么多沉重算计与占有欲，只求两个人每天快快乐乐吃吃饭、散散步，是最能治愈高敏感伴侣的宝藏小太阳。',
      psychAnalysis: '你的快乐阈值极低，一杯奶茶、一句夸奖、周末一起窝在沙发就能让你幸福感爆棚。你从不主动挑事，也不爱听画大饼。唯一的风险是遇到真正复杂的情感危机或伴侣长期冷暴力时，反应有时太迟钝。',
      scenes: [
        { scene: '对象加班到深夜没顾上回消息', reaction: '完全不瞎琢磨，自己美滋滋吃完夜宵洗漱睡觉，醒来看到回复开心笑一天。' },
        { scene: '周围闺蜜/兄弟天天讨论查手机、防劈腿', reaction: '真心觉得好累：“有那功夫不如多打两把游戏，真不合适换人就是了嘛。”' },
        { scene: '被伴侣突然拉着认真讨论“你爱不爱我”', reaction: '瞪大清澈愚蠢的双眼老实回答：“爱呀，你看我刚才还给你留了最后一口烤肠！”' },
      ],
      nobleMatch: {
        key: 'RCHS',
        name: '奔波儿灞人格',
        brief: '全三界最合拍的快乐躺平搭子，俩人都不内耗不作妖，相处起来像神仙一样轻松。',
        script: '“走啊宝贝，前面新开了家糖水铺，咱们逛完街去尝尝！”',
      },
      nemesisMatch: {
        key: 'RDHO',
        name: '如来佛祖人格',
        brief: '天天给你讲深刻的人生规划和亲密关系考核，当场把你吓得手里奶茶都掉了。',
        script: '远离控制欲太强、天天爱当人生导师的伴侣，找个同样简单快乐的人才是天堂。',
      },
      dualSoulStrategy: '你的简单纯粹与零内耗体质，本身就是对抗这个焦虑时代最好的解药。只需多留一分察觉伴侣小情绪的细心，你就能把恋爱谈得既甜又稳。',
      sanctuaryTips: [
        '记住伴侣几个重要的日子和禁忌，用一点小行动证明你的在乎。',
        '保护好你的善良与松弛，如果遇到消耗你的烂人记得及时止损。',
        '永远不要为没发生的事提前焦虑，你的松弛感本身就是最好的护身符。',
      ],
    },
  },
];
