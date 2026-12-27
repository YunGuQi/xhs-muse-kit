// upload-copy-board.mjs · 推送机审通过的文案与图片到手机复制板（支持全量/哈希跳过/单字段/单篇增量更新）
//
// 1. 全量推送（自动 sha256 哈希比对跳过未变图片）:
//    COPY_BOARD_URL="https://test.mutong-xhs.top/copy-api/import" node ".agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs" --file <文案.md> --test city --mode image --cards-dir "design/mobile-copy-board/data/city/xhs-cards"
// 2. 只改文案不传图（--skip-images）:
//    COPY_BOARD_URL="https://test.mutong-xhs.top/copy-api/import" node ".agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs" --file <文案.md> --test city --mode image --skip-images
// 3. 单字段增量更新（--only cover,title,body,tags,comment,images）:
//    COPY_BOARD_URL="https://test.mutong-xhs.top/copy-api/import" node ".agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs" --file <文案.md> --test city --only title,body
// 4. 指定单篇增量更新（--card <cardId> 可组合 --only）:
//    COPY_BOARD_URL="https://test.mutong-xhs.top/copy-api/import" node ".agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs" --file <文案.md> --test city --card city1212v01 --only body
//    COPY_BOARD_URL="https://test.mutong-xhs.top/copy-api/import" node ".agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs" --file <文案.md> --test city --card city1212b07 --only images --cards-dir "design/mobile-copy-board/data/city/xhs-cards"

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';

const argv = process.argv.slice(2);
const arg = (k, d) => {
  const i = argv.indexOf(k);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : d;
};
const hasFlag = (k) => argv.includes(k);

const file = arg('--file');
const testId = arg('--test', 'all-matrix');
const mode = arg('--mode', 'text');
const cardsDir = arg('--cards-dir', '');
const apiUrl = arg('--url', process.env.COPY_BOARD_URL || '');
const skipImages = hasFlag('--skip-images');
const forceImages = hasFlag('--force-images');
const onlyRaw = arg('--only', '');
const cardFilterRaw = arg('--card', '');
const accountArg = arg('--account', '');

const VALID_FIELDS = new Set(['cover', 'title', 'body', 'tags', 'comment', 'images']);
const TEXT_FIELDS = ['cover', 'title', 'body', 'tags', 'comment'];

if (mode !== 'text' && mode !== 'image') {
  console.error(`❌ 无效的 --mode 参数: ${mode}（仅支持 text 或 image）`);
  process.exit(1);
}

const onlyList = onlyRaw
  ? onlyRaw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean)
  : [];
for (const f of onlyList) {
  if (!VALID_FIELDS.has(f)) {
    console.error(`❌ 无效的 --only 字段: ${f}（允许: cover,title,body,tags,comment,images）`);
    process.exit(1);
  }
}

const cardFilterList = cardFilterRaw
  ? cardFilterRaw.split(',').map((s) => s.trim()).filter(Boolean)
  : [];

let token = process.env.COPY_BOARD_TOKEN || '';
const tokenFile = path.join(os.homedir(), '.copy-board-token');
if (!token && fs.existsSync(tokenFile)) {
  token = fs.readFileSync(tokenFile, 'utf8').trim();
}

if (!file || !token || !apiUrl) {
  console.error('用法: COPY_BOARD_URL=<接口URL> COPY_BOARD_TOKEN=<Token> node upload-copy-board.mjs --file <YYYY-MM-DD_名称.md> [--test all-matrix] [--mode text|image] [--cards-dir <目录>] [--skip-images] [--only 字段] [--card cardId]');
  process.exit(1);
}

if (!fs.existsSync(file)) {
  console.error(`❌ 文案文件不存在: ${file}`);
  process.exit(1);
}

function deriveEndpoint(baseImportUrl, endpointName) {
  if (/\/import\/?$/.test(baseImportUrl)) {
    return baseImportUrl.replace(/\/import\/?$/, `/${endpointName}`);
  }
  return baseImportUrl.replace(/\/+$/, '') + `/${endpointName}`;
}

