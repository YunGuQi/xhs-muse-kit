#!/usr/bin/env node
/**
 * 小红书 1080x1440 HTML 图卡渲染器（零外部 npm 依赖）
 *
 * 原理：
 *   1. 启动本地 127.0.0.1 静态 HTTP 服务（仅服务 HTML 所在目录及工作区根路径，支持绝对/相对本地图片路径）
 *   2. 调用本机 Chrome / Edge --headless --remote-debugging-port=0
 *   3. 通过 Node 原生 WebSocket 连接 CDP，拦截并阻断外部网络请求，校验 .sheet 尺寸与 <img> 完整性
 *   4. 按每个 .sheet 的页面坐标 clip 截取 1080x1440 PNG 并校验 IHDR 尺寸
 */

import fs from 'fs';
import path from 'path';
import http from 'http';
import os from 'os';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TARGET_WIDTH = 1080;
const TARGET_HEIGHT = 1440;

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.gif': 'image/gif',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
};

function parseArgs(argv) {
  const out = { html: '', outDir: '', minPages: 1, strict: false, help: false };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--html') out.html = argv[++i] || '';
    else if (a === '--out-dir') out.outDir = argv[++i] || '';
    else if (a === '--min-pages') out.minPages = Number(argv[++i] || 1);
    else if (a === '--strict') out.strict = true;
    else if (a === '--help' || a === '-h') out.help = true;
  }
  return out;
}

function findBrowser() {
  const candidates = [
    process.env.CHROME_PATH,
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  for (const p of candidates) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error('未找到可用的 Chrome / Edge 浏览器，请设置 CHROME_PATH 环境变量');
}

function startStaticServer(rootDir, htmlFile) {
  const workspaceRoot = path.resolve(__dirname, '../../../..');
  const htmlDir = path.dirname(htmlFile);

  const server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
    if (urlPath === '/__entry__.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      fs.createReadStream(htmlFile).pipe(res);
      return;
    }

    // 支持 /__ws__/ 前缀访问工作区任意本地资产，以及相对 htmlDir 的路径
    let candidate = null;
    if (urlPath.startsWith('/__ws__/')) {
      candidate = path.resolve(workspaceRoot, urlPath.slice('/__ws__/'.length));
    } else {
      const rel = urlPath.replace(/^\/+/, '');
      const inHtmlDir = path.resolve(htmlDir, rel);
      const inWorkspace = path.resolve(workspaceRoot, rel);
      if (fs.existsSync(inHtmlDir) && fs.statSync(inHtmlDir).isFile()) {
        candidate = inHtmlDir;
      } else if (fs.existsSync(inWorkspace) && fs.statSync(inWorkspace).isFile()) {
        candidate = inWorkspace;
      }
    }

    if (!candidate || !fs.existsSync(candidate) || !fs.statSync(candidate).isFile()) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }

    const ext = path.extname(candidate).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'application/octet-stream' });
    fs.createReadStream(candidate).pipe(res);
  });

  return new Promise((resolve, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, port: addr.port });
    });
  });
}

function readPngDimensions(buf) {
  if (buf.length < 24) return null;
  const sig = '89504e470d0a1a0a';
  if (buf.subarray(0, 8).toString('hex') !== sig) return null;
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

class CdpClient {
  constructor(wsUrl) {
    this.wsUrl = wsUrl;
    this.nextId = 1;
    this.pending = new Map();
    this.events = [];
  }

  connect() {
    return new Promise((resolve, reject) => {
      const ws = new WebSocket(this.wsUrl);
      this.ws = ws;
      ws.addEventListener('open', () => resolve());
      ws.addEventListener('error', (err) => reject(err));
      ws.addEventListener('message', (ev) => {
        const msg = JSON.parse(String(ev.data));
        if (msg.id && this.pending.has(msg.id)) {
          const { resolve: res, reject: rej } = this.pending.get(msg.id);
          this.pending.delete(msg.id);
          if (msg.error) rej(new Error(msg.error.message || JSON.stringify(msg.error)));
          else res(msg.result);
        } else if (msg.method) {
          this.events.push(msg);
        }
      });
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    try {
      this.ws?.close();
    } catch (_) {}
  }
}

async function launchBrowserAndConnect(browserPath) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'xhs-html-cdp-'));
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    '--window-size=1200,1600',
    'about:blank',
  ];

  const proc = spawn(browserPath, args, { stdio: ['ignore', 'ignore', 'pipe'] });

  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => {
      reject(new Error(`启动 Headless Chromium 超时: ${stderr}`));
    }, 15000);

    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });

    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chromium 提前退出 (code=${code}): ${stderr}`));
    });
  });

  // 获取页面 target 的 WebSocket URL
  const browserUrl = new URL(wsUrl);
  const targetsRes = await fetch(`http://127.0.0.1:${browserUrl.port}/json/list`);
  const targets = await targetsRes.json();
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
  if (!pageTarget?.webSocketDebuggerUrl) {
    throw new Error('未找到可用的 CDP page target');
  }

  const client = new CdpClient(pageTarget.webSocketDebuggerUrl);
  await client.connect();

  const cleanup = () => {
    client.close();
    try {
      proc.kill('SIGKILL');
    } catch (_) {}
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch (_) {}
  };

  return { client, cleanup };
}

