/* 计划研判系统 · 表格解析模块（作业计划 / 作业计划变更表） */
(function (global) {
  'use strict';

  function s(v) {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(v);
    return String(v).replace(/\r\n/g, '\n').replace(/\u00a0/g, ' ').trim();
  }

  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function excelDate(v) {
    if (typeof v === 'number' && v > 20000 && v < 80000) {
      var d = new Date(Date.UTC(1899, 11, 30) + Math.round(v * 86400000));
      return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
    }
    var t = s(v);
    var m = t.match(/(\d{4})[-\/.年](\d{1,2})[-\/.月](\d{1,2})/);
    if (m) return m[1] + '-' + pad2(parseInt(m[2], 10)) + '-' + pad2(parseInt(m[3], 10));
    return t;
  }

  function cellText(name, val) {
    var n = s(name);
    if (/日期/.test(n)) return excelDate(val);
    if (/时间/.test(n)) return fmtFraction(val);
    return s(val);
  }

  function fmtFraction(v) {
    if (typeof v === 'number') {
      var total = Math.round(v * 24 * 60);
      if (total >= 24 * 60) total = total % (24 * 60);
      return pad2(Math.floor(total / 60)) + ':' + pad2(total % 60);
    }
    return s(v);
  }

  function parseTimeRange(text) {
    var t = s(text);
    var m = t.match(/(\d{1,2})\s*[:：]\s*(\d{2})\s*[-—–~～至]\s*(次日\s*)?(\d{1,2})\s*[:：]\s*(\d{2})/);
    if (!m) return { start: null, end: null, durMin: null };
    var a = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
    var b = parseInt(m[4], 10) * 60 + parseInt(m[5], 10);
    if (m[3] || b <= a) b += 1440;
    return { start: a, end: b, durMin: b - a };
  }

  function fmtMin(m) {
    if (m === null || m === undefined) return '';
    var day = Math.floor(m / 1440);
    var r = m % 1440;
    var t = pad2(Math.floor(r / 60)) + ':' + pad2(r % 60);
    return day > 0 ? '次日 ' + t : t;
  }

  function cleanName(n) {
    return s(n).replace(/[（(][^（()）]*[)）]/g, '').trim();
  }

  function itemCount(text) {
    var m = s(text).match(/计划\s*[:：]/g);
    return m ? m.length : 0;
  }

  var PLAN_ALIASES = {
    approval: ['审批状态', '审批情况', '计划审批状态', '审批'],
    windowNo: ['天窗号', '天窗编号', '天窗'],
    placeShort: ['作业地点简称', '地点简称']
  };

  function headerIndex(rows) {
    for (var i = 0; i < Math.min(rows.length, 12); i++) {
      var r = rows[i] || [];
      var joined = r.map(s).join('|');
      if (joined.indexOf('序号') >= 0 && joined.indexOf('工区') >= 0 && joined.indexOf('作业时段') >= 0) return i;
    }
    return -1;
  }

  function changeHeaderIndex(rows) {
    for (var i = 0; i < Math.min(rows.length, 12); i++) {
      var r = rows[i] || [];
      var joined = r.map(s).join('|');
      if (joined.indexOf('编制单位') >= 0 && joined.indexOf('变更原因') >= 0) return i;
    }
    return -1;
  }

  function parsePlanRows(rows, hiddenMap) {
    hiddenMap = hiddenMap || {};
    var hi = headerIndex(rows);
    if (hi < 0) throw new Error('未找到作业计划表头（需包含“序号、工区、作业时段”等列）');
    var hdr = rows[hi] || [];
    var map = {};
    var headerNames = [];
    for (var c = 0; c < hdr.length; c++) {
      var name = s(hdr[c]);
      headerNames.push(name);
      if (name && map[name] === undefined) map[name] = c;
    }
    function col(names, fallback) {
      if (typeof names === 'string') names = [names];
      for (var i = 0; i < names.length; i++) if (map[names[i]] !== undefined) return map[names[i]];
      return fallback === undefined ? -1 : fallback;
    }
    function val(row, names, fallback) {
      var idx = col(names, fallback);
      return idx >= 0 ? s(row[idx]) : '';
    }
    var out = [];
    for (var r = hi + 1; r < rows.length; r++) {
      var row = rows[r] || [];
      var seqTxt = val(row, '序号');
      var gq = val(row, '工区');
      var timeText = val(row, '作业时段');
      if (!gq && !timeText && !seqTxt) continue;
      if (!gq && !timeText) continue;
      var seqNum = parseInt(seqTxt, 10);
      var seq = isNaN(seqNum) ? (out.length + 1) : seqNum;
      var tr = parseTimeRange(timeText);
      var workType = val(row, '作业类型');
      var approval = val(row, PLAN_ALIASES.approval, 44);
      var cells = {}, cellsRaw = {}, cols = [];
      for (var j = 0; j < headerNames.length; j++) {
        if (!headerNames[j]) continue;
        var cv = cellText(headerNames[j], row[j]);
        cells[headerNames[j]] = cv;
        cellsRaw[headerNames[j]] = row[j];
        cols.push({ name: headerNames[j], value: cv, raw: row[j], hidden: !!hiddenMap[j] });
      }
      var plan = {
        key: 'P' + (seq < 10 ? '0' + seq : seq),
        kind: 'plan',
        seq: seq,
        workshop: val(row, '车间'),
        gq: gq,
        source: val(row, '来源'),
        dateRaw: row[col('作业日期', 5)],
        date: excelDate(row[col('作业日期', 5)]),
        coop: val(row, '配合单位'),
        nonRailCoop: val(row, '非工务配合单位'),
        line: val(row, '线名'),
        direction: val(row, '行别'),
        position: val(row, '作业位置'),
        section: val(row, '作业区段'),
        place: val(row, '作业地点'),
        planType: val(row, '计划类型'),
        workType: workType,
        dotIn: workType.indexOf('点内') >= 0,
        statusSub: (workType.split('|')[1] || '').trim(),
        category: val(row, '作业类别'),
        level: val(row, '作业等级'),
        influence: val(row, '影响范围'),
        timeText: timeText,
        start: tr.start,
        end: tr.end,
        durMin: tr.durMin,
        disease: val(row, '项目病害'),
        itemsText: val(row, '作业项目'),
        planScheme: val(row, '作业方案'),
        itemCount: itemCount(val(row, '作业项目')),
        tools: val(row, '作业机具'),
        leader: val(row, ['负责人', '作业负责人']),
        deputyLeader: val(row, ['带班人', '带班负责人']),
        liaison: val(row, ['驻站联络员', '驻站防护人', '驻站防护员', '驻站']),
        station: val(row, '登记站'),
        siteGuard: val(row, ['现场', '现场防护员', '现场防护人', '现场防护']),
        farGuard: val(row, ['远方', '远方防护员', '远方防护人', '远方防护']),
        midGuard: val(row, ['中间', '中间联络人', '中间联络员', '中间联络']),
        staff: val(row, '职工数'),
        labor: val(row, '劳务工'),
        personnel: val(row, '作业人员'),
        inPos: val(row, '进网位置'),
        outPos: val(row, '出网位置'),
        extraPassage: val(row, '补充通道'),
        crossLine: val(row, '跨线位置'),
        note: val(row, '补充说明'),
        approval: approval,
        windowNo: val(row, PLAN_ALIASES.windowNo, 47).replace(/\.0$/, ''),
        placeShort: val(row, PLAN_ALIASES.placeShort, 61),
        reporter: val(row, ['填报人'], 49),
        reportTime: fmtFraction(row[col(['填报时间'], 50)]),
        transport: val(row, ['交通方式'], 42),
        lineType: val(row, ['线路类型'], 46),
        headerNames: headerNames,
        cells: cells,
        cellsRaw: cellsRaw,
        cols: cols
      };
      out.push(plan);
    }
    return out;
  }

  function parseChangeRows(rows, hiddenMap) {
    hiddenMap = hiddenMap || {};
    var hi = changeHeaderIndex(rows);
    if (hi < 0) throw new Error('未找到作业计划变更表表头（需包含“编制单位、变更原因”等列）');
    var hdr = rows[hi] || [];
    var map = {};
    var headerNames = [];
    for (var c = 0; c < hdr.length; c++) {
      var name = s(hdr[c]);
      headerNames.push(name);
      if (name && map[name] === undefined) map[name] = c;
    }
    function idx(names) {
      if (typeof names === 'string') names = [names];
      for (var i = 0; i < names.length; i++) if (map[names[i]] !== undefined) return map[names[i]];
      return -1;
    }
    function val(row, names) {
      var i = idx(names);
      return i >= 0 ? s(row[i]) : '';
    }
    function raw(row, names) {
      var i = idx(names);
      return i >= 0 ? row[i] : '';
    }
    var out = [];
    for (var r = hi + 1; r < rows.length; r++) {
      var row = rows[r] || [];
      var seqTxt = val(row, '序号');
      var leader = val(row, '作业负责人');
      var gq = val(row, '所属单位');
      var timeText = val(row, '作业时段');
      if (!seqTxt && !leader && !gq && !timeText) continue;
      var seqNum = parseInt(seqTxt, 10);
      var seq = isNaN(seqNum) ? (out.length + 1) : seqNum;
      var tr = parseTimeRange(timeText);
      var dotType = val(row, '点内点外');
      var cells = {};
      var cellsRaw = {};
      var cols = [];
      for (var j = 0; j < headerNames.length; j++) {
        if (!headerNames[j]) continue;
        var chv = cellText(headerNames[j], row[j]);
        cells[headerNames[j]] = chv;
        cellsRaw[headerNames[j]] = row[j];
        cols.push({ name: headerNames[j], value: chv, raw: row[j], hidden: !!hiddenMap[j] });
      }
      var entry = {
        key: 'C' + (seq < 10 ? '0' + seq : seq),
        kind: 'change',
        seq: seq,
        workshop: val(row, '编制单位'),
        gq: gq,
        planStatus: val(row, '计划状态'),
        planStatusRaw: raw(row, '计划状态'),
        workNo: val(row, '作业号'),
        source: val(row, '计划来源'),
        dateRaw: raw(row, '作业日期'),
        date: excelDate(raw(row, '作业日期')),
        leader: leader,
        shift: val(row, '班次'),
        category: val(row, '作业类别'),
        level: val(row, '作业等级'),
        line: val(row, '线名'),
        direction: val(row, '行别'),
        position: val(row, '作业位置'),
        workType: dotType,
        dotIn: dotType.indexOf('点内') >= 0,
        statusSub: (dotType.split('|')[1] || '').trim(),
        dailyNo: val(row, '日计划号'),
        limit: val(row, '限界'),
        itemsText: val(row, '作业项目'),
        planScheme: '',
        itemCount: itemCount(val(row, '作业项目')),
        place: val(row, '作业地点'),
        timeText: timeText,
        start: tr.start,
        end: tr.end,
        durMin: tr.durMin,
        influence: val(row, '影响范围'),
        inPos: val(row, '上道位置'),
        outPos: val(row, '下道位置'),
        station: val(row, '登记站'),
        section: val(row, '作业区段'),
        cartOrder: val(row, '小车令'),
        staff: val(row, '职工数'),
        labor: val(row, '劳务工'),
        deputyLeader: val(row, '带班人'),
        tools: val(row, '机具'),
        coop: val(row, '配合单位'),
        nonRailCoop: val(row, '非工务配合单位'),
        liaison: val(row, '驻站防护人'),
        siteGuard: val(row, '现场防护人'),
        farGuard: val(row, '远方防护人'),
        midGuard: val(row, '中间联络人'),
        risk: val(row, '风险等级'),
        stayCount: val(row, '工区留守人数'),
        duty: val(row, '工区值班人'),
        reason: val(row, '变更原因'),
        origNo: val(row, '原计划编号'),
        wsWatcher: val(row, '车间盯控人'),
        wsApprover: val(row, '车间审批人'),
        wsReportTimeRaw: raw(row, '车间审核上报时间'),
        wsReportTime: fmtFraction(raw(row, '车间审核上报时间')),
        depotWatcher: val(row, '段盯控人'),
        depotApprover: val(row, '段审批人'),
        depotTimeRaw: raw(row, '段审批时间'),
        depotTime: fmtFraction(raw(row, '段审批时间')),
        chief: val(row, '主管副段长/安调主任'),
        approval: '',
        windowNo: '',
        note: '',
        placeShort: '',
        sectionShort: '',
        crossLine: '',
        headerNames: headerNames,
        cells: cells,
        cellsRaw: cellsRaw,
        cols: cols
      };
      out.push(entry);
    }
    return out;
  }

  function detectKind(rows) {
    for (var i = 0; i < Math.min(rows.length, 12); i++) {
      var joined = (rows[i] || []).map(s).join('|');
      if (joined.indexOf('变更原因') >= 0 && (joined.indexOf('编制单位') >= 0 || joined.indexOf('车间审批人') >= 0)) return 'change';
      if (joined.indexOf('作业时段') >= 0 && (joined.indexOf('工区') >= 0 || joined.indexOf('作业项目') >= 0)) return 'plan';
    }
    return '';
  }

  function hiddenColMap(ws) {
    var map = {};
    var cols = ws && ws['!cols'] || [];
    for (var i = 0; i < cols.length; i++) {
      var c = cols[i];
      if (!c) continue;
      if (c.hidden === true || c.hidden === 1 || c.hidden === '1' || c.wch === 0 || c.width === 0 || c.wpx === 0) map[i] = true;
    }
    return map;
  }

  function parseWorkbook(wb, kind) {
    if (!wb || !wb.SheetNames || !wb.SheetNames.length) throw new Error('表格中没有工作表');
    var ws = wb.Sheets[wb.SheetNames[0]];
    var rows = global.XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
    var hiddenMap = hiddenColMap(ws);
    if (kind === 'change') return parseChangeRows(rows, hiddenMap);
    return parsePlanRows(rows, hiddenMap);
  }

  /* ============ 具体作业地点识别 ============ */
  function cleanTail(t) {
    return s(t).replace(/^[、，,;；。.\s]+/, '').replace(/[、，,;；。.\s]+$/, '');
  }

  function locDetail(e) {
    e = e || {};
    var lineText = s(e.line) ? s(e.line) + '线' : '';
    var dir = s(e.direction).replace(/^站内下$/, '站内下行').replace(/^站内上$/, '站内上行').replace(/^单$/, '单线');
    var pos = s(e.position);
    var prefixParts = [];
    if (lineText) prefixParts.push(lineText);
    if (dir) {
      if (pos && dir.indexOf(pos) >= 0) prefixParts.push(dir);
      else if (!(dir === '站内' && pos.indexOf('站内') >= 0)) prefixParts.push(dir);
    }
    if (pos && !(dir && dir.indexOf(pos) >= 0)) prefixParts.push(pos);
    var prefix = prefixParts.join(' · ');

    // 1. 优先识别“具体位置 / 具体作业地点 / 实际位置”等明示字眼后面的地点
    var fields = [e.place, e.placeShort, e.section, e.note, e.planScheme, e.itemsText, e.reason];
    for (var i = 0; i < fields.length; i++) {
      var ft = s(fields[i]);
      if (!ft) continue;
      var mm = ft.match(/(?:具体位置|具体作业地点|具体地点|作业地点具体(?:为|是)?|实际位置)\s*[:：为是]?\s*([^\n；;。]+)/);
      if (mm && s(mm[1])) {
        var spec = s(mm[1]).replace(/^[:：为是]\s*/, '');
        return (prefix ? prefix + ' · ' : '') + spec;
      }
    }

    var placeFull = s(e.place);
    var lines = placeFull.split('\n').map(s).filter(Boolean);
    var first = lines[0] || '';
    var body = first;
    var ci = body.search(/[:：]/);
    if (ci >= 0) body = body.slice(ci + 1);
    body = body.replace(/\s+/g, '').replace(/[﹢＋]/g, '+');

    var stockM = body.match(/股道编号\s*[:：]\s*([\s\S]*?)(?=道岔编号|线路\s*[:：]|$)/);
    var stock = stockM ? cleanTail(stockM[1]) : '';
    var swM = body.match(/道岔编号\s*[:：]\s*([\s\S]*?)(?=线路\s*[:：]|股道编号|$)/);
    var sw = swM ? cleanTail(swM[1]) : '';
    if (sw) sw = sw.replace(/(\d+)\.(\d+)/g, function (m, a, b) { return a + '#、' + b + '#'; });
    var rtM = body.match(/线路\s*[:：]\s*([\s\S]*?)(?=股道编号|道岔编号|$)/);
    var route = rtM ? cleanTail(rtM[1]) : '';

    var mMark = body.search(/(?:股道编号|道岔编号|线路)\s*[:：]/);
    var pre = mMark >= 0 ? body.slice(0, mMark) : body;

    var kRange = '';
    var km = pre.match(/(?:K|k)\s*(\d+)\s*\+\s*(\d+)\s*(?:至|—|–|-|~|～)\s*(?:K|k)?\s*(\d+)\s*\+\s*(\d+)/);
    if (km) {
      kRange = 'K' + km[1] + '+' + km[2] + '—K' + km[3] + '+' + km[4];
      pre = pre.replace(km[0], '');
    } else {
      var k1 = pre.match(/(?:K|k)\s*(\d+)\s*\+\s*(\d+)/);
      if (k1) { kRange = 'K' + k1[1] + '+' + k1[2]; pre = pre.replace(k1[0], ''); }
    }

    var pdir = '';
    var dm = pre.match(/(上行|下行)/);
    if (dm) { pdir = dm[1]; pre = pre.replace(dm[0], ''); }
    pre = pre.replace(/站内|区间|上道|非上道|单线|单行|双线|双行|股道|线路/g, '').replace(/[+＋]/g, '').replace(/\s+/g, '');
    var station = cleanTail(pre).replace(/车站/g, '站');

    var zone = '';
    var allText = placeFull + '\n' + s(e.placeShort);
    var zones = [], zre = /（([^（）]{1,12})）/g, zm;
    while ((zm = zre.exec(allText))) {
      var z = s(zm[1]);
      if (/区$|道$/.test(z)) zones.push(z);
    }
    for (var zi = 0; zi < zones.length; zi++) if (/区$/.test(zones[zi])) { zone = zones[zi]; break; }
    if (!zone) {
      for (var zj = 0; zj < zones.length; zj++) {
        if (!/道$/.test(zones[zj])) continue;
        var core = zones[zj].replace(/道$/, '');
        if (stock && (stock === core || stock.split(/[、,，]/).indexOf(core) >= 0)) continue;
        zone = zones[zj]; break;
      }
    }

    var base = station || s(e.section) || s(e.station) || (lines[1] || '');
    if (zone) base += '（' + zone + '）';
    if (pdir && dir.indexOf(pdir) < 0) base += ' ' + pdir;
    if (kRange) base += ' ' + kRange;

    var details = [];
    if (stock) details.push('股道：' + stock);
    if (sw) details.push('道岔：' + sw);
    if (route) details.push('线路：' + route);
    var detail = base + (details.length ? '｜' + details.join('；') : '');
    if (!detail) detail = s(e.placeShort) || s(e.place) || '—';
    return (prefix ? prefix + ' · ' : '') + detail;
  }

  var api = {
    parseWorkbook: parseWorkbook,
    detectKind: detectKind,
    parsePlanRows: parsePlanRows,
    parseChangeRows: parseChangeRows,
    parseTimeRange: parseTimeRange,
    fmtMin: fmtMin,
    fmtFraction: fmtFraction,
    excelDate: excelDate,
    cleanName: cleanName,
    itemCount: itemCount,
    locDetail: locDetail
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.JYJParser = api;
})(typeof window !== 'undefined' ? window : globalThis);