"""千帆 03/04 页差异化文案库与 3 套差异化版式模板（防止跨测模板撞脸）。"""

from __future__ import annotations

from pathlib import Path
from suite_templates import THEMES, base_page_shell, compute_crop_img_style, esc

# 六测专属交付清单、副标与 04 领域定制口吻（确保 03/04 不重复、不模板化）
TEST_COPY: dict[str, dict] = {
    "xiyou": {
        "about": "包含职场工位与恋爱情感双面切换通关文牒、16 席双栖法相图鉴、6 维个人雷达与贵人/克星解读；仅供趣味文化探索参考，非专业心理诊断。",
        "tag03": "双面通关文牒", "k03": "TRAVEL PASS GUIDE · 使用说明", "t03": "购买须知与开启流程", "s03": "「西游人格生存图鉴」下单后一步步解锁双面法相",
        "f03": "提示：职场版与恋爱版可按需切换作答，建议随直觉完成",
        "t04": "图鉴版权与服务说明", "s04": "原创双栖角色体系 · 透明服务定价与交易规则",
        "c04_1": ("图鉴原创归属", "本测评涉及的 16 席西游法相设定、双面情景题库及宣纸视觉排版均为本店原创研发成果，仅供个人合规自测体验，严禁搬运复制或二次转售。", "版权声明"),
        "c04_2": ("服务定价说明", "商品价格仅涵盖原创题库研发编排、多维计分引擎维护及图鉴长图渲染服务器成本，无任何隐形二次加价，一次拍下即享完整解析。", "透明定价"),
        "c04_3": ("虚拟交付边界", "测试通关链接口令属于即时交付数字商品，发货并核验激活后，将严格依照平台虚拟类目交易规范处理相关退换与售后申请。", "虚拟类目"),
        "c04_4": ("正版渠道提示", "请认准本官方店铺下单获取正版通关通道；非官方渠道流出的残缺截图或盗版链接可能计分失真，本店不承担非正版渠道售后。", "官方渠道"),
    },
    "city-personality": {
        "about": "包含 5 维性格坐标、16 座城市灵魂居所匹配、专属充电日程、回血清单及相克避坑城；仅供趣味人格探索参考，非专业心理诊断。",
        "tag03": "16城灵魂居所", "k03": "CITY BOARDING PASS · 登机指南", "t03": "购买须知与通票流程", "s03": "「性格城市匹配」领取你的专属城市旅居通票",
        "f03": "提示：按日常真实偏好选择，解锁最懂你的灵魂之城",
        "t04": "通票版权与定价声明", "s04": "原创城市档案矩阵 · 透明收费与虚拟商品规范",
        "c04_1": ("城市档案版权", "本测评 16 座城市性格模型、专属充电日程文案及手账通票视觉设计均为本店原创作品，仅限购票本人体验，禁止恶意爬取、倒卖或公开泄露题库。", "原创版权"),
        "c04_2": ("费用构成说明", "通票定价仅包含原创情境题库整理、5 维光谱算法运维及云端报告生成服务费，绝无中途强制解锁收费，拍下即可查看全部城市解析。", "费用透明"),
        "c04_3": ("数字商品规则", "城市通票链接口令拍下后自动发出，属于即时交付型虚拟类目商品；完成发货交付后将按平台虚拟商品规则处理售后及退换申请。", "类目边界"),
        "c04_4": ("正版核验提醒", "请通过本官方店铺下单获取正版通票入口；站外来源不明的低价拼凑链接存在城市匹配失准风险，官方店铺不承接盗版通道售后。", "正版保障"),
    },
    "destiny-lover": {
        "about": "包含 16 型理想伴侣档案、4 维情感雷达、初遇画面感描摹及亲密相处避坑指南；仅供情感趣味探索参考，非专业婚恋或心理诊断。",
        "tag03": "16型恋人档案", "k03": "ROMANTIC ARCHIVE · 拆封指南", "t03": "购买须知与测试流程", "s03": "「命定恋人」拆封前 30 秒看懂获取与答题方式",
        "f03": "提示：跟随心动第一直觉作答，结果页支持保存高清档案卡",
        "t04": "档案版权与交易规则", "s04": "原创恋人模型保护 · 清晰定价与虚拟退换边界",
        "c04_1": ("情感档案版权", "本测试 16 型恋人设定、初遇场景文案及星象信笺排版均属本店原创知识产权，仅供个人情感趣味自测，严禁盗版搬运、分销倒卖或公开题库原件。", "版权保护"),
        "c04_2": ("透明定价构成", "商品售价仅覆盖情感题库研发、4 维关系引擎维护及服务器稳定运行服务成本，无分段付费套路，一次解锁全套初遇与相处解析。", "诚意定价"),
        "c04_3": ("虚拟类目退换", "心动测试链接与验证口令一经系统自动发出并完成交付，即受平台虚拟商品交易规则约束，本店将严格依平台类目规范处理售后诉求。", "规则边界"),
        "c04_4": ("正版通道甄别", "请认准官方店铺正版下单链接；非正版渠道流转的模糊截图或残缺版本无法完整呈现 4 维雷达与避坑指南，盗版问题恕不予售后。", "正版入口"),
    },
    "love-species": {
        "about": "包含 18 种灵魂动物原型（含 2 种隐藏稀有物种）、6 维依恋雷达、名场面及双向驯养手册；仅供亲密关系趣味探索参考，非专业诊断。",
        "tag03": "18种物种图鉴", "k03": "PET ADOPTION GUIDE · 建档指南", "t03": "购买须知与领养流程", "s03": "「恋爱物种领养中心」建档领养你的恋爱动物分身",
        "f03": "提示：请凭第一反应选出答案，解锁专属饲养指南与隐藏款",
        "t04": "物种版权与领养规则", "s04": "18款原创动物原型 · 服务费说明与虚拟边界",
        "c04_1": ("物种设定版权", "18 种恋爱动物人格原型、双向驯养手册文案及萌宠视觉排版均为本店原创研发成果，仅限本人建档自测，禁止搬运洗稿、商业倒卖或外泄题库。", "原创保护"),
        "c04_2": ("服务费说明", "领养定价仅包含 15 题依恋模型打磨、6 维雷达计算服务及萌宠图鉴渲染服务器开销，不含任何隐藏二次解锁项，一次直达完整报告。", "清晰定价"),
        "c04_3": ("虚拟交付说明", "建档链接与口令属于即时生效的数字虚拟商品，系统完成发货交付后，退换与售后处理将严格遵循平台虚拟类目交易规则执行。", "交付规则"),
        "c04_4": ("正版领养提示", "请在本官方店铺拍下正版建档通道；非官方渠道流出的盗版口令可能遗漏 2 款稀有隐藏物种判定，官方不承担非正版渠道售后责任。", "官方正版"),
    },
    "emotional-friction": {
        "about": "包含安安心灵便利店情绪消费小票、6 维税目账单分析及实用生活回血建议；仅供日常自我觉察与趣味探索，非专业医疗或心理诊断。",
        "tag03": "6维情绪小票", "k03": "RECEIPT CHECKOUT · 使用指南", "t03": "购买须知与测算流程", "s03": "「深度情绪内耗」拍下后快速打印你的情绪账单",
        "f03": "提示：按近期真实状态作答即可，支持长按保存情绪消费小票",
        "t04": "账单版权与服务声明", "s04": "原创便利店账单体系 · 透明定价与虚拟交易须知",
        "c04_1": ("账单版权声明", "安安心灵便利店情绪税目体系、题库文案与小票排版均为本店原创策划，仅限购买者本人自测体验，严禁复制搬运、二次转售或公开传播原题。", "版权声明"),
        "c04_2": ("定价构成说明", "商品价格仅用于覆盖题库整理、6 维税目测算系统开发及服务器稳定运维服务费，无二次加购收费项，一次打印完整回血指南。", "透明服务费"),
        "c04_3": ("虚拟退换边界", "情绪测算通道与口令为即时交付类虚拟服务，完成发货与交付核验后，本店将按平台虚拟商品类目规则公正处理售后与退换事宜。", "平台规则"),
        "c04_4": ("正版入口保障", "请务必在本官方店铺下单获取正版测算链接；非正版通道可能存在账单数据缺失或报错问题，本店不提供非官方渠道的售后支持。", "正版保障"),
    },
    "family-origin": {
        "about": "包含 6 型大女主觉醒剧本、3 维专属核心性格指标、防消耗边界策略与生活破局解法；仅供自我成长趣味探索参考，非专业心理诊断。",
        "tag03": "6型觉醒剧本", "k03": "AWAKENING EDITION · 阅览指南", "t03": "购买须知与开启流程", "s03": "「大女主觉醒测试」下单即开启你的专属觉醒刊",
        "f03": "提示：依真实想法从容作答，完成后可保存完整觉醒剧本长图",
        "t04": "剧本版权与定价说明", "s04": "原创成长剧本版权 · 服务费用及虚拟类目规则",
        "c04_1": ("剧本版权声明", "本测试 6 型大女主剧本设定、3 维评估模型及杂志排版设计均属本店原创，仅供个人自测探索使用，严禁盗版搬运、分销转卖或外传题库。", "原创声明"),
        "c04_2": ("价格与服务费", "刊物定价仅包含原创题库编撰、剧本逻辑运算与云端页面维护服务费用，绝无隐形二次付费环节，一次获取完整防消耗边界策略。", "诚意透明"),
        "c04_3": ("虚拟商品退换", "测试链接与激活口令属即时交付型数字商品，系统发货并交付使用后，售后与退换申请将严格遵守平台虚拟类目交易规范办理。", "退换边界"),
        "c04_4": ("正版体验渠道", "请认准官方店铺正版下单链接开启测评；非官方渠道流出的截图或盗版链接可能丢失剧本解析与破局解法，官方不承担盗版售后。", "正版渠道"),
    },
}


