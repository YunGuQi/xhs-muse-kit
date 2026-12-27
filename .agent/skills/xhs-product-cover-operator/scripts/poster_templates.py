"""千帆 3:4 专属海报/微缩延展 HTML 模板（大女主微缩对齐、情绪无遮挡构图、恋爱物种亮区裁剪）。"""

from __future__ import annotations

from pathlib import Path
from suite_templates import compute_crop_img_style, esc, shade_hex


def build_fit_cover_html(bg_hex: str = "#FAF6EE", scale: float = 0.91, offset_y: int = -24) -> str:
    """将微超安全区的 3:4 成品首图居中略向上缩进，确保底部小字稳居 y<=1260 安全区。"""
    edge = shade_hex(bg_hex, 0.97)
    w, h = round(1080 * scale), round(1440 * scale)
    left = (1080 - w) // 2
    top = (1440 - h) // 2 + offset_y
    return f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8" />
<style>
*{{box-sizing:border-box;margin:0;padding:0}}
body{{width:1080px;height:1440px;overflow:hidden;position:relative;
  background:radial-gradient(circle at 50% 48%,{bg_hex} 64%,{edge} 100%)}}
.fit-img{{position:absolute;left:{left}px;top:{top}px;width:{w}px;height:{h}px;
  display:block;object-fit:contain;
  -webkit-mask-image:linear-gradient(to bottom,transparent 0%,black 3.5%,black 96.5%,transparent 100%),
                     linear-gradient(to right,transparent 0%,black 3%,black 97%,transparent 100%);
  -webkit-mask-composite:source-in;mask-composite:intersect}}
