(function (global) {
  'use strict';

  var state = {
    currentIdx: 0,
    answers: [],
    lastResult: null
  };

  function $(id) {
    return document.getElementById(id);
  }

  function switchView(viewId) {
    var views = document.querySelectorAll('.view');
    for (var i = 0; i < views.length; i++) {
      views[i].classList.remove('active');
    }
    $(viewId).classList.add('active');
    window.scrollTo(0, 0);
  }

  function startQuiz() {
    state.currentIdx = 0;
    state.answers = [];
    switchView('view-quiz');
    renderQuestion();
  }

  function renderQuestion() {
    var questions = global.EMO_DATA.questions;
    var q = questions[state.currentIdx];
    var total = questions.length;
    $('quiz-progress-text').textContent = (state.currentIdx + 1) + ' / ' + total;
    $('quiz-progress-bar').style.width = Math.round(((state.currentIdx + 1) / total) * 100) + '%';
    // 兼容 data.js 的 q.text 字段与 q.title
    $('question-title').textContent = (state.currentIdx + 1) + '. ' + (q.text || q.title || '');
    $('btn-prev-q').disabled = state.currentIdx === 0;

    var list = $('options-list');
    list.innerHTML = '';
    var chosen = state.answers[state.currentIdx];

    for (var i = 0; i < q.options.length; i++) {
      (function (opt) {
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'option-btn' + (chosen === opt.id ? ' selected' : '');
        btn.textContent = opt.text;
        btn.onclick = function () {
          state.answers[state.currentIdx] = opt.id;
          if (state.currentIdx + 1 < total) {
            state.currentIdx += 1;
            renderQuestion();
          } else {
            finishQuiz();
          }
        };
        list.appendChild(btn);
      })(q.options[i]);
    }
  }

  function finishQuiz() {
    var res = global.calculateEmo(state.answers);
    state.lastResult = res;
    var p = res.profile;

    $('res-title').textContent = p.title;
    $('res-quote').textContent = p.quote || '';

    // 兼容 p.tags 为逗号分隔字符串或数组
    var tagList = typeof p.tags === 'string'
      ? p.tags.split(',').map(function (t) { return t.trim(); }).filter(Boolean)
      : (p.tags || []);
    var tagsHtml = '';
    for (var i = 0; i < tagList.length; i++) {
      tagsHtml += '<span class="keyword-chip">' + tagList[i] + '</span>';
    }
    $('res-tags').innerHTML = tagsHtml;

    var barsHtml = '';
    for (i = 0; i < res.dimensions.length; i++) {
      var d = res.dimensions[i];
      barsHtml +=
        '<div>' +
        '<div class="dim-row-head"><span>' + d.label + '</span><strong>' + d.value + '</strong></div>' +
        '<div class="dim-track"><div class="dim-fill" style="width:' + d.value + '%"></div></div>' +
        '</div>';
    }
    $('dim-bars').innerHTML = barsHtml;
    $('res-desc').textContent = p.description;

    switchView('view-result');
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    var chars = text.split('');
    var line = '';
    var lineCount = 0;
    for (var i = 0; i < chars.length; i++) {
      var testLine = line + chars[i];
      if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
        ctx.fillText(line, x, y);
        line = chars[i];
        y += lineHeight;
        lineCount += 1;
        if (maxLines && lineCount >= maxLines) {
          return y;
        }
      } else {
        line = testLine;
      }
    }
    if (line) {
      ctx.fillText(line, x, y);
      y += lineHeight;
    }
    return y;
  }

  function generateAndSavePoster() {
    var res = state.lastResult;
    if (!res) return;
    var canvas = $('poster-canvas');
    var ctx = canvas.getContext('2d');
    var p = res.profile;

    ctx.fillStyle = '#0f1419';
    ctx.fillRect(0, 0, 750, 1040);

    ctx.strokeStyle = '#63b3ed';
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 702, 992);

    ctx.fillStyle = '#90cdf4';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('深度情绪内耗检测 · 免费版', 56, 84);

    ctx.fillStyle = '#f7fafc';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText(p.title, 56, 156);

    ctx.fillStyle = '#a0aec0';
    ctx.font = '24px sans-serif';
    var y = wrapText(ctx, p.quote || '', 56, 212, 638, 36, 3);

    y += 26;
    ctx.fillStyle = '#90cdf4';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('四维内耗能量指数', 56, y);
    y += 40;

    for (var i = 0; i < res.dimensions.length; i++) {
      var d = res.dimensions[i];
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '22px sans-serif';
      ctx.fillText(d.label + '：' + d.value, 56, y);
      ctx.fillStyle = '#232d3a';
      ctx.fillRect(260, y - 18, 420, 16);
      ctx.fillStyle = '#63b3ed';
      ctx.fillRect(260, y - 18, Math.round((420 * d.value) / 100), 16);
      y += 44;
    }

    y += 24;
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '24px sans-serif';
    wrapText(ctx, p.description || '', 56, y, 638, 38, 8);

    ctx.fillStyle = '#90cdf4';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('长按或保存晒图卡，测测你的情绪内耗指数', 56, 972);

    var dataUrl = canvas.toDataURL('image/png');
    trySaveToAlbum(dataUrl);
  }

  function trySaveToAlbum(dataUrl) {
    var xhs = global.xhs;
    var showModal = function (tip) {
      $('poster-preview-img').src = dataUrl;
      $('poster-tip').textContent = tip || '请长按上方图片保存到相册';
      $('poster-modal').classList.remove('hidden');
    };

    if (xhs && xhs.miniTool && typeof xhs.miniTool.saveImageToPhotosAlbum === 'function') {
      xhs.miniTool.saveImageToPhotosAlbum({
        filePath: dataUrl,
        success: function () {
          showModal('已尝试保存到相册，如未生效可长按图片保存');
        },
        fail: function () {
          showModal('自动保存未成功，请长按上方图片保存到相册');
        }
      });
      return;
    }

    showModal('当前环境不支持一键存图，请长按上方图片保存到相册');
  }

  function init() {
    $('btn-start').onclick = startQuiz;
    $('btn-back-home').onclick = function () {
      switchView('view-home');
    };
    $('btn-prev-q').onclick = function () {
      if (state.currentIdx > 0) {
        state.currentIdx -= 1;
        renderQuestion();
      }
    };
    $('btn-retry').onclick = function () {
      switchView('view-home');
    };
    $('btn-save-poster').onclick = generateAndSavePoster;
    $('btn-close-modal').onclick = function () {
      $('poster-modal').classList.add('hidden');
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
