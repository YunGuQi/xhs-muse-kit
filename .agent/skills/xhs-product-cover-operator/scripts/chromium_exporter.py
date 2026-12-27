"""基于本机 Chromium/Edge 的无第三方依赖图片导出器（支持隔离路由与字节上限降档重试）。"""

from __future__ import annotations

import mimetypes
import os
import secrets
import shutil
import struct
import subprocess
import tempfile
import threading
from contextlib import contextmanager
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Callable

# 千帆 3:4 竖版标准尺寸与字节上限（严格低于平台 3MB 电子资源上限）
SIZE = (1080, 1440)
LIMIT = 3_000_000


def find_browser() -> str:
    """自动定位本机 Chrome、Edge 或 Chromium 可执行文件。"""
    override = os.environ.get("XHS_BROWSER")
    if override:
        if not Path(override).is_file():
            raise ValueError("XHS_BROWSER 必须指向有效的 Chrome/Edge/Chromium 可执行文件路径")
        return override

    for name in (
        "google-chrome",
        "google-chrome-stable",
        "chromium",
        "chromium-browser",
        "microsoft-edge",
        "msedge",
        "chrome",
    ):
        found = shutil.which(name)
        if found:
            return found

    candidates: list[Path] = []
    for root in (Path("/Applications"), Path.home() / "Applications"):
        for app in ("Google Chrome", "Microsoft Edge", "Chromium"):
            candidates.append(root / f"{app}.app/Contents/MacOS/{app}")
    for env_key in ("LOCALAPPDATA", "PROGRAMFILES", "PROGRAMFILES(X86)"):
        base = os.environ.get(env_key)
        if base:
            root = Path(base)
            candidates.extend(
                [
                    root / "Google/Chrome/Application/chrome.exe",
                    root / "Microsoft/Edge/Application/msedge.exe",
                ]
            )

    for path in candidates:
        if path.is_file():
            return str(path)
    raise ValueError("未找到本机 Chrome、Edge 或 Chromium，请设置 XHS_BROWSER 环境变量。")


@contextmanager
def serve_bundle(html_text: str, asset_map: dict[str, Path] | None = None):
    """启动临时本地隔离 HTTP 服务，仅暴露内存 HTML 与白名单注册的本地资源。"""
    token = secrets.token_urlsafe(18)
    html_route = f"/{token}/index.html"
    html_bytes = html_text.encode("utf-8")
    assets: dict[str, Path] = {}
    for key, file_path in (asset_map or {}).items():
        clean_key = key.lstrip("/")
        resolved = Path(file_path).resolve()
        if not resolved.is_file():
            raise FileNotFoundError(f"注册渲染素材不存在: {resolved}")
        assets[f"/{token}/assets/{clean_key}"] = resolved

    class IsolatedHandler(BaseHTTPRequestHandler):
        """只响应白名单路由的隔离 HTTP 请求处理器。"""

        def do_GET(self):
            req_path = self.path.partition("?")[0]
            if req_path == html_route:
                self._send_bytes(html_bytes, "text/html; charset=utf-8")
                return
            asset_path = assets.get(req_path)
            if asset_path is not None:
                mime, _ = mimetypes.guess_type(str(asset_path))
                self._send_bytes(asset_path.read_bytes(), mime or "application/octet-stream")
                return
            self.send_error(404)

        def _send_bytes(self, payload: bytes, content_type: str):
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(payload)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(payload)

        def log_message(self, *args):
            # 静默 HTTP 日志，保持终端输出整洁
            pass

    with ThreadingHTTPServer(("127.0.0.1", 0), IsolatedHandler) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}{html_route}"
        finally:
            server.shutdown()
            thread.join()


def validate_png(data: bytes, expected_size: tuple[int, int] = SIZE) -> tuple[int, int]:
    """校验 PNG 魔数、结束块与像素尺寸是否符合要求。"""
    if not (
        data.startswith(b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR")
        and data.endswith(b"IEND\xaeB\x60\x82")
        and len(data) > 32
    ):
        raise ValueError("导出文件不是完整的 PNG 图片")
    width, height = struct.unpack_from(">II", data, 16)
    if (width, height) != expected_size:
        raise ValueError(f"导出 PNG 尺寸不符: 期望 {expected_size}，实际 {(width, height)}")
    return width, height


def export_html_to_png(
    html_source: str | Callable[[int], str],
    output_path: Path,
    asset_map: dict[str, Path] | None = None,
    size: tuple[int, int] = SIZE,
    max_bytes: int = LIMIT,
    ready_marker: str = 'data-exported="ready"',
    tiers: tuple[int, ...] = (0, 810, 540),
) -> tuple[int, int, int]:
    """将 HTML 渲染并导出为 PNG，内置尺寸校验及超限降档重试机制。"""
    browser = find_browser()
    out_file = Path(output_path).resolve()
    out_file.parent.mkdir(parents=True, exist_ok=True)
    marker_bytes = ready_marker.encode("utf-8")

    with tempfile.TemporaryDirectory() as tmp_dir:
        base = Path(tmp_dir)
        cmd_base = [
            browser,
            "--headless",
            "--no-first-run",
            "--no-default-browser-check",
            "--disable-background-networking",
            "--disable-extensions",
            "--disable-sync",
            "--disable-component-update",
            "--no-proxy-server",
            "--hide-scrollbars",
            "--force-device-scale-factor=1",
            f"--window-size={size[0]},{size[1]}",
            f"--user-data-dir={base / 'profile'}",
            "--dump-dom",
        ]
        for idx, tier in enumerate(tiers):
            html_text = html_source(tier) if callable(html_source) else html_source
            shot_path = base / f"shot_{idx}_{tier}.png"
            with serve_bundle(html_text, asset_map) as html_url:
                target = f"{html_url}?art={tier}"
                try:
                    proc = subprocess.run(
                        [*cmd_base, f"--screenshot={shot_path}", target],
                        capture_output=True,
                        timeout=60,
                        stdin=subprocess.DEVNULL,
                    )
                except subprocess.TimeoutExpired as exc:
                    raise TimeoutError(f"Chromium 导出超时: {out_file.name}") from exc
            if proc.returncode != 0 or not shot_path.is_file() or marker_bytes not in proc.stdout:
                stderr_hint = proc.stderr.decode("utf-8", errors="ignore")[:300]
                raise RuntimeError(f"Chromium 渲染失败 ({out_file.name}): {stderr_hint}")
            data = shot_path.read_bytes()
            width, height = validate_png(data, expected_size=size)
            if max_bytes <= 0 or len(data) < max_bytes:
                out_file.write_bytes(data)
                return width, height, len(data)
    raise ValueError(f"{out_file.name} 降档后仍超过 {max_bytes} 字节限制")
