"""千帆 3:4 商品四件套渲染 CLI（支持精确亮区裁剪、extend/fit/poster/pages/collage）。"""

from __future__ import annotations

import argparse
import json
import re
import struct
import zlib
from pathlib import Path

from chromium_exporter import export_html_to_png
from info_templates import build_varied_info_html
from poster_templates import build_emo_poster_html, build_fit_cover_html, build_love_species_poster_html
from suite_templates import THEMES, build_extend_html, build_page02_html, esc

BANNED_WORDS = (
    "秒处理", "秒发", "秒回", "秒到账", "包准", "绝对准", "100%准", "百分百准",
    "稳赚", "包治", "确诊", "处方", "治疗", "抑郁症", "焦虑症", "精神病",
    "加微信", "微信号", "私聊领", "免费领", "好评返现", "全网第一", "全网最低", "包退包换",
)
BANNED_PATTERNS = (
    re.compile(r"\d+(?:\.\d+)?\s*%\s*(?:匹配|契合|稀有|概率|比例|用户|的人|超过|击败|相同)"),
    re.compile(r"(?:匹配度|契合度|稀有度|超越率|击败了|前\s*\d+\s*%|全网\s*\d+\s*%|仅\s*\d+(?:\.\d+)?\s*%)"),
)


def _parse_crop(spec: str | None) -> tuple[float, float, float, float] | None:
    if not spec:
        return None
    parts = [float(x.strip()) for x in spec.split(",")]
    if len(parts) != 4:
        raise ValueError(f"裁剪坐标格式须为 x,y,w,h，当前: {spec}")
    return (parts[0], parts[1], parts[2], parts[3])


def sample_png_regions(png_path: Path, regions: list[tuple[int, int, int, int]]) -> list[str]:
    """纯标准库解码 8-bit RGB/RGBA PNG，采样指定矩形区域平均色为 #RRGGBB。"""
    raw = png_path.read_bytes()
    if not raw.startswith(b"\x89PNG\r\n\x1a\n"):
        return []
    pos, idat, w, h, bpp = 8, bytearray(), 0, 0, 0
    while pos < len(raw):
        ln = struct.unpack_from(">I", raw, pos)[0]
        ctype, cdata = raw[pos + 4 : pos + 8], raw[pos + 8 : pos + 8 + ln]
        pos += 12 + ln
        if ctype == b"IHDR":
            w, h, bd, ct = struct.unpack_from(">IIBB", cdata, 0)
            if bd != 8 or ct not in (2, 6):
                return []
            bpp = 3 if ct == 2 else 4
        elif ctype == b"IDAT":
            idat.extend(cdata)
        elif ctype == b"IEND":
            break
    dec = zlib.decompress(bytes(idat))
    stride, prev, rows = w * bpp, bytearray(w * bpp), []
    for y in range(h):
        off = y * (stride + 1)
        flt, scan = dec[off], dec[off + 1 : off + 1 + stride]
        cur = bytearray(stride)
        for i in range(stride):
            a = cur[i - bpp] if i >= bpp else 0
            b, c = prev[i], (prev[i - bpp] if i >= bpp else 0)
            if flt == 0:
                cur[i] = scan[i]
            elif flt == 1:
                cur[i] = (scan[i] + a) & 0xFF
            elif flt == 2:
                cur[i] = (scan[i] + b) & 0xFF
            elif flt == 3:
                cur[i] = (scan[i] + ((a + b) >> 1)) & 0xFF
            else:
                p = a + b - c
                pa, pb, pc = abs(p - a), abs(p - b), abs(p - c)
                cur[i] = (scan[i] + (a if pa <= pb and pa <= pc else (b if pb <= pc else c))) & 0xFF
        rows.append(bytes(cur))
        prev = cur
    out = []
    for x0, y0, x1, y1 in regions:
        rs = gs = bs = cnt = 0
        for yy in range(max(0, y0), min(h, y1)):
            row = rows[yy]
            for xx in range(max(0, x0), min(w, x1)):
                idx = xx * bpp
                rs += row[idx]; gs += row[idx + 1]; bs += row[idx + 2]; cnt += 1
        out.append(f"#{rs // cnt:02X}{gs // cnt:02X}{bs // cnt:02X}" if cnt else "#FBEEE0")
    return out


