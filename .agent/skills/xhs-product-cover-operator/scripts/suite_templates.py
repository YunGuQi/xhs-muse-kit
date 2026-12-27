"""千帆 3:4 商品四件套 HTML/CSS/SVG 模板生成器（支持精确百分比亮区裁剪与 6 套主题）。"""

from __future__ import annotations

import html
import math
import struct
from pathlib import Path

THEMES: dict[str, dict[str, str]] = {
    "scroll": {
        "bgTop": "#F6DFC2", "bgMid": "#FBEEE0", "bgBot": "#F3D7B4",
        "cardBg": "#FFFDF8", "cardAlt": "#FCF4E8",
        "accent": "#B83B2A", "gold": "#B6833A", "ink": "#2B1E16", "muted": "#6D5647",
        "border": "rgba(182, 131, 58, 0.36)", "tagBg": "#F9E9D4",
    },
    "ticket": {
        "bgTop": "#EFE7D6", "bgMid": "#FAF4E8", "bgBot": "#E5DBC6",
        "cardBg": "#FFFDF9", "cardAlt": "#F4EFE4",
        "accent": "#235347", "gold": "#B87D3B", "ink": "#1E2B26", "muted": "#586862",
        "border": "rgba(35, 83, 71, 0.28)", "tagBg": "#E6EFEA",
    },
    "wax": {
        "bgTop": "#EEDCE3", "bgMid": "#FAF2F5", "bgBot": "#E6CCD6",
        "cardBg": "#FFFCFD", "cardAlt": "#F9EDF1",
        "accent": "#A62B32", "gold": "#C29552", "ink": "#2E1A20", "muted": "#72525C",
        "border": "rgba(166, 43, 50, 0.28)", "tagBg": "#F8E6E9",
    },
    "archive": {
        "bgTop": "#DCE4ED", "bgMid": "#EEF2F6", "bgBot": "#E8DFD3",
        "cardBg": "#FCFDFD", "cardAlt": "#EEF3F7",
        "accent": "#D96B27", "gold": "#4B6784", "ink": "#1F2937", "muted": "#546476",
        "border": "rgba(75, 103, 132, 0.28)", "tagBg": "#FBECE2",
    },
    "macaron": {
        "bgTop": "#FCE9DF", "bgMid": "#FFF7F1", "bgBot": "#F7DCD0",
        "cardBg": "#FFFFFF", "cardAlt": "#FFF1EA",
        "accent": "#E66C5A", "gold": "#4BA488", "ink": "#3B2924", "muted": "#7C6058",
        "border": "rgba(230, 108, 90, 0.28)", "tagBg": "#FCECE5",
    },
    "editorial": {
        "bgTop": "#F6F1E9", "bgMid": "#FAF7F2", "bgBot": "#EDE4D8",
        "cardBg": "#FFFEFB", "cardAlt": "#F5EFE6",
        "accent": "#9E2A3B", "gold": "#B08949", "ink": "#1C1917", "muted": "#57534E",
        "border": "rgba(158, 42, 59, 0.24)", "tagBg": "#F7E9EB",
    },
}


def esc(text: object) -> str:
    return html.escape(str(text or ""), quote=True)


def shade_hex(hex_color: str, factor: float) -> str:
    c = hex_color.lstrip("#")
    if len(c) != 6:
        return hex_color
    vals = [max(0, min(255, int(int(c[i : i + 2], 16) * factor))) for i in (0, 2, 4)]
    return f"#{vals[0]:02X}{vals[1]:02X}{vals[2]:02X}"


def read_image_size(path: Path) -> tuple[int, int]:
    """纯标准库读取 PNG/JPEG 像素宽高，用于精确计算裁剪偏移。"""
    data = path.read_bytes()
    if data.startswith(b"\x89PNG\r\n\x1a\n") and len(data) >= 24:
        return struct.unpack_from(">II", data, 16)
    if data.startswith(b"\xff\xd8"):
        pos = 2
        while pos + 9 < len(data):
            if data[pos] != 0xFF:
                break
            marker = data[pos + 1]
            if marker in (0xC0, 0xC1, 0xC2, 0xC3):
                h, w = struct.unpack_from(">HH", data, pos + 5)
                return w, h
            seg_len = struct.unpack_from(">H", data, pos + 2)[0]
            pos += 2 + seg_len
    return 1024, 1024


