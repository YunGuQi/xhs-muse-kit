// 手机复制板 · 纯展示/复制（公开访问、无口令、无自动发帖、无 CDP、无 worker）
(function () {
  'use strict';

  const TESTS = [
    { id: 'all-matrix', name: '总测试' },
    { id: 'family-origin', name: '大女主觉醒测试' },
    { id: 'emo', name: '深度情绪内耗测试' },
    { id: 'destiny-lover', name: '命定恋人测试' },
    { id: 'city', name: '性格城市匹配测试' },
    { id: 'love-species', name: '恋爱物种分析' },
    { id: 'xiyou', name: '西游人格生存图鉴' },
  ];

  const state = {
    tests: TESTS,
    activeTestId: 'all-matrix',
    data: null,
    suites: [],
    activeSuiteId: 'empty',
    cards: [],
    filteredCards: [],
    currentIndex: 0,
    lastSelectedCardId: null,
    activeAccount: 'all',
    hidePublished: false,
    publishedMap: {},
    localImageMap: {},
    isLoadingRemote: false,
    viewMode: localStorage.getItem('xhs_copy_view_mode') || 'text',
    modeState: {
      text: { suiteId: null, index: 0 },
      image: { suiteId: null, index: 0 },
    },
  };

  const COPY_BOARD_VERSION = '20261128_matrix_v2';

  function initStorageMigration() {
    const currentSavedVersion = localStorage.getItem('xhs_copy_board_version');
    if (currentSavedVersion !== COPY_BOARD_VERSION) {
      console.log(`[CopyBoard] 检测到新版本 (${currentSavedVersion} -> ${COPY_BOARD_VERSION})，执行强版本迁移与状态重置`);
      localStorage.setItem('xhs_copy_board_version', COPY_BOARD_VERSION);
      localStorage.setItem('xhs_copy_active_test', 'all-matrix');
      localStorage.setItem('xhs_copy_active_account', '微光');
      localStorage.removeItem('xhs_copy_active_suite');
    }
  }

  function resetAllCaches() {
    if (confirm('⚡ 确认重置全部本地缓存吗？\n将清除已发记录与个性化设置，恢复为最新总测试状态。')) {
      try {
        Object.keys(localStorage).forEach((key) => {
          if (key.startsWith('xhs_copy_')) {
            localStorage.removeItem(key);
          }
        });
      } catch (e) {
        console.warn('清理本地缓存异常:', e);
      }
      showToast('缓存已清空，正在重载...', 1000);
      setTimeout(() => {
        window.location.reload(true);
      }, 300);
    }
  }

  const el = {
    wechatModal: document.getElementById('wechat-modal'),
    btnCloseWechat: document.getElementById('btn-close-wechat'),
    lightboxModal: document.getElementById('lightbox-modal'),
    lightboxImg: document.getElementById('lightbox-img'),
    appContainer: document.getElementById('app-container'),
    productName: document.getElementById('product-name'),
    testPillBar: document.getElementById('test-pill-bar'),
    accountCapsule: document.getElementById('account-capsule'),
    accountNameBadge: document.getElementById('account-name-badge'),
    accountPopover: document.getElementById('account-popover'),
    accountList: document.getElementById('account-list'),
    dateBadge: document.getElementById('date-badge'),
    suiteSelect: document.getElementById('suite-select'),
    hidePublished: document.getElementById('hide-published'),
    progressIndicator: document.getElementById('progress-indicator'),
    btnPrev: document.getElementById('btn-prev'),
    btnNext: document.getElementById('btn-next'),
    badgeCode: document.getElementById('badge-code'),
    badgeMode: document.getElementById('badge-mode'),
    badgeCart: document.getElementById('badge-cart'),
    conflictBanner: document.getElementById('conflict-banner'),
    conflictText: document.getElementById('conflict-text'),
    goodsBanner: document.getElementById('goods-banner'),
    goodsBannerIcon: document.getElementById('goods-banner-icon'),
    goodsBannerTitle: document.getElementById('goods-banner-title'),
    goodsBannerSub: document.getElementById('goods-banner-sub'),
    btnCopyGoodsSearch: document.getElementById('btn-copy-goods-search'),
    cardView: document.getElementById('card-view'),
    publishedStamp: document.getElementById('published-stamp'),
    stampAccount: document.getElementById('stamp-account'),
    bloggerName: document.getElementById('blogger-name'),
    bloggerAvatar: document.getElementById('blogger-avatar'),
    sliceDots: document.getElementById('slice-dots'),
    sliceGallery: document.getElementById('slice-gallery'),
    btnCopyCover: document.getElementById('btn-copy-cover'),
    previewCover: document.getElementById('preview-cover'),
    btnCopyTitle: document.getElementById('btn-copy-title'),
    previewTitle: document.getElementById('preview-title'),
    btnCopyBodyTags: document.getElementById('btn-copy-body-tags'),
    btnCopyBodyOnly: document.getElementById('btn-copy-body-only'),
    btnCopyTagsOnly: document.getElementById('btn-copy-tags-only'),
    btnCopyBody: document.getElementById('btn-copy-body-only') || document.getElementById('btn-copy-body'),
    btnCopyTags: document.getElementById('btn-copy-tags-only') || document.getElementById('btn-copy-tags'),
    previewBody: document.getElementById('preview-body'),
    previewTags: document.getElementById('preview-tags'),
    btnCopyComment: document.getElementById('btn-copy-comment'),
    previewCommentWrap: document.getElementById('preview-comment-wrap'),
    previewComment: document.getElementById('preview-comment'),
    btnDockPrev: document.getElementById('btn-dock-prev'),
    btnDockNext: document.getElementById('btn-dock-next'),
    btnPackAndLaunch: document.getElementById('btn-pack-and-launch'),
    btnTogglePublish: document.getElementById('btn-toggle-publish') || document.getElementById('btn-dock-publish'),
    btnPublishText: document.getElementById('btn-publish-text'),
    toast: document.getElementById('app-toast'),
    toastText: document.getElementById('toast-text'),
    mdFileInput: document.getElementById('md-file-input'),
    imgFileInput: document.getElementById('img-file-input'),
    btnSaveAllSlices: document.getElementById('btn-save-all-slices'),
    btnResetCache: document.getElementById('btn-reset-cache'),
    btnLightboxDownload: document.getElementById('btn-lightbox-download'),
    cssCoverPreview: document.getElementById('css-cover-preview'),
    cropModal: document.getElementById('crop-modal'),
    cropModalSub: document.getElementById('crop-modal-sub'),
    btnCropCloseX: document.getElementById('btn-crop-close-x'),
    cropViewport: document.getElementById('crop-viewport'),
    cropOriginalImg: document.getElementById('crop-original-img'),
    cropBox: document.getElementById('crop-box'),
    cropPreviewCanvas: document.getElementById('crop-preview-canvas'),
    cropOffsetText: document.getElementById('crop-offset-text'),
    cropRangeText: document.getElementById('crop-range-text'),
    cropSlider: document.getElementById('crop-slider'),
    btnCropStepUp50: document.getElementById('btn-crop-step-up-50'),
    btnCropStepUp10: document.getElementById('btn-crop-step-up-10'),
    btnCropStepDown10: document.getElementById('btn-crop-step-down-10'),
    btnCropStepDown50: document.getElementById('btn-crop-step-down-50'),
    btnCropReset: document.getElementById('btn-crop-reset'),
    btnCropCancel: document.getElementById('btn-crop-cancel'),
    btnCropConfirm: document.getElementById('btn-crop-confirm'),
    btnCropShare: document.getElementById('btn-crop-share'),
    btnModeText: document.getElementById('btn-mode-text'),
    btnModeImage: document.getElementById('btn-mode-image'),
    imageModeView: document.getElementById('image-mode-view'),
    imageModeGrid: document.getElementById('image-mode-grid'),
    imageModeTitle: document.getElementById('image-mode-title'),
    imageModeSub: document.getElementById('image-mode-sub'),
    btnImageModeSaveAll: document.getElementById('btn-image-mode-save-all'),
    btnImageModeShareAll: document.getElementById('btn-image-mode-share-all'),
  };

  let toastTimer = null;
  let currentLightbox = { url: '', filename: '' };
  let appViewBound = false;

  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function updateBloggerHeader() {
    if (!el.bloggerName) return;
    const acc = state.activeAccount === 'all' ? '灵光' : state.activeAccount;
    el.bloggerName.textContent = `${acc} · 心理自测`;
  }

  // 千帆店铺搜品词映射表（对照 .agent/skills/xhs-note-operator/references/goods-mapping.md）
  const GOODS_SEARCH_MAP = {
    '性格城市匹配': '精神故乡车票自测模板',
    '性格城市匹配测试': '精神故乡车票自测模板',
    '精神故乡车票': '精神故乡车票自测模板',
    '精神故乡车票自测模板': '精神故乡车票自测模板',
    '大女主觉醒': '大女主觉醒自测模板',
    '大女主觉醒测试': '大女主觉醒自测模板',
    '大女主觉醒自测模板': '大女主觉醒自测模板',
    '恋爱物种领养中心': '恋爱物种领养中心自测模板',
    '恋爱物种分析': '恋爱物种领养中心自测模板',
    '恋爱物种领养中心自测模板': '恋爱物种领养中心自测模板',
    '深度情绪内耗': '精神内耗账单自测',
    '深度情绪内耗测试': '精神内耗账单自测',
    '精神内耗账单': '精神内耗账单自测',
    '精神内耗账单自测': '精神内耗账单自测',
    '命定恋人': '命定恋人档案自测模板',
    '命定恋人测试': '命定恋人档案自测模板',
    '命定恋人档案': '命定恋人档案自测模板',
    '命定恋人档案自测模板': '命定恋人档案自测模板',
  };

  // 解析千帆挂车搜品关键词：命中映射表返回规范搜品词，未命中直接返回商品名原文
  function getGoodsSearchKeyword(card) {
    const goods = (card && card.goods ? String(card.goods) : '').trim();
    if (!goods || goods === '未标注商品') return '';
    return GOODS_SEARCH_MAP[goods] || goods;
  }

  // 兜底计算挂车状态，兼容未经过新版 parseCopyMd 的卡片数据
  function resolveCardCartStatus(card) {
    if (!card) return 'none';
    if (card.cartStatus === 'attach' || card.cartStatus === 'none' || card.cartStatus === 'pending') {
      return card.cartStatus;
    }
    const goods = (card.goods || '').trim();
    const track = (card.track || '').trim();
    const isPending = /待上架|禁挂车/.test(goods);
    if (isPending) return 'pending';
    const isNoCart =
      track === '拉流' || !goods || goods === '未标注商品' || /^(?:无|不挂车|无\(拉流)/.test(goods);
    return isNoCart ? 'none' : 'attach';
  }

  // 同步顶部轨别/挂车状态胶囊，以及文字与图片模式共用的挂车横幅
  function renderCartBannerAndBadges(card) {
    if (!card) {
      if (el.badgeMode) {
        el.badgeMode.textContent = '--';
        el.badgeMode.className = 'tag-badge badge-mode';
      }
      if (el.badgeCart) el.badgeCart.style.display = 'none';
      if (el.goodsBanner) el.goodsBanner.style.display = 'none';
      return;
    }

    // 顶部轨别/打法胶囊按拉流与转化区分配色
    if (el.badgeMode) {
      el.badgeMode.textContent = card.mode || '模式一';
      if (card.track === '拉流') {
        el.badgeMode.className = 'tag-badge badge-mode is-pull';
      } else if (card.track === '转化') {
        el.badgeMode.className = 'tag-badge badge-mode is-convert';
      } else {
        el.badgeMode.className = 'tag-badge badge-mode';
      }
    }

    const cartStatus = resolveCardCartStatus(card);

    // 顶部挂车状态胶囊
    if (el.badgeCart) {
      el.badgeCart.style.display = 'inline-flex';
      if (cartStatus === 'attach') {
        el.badgeCart.textContent = '🛒 挂车';
        el.badgeCart.className = 'tag-badge badge-cart is-attach';
      } else if (cartStatus === 'pending') {
        el.badgeCart.textContent = '⏳ 禁挂车';
        el.badgeCart.className = 'tag-badge badge-cart is-pending';
      } else {
        el.badgeCart.textContent = '🚫 不挂车';
        el.badgeCart.className = 'tag-badge badge-cart is-none';
      }
    }

    // 共用醒目挂车横幅
    if (el.goodsBanner) {
      el.goodsBanner.style.display = 'flex';
      if (cartStatus === 'attach') {
        const goodsName = (card.goods || '').trim();
        const searchKeyword = getGoodsSearchKeyword(card);
        el.goodsBanner.className = 'goods-banner is-attach';
        if (el.goodsBannerIcon) el.goodsBannerIcon.textContent = '🛒';
        if (el.goodsBannerTitle) {
          el.goodsBannerTitle.innerHTML = `本篇需挂车：<strong>${escapeHtml(goodsName)}</strong>`;
        }
        if (el.goodsBannerSub) {
          if (searchKeyword && searchKeyword !== goodsName) {
            el.goodsBannerSub.style.display = 'block';
            el.goodsBannerSub.textContent = `千帆搜品词：${searchKeyword}`;
          } else {
            el.goodsBannerSub.style.display = 'none';
            el.goodsBannerSub.textContent = '';
          }
        }
        if (el.btnCopyGoodsSearch) {
          el.btnCopyGoodsSearch.style.display = 'inline-flex';
          el.btnCopyGoodsSearch.classList.remove('copied');
          el.btnCopyGoodsSearch.textContent =
            el.btnCopyGoodsSearch.dataset.originalText || '📋 复制搜品词';
          el.btnCopyGoodsSearch.onclick = () =>
            handlePillCopy(el.btnCopyGoodsSearch, searchKeyword || goodsName, '📋 复制搜品词');
        }
      } else if (cartStatus === 'pending') {
        el.goodsBanner.className = 'goods-banner is-pending';
        if (el.goodsBannerIcon) el.goodsBannerIcon.textContent = '⏳';
        if (el.goodsBannerTitle) {
          el.goodsBannerTitle.innerHTML = '<strong>待上架占位 · 严禁挂车</strong>';
        }
        if (el.goodsBannerSub) {
          el.goodsBannerSub.style.display = 'block';
          el.goodsBannerSub.textContent = '当前仅可作拉流互动笔记发布';
        }
        if (el.btnCopyGoodsSearch) {
          el.btnCopyGoodsSearch.style.display = 'none';
          el.btnCopyGoodsSearch.onclick = null;
        }
      } else {
        el.goodsBanner.className = 'goods-banner is-none';
        if (el.goodsBannerIcon) el.goodsBannerIcon.textContent = '🚫';
        if (el.goodsBannerTitle) {
          el.goodsBannerTitle.innerHTML = '<strong>本篇不挂车（拉流互动）</strong>';
        }
        if (el.goodsBannerSub) {
          el.goodsBannerSub.style.display = 'block';
          el.goodsBannerSub.textContent = '发布时请勿挂载商品卡';
        }
        if (el.btnCopyGoodsSearch) {
          el.btnCopyGoodsSearch.style.display = 'none';
          el.btnCopyGoodsSearch.onclick = null;
        }
      }
    }
  }

  function getSuggestedComment(card) {
    if (!card) return '';
    // 优先使用文档内明确编写的置顶首评
    if (card.comment && card.comment.trim()) {
      return card.comment.trim();
    }
    // 双轨制新文案（存在轨或打法字段）未填文档首评时，一律返回空串保持首评区隐藏
    if (card.track || card.playMethod) {
      return '';
    }
    // 图片模式（如观点卡片流）未写置顶首评时留空隐藏，避免错塞文字模式模板
    const modeStr = String(card.mode || '');
    const isImageCard =
      /图模式|一图一题|盲选|观点/.test(modeStr) ||
      (Array.isArray(card.xhsCards) && card.xhsCards.length > 0) ||
      String(card.slice || '').indexOf('xhs-cards/') !== -1;
    if (isImageCard) return '';
    const name = card.resultName || '自测报告';
    const tagStr = (card.tags || []).slice(0, 2).map((t) => (t.startsWith('#') ? t : `#${t}`)).join(' ');
    return `你的测试结果是哪一个？对照评论区对号入座，测出【${name}】的来这里集合~ ${tagStr}`.trim();
  }

  async function handlePillCopy(btnEl, text, defaultLabel) {
    if (!text) {
      showToast('内容为空');
      return;
    }
    await copyToClipboard(text);
    btnEl.classList.add('copied');
    btnEl.textContent = '✓ 已复制';
    setTimeout(() => {
      btnEl.classList.remove('copied');
      btnEl.textContent = btnEl.dataset.originalText || defaultLabel || '复制';
    }, 1200);
  }

  function renderCarouselDots(count, activeIdx = 0) {
    if (!el.sliceDots) return;
    if (count <= 1) {
      el.sliceDots.style.display = 'none';
      return;
    }
    el.sliceDots.style.display = 'flex';
    el.sliceDots.innerHTML = '';
    for (let i = 0; i < count; i++) {
      const dot = document.createElement('span');
      dot.className = `carousel-dot ${i === activeIdx ? 'active' : ''}`;
      el.sliceDots.appendChild(dot);
    }
  }

  function updateCarouselActiveDot(activeIdx) {
    if (!el.sliceDots) return;
    const dots = el.sliceDots.querySelectorAll('.carousel-dot');
    dots.forEach((dot, idx) => {
      if (idx === activeIdx) {
        dot.classList.add('active');
      } else {
        dot.classList.remove('active');
      }
    });
  }

  function renderCoverCssPreview(cover, card) {
    const lines = (cover?.lines || (cover?.text ? cover.text.split('\n') : []))
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length && !card) return '';

    const line1 = lines[0] || card?.title || '测测你的隐性心理人格';
    const line2 = lines[1] || '';
    const line3 = lines.slice(2).join(' ');

    return `
      <div class="css-cover-card">
        <div class="css-cover-badge">🔥 心理自测 · 爆款封面</div>
        <div class="css-cover-text-group">
          <div class="css-cover-line1"><span class="highlight-marker">${escapeHtml(line1)}</span></div>
          ${line2 ? `<div class="css-cover-line2">${escapeHtml(line2)}</div>` : ''}
          ${line3 ? `<div class="css-cover-line3">${escapeHtml(line3)}</div>` : ''}
        </div>
      </div>
    `;
  }

  function getSliceFallbackHtml(card) {
    const testName =
      card?.testName ||
      state.tests.find((t) => t.id === state.activeTestId)?.name ||
      '心理深度测评';
    return `
      <div class="slice-fallback-card">
        <div class="fallback-tag">✨ 测评画像结果</div>
        <div class="fallback-title">【${escapeHtml(card?.resultName || '自测报告')}】</div>
        <div class="fallback-desc">${escapeHtml(testName)} · 结果报告</div>
        <div class="fallback-dimensions">
          <span class="dim-pill">核心画像</span>
          <span class="dim-pill">测评维度</span>
          <span class="dim-pill">成长指南</span>
        </div>
        <div class="fallback-notice">ℹ️ 该测试暂未生成切片图片（目前仅大女主有切片），支持直接复制标题/正文/标签发帖</div>
      </div>
    `;
  }

  function showToast(msg, duration = 1500) {
    if (!el.toast || !el.toastText) return;
    el.toastText.textContent = msg;
    el.toast.style.display = 'block';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.style.display = 'none';
      toastTimer = null;
    }, duration);
  }

  function triggerHaptic(duration = 25) {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(duration);
      } catch (_) {}
    }
  }

  function fallbackExecCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    // 兼容部分国产/iOS 移动浏览器 select() 选不全的问题
    try {
      ta.setSelectionRange(0, text.length);
    } catch (_) {}
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }

  async function copyToClipboard(text, btnEl, labelName) {
    if (!text) {
      showToast('内容为空');
      return;
    }
    try {
      let copied = false;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try {
          await navigator.clipboard.writeText(text);
          copied = true;
        } catch (_) {
          // 国产浏览器（如荣耀/华为自带浏览器）writeText 拒权时自动降级到 execCommand
          copied = false;
        }
      }
      if (!copied) {
        copied = fallbackExecCopy(text);
      }
      if (!copied) {
        throw new Error('浏览器禁止写入剪贴板');
      }
      triggerHaptic(20);
      showToast(`已复制${labelName || ''}`);
      if (btnEl) {
        btnEl.classList.add('copy-success');
        setTimeout(() => btnEl.classList.remove('copy-success'), 1200);
      }
    } catch (err) {
      showToast(`复制失败: ${err.message || err}`);
    }
  }

  function formatDate(isoStr) {
    if (!isoStr) return '';
    try {
      const d = new Date(isoStr);
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      const h = String(d.getHours()).padStart(2, '0');
      const min = String(d.getMinutes()).padStart(2, '0');
      return `${m}-${day} ${h}:${min}`;
    } catch (_) {
      return isoStr;
    }
  }

  function getRecordKey(cardId, suiteId) {
    const sId = suiteId || state.activeSuiteId || 'default';
    const tId = state.activeTestId || 'all-matrix';
    return `${tId}__${sId}__${cardId}`;
  }

  function getPublishRecord(cardId, suiteId) {
    const key = getRecordKey(cardId, suiteId);
    if (state.publishedMap[key]) return state.publishedMap[key];
    return null;
  }

  const RESULT_ORIGINALS_MAP = {
    r1: 'r1.png',
    r2: 'r2.png',
    r3: 'r3.png',
    r4: 'r4.png',
    r5: 'r5.png',
    r6: 'r6.png',
  };

  function getOriginalImageInfo(card, imgData) {
    if (!card) return null;
    const testId = card.testId || state.activeTestId;
    let code = (card.resultCode || '').toLowerCase();
    if (!code || !RESULT_ORIGINALS_MAP[code]) {
      const m = String(card.id || '').match(/r[1-6]/i);
      if (m) code = m[0].toLowerCase();
    }

    // 1. 若大女主测试且有 originals 高清长图 (r1.png ~ r6.png)
    const isFamilyOriginCard =
      testId === 'family-origin' ||
      (testId === 'all-matrix' &&
        !card.id.includes('emo') &&
        !card.id.includes('city') &&
        !card.id.includes('destiny') &&
        !card.id.includes('lover') &&
        !card.id.includes('species') &&
        !card.id.includes('xiyou') &&
        !(card.testName &&
          (card.testName.includes('情绪') ||
            card.testName.includes('城市') ||
            card.testName.includes('恋人') ||
            card.testName.includes('物种') ||
            card.testName.includes('西游'))));

    if (isFamilyOriginCard && RESULT_ORIGINALS_MAP[code]) {
      const origFile = RESULT_ORIGINALS_MAP[code];
      return {
        resultCode: code,
        filename: origFile,
        url: `./data/family-origin/originals/${origFile}`,
        isHighResOriginal: true,
      };
    }

    // 2. 其它测试（情绪内耗/性格城市/命定恋人等）或总测试中其它卡片：
    // 若有切片图或长图底图，直接支持基于切片图/长图重裁
    const targetImg =
      imgData ||
      (Array.isArray(card.images) &&
        (card.images.find((im) => im.type === 'slice') || card.images[0]));
    if (targetImg && targetImg.url) {
      return {
        resultCode: code || 'slice',
        filename: targetImg.filename || `${card.id}_slice.png`,
        url: targetImg.url,
        isHighResOriginal: false,
      };
    }
    return null;
  }

  function getSavedCropOffset(card) {
    if (!card) return null;
    const cardKey = `xhs_crop_offset_${card.id}`;
    const code = (card.resultCode || '').toLowerCase();
    const resKey = code ? `xhs_crop_offset_${code}` : null;
    const val = localStorage.getItem(cardKey) || (resKey ? localStorage.getItem(resKey) : null);
    if (val !== null && !isNaN(Number(val))) {
      return parseInt(val, 10);
    }
    return null;
  }

  function saveCropOffset(card, offset) {
    if (!card) return;
    const cardKey = `xhs_crop_offset_${card.id}`;
    localStorage.setItem(cardKey, String(offset));
    const code = (card.resultCode || '').toLowerCase();
    if (code) {
      localStorage.setItem(`xhs_crop_offset_${code}`, String(offset));
    }
  }

  // 二维码物理安全红线：底部保留至少 900px（或高度的 16%）避开测试引流二维码
  function getQrSafetyBuffer(naturalH) {
    return Math.min(900, Math.max(300, Math.round(naturalH * 0.16)));
  }

  // 模式黄金锚点计算（非随机，根据出厂说明书体/反差体/痛点体等文案模式确定性定位）
  function getDefaultSafeCropOffset(card, naturalW, naturalH, cropH) {
    if (!naturalH || naturalH <= cropH) return 0;
    const qrBuffer = getQrSafetyBuffer(naturalH);
    const maxSafeOffset = Math.max(0, naturalH - cropH - qrBuffer);
    if (maxSafeOffset === 0) return 0;

    let modeNum = 1;
    const modeMatch = String(card?.id || '').match(/_m(\d)/i) || String(card?.mode || '').match(/(\d)/);
    if (modeMatch) {
      modeNum = parseInt(modeMatch[1], 10);
    }

    const anchorRatios = {
      1: 0.04, // 模式一：出厂说明书体 ➔ 截取最顶端核心代号与初评结论区
      2: 0.22, // 模式二：正常人VS我 ➔ 截取前段反差对比特征区
      3: 0.38, // 模式三：痛点复盘体 ➔ 截取中段避坑警示与判词区
      4: 0.52, // 模式四：爽文金句体 ➔ 截取高能量爽感金句诊断区
      5: 0.65, // 模式五：深度剖析体 ➔ 截取中深部核心人格画像区
    };
    const ratio = anchorRatios[modeNum] !== undefined ? anchorRatios[modeNum] : 0.15;
    return Math.max(0, Math.min(maxSafeOffset, Math.round(maxSafeOffset * ratio)));
  }

  function getEffectiveCropOffset(card, naturalW, naturalH, cropH) {
    const qrBuffer = getQrSafetyBuffer(naturalH);
    const maxSafeOffset = Math.max(0, naturalH - cropH - qrBuffer);
    const saved = getSavedCropOffset(card);
    if (saved !== null) {
      // 即使曾经手动保存过，也受到底部二维码安全防线严格钳制，100% 杜绝露出二维码
      return Math.max(0, Math.min(maxSafeOffset, saved));
    }
    return getDefaultSafeCropOffset(card, naturalW, naturalH, cropH);
  }

  const croppedBlobCache = {};

  async function getCroppedSliceUrl(origUrl, offset, naturalW, cropH, card) {
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const w = naturalW || img.naturalWidth || 1074;
        const targetH = cropH || Math.min(img.naturalHeight, Math.round(w * (4 / 3)));

        // 若图片本身不是细长图（高宽比 <= 1.35），无需重裁，直接使用原图
        if (img.naturalHeight <= Math.round(w * 1.35)) {
          resolve(origUrl);
          return;
        }

        const actualOffset = (offset !== null && offset !== undefined)
          ? Math.max(0, Math.min(Math.max(0, img.naturalHeight - targetH - getQrSafetyBuffer(img.naturalHeight)), offset))
          : getEffectiveCropOffset(card, w, img.naturalHeight, targetH);

        const cacheKey = `${origUrl}_${actualOffset}_${targetH}`;
        if (croppedBlobCache[cacheKey]) {
          resolve(croppedBlobCache[cacheKey]);
          return;
        }

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, actualOffset, w, targetH, 0, 0, w, targetH);
        canvas.toBlob((blob) => {
          if (blob) {
            const url = URL.createObjectURL(blob);
            croppedBlobCache[cacheKey] = url;
            resolve(url);
          } else {
            resolve(origUrl);
          }
        }, 'image/png');
      };
      img.onerror = () => resolve(origUrl);
      img.src = origUrl;
    });
  }

  const TEST_SHORT_NAMES = {
    'all-matrix': '✨ 总测试',
    'family-origin': '大女主',
    'emo': '情绪内耗',
    'destiny-lover': '命定恋人',
    'city': '性格城市',
    'love-species': '恋爱物种',
    'xiyou': '西游人格',
  };

  function renderPillTabs() {
    if (!el.testPillBar) return;
    el.testPillBar.innerHTML = '';
    state.tests.forEach((t) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `pill-tab-item ${t.id === state.activeTestId ? 'active' : ''}`;
      btn.textContent = TEST_SHORT_NAMES[t.id] || t.name;
      btn.addEventListener('click', () => {
        if (state.activeTestId === t.id) return;
        triggerHaptic(15);
        switchTest(t.id);
      });
      el.testPillBar.appendChild(btn);
    });
  }

  function updatePillTabsActive() {
    if (!el.testPillBar) return;
    const items = el.testPillBar.querySelectorAll('.pill-tab-item');
    state.tests.forEach((t, idx) => {
      if (items[idx]) {
        if (t.id === state.activeTestId) {
          items[idx].classList.add('active');
          try {
            items[idx].scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
          } catch (_) {}
        } else {
          items[idx].classList.remove('active');
        }
      }
    });
  }

  function normalizeAccountName(name) {
    const clean = String(name || '')
      .replace(/\s*\([^)]*\)\s*/g, '')
      .replace(/^[✨🔥🏝️\s]+/, '')
      .trim();
    if (clean === '安安') return '安安主号';
    return clean;
  }

  function accountMatches(targetAcc, activeAcc) {
    if (!targetAcc || targetAcc === 'all' || !activeAcc || activeAcc === 'all') return true;
    return normalizeAccountName(targetAcc) === normalizeAccountName(activeAcc);
  }

  function renderAccountCapsule() {
    if (!el.accountNameBadge) return;
    const acc = normalizeAccountName(state.activeAccount);
    if (acc === '灵光') {
      el.accountNameBadge.textContent = '✨ 灵光';
    } else if (acc === '岛屿回音亭') {
      el.accountNameBadge.textContent = '🏝️ 岛屿回音亭';
    } else if (state.activeAccount === 'all') {
      el.accountNameBadge.textContent = '全部账号';
    } else {
      el.accountNameBadge.textContent = acc || state.activeAccount;
    }
  }

  function renderAccountPopover() {
    if (!el.accountList) return;
    el.accountList.innerHTML = '';
    const accounts = state.data?.accounts || ['安安主号', '微光', '灵光', '岛屿回音亭'];
    const options = [
      ...accounts.map((name) => ({
        id: name,
        label:
          name === '灵光'
            ? '✨ 灵光'
            : name === '岛屿回音亭'
              ? '🏝️ 岛屿回音亭'
              : name,
      })),
      { id: 'all', label: '全部账号' },
    ];

    options.forEach((opt) => {
      const isCurrent =
        state.activeAccount === opt.id ||
        (opt.id !== 'all' && state.activeAccount !== 'all' && normalizeAccountName(state.activeAccount) === normalizeAccountName(opt.id));
      const item = document.createElement('div');
      item.className = `account-option ${isCurrent ? 'active' : ''}`;
      item.innerHTML = `
        <span>${escapeHtml(opt.label)}</span>
        ${isCurrent ? '<span>✓</span>' : ''}
      `;
      item.addEventListener('click', async () => {
        const prevSuiteId = state.activeSuiteId;
        state.activeAccount = opt.id;
        localStorage.setItem('xhs_copy_active_account', opt.id);
        renderAccountCapsule();
        if (el.accountPopover) el.accountPopover.style.display = 'none';
        triggerHaptic(20);
        showToast(`已切换发帖账号: ${opt.id === 'all' ? '全部账号' : opt.id}`);

        const accSuites = getSuitesForMode(state.viewMode);
        if (accSuites.length === 0) {
          renderSuiteOptions();
          state.activeSuiteId = 'empty';
          state.cards = [];
          state.filteredCards = [];
          state.currentIndex = 0;
          renderCurrentCard();
          return;
        }
        const savedForAcc = loadAccountSuiteId(opt.id, state.activeTestId, state.viewMode);
        let targetId = accSuites[0].id;
        if (savedForAcc && accSuites.some((s) => s.id === savedForAcc)) {
          targetId = savedForAcc;
        } else if (prevSuiteId && accSuites.some((s) => s.id === prevSuiteId)) {
          targetId = prevSuiteId;
        }
        if (targetId !== state.activeSuiteId || !state.cards || !state.cards.length) {
          await switchSuite(targetId, false, true);
        } else {
          renderSuiteOptions();
          filterCards();
          renderCurrentCard();
        }
      });
      el.accountList.appendChild(item);
    });
  }

  function isImageSuiteItem(s) {
    if (!s) return false;
    if (s.mode === 'image') return true;
    if (s.mode === 'text') return false;
    return /图片|xhs-html|2026-12-09/.test(`${s.id || ''} ${s.title || ''} ${s.filename || ''}`);
  }

  function getSuitesForMode(mode) {
    const targetMode = mode === 'image' ? 'image' : 'text';
    return (state.suites || []).filter((s) => {
      const modeOk = targetMode === 'image' ? isImageSuiteItem(s) : !isImageSuiteItem(s);
      if (!modeOk) return false;
      return accountMatches(s.account, state.activeAccount);
    });
  }

  function isSuiteAllPublished(suite) {
    if (!suite || !suite.id) return false;
    if (Array.isArray(suite.cards) && suite.cards.length > 0) {
      return suite.cards.every((c) => {
        const rec = getPublishRecord(c.id, suite.id);
        return !!(rec && rec.published);
      });
    }
    const total = Number(suite.totalCards) || 0;
    if (total <= 0) return false;
    const prefix = `${state.activeTestId || 'all-matrix'}__${suite.id}__`;
    let count = 0;
    for (const [k, v] of Object.entries(state.publishedMap || {})) {
      if (k.startsWith(prefix) && v && v.published) count += 1;
    }
    return count >= total;
  }

  function renderSuiteOptions() {
    if (el.suiteSelect) {
      el.suiteSelect.innerHTML = '';
      const filteredSuites = getSuitesForMode(state.viewMode);
      if (!filteredSuites || filteredSuites.length === 0) {
        const opt = document.createElement('option');
        opt.value = '';
        opt.textContent = state.viewMode === 'image' ? '当前账号暂无图片版批次' : '当前账号暂无文字版批次';
        el.suiteSelect.appendChild(opt);
        el.suiteSelect.disabled = true;
      } else {
        el.suiteSelect.disabled = false;
        filteredSuites.forEach((s) => {
          const opt = document.createElement('option');
          opt.value = s.id;
          const shortDate = s.date ? s.date.slice(5) : (s.filename || s.id).slice(0, 10);
          const countText = s.totalCards != null ? ` (${s.totalCards}卡)` : '';
          const doneText = isSuiteAllPublished(s) ? ' · 已发' : '';
          opt.textContent = `${shortDate}${countText}${doneText}`;
          el.suiteSelect.appendChild(opt);
        });
        // 注意：此处严禁提前篡改 state.activeSuiteId，以免短路 switchSuite 的真实数据加载
        if (filteredSuites.some((s) => s.id === state.activeSuiteId)) {
          el.suiteSelect.value = state.activeSuiteId;
        } else {
          el.suiteSelect.value = filteredSuites[0].id;
        }
      }
    }
    // 兼容旧版套件数据同步
    if (el.dateBadge) {
      const currentSuite = state.suites.find((s) => s.id === state.activeSuiteId);
      const dateText = currentSuite?.date ? currentSuite.date.slice(5) : '11-27';
      el.dateBadge.textContent = dateText;
    }
  }

  function saveAccountSuiteId(acc, testId, viewMode, suiteId) {
    if (!suiteId || suiteId === 'empty') return;
    try {
      const map = JSON.parse(localStorage.getItem('xhs_copy_suite_map_v1') || '{}');
      const accKey = acc === 'all' ? 'all' : normalizeAccountName(acc);
      map[`${accKey}__${testId}__${viewMode}`] = suiteId;
      localStorage.setItem('xhs_copy_suite_map_v1', JSON.stringify(map));
    } catch (_) {}
  }

  function loadAccountSuiteId(acc, testId, viewMode) {
    try {
      const map = JSON.parse(localStorage.getItem('xhs_copy_suite_map_v1') || '{}');
      const accKey = acc === 'all' ? 'all' : normalizeAccountName(acc);
      return map[`${accKey}__${testId}__${viewMode}`] || '';
    } catch (_) {
      return '';
    }
  }

  function saveCurrentProgress() {
    if (!state.activeSuiteId || state.activeSuiteId === 'empty' || state.isLoadingRemote) return;
    try {
      const map = JSON.parse(localStorage.getItem('xhs_copy_progress_map_v1') || '{}');
      const key = `${state.activeTestId}__${state.viewMode}__${state.activeSuiteId}`;
      map[key] = state.currentIndex || 0;
      localStorage.setItem('xhs_copy_progress_map_v1', JSON.stringify(map));
    } catch (_) {}
  }

  function loadSavedProgress(suiteId) {
    if (!suiteId || suiteId === 'empty') return 0;
    try {
      const map = JSON.parse(localStorage.getItem('xhs_copy_progress_map_v1') || '{}');
      const key = `${state.activeTestId}__${state.viewMode}__${suiteId}`;
      const idx = parseInt(map[key], 10);
      return Number.isFinite(idx) && idx >= 0 ? idx : 0;
    } catch (_) {
      return 0;
    }
  }

  async function switchTest(testId, shouldToast = true, isInitialRestore = false) {
    const testDef = state.tests.find((t) => t.id === testId) || state.tests[0];
    state.activeTestId = testDef.id;
    updatePillTabsActive();

    // 动态同步页面标题和顶栏标题
    if (el.productName) el.productName.textContent = testDef.name;
    document.title = `${testDef.name} - 手机复制板`;

    // 仅在用户主动切换测试时重置索引与模式暂存；“仅未发”开关保持用户偏好不强行归零
    state.currentIndex = 0;
    state.modeState = {
      text: { suiteId: null, index: 0 },
      image: { suiteId: null, index: 0 },
    };
    if (el.hidePublished) el.hidePublished.checked = !!state.hidePublished;

    state.suites = [];
    state.cards = [];
    state.filteredCards = [];
    state.activeSuiteId = 'empty';

    localStorage.setItem('xhs_copy_active_test', testDef.id);

    try {
      state.isLoadingRemote = true;
      renderCurrentCard();
      const resp = await fetch(`./data/${testDef.id}/index.json?_t=${Date.now()}`, {
        cache: 'no-store',
      });
      if (resp.ok) {
        const list = await resp.json();
        if (Array.isArray(list) && list.length > 0) {
          state.suites = list.map((item) => {
            const count = item.totalCards != null ? item.totalCards : 0;
            const displayName = `${item.date ? item.date + ' ' : ''}${item.filename} (${count}卡)`;
            return {
              id: item.id || item.filename,
              filename: item.filename,
              date: item.date || '',
              title: item.title || item.filename,
              name: item.title || item.filename,
              mode: item.mode || null,
              account: item.account || '',
              displayName: displayName,
              totalCards: count,
              productName: testDef.name,
              isRemote: true,
              cards: null,
            };
          });

          const modeSuites = getSuitesForMode(state.viewMode);
          renderSuiteOptions();
          if (modeSuites.length > 0) {
            const savedForAcc = loadAccountSuiteId(state.activeAccount, testDef.id, state.viewMode);
            const savedSuiteId = savedForAcc || (isInitialRestore ? localStorage.getItem('xhs_copy_active_suite') : null);
            const targetSuite =
              savedSuiteId && modeSuites.some((s) => s.id === savedSuiteId)
                ? savedSuiteId
                : modeSuites[0].id;
            await switchSuite(targetSuite, false, true);
          } else {
            state.activeSuiteId = 'empty';
            state.cards = [];
            state.filteredCards = [];
            state.currentIndex = 0;
            renderCurrentCard();
          }
          if (shouldToast) {
            showToast(`已切换至: ${testDef.name}`);
          }
          return;
        }
      }
    } catch (err) {
      console.warn(`拉取 ${testDef.id} 文案索引失败:`, err);
    } finally {
      state.isLoadingRemote = false;
    }

    // 该测试暂无文案
    initEmptyTestState(testDef.name);
    if (shouldToast) {
      showToast(`${testDef.name}: 暂无文案`);
    }
  }

  function initEmptyTestState(testName) {
    state.suites = [];
    state.activeSuiteId = 'empty';
    state.cards = [];
    state.filteredCards = [];
    state.currentIndex = 0;

    renderSuiteOptions();
    filterCards();
    renderCurrentCard();
  }

  async function switchSuite(suiteId, shouldToast = true, restoreProgress = false) {
    if (suiteId === 'empty') {
      const testDef = state.tests.find((t) => t.id === state.activeTestId);
      initEmptyTestState(testDef ? testDef.name : '手机复制板');
      return;
    }
    const suite = state.suites.find((s) => s.id === suiteId);
    if (!suite) return;

    // 若为远程且尚未解析拉取 cards
    if (suite.isRemote && (!suite.cards || !suite.cards.length)) {
      try {
        state.isLoadingRemote = true;
        if (shouldToast) showToast(`正在加载 ${suite.filename || suite.name}...`, 1000);
        const resp = await fetch(
          `./data/${state.activeTestId}/${encodeURIComponent(suite.filename)}?_t=${Date.now()}`
        );
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status}`);
        }
        const mdText = await resp.text();
        const parsed = window.CopyBoardParse.parseCopyMd(mdText, {
          localImageMap: state.localImageMap,
          testId: state.activeTestId,
        });
        suite.cards = parsed.cards || [];
        suite.totalCards = suite.cards.length;
      } catch (err) {
        showToast(`加载文案失败: ${err && err.message ? err.message : err}`);
        return;
      } finally {
        state.isLoadingRemote = false;
      }
    }

    state.activeSuiteId = suite.id;
    state.cards = suite.cards || [];
    state.currentIndex = restoreProgress ? loadSavedProgress(suite.id) : 0;
    state.lastSelectedCardId = null;
    renderSuiteOptions();
    const testDef = state.tests.find((t) => t.id === state.activeTestId);
    if (el.productName) {
      el.productName.textContent = testDef ? testDef.name : suite.productName || '手机复制板';
    }
    localStorage.setItem('xhs_copy_active_suite', suite.id);
    saveAccountSuiteId(state.activeAccount, state.activeTestId, state.viewMode, suite.id);
    filterCards();
    renderCurrentCard();
    if (shouldToast) {
      const count = suite.cards ? suite.cards.length : 0;
      showToast(`已切换至: ${suite.title || suite.filename || suite.name} (${count}卡)`);
    }
  }

  function filterCards() {
    const { cards, activeAccount, hidePublished } = state;
    const prevCard =
      state.filteredCards && state.currentIndex >= 0
        ? state.filteredCards[state.currentIndex]
        : null;
    if (prevCard && prevCard.id) {
      state.lastSelectedCardId = prevCard.id;
    }
    const anchorCardId = (prevCard && prevCard.id) || state.lastSelectedCardId;

    state.filteredCards = (cards || []).filter((c) => {
      // 1. 按账号过滤专属卡片（未标账号的通用卡片全员可见）
      if (!accountMatches(c.account, activeAccount)) {
        return false;
      }
      // 2. 仅未发过滤：只要任意账号已发布（包括带预警的卡片），开启「仅未发」一律隐藏
      const rec = getPublishRecord(c.id);
      if (hidePublished && rec && rec.published) {
        return false;
      }
      return true;
    });

    // 若锚点卡片仍在过滤结果中（含开启仅未发归零后再次关闭的场景），精准回到该卡片
    if (anchorCardId) {
      const keepIdx = state.filteredCards.findIndex((c) => c.id === anchorCardId);
      if (keepIdx >= 0) {
        state.currentIndex = keepIdx;
        return;
      }
    }

    if (state.currentIndex >= state.filteredCards.length) {
      state.currentIndex = Math.max(0, state.filteredCards.length - 1);
    }
  }

  function resolveImageUrl(url) {
    if (!url) return '';
    if (url.startsWith('blob:') || url.startsWith('http') || url.startsWith('data:')) return url;
    if (url.startsWith('/')) return url;
    const cleanUrl = url.replace(/^\.\//, '');
    const basePath = window.location.pathname.endsWith('/')
      ? window.location.pathname
      : window.location.pathname + '/';
    return basePath + cleanUrl;
  }

  async function setViewMode(mode) {
    const prevMode = state.viewMode === 'image' ? 'image' : 'text';
    const targetMode = mode === 'image' ? 'image' : 'text';

    // 仅在真正跨模式切换时，保存离开前模式的批次与页码进度
    if (
      prevMode !== targetMode &&
      state.modeState &&
      state.modeState[prevMode] &&
      state.activeSuiteId &&
      state.activeSuiteId !== 'empty'
    ) {
      state.modeState[prevMode].suiteId = state.activeSuiteId;
      state.modeState[prevMode].index = state.currentIndex;
    }

    state.viewMode = targetMode;
    localStorage.setItem('xhs_copy_view_mode', targetMode);

    if (el.btnModeText) el.btnModeText.classList.toggle('active', targetMode === 'text');
    if (el.btnModeImage) el.btnModeImage.classList.toggle('active', targetMode === 'image');

    if (el.cardView) el.cardView.style.display = targetMode === 'text' ? '' : 'none';
    if (el.imageModeView) el.imageModeView.style.display = targetMode === 'image' ? 'block' : 'none';

    if (state.suites && state.suites.length > 0) {
      const targetSuites = getSuitesForMode(targetMode);

      if (targetSuites.length > 0) {
        const saved = (state.modeState && state.modeState[targetMode]) || {};
        const targetSuiteId = targetSuites.some((s) => s.id === saved.suiteId)
          ? saved.suiteId
          : targetSuites[0].id;
        const targetIndex = typeof saved.index === 'number' ? saved.index : 0;

        if (targetSuiteId !== state.activeSuiteId || !state.cards || state.cards.length === 0) {
          await switchSuite(targetSuiteId, false);
        } else {
          renderSuiteOptions();
        }
        if (prevMode !== targetMode) {
          state.currentIndex = Math.min(
            targetIndex,
            Math.max(0, state.filteredCards.length - 1)
          );
        }
        renderCurrentCard();
        return;
      }

      // 当前测试在该模式下暂无批次时，清空当前视图数据，绝不串用另一模式的卡片
      state.activeSuiteId = 'empty';
      state.cards = [];
      state.filteredCards = [];
      state.currentIndex = 0;
      renderSuiteOptions();
      renderCurrentCard();
      return;
    }

    if (targetMode === 'image') {
      renderImageModeView(state.filteredCards[state.currentIndex] || null);
    }
  }

  function collectCardImagesForMode(card) {
    if (!card) return [];
    const list = [];
    const seen = new Set();
    const activeSuite = (state.suites || []).find((s) => s.id === state.activeSuiteId);
    const verToken =
      (activeSuite && (activeSuite.updatedAt || activeSuite.importedAt)) ||
      window.__XHS_IMG_VER ||
      (window.__XHS_IMG_VER = String(Date.now()));
    const withVersion = (rawUrl) => {
      if (!rawUrl || typeof rawUrl !== 'string' || !rawUrl.includes('xhs-cards/')) return rawUrl;
      const sep = rawUrl.includes('?') ? '&' : '?';
      return `${rawUrl}${sep}v=${encodeURIComponent(String(verToken))}`;
    };
    const pushItem = (url, label) => {
      const finalUrl = withVersion(url);
      if (!finalUrl || typeof finalUrl !== 'string' || seen.has(finalUrl)) return;
      seen.add(finalUrl);
      list.push({ url: finalUrl, label });
    };

    if (Array.isArray(card.xhsCards) && card.xhsCards.length > 0) {
      const total = card.xhsCards.length;
      card.xhsCards.forEach((src, i) => pushItem(src, `3:4 卡片 ${i + 1}/${total}`));
      return list;
    }
    const imgUrls = Array.isArray(card.images)
      ? card.images.map((it) => (typeof it === 'string' ? it : it && it.url)).filter(Boolean)
      : [];
    const baseTestId = card.testId || state.activeTestId || 'all-matrix';
    const cardKey = `${card.code || ''} ${card.cardId || ''} ${card.id || ''} ${card.slice || ''} ${imgUrls.join(' ')}`;
    const genericXhsMatch = cardKey.match(/xhs-cards\/([A-Za-z0-9_-]+)/);
    const legacyMatch = cardKey.match(/(?:xhs-cards\/)?(female_[1-3]|emo_[1-3]|lover_[1-3]|city_[1-3]|emo_demo_1|emo_demo_2|lover_quiz_[1-6])/);
    const folder = (genericXhsMatch && genericXhsMatch[1]) || (legacyMatch && legacyMatch[1]) || '';
    if (folder) {
      const count =
        (card.cardCount && card.cardCount > 0)
          ? card.cardCount
          : folder === 'emo_demo_2'
            ? 4
            : folder.startsWith('lover_quiz_') || folder.startsWith('m3_')
              ? 5
              : 6;
      for (let i = 1; i <= count; i++) {
        const numStr = String(i).padStart(2, '0');
        pushItem(`./data/${baseTestId}/xhs-cards/${folder}/${numStr}.png`, `3:4 卡片 ${i}/${count}`);
      }
      return list;
    }
    imgUrls.forEach((src, i) => pushItem(src, `配图 ${i + 1}`));
    if (Array.isArray(card.slices)) {
      card.slices.forEach((s, i) => {
        const src = typeof s === 'string' ? s : (s && (s.url || s.src || s.path));
        pushItem(src, `切片 ${i + 1}`);
      });
    }
    if (card.sliceImage) pushItem(card.sliceImage, '结果切片');
    if (card.coverImage) pushItem(card.coverImage, '封面图');
    if (card.code && state.localImageMap && state.localImageMap[card.code]) {
      const localVal = state.localImageMap[card.code];
      if (Array.isArray(localVal)) {
        localVal.forEach((src, i) => pushItem(src, `本地图 ${i + 1}`));
      } else if (typeof localVal === 'string') {
        pushItem(localVal, '本地配图');
      }
    }
    return list;
  }

  function renderImageModeView(card) {
    if (!el.imageModeGrid) return;
    const imgTitleEl = document.getElementById('img-preview-title');
    const imgBodyEl = document.getElementById('img-preview-body');
    const imgTagsEl = document.getElementById('img-preview-tags');
    if (imgTitleEl) imgTitleEl.textContent = card ? card.title || '（无标题）' : '（当前模式下暂无卡片）';
    if (imgBodyEl) imgBodyEl.textContent = (card && card.body) || '';
    if (imgTagsEl) {
      const tagStr =
        card && Array.isArray(card.tags)
          ? card.tags.map((t) => (t.startsWith('#') ? t : `#${t}`)).join(' ')
          : (card && (card.formattedTags || card.tags)) || '';
      imgTagsEl.textContent = tagStr;
    }

    // 图片模式复制按钮：iOS 拆分为「复制正文」+「复制标签」，安卓/桌面端保留「复制正文+标签」一键合体复制
    const isIOSDevice =
      /iPhone|iPad|iPod/i.test(navigator.userAgent || '') ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const formattedTagsForImg =
      (card && card.formattedTags) ||
      (card && Array.isArray(card.tags)
        ? card.tags.map((t) => (String(t).startsWith('#') ? t : `#${t}`)).join(' ')
        : '');
    const bodyTextForImg = (card && card.body) || '';
    const mergedBodyTagsForImg = [bodyTextForImg, formattedTagsForImg].filter(Boolean).join('\n\n');

    const btnImgCopyTitleEl = document.getElementById('btn-img-copy-title');
    if (btnImgCopyTitleEl) {
      btnImgCopyTitleEl.onclick = () =>
        handlePillCopy(btnImgCopyTitleEl, (card && card.title) || '', '📋 复制标题');
    }
    const btnImgCopyBodyTagsEl = document.getElementById('btn-img-copy-body-tags');
    if (btnImgCopyBodyTagsEl) {
      btnImgCopyBodyTagsEl.style.display = isIOSDevice ? 'none' : 'inline-flex';
      btnImgCopyBodyTagsEl.onclick = () =>
        handlePillCopy(btnImgCopyBodyTagsEl, mergedBodyTagsForImg, '📋 复制正文+标签');
    }
    const btnImgCopyBodyEl = document.getElementById('btn-img-copy-body');
    if (btnImgCopyBodyEl) {
      btnImgCopyBodyEl.style.display = isIOSDevice ? 'inline-flex' : 'none';
      btnImgCopyBodyEl.onclick = () =>
        handlePillCopy(btnImgCopyBodyEl, bodyTextForImg, '📋 复制正文');
    }
    const btnImgCopyTagsEl = document.getElementById('btn-img-copy-tags');
    if (btnImgCopyTagsEl) {
      btnImgCopyTagsEl.style.display = isIOSDevice ? 'inline-flex' : 'none';
      btnImgCopyTagsEl.onclick = () =>
        handlePillCopy(btnImgCopyTagsEl, formattedTagsForImg, '🏷️ 复制标签');
    }

    // 图片模式置顶首评：仅在卡片存在置顶首评内容（如模式二/模式三）时展示并激活复制按钮
    const imgCommentText = getSuggestedComment(card);
    const btnImgCopyComment = document.getElementById('btn-img-copy-comment');
    const imgCommentWrap = document.getElementById('img-preview-comment-wrap');
    const imgCommentEl = document.getElementById('img-preview-comment');
    if (imgCommentEl) imgCommentEl.textContent = imgCommentText;
    if (imgCommentWrap) imgCommentWrap.style.display = imgCommentText ? 'block' : 'none';
    if (btnImgCopyComment) {
      btnImgCopyComment.style.display = imgCommentText ? 'flex' : 'none';
      btnImgCopyComment.onclick = () =>
        handlePillCopy(btnImgCopyComment, imgCommentText, '💬 复制首评');
    }

    const images = collectCardImagesForMode(card);
    if (el.imageModeTitle) {
      const rec = card ? getPublishRecord(card.id) : null;
      const pubSuffix = rec && rec.published ? ` · ✅ 已发(${rec.account})` : '';
      el.imageModeTitle.textContent = `共 ${images.length} 张 3:4 配图${pubSuffix}`;
    }
    if (el.btnImageModeSaveAll) {
      el.btnImageModeSaveAll.style.display = images.length > 0 ? 'inline-block' : 'none';
      el.btnImageModeSaveAll.textContent = images.length > 0 ? `⏳ 准备中 (0/${images.length})` : '📲 存相册';
    }
    if (el.btnImageModeShareAll) {
      const showAndroidShare =
        images.length > 0 &&
        /Android/i.test(navigator.userAgent || '') &&
        typeof navigator.share === 'function';
      el.btnImageModeShareAll.style.display = showAndroidShare ? 'inline-block' : 'none';
    }

    if (images.length === 0) {
      el.imageModeGrid.innerHTML =
        '<div class="image-mode-empty">当前笔记暂无关联配图。<br>你可以用 xhs-html 生成 3:4 卡片图，或在文字模式下导入本地图片。</div>';
      return;
    }

    const currentRenderSeq = ++imageModeRenderSeq;
    const TRANSPARENT_PX = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
    let initialReadyCount = 0;

    el.imageModeGrid.innerHTML = images
      .map((item, idx) => {
        const resolvedUrl = resolveImageUrl(item.url);
        const safeUrl = escapeHtml(resolvedUrl);
        const safeLabel = escapeHtml(item.label || `第 ${idx + 1} 张`);
        const fileName = `${(card && card.code) || 'xhs'}_p${idx + 1}.png`;
        const cachedFile = readyImageFileMap.get(`${resolvedUrl}::${fileName}`);
        const imgSrc = cachedFile ? getImageObjectUrl(resolvedUrl, fileName, cachedFile) : TRANSPARENT_PX;
        if (cachedFile) initialReadyCount++;
        return `
          <div class="image-mode-card">
            <div class="image-mode-card-top">
              <span class="image-mode-badge">${idx + 1} / ${images.length}</span>
              <span>${safeLabel}</span>
            </div>
            <div class="image-mode-img-wrap">
              <img src="${imgSrc}" data-idx="${idx}" data-src="${safeUrl}" alt="${safeLabel}">
            </div>
            <div class="image-mode-card-foot">
              <span class="image-mode-tip">💡 长按或点右侧存相册</span>
              <button type="button" class="btn-save-single-img" data-url="${safeUrl}" data-filename="${escapeHtml(fileName)}">📲 存到此图</button>
            </div>
          </div>
        `;
      })
      .join('');

    el.imageModeGrid.querySelectorAll('.btn-save-single-img').forEach((btn) => {
      btn.addEventListener('click', () => {
        const url = btn.getAttribute('data-url');
        const filename = btn.getAttribute('data-filename') || 'xhs_card.png';
        if (!url) return;
        shareSliceToAlbum(resolveImageUrl(url), filename);
      });
    });

    // 统一由限流并发队列单次拉取并复用 Blob ObjectURL 渲染 <img>，消除双倍抢带宽并实时更新按钮进度
    if (images.length > 0) {
      if (initialReadyCount === images.length) {
        if (el.btnImageModeSaveAll) {
          el.btnImageModeSaveAll.textContent = isMobileDevice()
            ? `📲 存相册 (${images.length}张)`
            : `⬇️ 下载全部 (${images.length}张)`;
        }
      } else {
        if (el.btnImageModeSaveAll) {
          el.btnImageModeSaveAll.textContent = `⏳ 准备中 (${initialReadyCount}/${images.length})`;
        }
        const preloadItems = images.map((item, idx) => ({
          url: resolveImageUrl(item.url),
          filename: `${(card && card.code) || 'xhs'}_p${idx + 1}.png`,
        }));
        preloadImageFiles(preloadItems, {
          concurrency: 3,
          onProgress: (doneCount, totalCount, idx, file) => {
            if (currentRenderSeq !== imageModeRenderSeq || !el.imageModeGrid || state.viewMode !== 'image') {
              return;
            }
            const imgEl = el.imageModeGrid.querySelector(`img[data-idx="${idx}"]`);
            if (imgEl) {
              const targetItem = preloadItems[idx];
              if (file) {
                imgEl.src = getImageObjectUrl(targetItem.url, targetItem.filename, file);
              } else if (imgEl.getAttribute('data-src')) {
                imgEl.src = imgEl.getAttribute('data-src');
              }
            }
            if (el.btnImageModeSaveAll) {
              if (doneCount < totalCount) {
                el.btnImageModeSaveAll.textContent = `⏳ 准备中 (${doneCount}/${totalCount})`;
              } else {
                el.btnImageModeSaveAll.textContent = isMobileDevice()
                  ? `📲 存相册 (${images.length}张)`
                  : `⬇️ 下载全部 (${images.length}张)`;
              }
            }
          },
        });
      }
    }
  }

  function renderCurrentCard() {
    const { filteredCards, currentIndex, activeAccount } = state;
    updateBloggerHeader();
    saveCurrentProgress();

    if (!filteredCards || filteredCards.length === 0) {
      const testDef = state.tests.find((t) => t.id === state.activeTestId);
      const testName = testDef ? testDef.name : '该测试';
      const isRemoteEmpty =
        !state.suites || state.suites.length === 0 || state.activeSuiteId === 'empty';

      if (el.cssCoverPreview) el.cssCoverPreview.innerHTML = '';
      el.previewCover.textContent = isRemoteEmpty ? '（暂无文案）' : '';
      el.previewTitle.textContent = isRemoteEmpty ? '（暂无文案）' : '';
      el.previewBody.textContent = isRemoteEmpty ? '（暂无文案）' : '';
      el.previewTags.textContent = '';
      if (el.previewComment) el.previewComment.textContent = '';
      if (el.previewCommentWrap) el.previewCommentWrap.style.display = 'none';
      if (el.btnCopyComment) el.btnCopyComment.style.display = 'none';
      if (el.sliceDots) el.sliceDots.style.display = 'none';

      el.sliceGallery.innerHTML = isRemoteEmpty
        ? '<div style="padding: 32px 16px; text-align: center; color: #94a3b8; font-size: 14px;">暂无切片</div>'
        : '<div style="padding: 24px; text-align: center; color: #94a3b8;">暂无切片。导入文案后可再点「导入切片」匹配图片文件名</div>';
      el.progressIndicator.textContent = '00 / 00';
      el.badgeCode.textContent = '--';
      // 无卡片空状态同步重置挂车横幅与状态胶囊
      renderCartBannerAndBadges(null);
      el.btnPrev.disabled = true;
      el.btnNext.disabled = true;
      if (el.btnDockPrev) el.btnDockPrev.disabled = true;
      if (el.btnDockNext) el.btnDockNext.disabled = true;
      el.conflictBanner.style.display = 'none';
      el.publishedStamp.style.display = 'none';
      el.btnTogglePublish.disabled = true;
      el.btnPublishText.textContent = '暂无卡片';
      if (state.viewMode === 'image') {
        renderImageModeView(null);
      }
      return;
    }

    el.btnTogglePublish.disabled = false;
    const card = filteredCards[currentIndex];
    if (state.viewMode === 'image') {
      renderImageModeView(card);
    }

    const isFirst = currentIndex === 0;
    const isLast = currentIndex === filteredCards.length - 1;
    el.btnPrev.disabled = isFirst;
    el.btnNext.disabled = isLast;
    if (el.btnDockPrev) el.btnDockPrev.disabled = isFirst;
    if (el.btnDockNext) el.btnDockNext.disabled = isLast;
    el.progressIndicator.textContent = `${String(currentIndex + 1).padStart(2, '0')} / ${String(
      filteredCards.length
    ).padStart(2, '0')}`;

    el.badgeCode.textContent = card.resultCode || 'r1';
    renderCartBannerAndBadges(card);

    if (el.cssCoverPreview) {
      el.cssCoverPreview.innerHTML = renderCoverCssPreview(card.cover, card);
    }

    const rec = getPublishRecord(card.id);
    if (rec && rec.published) {
      el.publishedStamp.style.display = 'block';
      el.stampAccount.textContent = rec.account || '矩阵号';
      el.cardView.classList.add('is-published');
      el.btnTogglePublish.classList.add('is-marked');
      el.btnPublishText.textContent = '✓ 取消已发';
      if (activeAccount !== 'all' && normalizeAccountName(rec.account) !== normalizeAccountName(activeAccount)) {
        el.conflictBanner.style.display = 'flex';
        el.conflictText.textContent = `⚠️ 预警：该卡片已于 ${formatDate(
          rec.publishedAt
        )} 由【${rec.account}】发布`;
      } else {
        el.conflictBanner.style.display = 'none';
      }
    } else {
      el.publishedStamp.style.display = 'none';
      el.cardView.classList.remove('is-published');
      el.conflictBanner.style.display = 'none';
      el.btnTogglePublish.classList.remove('is-marked');
      const targetAcc =
        activeAccount === 'all' ? state.data?.accounts?.[0] || '灵光' : activeAccount;
      el.btnPublishText.textContent = `✅ 标记已发`;
    }

    el.sliceGallery.innerHTML = '';
    const sideActionsEl = document.getElementById('gallery-side-actions');
    const btnSaveCurSlice = document.getElementById('btn-save-current-slice');
    const btnRecropCurSlice = document.getElementById('btn-recrop-current-slice');
    const validImages = Array.isArray(card.images) ? card.images : [];
    const gallerySliceRefs = [];

    function syncSideActionsForSlice(idx) {
      const target = gallerySliceRefs[idx] || gallerySliceRefs[0];
      if (!target) {
        if (sideActionsEl) sideActionsEl.style.display = 'none';
        return;
      }
      if (sideActionsEl) sideActionsEl.style.display = 'flex';
      if (btnSaveCurSlice) {
        btnSaveCurSlice.textContent = isMobileDevice() ? '📲 存到相册' : '📥 下载此图';
        btnSaveCurSlice.onclick = async () => {
          const url = target.origInfo
            ? await getCroppedSliceUrl(target.origInfo.url, null, null, null, card)
            : (target.imgEl.src || target.resolvedUrl);
          shareSliceToAlbum(url, target.filename);
        };
      }
      if (btnRecropCurSlice) {
        if (target.origInfo) {
          btnRecropCurSlice.style.display = 'flex';
          btnRecropCurSlice.onclick = () => openCropModal(card, target.img, target.imgEl);
        } else {
          btnRecropCurSlice.style.display = 'none';
        }
      }
    }

    if (validImages.length > 0) {
      renderCarouselDots(validImages.length, 0);

      validImages.forEach((img, idx) => {
        const item = document.createElement('div');
        item.className = 'gallery-card';

        const label = document.createElement('span');
        label.className = 'gallery-label';
        label.textContent = img.label || `P${idx + 1}`;

        const resolvedUrl = resolveImageUrl(img.url);
        const resolvedFallbackUrl = img.fallbackUrl ? resolveImageUrl(img.fallbackUrl) : '';
        const filename = img.filename || `${card.id}_slice.png`;

        const imgEl = document.createElement('img');
        imgEl.className = 'gallery-img';
        imgEl.src = resolvedUrl;
        imgEl.alt = img.label || '切片';
        imgEl.loading = 'lazy';

        const origInfo = getOriginalImageInfo(card, img);

        // 默认 100% 自动按 3:4 黄金画幅及避开二维码安全锚点加载切片展示
        if (origInfo) {
          getCroppedSliceUrl(origInfo.url, null, null, null, card).then((customUrl) => {
            if (customUrl && customUrl !== origInfo.url && imgEl.isConnected) {
              imgEl.src = customUrl;
            }
          });
        }

        let triedFallback = false;
        imgEl.addEventListener('error', () => {
          // 双规则兜底：规则1（slice字段）找不到时，自动尝试规则2（{cardId}_slice.png）
          if (!triedFallback && resolvedFallbackUrl && imgEl.src !== resolvedFallbackUrl) {
            triedFallback = true;
            console.warn(
              `[CopyBoard] 主切片未找到 (${img.filename})，自动回退备用规则 (${img.rule2}): ${resolvedFallbackUrl}`
            );
            imgEl.src = resolvedFallbackUrl;
            return;
          }
          item.innerHTML = getSliceFallbackHtml(card);
        });
        imgEl.addEventListener('click', async () => {
          const targetUrl = origInfo
            ? await getCroppedSliceUrl(origInfo.url, null, null, null, card)
            : (imgEl.src || resolvedUrl);
          openLightbox(targetUrl, filename);
        });

        // 后台预加载文字模式切片（含裁剪后结果）
        (async () => {
          const targetUrl = origInfo
            ? await getCroppedSliceUrl(origInfo.url, null, null, null, card)
            : resolvedUrl;
          await prepareImageFile(targetUrl, filename);
        })();

        gallerySliceRefs.push({ img, imgEl, origInfo, resolvedUrl, filename });
        item.appendChild(label);
        item.appendChild(imgEl);
        el.sliceGallery.appendChild(item);
      });
      syncSideActionsForSlice(0);
      el.sliceGallery.onscroll = () => {
        const activeIdx = Math.round(el.sliceGallery.scrollLeft / 172);
        syncSideActionsForSlice(activeIdx);
      };
    } else {
      if (sideActionsEl) sideActionsEl.style.display = 'none';
      if (el.sliceDots) el.sliceDots.style.display = 'none';
      el.sliceGallery.innerHTML = getSliceFallbackHtml(card);
    }

    // 字段文案渲染
    const coverText = card.cover?.text || (card.cover?.lines || []).join('\n') || '';
    const commentText = getSuggestedComment(card);

    el.previewCover.textContent = coverText;
    el.previewTitle.textContent = card.title || '';
    el.previewBody.textContent = card.body || '';

    // 话题标签渲染为小红书官方话题蓝气泡
    if (el.previewTags) {
      el.previewTags.innerHTML = '';
      const tagsList =
        card.tags && card.tags.length > 0
          ? card.tags
          : card.formattedTags
          ? card.formattedTags.split(/\s+/).filter(Boolean)
          : [];
      tagsList.forEach((tag) => {
        const chip = document.createElement('span');
        chip.className = 'tag-chip';
        chip.textContent = tag.startsWith('#') ? tag : `#${tag}`;
        el.previewTags.appendChild(chip);
      });
    }

    if (el.previewComment) el.previewComment.textContent = commentText;
    if (el.previewCommentWrap) {
      el.previewCommentWrap.style.display = commentText ? 'block' : 'none';
    }

    // 复制文案拼接：小红书贴文规范，正文与标签空一行，标签以空格分隔
    const bodyText = card.body || '';
    const formattedTags =
      card.formattedTags ||
      (card.tags || []).map((t) => (t.startsWith('#') ? t : `#${t}`)).join(' ');
    const mergedBodyTags = [bodyText, formattedTags].filter(Boolean).join('\n\n');

    // 独立轻按复制胶囊事件
    if (el.btnCopyCover) {
      el.btnCopyCover.onclick = () => handlePillCopy(el.btnCopyCover, coverText, '🎨 封面');
    }
    if (el.btnCopyTitle) {
      el.btnCopyTitle.onclick = () => handlePillCopy(el.btnCopyTitle, card.title || '', '📌 标题');
    }

    // 一键双合复制（正文+标签）与独立提取按钮
    if (el.btnCopyBodyTags) {
      el.btnCopyBodyTags.onclick = () =>
        handlePillCopy(el.btnCopyBodyTags, mergedBodyTags, '📝 正文+标签');
    }
    if (el.btnCopyBodyOnly) {
      el.btnCopyBodyOnly.onclick = () =>
        handlePillCopy(el.btnCopyBodyOnly, bodyText, '仅正文');
    }
    if (el.btnCopyTagsOnly) {
      el.btnCopyTagsOnly.onclick = () =>
        handlePillCopy(el.btnCopyTagsOnly, formattedTags, '仅标签');
    }
    if (el.btnCopyBody && el.btnCopyBody !== el.btnCopyBodyOnly) {
      el.btnCopyBody.onclick = () =>
        handlePillCopy(el.btnCopyBody, bodyText, '复制正文');
    }
    if (el.btnCopyTags && el.btnCopyTags !== el.btnCopyTagsOnly) {
      el.btnCopyTags.onclick = () =>
        handlePillCopy(el.btnCopyTags, formattedTags, '复制标签');
    }
    if (el.btnCopyComment) {
      el.btnCopyComment.style.display = commentText ? 'flex' : 'none';
      el.btnCopyComment.onclick = () =>
        handlePillCopy(el.btnCopyComment, commentText, '💬 首评');
    }
  }

  // ====== 手机相册直存引擎（预加载 File + iOS/Android 系统分享菜单） ======
  const readyImageFileMap = new Map();
  const imageObjectUrlMap = new Map();
  const pendingImagePromises = new Map();
  let imageModeRenderSeq = 0;

  function isMobileDevice() {
    return /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
  }

  function getImageObjectUrl(url, filename, file) {
    const cacheKey = `${url}::${filename}`;
    if (imageObjectUrlMap.has(cacheKey)) {
      return imageObjectUrlMap.get(cacheKey);
    }
    const objUrl = URL.createObjectURL(file);
    imageObjectUrlMap.set(cacheKey, objUrl);
    return objUrl;
  }

  function trimImageCacheIfNeeded() {
    if (readyImageFileMap.size <= 40) return;
    const keys = Array.from(readyImageFileMap.keys());
    for (let i = 0; i < keys.length - 30; i++) {
      const k = keys[i];
      readyImageFileMap.delete(k);
      if (imageObjectUrlMap.has(k)) {
        URL.revokeObjectURL(imageObjectUrlMap.get(k));
        imageObjectUrlMap.delete(k);
      }
    }
  }

  async function prepareImageFile(url, filename) {
    if (!url) return null;
    const cacheKey = `${url}::${filename}`;
    if (readyImageFileMap.has(cacheKey)) {
      return readyImageFileMap.get(cacheKey);
    }
    if (pendingImagePromises.has(cacheKey)) {
      return pendingImagePromises.get(cacheKey);
    }
    const promise = (async () => {
      try {
        const resp = await fetch(url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        const blob = await resp.blob();
        if (typeof File === 'undefined') return null;
        const file = new File([blob], filename || 'xhs_card.png', {
          type: blob.type || 'image/png',
        });
        readyImageFileMap.set(cacheKey, file);
        trimImageCacheIfNeeded();
        return file;
      } catch (err) {
        console.warn('预加载图片失败:', url, err);
        return null;
      } finally {
        pendingImagePromises.delete(cacheKey);
      }
    })();
    pendingImagePromises.set(cacheKey, promise);
    return promise;
  }

  // 限流并发池预加载图片，避免 HTTP/1.1 下同域名连接排队阻塞，支持逐张进度回调
  async function preloadImageFiles(items, options) {
    if (!Array.isArray(items) || !items.length) return [];
    const opts = options || {};
    const concurrency = Math.max(1, Math.min(opts.concurrency || 3, items.length));
    const onProgress = typeof opts.onProgress === 'function' ? opts.onProgress : null;
    const results = new Array(items.length).fill(null);
    let nextIndex = 0;
    let doneCount = 0;

    async function worker() {
      while (nextIndex < items.length) {
        const idx = nextIndex++;
        const item = items[idx];
        const file = await prepareImageFile(item.url, item.filename);
        results[idx] = file;
        doneCount++;
        if (onProgress) {
          onProgress(doneCount, items.length, idx, file);
        }
      }
    }

    const workers = [];
    for (let i = 0; i < concurrency; i++) {
      workers.push(worker());
    }
    await Promise.all(workers);
    return results;
  }

  function openLightbox(url, filename) {
    if (!el.lightboxModal || !el.lightboxImg) return;
    const fname = filename || 'xhs_slice.png';
    currentLightbox = { url, filename: fname };
    el.lightboxImg.src = url;
    el.lightboxModal.style.display = 'flex';
    prepareImageFile(url, fname);
  }

  function closeLightbox() {
    if (!el.lightboxModal) return;
    el.lightboxModal.style.display = 'none';
  }

  function formatExifDate(date) {
    const d = date instanceof Date ? date : new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}:${pad(d.getMonth() + 1)}:${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  // 构造标准 JEITA EXIF APP1 二进制头（Big-Endian），写入 DateTime / DateTimeOriginal / DateTimeDigitized
  function injectJpegExifDateTime(jpegBuffer, date) {
    const src = new Uint8Array(jpegBuffer);
    if (src.length < 4 || src[0] !== 0xff || src[1] !== 0xd8) {
      return new Blob([src], { type: 'image/jpeg' });
    }
    const dtStr = formatExifDate(date);
    const app1 = new Uint8Array(118);
    const view = new DataView(app1.buffer);
    app1[0] = 0xff;
    app1[1] = 0xe1;
    view.setUint16(2, 116, false);
    app1[4] = 0x45; app1[5] = 0x78; app1[6] = 0x69; app1[7] = 0x66; app1[8] = 0x00; app1[9] = 0x00;

    const tiffStart = 10;
    app1[tiffStart] = 0x4d; app1[tiffStart + 1] = 0x4d; // MM Big-Endian
    view.setUint16(tiffStart + 2, 0x002a, false);
    view.setUint32(tiffStart + 4, 8, false);

    // IFD0 at offset 8
    const ifd0 = tiffStart + 8;
    view.setUint16(ifd0, 2, false);
    view.setUint16(ifd0 + 2, 0x0132, false); // DateTime
    view.setUint16(ifd0 + 4, 2, false);
    view.setUint32(ifd0 + 6, 20, false);
    view.setUint32(ifd0 + 10, 38, false);

    view.setUint16(ifd0 + 14, 0x8769, false); // ExifIFDPointer
    view.setUint16(ifd0 + 16, 4, false);
    view.setUint32(ifd0 + 18, 1, false);
    view.setUint32(ifd0 + 22, 58, false);
    view.setUint32(ifd0 + 26, 0, false);

    for (let i = 0; i < 19; i++) {
      app1[tiffStart + 38 + i] = dtStr.charCodeAt(i);
    }
    app1[tiffStart + 57] = 0;

    // ExifIFD at offset 58
    const exifIfd = tiffStart + 58;
    view.setUint16(exifIfd, 2, false);
    view.setUint16(exifIfd + 2, 0x9003, false); // DateTimeOriginal
    view.setUint16(exifIfd + 4, 2, false);
    view.setUint32(exifIfd + 6, 20, false);
    view.setUint32(exifIfd + 10, 88, false);

    view.setUint16(exifIfd + 14, 0x9004, false); // DateTimeDigitized
    view.setUint16(exifIfd + 16, 2, false);
    view.setUint32(exifIfd + 18, 20, false);
    view.setUint32(exifIfd + 22, 88, false);
    view.setUint32(exifIfd + 26, 0, false);

    for (let i = 0; i < 19; i++) {
      app1[tiffStart + 88 + i] = dtStr.charCodeAt(i);
    }
    app1[tiffStart + 107] = 0;

    // 跳过原图可能自带的 APP1 段，把新 APP1 插在 SOI (FF D8) 后
    let pos = 2;
    while (pos + 4 <= src.length && src[pos] === 0xff && src[pos + 1] === 0xe1) {
      const segLen = (src[pos + 2] << 8) | src[pos + 3];
      if (segLen < 2) break;
      pos += 2 + segLen;
    }
    return new Blob([src.slice(0, 2), app1, src.slice(pos)], { type: 'image/jpeg' });
  }

  async function convertBlobToExifJpeg(blob, exifDate) {
    if (!blob) return null;
    try {
      const objUrl = URL.createObjectURL(blob);
      const img = await new Promise((resolve, reject) => {
        const elImg = new Image();
        elImg.onload = () => resolve(elImg);
        elImg.onerror = reject;
        elImg.src = objUrl;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);
      URL.revokeObjectURL(objUrl);

      const jpegBlob = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.95)
      );
      if (!jpegBlob) return blob;
      const buf = await jpegBlob.arrayBuffer();
      return injectJpegExifDateTime(buf, exifDate);
    } catch (_) {
      return blob;
    }
  }

  async function downloadImageBlob(url, filename, prebuiltBlob) {
    if (!url && !prebuiltBlob) return;
    try {
      const fname = filename || 'xhs_slice.png';
      // 优先复用传入的已加工 Blob 或内存缓存 File，消除批量下载时的网络耗时竞速
      let blob = prebuiltBlob || readyImageFileMap.get(`${url}::${fname}`) || null;
      if (!blob) {
        showToast('正在准备下载图片...', 1000);
        const resp = await fetch(url);
        if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
        blob = await resp.blob();
      }
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
      triggerHaptic(20);
      showToast(`已开始下载: ${fname}`);
    } catch (err) {
      const msg = String((err && err.message) || err || '');
      if (/HTTP\s*404/i.test(msg)) {
        showToast('该卡片暂无图片 (404)', 2600);
        return;
      }
      showToast(`下载失败: ${msg || '网络异常'}`, 2800);
    }
  }

  // 生成苹果系统分享（转发小红书）所需的「标题 + 正文」文本（标签改由独立复制粘贴触发小红书染蓝）
  function getShareCopyPayload() {
    const card =
      state.filteredCards && state.currentIndex >= 0
        ? state.filteredCards[state.currentIndex]
        : null;
    if (!card) return { title: '', text: '' };
    const title = (card.title || '').trim();
    const bodyText = (card.body || '').trim();
    // 小红书 iOS 分享扩展会 trim 末尾纯空白，放一个极简占位点保留正文下方空行便于粘贴标签
    const baseText = [title, bodyText].filter(Boolean).join('\n\n');
    const text = baseText ? `${baseText}\n\n.` : '';
    return { title, text };
  }

  function trySyncShareFiles(files, titleText, shareText) {
    if (!files || !files.length || !navigator.share || !navigator.canShare) {
      return null;
    }
    try {
      const payload = {
        files,
        title: titleText || '保存到相册',
        ...(shareText ? { text: shareText } : {}),
      };
      if (!navigator.canShare(payload)) {
        if (!navigator.canShare({ files })) return null;
        return navigator.share({ files, title: titleText || '保存到相册' });
      }
      return navigator.share(payload);
    } catch (err) {
      return null;
    }
  }

  async function downloadItemsSequentially(items, toastText) {
    showToast(toastText || `正在下载 ${items.length} 张图片...`, 1800);
    for (let i = 0; i < items.length; i++) {
      await downloadImageBlob(items[i].url, items[i].filename, items[i].blob || null);
      if (i < items.length - 1) {
        await new Promise((r) => setTimeout(r, 350));
      }
    }
  }

  async function saveItemsToAlbumOrDownload(items) {
    if (!items || !items.length) return;
    const ua = navigator.userAgent || '';
    const isMobile = isMobileDevice();
    const isAndroid = /Android/i.test(ua);
    const isWeChat = /MicroMessenger/i.test(ua);

    // 1. 手机端处理
    if (isMobile) {
      if (isWeChat) {
        showToast('微信内不支持一键存相册，请长按图片保存，或用浏览器打开', 3500);
        return;
      }

      // 安卓端：转高清 JPG 并写入递减 2 秒 EXIF 拍摄时间（P1 最新，总跨度仅数秒防跨笔记交叉），再倒序(末张->首张)落盘
      if (isAndroid) {
        showToast(`正在为 ${items.length} 张图写入排序时间，请稍候...`, 2000);
        const loadedFiles = await preloadImageFiles(items);
        const baseTimeMs = Date.now();
        const jpgItems = [];
        for (let i = 0; i < items.length; i++) {
          const origItem = items[i];
          const srcBlob =
            loadedFiles[i] ||
            readyImageFileMap.get(`${origItem.url}::${origItem.filename}`) ||
            null;
          const exifDate = new Date(baseTimeMs - i * 2000);
          let finalBlob = null;
          let finalName = origItem.filename || `xhs_p${i + 1}.jpg`;
          if (srcBlob) {
            finalBlob = await convertBlobToExifJpeg(srcBlob, exifDate);
            finalName = finalName.replace(/\.png$/i, '.jpg');
          }
          jpgItems.push({
            url: origItem.url,
            filename: finalName,
            blob: finalBlob,
          });
        }
        const reversedItems = jpgItems.slice().reverse();
        await downloadItemsSequentially(
          reversedItems,
          `正在按顺序保存 ${jpgItems.length} 张图片，请留意相册/下载通知`
        );
        return;
      }

      // iOS 端：优先同步从内存缓存中取 File，0 延迟呼出系统分享菜单（避开 Safari 手势超时）
      const shareCopy = getShareCopyPayload();
      const syncFiles = items.map((it) => readyImageFileMap.get(`${it.url}::${it.filename}`)).filter(Boolean);
      if (syncFiles.length === items.length) {
        const sharePromise = trySyncShareFiles(
          syncFiles,
          shareCopy.title || (items.length > 1 ? `存储 ${syncFiles.length} 张图片` : items[0].filename),
          shareCopy.text
        );
        if (sharePromise) {
          showToast(`请在弹窗中点击「存储 ${syncFiles.length > 1 ? syncFiles.length + ' 张' : ''}图像」`, 2800);
          try {
            await sharePromise;
            triggerHaptic(30);
            return;
          } catch (err) {
            if (err && (err.name === 'AbortError' || String(err.message || '').toLowerCase().includes('cancel'))) {
              return;
            }
            if (err && err.name === 'NotAllowedError') {
              showToast('✅ 图片已缓存，请再点一次按钮即可弹出存相册菜单', 2800);
              return;
            }
            console.warn('Share failed:', err);
          }
        }
      }

      // 尚未缓存完成时先拉取并缓存，尝试呼出；若超出手势窗口绝不悄悄下载，提示再点一次
      showToast(`正在准备 ${items.length} 张相册图片，请稍候...`, 1800);
      const loadedFiles = (await preloadImageFiles(items)).filter(Boolean);
      if (!loadedFiles.length) {
        showToast('图片加载失败，请长按图片手动保存或检查网络', 3000);
        return;
      }
      const retryPromise = trySyncShareFiles(
        loadedFiles,
        shareCopy.title || (items.length > 1 ? `存储 ${loadedFiles.length} 张图片` : items[0].filename),
        shareCopy.text
      );
      if (retryPromise) {
        try {
          showToast(`请在弹窗中点击「存储 ${loadedFiles.length > 1 ? loadedFiles.length + ' 张' : ''}图像」`, 2800);
          await retryPromise;
          triggerHaptic(30);
          return;
        } catch (err) {
          if (err && (err.name === 'AbortError' || String(err.message || '').toLowerCase().includes('cancel'))) {
            return;
          }
          // iOS Safari 异步 fetch 后手势过期：不回退文件下载，提示用户轻点一次即可瞬弹
          showToast('✅ 图片已就绪，请再点一次「存相册」即可保存', 3000);
          return;
        }
      }

      // 确实不支持文件分享的手机浏览器，不悄悄下载误导用户，提醒长按保存
      showToast('当前浏览器不支持系统存相册菜单，请用 Safari 打开或长按图片保存', 3500);
      return;
    }

    // 2. 电脑端：直接循环触发文件下载
    await downloadItemsSequentially(items);
  }

  function shareSliceToAlbum(url, filename) {
    if (!url) return;
    return saveItemsToAlbumOrDownload([{ url, filename: filename || 'xhs_slice.png' }]);
  }

  async function shareAllCurrentImagesToXhs() {
    const { filteredCards, currentIndex } = state;
    if (!filteredCards || !filteredCards[currentIndex]) return;
    const card = filteredCards[currentIndex];
    const modeImages = collectCardImagesForMode(card);
    if (!modeImages.length) {
      showToast('当前卡片没有可分享的图片');
      return;
    }
    const items = modeImages.map((item, i) => ({
      url: resolveImageUrl(item.url),
      filename: `${card.code || card.id || 'xhs'}_p${i + 1}.png`,
    }));

    // 优先同步从内存缓存取出有序 File[]，确保 0 延迟触发系统分享（不被手势拦截）
    const syncFiles = items.map((it) => readyImageFileMap.get(`${it.url}::${it.filename}`)).filter(Boolean);
    if (syncFiles.length === items.length) {
      const shareCopy = getShareCopyPayload();
      const sharePromise = trySyncShareFiles(syncFiles, card.title || `分享 ${syncFiles.length} 张配图`, shareCopy.text);
      if (sharePromise) {
        showToast('请在分享面板中选择「小红书」或「图库」', 2800);
        try {
          await sharePromise;
          triggerHaptic(30);
          return;
        } catch (err) {
          if (err && (err.name === 'AbortError' || String(err.message || '').toLowerCase().includes('cancel'))) {
            return;
          }
          if (err && err.name === 'NotAllowedError') {
            showToast('✅ 图片已缓存，请再点一次「分享发帖」即可弹出', 2800);
            return;
          }
          showToast(`当前浏览器不支持多图分享: ${err && err.message ? err.message : ''}`, 3000);
          return;
        }
      }
      showToast('当前浏览器不支持多图分享，请点右侧「存相册」', 3000);
      return;
    }

    showToast(`正在准备 ${items.length} 张配图...`, 1800);
    const loadedFiles = (await preloadImageFiles(items)).filter(Boolean);
    if (!loadedFiles.length) {
      showToast('图片尚未生成或加载失败，无法分享', 2800);
      return;
    }
    const shareCopyRetry = getShareCopyPayload();
    const retryPromise = trySyncShareFiles(loadedFiles, card.title || `分享 ${loadedFiles.length} 张配图`, shareCopyRetry.text);
    if (retryPromise) {
      try {
        await retryPromise;
        triggerHaptic(30);
      } catch (err) {
        if (err && (err.name === 'AbortError' || String(err.message || '').toLowerCase().includes('cancel'))) {
          return;
        }
        showToast('✅ 图片已就绪，请再点一次「分享发帖」即可直传', 2800);
      }
    } else {
      showToast('当前浏览器不支持多图分享，请点右侧「存相册」', 3000);
    }
  }

  async function downloadAllCurrentImages() {
    const { filteredCards, currentIndex } = state;
    if (!filteredCards || !filteredCards[currentIndex]) return;
    const card = filteredCards[currentIndex];
    if (state.viewMode === 'image') {
      const modeImages = collectCardImagesForMode(card);
      if (!modeImages.length) {
        showToast('当前卡片没有可保存的图片');
        return;
      }
      const items = modeImages.map((item, i) => ({
        url: resolveImageUrl(item.url),
        filename: `${card.code || card.id || 'xhs'}_p${i + 1}.png`,
      }));
      return saveItemsToAlbumOrDownload(items);
    }
    const images = (card.images || []).filter((img) => img.url);
    if (!images.length) {
      showToast('当前卡片没有可保存的图片');
      return;
    }
    const items = [];
    for (let i = 0; i < images.length; i++) {
      const img = images[i];
      const origInfo = getOriginalImageInfo(card, img);
      const targetUrl = origInfo
        ? await getCroppedSliceUrl(origInfo.url, null, null, null, card)
        : resolveImageUrl(img.url);
      items.push({
        url: targetUrl,
        filename: img.filename || `${card.id}_p${i + 1}.png`,
      });
    }
    return saveItemsToAlbumOrDownload(items);
  }

  // ====== 切片重裁模块 (大女主觉醒测试专属) ======
  const cropState = {
    active: false,
    card: null,
    imgData: null,
    targetImgEl: null,
    origInfo: null,
    imgObj: null,
    naturalW: 1074,
    naturalH: 6288,
    cropH: 2096,
    maxOffset: 4192,
    currentOffset: 1048,
    defaultOffset: 1048,
    isDragging: false,
    dragStartY: 0,
    dragStartOffset: 0,
  };

  function setCropOffset(offset) {
    if (!cropState.imgObj) return;
    cropState.currentOffset = Math.max(0, Math.min(cropState.maxOffset, Math.round(offset)));
    syncCropUI();
  }

  function syncCropUI() {
    if (!cropState.imgObj) return;
    if (el.cropOffsetText) el.cropOffsetText.textContent = String(cropState.currentOffset);
    if (el.cropRangeText) el.cropRangeText.textContent = `(范围: 0 ~ ${cropState.maxOffset} px · 底部二维码已隔离)`;
    if (el.cropSlider) el.cropSlider.value = String(cropState.currentOffset);

    // 视口与裁剪框尺寸匹配
    if (el.cropViewport && el.cropBox) {
      const vpHeight = el.cropViewport.clientHeight || 280;
      const scale = vpHeight / cropState.naturalH;
      const boxHeight = Math.max(20, Math.round(cropState.cropH * scale));
      const boxTop = Math.round(cropState.currentOffset * scale);
      el.cropBox.style.height = `${boxHeight}px`;
      el.cropBox.style.top = `${boxTop}px`;
    }

    // 实时 Canvas 预览
    renderCropPreview();
  }

  function renderCropPreview() {
    if (!cropState.imgObj || !el.cropPreviewCanvas) return;
    const canvas = el.cropPreviewCanvas;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      cropState.imgObj,
      0, cropState.currentOffset, cropState.naturalW, cropState.cropH,
      0, 0, canvas.width, canvas.height
    );
  }

  function openCropModal(card, imgData, imgEl) {
    const origInfo = getOriginalImageInfo(card, imgData);
    if (!origInfo) {
      showToast('未找到该卡对应的原图全景');
      return;
    }
    cropState.active = true;
    cropState.card = card;
    cropState.imgData = imgData;
    cropState.targetImgEl = imgEl;
    cropState.origInfo = origInfo;

    if (el.cropModalSub) {
      el.cropModalSub.textContent = `${card.resultCode || 'r1'} · ${card.resultName || ''} (${origInfo.filename})`;
    }

    if (el.cropOriginalImg) {
      el.cropOriginalImg.src = origInfo.url;
    }

    showToast('正在加载原图全图...', 800);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cropState.imgObj = img;
      cropState.naturalW = img.naturalWidth || 1074;
      cropState.naturalH = img.naturalHeight || 6288;
      // 小红书 3:4 黄金画幅适配：高 = 宽 * 4 / 3
      const idealH = Math.round(cropState.naturalW * (4 / 3));
      cropState.cropH = Math.min(cropState.naturalH, idealH);

      // 二维码物理安全隔离线：底部保留至少 900px（或 16% 高度），100% 杜绝截入引流二维码
      const qrSafetyBuffer = getQrSafetyBuffer(cropState.naturalH);
      cropState.maxOffset = Math.max(0, cropState.naturalH - cropState.cropH - qrSafetyBuffer);
      cropState.defaultOffset = getDefaultSafeCropOffset(card, cropState.naturalW, cropState.naturalH, cropState.cropH);

      const saved = getSavedCropOffset(card);
      cropState.currentOffset = (saved !== null)
        ? Math.max(0, Math.min(cropState.maxOffset, saved))
        : cropState.defaultOffset;

      if (el.cropSlider) {
        el.cropSlider.min = '0';
        el.cropSlider.max = String(cropState.maxOffset);
        el.cropSlider.value = String(cropState.currentOffset);
      }

      if (el.cropRangeText) {
        el.cropRangeText.textContent = `(范围: 0 ~ ${cropState.maxOffset} px · 底部二维码已隔离)`;
      }

      if (el.cropPreviewCanvas) {
        el.cropPreviewCanvas.width = 600;
        el.cropPreviewCanvas.height = Math.round(600 * (cropState.cropH / cropState.naturalW)) || 800;
      }

      if (el.cropModal) el.cropModal.style.display = 'flex';
      requestAnimationFrame(() => {
        syncCropUI();
      });
    };
    img.onerror = () => {
      showToast('加载原图失败，请检查网络或服务器文件');
    };
    img.src = origInfo.url;
  }

  function closeCropModal() {
    cropState.active = false;
    cropState.imgObj = null;
    if (el.cropModal) el.cropModal.style.display = 'none';
  }

  async function confirmRecrop() {
    if (!cropState.imgObj || !cropState.card) {
      closeCropModal();
      return;
    }
    try {
      showToast('正在按原图分辨率裁切...', 1000);
      const outCanvas = document.createElement('canvas');
      outCanvas.width = cropState.naturalW;
      outCanvas.height = cropState.cropH;
      const ctx = outCanvas.getContext('2d');
      ctx.drawImage(
        cropState.imgObj,
        0, cropState.currentOffset, cropState.naturalW, cropState.cropH,
        0, 0, cropState.naturalW, cropState.cropH
      );

      outCanvas.toBlob((blob) => {
        if (!blob) {
          showToast('生成裁剪图片失败');
          return;
        }
        const filename = cropState.imgData?.filename || `${cropState.card.id}_slice.png`;
        const blobUrl = URL.createObjectURL(blob);

        // 存入内存缓存
        const cacheKey = `${cropState.origInfo.url}_${cropState.currentOffset}_${cropState.cropH}`;
        croppedBlobCache[cacheKey] = blobUrl;

        // 保存位置到 localStorage
        saveCropOffset(cropState.card, cropState.currentOffset);

        // 更新当前页面画廊该切片展示
        if (cropState.targetImgEl) {
          cropState.targetImgEl.src = blobUrl;
        }

        // 自动触发原生下载
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);

        triggerHaptic(30);
        showToast(`已重裁并下载: ${filename}`);
        closeCropModal();
      }, 'image/png');
    } catch (err) {
      showToast(`裁图失败: ${err.message || err}`);
    }
  }

  async function shareRecropToAlbum() {
    if (!cropState.imgObj || !cropState.card) {
      closeCropModal();
      return;
    }
    try {
      showToast('正在按原图分辨率裁切...', 1000);
      const outCanvas = document.createElement('canvas');
      outCanvas.width = cropState.naturalW;
      outCanvas.height = cropState.cropH;
      const ctx = outCanvas.getContext('2d');
      ctx.drawImage(
        cropState.imgObj,
        0, cropState.currentOffset, cropState.naturalW, cropState.cropH,
        0, 0, cropState.naturalW, cropState.cropH
      );

      outCanvas.toBlob(async (blob) => {
        if (!blob) {
          showToast('生成裁剪图片失败');
          return;
        }
        const filename = cropState.imgData?.filename || `${cropState.card.id}_slice.png`;
        const blobUrl = URL.createObjectURL(blob);

        // 存入内存缓存
        const cacheKey = `${cropState.origInfo.url}_${cropState.currentOffset}_${cropState.cropH}`;
        croppedBlobCache[cacheKey] = blobUrl;

        // 保存位置到 localStorage
        saveCropOffset(cropState.card, cropState.currentOffset);

        // 更新当前页面画廊该切片展示
        if (cropState.targetImgEl) {
          cropState.targetImgEl.src = blobUrl;
        }

        // 先关弹窗，再调分享
        closeCropModal();

        // 调起分享或回退下载
        await shareOrFallbackDownload(blob, filename, blobUrl);
      }, 'image/png');
    } catch (err) {
      showToast(`裁图失败: ${err.message || err}`);
    }
  }

  function initCropInteraction() {
    if (!el.cropViewport) return;

    if (el.cropSlider) {
      el.cropSlider.addEventListener('input', () => {
        setCropOffset(parseInt(el.cropSlider.value, 10));
      });
    }

    if (el.btnCropStepUp50) {
      el.btnCropStepUp50.addEventListener('click', (e) => {
        e.preventDefault();
        setCropOffset(cropState.currentOffset - 50);
      });
    }
    if (el.btnCropStepUp10) {
      el.btnCropStepUp10.addEventListener('click', (e) => {
        e.preventDefault();
        setCropOffset(cropState.currentOffset - 10);
      });
    }
    if (el.btnCropStepDown10) {
      el.btnCropStepDown10.addEventListener('click', (e) => {
        e.preventDefault();
        setCropOffset(cropState.currentOffset + 10);
      });
    }
    if (el.btnCropStepDown50) {
      el.btnCropStepDown50.addEventListener('click', (e) => {
        e.preventDefault();
        setCropOffset(cropState.currentOffset + 50);
      });
    }
    if (el.btnCropReset) {
      el.btnCropReset.addEventListener('click', (e) => {
        e.preventDefault();
        setCropOffset(cropState.defaultOffset);
      });
    }

    // Pointer Events（手指 Touch 与 鼠标 Drag）
    el.cropViewport.addEventListener('pointerdown', (e) => {
      if (!cropState.imgObj) return;
      cropState.isDragging = true;
      cropState.dragStartY = e.clientY;
      cropState.dragStartOffset = cropState.currentOffset;
      try {
        el.cropViewport.setPointerCapture(e.pointerId);
      } catch (_) {}
    });

    el.cropViewport.addEventListener('pointermove', (e) => {
      if (!cropState.isDragging || !cropState.imgObj) return;
      const deltaYScreen = e.clientY - cropState.dragStartY;
      const vpHeight = el.cropViewport.clientHeight || 280;
      const scale = vpHeight / cropState.naturalH;
      const deltaYReal = deltaYScreen / scale;
      setCropOffset(Math.round(cropState.dragStartOffset + deltaYReal));
    });

    const stopDrag = (e) => {
      if (cropState.isDragging) {
        cropState.isDragging = false;
        try {
          if (e && e.pointerId != null) el.cropViewport.releasePointerCapture(e.pointerId);
        } catch (_) {}
      }
    };
    el.cropViewport.addEventListener('pointerup', stopDrag);
    el.cropViewport.addEventListener('pointercancel', stopDrag);

    if (el.btnCropCloseX) el.btnCropCloseX.addEventListener('click', closeCropModal);
    if (el.btnCropCancel) el.btnCropCancel.addEventListener('click', closeCropModal);
    if (el.btnCropConfirm) el.btnCropConfirm.addEventListener('click', confirmRecrop);
    if (el.btnCropShare) el.btnCropShare.addEventListener('click', shareRecropToAlbum);

    if (el.cropModal) {
      el.cropModal.addEventListener('click', (e) => {
        if (e.target === el.cropModal) closeCropModal();
      });
    }
  }

  function refreshCardImagesFromLocalMap() {
    state.suites.forEach((suite) => {
      (suite.cards || []).forEach((card) => {
        if (!window.CopyBoardParse) return;
        card.images = window.CopyBoardParse.buildImages(
          card.id,
          card.slice,
          state.localImageMap,
          state.activeTestId,
          card.testName
        );
      });
    });
    const suite = state.suites.find((s) => s.id === state.activeSuiteId);
    if (suite) state.cards = suite.cards || [];
    filterCards();
    renderCurrentCard();
  }

  function parseClientMd(mdText, fileName) {
    if (!window.CopyBoardParse || typeof window.CopyBoardParse.parseCopyMd !== 'function') {
      showToast('解析器未加载');
      return;
    }
    try {
      const result = window.CopyBoardParse.parseCopyMd(mdText, {
        localImageMap: state.localImageMap,
        testId: state.activeTestId,
      });
      if (result.errors && result.errors.length && (!result.cards || !result.cards.length)) {
        showToast(result.errors[0]);
        return;
      }
      if (!result.cards.length) {
        showToast('未在文件中识别到标准卡片格式 (```text ... ```)');
        return;
      }

      const testDef = state.tests.find((t) => t.id === state.activeTestId);
      const testName = testDef ? testDef.name : '本地导入';
      const cleanName = fileName ? fileName.replace(/\.md$/i, '') : '本地导入文案';
      const newSuiteId = 'imported_' + Date.now().toString(36);
      const newSuite = {
        id: newSuiteId,
        filename: fileName || 'local.md',
        name: `📂 ${cleanName}`,
        displayName: `[本地导入] ${fileName || cleanName} (${result.cards.length}卡)`,
        category: '本地导入',
        productName: testName,
        totalCards: result.cards.length,
        isRemote: false,
        cards: result.cards,
      };
      state.suites = state.suites.filter((s) => s.id !== 'empty');
      state.suites.unshift(newSuite);
      renderSuiteOptions();
      switchSuite(newSuiteId, false);
      showToast(`成功载入【${cleanName}】共 ${result.cards.length} 张卡片`);
    } catch (err) {
      showToast('解析 MD 失败: ' + (err && err.message ? err.message : err));
    }
  }

  function handleImageFiles(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    let added = 0;
    files.forEach((file) => {
      const name = file.name;
      const url = URL.createObjectURL(file);
      state.localImageMap[name] = url;
      added += 1;
    });
    refreshCardImagesFromLocalMap();
    showToast(`已导入 ${added} 张切片图（当前测试: ${state.activeTestId}）`);
  }

  function togglePublishStatus() {
    const { filteredCards, currentIndex, activeAccount } = state;
    if (!filteredCards || !filteredCards[currentIndex]) return;
    const card = filteredCards[currentIndex];
    const key = getRecordKey(card.id);
    const rec = getPublishRecord(card.id);

    let syncPayload;
    if (rec && rec.published) {
      delete state.publishedMap[key];
      localStorage.setItem('xhs_copy_records_v1', JSON.stringify(state.publishedMap));
      triggerHaptic(20);
      showToast('已撤销发布标记');
      syncPayload = { key, published: false };
    } else {
      const targetAcc =
        activeAccount === 'all' ? state.data?.accounts?.[0] || '灵光' : activeAccount;
      const newRecord = {
        published: true,
        account: targetAcc,
        publishedAt: new Date().toISOString(),
      };
      state.publishedMap[key] = newRecord;
      localStorage.setItem('xhs_copy_records_v1', JSON.stringify(state.publishedMap));
      triggerHaptic(40);
      showToast(`已标记为 [${targetAcc}] 发布`);
      syncPayload = { key, ...newRecord };
    }
    renderSuiteOptions();
    filterCards();
    renderCurrentCard();

    // 异步同步已发状态到服务端，确保跨电脑/手机登录实时可见
    pushPublishToServer(syncPayload);
  }

  /**
   * 将单条已发/撤销状态同步至服务端持久化
   */
  async function pushPublishToServer(payload) {
    try {
      const resp = await fetch('/copy-api/published', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      if (data && data.ok && data.records && typeof data.records === 'object') {
        state.publishedMap = data.records;
        localStorage.setItem('xhs_copy_records_v1', JSON.stringify(state.publishedMap));
      }
    } catch (_) {
      showToast('⚠️ 仅本地保存，同步服务端失败');
    }
  }

  let _syncingPublished = false;

  /**
   * 从服务端拉取最新已发记录并刷新界面；首次上线时自动迁移本地已有记录
   */
  async function syncPublishedFromServer() {
    if (_syncingPublished) return;
    _syncingPublished = true;
    try {
      const resp = await fetch(`/copy-api/published?t=${Date.now()}`, { cache: 'no-store' });
      if (!resp.ok) return;
      const data = await resp.json();
      if (!data || !data.ok || !data.records || typeof data.records !== 'object') return;

      const serverKeys = Object.keys(data.records);
      const localKeys = Object.keys(state.publishedMap || {});
      const migratedFlag = localStorage.getItem('xhs_copy_records_migrated_v1');

      if (serverKeys.length === 0 && localKeys.length > 0 && !migratedFlag) {
        // 首次上线服务端为空时，把当前设备本地已发记录一次性迁移到服务端
        const mergeResp = await fetch('/copy-api/published', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mergeRecords: state.publishedMap }),
        });
        if (mergeResp.ok) {
          const mergeData = await mergeResp.json();
          if (mergeData && mergeData.ok && mergeData.records) {
            state.publishedMap = mergeData.records;
            localStorage.setItem('xhs_copy_records_v1', JSON.stringify(state.publishedMap));
            localStorage.setItem('xhs_copy_records_migrated_v1', '1');
          }
        }
      } else {
        state.publishedMap = data.records;
        localStorage.setItem('xhs_copy_records_v1', JSON.stringify(state.publishedMap));
        localStorage.setItem('xhs_copy_records_migrated_v1', '1');
      }

      if (state.suites && state.suites.length > 0) {
        renderSuiteOptions();
        filterCards();
        renderCurrentCard();
      }
    } catch (_) {
      // 网络异常时静默保留本地缓存兜底
    } finally {
      _syncingPublished = false;
    }
  }

  function getPackedCopyText(card) {
    if (!card) return '';
    const parts = [];
    const coverText = card.cover?.text || (card.cover?.lines || []).join('\n');
    if (coverText) {
      parts.push(`【封面大字】\n${coverText.trim()}\n`);
    }
    if (card.title) {
      parts.push(`【标题】\n${card.title.trim()}\n`);
    }
    if (card.body) {
      parts.push(`【正文】\n${card.body.trim()}\n`);
    }
    const tags =
      card.formattedTags ||
      (card.tags || []).map((t) => (t.startsWith('#') ? t : `#${t}`)).join(' ');
    if (tags) {
      parts.push(`【话题标签】\n${tags.trim()}\n`);
    }
    const comment = getSuggestedComment(card);
    if (comment) {
      parts.push(`【置顶首评】\n${comment.trim()}`);
    }
    return parts.join('\n');
  }

  async function packAndLaunchXHS() {
    const { filteredCards, currentIndex } = state;
    if (!filteredCards || !filteredCards[currentIndex]) {
      showToast('暂无卡片文案');
      return;
    }
    const card = filteredCards[currentIndex];
    const packedText = getPackedCopyText(card);

    await copyToClipboard(packedText, null, '全套文案');
    triggerHaptic(40);
    showToast('🚀 全套文案已打包复制！正在打开小红书...', 2000);
    setTimeout(() => {
      launchXhsApp();
    }, 400);
  }

  function launchXhsApp() {
    triggerHaptic(30);
    const ua = navigator.userAgent || '';
    const isWeChat = /MicroMessenger/i.test(ua);
    if (isWeChat) {
      if (el.wechatModal) el.wechatModal.style.display = 'flex';
      return;
    }
    const schemes = ['xhsdiscover://', 'xhs://'];
    let idx = 0;
    function tryNext() {
      if (idx >= schemes.length) {
        showToast('请直接手动在手机桌面打开小红书 App');
        return;
      }
      const s = schemes[idx++];
      window.location.href = s;
      setTimeout(tryNext, 600);
    }
    tryNext();
  }

  function setupGestures() {
    if (!el.cardView) return;
    let touchStartX = 0;
    let touchStartY = 0;
    let touchEndX = 0;
    let touchEndY = 0;

    el.cardView.addEventListener(
      'touchstart',
      (e) => {
        if (!e.touches || !e.touches[0]) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      },
      { passive: true }
    );

    el.cardView.addEventListener(
      'touchend',
      (e) => {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        touchEndX = e.changedTouches[0].clientX;
        touchEndY = e.changedTouches[0].clientY;
        handleSwipe();
      },
      { passive: true }
    );

    function handleSwipe() {
      const deltaX = touchEndX - touchStartX;
      const deltaY = touchEndY - touchStartY;
      if (Math.abs(deltaX) > 60 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) {
        if (deltaX < 0) {
          if (state.currentIndex < state.filteredCards.length - 1) {
            state.currentIndex++;
            renderCurrentCard();
            triggerHaptic(15);
          }
        } else {
          if (state.currentIndex > 0) {
            state.currentIndex--;
            renderCurrentCard();
            triggerHaptic(15);
          }
        }
      }
    }

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        if (state.currentIndex < state.filteredCards.length - 1) {
          state.currentIndex++;
          renderCurrentCard();
        }
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        if (state.currentIndex > 0) {
          state.currentIndex--;
          renderCurrentCard();
        }
      }
    });
  }

  function initAppView() {
    if (!appViewBound) {
      renderPillTabs();
      renderAccountCapsule();
      renderAccountPopover();

      if (el.accountCapsule) {
        el.accountCapsule.addEventListener('click', (e) => {
          e.stopPropagation();
          if (!el.accountPopover) return;
          const isShow = el.accountPopover.style.display === 'block';
          el.accountPopover.style.display = isShow ? 'none' : 'block';
          if (!isShow) renderAccountPopover();
        });
      }

      document.addEventListener('click', (e) => {
        if (el.accountPopover && el.accountPopover.style.display === 'block') {
          if (!el.accountPopover.contains(e.target) && !el.accountCapsule.contains(e.target)) {
            el.accountPopover.style.display = 'none';
          }
        }
      });

      el.hidePublished.checked = state.hidePublished;
      el.hidePublished.addEventListener('change', (e) => {
        state.hidePublished = e.target.checked;
        localStorage.setItem('xhs_copy_hide_published', String(state.hidePublished));
        filterCards();
        renderCurrentCard();
      });
      el.btnPrev.addEventListener('click', () => {
        if (state.currentIndex > 0) {
          state.currentIndex--;
          renderCurrentCard();
        }
      });
      el.btnNext.addEventListener('click', () => {
        if (state.currentIndex < state.filteredCards.length - 1) {
          state.currentIndex++;
          renderCurrentCard();
        }
      });
      if (el.btnDockPrev) {
        el.btnDockPrev.addEventListener('click', () => {
          if (state.currentIndex > 0) {
            state.currentIndex--;
            renderCurrentCard();
            triggerHaptic(15);
          }
        });
      }
      if (el.btnDockNext) {
        el.btnDockNext.addEventListener('click', () => {
          if (state.currentIndex < state.filteredCards.length - 1) {
            state.currentIndex++;
            renderCurrentCard();
            triggerHaptic(15);
          }
        });
      }
      if (el.btnPackAndLaunch) {
        el.btnPackAndLaunch.addEventListener('click', packAndLaunchXHS);
      }
      el.btnTogglePublish.addEventListener('click', togglePublishStatus);
      if (el.btnResetCache) {
        el.btnResetCache.addEventListener('click', resetAllCaches);
      }
      if (el.btnSaveAllSlices) {
        el.btnSaveAllSlices.addEventListener('click', downloadAllCurrentImages);
      }
      if (el.btnModeText) {
        el.btnModeText.addEventListener('click', () => setViewMode('text'));
      }
      if (el.btnModeImage) {
        el.btnModeImage.addEventListener('click', () => setViewMode('image'));
      }
      if (el.btnImageModeSaveAll) {
        el.btnImageModeSaveAll.addEventListener('click', downloadAllCurrentImages);
      }
      if (el.btnImageModeShareAll) {
        el.btnImageModeShareAll.addEventListener('click', shareAllCurrentImagesToXhs);
      }
      setViewMode(state.viewMode);
      if (el.btnLightboxDownload) {
        el.btnLightboxDownload.addEventListener('click', (e) => {
          e.stopPropagation();
          shareSliceToAlbum(currentLightbox.url, currentLightbox.filename);
        });
      }
      el.lightboxModal.addEventListener('click', closeLightbox);
      if (el.suiteSelect) {
        el.suiteSelect.addEventListener('change', (e) => {
          const targetId = e.target.value;
          if (targetId) {
            switchSuite(targetId, true);
          }
        });
      }
      if (el.mdFileInput) {
        el.mdFileInput.addEventListener('change', (e) => {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = (evt) => {
            if (typeof evt.target.result === 'string') {
              parseClientMd(evt.target.result, file.name);
            }
          };
          reader.onerror = () => showToast('读取所选文件失败');
          reader.readAsText(file, 'UTF-8');
          e.target.value = '';
        });
      }
      if (el.imgFileInput) {
        el.imgFileInput.addEventListener('change', (e) => {
          handleImageFiles(e.target.files);
          e.target.value = '';
        });
      }
      el.btnCloseWechat.addEventListener('click', () => {
        el.wechatModal.style.display = 'none';
      });
      if (el.sliceGallery) {
        el.sliceGallery.addEventListener(
          'scroll',
          () => {
            const scrollLeft = el.sliceGallery.scrollLeft;
            const cardWidth = 160 + 12;
            const activeIndex = Math.round(scrollLeft / cardWidth);
            updateCarouselActiveDot(activeIndex);
          },
          { passive: true }
        );
      }
      setupGestures();
      initCropInteraction();
      // 切回页面时静默刷新服务端已发记录
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          syncPublishedFromServer();
        }
      });
      appViewBound = true;
    }

    initStorageMigration();
    const savedTest = localStorage.getItem('xhs_copy_active_test');
    const initialTestId =
      savedTest && state.tests.some((t) => t.id === savedTest) ? savedTest : 'all-matrix';
    switchTest(initialTestId, false, true);
  }

  function main() {
    initStorageMigration();
    try {
      state.publishedMap = JSON.parse(localStorage.getItem('xhs_copy_records_v1') || '{}');
      const validAccounts = ['安安主号', '微光', '灵光', '岛屿回音亭', 'all'];
      const rawAcc = localStorage.getItem('xhs_copy_active_account');
      const normAcc = rawAcc === 'all' ? 'all' : normalizeAccountName(rawAcc);
      state.activeAccount = validAccounts.includes(normAcc) ? normAcc : '微光';
      state.hidePublished = localStorage.getItem('xhs_copy_hide_published') === 'true';
    } catch (_) {
      state.publishedMap = {};
    }

    state.data = window.__HUB_DATA__ || {
      productName: '手机复制板',
      accounts: ['安安主号', '微光', '灵光', '岛屿回音亭'],
      activeSuiteId: 'empty',
      suites: [],
      cards: [],
    };
    state.cards = state.data.cards || [];

    initAppView();
    // 启动后立即从服务端同步最新已发记录
    syncPublishedFromServer();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', main);
  } else {
    main();
  }
})();