async function main() {
  const args = parseArgs(process.argv);
  if (args.help) {
    console.log(
      'Usage: node render_xhs.mjs --html <path> --out-dir <dir> [--min-pages 1] [--strict]'
    );
    process.exit(0);
  }

  if (!args.html || !args.outDir) {
    throw new Error('缺少必填参数：--html 与 --out-dir');
  }

  const htmlFile = path.resolve(args.html);
  if (!fs.existsSync(htmlFile)) {
    throw new Error(`HTML 文件不存在: ${htmlFile}`);
  }
  const outDir = path.resolve(args.outDir);
  fs.mkdirSync(outDir, { recursive: true });

  const browserPath = findBrowser();
  const { server, port } = await startStaticServer(path.dirname(htmlFile), htmlFile);
  const { client, cleanup } = await launchBrowserAndConnect(browserPath);

  try {
    await client.send('Page.enable');
    await client.send('Network.enable');
    await client.send('Runtime.enable');
    await client.send('Emulation.setDeviceMetricsOverride', {
      width: 1200,
      height: 1600,
      deviceScaleFactor: 1,
      mobile: false,
    });

    const entryUrl = `http://127.0.0.1:${port}/__entry__.html`;
    await client.send('Page.navigate', { url: entryUrl });

    // 等待页面加载完成及图片解码
    await new Promise((r) => setTimeout(r, 500));
    await client.send('Runtime.evaluate', {
      expression: `new Promise(async (resolve) => {
        if (document.readyState !== 'complete') {
          await new Promise(r => window.addEventListener('load', r, { once: true }));
        }
        if (document.fonts && document.fonts.ready) await document.fonts.ready;
        const imgs = [...document.images];
        await Promise.all(imgs.map(img => img.complete ? null : new Promise(r => {
          img.addEventListener('load', r, { once: true });
          img.addEventListener('error', r, { once: true });
        })));
        resolve(true);
      })`,
      awaitPromise: true,
    });

    // 1. 严禁外部网络请求（strict 模式硬阻断）
    const externalRequests = client.events
      .filter((e) => e.method === 'Network.requestWillBeSent')
      .map((e) => e.params?.request?.url || '')
      .filter((u) => /^https?:\/\//i.test(u) && !u.startsWith(`http://127.0.0.1:${port}/`));

    if (args.strict && externalRequests.length > 0) {
      throw new Error(`--strict 拦截到外部网络请求（违反纯内联无外链铁律）: ${externalRequests.join(', ')}`);
    }

    // 2. 测量 .sheet 与 <img> 状态
    const evalRes = await client.send('Runtime.evaluate', {
      expression: `(() => {
        const sheets = [...document.querySelectorAll('.sheet')];
        const sheetMetrics = sheets.map((el, idx) => {
          const rect = el.getBoundingClientRect();
          return {
            index: idx + 1,
            x: rect.left + window.scrollX,
            y: rect.top + window.scrollY,
            width: Math.round(rect.width),
            height: Math.round(rect.height),
            scrollHeight: Math.round(el.scrollHeight),
            scrollWidth: Math.round(el.scrollWidth),
          };
        });
        const brokenImgs = [...document.images]
          .filter(img => !img.complete || img.naturalWidth === 0)
          .map(img => img.getAttribute('src') || '(no-src)');
        return { sheetMetrics, brokenImgs };
      })()`,
      returnByValue: true,
    });

    const { sheetMetrics, brokenImgs } = evalRes.result.value;

    if (sheetMetrics.length < args.minPages) {
      throw new Error(`.sheet 页数不足：实际 ${sheetMetrics.length} 页，要求 >= ${args.minPages} 页`);
    }

    if (brokenImgs.length > 0) {
      throw new Error(`检测到破损图片（严禁空白破图）: ${brokenImgs.join(', ')}`);
    }

    for (const m of sheetMetrics) {
      if (args.strict) {
        if (m.width !== TARGET_WIDTH) {
          throw new Error(`第 ${m.index} 张 .sheet 宽度 ${m.width}px !== ${TARGET_WIDTH}px`);
        }
        if (m.height !== TARGET_HEIGHT || m.scrollHeight !== TARGET_HEIGHT) {
          const reason = (m.height > TARGET_HEIGHT || m.scrollHeight > TARGET_HEIGHT) ? '高度越界' : '高度不足';
          throw new Error(
            `第 ${m.index} 张 .sheet ${reason}：rect=${m.height}px, scrollHeight=${m.scrollHeight}px（严格要求 ${TARGET_HEIGHT}px）`
          );
        }
      }
    }

    // 3. 逐页截取 1080x1440 PNG
    const outputs = [];
    for (const m of sheetMetrics) {
      const { data } = await client.send('Page.captureScreenshot', {
        format: 'png',
        fromSurface: true,
        captureBeyondViewport: true,
        clip: {
          x: m.x,
          y: m.y,
          width: TARGET_WIDTH,
          height: TARGET_HEIGHT,
          scale: 1,
        },
      });
      const buf = Buffer.from(data, 'base64');
      const dims = readPngDimensions(buf);
      if (!dims || dims.width !== TARGET_WIDTH || dims.height !== TARGET_HEIGHT) {
        throw new Error(`第 ${m.index} 张 PNG 尺寸异常: ${JSON.stringify(dims)}`);
      }
      const fileName = `${String(m.index).padStart(2, '0')}.png`;
      const outPath = path.join(outDir, fileName);
      fs.writeFileSync(outPath, buf);
      outputs.push({
        file: outPath,
        width: dims.width,
        height: dims.height,
        bytes: buf.length,
        sheetHeight: m.height,
        scrollHeight: m.scrollHeight,
      });
    }

    console.log(
      JSON.stringify(
        {
          ok: true,
          html: htmlFile,
          outDir,
          pages: outputs.length,
          externalRequests: externalRequests.length,
          outputs,
        },
        null,
        2
      )
    );
  } finally {
    cleanup();
    server.close();
  }
}

main().catch((err) => {
  console.error(JSON.stringify({ ok: false, err: String(err.message || err) }));
  process.exit(1);
});
