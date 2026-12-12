// upload-copy-board.mjs · 推送机审通过的文案（及图片版 PNG 卡片）到手机复制板
//
// 文字版用法（向后兼容）:
//   COPY_BOARD_URL="https://test.mutong-xhs.top/copy-api/import" node ".agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs" --file <文案.md> --test all-matrix
//
// 图片版用法:
//   COPY_BOARD_URL="https://test.mutong-xhs.top/copy-api/import" node ".agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs" --file <文案.md> --test city --mode image --cards-dir "design/mobile-copy-board/data/all-matrix/xhs-cards"

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const argv = process.argv.slice(2);
const arg = (k, d) => {
  const i = argv.indexOf(k);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : d;
};

const file = arg('--file');
const testId = arg('--test', 'all-matrix');
const mode = arg('--mode', 'text');
const cardsDir = arg('--cards-dir', '');
const apiUrl = arg('--url', process.env.COPY_BOARD_URL || '');

if (mode !== 'text' && mode !== 'image') {
  console.error(`❌ 无效的 --mode 参数: ${mode}（仅支持 text 或 image）`);
  process.exit(1);
}

let token = process.env.COPY_BOARD_TOKEN || '';
const tokenFile = path.join(os.homedir(), '.copy-board-token');
if (!token && fs.existsSync(tokenFile)) {
  token = fs.readFileSync(tokenFile, 'utf8').trim();
}

if (!file || !token || !apiUrl) {
  console.error('用法: COPY_BOARD_URL=<接口URL> COPY_BOARD_TOKEN=<Token> node upload-copy-board.mjs --file <YYYY-MM-DD_名称.md> [--test all-matrix] [--mode text|image] [--cards-dir <PNG根目录>]');
  process.exit(1);
}

if (!fs.existsSync(file)) {
  console.error(`❌ 文案文件不存在: ${file}`);
  process.exit(1);
}

let content = fs.readFileSync(file, 'utf8');
const filename = path.basename(file);
const images = [];

if (mode === 'image') {
  if (!cardsDir || !fs.existsSync(cardsDir)) {
    console.error(`❌ 图片模式必须指定有效的 --cards-dir 目录（当前: ${cardsDir || '未提供'}）`);
    process.exit(1);
  }

  const cardBlockRe = /(```text[\s\S]*?```\r?\n`([^`]+)`)/g;
  const seenCards = new Set();
  let matchCount = 0;

  content = content.replace(cardBlockRe, (full, _whole, meta) => {
    matchCount += 1;
    const idMatch = meta.match(/(?:^|｜)cardId=([A-Za-z0-9_-]+)(?:$|｜)/);
    if (!idMatch) {
      console.error(`❌ 第 ${matchCount} 张卡片的反引号标注行缺少 cardId=xxx，无法定位图片目录`);
      process.exit(1);
    }
    const cardId = idMatch[1];
    const cardFolder = path.join(cardsDir, cardId);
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

    if (!seenCards.has(cardId)) {
      seenCards.add(cardId);
      for (const png of pngFiles) {
        const buf = fs.readFileSync(path.join(cardFolder, png));
        images.push({
          cardId,
          filename: png,
          data: buf.toString('base64'),
        });
      }
    }

    let updatedMeta = meta;
    if (!/(?:^|｜)切片=xhs-cards\//.test(updatedMeta)) {
      updatedMeta += `｜切片=xhs-cards/${cardId}/${pngFiles[0]}`;
    }
    if (!/(?:^|｜)(?:页数|张数|cardCount)=\d+/.test(updatedMeta)) {
      updatedMeta += `｜页数=${pngFiles.length}`;
    }

    return full.replace('`' + meta + '`', '`' + updatedMeta + '`');
  });

  if (matchCount === 0) {
    console.error('❌ 文案中未找到任何 ```text + `标注行` 结构，无法执行图片版推送');
    process.exit(1);
  }
}

const payload = {
  testId,
  filename,
  content,
  mode,
  ...(images.length > 0 ? { images } : {}),
};

const res = await fetch(apiUrl, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Authorization': `Bearer ${token}`,
  },
  body: JSON.stringify(payload),
});

const rawText = await res.text();
let data;
try {
  data = JSON.parse(rawText);
} catch {
  console.error(`❌ 服务端返回非 JSON (HTTP ${res.status}): ${rawText.slice(0, 300)}`);
  process.exit(1);
}

if (!res.ok || !data.ok) {
  console.error('❌ 上传失败:', data);
  process.exit(1);
}

console.log('上传成功:', JSON.stringify(data));