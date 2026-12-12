// upload-copy-board.mjs · 推送机审通过的文案到手机复制板
// 用法: node ".agent/skills/xhs-note-operator/scripts/upload-copy-board.mjs" --file <文案.md> [--test all-matrix]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(k); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };

const file = arg('--file');
const testId = arg('--test', 'all-matrix');
const apiUrl = arg('--url', process.env.COPY_BOARD_URL || '');
let token = process.env.COPY_BOARD_TOKEN || '';
const tokenFile = path.join(os.homedir(), '.copy-board-token');
if (!token && fs.existsSync(tokenFile)) {
  token = fs.readFileSync(tokenFile, 'utf8').trim();
}

if (!file || !token || !apiUrl) {
  console.error('用法: COPY_BOARD_URL=<接口URL> COPY_BOARD_TOKEN=<Token> node upload-copy-board.mjs --file <YYYY-MM-DD_名称.md> [--test all-matrix]');
  process.exit(1);
}

const content = fs.readFileSync(file, 'utf8');
const filename = path.basename(file);

const res = await fetch(apiUrl, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Authorization': `Bearer ${token}`,
  },
  body: JSON.stringify({ testId, filename, content, mode: 'text' }),
});

const data = await res.json();
if (!res.ok || !data.ok) {
  console.error('上传失败:', data);
  process.exit(1);
}
console.log('上传成功:', JSON.stringify(data));