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
  // 识别补充说明中“作业地点 / 作业位置 / 位置”字眼后面的具体地点
  function noteLocs(e) {
    var note = s(e && e.note);
    if (!note) return [];
    var out = [], seen = {};
    var re = /(作业地点|作业位置|位置)(\s*(?:[:：]|位于|为|是|在)?\s*)([\s\S]*?)(?=[；;。\n\r]|[，,]\s*(?=(?:\d{1,2}\s*[.、．]|[^，,]{1,10}\s*[:：]|(?:作业地点|作业位置|位置)))|$)/g;
    var m;
    while ((m = re.exec(note))) {
      var kw = m[1], sep = s(m[2]), val = s(m[3]);
      if (!val) continue;
      if (kw === '位置' && !sep) continue;
      val = val.replace(/^[、，,;；。:：\s]+|[、，,;；。\s]+$/g, '');
      val = val.replace(/\s+\d{1,2}\s*[.、．][\s\S]*$/, '');
      if (!val || /^(?:无|暂无|待定|不涉及|未定|未明确|见附件|同上|—|-)$/.test(val)) continue;
      if (/^(?:以|按|见|同|不|无|待|由|根据|详见|另行)/.test(val)) continue;
      if (val.length > 80) val = val.slice(0, 80) + '…';
      if (!seen[val]) { seen[val] = 1; out.push(val); }
    }
    return out;
  }
  function appendNoteLocs(base, list) {
    base = s(base);
    var missing = [];
    (list || []).forEach(function (v) {
      v = s(v);
      if (!v) return;
      if (base && base.indexOf(v) >= 0) return;
      for (var i = 0; i < missing.length; i++) {
        if (missing[i].indexOf(v) >= 0) return;
        if (v.indexOf(missing[i]) >= 0) { missing[i] = v; return; }
      }
      missing.push(v);
    });
    if (!missing.length) return base || '—';
    var extra = missing.join('、');
    if (!base || base === '—') return '补充说明位置：' + extra;
    return base + '（补充说明位置：' + extra + '）';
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
      var nls = noteLocs(e);
      gqIdx[gq].entries.push({
        key: e.key,
        timeText: e.timeText || '—',
        timeBrief: briefTime(e),
        typeLabel: e.dotIn ? '点内' : '点外',
        loc: appendNoteLocs(locDetail(e), nls),
        locBrief: appendNoteLocs(locBrief(e), nls),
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

  /* ---------- 群核对页（离线单文件、手机竖版） ---------- */
  function cleanFilePart(t) {
    return s(t).replace(/[\\\/:*?"<>|]/g, '').replace(/\s+/g, '');
  }
  function hotVal(v) {
    var t = s(v);
    if (!t) return '—';
    return '<span class="hot">' + esc(t).replace(/\n/g, '<br>') + '</span>';
  }
  function hlNote(v) {
    var t = s(v);
    if (!t) return '—';
    return esc(t).replace(/作业地点\s*[:：]?\s*[^<；;。，,\n]{0,60}|小车方案|作业方案|动道方案|动火方案|非工务配合单位/g, function (m) {
      return '<span class="hotmark">' + m + '</span>';
    }).replace(/\n/g, '<br>');
  }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function normCell(name, value) {
    var v = s(value), n = s(name);
    if (!v) return v;
    if (/日期/.test(n) && /^\d{5}(?:\.\d+)?$/.test(v)) {
      var dn = Number(v);
      if (dn > 20000 && dn < 80000) {
        var d = new Date(Date.UTC(1899, 11, 30) + Math.round(dn * 86400000));
        if (!isNaN(d.getTime())) return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
      }
    }
    if (/时间/.test(n) && /^0?\.\d+$/.test(v)) {
      var tn = Number(v), total = Math.round(tn * 24 * 60);
      if (total >= 0 && total <= 24 * 60) return pad2(Math.floor(total / 60) % 24) + ':' + pad2(total % 60);
    }
    return v;
  }
  function checkRow(label, valueHtml) {
    return '<div class="crow"><div class="clb">' + esc(label) + '</div><div class="cvl">' + (valueHtml || '—') + '</div></div>';
  }
  function isHotHeader(h) {
    return /(负责人|带班人?|行别|登记站|防护|驻站|联络|现场|远方|中间|作业方案|动火方案|小车方案|非工务配合单位)/.test(s(h));
  }
  function isLevelHeader(h) {
    return /作业等级/.test(s(h));
  }
  function isNoteHeader(h) {
    return /(补充说明|备注)/.test(s(h));
  }
  var DEFAULT_HIDDEN_PLAN = { '状态': 1, '来源': 1, '作业类别': 1, '影响范围': 1, '作业项目': 1, '作业方案': 1, '中间': 1, '作业人员': 1 };
  var DEFAULT_HIDDEN_CHANGE = { '计划状态': 1, '作业号': 1, '计划来源': 1, '班次': 1, '日计划号': 1, '限界': 1, '小车令': 1, '中间联络人': 1, '风险等级': 1, '工区留守人数': 1, '工区值班人': 1 };
  function defaultHidden(e, name) {
    var set = (e && e.kind === 'change') ? DEFAULT_HIDDEN_CHANGE : DEFAULT_HIDDEN_PLAN;
    return !!set[s(name)];
  }
  function visibleColsOf(e) {
    var i, out = [];
    if (e.cols && e.cols.length) {
      var hasMeta = false;
      for (i = 0; i < e.cols.length; i++) {
        if (e.cols[i] && Object.prototype.hasOwnProperty.call(e.cols[i], 'hidden')) { hasMeta = true; break; }
      }
      for (i = 0; i < e.cols.length; i++) {
        var c = e.cols[i], n = s(c && c.name);
        if (!n) continue;
        if (hasMeta ? !!c.hidden : defaultHidden(e, n)) continue;
        out.push(c);
      }
      return out;
    }
    if (e.headerNames && e.headerNames.length) {
      for (i = 0; i < e.headerNames.length; i++) {
        var hn = s(e.headerNames[i]);
        if (!hn || defaultHidden(e, hn)) continue;
        out.push({ name: hn, value: e.cells && e.cells[hn] !== undefined ? s(e.cells[hn]) : '' });
      }
      return out;
    }
    return null;
  }
  function fallbackCols(e) {
    var defs;
    if (e.kind === 'change') {
      defs = [
        ['序号', e.seq ? String(e.seq) : ''], ['编制单位', e.workshop], ['所属单位', e.gq], ['作业日期', e.date],
        ['作业负责人', e.leader], ['作业类别', e.category], ['作业等级', e.level], ['线名', e.line], ['行别', e.direction],
        ['作业位置', e.position], ['点内点外', e.workType], ['作业项目', e.itemsText], ['作业地点', e.place], ['作业时段', e.timeText],
        ['影响范围', e.influence], ['上道位置', e.inPos], ['下道位置', e.outPos], ['登记站', e.station], ['作业区段', e.section],
        ['职工数', e.staff], ['劳务工', e.labor], ['带班人', e.deputyLeader], ['机具', e.tools], ['配合单位', e.coop],
        ['非工务配合单位', e.nonRailCoop], ['驻站防护人', e.liaison], ['现场防护人', e.siteGuard], ['远方防护人', e.farGuard],
        ['变更原因', e.reason], ['原计划编号', e.origNo], ['车间盯控人', e.wsWatcher], ['车间审批人', e.wsApprover],
        ['车间审核上报时间', e.wsReportTime], ['段盯控人', e.depotWatcher], ['段审批人', e.depotApprover],
        ['段审批时间', e.depotTime], ['主管副段长/安调主任', e.chief]
      ];
    } else {
      defs = [
        ['序号', e.seq ? String(e.seq) : ''], ['车间', e.workshop], ['工区', e.gq], ['作业日期', e.date],
        ['配合单位', e.coop], ['非工务配合单位', e.nonRailCoop], ['线名', e.line], ['行别', e.direction],
        ['作业位置', e.position], ['作业区段', e.section], ['作业地点', e.place], ['计划类型', e.planType],
        ['作业类型', e.workType], ['作业等级', e.level], ['作业时段', e.timeText], ['项目病害', e.disease],
        ['作业机具', e.tools], ['负责人', e.leader], ['带班人', e.deputyLeader], ['驻站联络员', e.liaison],
        ['登记站', e.station], ['现场', e.siteGuard], ['远方', e.farGuard], ['职工数', e.staff], ['劳务工', e.labor],
        ['进网位置', e.inPos], ['出网位置', e.outPos], ['补充通道', e.extraPassage], ['跨线位置', e.crossLine], ['补充说明', e.note]
      ];
    }
    var out = [];
    defs.forEach(function (x) {
      var n = x[0], v = s(x[1]);
      if (!v || defaultHidden(e, n)) return;
      out.push({ name: n, value: v });
    });
    return out;
  }
  function colsOf(e) {
    var c = visibleColsOf(e);
    return c && c.length ? c : fallbackCols(e);
  }
  function colHtml(name, value) {
    var h = s(name), v = normCell(h, value);
    if (isNoteHeader(h)) return hlNote(v);
    if (isLevelHeader(h)) return '<span class="lvl">' + esc(v).replace(/\n/g, '<br>') + '</span>';
    if (isHotHeader(h)) return hotVal(v);
    return esc(v).replace(/\n/g, '<br>');
  }
  function addNameSet(set, val) {
    if (!R || typeof R.splitPersons !== 'function') { var t = s(val); if (t) set[t] = 1; return; }
    R.splitPersons(val).forEach(function (p) { if (p.name) set[p.name] = 1; });
  }
  function collectOptions(entries) {
    var gq = [], leaders = [], liaisons = [], sites = [], seen = {};
    function push(arr, name, key) { if (!name || seen[key + name]) return; seen[key + name] = 1; arr.push(name); }
    function addPersons(arr, val, key) {
      if (!R || typeof R.splitPersons !== 'function') { var t = s(val); if (t) push(arr, t, key); return; }
      R.splitPersons(val).forEach(function (p) { if (p.name) push(arr, p.name, key); });
    }
    entries.forEach(function (e) {
      push(gq, s(e.gq) || '未填工区', 'g|');
      addPersons(leaders, e.leader, 'l|');
      addPersons(liaisons, e.liaison, 'x|');
      addPersons(sites, e.siteGuard, 's|');
    });
    return { gq: gq, leaders: leaders.sort(), liaisons: liaisons.sort(), sites: sites.sort() };
  }
  function attrsForEntries(list) {
    var gqSet = {}, lSet = {}, xSet = {}, sSet = {};
    list.forEach(function (e) {
      gqSet[s(e.gq) || '未填工区'] = 1;
      addNameSet(lSet, e.leader);
      addNameSet(xSet, e.liaison);
      addNameSet(sSet, e.siteGuard);
    });
    return ' data-gq="' + esc(Object.keys(gqSet).join('|')) + '"' +
      ' data-leaders="' + esc(Object.keys(lSet).join('|')) + '"' +
      ' data-liaisons="' + esc(Object.keys(xSet).join('|')) + '"' +
      ' data-sites="' + esc(Object.keys(sSet).join('|')) + '"';
  }
  function rowsHtml(e) {
    var source = colsOf(e);
    var rows = '';
    source.forEach(function (c) {
      var n = s(c.name), v = s(c.value);
      if (!n) return;
      rows += checkRow(n, v ? colHtml(n, v) : '—');
    });
    return rows || checkRow('内容', '—');
  }
  function headHtml(e, key) {
    return '<div class="chead">' +
      '<span class="cno">' + esc(key) + '</span>' +
      '<span class="tag ' + (e.dotIn ? 'in' : 'out') + '">' + (e.dotIn ? '点内' : '点外') + '</span>' +
      (e.kind === 'change' ? '<span class="tag chg">变更</span>' : '') +
      '</div>';
  }
  function singleCardHtml(e, idx) {
    var key = s(e.key) || ('P' + (idx + 1));
    return '<div class="card" data-entry="' + esc(key) + '" data-count="1"' + attrsForEntries([e]) + '>' + headHtml(e, key) + rowsHtml(e) + '</div>';
  }
  function groupTableHtml(list) {
    var names = [], seen = {}, planMaps = [];
    list.forEach(function (e) {
      var map = {};
      colsOf(e).forEach(function (c) {
        var n = s(c.name);
        if (!n) return;
        if (!seen[n]) { seen[n] = 1; names.push(n); }
        map[n] = s(c.value);
      });
      planMaps.push(map);
    });
    // 未隐藏且表头有字符的列全部保留：即使整列无内容，也按列展示（单卡显示“—”，配套表格保留空列）
    var cols = names.slice();
    var nPlan = list.length;
    var cg = '<col class="glabcol">';
    for (var ci = 0; ci < nPlan; ci++) cg += '<col>';
    var ths = '<th class="glab gcorner">字段</th>';
    list.forEach(function (e) {
      ths += '<th class="gplan ' + (e.dotIn ? 'gh-in' : 'gh-out') + '">' +
        '<span class="cno">' + esc(s(e.key)) + '</span> <span class="tag ' + (e.dotIn ? 'in' : 'out') + '">' + (e.dotIn ? '点内' : '点外') + '</span>' +
        (e.kind === 'change' ? ' <span class="tag chg">变更</span>' : '') + '</th>';
    });
    var rows = '';
    cols.forEach(function (name) {
      var tds = '<th class="glab">' + esc(name) + '</th>';
      for (var i = 0; i < planMaps.length; i++) {
        var v = s(planMaps[i][name]);
        tds += '<td class="gvl' + (v ? '' : ' gnone') + '">' + (v ? colHtml(name, v) : '—') + '</td>';
      }
      rows += '<tr>' + tds + '</tr>';
    });
    return '<div class="gtable-wrap"><table class="gtable cols' + nPlan + '"><colgroup>' + cg + '</colgroup>' +
      '<thead><tr>' + ths + '</tr></thead><tbody>' + rows + '</tbody></table></div>';
  }
  function exportGroups(entries) {
    var n = entries.length, p = [], i, j;
    for (i = 0; i < n; i++) p[i] = i;
    function find(x) { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; }
    function uni(a, b) { a = find(a); b = find(b); if (a !== b) p[b] = a; }
    var pairFn = R && typeof R.isPairedOverlap === 'function' ? R.isPairedOverlap : null;
    if (pairFn) {
      for (i = 0; i < n; i++) {
        for (j = i + 1; j < n; j++) if (pairFn(entries[i], entries[j])) uni(i, j);
      }
    }
    var map = {}, groups = [];
    for (i = 0; i < n; i++) {
      var r = find(i);
      if (!map[r]) { map[r] = { first: i, idx: [] }; groups.push(map[r]); }
      map[r].idx.push(i);
    }
    groups.sort(function (a, b) { return a.first - b.first; });
    return groups.map(function (g) { return g.idx; });
  }
  function groupCardHtml(list) {
    var first = list[0];
    var leader = (R && typeof R.primaryLeaderLabel === 'function') ? R.primaryLeaderLabel(first) : leaderLabel(first);
    var gq = s(first.gq) || '未填工区';
    var keys = list.map(function (e) { return s(e.key); }).join('|');
    return '<div class="card gcard" data-group="' + esc(keys) + '" data-count="' + list.length + '"' + attrsForEntries(list) + '>' +
      '<div class="ghead"><span class="tag gtag">点内外配套</span><span class="gmeta">负责人：' + esc(leader) + ' · ' + esc(gq) + '</span><span class="gnum">' + list.length + ' 条 · 左右对比</span></div>' +
      groupTableHtml(list) + '</div>';
  }
  function selectHtml(id, label, arr) {
    var opts = '<option value="">全部</option>';
    arr.forEach(function (v) { opts += '<option value="' + esc(v) + '">' + esc(v) + '</option>'; });
    return '<div class="fitem"><label for="' + id + '">' + esc(label) + '</label><select id="' + id + '">' + opts + '</select></div>';
  }
  function buildCheckPage(data, analysis) {
    data = data || {};
    analysis = analysis || {};
    var meta = data.meta || {};
    var entries = (data.entries || []).slice();
    var workshop = s(analysis.workshop || meta.workshop || '');
    var date = s(analysis.date || meta.date || '');
    var dCn = dateCn(date), dShort = dateShort(date);
    var dotIn = 0, dotOut = 0;
    entries.forEach(function (e) { if (e.dotIn) dotIn++; else dotOut++; });
    var body = '';
    if (!entries.length) {
      body += '<div class="empty">未找到可展示的计划</div>';
    } else {
      exportGroups(entries).forEach(function (idxList) {
        if (idxList.length > 1) {
          body += groupCardHtml(idxList.map(function (i) { return entries[i]; }));
        } else {
          body += singleCardHtml(entries[idxList[0]], idxList[0]);
        }
      });
    }
    var opts = collectOptions(entries);
    var filters = entries.length ? '<div class="filters">' +
      selectHtml('f-gq', '工区', opts.gq) +
      selectHtml('f-leader', '负责人', opts.leaders) +
      selectHtml('f-liaison', '驻站', opts.liaisons) +
      selectHtml('f-site', '现场', opts.sites) +
      '</div><div class="fresult">当前显示 <b id="shown">' + entries.length + '</b> / ' + entries.length + ' 条（同一负责人点内外配套计划已合并在同一卡片内左右对比）</div>' : '';
    var title = (workshop ? workshop + ' · ' : '') + '计划核对表' + (dShort ? '-' + dShort : '');
    var css = '*{box-sizing:border-box}' +
      'html,body{margin:0;padding:0;width:100%;overflow-x:hidden;background:#eef3f9;color:#172b45;font-family:-apple-system,BlinkMacSystemFont,"Microsoft YaHei","PingFang SC",Arial,sans-serif;font-size:14px;line-height:1.5;-webkit-text-size-adjust:100%}' +
      '.top{position:sticky;top:0;z-index:10;background:#124893;color:#fff;padding:8px 11px 7px;box-shadow:0 2px 8px rgba(0,0,0,.18)}' +
      '.top-inner{max-width:1080px;margin:0 auto}' +
      '.t1{font-size:16px;font-weight:800;line-height:1.3;word-break:break-word}' +
      '.t2{font-size:12px;opacity:.92;margin-top:1px}' +
      '.wrap{max-width:1080px;margin:0 auto;padding:8px 8px 24px}' +
      '.filters{display:grid;grid-template-columns:1fr 1fr;gap:5px 6px;background:#fff;border:1px solid #cbd9e8;border-radius:8px;padding:6px 7px;margin-bottom:5px}' +
      '.fitem{min-width:0}' +
      '.fitem label{display:block;font-size:10.5px;color:#5f7389;font-weight:700;margin-bottom:1px;line-height:1.3}' +
      '.fitem select{width:100%;max-width:100%;height:30px;border:1px solid #c9d5e3;border-radius:5px;background:#fff;color:#172b45;font-size:12px;padding:0 4px;font-family:inherit}' +
      '.fresult{font-size:11.5px;color:#5f7389;margin:0 2px 6px;font-weight:600}' +
      '.fresult b{color:#124893}' +
      '.tip{background:#fff8e1;border:1px solid #f0d58a;border-radius:7px;padding:6px 8px;font-size:11.5px;line-height:1.55;color:#5b4700;margin-bottom:8px}' +
      '.card{background:#fff;border:1px solid #cbd9e8;border-left:3px solid #124893;border-radius:8px;margin:0 0 8px;padding:6px 8px 5px;box-shadow:0 1px 3px rgba(18,72,147,.07);overflow:hidden}' +
      '.gcard{border-left:3px solid #D8A63C;padding-bottom:4px}' +
      '.ghead{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-bottom:4px;padding-bottom:4px;border-bottom:1px solid #f0dfb2}' +
      '.gtag{background:#FFF4D6;color:#8A5A00;border:1px solid #EBCB84;font-size:10.5px;font-weight:800;border-radius:4px;padding:1px 5px}' +
      '.gmeta{font-size:11.5px;font-weight:700;color:#124893;line-height:1.4}' +
      '.gnum{margin-left:auto;font-size:11px;color:#7A8EA3;font-weight:600}' +
      '.gtable-wrap{width:100%;overflow:hidden}' +
      '.gtable{width:100%;table-layout:fixed;border-collapse:collapse;border-spacing:0}' +
      '.gtable col.glabcol{width:78px}' +
      '.gtable th,.gtable td{padding:3px 4px;border-bottom:1px dashed #e4ecf5;vertical-align:top;text-align:left;word-break:break-word;overflow-wrap:anywhere;font-size:12.2px;line-height:1.5;font-weight:400}' +
      '.gtable thead th{background:#f4f8fd;border-bottom:1px solid #d4e1ef;font-weight:700}' +
      '.gtable th.glab{background:#f7faff;color:#5f7389;font-weight:700;font-size:11px;line-height:1.45;border-right:1px solid #e6eef7}' +
      '.gtable th.gcorner{color:#6a7f95;font-size:10.5px;font-weight:600}' +
      '.gtable th.gplan{line-height:1.5}' +
      '.gtable th.gh-in{background:#eaf2ff;color:#124893}' +
      '.gtable th.gh-out{background:#fff4e4;color:#8a4b00}' +
      '.gtable th.gplan + th.gplan{border-left:1px solid #d4e1ef}' +
      '.gtable td.gvl + td.gvl{border-left:1px solid #e6eef7}' +
      '.gtable tr:last-child th,.gtable tr:last-child td{border-bottom:0}' +
      '.gtable td.gnone{color:#a9b8c9;text-align:center}' +
      '.cno{display:inline-block;background:#124893;color:#fff;font-weight:800;font-size:11.5px;border-radius:4px;padding:1px 5px;line-height:1.35}' +
      '.tag{display:inline-block;font-size:10.5px;font-weight:700;border-radius:4px;padding:1px 5px;line-height:1.4}' +
      '.tag.in{background:#e8f1ff;color:#124893;border:1px solid #b9cff0}' +
      '.tag.out{background:#fff2df;color:#9a5200;border:1px solid #f2c992}' +
      '.tag.chg{background:#f3e8ff;color:#6b2fa8;border:1px solid #d6b7f5}' +
      '.chead{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-bottom:3px;padding-bottom:3px;border-bottom:1px solid #edf2f8}' +
      '.crow{display:flex;align-items:flex-start;gap:5px;padding:2px 0;border-bottom:1px dashed #edf2f8}.crow:last-child{border-bottom:0}' +
      '.clb{flex:0 0 84px;width:84px;color:#6a7f95;font-size:11.5px;font-weight:600;line-height:1.5;word-break:break-word}' +
      '.cvl{flex:1 1 auto;min-width:0;font-size:12.6px;line-height:1.52;word-break:break-word;overflow-wrap:anywhere;white-space:normal}' +
      '.hot{color:#C8161D;font-weight:800}' +
      '.hotmark{background:#FFEBEB;color:#C8161D;font-weight:800;border-radius:2px;padding:0 1px}' +
      '.lvl{background:#FFE45C;color:#1b2a3a;font-weight:800;border-radius:2px;padding:1px 4px;line-height:1.35;box-decoration-break:clone;-webkit-box-decoration-break:clone}' +
      '.empty{background:#fff;border:1px dashed #b9c9db;border-radius:8px;padding:16px;text-align:center;color:#63788f}' +
      '@media (min-width:720px){.filters{grid-template-columns:repeat(4,1fr);gap:6px 10px}.fitem select{font-size:13px}.card{padding:8px 11px 6px}.gtable col.glabcol{width:96px}.gtable th,.gtable td{padding:4px 6px;font-size:13px}.clb{flex-basis:96px;width:96px}.cvl{font-size:13px}.gtable th.glab{font-size:12px}}' +
      '@media (max-width:520px){' +
      'body{font-size:13px}.top{padding:6px 8px 5px}.t1{font-size:15px}.t2{font-size:11.5px}.wrap{padding:5px 5px 18px}' +
      '.filters{gap:4px 5px;padding:5px 6px}.fitem label{font-size:10px}.fitem select{height:32px;font-size:16px;padding:0 2px}' +
      '.fresult{font-size:11px;margin-bottom:5px}.tip{font-size:11px;padding:5px 6px;line-height:1.5;margin-bottom:6px}' +
      '.card{padding:5px 5px 4px;margin-bottom:6px}.ghead{gap:3px;margin-bottom:3px;padding-bottom:3px}.gmeta{font-size:11px}.gnum{font-size:10.5px}' +
      '.gtable col.glabcol{width:54px}.gtable th,.gtable td{padding:2px 2px;font-size:10.8px;line-height:1.44}' +
      '.gtable th.glab{font-size:10px;line-height:1.35}' +
      '.gtable.cols3 col.glabcol{width:44px}.gtable.cols3 th,.gtable.cols3 td{font-size:9.8px;line-height:1.4;padding:2px 1px}' +
      '.cno{font-size:10px;padding:0 3px}.tag{font-size:9.5px;padding:0 3px}' +
      '.clb{flex-basis:72px;width:72px;font-size:11px}.cvl{font-size:11.8px;line-height:1.48}.crow{padding:1px 0;gap:4px}' +
      '}' +
      '@media print{.top{position:static}.filters{display:none}.fresult{display:none}.card{break-inside:avoid}}';
    var js = '(function(){' +
      'var cards=document.querySelectorAll("main .card"),gq=document.getElementById("f-gq"),ld=document.getElementById("f-leader"),lx=document.getElementById("f-liaison"),st=document.getElementById("f-site"),shown=document.getElementById("shown"),empty=document.getElementById("empty-filter");' +
      'function has(el,attr,val){if(!val)return true;var a=(el.getAttribute(attr)||"").split("|"),i;for(i=0;i<a.length;i++)if(a[i]===val)return true;return false;}' +
      'function apply(){var vg=gq?gq.value:"",vl=ld?ld.value:"",vx=lx?lx.value:"",vs=st?st.value:"",n=0,i,c,ok;for(i=0;i<cards.length;i++){c=cards[i];ok=has(c,"data-gq",vg)&&has(c,"data-leaders",vl)&&has(c,"data-liaisons",vx)&&has(c,"data-sites",vs);c.style.display=ok?"":"none";if(ok)n+=parseInt(c.getAttribute("data-count")||"1",10)||1;}if(shown)shown.innerHTML=String(n);if(empty)empty.style.display=n?"none":"block";}' +
      'function bind(el){if(el)el.addEventListener("change",apply,false);}bind(gq);bind(ld);bind(lx);bind(st);apply();})();';
    return '<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover"><title>' + esc(title) + '</title><style>' + css + '</style></head><body>' +
      '<header class="top"><div class="top-inner">' +
      '<div class="t1">' + esc(title) + '</div>' +
      '<div class="t2">' + esc(dCn || '计划日期未填写') + ' · 共 ' + entries.length + ' 条（点内 ' + dotIn + ' / 点外 ' + dotOut + '）</div>' +
      '</div></header><main class="wrap">' +
      filters +
      '<div class="tip">说明：以下为全部 ' + entries.length + ' 条计划，未省略；按原表格从左到右的列顺序展示未隐藏的有效列，不改写、不折叠，红色字段为重点核对内容；同一负责人同工区的点内/点外配套计划合并在同一张卡片内左右对比。</div>' +
      body + '<div class="empty" id="empty-filter" style="display:none">没有符合筛选条件的计划</div></main><script>' + js + '</script></body></html>';
  }

  function exportCheckPage(data, analysis) {
    var meta = (data && data.meta) || {};
    var workshop = s((analysis && analysis.workshop) || meta.workshop || '计划');
    var dShort = dateShort((analysis && analysis.date) || meta.date || '');
    var html = buildCheckPage(data, analysis);
    var name = cleanFilePart(workshop) + '计划核对表' + (dShort ? '-' + dShort : '') + '.html';
    var blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    download(blob, name);
    return name;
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
    buildCheckPage: buildCheckPage,
    exportCheckPage: exportCheckPage,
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