def scan_banned_copy(text_blocks: list[tuple[str, str]]) -> None:
    """对 02~04 文案执行伤口词与伪百分位硬阻断扫描。"""
    for label, text in text_blocks:
        for word in BANNED_WORDS:
            if word in text:
                raise ValueError(f"文案安全阻断 [{label}] 命中禁止词: {word}")
        for pat in BANNED_PATTERNS:
            if m := pat.search(text):
                raise ValueError(f"文案安全阻断 [{label}] 命中伪百分位话术: {m.group(0)}")


def build_collage_html(groups: list[list[str]], include_crop: bool = True) -> tuple[str, tuple[int, int]]:
    """生成单测或多测横向审查拼图 HTML。"""
    rows_html, idx = [], 0
    for g in groups:
        p0_key, slots = f"p{idx}", []
        for lbl in g:
            slots.append(f'<div class="slot"><div class="frame"><img src="assets/p{idx}" alt="" /></div><div class="lbl">{esc(lbl)}</div></div>')
            idx += 1
        if include_crop:
            slots.append(
                f'<div class="slot"><div class="crop-box"><div class="crop-1x1"><img src="assets/{p0_key}" alt="" /></div></div>'
                f'<div class="lbl">01 中央 1:1 安全区模拟</div></div>'
            )
        rows_html.append(f'<div class="row">{"".join(slots)}</div>')
    cols = (len(groups[0]) + (1 if include_crop else 0)) if groups else 4
    width, height = 64 + cols * 360 + (cols - 1) * 22, 88 + len(groups) * 528
    html_str = f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8" />
<style>
*{{box-sizing:border-box;margin:0;padding:0}}
body{{width:{width}px;height:{height}px;overflow:hidden;background:#1A1817;color:#F5F0EB;
  font-family:"Noto Sans SC","Microsoft YaHei",sans-serif;padding:24px 32px;display:flex;flex-direction:column;gap:20px}}