def compute_crop_img_style(
    img_path: Path | None, crop_rect: tuple[float, float, float, float] | None, box_w: int, box_h: int
) -> str:
    """根据 (x%, y%, w%, h%) 裁剪区与目标框尺寸，输出不变形无黑边的绝对定位 CSS。"""
    if not img_path or not crop_rect:
        return "width:100%;height:100%;object-fit:cover;object-position:center 20%;display:block"
    iw, ih = read_image_size(img_path)
    xp, yp, wp, hp = crop_rect
    rx, ry = iw * (xp / 100.0), ih * (yp / 100.0)
    rw, rh = max(1.0, iw * (wp / 100.0)), max(1.0, ih * (hp / 100.0))
    scale = max(box_w / rw, box_h / rh)
    render_w, render_h = iw * scale, ih * scale
    left = box_w / 2.0 - (rx + rw / 2.0) * scale
    top = box_h / 2.0 - (ry + rh / 2.0) * scale
    return (
        f"position:absolute;left:{left:.1f}px;top:{top:.1f}px;"
        f"width:{render_w:.1f}px;height:{render_h:.1f}px;max-width:none;display:block"
    )


def base_page_shell(theme_name: str, body_html: str, extra_css: str = "") -> str:
    """生成 1080×1440 基础页面骨架与 >=6% 安全边距容器。"""
    t = THEMES.get(theme_name, THEMES["scroll"])
    return f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8" />
<style>
*{{box-sizing:border-box;margin:0;padding:0}}
body{{width:1080px;height:1440px;overflow:hidden;position:relative;
  font-family:"Noto Serif SC","Noto Sans SC","Microsoft YaHei",serif;color:{t["ink"]};
  background:radial-gradient(circle at 20% 15%,rgba(255,255,255,.45),transparent 50%),
             linear-gradient(180deg,{t["bgTop"]} 0%,{t["bgMid"]} 45%,{t["bgBot"]} 100%)}}
.grain{{position:absolute;inset:0;pointer-events:none;opacity:.20;
  background-image:radial-gradient(rgba(100,80,60,.12) 1px,transparent 0);background-size:18px 18px}}
.safe{{position:relative;z-index:2;width:1080px;height:1440px;padding:88px 72px;
  display:flex;flex-direction:column;gap:18px}}
.sans{{font-family:"Noto Sans SC","Microsoft YaHei",sans-serif}}
.hdr{{display:flex;align-items:center;justify-content:space-between;padding-bottom:14px;
  border-bottom:2px solid {t["border"]};flex-shrink:0}}
.hdr-kicker{{font-size:18px;font-weight:700;color:{t["accent"]};letter-spacing:2px;margin-bottom:4px}}
.hdr-title{{font-size:44px;font-weight:900;line-height:1.14;letter-spacing:1px}}
.hdr-sub{{font-size:20px;color:{t["muted"]};margin-top:5px}}
.stamp{{display:inline-flex;align-items:center;gap:8px;padding:9px 18px;border-radius:999px;
  border:2px solid {t["accent"]};color:{t["accent"]};background:{t["cardBg"]};font-size:17px;font-weight:800}}
.mini-avatars{{display:flex;align-items:center;gap:12px}}
.av-wrap{{position:relative;width:86px;height:86px;border-radius:50%;overflow:hidden;flex-shrink:0;
  border:3px solid {t["gold"]};outline:2px solid {t["accent"]};outline-offset:2px;
  box-shadow:0 6px 16px rgba(43,30,22,.14);background:{t["cardBg"]}}}