</style></head>
<body data-exported="ready"><img class="fit-img" src="assets/cover" alt="cover" /></body></html>"""


def build_emo_poster_html() -> str:
    """生成《深度情绪内耗》3:4 商品首图（小灰猫头/耳/小票 100% 净空无遮挡，左侧精致气泡）。"""
    bubbles = (
        "刚发完微信就后悔，反复撤回重打",
        "明明不想去聚餐，嘴上还是说好呀",
        "别人一句无心话，深夜脑内重放十遍",
        "总把所有没做好的事全怪到自己头上",
    )
    dims = ("情绪敏感度", "精神反刍值", "边界防卫力")
    badges = ("人间铁壁", "深夜复盘家", "情绪海绵", "脆皮打工人", "精神守财奴", "高情商变色龙")
    b_html = "".join(f'<div class="bubble sans">“{esc(b)}”</div>' for b in bubbles)
    d_html = "".join(f'<span class="dim-pill sans">{esc(d)}</span>' for d in dims)
    m_html = "".join(f'<span class="badge-chip sans">{esc(m)}</span>' for m in badges)
    return f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8" />
<style>
*{{box-sizing:border-box;margin:0;padding:0}}
body{{width:1080px;height:1440px;overflow:hidden;position:relative;color:#1F2937;
  font-family:"Noto Serif SC","Noto Sans SC","Microsoft YaHei",serif;
  background:linear-gradient(180deg,#D6DFE8 0%,#E9EDF1 26%,#F1EAE0 74%,#E3D6C4 100%)}}
.sans{{font-family:"Noto Sans SC","Microsoft YaHei",sans-serif}}
.top-kicker{{position:absolute;top:56px;left:72px;right:72px;z-index:4;text-align:center}}
.kicker-pill{{display:inline-block;padding:11px 32px;border-radius:999px;font-size:24px;font-weight:800;
  letter-spacing:2px;color:#334E68;background:rgba(255,253,250,.88);border:1.5px solid rgba(75,103,132,.30)}}
.safe-1x1{{position:absolute;top:180px;left:0;width:1080px;height:1080px;padding:34px 54px 28px;z-index:3;
  display:flex;flex-direction:column;justify-content:space-between}}
/* 将小灰猫与暖光台灯水彩画置于中右侧安全画框，四周羽化融入背景，避开左侧标题/气泡与底部 CTA */
.art-stage{{position:absolute;right:24px;top:196px;width:590px;height:590px;z-index:1;pointer-events:none;overflow:hidden}}
.art-stage img{{width:100%;height:100%;object-fit:cover;display:block;
  -webkit-mask-image:radial-gradient(ellipse at 55% 52%,black 54%,transparent 94%);
  mask-image:radial-gradient(ellipse at 55% 52%,black 54%,transparent 94%)}}
.right-tag{{position:absolute;right:54px;top:40px;padding:8px 18px;border-radius:999px;z-index:4;
  background:rgba(255,253,250,.85);border:1.5px solid rgba(217,95,30,.30);font-size:16px;font-weight:800;color:#C24E12}}
.left-col{{width:475px;position:relative;z-index:4}}
.main-title{{font-size:48px;font-weight:900;line-height:1.22;color:#1A2433;letter-spacing:.5px}}
.main-title .hi{{color:#D95F1E}}
.sub-title{{font-size:21px;font-weight:700;color:#4B5E73;margin-top:8px}}
.dims{{display:flex;gap:8px;margin-top:14px;flex-wrap:wrap}}
.dim-pill{{padding:6px 14px;border-radius:999px;background:#FBECE2;color:#C24E12;
  border:1.5px solid rgba(217,95,30,.30);font-size:16px;font-weight:800}}
.bubbles{{display:flex;flex-direction:column;gap:12px;margin-top:26px}}
.bubble{{padding:13px 18px;border-radius:16px;background:rgba(255,255,255,.94);
  border:1.5px solid rgba(75,103,132,.24);box-shadow:0 6px 16px rgba(31,41,55,.07);
  font-size:18px;font-weight:700;color:#273445;line-height:1.35}}
.glass-bot{{position:relative;z-index:4;background:rgba(255,253,250,.92);
  border:1.5px solid rgba(75,103,132,.22);border-radius:24px;padding:18px 24px;
  box-shadow:0 10px 26px rgba(31,41,55,.09);display:flex;flex-direction:column;align-items:center;gap:13px}}
.badges{{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;width:100%}}
.badge-chip{{text-align:center;padding:8px 4px;border-radius:10px;background:#EEF3F7;
  border:1px solid rgba(75,103,132,.22);font-size:15.5px;font-weight:800;color:#2B3E52}}
.cta-btn{{padding:15px 50px;border-radius:999px;background:linear-gradient(135deg,#EA6F29,#D45114);
  color:#FFF;font-size:26px;font-weight:900;letter-spacing:1.4px;box-shadow:0 10px 24px rgba(212,81,20,.28)}}
.cta-sub{{font-size:17.5px;font-weight:700;color:#4B5E73}}
.bot-bar{{position:absolute;bottom:56px;left:72px;right:72px;z-index:4;text-align:center}}
.bot-pill{{display:inline-block;padding:12px 34px;border-radius:14px;background:rgba(255,253,250,.85);
  border:1.5px solid rgba(75,103,132,.26);font-size:21px;font-weight:700;color:#334E68}}
</style></head>
<body data-exported="ready">
  <div class="top-kicker"><span class="kicker-pill sans">心灵便利店 · 情绪内耗消费账单</span></div>
  <div class="safe-1x1">
    <div class="art-stage"><img src="assets/bg_art" alt="emo-ip" /></div>
    <div class="right-tag sans">✦ 夜间便利店 · 情绪账单实体化 ✦</div>
    <div class="left-col">
      <div class="main-title">你的<span class="hi">情绪电量</span>，<br/>到底漏在哪了？</div>
      <div class="sub-title sans">15道日常账单场景 · 看清隐性内耗</div>
      <div class="dims">{d_html}</div>
      <div class="bubbles">{b_html}</div>
    </div>
    <div class="glass-bot">
      <div class="badges">{m_html}</div>
      <div class="cta-btn sans">✦ 开启自测 · 查收心灵账单 ✦</div>
      <div class="cta-sub sans">15道真源题 · 6维账单解析 · 16种情绪画像</div>
    </div>
  </div>
  <div class="bot-bar"><span class="bot-pill sans">15道日常情景自测 · 约3分钟出账单 · 无套路纯享完整报告</span></div>
</body></html>"""