def build_varied_info_html(
    test_id: str, theme_name: str, is_page04: bool, test_name: str,
    specs: dict, badge_paths: list[Path], avatar_shape: str, crop_rect: tuple[float, float, float, float] | None,
) -> str:
    """根据主题自动切换 3 种差异化版式：classic居中 / ledger左线票据 / grid双栏卡片。"""
    t = THEMES.get(theme_name, THEMES["scroll"])
    cfg = TEST_COPY.get(test_id, TEST_COPY["xiyou"])
    layout = "classic" if theme_name in ("scroll", "wax") else ("ledger" if theme_name in ("ticket", "archive") else "grid")

    if not is_page04:
        kicker, title, subtitle, footer = cfg["k03"], cfg["t03"], cfg["s03"], cfg["f03"]
        cards = [
            ("01", "关于商品", cfg["about"], cfg["tag03"]),
            ("02", "发货与打开", "下单后系统自动发货专属测试链接与口令，复制链接在手机自带浏览器或微信中打开即可进入作答，输入口令即可开启完整测评。", "自动发货"),
            ("03", "售后处理", "如遇链接打不开、加载异常或口令疑问，请先联系店铺客服处理，客服收到消息后会及时为您核对并协助解决。", "客服协助"),
            ("04", "答题建议", "作答时请尽量跟随第一直觉选择，无需刻意迎合或反复纠结；全部作答提交后即可展开高清结果长图，支持直接保存留念。", "直觉作答"),
        ]
    else:
        kicker = "COPYRIGHT & PRICING · 版权与规则"
        title, subtitle = cfg["t04"], cfg["s04"]
        footer = f"正版原创 · 仅供趣味探索 · 「{test_name}」官方店铺"
        c1, c2, c3, c4 = cfg["c04_1"], cfg["c04_2"], cfg["c04_3"], cfg["c04_4"]
        cards = [("01", *c1), ("02", *c2), ("03", *c3), ("04", *c4)]

    bw, bh = (92, 92) if avatar_shape == "card" else (86, 86)
    av_cls = "av-wrap card" if avatar_shape == "card" else "av-wrap"
    avs = "".join(f'<div class="{av_cls}"><img src="assets/badge_{i}" style="{compute_crop_img_style(p, crop_rect, bw, bh)}" alt="" /></div>' for i, p in enumerate(badge_paths))

    if layout == "grid":
        hdr_html = f'<div class="hdr grid-hdr"><div><div class="grid-kicker sans">{esc(kicker)}</div><div class="hdr-title">{esc(title)}</div><div class="hdr-sub sans">{esc(subtitle)}</div></div><div class="mini-avatars">{avs}</div></div>'
        cards_html = '<div class="cards-grid">' + "".join(
            f'<div class="g-card"><div class="g-top"><span class="g-no sans">NO.{esc(num)}</span><span class="info-tag sans">{esc(tg)}</span></div>'
            f'<div class="g-title">{esc(ct)}</div><div class="g-text sans">{esc(cb)}</div></div>' for num, ct, cb, tg in cards
        ) + "</div>"
    elif layout == "ledger":
        hdr_html = f'<div class="hdr ledger-hdr"><div class="ledger-bar"></div><div style="flex:1"><div class="hdr-kicker sans">{esc(kicker)}</div><div class="hdr-title">{esc(title)}</div><div class="hdr-sub sans">{esc(subtitle)}</div></div><div class="mini-avatars">{avs}</div></div>'
        cards_html = '<div class="cards-col">' + "".join(
            f'<div class="l-card"><div class="l-num sans">{esc(num)}</div><div class="info-body"><div class="info-head"><span>{esc(ct)}</span><span class="info-tag sans">{esc(tg)}</span></div><div class="info-text sans">{esc(cb)}</div></div></div>'
            for num, ct, cb, tg in cards
        ) + "</div>"
    else:
        hdr_html = f'<div class="hdr classic-hdr"><div style="flex:1"><div class="hdr-kicker sans">{esc(kicker)}</div><div class="hdr-title">{esc(title)}</div><div class="hdr-sub sans">{esc(subtitle)}</div></div><div class="mini-avatars">{avs}</div></div>'
        cards_html = '<div class="cards-col">' + "".join(
            f'<div class="c-card"><div class="{"c-num seal" if is_page04 else "c-num"} sans">{esc(num)}</div><div class="info-body"><div class="info-head"><span>{esc(ct)}</span><span class="info-tag sans">{esc(tg)}</span></div><div class="info-text sans">{esc(cb)}</div></div></div>'
            for num, ct, cb, tg in cards
        ) + "</div>"

    extra_css = f"""
.cards-col{{display:flex;flex-direction:column;gap:20px;flex:1;justify-content:center}}
.cards-grid{{display:grid;grid-template-columns:1fr 1fr;gap:22px;flex:1;align-content:center}}
.classic-hdr{{border-bottom:2px solid {t["border"]};padding-bottom:16px}}
.ledger-hdr{{border-bottom:3px dashed {t["border"]};padding-bottom:16px;gap:18px}}
.ledger-bar{{width:10px;height:106px;border-radius:6px;background:linear-gradient(180deg,{t["accent"]},{t["gold"]});flex-shrink:0}}
.grid-hdr{{border-bottom:2px solid {t["border"]};padding-bottom:16px}}
.grid-kicker{{display:inline-block;padding:4px 14px;border-radius:999px;background:{t["tagBg"]};color:{t["accent"]};font-size:15px;font-weight:800;letter-spacing:1.2px;margin-bottom:8px}}
.c-card{{display:flex;align-items:flex-start;gap:22px;background:{t["cardBg"]};border:2px solid {t["border"]};border-radius:24px;padding:26px 28px;box-shadow:0 10px 26px rgba(43,30,22,.07)}}
.c-num{{width:64px;height:64px;border-radius:50%;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:900;color:#FFF;background:linear-gradient(135deg,{t["accent"]},{t["gold"]})}}
.c-num.seal{{border-radius:16px;background:{t["cardAlt"]};color:{t["accent"]};border:2.5px solid {t["accent"]}}}
.l-card{{display:flex;align-items:flex-start;gap:20px;background:{t["cardBg"]};border:1.5px solid {t["border"]};border-left:7px solid {t["accent"]};border-radius:16px;padding:24px 28px;box-shadow:0 8px 20px rgba(30,41,59,.06)}}
.l-num{{padding:8px 14px;border-radius:10px;background:{t["cardAlt"]};border:1.5px solid {t["border"]};color:{t["accent"]};font-size:22px;font-weight:900;flex-shrink:0}}
.g-card{{display:flex;flex-direction:column;gap:14px;background:{t["cardBg"]};border:2px solid {t["border"]};border-top:7px solid {t["accent"]};border-radius:22px;padding:30px 28px;min-height:430px;box-shadow:0 10px 24px rgba(43,30,22,.07)}}
.g-top{{display:flex;justify-content:space-between;align-items:center}}
.g-no{{font-size:18px;font-weight:900;color:#FFF;background:{t["accent"]};padding:5px 14px;border-radius:999px}}
.g-title{{font-size:31px;font-weight:900;color:{t["ink"]};line-height:1.25}}
.g-text{{font-size:21.5px;line-height:1.65;color:{t["muted"]};font-weight:500}}
.info-body{{flex:1}}.info-head{{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:28px;font-weight:900;color:{t["ink"]};margin-bottom:9px}}
.info-tag{{font-size:14.5px;font-weight:800;color:{t["accent"]};background:{t["tagBg"]};padding:5px 13px;border-radius:999px;border:1px solid {t["border"]};white-space:nowrap}}
.info-text{{font-size:20.5px;line-height:1.58;color:{t["muted"]};font-weight:500}}
"""
    return base_page_shell(theme_name, f"{hdr_html}{cards_html}<div class='ftr-note sans'>{esc(footer)}</div>", extra_css)
