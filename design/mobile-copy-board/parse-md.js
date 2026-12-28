/**
 * 手机复制板 · 发帖文案 MD 最小解析器
 * 逻辑对齐 design/xhs-draft-console/lib/md/parse.ts（仅保留展示/复制所需字段）
 */
(function (global) {
  'use strict';

  var FENCE_RE = /```text\r?\n([\s\S]*?)```/g;

  function parseMetaLine(inner) {
    var fields = {};
    String(inner || '')
      .split(/[｜|]/)
      .forEach(function (part) {
        var i = part.indexOf('=');
        if (i <= 0) return;
        fields[part.slice(0, i).trim()] = part.slice(i + 1).trim();
      });
    return fields;
  }

  function parseTextBlock(body) {
    var lines = String(body || '')
      .replace(/\r\n/g, '\n')
      .split('\n');
    var coverLines = [];
    var title = '';
    var bodyLines = [];
    var tags = [];
    var mode = 'pre';

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].replace(/\s+$/, '');
      var t = line.replace(/^\s+/, '').replace(/\s+$/, '');
      if (t.indexOf('[封面]') === 0) {
        mode = 'cover';
        var rest = t.slice('[封面]'.length).replace(/^\s+/, '');
        if (rest) coverLines.push(rest);
        continue;
      }
      if (t.indexOf('[标题]') === 0) {
        mode = 'body';
        title = t.slice('[标题]'.length).replace(/^\s+/, '');
        continue;
      }
      if (mode === 'cover') {
        if (!t) {
          mode = 'afterCover';
          continue;
        }
        coverLines.push(t);
        continue;
      }
      if (mode === 'body' || mode === 'afterCover') {
        if (/^#[^\s#]/.test(t) || /^#\S/.test(t)) {
          var found = t.match(/#[^\s#]+/g) || [];
          tags = found.map(function (x) {
            return x.replace(/^#/, '');
          });
          continue;
        }
        if (t) bodyLines.push(t);
        mode = 'body';
      }
    }

    return {
      coverLines: coverLines,
      title: title,
      body: bodyLines.join('\n'),
      tags: tags,
    };
  }

  function formatTags(tags) {
    return (tags || [])
      .map(function (t) {
        return t.indexOf('#') === 0 ? t : '#' + t;
      })
      .join(' ');
  }

  function getTestSliceDir(testId, cardId, testName) {
    var tId = (testId || '').toLowerCase();
    var cId = (cardId || '').toLowerCase();
    var tName = (testName || '').toLowerCase();

    if (tId && tId !== 'all-matrix') {
      return './data/' + tId + '/slices/';
    }
    // all-matrix 跨测智能寻址路由
    if (cId.indexOf('emo') !== -1 || tName.indexOf('情绪') !== -1) {
      return './data/emo/slices/';
    }
    if (cId.indexOf('city') !== -1 || tName.indexOf('城市') !== -1) {
      return './data/city/slices/';
    }
    if (cId.indexOf('destiny') !== -1 || cId.indexOf('lover') !== -1 || tName.indexOf('恋人') !== -1) {
      return './data/destiny-lover/slices/';
    }
    if (cId.indexOf('species') !== -1 || tName.indexOf('物种') !== -1) {
      return './data/love-species/slices/';
    }
    return './data/family-origin/slices/';
  }

  function buildImages(cardId, sliceName, localImageMap, testId, testName) {
    var images = [];
    var map = localImageMap || {};
    var coverKey = cardId + '_p1.png';
    var sliceBaseUrl = getTestSliceDir(testId, cardId, testName);

    var rule1 = (sliceName || '').trim();
    var rule2 = cardId ? (cardId.trim() + '_slice.png') : '';
    var primaryKey = rule1 || rule2;
    var fallbackKey = (rule2 && rule2 !== primaryKey) ? rule2 : '';

    if (map[coverKey] || map[cardId + '_cover.png']) {
      images.push({
        type: 'cover',
        label: 'P1 封面图',
        filename: coverKey,
        url: map[coverKey] || map[cardId + '_cover.png'],
      });
    }

    if (map[primaryKey]) {
      images.push({
        type: 'slice',
        label: '切片图',
        filename: primaryKey,
        rule1: rule1,
        rule2: rule2,
        url: map[primaryKey],
        fallbackUrl: '',
      });
    } else if (map[fallbackKey]) {
      images.push({
        type: 'slice',
        label: '切片图',
        filename: fallbackKey,
        rule1: rule1,
        rule2: rule2,
        url: map[fallbackKey],
        fallbackUrl: '',
      });
    } else if (primaryKey) {
      images.push({
        type: 'slice',
        label: '切片图',
        filename: primaryKey,
        rule1: rule1,
        rule2: rule2,
        url: sliceBaseUrl + primaryKey,
        fallbackUrl: fallbackKey ? (sliceBaseUrl + fallbackKey) : (sliceBaseUrl + primaryKey),
      });
    }

    if (images.length === 0 && map[coverKey]) {
      images.push({
        type: 'cover',
        label: 'P1 封面图',
        filename: coverKey,
        url: map[coverKey],
      });
    }

    return images;
  }

  function parseDocAccount(mdText) {
    var m = String(mdText || '').match(/(?:^|\r?\n)>\s*\*\*账号\*\*[：:]\s*([^\r\n`]+)/);
    return m ? m[1].trim() : '';
  }

  /**
   * @param {string} mdText
   * @param {{ localImageMap?: Record<string,string>, testId?: string }} [opts]
   * @returns {{ cards: Array, errors: string[] }}
   */
  function parseCopyMd(mdText, opts) {
    var errors = [];
    var cards = [];
    var localImageMap = (opts && opts.localImageMap) || {};
    var testId = (opts && opts.testId) || 'all-matrix';
    var docAccount = parseDocAccount(mdText);
    var index = 0;
    var m;
    FENCE_RE.lastIndex = 0;

    while ((m = FENCE_RE.exec(mdText))) {
      index += 1;
      var fenceEnd = m.index + m[0].length;
      var block = parseTextBlock(m[1]);
      var rest = mdText.slice(fenceEnd);
      var nextFenceIdx = rest.indexOf('```text');
      var afterBlock = nextFenceIdx >= 0 ? rest.slice(0, nextFenceIdx) : rest;
      var metaMatch = afterBlock.match(/^\r?\n(`([^`]+)`)\s*(?:\r?\n|$)/);
      var fields = metaMatch ? parseMetaLine(metaMatch[2]) : {};
      var commentMatch = afterBlock.match(/(?:^|\r?\n)(?:>\s*)?(?:\*\*)?置顶首评(?:\*\*)?[：:]\s*(.+)/);
      var comment = commentMatch
        ? commentMatch[1].trim().replace(/^`+|`+$/g, '').trim()
        : '';

      var cardId = fields.cardId || 'card_' + index;
      var sliceName = fields['切片'] || '';
      var goods = fields['商品'] || '';
      var resultName = fields['结果'] || '';
      // 提取双轨制“轨”与“打法”字段，优先拼接为展示模式
      var track = fields['轨'] || '';
      var playMethod = fields['打法'] || '';
      var mode = playMethod
        ? (track ? (track + ' · ' + playMethod) : playMethod)
        : (fields['模式'] || '模式一');
      var account = fields['账号'] || docAccount || '';
      var status = fields['状态'] || '';
      var testName = fields['测试'] || '';
      // 计算挂车状态：仅保留两态 none（拉流或不挂车）、attach（挂车转化）
      var isNoCart =
        track === '拉流' ||
        !goods ||
        goods === '未标注商品' ||
        /^(?:无|不挂车|无\(拉流|待上架|禁挂车)/.test(goods);
      var cartStatus = isNoCart ? 'none' : 'attach';
      var countRaw = fields['页数'] || fields['张数'] || fields['cardCount'] || '';
      if (!countRaw) {
        var extraMetaMatch = rest.slice(0, 500).match(/(?:^|\n)元数据[：:][^\n]*(?:页数|张数)[=＝](\d+)/);
        if (extraMetaMatch) countRaw = extraMetaMatch[1];
      }
      var cardCount = parseInt(countRaw, 10) || 0;

      var xhsCards = null;
      var rawSlice = String(sliceName || '').trim();
      var sliceFolderMatch = rawSlice.match(/xhs-cards\/([A-Za-z0-9_-]+)/);
      if (!sliceFolderMatch && rawSlice) {
        // 兜底无 xhs-cards/ 前缀写法（如 wg1228_01/01.png），排除 cards/、slices/ 等历史目录
        var fallbackMatch = rawSlice.match(/^([A-Za-z0-9_-]+)\//);
        if (fallbackMatch && !/^(?:cards|slices)$/i.test(fallbackMatch[1])) {
          sliceFolderMatch = fallbackMatch;
        }
      }
      // 若漏写页数但切片已指向具体文件夹下图片（如 wg1228_01/01.png），默认按 1 页兜底
      var effectiveCount = cardCount > 0 ? cardCount : (sliceFolderMatch && /\.(?:png|jpg|jpeg|webp)$/i.test(rawSlice) ? 1 : 0);
      if (sliceFolderMatch && effectiveCount > 0) {
        xhsCards = [];
        for (var ci = 1; ci <= effectiveCount; ci++) {
          var numStr = ci < 10 ? '0' + ci : String(ci);
          xhsCards.push('./data/' + testId + '/xhs-cards/' + sliceFolderMatch[1] + '/' + numStr + '.png');
        }
      } else if (rawSlice && /\//.test(rawSlice) && !/^(?:cards|slices)\//i.test(rawSlice) && typeof console !== 'undefined' && console.warn) {
        console.warn('[parse-md] 切片路径解析失败，请检查格式:', { cardId: cardId, slice: rawSlice, cardCount: cardCount });
      }

      var resultCode = 'r' + index;
      var codeMatch = String(cardId).match(/(?:^|[_-])(r\d+)/i);
      if (codeMatch) resultCode = codeMatch[1].toLowerCase();

      cards.push({
        id: cardId,
        cardId: cardId,
        index: index,
        testId: testId,
        resultCode: resultCode,
        resultName: resultName || '自测画像',
        testName: testName,
        account: account,
        mode: mode,
        track: track,
        playMethod: playMethod,
        goods: goods || '未标注商品',
        isNoCart: isNoCart,
        cartStatus: cartStatus,
        rawFields: fields,
        status: status,
        slice: sliceName,
        cardCount: cardCount,
        xhsCards: xhsCards,
        cover: {
          text: block.coverLines.join('\n'),
          lines: block.coverLines,
        },
        title: block.title || '',
        body: block.body || '',
        tags: block.tags || [],
        formattedTags: formatTags(block.tags || []),
        comment: comment,
        images: buildImages(cardId, sliceName, localImageMap, testId, testName),
      });
    }

    if (!cards.length) {
      errors.push('未找到任何 ```text 卡块');
    }

    return { cards: cards, errors: errors };
  }

  global.CopyBoardParse = {
    parseCopyMd: parseCopyMd,
    parseMetaLine: parseMetaLine,
    parseTextBlock: parseTextBlock,
    formatTags: formatTags,
    buildImages: buildImages,
    getTestSliceDir: getTestSliceDir,
  };
})(typeof window !== 'undefined' ? window : globalThis);
