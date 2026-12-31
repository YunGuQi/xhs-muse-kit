(function (global) {
  'use strict';

  /**
   * 平局逆序决断：按作答顺序倒序查找在平局维度中得分最高的维度
   */
  function resolveTieBreaker(tiedDims, answerSequence) {
    if (!tiedDims || tiedDims.length === 0) return 'bnd';
    if (tiedDims.length === 1) return tiedDims[0];
    for (var i = answerSequence.length - 1; i >= 0; i--) {
      var ans = answerSequence[i];
      var bestDim = '';
      var maxScore = 0;
      for (var j = 0; j < tiedDims.length; j++) {
        var dim = tiedDims[j];
        var val = ans.scores[dim] || 0;
        if (val > maxScore) {
          maxScore = val;
          bestDim = dim;
        }
      }
      if (bestDim) return bestDim;
    }
    return tiedDims[0];
  }

  /**
   * 计算情绪内耗 4 维得分并匹配正式版 16 种人格 Key
   */
  function calculateEmo(optionIds) {
    var data = global.EMO_DATA;
    var questions = data.questions || [];
    var sen = 0;
    var rum = 0;
    var pls = 0;
    var bnd = 0;
    var workScore = 0;
    var optSet = {};
    var answerSequence = [];
    var i, j;

    for (i = 0; i < optionIds.length; i++) {
      optSet[optionIds[i]] = true;
    }

    for (i = 0; i < questions.length; i++) {
      var q = questions[i];
      var opts = q.options || [];
      for (j = 0; j < opts.length; j++) {
        var opt = opts[j];
        if (optSet[opt.id]) {
          // 兼容 data.js 的 senScore/rumScore/plsScore/bndScore 字段
          var s = opt.scores || {};
          var senScore = Number(opt.senScore !== undefined ? opt.senScore : (s.sen || 0));
          var rumScore = Number(opt.rumScore !== undefined ? opt.rumScore : (s.rum || 0));
          var plsScore = Number(opt.plsScore !== undefined ? opt.plsScore : (s.pls || 0));
          var bndScore = Number(opt.bndScore !== undefined ? opt.bndScore : (s.bnd || 0));

          sen += senScore;
          rum += rumScore;
          pls += plsScore;
          bnd += bndScore;

          if (q.id === 'q3' || q.id === 'q12') {
            workScore += (rumScore + senScore);
          }

          answerSequence.push({
            questionOrder: i + 1,
            scores: { sen: senScore, rum: rumScore, pls: plsScore, bnd: bndScore }
          });
        }
      }
    }

    var totalFriction = (sen * 300) + (rum * 250) + (pls * 280) - (bnd * 100);
    if (totalFriction < 0) totalFriction = 0;

    // 对齐正式版 15 题归一化理论上限与 Z-Score 相对离差
    var maxSen = 42, maxRum = 58, maxPls = 34, maxBnd = 60;
    var senPct = (sen / maxSen) * 100;
    var rumPct = (rum / maxRum) * 100;
    var plsPct = (pls / maxPls) * 100;
    var bndPct = (bnd / maxBnd) * 100;

    var zSen = (senPct - 52.4) / 9.0;
    var zRum = (rumPct - 42.6) / 8.5;
    var zPls = (plsPct - 34.0) / 10.0;
    var zBnd = (bndPct - 31.8) / 9.0;

    var resultKey = 'bnd';

    // 梯队 1：极端双极拦截
    if (totalFriction >= 23000 && bndPct <= 28 && (senPct + rumPct) >= 110) {
      resultKey = 'high'; // 灵魂透支大户
    } else if (bndPct >= 42 && totalFriction <= 12500) {
      resultKey = 'low'; // 人间铁壁
    } else {
      // 梯队 2 与 3：核心主导维度与 16 人格细化
      var scoresMap = {
        pls: zPls * 1.06,
        rum: zRum * 1.33,
        sen: zSen * 1.26,
        bnd: zBnd * 1.26
      };
      var maxVal = Math.max(scoresMap.pls, scoresMap.rum, scoresMap.sen, scoresMap.bnd);
      var dims = ['pls', 'rum', 'sen', 'bnd'];
      var tied = [];
      for (i = 0; i < dims.length; i++) {
        if (Math.abs(scoresMap[dims[i]] - maxVal) < 0.05) {
          tied.push(dims[i]);
        }
      }

      var dominantDimension = tied.length > 1
        ? resolveTieBreaker(tied, answerSequence)
        : tied[0];

      if (dominantDimension === 'rum') {
        if (workScore >= 10 && bndPct <= 28) {
          resultKey = 'burnout'; // 工伤级脆皮打工人
        } else if (zBnd <= -0.75) {
          resultKey = 'rum_low_bnd'; // 自我PUA带师
        } else if (zSen >= 0.70) {
          resultKey = 'overthinker_radar'; // 脑内风暴推演家
        } else if (bndPct >= 35) {
          resultKey = 'invisible_gladiator'; // 隐形决斗者
        } else {
          resultKey = 'rum'; // 深夜复盘家
        }
      } else if (dominantDimension === 'sen') {
        if (zPls >= 0.65 && totalFriction >= 21000) {
          resultKey = 'sen_pls'; // 情绪海绵
        } else if (zBnd <= -0.5) {
          resultKey = 'silent_absorber'; // 静默情绪滤网
        } else if (totalFriction >= 15000) {
          resultKey = 'perfectionist_freeze'; // 僵死型完美主义
        } else {
          resultKey = 'sen'; // 薛定谔的敏感
        }
      } else if (dominantDimension === 'pls') {
        if (zSen >= 0.65 && totalFriction >= 21000) {
          resultKey = 'sen_pls'; // 情绪海绵
        } else if (zBnd >= 0.5) {
          resultKey = 'social_chameleon'; // 高情商变色龙
        } else {
          resultKey = 'pls'; // 心软神明降临
        }
      } else {
        if (zBnd >= 0.98 && zPls <= 0.25 && zSen <= 0.25) {
          resultKey = 'isolated'; // 情绪断电绝缘体
        } else if (zRum >= 0.5 && zSen >= 0.5) {
          resultKey = 'chaos_navigator'; // 混沌破局者
        } else {
          resultKey = 'bnd'; // 精神守财奴
        }
      }
    }

    var results = data.results || [];
    var profile = results[0];
    for (i = 0; i < results.length; i++) {
      if (results[i].key === resultKey) {
        profile = results[i];
        break;
      }
    }

    // 维度能量条归一化（仅作 0~100 个人作答倾向展示，非排名百分位）
    var clampBar = function (pct) {
      return Math.min(99, Math.max(15, Math.round(pct)));
    };

    return {
      code: resultKey,
      profile: profile,
      dimensions: [
        { label: '情绪敏感度', value: clampBar(senPct) },
        { label: '思虑反刍度', value: clampBar(rumPct) },
        { label: '关系讨好度', value: clampBar(plsPct) },
        { label: '心理边界感', value: clampBar(bndPct) }
      ]
    };
  }

  global.calculateEmo = calculateEmo;
})(window);