.av-wrap.card{{width:92px;height:92px;border-radius:14px}}
.ftr-note{{text-align:center;font-size:19px;color:{t["muted"]};padding-top:4px;letter-spacing:.5px;flex-shrink:0}}
{extra_css}
</style></head>
<body data-exported="ready"><div class="grain"></div><div class="safe">{body_html}</div></body></html>"""


def build_radar_svg(radar: list[dict], theme_name: str) -> str:
    """根据维度数(3~6维)生成带最高维星标高亮的原生 SVG 雷达图。"""
    t = THEMES.get(theme_name, THEMES["scroll"])
    n = max(len(radar), 3)
    cx, cy, r_max = 220.0, 175.0, 76.0
    angles = [-math.pi / 2 + 2 * math.pi * i / n for i in range(n)]
    pt = lambda r, a: (cx + r * math.cos(a), cy + r * math.sin(a))
    rings = "".join(
        f'<polygon points="{" ".join(f"{pt(r_max * f, a)[0]:.1f},{pt(r_max * f, a)[1]:.1f}" for a in angles)}" fill="none" stroke="{t["border"]}" stroke-width="1.4"/>'
        for f in (0.33, 0.66, 1.0)
    )
    axes = "".join(f'<line x1="{cx}" y1="{cy}" x2="{pt(r_max, a)[0]:.1f}" y2="{pt(r_max, a)[1]:.1f}" stroke="{t["border"]}" stroke-width="1.2"/>' for a in angles)
    data_pts, dots, labels = [], "", ""
    for item, ang in zip(radar, angles):
        val = max(0.0, min(100.0, float(item.get("value", 50.0))))
        hi = bool(item.get("isHighlight"))
        px, py = pt(r_max * (val / 100.0), ang)
        data_pts.append(f"{px:.1f},{py:.1f}")
        dots += f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{6.0 if hi else 4.2}" fill="{t["accent"] if hi else t["gold"]}" stroke="#FFF" stroke-width="1.8"/>'
        lx, ly = pt(r_max + 24, ang)
        ly += 6.0 if math.sin(ang) > 0.7 else (-6.0 if math.sin(ang) < -0.7 else 0.0)
        anchor = "middle" if abs(math.cos(ang)) < 0.25 else ("start" if math.cos(ang) > 0 else "end")
        labels += (
            f'<text x="{lx:.1f}" y="{ly - 2:.1f}" text-anchor="{anchor}" font-size="13.5" font-weight="800" fill="{t["accent"] if hi else t["ink"]}">{"★ " if hi else ""}{esc(item.get("label", ""))}</text>'
            f'<text x="{lx:.1f}" y="{ly + 15:.1f}" text-anchor="{anchor}" font-size="12.5" font-weight="700" fill="{t["muted"]}">{val:.1f}</text>'
        )
    poly = f'<polygon points="{" ".join(data_pts)}" fill="{t["accent"]}" fill-opacity="0.18" stroke="{t["accent"]}" stroke-width="2.6" stroke-linejoin="round"/>'
    return f'<svg viewBox="0 0 440 350" width="100%" height="100%" class="sans">{rings}{axes}{poly}{dots}{labels}</svg>'


def build_extend_html(
    theme_name: str, top_color: str, bottom_color: str, header_tag: str,
    footer_text: str, patches: list[dict], art_tier: int = 0,
) -> str:
    """生成 01_商品首图（对齐接缝色平台期 + 5% 上下羽化 + 支持多行局域遮盖补丁）。"""
    t = THEMES.get(theme_name, THEMES["scroll"])
    top_edge, bot_edge = shade_hex(top_color, 0.88), shade_hex(bottom_color, 0.91)
    patch_nodes = []
    for p in patches:
        scale = 1080.0 / float(p.get("baseSize", 1080))
        x, y, w, h = round(float(p["x"]) * scale), round(float(p["y"]) * scale), round(float(p["w"]) * scale), round(float(p["h"]) * scale)
        fs, bg, color = round(float(p.get("fontSize", 17)) * scale, 1), esc(p.get("bg", "#FBF1DE")), esc(p.get("color", t["ink"]))
        fw, ls = int(p.get("fontWeight", 700)), float(p.get("letterSpacing", 0.5))
        pad_x, pad_y, blur = int(p.get("padX", 14)), int(p.get("padY", 3)), int(p.get("blur", 4))
        mask_style = f"position:absolute;left:{x - pad_x}px;top:{y - pad_y}px;width:{w + 2 * pad_x}px;height:{h + 2 * pad_y}px;background:{bg};box-shadow:0 0 {blur}px {blur}px {bg};border-radius:4px;pointer-events:none"
        lines = str(p.get("text", "")).split("\n")
        if len(lines) > 1:
            sub_fs = round(float(p.get("subFontSize", fs * 0.68)), 1)
            inner = f'<div style="line-height:1.12">{esc(lines[0])}</div><div style="font-size:{sub_fs}px;line-height:1.15;opacity:.92">{esc(lines[1])}</div>'
            flex_dir = "flex-direction:column;"
        else:
            inner, flex_dir = esc(lines[0]), ""
        text_style = f"position:absolute;left:{x}px;top:{y}px;width:{w}px;height:{h}px;display:flex;{flex_dir}align-items:center;justify-content:center;color:{color};font-size:{fs}px;font-weight:{fw};letter-spacing:{ls}px;white-space:nowrap;text-align:center"
        patch_nodes.append(f'<div style="{mask_style}"></div><div class="sans" style="{text_style}">{inner}</div>')

    return f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8" />
<style>
*{{box-sizing:border-box;margin:0;padding:0}}
body{{width:1080px;height:1440px;overflow:hidden;position:relative;
  font-family:"Noto Serif SC","Noto Sans SC","Microsoft YaHei",serif;
  background:linear-gradient(180deg,{top_edge} 0%,{top_color} 11%,{top_color} 30%,{bottom_color} 70%,{bottom_color} 89%,{bot_edge} 100%)}}
.ext-top,.ext-bot{{position:absolute;left:0;width:1080px;height:180px;z-index:3;display:flex;align-items:center;justify-content:center;padding:24px 72px}}
.ext-top{{top:0}}.ext-bot{{bottom:0}}
.hdr-pill{{padding:12px 34px;border-radius:999px;background:rgba(255,253,248,.84);border:1.5px solid {t["border"]};color:{t["accent"]};font-size:24px;font-weight:800;letter-spacing:2px}}
.ftr-bar{{padding:13px 36px;border-radius:14px;background:rgba(255,253,248,.80);border:1.5px solid {t["border"]};color:{t["ink"]};font-size:22.5px;font-weight:700;letter-spacing:1.1px}}
.center-box{{position:absolute;top:180px;left:0;width:1080px;height:1080px;z-index:2}}
.cover-img{{width:1080px;height:1080px;display:block;object-fit:cover;
  -webkit-mask-image:linear-gradient(to bottom,transparent 0%,black 5%,black 95%,transparent 100%);
  mask-image:linear-gradient(to bottom,transparent 0%,black 5%,black 95%,transparent 100%)}}
.sans{{font-family:"Noto Sans SC","Microsoft YaHei",sans-serif}}
</style></head>
<body data-exported="ready" data-tier="{art_tier}">
  <div class="ext-top"><div class="hdr-pill">{esc(header_tag)}</div></div>
  <div class="center-box"><img class="cover-img" src="assets/cover" alt="cover" />{"".join(patch_nodes)}</div>
  <div class="ext-bot"><div class="ftr-bar sans">{esc(footer_text)}</div></div>
</body></html>"""