function extractDocAccount(mdText) {
  const headMatch = String(mdText || '').match(/(?:^|\r?\n)>\s*\*\*账号\*\*[：:]\s*([^\r\n`]+)/);
  if (headMatch) return headMatch[1].trim();
  const metaMatch = String(mdText || '').match(/`[^`]*?(?:^|[｜|])账号=([^｜|`]+)[^`]*`/);
  return metaMatch ? metaMatch[1].trim() : '';
}
function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

async function postJsonWithRetry(url, bodyObj, { timeoutMs = 30000, retries = 3, label = 'request' } = {}) {
  const bodyStr = JSON.stringify(bodyObj);
  let lastErr;
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Authorization': `Bearer ${token}`,
        },
        body: bodyStr,
        signal: AbortSignal.timeout(timeoutMs),
      });
      const rawText = await res.text();
      let data;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error(`HTTP ${res.status} 非 JSON 响应: ${rawText.slice(0, 200)}`);
      }
      if (!res.ok || !data.ok) {
        throw new Error(`HTTP ${res.status}: ${data.error || JSON.stringify(data)}`);
      }
      return data;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        const waitMs = attempt * 1500;
        console.warn(`⚠️ ${label} 第 ${attempt}/${retries} 次失败 (${err?.message || err})，${waitMs}ms 后重试...`);
        await new Promise((r) => setTimeout(r, waitMs));
      }
    }
  }
  throw new Error(`${label} 重试 ${retries} 次后仍失败: ${lastErr?.message || lastErr}`);
}

/**
 * 与前端 parse-md.js 同构解析卡片字段
 */