.top-bar{{font-size:20px;font-weight:700;letter-spacing:.8px;color:#F3D7B4}}
.row{{display:flex;gap:22px;align-items:center;justify-content:space-between}}
.slot{{width:360px;display:flex;flex-direction:column;align-items:center;gap:8px}}
.frame{{width:360px;height:480px;border-radius:10px;overflow:hidden;border:1.5px solid #443E3A;background:#262220}}
.frame img{{width:100%;height:100%;object-fit:cover;display:block}}
.crop-box{{width:360px;height:480px;display:flex;align-items:center;justify-content:center}}
.crop-1x1{{width:360px;height:360px;border-radius:10px;overflow:hidden;border:2.5px dashed #E58C5A;box-shadow:0 0 0 4px rgba(229,140,90,.2)}}
.crop-1x1 img{{width:100%;height:100%;object-fit:cover;object-position:center;display:block}}
.lbl{{font-size:14px;font-weight:700;color:#DDD5CE;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:356px}}
</style></head>
<body data-exported="ready"><div class="top-bar">千帆 3:4 商品四件套验收拼图</div>{"".join(rows_html)}</body></html>"""
    return html_str, (width, height)


def cmd_extend(args: argparse.Namespace) -> None:
    cover_path = Path(args.cover).resolve()
    patches = json.loads(Path(args.patch_json).read_text(encoding="utf-8") if Path(args.patch_json).is_file() else args.patch_json) if args.patch_json else []
    sampled = sample_png_regions(cover_path, [(40, 4, 200, 14), (40, 1066, 200, 1076)])
    top_c = sampled[0] if args.top_color == "auto" and sampled else (args.top_color if args.top_color != "auto" else "#FBEEE0")
    bot_c = sampled[1] if args.bottom_color == "auto" and sampled else (args.bottom_color if args.bottom_color != "auto" else "#FAE9D3")
    for p in patches:
        if p.get("bg") == "auto" and sampled:
            py, px, ph = int(p["y"]), int(p["x"]), int(p["h"])
            p["bg"] = sample_png_regions(cover_path, [(max(0, px - 50), py, max(1, px - 8), py + ph)])[0]
    w, h, nb = export_html_to_png(lambda tier: build_extend_html(args.theme, top_c, bot_c, args.header_tag, args.footer_text, patches, tier), Path(args.out), asset_map={"cover": cover_path})
    print(f"[extend] {args.out} -> {w}x{h}, {nb} bytes")


def cmd_fit(args: argparse.Namespace) -> None:
    sz = tuple(int(x) for x in args.size.lower().split("x"))
    html_str = build_fit_cover_html(args.bg_color, args.scale, args.offset_y)
    if args.scale == 1.0 and sz != (1080, 1440):
        html_str = f'<!DOCTYPE html><html><body data-exported="ready" style="margin:0;width:{sz[0]}px;height:{sz[1]}px;overflow:hidden"><img src="assets/cover" style="width:100%;height:100%;object-fit:cover;display:block"/></body></html>'
    w, h, nb = export_html_to_png(html_str, Path(args.out), asset_map={"cover": Path(args.cover).resolve()}, size=(sz[0], sz[1]))
    print(f"[fit] {args.out} -> {w}x{h}, {nb} bytes")


def cmd_poster(args: argparse.Namespace) -> None:
    assets = {k: Path(v).resolve() for k, v in (item.split("=", 1) for item in args.assets)}
    html_str = build_emo_poster_html() if args.preset == "emo" else build_love_species_poster_html(assets)
    w, h, nb = export_html_to_png(html_str, Path(args.out), asset_map=assets)
    print(f"[poster:{args.preset}] {args.out} -> {w}x{h}, {nb} bytes")


def cmd_pages(args: argparse.Namespace) -> None:
    sot = json.loads(Path(args.sot).read_text(encoding="utf-8"))
    specs, res, test_id = sot["specs"], sot["sampleResult"], sot["testId"]
    out_dir = Path(args.out_dir); out_dir.mkdir(parents=True, exist_ok=True)
    avatar_path = Path(args.avatar).resolve()
    dharma_path = Path(args.dharma).resolve() if args.dharma else None
    fallback = [Path(p.strip()).resolve() for p in args.badge_avatars.split(",") if p.strip()] or [avatar_path]
    b03 = [Path(args.badge_03).resolve()] if args.badge_03 else fallback
    b04 = [Path(args.badge_04).resolve()] if args.badge_04 else fallback
    c02, c03, c04 = _parse_crop(args.crop_rect), _parse_crop(args.crop_rect_03 or args.crop_rect), _parse_crop(args.crop_rect_04 or args.crop_rect)

    h2 = build_page02_html(sot, args.theme, bool(dharma_path and dharma_path.is_file()), args.avatar_shape, avatar_path, c02)
    h3 = build_varied_info_html(test_id, args.theme, False, sot["testName"], specs, b03, args.avatar_shape, c03)
    h4 = build_varied_info_html(test_id, args.theme, True, sot["testName"], specs, b04, args.avatar_shape, c04)
    scan_banned_copy([
        ("02_主结果", f"{res['name']} {res.get('title','')} {res.get('authoredQuote','')} {res.get('introAnalysis','')}"),
        ("03_正文", re.sub(r"<[^>]+>", " ", h3)),
        ("04_正文", re.sub(r"<[^>]+>", " ", h4)),
    ])
    assets_02 = {"avatar": avatar_path}
    if dharma_path and dharma_path.is_file():
        assets_02["dharma"] = dharma_path
    for name, html_fn, ast in [
        ("02_结果报告示例.png", h2, assets_02),
        ("03_购买须知与流程.png", h3, {f"badge_{i}": p for i, p in enumerate(b03)}),
        ("04_版权与价格声明.png", h4, {f"badge_{i}": p for i, p in enumerate(b04)}),
    ]:
        w, h, nb = export_html_to_png(html_fn, out_dir / name, ast)
        print(f"[pages] {out_dir / name} -> {w}x{h}, {nb} bytes")


def cmd_collage(args: argparse.Namespace) -> None:
    paths = [Path(p).resolve() for p in args.inputs]
    if len(paths) % args.cols != 0:
        raise ValueError(f"--inputs 数量必须是 {args.cols} 的倍数")
    groups = [[f"{p.parent.parent.parent.name}/{p.name}" for p in paths[i : i + args.cols]] for i in range(0, len(paths), args.cols)]
    html_str, sz = build_collage_html(groups, include_crop=not args.no_crop)
    w, h, nb = export_html_to_png(html_str, Path(args.out), asset_map={f"p{i}": p for i, p in enumerate(paths)}, size=sz, max_bytes=0)
    print(f"[collage] {args.out} -> {w}x{h}, {nb} bytes")


def main() -> None:
    parser = argparse.ArgumentParser(description="千帆 3:4 商品四件套自动渲染导出工具")
    sub = parser.add_subparsers(dest="cmd", required=True)
    p_ext = sub.add_parser("extend")
    p_ext.add_argument("--cover", required=True); p_ext.add_argument("--out", required=True)
    p_ext.add_argument("--theme", default="scroll", choices=sorted(THEMES.keys()))
    p_ext.add_argument("--top-color", default="auto"); p_ext.add_argument("--bottom-color", default="auto")
    p_ext.add_argument("--header-tag", default="◆ 小红书正版虚测 · 原创首发 ◆")
    p_ext.add_argument("--footer-text", default="15道真实场景题  ·  约3分钟出结果"); p_ext.add_argument("--patch-json", default=None)

    p_fit = sub.add_parser("fit")
    p_fit.add_argument("--cover", required=True); p_fit.add_argument("--out", required=True)
    p_fit.add_argument("--bg-color", default="#FAF6EE"); p_fit.add_argument("--scale", type=float, default=0.91)
    p_fit.add_argument("--offset-y", type=int, default=-24); p_fit.add_argument("--size", default="1080x1440")

    p_pos = sub.add_parser("poster")
    p_pos.add_argument("--preset", required=True, choices=["emo", "love-species"])
    p_pos.add_argument("--out", required=True); p_pos.add_argument("--assets", nargs="+", required=True)

    p_pg = sub.add_parser("pages")
    p_pg.add_argument("--sot", required=True); p_pg.add_argument("--out-dir", required=True)
    p_pg.add_argument("--theme", default="scroll", choices=sorted(THEMES.keys()))
    p_pg.add_argument("--avatar", required=True); p_pg.add_argument("--dharma", default="")
    p_pg.add_argument("--badge-avatars", default=""); p_pg.add_argument("--badge-03", default=""); p_pg.add_argument("--badge-04", default="")
    p_pg.add_argument("--avatar-shape", default="circle", choices=["circle", "card"])
    p_pg.add_argument("--crop-rect", default=""); p_pg.add_argument("--crop-rect-03", default=""); p_pg.add_argument("--crop-rect-04", default="")

    p_col = sub.add_parser("collage")
    p_col.add_argument("--inputs", nargs="+", required=True); p_col.add_argument("--out", required=True)
    p_col.add_argument("--cols", type=int, default=4); p_col.add_argument("--no-crop", action="store_true")
    args = parser.parse_args()
    {"extend": cmd_extend, "fit": cmd_fit, "poster": cmd_poster, "pages": cmd_pages, "collage": cmd_collage}[args.cmd](args)


if __name__ == "__main__":
    main()