def build_page02_html(
    sot: dict, theme_name: str, has_dharma: bool, avatar_shape: str = "circle",
    avatar_path: Path | None = None, crop_rect: tuple[float, float, float, float] | None = None,
) -> str:
    """生成 02_结果报告示例 HTML（亮部裁剪头像 + 中文序列号01~15 + 自适应 3~6 维）。"""
    t = THEMES.get(theme_name, THEMES["scroll"])
    res, specs = sot["sampleResult"], sot["specs"]
    raw_role = res.get("subtitle") if (not res.get("title") or res.get("title") == res.get("name")) else res.get("title")
    role_html = ""
    if raw_role and str(raw_role) != str(res.get("name")):
        rs = str(raw_role)
        role_html = f'<span class="res-role">{esc(rs if (rs.startswith(("【", "「")) or len(rs) <= 3) else f"「{rs}」")}</span>'
    sub_pill = f'真身法相：{res["trueFormName"]} · {res.get("dharmaStage", "")}' if res.get("trueFormName") else (f'档案编号 · {res["subtitle"]}' if res.get("subtitle") and res.get("subtitle") != raw_role else "")
    pill_html = f'<div class="dharma-pill sans">{esc(sub_pill)}</div>' if sub_pill else ""
    tags_html = "".join(f'<span class="tag sans">{esc(tg)}</span>' for tg in res.get("tags", [])[:4])
    bars_html = ""
    for item in res.get("radar", []):
        val = max(0.0, min(100.0, float(item.get("value", 50.0))))
        hi = bool(item.get("isHighlight"))
        badge = '<span class="hi-badge sans">★ 主导高维</span>' if hi else ""
        hint_html = f'<div class="bar-hint sans">{esc(item["poleHint"])}</div>' if item.get("poleHint") else ""
        bars_html += (
            f'<div class="{"bar-row hi" if hi else "bar-row"}">'
            f'<div class="bar-top"><span>{esc(item["label"])}{badge}</span>'
            f'<span class="bar-val sans">{val:.1f}</span></div>'
            f'<div class="bar-track"><div class="bar-fill" style="width:{val:.1f}%"></div></div>'
            f'{hint_html}</div>'
        )
    others = sot.get("otherResultsPreview", [])
    is_few = len(others) <= 6
    others_html = ""
    for i, o in enumerate(others, 1):
        seq, ot = f"{i:02d}", str(o.get("title", ""))
        if is_few:
            others_html += f'<div class="seat-row"><span class="seat-key sans">{seq}</span><span class="seat-name">{esc(o["name"])}</span><span class="seat-title sans">{esc(ot)}</span></div>'
        elif len(ot) <= 4:
            others_html += f'<div class="seat-item"><span class="seat-key sans">{seq} · {esc(ot)}</span><span class="seat-name">{esc(o["name"])}</span></div>'
        else:
            others_html += f'<div class="seat-item"><span class="seat-key sans">{seq}</span><span class="seat-name">{esc(o["name"])}</span><span class="seat-title sans">{esc(ot)}</span></div>'

    box_w, box_h = (100, 100) if avatar_shape == "card" else (96, 96)
    img_style = compute_crop_img_style(avatar_path, crop_rect, box_w, box_h)
    av_cls = "av-wrap card" if avatar_shape == "card" else "av-wrap"
    dharma_img = '<div class="wm-clip"><img class="dharma-wm" src="assets/dharma" alt="" /></div>' if has_dharma else ""
    extra_css = f"""
.card{{position:relative;background:{t["cardBg"]};border:2px solid {t["border"]};border-radius:22px;padding:18px 22px;box-shadow:0 10px 26px rgba(43,30,22,.08);flex-shrink:0}}
.wm-clip{{position:absolute;inset:0;border-radius:22px;overflow:hidden;pointer-events:none;z-index:0}}
.dharma-wm{{position:absolute;right:-8px;bottom:-8px;width:240px;height:240px;object-fit:contain;mix-blend-mode:multiply;opacity:.12}}
.card-inner{{position:relative;z-index:2}}
.res-top{{display:flex;align-items:center;gap:18px;margin-bottom:10px}}
.res-top .av-wrap{{width:{box_w}px;height:{box_h}px}}
.res-name{{font-size:30px;font-weight:900;color:{t["ink"]};margin-right:8px}}
.res-role{{font-size:21px;font-weight:700;color:{t["accent"]}}}
.dharma-pill{{display:inline-block;margin:4px 0 5px;padding:3px 11px;border-radius:8px;background:{t["cardAlt"]};border:1px solid {t["border"]};font-size:14px;font-weight:700;color:{t["muted"]}}}
.tags{{display:flex;flex-wrap:wrap;gap:7px;margin-top:5px}}
.tag{{padding:3px 11px;border-radius:999px;background:{t["tagBg"]};color:{t["accent"]};font-size:14px;font-weight:700}}
.quote-box{{background:{t["cardAlt"]};border-left:4px solid {t["accent"]};border-radius:10px;padding:9px 14px;margin-bottom:10px}}
.quote-main{{font-size:17px;font-weight:800;color:{t["ink"]};margin-bottom:3px}}
.quote-desc{{font-size:14px;line-height:1.42;color:{t["muted"]}}}
.viz-cap{{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:700;color:{t["muted"]};margin-bottom:6px;padding:0 2px}}
.viz-grid{{display:grid;grid-template-columns:430px 1fr;gap:18px;align-items:stretch}}
.radar-box{{height:332px;background:rgba(255,255,255,.58);border:1px solid {t["border"]};border-radius:16px}}
.bars{{display:flex;flex-direction:column;justify-content:center;gap:8px}}
.bar-row{{padding:7px 11px;border-radius:10px;background:rgba(255,255,255,.68);border:1px solid transparent}}
.bar-row.hi{{background:{t["tagBg"]};border:1.5px solid {t["accent"]}}}
.bar-top{{display:flex;justify-content:space-between;align-items:center;font-size:15px;font-weight:800}}
.hi-badge{{margin-left:6px;font-size:11.5px;padding:1.5px 6px;border-radius:5px;background:{t["accent"]};color:#FFF}}
.bar-val{{color:{t["accent"]};font-weight:900}}
.bar-track{{height:7px;border-radius:999px;background:rgba(120,90,60,.14);margin:4px 0 2px;overflow:hidden}}
.bar-fill{{height:100%;border-radius:999px;background:linear-gradient(90deg,{t["gold"]},{t["accent"]})}}
.bar-hint{{font-size:11.5px;color:{t["muted"]};line-height:1.25}}
.seats-wrap{{background:{t["cardBg"]};border:1.5px solid {t["border"]};border-radius:20px;padding:14px 18px;flex:1}}
.seats-hdr{{font-size:17.5px;font-weight:800;color:{t["ink"]};margin-bottom:9px;display:flex;justify-content:space-between}}
.seats-grid{{display:grid;grid-template-columns:repeat(3,1fr);gap:6px 9px}}
.seats-list{{display:flex;flex-direction:column;gap:9px;margin-top:6px}}
.seat-row{{display:flex;align-items:center;gap:12px;padding:10px 14px;border-radius:10px;background:{t["cardAlt"]};border:1px solid {t["border"]}}}
.seat-item{{display:flex;flex-direction:column;gap:1px;padding:5px 9px;border-radius:8px;background:{t["cardAlt"]};border:1px solid {t["border"]}}}
.seat-key{{font-size:11px;font-weight:800;color:{t["accent"]};letter-spacing:.6px;flex-shrink:0}}
.seat-name{{font-size:14.5px;font-weight:800;color:{t["ink"]};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
.seat-title{{font-size:11.5px;color:{t["muted"]};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}}
.seat-row .seat-name{{font-size:16px}}.seat-row .seat-title{{font-size:14px;margin-left:auto}}
"""
    body = f"""
<div class="hdr">
  <div><div class="hdr-kicker sans">真实报告效果示例 · SAMPLE</div><div class="hdr-title">{esc(sot["testName"])}</div>
    <div class="hdr-sub sans">{esc(specs["specSummary"])}</div></div>
  <div class="stamp sans">共{specs["resultCount"]}种档案之一 · 内页节选</div>
</div>
<div class="card">{dharma_img}<div class="card-inner">
  <div class="res-top"><div class="{av_cls}"><img src="assets/avatar" style="{img_style}" alt="" /></div>
    <div><div><span class="res-name">{esc(res["name"])}</span>{role_html}</div>{pill_html}<div class="tags">{tags_html}</div></div></div>
  <div class="quote-box"><div class="quote-main">“{esc(res.get("authoredQuote") or res.get("quote", ""))}”</div>
    <div class="quote-desc sans">{esc(res.get("introAnalysis", ""))}</div></div>
  <div class="viz-cap sans"><span>个人作答维度倾向分（0~100 · 非全网排名）</span><span>★ 标示当前主导高维</span></div>
  <div class="viz-grid"><div class="radar-box">{build_radar_svg(res.get("radar", []), theme_name)}</div><div class="bars">{bars_html}</div></div>
</div></div>
<div class="seats-wrap"><div class="seats-hdr"><span>其余 {len(others)} 项收录档案一览</span>
  <span class="sans" style="font-size:13.5px;color:{t['muted']}">仅展示结果称号 · 完整判词答题后解锁</span></div>
  <div class="{ 'seats-list' if is_few else 'seats-grid' }">{others_html}</div></div>"""
    return base_page_shell(theme_name, body, extra_css)
