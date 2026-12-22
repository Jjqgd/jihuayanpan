/* 计划研判系统 · 汇报概要生成与导出（复制文本 / 导出 Word 文档） */
(function (global) {
  'use strict';
  var R = global.JYJRules;
  var P = global.JYJParser;

  function esc(v) {
    return String(v === null || v === undefined ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function s(v) { return v === null || v === undefined ? '' : String(v).trim(); }
  function dateCn(d) {
    var m = s(d).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? m[1] + '年' + parseInt(m[2], 10) + '月' + parseInt(m[3], 10) + '日' : s(d);
  }
  function dateShort(d) {
    var m = s(d).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    return m ? m[1] + '-' + m[2] + '-' + m[3] : s(d);
  }
  function templateName(kind) { return kind === 'change' ? '作业计划变更表' : '作业计划表'; }

  function locDetail(e) {
    if (P && typeof P.locDetail === 'function') return P.locDetail(e);
    var arr = [];
    if (s(e.line)) arr.push(s(e.line) + '线');
    if (s(e.position)) arr.push(s(e.position));
    var sec = s(e.section) || s(e.placeShort) || s(e.place).split('\n')[0];
    if (sec) arr.push(sec);
    return arr.join(' · ') || '—';
  }
  function locLine(e) { return locDetail(e); }
  // 简报用简短地点：线路 + 行别 + 站内/区间 + 站名/股道区段，不展开全部股道道岔号
  function locBrief(e) {
    var arr = [], seen = {};
    function push(v) {
      v = s(v);
      if (v && !seen[v]) { seen[v] = 1; arr.push(v); }
    }
    if (s(e.line)) push(s(e.line) + '线');
    if (s(e.direction)) push(s(e.direction));
    if (s(e.position)) push(s(e.position));
    var sec = s(e.placeShort) || s(e.section) || s(e.station) || s(e.place).split(/\n/)[0];
    sec = s(sec).split(/\n/)[0].replace(/\s+/g, ' ');
    if (sec) push(sec.length > 22 ? sec.slice(0, 22) + '…' : sec);
    return arr.join(' ') || locDetail(e);
  }
  function briefTime(e) {
    return s(e.timeText).replace(/（[^）]*(?:min|分钟)[^）]*）/gi, '').replace(/\([^)]*(?:min|分钟)[^)]*\)/gi, '').trim() || '—';
  }
  function briefContent(e) {
    var items = R.parseItems(e.itemsText);
    var merged = R.mergeItems(items);
    if (!merged.length) return contentSummary(e);
    if (merged.length > 3) return merged.slice(0, 3).join('、') + '等' + merged.length + '项';
    return merged.join('、');
  }

  function leaderLabel(e) {
    var ps = R.splitPersons(e.leader);
    if (!ps.length) return '未填写';
    return ps.map(function (p) { return p.name + (p.post ? '（' + p.post + '）' : ''); }).join('、');
  }

  function contentSummary(e) {
    var items = R.parseItems(e.itemsText);
    var merged = R.mergeItems(items);
    if (!merged.length) {
      var raw = s(e.itemsText).split('\n')[0];
      return raw ? raw.slice(0, 40) : '—';
    }
    if (merged.length > 6) return merged.slice(0, 6).join('、') + ' 等' + merged.length + '项';
    return merged.join('、');
  }

  // 领导汇报口径：同一工区、同一大时间段内既有点内又有点外计划时，只提示点内计划，点外配套计划不单列
  function briefEntries(entries, analysis) {
    var all = (entries || []).slice();
    var dotIns = all.filter(function (e) { return e && e.dotIn && s(e.gq); });
    return all.filter(function (e) {
      if (!e || e.dotIn) return true;
      var gq = s(e.gq);
      if (!gq) return true;
      for (var i = 0; i < dotIns.length; i++) {
        var inE = dotIns[i];
        if (s(inE.gq) !== gq) continue;
        if (R.overlap(e, inE)) return false;
      }
      return true;
    });
  }

  function buildBrief(data, analysis, riskMode) {
    var meta = data.meta || {};
    analysis = analysis || {};
    riskMode = riskMode === 'full' ? 'full' : 'brief';
    var entries = briefEntries(data.entries || [], analysis);
    entries.sort(function (a, b) {
      if (a.start === null || a.start === undefined) return 1;
      if (b.start === null || b.start === undefined) return -1;
      if (a.start !== b.start) return a.start - b.start;
      return (a.seq || 0) - (b.seq || 0);
    });

    var groups = [], gqIdx = {};
    entries.forEach(function (e) {
      var gq = s(e.gq) || '未填工区';
      if (!gqIdx[gq]) { gqIdx[gq] = { gq: gq, entries: [] }; groups.push(gqIdx[gq]); }
      gqIdx[gq].entries.push({
        key: e.key,
        timeText: e.timeText || '—',
        timeBrief: briefTime(e),
        typeLabel: e.dotIn ? '点内' : '点外',
        loc: locDetail(e),
        locBrief: locBrief(e),
        leader: leaderLabel(e),
        content: contentSummary(e),
        contentBrief: briefContent(e),
        riskMode: riskMode,
        risks: riskMode === 'full' ? R.riskTips(e) : R.keyRiskTips(e, 4),
        riskLabels: R.keyRiskLabels(e, 3),
        riskTotal: R.riskTips(e).length
      });
    });

    // 汇报统计按实际提示的计划口径重新汇总（隐藏的点外配套计划不计入）
    var gqSet = {}, personSet = {}, inCnt = 0, outCnt = 0;
    entries.forEach(function (e) {
      if (e.gq) gqSet[e.gq] = 1;
      if (e.dotIn) inCnt++; else outCnt++;
      ['leader', 'deputyLeader', 'liaison', 'siteGuard', 'farGuard', 'midGuard'].forEach(function (f) {
        R.splitPersons(e[f]).forEach(function (p) { if (p.name) personSet[p.name] = 1; });
      });
    });
    var st = { total: entries.length, dotInCount: inCnt, dotOutCount: outCnt, gqCount: Object.keys(gqSet).length, personCount: Object.keys(personSet).length };

    return {
      date: analysis.date || meta.date || '',
      dateCn: dateCn(analysis.date || meta.date || ''),
      dateShort: dateShort(analysis.date || meta.date || ''),
      workshop: analysis.workshop || meta.workshop || '湖口线路车间',
      templateKind: analysis.templateKind || meta.templateKind || 'plan',
      templateName: templateName(analysis.templateKind || meta.templateKind || 'plan'),
      fileName: meta.fileName || '',
      stats: st,
      hiddenDotOutCount: (data.entries || []).length - entries.length,
      riskMode: riskMode,
      groups: groups
    };
  }

  var CIRCLE_NO = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪', '⑫', '⑬', '⑭', '⑮', '⑯', '⑰', '⑱', '⑲', '⑳'];
  function riskInline(risks) {
    if (!risks || !risks.length) return '无';
    return risks.map(function (r, i) { return (CIRCLE_NO[i] || ('（' + (i + 1) + '）')) + r; }).join('；');
  }

  function buildBriefText(data, analysis, riskMode) {
    var b = buildBrief(data, analysis, riskMode);
    var L = [];
    var st = b.stats;
    var cnNum = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
    L.push(b.workshop + '作业计划概要');
    L.push('（' + b.dateCn + '）');
    L.push('');
    L.push('今日共' + st.gqCount + '个工区' + st.total + '项作业（点内' + st.dotInCount + '项、点外' + st.dotOutCount + '项）。');
    L.push('');
    b.groups.forEach(function (g, gi) {
      L.push((cnNum[gi] || (gi + 1)) + '、' + g.gq + '（' + g.entries.length + '项）');
      g.entries.forEach(function (it, i) {
        if (b.riskMode === 'brief') {
          var lb = (it.riskLabels && it.riskLabels.length) ? it.riskLabels.join('、') : '无';
          L.push((i + 1) + '. ' + (it.timeBrief || it.timeText) + '｜' + it.typeLabel + '｜' + (it.locBrief || it.loc) + '｜' + (it.contentBrief || it.content) + '｜负责人：' + it.leader + '｜重点：' + lb);
        } else {
          L.push((i + 1) + '. ' + it.timeText + '｜' + it.typeLabel);
          L.push('　作业地点：' + it.loc);
          L.push('　作业：' + it.content);
          L.push('　负责人：' + it.leader);
          L.push('　风险：' + riskInline(it.risks));
        }
      });
      L.push('');
    });
    return L.join('\n');
  }

  function buildBriefHtml(data, analysis, logoDataUrl, riskMode) {
    var b = buildBrief(data, analysis, riskMode);
    var st = b.stats;
    var cnNum = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
    var groupsHtml = '';
    b.groups.forEach(function (g, gi) {
      groupsHtml += '<h2 class="gq">' + (cnNum[gi] || (gi + 1)) + '、' + esc(g.gq) + '（' + g.entries.length + '项）</h2>';
      g.entries.forEach(function (it, i) {
        if (b.riskMode === 'brief') {
          var lb = (it.riskLabels && it.riskLabels.length) ? it.riskLabels.join('、') : '无';
          groupsHtml += '<p class="bl">' + (i + 1) + '. ' + esc(it.timeBrief || it.timeText) + '｜' + esc(it.typeLabel) + '｜' + esc(it.locBrief || it.loc) +
            '｜' + esc(it.contentBrief || it.content) + '｜负责人：' + esc(it.leader) + '｜重点：' + esc(lb) + '</p>';
        } else {
          groupsHtml += '<div class="item">' +
            '<p class="ih">' + (i + 1) + '. ' + esc(it.timeText) + '｜' + esc(it.typeLabel) + '</p>' +
            '<p class="ln"><b>作业地点：</b>' + esc(it.loc) + '</p>' +
            '<p class="ln"><b>作业：</b>' + esc(it.content) + '</p>' +
            '<p class="ln"><b>负责人：</b>' + esc(it.leader) + '</p>' +
            '<p class="ln"><b>风险：</b>' + esc(riskInline(it.risks)) + '</p>' +
            '</div>';
        }
      });
    });
    var css = 'body{font-family:"仿宋","FangSong","仿宋_GB2312","SimSun",serif;color:#000;background:#fff;font-size:12pt;line-height:1.8;margin:0;padding:28pt 36pt}' +
      '.title{font-family:"方正小标宋简体","宋体",SimSun,serif;font-size:22pt;font-weight:bold;text-align:center;letter-spacing:1px;line-height:1.4;margin:0 0 4pt}' +
      '.date{font-size:12pt;text-align:center;margin:0 0 14pt}' +
      '.lead{font-size:12pt;line-height:1.9;text-indent:2em;margin:0 0 10pt}' +
      'h2.gq{font-family:"黑体",SimHei,sans-serif;font-size:14pt;font-weight:normal;color:#000;margin:12pt 0 5pt;line-height:1.6}' +
      '.bl{font-size:12pt;line-height:1.8;margin:0 0 5pt;padding-left:1.8em;text-indent:-1.8em}' +
      '.item{margin:0 0 10pt;page-break-inside:avoid}' +
      '.ih{font-size:12pt;font-weight:bold;margin:0 0 2pt;line-height:1.8}' +
      '.ln{font-size:12pt;margin:0;line-height:1.85;padding-left:2em}' +
      '@media print{body{padding:10mm 12mm}}';

    return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><title>' + esc(b.workshop) + '作业计划概要-' + esc(b.dateShort) + '</title><style>' + css + '</style></head><body>' +
      '<div class="title">' + esc(b.workshop) + '作业计划概要</div>' +
      '<div class="date">（' + esc(b.dateCn) + '）</div>' +
      '<p class="lead">今日共' + st.gqCount + '个工区' + st.total + '项作业（点内' + st.dotInCount + '项、点外' + st.dotOutCount + '项）。</p>' +
      groupsHtml +
      '</body></html>';
  }

  function download(blob, filename) {
    if (typeof window !== 'undefined' && window.plus && window.plus.io) {
      function writeTo(url, cb) {
        window.plus.io.resolveLocalFileSystemURL(url, function (root) {
          root.getFile(filename, { create: true }, function (fe) {
            fe.createWriter(function (w) {
              w.onwrite = function () { cb(fe.fullPath); };
              w.onerror = function () { cb(null); };
              w.write(blob);
            }, function () { cb(null); });
          }, function () { cb(null); });
        }, function () { cb(null); });
      }
      writeTo('_downloads/', function (p) {
        if (!p) {
          if (window.plus.nativeUI && window.plus.nativeUI.toast) window.plus.nativeUI.toast('保存失败，请检查存储权限');
          return;
        }
        writeTo('file:///storage/emulated/0/Download/', function () {});
        if (window.plus.nativeUI && window.plus.nativeUI.toast) window.plus.nativeUI.toast('已保存到手机：' + filename);
        if (window.plus.nativeUI && window.plus.nativeUI.confirm && window.plus.runtime && window.plus.runtime.openFile) {
          window.plus.nativeUI.confirm('文件已保存：' + filename + '\n是否打开查看？', function (e) {
            if (e.index === 0) {
              try { window.plus.runtime.openFile(p, function () {}, function () {}); } catch (err) {}
            }
          }, '导出完成', ['打开', '先不用']);
        }
      });
      return;
    }
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 500);
  }

  function exportBriefDoc(data, analysis, logoDataUrl, riskMode) {
    var html = buildBriefHtml(data, analysis, logoDataUrl, riskMode);
    var b = buildBrief(data, analysis, riskMode);
    var name = b.workshop + '作业计划概要-' + b.dateShort + '.doc';
    var blob = new Blob(['\ufeff' + html], { type: 'application/msword;charset=utf-8' });
    download(blob, name);
    return name;
  }

  global.JYJExport = {
    briefEntries: briefEntries,
    buildBrief: buildBrief,
    buildBriefText: buildBriefText,
    buildBriefHtml: buildBriefHtml,
    riskInline: riskInline,
    exportBriefDoc: exportBriefDoc,
    download: download,
    esc: esc,
    dateCn: dateCn,
    locDetail: locDetail,
    locLine: locLine,
    locBrief: locBrief,
    briefTime: briefTime,
    briefContent: briefContent,
    leaderLabel: leaderLabel,
    contentSummary: contentSummary
  };
})(typeof window !== 'undefined' ? window : globalThis);