function parseCardsFromMd(mdText) {
  const fenceRe = /```text\r?\n([\s\S]*?)```/g;
  const blocks = [];
  let m;
  while ((m = fenceRe.exec(mdText))) {
    blocks.push({
      fullStart: m.index,
      fullEnd: m.index + m[0].length,
      body: m[1],
    });
  }

  const parsed = [];
  for (let i = 0; i < blocks.length; i++) {
    const blk = blocks[i];
    const nextStart = i + 1 < blocks.length ? blocks[i + 1].fullStart : mdText.length;
    const afterBlock = mdText.slice(blk.fullEnd, nextStart);
    const metaMatch = afterBlock.match(/^\r?\n(`([^`]+)`)\s*(?:\r?\n|$)/);
    const meta = metaMatch ? metaMatch[2] : '';
    const idMatch = meta.match(/(?:^|[｜|])cardId=([A-Za-z0-9_-]+)(?:$|[｜|])/);
    const cardId = idMatch ? idMatch[1] : `card_${i + 1}`;
    const commentMatch = afterBlock.match(/(?:^|\r?\n)(?:>\s*)?(?:\*\*)?置顶首评(?:\*\*)?[：:]\s*(.+)/);
    const comment = commentMatch
      ? commentMatch[1].trim().replace(/^`+|`+$/g, '').trim()
      : '';

    const lines = blk.body.replace(/\r\n/g, '\n').split('\n');
    const coverLines = [];
    let title = '';
    const bodyLines = [];
    let tagsLine = '';
    let pMode = 'pre';
    for (const rawLine of lines) {
      const t = rawLine.trim();
      if (t.startsWith('[封面]')) {
        pMode = 'cover';
        const rest = t.slice('[封面]'.length).trim();
        if (rest) coverLines.push(rest);
        continue;
      }
      if (t.startsWith('[标题]')) {
        pMode = 'body';
        title = t.slice('[标题]'.length).trim();
        continue;
      }
      if (pMode === 'cover') {
        if (!t) {
          pMode = 'afterCover';
          continue;
        }
        coverLines.push(t);
        continue;
      }
      if (pMode === 'body' || pMode === 'afterCover') {
        if (/^#[^\s#]/.test(t) || /^#\S/.test(t)) {
          tagsLine = t;
          continue;
        }
        if (t) bodyLines.push(t);
        pMode = 'body';
      }
    }

    parsed.push({
      cardId,
      meta,
      fields: {
        cover: coverLines.join('\n'),
        title,
        body: bodyLines.join('\n'),
        tags: tagsLine,
        comment,
      },
    });
  }
  return parsed;
}

async function uploadImagesIncremental(targetCards) {
  if (!cardsDir || !fs.existsSync(cardsDir)) {
    console.error(`❌ 需要上传图片时必须指定有效的 --cards-dir 目录（当前: ${cardsDir || '未提供'}）`);
    process.exit(1);
  }

  const seenCards = new Set();
  const imageQueue = [];

  for (const c of targetCards) {
    if (seenCards.has(c.cardId)) continue;
    seenCards.add(c.cardId);

    const cardFolder = path.join(cardsDir, c.cardId);
    if (!fs.existsSync(cardFolder) || !fs.statSync(cardFolder).isDirectory()) {
      console.error(`❌ 缺少卡片图片目录: ${cardFolder}`);
      process.exit(1);
    }
    const pngFiles = fs
      .readdirSync(cardFolder)
      .filter((f) => /\.png$/i.test(f))
      .sort((a, b) => a.localeCompare(b, 'en'));
    if (pngFiles.length === 0) {
      console.error(`❌ 图片目录中没有任何 .png 文件: ${cardFolder}`);
      process.exit(1);
    }
    for (const png of pngFiles) {
      const fullPath = path.join(cardFolder, png);
      const buf = fs.readFileSync(fullPath);
      imageQueue.push({
        cardId: c.cardId,
        filename: png,
        buf,
        sha256: sha256Buffer(buf),
        sizeKB: Math.round(buf.length / 1024),
      });
    }
  }

  let remoteHashes = {};
  if (!forceImages) {
    const checkHashesUrl = deriveEndpoint(apiUrl, 'check-hashes');
    const hashRes = await postJsonWithRetry(
      checkHashesUrl,
      { testId, cardIds: Array.from(seenCards) },
      { timeoutMs: 20000, retries: 3, label: '查询服务端图片哈希' }
    );
    remoteHashes = hashRes.hashes || {};
  }

  const uploadImageUrl = deriveEndpoint(apiUrl, 'upload-image');
  const totalImgs = imageQueue.length;
  let uploadedImages = 0;
  let skippedImages = 0;

  for (let i = 0; i < totalImgs; i++) {
    const item = imageQueue[i];
    const key = `${item.cardId}/${item.filename}`;
    if (!forceImages && remoteHashes[key] && remoteHashes[key] === item.sha256) {
      skippedImages += 1;
      console.log(`[${i + 1}/${totalImgs}] 跳过 ${key} (sha256一致, skipped)`);
      continue;
    }

    await postJsonWithRetry(
      uploadImageUrl,
      { testId, cardId: item.cardId, filename: item.filename, data: item.buf.toString('base64') },
      { timeoutMs: 30000, retries: 3, label: `[${i + 1}/${totalImgs}] ${key}` }
    );
    uploadedImages += 1;
    console.log(`[${i + 1}/${totalImgs}] 上传 ${key} (${item.sizeKB} KB, uploaded) ... OK`);
  }

  return { uploadedImages, skippedImages, totalImgs };
}

let content = fs.readFileSync(file, 'utf8');
const docAccount = (accountArg || extractDocAccount(content) || '').trim();
const filename = path.basename(file);
const allParsedCards = parseCardsFromMd(content);

if (allParsedCards.length === 0) {
  console.error('❌ 文案中未找到任何 ```text 卡块');
  process.exit(1);
}

// 筛选目标卡片（若有 --card）
let targetCards = allParsedCards;
if (cardFilterList.length > 0) {
  const filterSet = new Set(cardFilterList);
  targetCards = allParsedCards.filter((c) => filterSet.has(c.cardId));
  if (targetCards.length !== filterSet.size) {
    const foundSet = new Set(targetCards.map((c) => c.cardId));
    const missing = cardFilterList.filter((id) => !foundSet.has(id));
    console.error(`❌ 在 ${filename} 中找不到指定 cardId: ${missing.join(', ')}`);
    process.exit(1);
  }
}

const wantsOnlyMode = onlyList.length > 0 || cardFilterList.length > 0;

if (wantsOnlyMode) {
  const wantsImages = onlyList.includes('images') || (onlyList.length === 0 && mode === 'image' && !skipImages);
  const selectedTextFields = onlyList.length > 0
    ? onlyList.filter((f) => f !== 'images')
    : TEXT_FIELDS;

  let imgStats = { uploadedImages: 0, skippedImages: 0, totalImgs: 0 };
  if (wantsImages && !skipImages) {
    imgStats = await uploadImagesIncremental(targetCards);
  }

  if (selectedTextFields.length > 0) {
    const updates = targetCards.map((c) => {
      const fields = {};
      for (const f of selectedTextFields) {
        fields[f] = c.fields[f] ?? '';
      }
      return { cardId: c.cardId, fields };
    });

    const partialUrl = deriveEndpoint(apiUrl, 'partial-update');
    const resData = await postJsonWithRetry(
      partialUrl,
      { testId, filename, ...(docAccount ? { account: docAccount } : {}), updates,
        uploadedImages: imgStats.uploadedImages,
        skippedImages: imgStats.skippedImages,
      },
      { timeoutMs: 30000, retries: 3, label: `增量更新 ${filename}` }
    );
    console.log('上传成功:', JSON.stringify(resData));
  } else {
    console.log('上传成功:', JSON.stringify({
      ok: true,
      testId,
      id: filename.replace(/\.md$/, ''),
      filename,
      partial: true,
      updatedCards: targetCards.map((c) => c.cardId),
      updatedFields: ['images'],
      uploadedImages: imgStats.uploadedImages,
      skippedImages: imgStats.skippedImages,
      url: 'https://test.mutong-xhs.top/copy/',
    }));
  }
  process.exit(0);
}

// ── 常规全量模式 ────────────────────────────────────────────────────────────
if (mode === 'text') {
  const data = await postJsonWithRetry(
    apiUrl,
    { testId, filename, content, mode: 'text', ...(docAccount ? { account: docAccount } : {}) },
    { timeoutMs: 45000, retries: 3, label: `上传文字版 ${filename}` }
  );
  console.log('上传成功:', JSON.stringify(data));
  process.exit(0);
}

// 图片模式：--skip-images 只推文案，保留服务端图片
if (skipImages) {
  const finalizeUrl = deriveEndpoint(apiUrl, 'finalize');
  const finalRes = await postJsonWithRetry(
    finalizeUrl,
    { testId, filename, content, mode: 'image', ...(docAccount ? { account: docAccount } : {}), skipImages: true, uploadedImages: 0, skippedImages: 0 },
    { timeoutMs: 30000, retries: 3, label: `仅更新文案 ${filename} (--skip-images)` }
  );
  console.log('上传成功:', JSON.stringify(finalRes));
  process.exit(0);
}

// 图片模式全量（带 sha256 哈希跳过 + 自动补齐缺失切片/页数）
if (!cardsDir || !fs.existsSync(cardsDir)) {
  console.error(`❌ 图片模式必须指定有效的 --cards-dir 目录（当前: ${cardsDir || '未提供'}）`);
  process.exit(1);
}

const cardBlockRe = /(```text[\s\S]*?```\r?\n`([^`]+)`)/g;
content = content.replace(cardBlockRe, (full, _whole, meta) => {
  const idMatch = meta.match(/(?:^|[｜|])cardId=([A-Za-z0-9_-]+)(?:$|[｜|])/);
  if (!idMatch) return full;
  const cardId = idMatch[1];
  const cardFolder = path.join(cardsDir, cardId);
  if (!fs.existsSync(cardFolder) || !fs.statSync(cardFolder).isDirectory()) return full;
  const pngFiles = fs.readdirSync(cardFolder).filter((f) => /\.png$/i.test(f)).sort((a, b) => a.localeCompare(b, 'en'));
  if (!pngFiles.length) return full;

  let updatedMeta = meta;
  if (!/(?:^|[｜|])切片=xhs-cards\//.test(updatedMeta)) {
    updatedMeta += `｜切片=xhs-cards/${cardId}/${pngFiles[0]}`;
  }
  if (!/(?:^|[｜|])(?:页数|张数|cardCount)=\d+/.test(updatedMeta)) {
    updatedMeta += `｜页数=${pngFiles.length}`;
  }
  return full.replace('`' + meta + '`', '`' + updatedMeta + '`');
});

const imgStats = await uploadImagesIncremental(allParsedCards);
console.log(`图片同步完成: uploaded=${imgStats.uploadedImages}, skipped=${imgStats.skippedImages}, total=${imgStats.totalImgs}`);

const finalizeUrl = deriveEndpoint(apiUrl, 'finalize');
const finalRes = await postJsonWithRetry(
  finalizeUrl,
  { testId, filename, content, mode: 'image', ...(docAccount ? { account: docAccount } : {}), uploadedImages: imgStats.uploadedImages,
    skippedImages: imgStats.skippedImages,
  },
  { timeoutMs: 30000, retries: 3, label: `写入文案与索引 ${filename}` }
);

console.log('上传成功:', JSON.stringify(finalRes));