def build_love_species_poster_html(asset_map: dict[str, Path]) -> str:
    """生成《恋爱物种领养中心》3:4 马卡龙首图（精准裁剪亮区消除黑底，2×2 气泡填满中段绝无空洞）。"""
    bubbles = (
        "消息隔十分钟没回，就开始胡思乱想",
        "嘴上说着才不在乎，其实偷偷全记着",
        "越喜欢越不敢主动，生怕打扰对方",
        "只要对方给个台阶，立刻摇尾巴和好",
    )
    dims = ("粘人依赖度", "直球表达欲", "情绪敏感值")
    crops = {
        "sp0": (58.0, 1.0, 42.0, 96.0), "sp1": (42.0, 0.0, 58.0, 100.0), "sp2": (50.0, 0.0, 50.0, 97.0),
        "sp3": (50.0, 0.0, 50.0, 100.0), "sp4": (54.0, 0.0, 46.0, 100.0), "sp5": (49.0, 0.0, 51.0, 100.0),
    }
    species = (
        ("sp0", "掉毛大胖橘"), ("sp1", "九尾雪狐"), ("sp2", "糯米玄武"),
        ("sp3", "高岭雪豹"), ("sp4", "撒欢二哈"), ("sp5", "护食黑柴犬"),
    )
    hero_style = compute_crop_img_style(asset_map.get("sp0"), crops["sp0"], 318, 286)
    b_html = "".join(f'<div class="bubble sans">“{esc(b)}”</div>' for b in bubbles)
    d_html = "".join(f'<span class="dim-pill sans">{esc(d)}</span>' for d in dims)
    s_html = "".join(
        f'<div class="sp-item"><div class="sp-av"><img src="assets/{k}" style="{compute_crop_img_style(asset_map.get(k), crops[k], 86, 86)}" alt="{esc(n)}" /></div>'
        f'<div class="sp-name sans">{esc(n)}</div></div>'
        for k, n in species
    )
    return f"""<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8" />
<style>
*{{box-sizing:border-box;margin:0;padding:0}}
body{{width:1080px;height:1440px;overflow:hidden;position:relative;color:#3B2924;
  font-family:"Noto Serif SC","Noto Sans SC","Microsoft YaHei",serif;
  background:radial-gradient(circle at 80% 25%,rgba(255,220,208,.65),transparent 45%),
             linear-gradient(180deg,#FCE8DC 0%,#FFF7F0 45%,#FBE3D7 100%)}}
.sans{{font-family:"Noto Sans SC","Microsoft YaHei",sans-serif}}
.top-kicker{{position:absolute;top:56px;left:72px;right:72px;text-align:center}}
.kicker-pill{{display:inline-block;padding:11px 32px;border-radius:999px;font-size:24px;font-weight:800;
  letter-spacing:2px;color:#D65645;background:#FFFDFB;border:2px solid rgba(230,108,90,.35)}}
.safe-1x1{{position:absolute;top:180px;left:0;width:1080px;height:1080px;padding:32px 54px 28px;
  display:flex;flex-direction:column;justify-content:space-between;gap:16px}}
.hero-row{{display:flex;gap:24px;align-items:center;justify-content:space-between}}
.hero-left{{flex:1}}
.main-title{{font-size:52px;font-weight:900;line-height:1.22;color:#36221C}}
.main-title .hi{{color:#E04F5F}}
.sub-title{{font-size:22px;font-weight:700;color:#7C5D55;margin-top:10px}}
.dims{{display:flex;gap:9px;margin-top:18px;flex-wrap:wrap}}
.dim-pill{{padding:7px 16px;border-radius:999px;background:#FFF;color:#D65645;
  border:1.5px solid rgba(230,108,90,.36);font-size:17px;font-weight:800}}
.hero-right{{width:326px;flex-shrink:0;display:flex;flex-direction:column;align-items:center;gap:10px}}
.pet-main{{position:relative;width:318px;height:286px;border-radius:24px;overflow:hidden;border:4px solid #FFF;
  box-shadow:0 14px 30px rgba(180,95,75,.18);background:#FFFDFB}}
.pet-tag{{width:318px;padding:8px 14px;border-radius:12px;background:#FFFDFB;border:1.5px solid rgba(230,108,90,.32);
  text-align:center;font-size:16.5px;font-weight:900;color:#D65645;box-shadow:0 4px 12px rgba(140,80,60,.08)}}
.bubbles-grid{{display:grid;grid-template-columns:1fr 1fr;gap:12px 16px}}
.bubble{{padding:14px 18px;border-radius:16px;background:#FFFFFF;border:1.5px solid rgba(230,108,90,.26);
  box-shadow:0 5px 14px rgba(140,80,60,.07);font-size:19px;font-weight:700;color:#47302A;line-height:1.38}}
.bot-card{{background:rgba(255,255,255,.94);border:2px solid rgba(230,108,90,.28);border-radius:24px;
  padding:18px 22px;box-shadow:0 10px 26px rgba(140,80,60,.09);
  display:flex;flex-direction:column;align-items:center;gap:14px}}
.sp-row{{display:grid;grid-template-columns:repeat(6,1fr);gap:10px;width:100%}}
.sp-item{{display:flex;flex-direction:column;align-items:center;gap:6px}}
.sp-av{{position:relative;width:86px;height:86px;border-radius:50%;overflow:hidden;border:3px solid #F6B4A8;background:#FFFDFB}}
.sp-name{{font-size:14.5px;font-weight:800;color:#47302A;text-align:center;white-space:nowrap}}
.cta-btn{{padding:15px 48px;border-radius:999px;background:linear-gradient(135deg,#F06B66,#DE4C55);
  color:#FFF;font-size:26px;font-weight:900;letter-spacing:1.2px;box-shadow:0 10px 24px rgba(222,76,85,.28)}}
.cta-sub{{font-size:17.5px;font-weight:700;color:#7C5D55}}
.bot-bar{{position:absolute;bottom:56px;left:72px;right:72px;text-align:center}}
.bot-pill{{display:inline-block;padding:12px 34px;border-radius:14px;background:rgba(255,253,251,.88);
  border:1.5px solid rgba(230,108,90,.28);font-size:21px;font-weight:700;color:#6E4B42}}
</style></head>
<body data-exported="ready">
  <div class="top-kicker"><span class="kicker-pill sans">恋爱动物研究所 · 依恋类型档案</span></div>
  <div class="safe-1x1">
    <div class="hero-row">
      <div class="hero-left">
        <div class="main-title">测测你在恋爱里，<br/>是<span class="hi">哪种小动物</span>？</div>
        <div class="sub-title sans">15道恋爱场景题 · 领取专属领养证</div>
        <div class="dims">{d_html}</div>
      </div>
      <div class="hero-right">
        <div class="pet-main"><img src="assets/sp0" style="{hero_style}" alt="大胖橘" /></div>
        <div class="pet-tag sans">典型物种 · 掉毛大胖橘</div>
      </div>
    </div>
    <div class="bubbles-grid">{b_html}</div>
    <div class="bot-card">
      <div class="sp-row">{s_html}</div>
      <div class="cta-btn sans">✦ 立即建档 · 领养我的恋爱物种 ✦</div>
      <div class="cta-sub sans">15道场景题 · 6维雷达 · 18种恋爱物种（含2种隐藏）</div>
    </div>
  </div>
  <div class="bot-bar"><span class="bot-pill sans">18种官方原创动物人格 · 含2款神级隐藏款 · 领养你的恋爱图鉴</span></div>
</body></html>"""
