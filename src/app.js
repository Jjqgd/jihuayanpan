/* 计划研判系统 · 界面与交互 */
(function () {
  'use strict';
  var R = window.JYJRules, EX = window.JYJExport, P = window.JYJParser;
  var LS_KEY = 'jhyj_v2';
  var KW_KEY = 'jhyj_scheme_kw_v2';
  var OLD_KW_KEY = 'jhyj_scheme_kw_v1';
  var LEGACY_WORK_KW = ['起道', '起拨', '捣固', '改道', '拨道', '轨距调整', '调整轨距', '整理道床', '匀砟', '垫抽木片', '垫木片', '补充道砟', '方正轨枕', '抽换轨枕', '打磨', '磨光', '更换', '整修', '防断', '巡检', '检查', '探伤', '测量', '涂油', '砍枝', '除草', '打药', '紧固', '补充', '方正', '调整', '复紧'];
  var PR_KEY = 'jhyj_post_rules_v2';
  var CR_KEY = 'jhyj_conflict_rules_v2';
  var RISK_KEY = 'jhyj_risk_rules_v1';
  var RISK_VER_KEY = 'jhyj_risk_ver';
  var RISK_VER = '2';
  var RANK_KEY = 'jhyj_rank_tiers_v2';
  var LOGO_KEY = 'jhyj_brand_logo_v2';
  var UNIT_KEY = 'jhyj_unit_name_v1';
  var DEFAULT_UNIT_NAME = '九江桥工段 · 湖口线路车间';
  var APP_VERSION = '1.0.8';
  var APP_UPDATES = [
    { version: '1.0.8', date: '2026-12-25', items: [
      '新增并完善研判规则：补充说明跨线人数与职工、劳务工总人数一致；作业机具列有头灯时，头灯数量与职工、劳务工总人数一致（机具未列头灯不研判）；补充说明“小车防护”后人员须包含在现场防护列；项目病害含转辙、可动心或补充说明含电务时，非工务配合单位须含电务段；作业机具或补充说明出现砍枝、除草、打药时，作业项目须列对应字眼；作业门进网位置、出网位置及补充通道里程须在作业地点里程范围内（支持多里程区段）；涉及动道作业须配轨温计；补充说明防护备品套数须与现场防护人数一致。',
      '行别为站内的点内计划，按站内施工方案词库（默认：大机）和站内作业方案词库（默认：换轨、护轨、尖轨、换岔、基本轨、岔心、钢轨）提醒，词库可在后台维护。',
      '优化旧电脑启动性能：表格解析组件改为首次导入或导出时按需加载，桌面软件跳过启动页并关闭不必要的后台组件，降低启动卡顿。',
      '适配多种电脑屏幕：窗口启动大小自动按屏幕可用区域调整；小屏、常规屏、宽屏和高分屏自适应布局，宽屏自动加宽并切换三列卡片，矮屏压缩顶栏和间距，窗口自由缩放不横向溢出。'
    ] },
    { version: '1.0.7', date: '2026-12-23', items: ['作业方案默认关键词调整为：起道、起拨、捣固、改道、拨道、轨距调整、调整轨距、方正轨枕、抽换轨枕、清挖翻浆、清筛、破底；新增补充说明“执法仪：编号（姓名）”后括号内人员与驻站、现场列姓名核对，驻站或现场列包含括号内姓名即视为一致，不包含时提醒；新增补充说明写有“小车负责人”但作业机具没有四轮平板小车、平板车、轨检仪时的提醒；领导汇报极简报、完整版及复制概要、导出文档自动补充识别补充说明中“作业地点、作业位置、位置”字眼后面的位置。'] },
    { version: '1.0.6', date: '2026-12-23', items: ['导出核对页计划日期统一显示为年月日格式（兼容旧缓存中的 Excel 日期数字）；“作业地点”字段取消红字加粗；作业等级内容改为加粗标黄；补充说明里的“作业地点”字眼及其后地点内容保持标红，并新增“动火方案”标红。'] },
    { version: '1.0.5', date: '2026-12-23', items: ['导出核对页读取原表隐藏列设置，隐藏列不再显示（按原表从左到右展示未隐藏的有效列，项目病害等可见列完整保留）；同一负责人同工区的点内/点外配套计划改为在同一张卡片内左右分栏对比查看；页面宽度自适应电脑与手机，手机窄屏适配不横向溢出；驻站、现场、远方等防护列继续标红。'] },
    { version: '1.0.4', date: '2026-12-23', items: ['导出核对页恢复“项目病害”并展示原表格全部非空列（按原表从左到右列顺序，不改写、不折叠）；去掉无意义的“已核对”勾选和进度统计；同一负责人同工区的点内/点外配套计划合并到同一张卡片内对比；页面顶部新增工区、负责人、驻站、现场筛选；确认离线单文件导出不依赖外网。'] },
    { version: '1.0.3', date: '2026-12-23', items: ['后台维护的版本号与历次更新记录支持折叠；导出核对页改为按原表格从左到右的列顺序展示关键列，不改写、不合并、不折叠，全部计划平铺展示，版面更紧凑。'] },
    { version: '1.0.2', date: '2026-12-23', items: ['新增“导出核对页（发群）”功能：离线生成单文件手机竖版核对页面，全部计划逐条展示不省略；负责人、行别、登记站、防护员、补充说明里的“作业地点”字眼、小车方案、作业方案、非工务配合单位内容标红提醒；支持逐条勾选“已核对”并自动统计进度。'] },
    { version: '1.0.1', date: '2026-12-22', items: ['新增驻站联络员与主防护员配比研判、同负责人重叠计划现场防护员一致性核对；优化启动动画、应用图标及手机端界面适配。'] },
    { version: '1.0.0', date: '2026-12-22', items: ['首个版本：支持作业计划表/变更表导入、负责人岗位匹配、时段冲突、防护冲突、行别盯控、方案提醒、汇报概括和后台配置统一模板维护。'] }
  ];
  var state = { data: null, analysis: null, tab: 'plans', ftype: 'all', gq: 'all', fgq: 'all', sev: 'all', fkind: 'all', briefRisk: 'brief', logo: '', defaultLogo: '', unitName: DEFAULT_UNIT_NAME, findMap: {}, schemes: null, pendingAdminImport: '' };
  var WEEK = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];

  function $(id) { return document.getElementById(id); }
  // 表格解析组件按需加载：启动时只当普通文本存放，首次导入/导出表格时才执行，减少启动 CPU 占用
  function ensureXlsx() {
    if (window.XLSX && window.XLSX.utils) return;
    var holder = $('xlsx-lib');
    if (!holder) throw new Error('表格解析组件未找到');
    var sc = document.createElement('script');
    sc.textContent = holder.textContent;
    document.head.appendChild(sc);
    if (!window.XLSX || !window.XLSX.utils) throw new Error('表格解析组件加载失败');
  }
  function esc(v) {
    return String(v === null || v === undefined ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function s(v) { return v === null || v === undefined ? '' : String(v).trim(); }
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toast._tm);
    toast._tm = setTimeout(function () { t.classList.remove('show'); }, 2200);
  }
  function isPlusApp() {
    return typeof window !== 'undefined' && window.plus && window.plus.io;
  }
  function saveBlobInApp(blob, name, okMsg) {
    function writeTo(url, cb) {
      window.plus.io.resolveLocalFileSystemURL(url, function (root) {
        root.getFile(name, { create: true }, function (fe) {
          fe.createWriter(function (w) {
            w.onwrite = function () { cb(fe.fullPath); };
            w.onerror = function () { cb(null); };
            w.write(blob);
          }, function () { cb(null); });
        }, function () { cb(null); });
      }, function () { cb(null); });
    }
    writeTo('_downloads/', function (p) {
      if (!p) { toast('保存失败，请检查存储权限'); return; }
      toast(okMsg || ('已保存到手机：' + name));
      writeTo('file:///storage/emulated/0/Download/', function () {});
      if (window.plus.nativeUI && window.plus.nativeUI.confirm && window.plus.runtime && window.plus.runtime.openFile) {
        window.plus.nativeUI.confirm('文件已保存：' + name + '\n是否打开查看？', function (e) {
          if (e.index === 0) {
            try { window.plus.runtime.openFile(p, function () {}, function () {}); } catch (err) {}
          }
        }, '导出完成', ['打开', '先不用']);
      }
    });
  }
  function saveWorkbook(wb, filename, okMsg) {
    ensureXlsx();
    if (isPlusApp()) {
      try {
        var blob = XLSX.write(wb, { bookType: 'xlsx', type: 'blob' });
        saveBlobInApp(blob, filename, okMsg);
        return;
      } catch (e) {}
    }
    XLSX.writeFile(wb, filename);
    toast(okMsg || ('已导出：' + filename));
  }
  function templateName(kind) { return kind === 'change' ? '作业计划变更表' : '作业计划表'; }
  function sevCls(level) { return level === '严重' ? 'sev-serious' : level === '关注' ? 'sev-warn' : 'sev-info'; }
  function shortType(f) {
    if (f.type === 'positionMismatch') return '岗位不匹配';
    if (f.type === 'leaderConflict') return '负责人冲突';
    if (f.type === 'directionMismatch') return '行别不一致';
    if (f.type === 'guardRatio') return '配比超限';
    if (f.type === 'guardLeaderGuardDiff') return '防护员不一致';
    if (f.type === 'guardNoteMismatch') return '执法仪人员不一致';
    if (f.type === 'cartToolMissing') return '小车机具不匹配';
    if (f.type === 'crossLineCountMismatch') return '跨线人数不符';
    if (f.type === 'headlampCountMismatch') return '头灯数量不符';
    if (f.type === 'cartGuardMismatch') return '小车防护不符';
    if (f.type === 'electricCoopMissing') return '电务单位未填';
    if (f.type === 'vegetationItemMissing') return '作业项目缺项';
    if (f.type === 'mileageOutOfRange') return '里程超范围';
    if (f.type === 'trackThermometerMissing') return '缺轨温计';
    if (f.type === 'guardSupplyMismatch') return '备品套数不符';
    return '防护冲突';
  }

  /* ---------- 数据存取 ---------- */
  function save() {
    try {
      if (state.data) localStorage.setItem(LS_KEY, JSON.stringify(state.data));
      else localStorage.removeItem(LS_KEY);
    } catch (e) { /* 本地存储不可用时忽略 */ }
  }
  function load() {
    try {
      var raw = localStorage.getItem(LS_KEY);
      if (!raw) return;
      var d = JSON.parse(raw);
      if (d && d.entries && d.entries.length) {
        state.data = d;
        state.analysis = R.analyze(d.entries, d.meta || {});
        state.schemes = R.detectSchemes(d.entries);
      }
    } catch (e) { state.data = null; state.analysis = null; }
  }
  function loadSchemeKw() {
    try {
      function migrateLegacy(cfg) {
        if (!cfg) return cfg;
        if (Object.prototype.toString.call(cfg.work) === '[object Array]' && cfg.work.join('|') === LEGACY_WORK_KW.join('|')) {
          cfg.work = R.DEFAULT_SCHEME_KW.work.slice();
        }
        return cfg;
      }
      var raw = localStorage.getItem(KW_KEY);
      if (raw) {
        var cfg = migrateLegacy(JSON.parse(raw));
        R.setSchemeKw(cfg);
        persistSchemeKw();
        return;
      }
      var old = localStorage.getItem(OLD_KW_KEY);
      if (old) {
        var oldCfg = migrateLegacy(JSON.parse(old));
        R.setSchemeKw(oldCfg);
        persistSchemeKw();
        localStorage.removeItem(OLD_KW_KEY);
      }
    } catch (e) { /* 词库读取失败时使用默认词库 */ }
  }
  function persistSchemeKw() {
    try { localStorage.setItem(KW_KEY, JSON.stringify(R.getSchemeKw())); } catch (e) { /* 忽略存储异常 */ }
  }
  function readKwInput(id) {
    var el = $(id);
    if (!el) return [];
    return s(el.value).split(/[、,，;；\s]+/).map(function (x) { return s(x); }).filter(Boolean);
  }
  function loadPostRules() {
    try {
      var raw = localStorage.getItem(PR_KEY);
      if (raw) R.setPostRules(JSON.parse(raw));
    } catch (e) { /* 读取失败时使用默认对照表 */ }
  }
  function persistPostRules() {
    try { localStorage.setItem(PR_KEY, JSON.stringify(R.getPostRules())); } catch (e) { /* 忽略存储异常 */ }
  }
  function loadConflictRules() {
    try {
      var raw = localStorage.getItem(CR_KEY);
      if (raw) R.setConflictRules(JSON.parse(raw));
    } catch (e) { /* 读取失败时使用默认冲突规则 */ }
  }
  function persistConflictRules() {
    try { localStorage.setItem(CR_KEY, JSON.stringify(R.getConflictRules())); } catch (e) { /* 忽略存储异常 */ }
  }
  function loadRankTiers() {
    try {
      var raw = localStorage.getItem(RANK_KEY);
      if (raw) R.setRankTiers(JSON.parse(raw));
    } catch (e) { /* 读取失败时使用默认岗位层级 */ }
  }
  function persistRankTiers() {
    try { localStorage.setItem(RANK_KEY, JSON.stringify(R.getRankTiers())); } catch (e) { /* 忽略存储异常 */ }
  }
  function loadRiskRules() {
    try {
      var raw = localStorage.getItem(RISK_KEY);
      if (raw) {
        var rows = JSON.parse(raw);
        // 风险库升级：旧版已保存配置自动补齐新增的内置风险项（只补一次，已有编号不覆盖）
        try {
          if (rows && rows.length && localStorage.getItem(RISK_VER_KEY) !== RISK_VER) {
            var have = {};
            rows.forEach(function (r) { if (r && r.key) have[r.key] = 1; });
            R.getRiskRules().forEach(function (d) { if (d && d.key && !have[d.key]) rows.push(d); });
            localStorage.setItem(RISK_KEY, JSON.stringify(rows));
            localStorage.setItem(RISK_VER_KEY, RISK_VER);
          }
        } catch (e2) { /* 忽略升级异常 */ }
        R.setRiskRules(rows);
      }
    } catch (e) { /* 读取失败时使用默认风险提示词库 */ }
  }
  function persistRiskRules() {
    try {
      localStorage.setItem(RISK_KEY, JSON.stringify(R.getRiskRules()));
      localStorage.setItem(RISK_VER_KEY, RISK_VER);
    } catch (e) { /* 忽略存储异常 */ }
  }
  function loadBrand() {
    try {
      var logo = localStorage.getItem(LOGO_KEY);
      if (logo && /^data:image\//.test(logo)) state.logo = logo;
      var unit = localStorage.getItem(UNIT_KEY);
      if (unit && s(unit)) state.unitName = s(unit);
    } catch (e) { /* 读取失败时使用默认段徽和单位 */ }
  }
  function applyBrand() {
    var logoEl = $('logo');
    if (logoEl && state.logo) logoEl.src = state.logo;
  }
  function persistBrandLogo() {
    try { localStorage.setItem(LOGO_KEY, state.logo); } catch (e) { /* 忽略存储异常 */ }
  }
  function persistUnitName() {
    try { localStorage.setItem(UNIT_KEY, state.unitName); } catch (e) { /* 忽略存储异常 */ }
  }
  function refreshAnalysisAfterPostRules() {
    if (state.data && state.data.entries && state.data.entries.length) {
      state.analysis = R.analyze(state.data.entries, state.data.meta || {});
      state.ftype = 'all'; state.gq = 'all'; state.fgq = 'all'; state.sev = 'all'; state.fkind = 'all';
      buildFindMap();
    } else {
      state.analysis = null;
      state.findMap = {};
    }
  }
  function refreshSchemesAfterKw() {
    if (state.data) state.schemes = R.detectSchemes(state.data.entries);
  }
  function setData(data) {
    state.data = data;
    state.ftype = 'all'; state.gq = 'all'; state.fgq = 'all'; state.sev = 'all'; state.fkind = 'all';
    if (data && data.entries && data.entries.length) {
      state.analysis = R.analyze(data.entries, data.meta || {});
      state.schemes = R.detectSchemes(data.entries);
      buildFindMap();
    } else { state.analysis = null; state.schemes = null; state.findMap = {}; }
    save();
  }
  function buildFindMap() {
    state.findMap = {};
    if (state.analysis) state.analysis.findings.forEach(function (f) { state.findMap[f.id] = f; });
  }

  /* ---------- 顶栏 / 导航 ---------- */
  function renderHeader() {
    var d = state.data, meta = d ? (d.meta || {}) : {};
    var sub = state.unitName || DEFAULT_UNIT_NAME;
    var md = '待导入', wk = '作业计划';
    if (d) {
      var date = state.analysis.date || meta.date || '';
      var m = s(date).match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (m) {
        md = parseInt(m[2], 10) + '月' + parseInt(m[3], 10) + '日';
      } else if (date) {
        md = EX.dateCn(date);
      }
      wk = '计划日期';
    }
    $('hdr-sub').textContent = sub;
    $('hdr-md').textContent = md;
    $('hdr-week').textContent = wk;
    var topImp = $('top-import-btn');
    if (topImp) topImp.textContent = d ? '更换计划表' : '导入计划表';
    var cntPlan = $('cnt-plan'), cntFind = $('cnt-finding');
    cntPlan.textContent = d ? String(d.entries.length) : '0';
    var nf = state.analysis ? state.analysis.findings.length : 0;
    cntFind.textContent = String(nf);
    cntFind.classList.toggle('alert', nf > 0);
    var sCnt = 0;
    if (state.schemes) {
      var smap = {};
      state.schemes.forEach(function (g) { g.confirmed.concat(g.check).forEach(function (it) { smap[it.key] = 1; }); });
      sCnt = Object.keys(smap).length;
    }
    var cntScheme = $('cnt-scheme');
    if (cntScheme) { cntScheme.textContent = String(sCnt); cntScheme.classList.toggle('alert', sCnt > 0); }
    document.title = d ? ('计划研判系统 · ' + (meta.workshop || '') + ' ' + (state.analysis.date || '')) : '计划研判系统';
    var btns = document.querySelectorAll('.nav-btn');
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle('active', btns[i].getAttribute('data-tab') === state.tab);
  }

  function emptyHtml() {
    return '<div class="empty">' +
      '<div class="empty-ic">计</div>' +
      '<h3>导入作业计划开始研判</h3>' +
      '<p>支持作业计划表和作业计划变更表两种模板，一次导入一张表，系统自动识别；导入后顶栏仍可随时“更换计划表”。导入后自动核对：负责人岗位与作业项目是否匹配、同一时段负责人/带班人是否冲突、驻站/现场/远方等防护人员是否冲突、补充说明执法仪后括号内人员与驻站/现场列姓名是否一致、补充说明写有小车负责人但工机具没有四轮平板小车/平板车/轨检仪、补充说明跨线人数与职工和劳务工总人数不一致、作业机具列有头灯时头灯数量与总人数不一致（机具未列头灯不研判）、补充说明“小车防护”人名不在现场防护列、转辙/可动心/电务作业非工务配合单位未填电务段、工机具或补充说明有砍枝除草打药但作业项目未列、进网/出网/补充通道里程超出作业地点范围、动道作业未列轨温计、补充说明防护备品套数与现场防护人数不一致、行别列与作业地点行别是否一致（盯控点）；同一工区同一大时间段内有点内外配套计划且计划文字写明“小车方案”时，只提醒点内计划的小车方案（点外计划不提示），点内计划文字写有“小车方案/动火方案/作业方案/动道方案（动道）”或注明“灭火器”的自动提醒，并对行别含“上/下”的点内计划按后台词库提示作业方案、施工方案；并生成只含“工区在哪里干啥+风险提示”的领导汇报概要。</p>' +
      '<div class="btn-row"><button class="btn primary" data-action="import">导入计划表</button><button class="btn ghost" data-action="load-example">载入12月22日示例</button></div>' +
      '</div>';
  }

  /* ---------- 计划页 ---------- */
  function entryLoc(e) {
    return EX.locDetail(e) || '—';
  }
  function schemeTagsHtml(e) {
    var flags = R.schemeFlags(e, state.data ? state.data.entries : null);
    if (!flags.length) return '';
    return flags.map(function (f) {
      return '<span class="stag ' + (f.status === 'ok' ? 'ok' : 'chk') + '">' + esc(f.short) + '</span>';
    }).join('');
  }
  function guardLine(e) {
    var arr = [];
    if (s(e.liaison)) arr.push('驻站 ' + s(e.liaison));
    if (s(e.siteGuard)) arr.push('现场 ' + s(e.siteGuard));
    if (s(e.farGuard)) arr.push('远方 ' + s(e.farGuard));
    if (s(e.midGuard)) arr.push('中间 ' + s(e.midGuard));
    return arr.join(' · ') || '—';
  }
  function planIssuesHtml(e) {
    var ids = (state.analysis.issueByEntry[e.key] || []);
    if (!ids.length) return '';
    var seen = {}, html = '';
    ids.forEach(function (id) {
      var f = state.findMap[id];
      if (!f) return;
      var key = f.level + '|' + shortType(f);
      if (seen[key]) return;
      seen[key] = 1;
      html += '<span class="sev ' + sevCls(f.level) + '">' + esc(shortType(f)) + '</span>';
    });
    return '<span class="pc-issues">' + html + '</span>';
  }
  function planSevClass(e) {
    var ids = state.analysis.issueByEntry[e.key] || [];
    var rank = 0;
    ids.forEach(function (id) {
      var f = state.findMap[id];
      if (!f) return;
      if (f.level === '严重') rank = Math.max(rank, 3);
      else if (f.level === '关注') rank = Math.max(rank, 2);
      else rank = Math.max(rank, 1);
    });
    return rank === 3 ? 'high' : rank === 2 ? 'mid' : rank === 1 ? 'low' : '';
  }
  function renderPlans() {
    if (!state.data) return emptyHtml();
    var an = state.analysis, st = an.stats, cnt = an.counts, meta = state.data.meta || {};
    var scList = R.detectSchemes(state.data.entries), scCount = {};
    scList.forEach(function (g) { scCount[g.key] = g.confirmed.length + g.check.length; });
    var html = '';
    html += '<div class="hero">' +
      '<div class="hero-label">研 判 结 果</div>' +
      '<div class="hero-text">本次共研判 <b>' + st.total + '</b> 条计划，发现需调整问题 <b class="' + (st.issueCount ? 'red' : '') + '">' + st.issueCount + '</b> 项，其中严重 <b>' + cnt['严重'] + '</b> 条、关注 <b>' + cnt['关注'] + '</b> 条、提示 <b>' + cnt['提示'] + '</b> 条。</div>' +
      '<div class="hero-scheme">需作业方案 <b>' + (scCount.work || 0) + '</b> 条，施工方案 <b>' + (scCount.construction || 0) + '</b> 条，动火方案 <b>' + (scCount.fire || 0) + '</b> 条，小车方案 <b>' + (scCount.cart || 0) + '</b> 条。</div>' +
      '<div class="hero-sub">' + esc(templateName(meta.templateKind)) + ' · ' + esc(meta.fileName || '') + '</div>' +
      '<div class="hero-pills">' +
      '<span class="hero-pill">严重<b style="color:#FFB4B4">' + cnt['严重'] + '</b></span>' +
      '<span class="hero-pill">关注<b style="color:#FFD08A">' + cnt['关注'] + '</b></span>' +
      '<span class="hero-pill">提示<b style="color:#A9C6FF">' + cnt['提示'] + '</b></span>' +
      (an.passes.length ? '<span class="hero-pill">已核实正常<b style="color:#9FE6B8">' + an.passes.length + '</b></span>' : '') +
      '</div>' +
      '<div class="hero-actions"><button class="hero-export" type="button" data-action="export-check">导出核对页（发群）</button><span class="hero-export-hint">单文件离线 · 手机竖屏查看 · 全部计划不省略</span></div></div>';

    // 筛选：只看“有问题”时，工区下拉只列出有问题的工区
    var gqSource = state.ftype === 'issue' ? state.data.entries.filter(function (e) { return (an.issueByEntry[e.key] || []).length; }) : state.data.entries;
    var gqs = [], gqSeen = {};
    gqSource.forEach(function (e) { var g = s(e.gq) || '未填工区'; if (!gqSeen[g]) { gqSeen[g] = 1; gqs.push(g); } });
    if (state.gq !== 'all' && !gqSeen[state.gq]) state.gq = 'all';
    var issueCnt = state.data.entries.filter(function (e) { return (an.issueByEntry[e.key] || []).length; }).length;
    html += '<div class="filter-bar">' +
      '<button class="chip' + (state.ftype === 'all' ? ' active' : '') + '" data-action="ftype" data-ftype="all">全部<span class="n">' + st.total + '</span></button>' +
      '<button class="chip' + (state.ftype === 'in' ? ' active' : '') + '" data-action="ftype" data-ftype="in">点内<span class="n">' + st.dotInCount + '</span></button>' +
      '<button class="chip' + (state.ftype === 'out' ? ' active' : '') + '" data-action="ftype" data-ftype="out">点外<span class="n">' + st.dotOutCount + '</span></button>' +
      '<button class="chip' + (state.ftype === 'issue' ? ' active' : '') + '" data-action="ftype" data-ftype="issue">有问题<span class="n">' + issueCnt + '</span></button>' +
      (gqs.length > 1 ? '<select class="gq-sel" id="gq-sel" aria-label="按工区筛选"><option value="all">' + (state.ftype === 'issue' ? '全部问题工区' : '全部工区') + '</option>' + gqs.map(function (g) { return '<option value="' + esc(g) + '"' + (state.gq === g ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') + '</select>' : '') +
      '</div>';

    var list = state.data.entries.filter(function (e) {
      if (state.ftype === 'in' && !e.dotIn) return false;
      if (state.ftype === 'out' && e.dotIn) return false;
      if (state.ftype === 'issue' && !(an.issueByEntry[e.key] || []).length) return false;
      if (state.gq !== 'all' && (s(e.gq) || '未填工区') !== state.gq) return false;
      return true;
    });
    if (!list.length) return html + '<div class="none-tip">没有符合筛选条件的计划</div>';

    html += '<div class="cards">';
    list.forEach(function (e) {
      var items = R.parseItems(e.itemsText);
      var title = entryLoc(e);
      html += '<div class="pcard ' + planSevClass(e) + '" data-action="open" data-key="' + esc(e.key) + '">' +
        '<div class="pc-head">' +
        '<span class="kc' + (e.kind === 'change' ? ' chg' : '') + '">' + esc(e.key) + '</span>' +
        '<span class="tag ' + (e.dotIn ? 'tag-in' : 'tag-out') + '">' + (e.dotIn ? '点内' : '点外') + '</span>' +
        '<span class="tag tag-gq">' + esc(e.gq || '未填工区') + '</span>' +
        (s(e.windowNo) ? '<span class="tag tag-win">天窗 ' + esc(e.windowNo) + '</span>' : '') +
        planIssuesHtml(e) +
        '</div>' +
        '<div class="pc-title">' + esc(title) + '</div>' +
        '<div class="pc-meta">' +
        '<div class="row"><span class="lb">时段</span><span class="vl">' + esc(e.timeText || '—') + '</span></div>' +
        '<div class="row"><span class="lb">负责人</span><span class="vl">' + esc(EX.leaderLabel(e)) + '</span></div>' +
        '<div class="row"><span class="lb">防护</span><span class="vl plain">' + esc(guardLine(e)) + '</span></div>' +
        '<div class="row"><span class="lb">项目</span><span class="vl plain">' + (items.length ? items.length + ' 项 · ' + esc(EX.contentSummary(e)).slice(0, 60) : (esc(s(e.itemsText).slice(0, 50)) || '—')) + '</span></div>' +
        (schemeTagsHtml(e) ? '<div class="row"><span class="lb">方案</span><span class="vl plain">' + schemeTagsHtml(e) + '</span></div>' : '') +
        '</div></div>';
    });
    html += '</div>';
    return html;
  }

  /* ---------- 问题页 ---------- */
  function personRoles(e, name) {
    if (!e || !name) return [];
    var roles = [];
    if (R.splitPersons(e.leader).some(function (p) { return p.name === name; })) roles.push('负责人');
    if (R.splitPersons(e.deputyLeader).some(function (p) { return p.name === name; })) roles.push('带班人');
    [['liaison', '驻站防护'], ['siteGuard', '现场防护'], ['farGuard', '远方防护'], ['midGuard', '中间联络']].forEach(function (fp) {
      if (R.splitPersons(e[fp[0]]).some(function (p) { return p.name === name; })) roles.push(fp[1]);
    });
    return roles;
  }
  function findingSide(e, person) {
    if (!e) return '';
    var roles = personRoles(e, person);
    return '<div class="f-side">' +
      '<div class="f-side-h"><button class="kc' + (e.kind === 'change' ? ' chg' : '') + '" data-action="open" data-key="' + esc(e.key) + '">' + esc(e.key) + '</button>' +
      '<span class="tag ' + (e.dotIn ? 'tag-in' : 'tag-out') + '">' + (e.dotIn ? '点内' : '点外') + '</span></div>' +
      '<div class="f-side-row f-side-sub">' + esc(e.gq || '未填工区') + ' · ' + esc(e.timeText || '—') + '</div>' +
      '<div class="f-side-row"><span class="fs-lb">负责人</span>' + esc(EX.leaderLabel(e)) + '</div>' +
      (roles.length ? '<div class="f-side-row"><span class="fs-lb">关联岗位</span><span class="f-role">' + esc(roles.join(' + ')) + '</span></div>' : '') +
      '<div class="f-side-loc">' + esc(entryLoc(e)) + '</div>' +
      '</div>';
  }
  function findingCard(f, entryMap) {
    var eA = entryMap[f.plans[0]], eB = entryMap[f.plans[1]];
    var two = f.plans.length > 1 && eA && eB;
    var ov = two ? R.overlap(eA, eB) : null;
    var planCountText = f.plans.length > 2 ? ('涉及 ' + f.plans.length + ' 条计划') : (two ? '涉及 2 条计划' : '涉及 1 条计划');
    var html = '<div class="finding ' + sevCls(f.level) + '" id="' + esc(f.id) + '">' +
      '<div class="f-head"><span class="sev ' + sevCls(f.level) + '">' + esc(f.level) + '</span><span class="ftag">' + esc(f.typeName) + '</span>' +
      '<span class="f-count">' + planCountText + '</span><span class="fid">' + esc(f.id) + '</span></div>' +
      '<div class="f-title">' + esc(f.title) + '</div>';
    if (f.type === 'guardRatio' || f.type === 'guardLeaderGuardDiff') {
      html += '<div class="f-sides multi">' + f.plans.map(function (k) { return findingSide(entryMap[k], f.person); }).join('') + '</div>';
      html += '<div class="f-why"><b>问题在哪：</b>' + esc((f.lines || []).join(' ')) + '</div>';
      if (f.advice) html += '<div class="f-advice"><b>怎么改：</b>' + esc(f.advice) + '</div>';
      html += '</div>';
      return html;
    }
    if (ov) {
      html += '<div class="f-overlap ' + (f.level === '严重' ? '' : 'warn') + '"><span>重叠时段</span><b>' + esc(R.fmtMin(ov.start)) + '—' + esc(R.fmtMin(ov.end)) + '</b><i>共 ' + ov.min + ' 分钟</i></div>';
    }
    if (two) {
      var ra = personRoles(eA, f.person), rb = personRoles(eB, f.person);
      html += '<div class="f-sides">' + findingSide(eA, f.person) + findingSide(eB, f.person) + '</div>';
      html += '<div class="f-why"><b>为什么冲突：</b>' + esc(f.person || '同一人') + ' 在重叠时段同时出现在 ' + esc(eA.key) +
        '（' + esc(ra.length ? ra.join(' + ') : '相关人员') + '）和 ' + esc(eB.key) + '（' + esc(rb.length ? rb.join(' + ') : '相关人员') + '），一个人无法同时兼顾。' +
        (f.type === 'guardConflict' && R.primaryLeaderLabel(eA) !== R.primaryLeaderLabel(eB) ? '两条计划分属不同负责人、不同作业组。' : '') + '</div>';
    } else {
      html += '<div class="f-sides single">' + findingSide(eA, f.person) + '</div>';
      html += '<div class="f-why"><b>问题在哪：</b>' + esc(f.lines[0] || f.title) + '</div>';
    }
    if (f.advice) html += '<div class="f-advice"><b>怎么改：</b>' + esc(f.advice) + '</div>';
    html += '</div>';
    return html;
  }
  function renderFindings() {
    if (!state.data) return emptyHtml();
    var an = state.analysis, cnt = an.counts;
    var entryMap = {};
    state.data.entries.forEach(function (e) { entryMap[e.key] = e; });
    function gqOfKey(k) { var e = entryMap[k]; return e ? (s(e.gq) || '未填工区') : '未填工区'; }
    // 工区下拉只列出有问题的工区
    var problemGqs = [], seenGq = {};
    an.findings.forEach(function (f) {
      f.plans.forEach(function (k) {
        var g = gqOfKey(k);
        if (!seenGq[g]) { seenGq[g] = 1; problemGqs.push(g); }
      });
    });
    if (state.fgq !== 'all' && !seenGq[state.fgq]) state.fgq = 'all';

    var kindNames = [], kindCounts = {};
    an.findings.forEach(function (f) {
      var kn = f.typeName || '其他问题';
      if (!kindCounts[kn]) { kindCounts[kn] = 0; kindNames.push(kn); }
      kindCounts[kn]++;
    });
    if (state.fkind !== 'all' && !kindCounts[state.fkind]) state.fkind = 'all';

    var html = '';
    if (!an.findings.length) {
      html += '<div class="okcard">本次研判未发现负责人岗位不匹配、负责人/带班人时段冲突、防护人员冲突、驻站联络员与主防护员配比超限、同一负责人重叠计划现场防护员不一致、补充说明执法仪人员与驻站/现场列不一致、小车负责人与作业机具不匹配、跨线人数与总人数不一致、作业机具列有头灯时头灯数量与总人数不一致、小车防护人不在现场防护列、电务配合单位未填电务段、砍枝除草打药作业项目未列、进网/出网/补充通道里程超出作业地点范围、动道作业未列轨温计、防护备品套数与现场防护人数不一致及行别与作业地点不一致问题，所有工区均正常。</div>';
    } else {
      html += '<div class="filter-bar">' +
        '<button class="chip' + (state.sev === 'all' ? ' active' : '') + '" data-action="sev" data-sev="all">全部<span class="n">' + an.findings.length + '</span></button>' +
        ['严重', '关注', '提示'].map(function (lv) {
          return '<button class="chip' + (state.sev === lv ? ' active' : '') + '" data-action="sev" data-sev="' + lv + '">' + lv + '<span class="n">' + cnt[lv] + '</span></button>';
        }).join('') +
        (problemGqs.length > 1 ? '<select class="gq-sel" id="fgq-sel" aria-label="按问题工区筛选"><option value="all">全部问题工区</option>' + problemGqs.map(function (g) { return '<option value="' + esc(g) + '"' + (state.fgq === g ? ' selected' : '') + '>' + esc(g) + '</option>'; }).join('') + '</select>' : '') +
        '</div>';
      if (kindNames.length > 1) {
        html += '<div class="filter-bar kind-bar" aria-label="按问题种类筛选">' +
          '<span class="kind-label">问题种类</span>' +
          '<button class="chip' + (state.fkind === 'all' ? ' active' : '') + '" data-action="fkind" data-fkind="all">全部<span class="n">' + an.findings.length + '</span></button>' +
          kindNames.map(function (kn) {
            return '<button class="chip' + (state.fkind === kn ? ' active' : '') + '" data-action="fkind" data-fkind="' + esc(kn) + '">' + esc(kn) + '<span class="n">' + kindCounts[kn] + '</span></button>';
          }).join('') +
          '</div>';
      }
      var list = an.findings.filter(function (f) {
        if (state.sev !== 'all' && f.level !== state.sev) return false;
        if (state.fkind !== 'all' && (f.typeName || '其他问题') !== state.fkind) return false;
        if (state.fgq !== 'all' && !f.plans.some(function (k) { return gqOfKey(k) === state.fgq; })) return false;
        return true;
      });
      if (!list.length) {
        html += '<div class="none-tip">当前筛选条件下没有需要调整的问题</div>';
      } else {
        html += '<div class="findings">' + list.map(function (f) { return findingCard(f, entryMap); }).join('') + '</div>';
      }
    }
    if (an.passes.length) {
      html += '<details class="passcard"><summary>已核实正常事项（' + an.passes.length + ' 项）</summary>' + an.passes.map(function (p) {
        return '<div class="pass-item"><b>' + esc(p.title) + '</b>' + (p.lines && p.lines.length ? '<div>' + esc(p.lines.join(' ')) + '</div>' : '') + '</div>';
      }).join('') + '</details>';
    }
    html += '<div class="dnote" style="padding:0 2px">说明：工区筛选只显示存在问题的工区；系统核对负责人岗位与作业项目匹配、负责人/带班人时段冲突、驻站/现场/远方/中间防护人员冲突、驻站联络员与主防护员配比（按不同负责人计）及同一负责人重叠计划现场防护人姓名一致性、补充说明执法仪后括号内人员与驻站/现场列姓名一致性、补充说明写有小车负责人但工机具缺少四轮平板小车/平板车/轨检仪、补充说明跨线人数与职工和劳务工总人数一致性、作业机具列有头灯时头灯数量与总人数一致性（未列头灯不研判）、补充说明“小车防护”后人名与现场防护列一致性、转辙/可动心/电务作业非工务配合单位是否填写电务段、工机具或补充说明出现砍枝/除草/打药时作业项目是否列对应字眼、进网位置/出网位置/补充通道里程是否在作业地点里程范围内、动道作业是否列轨温计、补充说明防护备品套数与现场防护人数是否一致，以及行别列与作业地点行别是否一致（盯控点）；冲突等级、配比上限、核对范围和盯控点开关均可在“后台维护”页维护。</div>';
    return html;
  }

  /* ---------- 方案页 ---------- */
  function schemeEntryCard(it, entryMap) {
    var e = entryMap[it.key] || {};
    return '<div class="sitem" data-action="open" data-key="' + esc(it.key) + '">' +
      '<div class="si-top"><span class="kc' + (e.kind === 'change' ? ' chg' : '') + '">' + esc(it.key) + '</span>' +
      '<span class="tag ' + (it.dotIn ? 'tag-in' : 'tag-out') + '">' + (it.dotIn ? '点内' : '点外') + '</span>' +
      '<span class="si-gq">' + esc(it.gq || '未填工区') + '</span>' +
      '<span class="si-badge ' + (it.label.indexOf('待核实') >= 0 ? 'chk' : 'ok') + '">' + esc(it.label) + '</span></div>' +
      '<div class="si-loc">' + esc(entryMap[it.key] ? EX.locDetail(e) : '—') + '</div>' +
      '<div class="si-row"><span>时段</span>' + esc(it.timeText || '—') + '<span class="sep">·</span><span>负责人</span>' + esc(entryMap[it.key] ? EX.leaderLabel(e) : '—') + '</div>' +
      '<div class="si-basis"><b>识别依据：</b>' + esc(it.basis || '—') + '</div>' +
      '</div>';
  }
  function renderSchemes() {
    if (!state.data) return emptyHtml();
    var schemes = R.detectSchemes(state.data.entries);
    var entryMap = {};
    state.data.entries.forEach(function (e) { entryMap[e.key] = e; });
    var planSet = {};
    schemes.forEach(function (g) { g.confirmed.concat(g.check).forEach(function (it) { planSet[it.key] = 1; }); });
    var totalPlans = Object.keys(planSet).length;
    var html = '';
    html += '<div class="scheme-sum"><div class="ss-title">方案提醒（仅点内 · 供内部审核使用）</div>' +
      '<div class="ss-text">本次点内计划需关注方案共 <b>' + totalPlans + '</b> 条：' +
      schemes.map(function (g) {
        var n = g.confirmed.length + g.check.length;
        return '<span class="ss-pill">' + esc(g.name) + '<b>' + n + '</b></span>';
      }).join('') + '</div>' +
      '<div class="ss-note">小车方案：同一工区同一大时间段内有多条点内外配套计划，且配套计划文字写明“小车方案”时，只提醒点内计划（该组点内计划一律提醒），点外计划不提示；点内文字明确写有“小车方案”也提醒；动火方案：点内文字明确写有“动火方案”或计划/机具注明“灭火器”；作业/施工方案：点内且行别含“上/下”的计划，按后台词库判断（施工与作业词库分别判断，命中哪个提醒哪个，同时命中时分别提醒）；点外计划一律不提示；方案提醒不进入领导汇报。</div></div>';
    schemes.forEach(function (g) {
      var n = g.confirmed.length + g.check.length;
      html += '<div class="dcard scheme-card">' +
        '<div class="sc-head"><h3>' + esc(g.name) + '<span class="sc-count">' + n + '条</span></h3>' +
        '<div class="sc-desc">' + esc(g.desc) + '</div></div>';
      if (!n) {
        var noneText = g.key === 'work' ? '本次点内计划中未发现行别含“上/下”且命中作业方案词库的项目'
          : g.key === 'construction' ? '本次点内计划中未发现行别含“上/下”且需编制施工方案的项目'
          : g.key === 'fire' ? '本次点内计划中未出现“动火方案”字样，也未在计划或作业机具中发现“灭火器”'
          : g.key === 'cart' ? '本次点内计划中未发现同一大时间段内写明“小车方案”的点内外配套计划，也未在点内计划中出现“小车方案”字样'
          : '本次点内计划中未出现“' + g.name + '”字样';
        html += '<div class="none-tip sm">' + noneText + '</div>';
      } else {
        if (g.confirmed.length) {
          html += '<div class="sc-sub ok"><span>明确需' + esc(g.name) + '</span><b>' + g.confirmed.length + '条</b></div>' +
            g.confirmed.map(function (it) { return schemeEntryCard(it, entryMap); }).join('');
        }
        if (g.check.length) {
          html += '<div class="sc-sub chk"><span>待核实（提及相关字样/机具但未明确方案）</span><b>' + g.check.length + '条</b></div>' +
            g.check.map(function (it) { return schemeEntryCard(it, entryMap); }).join('');
        }
      }
      html += '</div>';
    });
    html += '<div class="dnote" style="padding:0 2px">识别口径：只看点内计划；小车方案——同一工区同一大时间段内存在点外大时段与点内配套计划，且配套计划文字写明“小车方案”时，只提醒点内计划（该组点内一律提醒），点外不提示；动火方案——“动火方案”或计划/机具注明“灭火器”；作业/施工方案——“作业方案/动道方案（动道）”，或行别为“站内”按站内词库分别判断、行别含“上/下”按上/下行词库分别判断（施工与作业词库可分别提醒），点外计划不提示。方案关键词可在“后台维护”页维护。</div>';
    return html;
  }

  /* ---------- 汇报页 ---------- */
  function renderBrief() {
    if (!state.data) return emptyHtml();
    var mode = state.briefRisk === 'full' ? 'full' : 'brief';
    var b = EX.buildBrief(state.data, state.analysis, mode);
    var st = b.stats;
    var html = '<div class="brief-toolbar">' +
      '<div class="brief-risk-switch"><span class="brs-label">汇报版式</span><div class="brief-seg" role="tablist" aria-label="汇报详略">' +
      '<button class="seg-btn' + (mode === 'brief' ? ' active' : '') + '" data-action="brief-risk" data-mode="brief">极简报</button>' +
      '<button class="seg-btn' + (mode === 'full' ? ' active' : '') + '" data-action="brief-risk" data-mode="full">完整版</button>' +
      '</div></div>' +
      '<div class="brief-actions"><button class="btn primary" data-action="copy-brief">复制概要</button>' +
      '<button class="btn ghost" data-action="export-doc">导出文档</button></div>' +
      '</div>';
    html += '<div class="brief-paper">';
    html += '<div class="bp-head"><img src="' + state.logo + '" alt=""><div><div class="t1">' + esc(state.unitName || ('九江桥工段 · ' + b.workshop)) + '</div><h2>作业计划概要</h2></div></div>';
    html += '<div class="bp-meta">' + esc(b.dateCn) + '</div>';
    html += '<div class="bp-sum">今日共 <b>' + st.gqCount + '</b> 个工区 <b>' + st.total + '</b> 项作业（点内 <b>' + st.dotInCount + '</b> 项、点外 <b>' + st.dotOutCount + '</b> 项）。</div>';
    var cnNum = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
    b.groups.forEach(function (g, gi) {
      html += '<div class="bp-group"><h4>' + (cnNum[gi] || (gi + 1)) + '、' + esc(g.gq) + '<span>' + g.entries.length + '项</span></h4>';
      g.entries.forEach(function (it, i) {
        if (mode === 'brief') {
          var lb = (it.riskLabels && it.riskLabels.length) ? it.riskLabels.join('、') : '无';
          html += '<div class="bitem compact">' +
            '<div class="bi-top"><span class="bi-n">' + (i + 1) + '</span><span class="bi-time">' + esc(it.timeBrief || it.timeText) + '｜' + esc(it.typeLabel) + '</span></div>' +
            '<div class="bi-brief"><span class="loc">' + esc(it.locBrief || it.loc) + '</span>｜' + esc(it.contentBrief || it.content) + '｜负责人：' + esc(it.leader) + '｜<span class="rk">重点：' + esc(lb) + '</span></div>' +
            '</div>';
        } else {
          html += '<div class="bitem">' +
            '<div class="bi-top"><span class="bi-n">' + (i + 1) + '</span><span class="bi-time">' + esc(it.timeText) + '｜' + esc(it.typeLabel) + '</span></div>' +
            '<div class="bi-row bi-loc"><span class="lb">作业地点：</span>' + esc(it.loc) + '</div>' +
            '<div class="bi-row"><span class="lb">作业：</span>' + esc(it.content) + '</div>' +
            '<div class="bi-row"><span class="lb">负责人：</span>' + esc(it.leader) + '</div>' +
            '<div class="bi-row bi-risk"><span class="lb">风险：</span>' + esc(EX.riskInline(it.risks)) + '</div>' +
            '</div>';
        }
      });
      html += '</div>';
    });
    html += '</div>';
    return html;
  }

  /* ---------- 数据页 ---------- */
  function sortedPostNames() {
    return Object.keys(R.STD.ranks).sort(function (a, b) { return R.STD.ranks[a] - R.STD.ranks[b]; });
  }
  function postOptionsHtml(selected) {
    return '<option value="">不限</option>' + sortedPostNames().map(function (p) {
      return '<option value="' + esc(p) + '"' + (p === selected ? ' selected' : '') + '>' + esc(p) + '</option>';
    }).join('');
  }
  function rankTierRowHtml(tier, i, total) {
    var posts = (tier || []).join('、');
    return '<div class="rank-row">' +
      '<span class="rank-no">第 ' + (i + 1) + ' 级</span>' +
      '<input class="post-input rank-posts" type="text" value="' + esc(posts) + '" placeholder="同级岗位用顿号分隔，如：主任、书记">' +
      '<span class="rank-ops">' +
      '<button class="btn ghost sm" type="button" data-action="rank-up" data-idx="' + i + '"' + (i === 0 ? ' disabled' : '') + ' title="上移一级">↑</button>' +
      '<button class="btn ghost sm" type="button" data-action="rank-down" data-idx="' + i + '"' + (i === total - 1 ? ' disabled' : '') + ' title="下移一级">↓</button>' +
      '<button class="btn ghost sm danger" type="button" data-action="rank-del" data-idx="' + i + '">删除</button>' +
      '</span></div>';
  }
  function rankRowsHtml(tiers) {
    return tiers.map(function (t, i) { return rankTierRowHtml(t, i, tiers.length); }).join('');
  }
  function readRankRowsFromUi(ignoreEmpty) {
    var box = $('rank-rows');
    if (!box) return { tiers: [], err: '未找到岗位层级列表' };
    var els = box.querySelectorAll('.rank-row'), tiers = [], seen = {};
    for (var i = 0; i < els.length; i++) {
      var inp = els[i].querySelector('.rank-posts');
      var arr = s(inp ? inp.value : '').split(/[、,，;；\/]+/).map(function (x) { return s(x); }).filter(Boolean);
      if (!arr.length) {
        if (ignoreEmpty) { tiers.push([]); continue; }
        return { tiers: [], err: '第 ' + (i + 1) + ' 级未填写岗位名称' };
      }
      var row = [];
      arr.forEach(function (p) { if (!seen[p]) { seen[p] = 1; row.push(p); } });
      if (row.length) tiers.push(row);
      else if (ignoreEmpty) tiers.push([]);
    }
    if (!ignoreEmpty && !tiers.length) return { tiers: [], err: '至少保留一个岗位层级' };
    return { tiers: tiers, err: '' };
  }
  function addRankTierRow() {
    var box = $('rank-rows');
    if (!box) return;
    var cur = readRankRowsFromUi(true).tiers;
    cur.push([]);
    box.innerHTML = rankRowsHtml(cur);
    var rows = box.querySelectorAll('.rank-row');
    var last = rows[rows.length - 1];
    if (last) { var inp = last.querySelector('.rank-posts'); if (inp) inp.focus(); }
  }
  function moveRankRow(idx, dir) {
    var box = $('rank-rows');
    if (!box) return;
    var tiers = readRankRowsFromUi(true).tiers;
    var j = idx + dir;
    if (idx < 0 || j < 0 || idx >= tiers.length || j >= tiers.length) return;
    var tmp = tiers[idx]; tiers[idx] = tiers[j]; tiers[j] = tmp;
    box.innerHTML = rankRowsHtml(tiers);
  }
  function removeRankRow(idx) {
    var box = $('rank-rows');
    if (!box) return;
    var tiers = readRankRowsFromUi(true).tiers;
    if (tiers.length <= 1) { toast('至少保留一个岗位层级'); return; }
    tiers.splice(idx, 1);
    box.innerHTML = rankRowsHtml(tiers);
  }
  function postRowHtml(row) {
    row = row || {};
    return '<div class="post-row">' +
      '<div class="post-cell"><span class="pcl">类别名称</span><input class="post-input pr-name" type="text" value="' + esc(row.name || '') + '" placeholder="如：施工类项目"></div>' +
      '<div class="post-cell"><span class="pcl">作业项目关键词</span><input class="post-input pr-kw" type="text" value="' + esc((row.keywords || []).join('、')) + '" placeholder="多个关键词用顿号分隔"></div>' +
      '<div class="post-cell"><span class="pcl">负责人最低岗位</span><select class="post-input pr-post">' + postOptionsHtml(row.minPost || '') + '</select></div>' +
      '<button class="btn ghost sm danger post-del" type="button" data-action="del-post-rule">删除</button>' +
      '</div>';
  }
  function collectPostRowsFromUi() {
    var box = $('post-rows');
    if (!box) return { rows: [], err: '未找到对照表' };
    var els = box.querySelectorAll('.post-row'), rows = [];
    for (var i = 0; i < els.length; i++) {
      var name = s(els[i].querySelector('.pr-name').value);
      var kws = s(els[i].querySelector('.pr-kw').value).split(/[、,，;；\n\r\t ]+/).map(function (x) { return s(x); }).filter(Boolean);
      var minPost = s(els[i].querySelector('.pr-post').value);
      if (!name && !kws.length) continue;
      if (!kws.length) return { rows: [], err: '第 ' + (i + 1) + ' 行未填写作业项目关键词' };
      rows.push({ id: 'r' + (i + 1), name: name || ('规则' + (rows.length + 1)), keywords: kws, minPost: minPost });
    }
    if (!rows.length) return { rows: [], err: '请至少填写一条对照规则' };
    return { rows: rows, err: '' };
  }
  function conflictLevelHtml(id, selected) {
    return '<select id="' + id + '" class="post-input conf-sel">' +
      '<option value=""' + (!selected ? ' selected' : '') + '>不提示</option>' +
      ['严重', '关注', '提示'].map(function (lv) {
        return '<option value="' + lv + '"' + (selected === lv ? ' selected' : '') + '>' + lv + '</option>';
      }).join('') + '</select>';
  }
  function collectConflictRulesFromUi() {
    function ck(id) { var el = $(id); return !!(el && el.checked); }
    function lv(id) { var el = $(id); return el ? el.value : ''; }
    function num(id, def) { var el = $(id); var n = el ? parseInt(el.value, 10) : NaN; if (!isFinite(n) || n < 1) return def; return n > 20 ? 20 : n; }
    var roles = {};
    var roleEls = document.querySelectorAll('.cr-role');
    for (var i = 0; i < roleEls.length; i++) roles[roleEls[i].getAttribute('data-role')] = !!roleEls[i].checked;
    return {
      leader: {
        enabled: ck('cr-leader-enabled'),
        level: lv('cr-leader-level'),
        includeDeputy: ck('cr-leader-deputy'),
        pairedExempt: ck('cr-leader-paired')
      },
      guard: {
        enabled: ck('cr-guard-enabled'),
        roles: roles,
        samePlan: lv('cr-g-sameplan'),
        sameLeader: lv('cr-g-sameleader'),
        diffLeader: lv('cr-g-diffleader'),
        leaderGuardSame: lv('cr-g-lg-same'),
        leaderGuardCrossSame: lv('cr-g-lg-cross-same'),
        leaderGuardCrossDiff: lv('cr-g-lg-cross-diff')
      },
      ratio: {
        enabled: ck('cr-ratio-enabled'),
        level: lv('cr-ratio-level'),
        generalMax: num('cr-ratio-general', 2),
        specialMax: num('cr-ratio-special', 1),
        pointOutMax: num('cr-ratio-pointout', 1)
      },
      direction: { enabled: ck('cr-direction-enabled') }
    };
  }
  function conflictCheckHtml(id, label, checked) {
    return '<label class="conf-check" for="' + id + '"><input type="checkbox" id="' + id + '"' + (checked ? ' checked' : '') + '><span>' + label + '</span></label>';
  }
  function renderData() {
    var d = state.data, meta = d ? (d.meta || {}) : {};
    var html = '';
    html += '<div class="dcard" id="version-admin"><details class="ver-fold">' +
      '<summary><span class="ver-sum-title">版本号与历次更新记录</span><span class="ver-sum-cur">当前版本 <b>v' + esc(APP_VERSION) + '</b></span><span class="ver-sum-tip">点击展开 / 收起</span></summary>' +
      '<div class="ver-body">' +
      '<div class="ver-now"><span>当前版本</span><b>v' + esc(APP_VERSION) + '</b><span class="ver-tip">每次打包统一登记版本号及自上次打包以来的重要更新</span></div>' +
      '<div class="ver-list">' +
      APP_UPDATES.map(function (u) {
        return '<div class="ver-item"><div class="ver-head"><b>v' + esc(u.version) + '</b><span>' + esc(u.date) + '</span>' + (u.version === APP_VERSION ? '<em>当前版本</em>' : '') + '</div>' +
          '<ul>' + u.items.map(function (it) { return '<li>' + esc(it) + '</li>'; }).join('') + '</ul></div>';
      }).join('') +
      '</div></div></details></div>';

    html += '<div class="dcard" id="brand-admin"><h3>系统标识与单位名称</h3>' +
      '<div class="brand-admin">' +
      '<div class="brand-logo-box"><img id="brand-logo-preview" src="' + esc(state.logo) + '" alt="当前段徽"><span>当前段徽 Logo</span></div>' +
      '<div class="brand-fields">' +
      '<div class="brand-field"><label for="brand-unit-input">单位名称（显示在顶部条幅标题下方）</label><input id="brand-unit-input" class="post-input" type="text" value="' + esc(state.unitName) + '" placeholder="如：九江桥工段 · 湖口线路车间"></div>' +
      '<div class="btn-row"><button class="btn ghost sm" type="button" data-action="pick-logo">更换段徽 Logo</button><button class="btn ghost sm" type="button" data-action="reset-logo">恢复默认段徽</button><button class="btn primary sm" type="button" data-action="save-brand">保存单位名称</button></div>' +
      '<input type="file" id="logo-upload" accept="image/*" class="hide">' +
      '</div></div>' +
      '<div class="dnote">段徽支持 JPG/PNG 图片，自动压缩后保存在本机浏览器；顶部条幅已不显示时间，右上角黄色日期块自动显示当前导入计划表的作业日期。</div></div>';

    html += '<div class="dcard"><h3>当前导入数据</h3>';
    if (d) {
      var an = state.analysis;
      html += '<div class="dsrc-row"><span class="k">模板类型</span><span class="v">' + esc(templateName(meta.templateKind)) + '</span></div>' +
        '<div class="dsrc-row"><span class="k">文件名称</span><span class="v">' + esc(meta.fileName || '—') + '</span></div>' +
        '<div class="dsrc-row"><span class="k">作业日期</span><span class="v">' + esc(EX.dateCn(an.date)) + '</span></div>' +
        '<div class="dsrc-row"><span class="k">车间/单位</span><span class="v">' + esc(an.workshop || '—') + '</span></div>' +
        '<div class="dsrc-row"><span class="k">计划数量</span><span class="v">' + an.stats.total + ' 条（点内 ' + an.stats.dotInCount + ' · 点外 ' + an.stats.dotOutCount + '），' + an.stats.gqCount + ' 个工区</span></div>' +
        '<div class="dsrc-row"><span class="k">研判结果</span><span class="v">严重 ' + an.counts['严重'] + ' · 关注 ' + an.counts['关注'] + ' · 提示 ' + an.counts['提示'] + '（仅问题页内部显示）</span></div>';
      var sc = R.detectSchemes(d.entries);
      var scSet = {};
      sc.forEach(function (g) { g.confirmed.concat(g.check).forEach(function (it) { scSet[it.key] = 1; }); });
      html += '<div class="dsrc-row"><span class="k">方案提醒</span><span class="v">' + sc.map(function (g) { return g.name + ' ' + (g.confirmed.length + g.check.length) + ' 条'; }).join(' · ') + '（涉及 ' + Object.keys(scSet).length + ' 条计划）</span></div>';
    } else {
      html += '<div class="dnote" style="margin-top:0">尚未导入数据。每次导入一张表（作业计划表或作业计划变更表），系统自动识别模板并覆盖当前数据；顶栏“导入计划表”入口随时可用。</div>';
    }
    html += '<div class="btn-row">' +
      '<button class="btn primary sm" data-action="import">导入计划表</button>' +
      (d ? '<button class="btn primary sm" data-action="export-check">导出核对页（发群）</button>' : '') +
      '<button class="btn ghost sm" data-action="load-example">载入示例</button>' +
      (d ? '<button class="btn ghost sm danger" data-action="clear-data">清空数据</button>' : '') +
      '</div></div>';

    html += '<div class="dcard" id="config-admin"><h3>配置统一模板（一次导入 / 导出）</h3>' +
      '<div class="dnote" style="margin-top:0;margin-bottom:8px">把本系统可备份、可恢复的配置集中放在一个 Excel 模板里：<b>岗位层级、岗位对照表、兜底设置、方案判断词库、作业项目风险提示词库、冲突规则与盯控点、单位名称</b>。先导出统一模板，按需修改后再导入；导入时按工作表逐项应用并重新研判，模板里没有的工作表保持原设置不变。段徽 Logo 不放进表格，请在下方“系统标识与单位名称”卡片更换。</div>' +
      '<div class="btn-row kw-actions"><button class="btn primary sm" type="button" data-action="export-all-config">导出统一模板</button><button class="btn ghost sm" type="button" data-action="import-all-config">导入统一模板</button></div>' +
      '<div class="dnote">模板工作表：岗位层级 / 岗位对照表 / 兜底设置 / 方案判断词库 / 作业项目风险提示词库 / 冲突规则与盯控点 / 单位名称。各卡片仍可单独“恢复默认”，不再分别放导入导出按钮。</div></div>';

    var cr = R.getConflictRules();
    html += '<div class="dcard" id="conflict-admin"><h3>冲突规则与盯控点维护</h3>' +
      '<div class="dnote" style="margin-top:0;margin-bottom:8px">可调整负责人/带班人冲突、防护员冲突、驻站联络员与主防护员配比（按不同负责人计）及同负责人重叠计划防护员一致性研判的核对范围、启停、上限和等级，也可开关“行别与作业地点一致”盯控点；等级选“不提示”即只检查不提醒。修改后点击“保存规则”立即重新研判，并保存在本机浏览器。</div>' +
      '<div class="conf-grid">' +
      '<div class="conf-box"><div class="conf-title">负责人 / 带班人时段冲突</div>' +
      conflictCheckHtml('cr-leader-enabled', '启用负责人时段重叠冲突核对', cr.leader.enabled) +
      '<div class="conf-row"><span>冲突等级</span>' + conflictLevelHtml('cr-leader-level', cr.leader.level) + '</div>' +
      conflictCheckHtml('cr-leader-deputy', '带班人纳入负责人冲突核对', cr.leader.includeDeputy) +
      conflictCheckHtml('cr-leader-paired', '同一工区、同一负责人在大时间段内的多条配套计划不判负责人冲突', cr.leader.pairedExempt) +
      '</div>' +
      '<div class="conf-box"><div class="conf-title">防护人员冲突</div>' +
      conflictCheckHtml('cr-guard-enabled', '启用防护人员冲突核对', cr.guard.enabled) +
      '<div class="conf-row"><span>纳入核对的防护岗位</span><div class="conf-roles">' +
      [['liaison', '驻站'], ['siteGuard', '现场'], ['farGuard', '远方'], ['midGuard', '中间联络']].map(function (x) {
        return '<label class="conf-role"><input type="checkbox" class="cr-role" data-role="' + x[0] + '"' + (cr.guard.roles[x[0]] !== false ? ' checked' : '') + '><span>' + x[1] + '</span></label>';
      }).join('') + '</div></div>' +
      '<div class="conf-levels">' +
      '<div class="conf-row"><span>同一条计划一人兼多个防护岗位</span>' + conflictLevelHtml('cr-g-sameplan', cr.guard.samePlan) + '</div>' +
      '<div class="conf-row"><span>同一负责人不同计划间防护重叠</span>' + conflictLevelHtml('cr-g-sameleader', cr.guard.sameLeader) + '</div>' +
      '<div class="conf-row"><span>不同负责人不同计划间防护重叠</span>' + conflictLevelHtml('cr-g-diffleader', cr.guard.diffLeader) + '</div>' +
      '<div class="conf-row"><span>同一条计划带班人兼任防护</span>' + conflictLevelHtml('cr-g-lg-same', cr.guard.leaderGuardSame) + '</div>' +
      '<div class="conf-row"><span>跨计划：负责人兼任另一计划防护</span>' + conflictLevelHtml('cr-g-lg-cross-same', cr.guard.leaderGuardCrossSame) + '</div>' +
      '<div class="conf-row"><span>跨计划：不同负责人间兼任防护</span>' + conflictLevelHtml('cr-g-lg-cross-diff', cr.guard.leaderGuardCrossDiff) + '</div>' +
      '<div class="dnote">同一工区、同一负责人大时间段内的多条配套计划属同一作业组：组内负责人重叠、驻站/现场/远方/中间防护重复均不判冲突；同一负责人跨工区任职，或给其他负责人计划当驻站/防护，仍按等级提醒。</div>' +
      '</div></div>' +
      '<div class="conf-box conf-box-wide"><div class="conf-title">驻站联络员与主防护员配比研判</div>' +
      conflictCheckHtml('cr-ratio-enabled', '启用驻站联络员与主防护员配比研判（按不同负责人计主防护员）', cr.ratio.enabled) +
      '<div class="conf-levels">' +
      '<div class="conf-row"><span>点内一般作业：1 名驻站联络员最多对应</span><span class="conf-inline"><input type="number" min="1" max="20" step="1" id="cr-ratio-general" class="conf-num" value="' + cr.ratio.generalMax + '"><span>名主防护员</span></span></div>' +
      '<div class="conf-row"><span>施工及Ⅰ级维修作业：1 名驻站联络员最多对应</span><span class="conf-inline"><input type="number" min="1" max="20" step="1" id="cr-ratio-special" class="conf-num" value="' + cr.ratio.specialMax + '"><span>名主防护员</span></span></div>' +
      '<div class="conf-row"><span>点外上道作业：1 名驻站联络员最多对应</span><span class="conf-inline"><input type="number" min="1" max="20" step="1" id="cr-ratio-pointout" class="conf-num" value="' + cr.ratio.pointOutMax + '"><span>名主防护员</span></span></div>' +
      '<div class="conf-row"><span>配比超限提醒等级</span>' + conflictLevelHtml('cr-ratio-level', cr.ratio.level) + '</div>' +
      '<div class="dnote">核对口径：现场防护人即主防护员，按“不同负责人”归组计数，一名负责人同期只占 1 个主防护名额；同一条计划里无论填写几名现场防护人，也只算 1 名主防护，不按姓名重复累加。同一负责人名下同一重叠时段有多条计划（含点内点外配套计划）时，各计划现场防护人必须同姓名，不一致会单独提醒。“点内一般作业”按 1 名驻站最多对应 ' + cr.ratio.generalMax + ' 名不同负责人的主防护员，“施工及Ⅰ级维修作业”按最多 ' + cr.ratio.specialMax + ' 名，“点外上道作业”按最多 ' + cr.ratio.pointOutMax + ' 名（可在此修改上限）。点外上道认定：作业类型含“点外”，且作业地点含“上道”但不含“非上道”；点外非上道作业不纳入。时段内同时存在点外上道计划时按点外上道上限，含施工或Ⅰ级维修作业时按特殊作业上限，否则按点内一般作业上限。关闭本开关后不作配比及同负责人防护员一致性研判。</div>' +
      '</div></div>' +
      '<div class="conf-box">' +
      '<div class="conf-title">盯控点：行别与作业地点一致</div>' +
      conflictCheckHtml('cr-direction-enabled', '启用行别与作业地点一致性核对', cr.direction.enabled) +
      '<div class="dnote">核对口径：行别列写“站内”，作业地点应写明“站内”；行别列写“上行/下行/站内上/站内下/单行”，作业地点应写明对应行别。明确写反判“严重”，作业地点漏写对应行别判“关注”。本条只作内部盯控，不进入领导汇报。</div>' +
      '</div></div>' +
      '<div class="btn-row kw-actions"><button class="btn primary sm" type="button" data-action="save-conflict-rules">保存规则</button><button class="btn ghost sm" type="button" data-action="reset-conflict-rules">恢复默认规则</button></div></div>';

    var tiers = R.getRankTiers();
    html += '<div class="dcard" id="rank-admin"><h3>岗位层级维护</h3>' +
      '<div class="dnote" style="margin-top:0;margin-bottom:8px">按“低 → 高”逐级维护负责人岗位；同一行内可填多个岗位表示同级（例如“主任、书记、支部书记”），同级岗位在岗位对照和研判中互认。可添加层级、调整上下顺序、删除层级。</div>' +
      '<div id="rank-rows" class="rank-rows">' + rankRowsHtml(tiers) + '</div>' +
      '<div class="btn-row kw-actions"><button class="btn ghost sm" type="button" data-action="add-rank-tier">＋ 添加层级</button><button class="btn primary sm" type="button" data-action="save-rank-tiers">保存岗位层级</button><button class="btn ghost sm" type="button" data-action="reset-rank-tiers">恢复默认层级</button></div>' +
      '<div class="dnote">修改后点击“保存岗位层级”，岗位对照表最低岗位下拉、岗位匹配研判立即同步；已删除岗位在对照表中失效的最低岗位会自动改为“不限”。</div></div>';

    var pr = R.getPostRules(), rankNames = sortedPostNames();
    html += '<div class="dcard" id="post-admin"><h3>作业项目与负责人岗位对照表</h3>' +
      '<div class="dnote" style="margin-top:0;margin-bottom:8px">按作业项目关键词匹配负责人最低岗位：一条计划含多个项目时取最高岗位要求；同一项目命中多行时也取最高岗位要求；“最低岗位”选“不限”表示该类别不作岗位要求。<br>修改后点击“保存对照表”立即重新研判，并保存在本机浏览器；备份或批量修改请使用上方“配置统一模板”。</div>' +
      '<div class="post-head"><span>类别名称</span><span>作业项目关键词（顿号/逗号分隔）</span><span>负责人最低岗位</span><span>操作</span></div>' +
      '<div id="post-rows">' + pr.rows.map(postRowHtml).join('') + '</div>' +
      '<div class="post-fallback"><label for="post-fallback">未命中以上任一规则的点内作业，负责人最低岗位：</label><select id="post-fallback" class="post-input">' + postOptionsHtml(pr.fallbackMinPost) + '</select></div>' +
      '<div class="btn-row kw-actions"><button class="btn ghost sm" type="button" data-action="add-post-rule">＋ 添加一行</button><button class="btn primary sm" type="button" data-action="save-post-rules">保存对照表</button><button class="btn ghost sm" type="button" data-action="reset-post-rules">恢复默认</button></div>' +
      '<div class="dnote">岗位层级（低→高）：' + R.getRankTiers().map(function (t) { return t.join('＝'); }).map(esc).join(' ＜ ') + '。负责人栏按“姓名（岗位）”填写；未注明岗位的将提示核对。研判时负责人或带班人岗位低于该条计划最高要求，会在“问题”页提示。</div></div>';

    html += '<div class="dcard"><h3>方案提醒口径</h3>' +
      R.SCHEME_TYPES.map(function (t) { return '<div class="sc-desc" style="margin-bottom:7px"><b>' + esc(t.name) + '：</b>' + esc(t.desc) + '</div>'; }).join('') +
      '<div class="dnote">只看点内计划：小车方案——同一工区同一大时间段内存在点外大时段与点内配套计划，且配套计划文字写明“小车方案”时，只提醒点内计划（该组点内一律提醒），点外不提示；动火方案——“动火方案”或计划/机具注明“灭火器”；作业/施工方案——行别为“站内”按站内词库分别判断、行别含“上/下”按上/下行词库分别判断（施工与作业词库可分别提醒）；点外计划一律不提示。</div></div>';

    var kw = R.getSchemeKw();
    html += '<div class="dcard" id="kw-admin"><h3>方案判断词库维护</h3>' +
      '<div class="dnote" style="margin-top:0;margin-bottom:8px">仅对“点内”计划生效：行别含“上/下”的计划使用上/下行词库（原“动道方案”已并入“作业方案”，默认作业方案关键词为：起道、起拨、捣固、改道、拨道、轨距调整、调整轨距、方正轨枕、抽换轨枕、清挖翻浆、清筛、破底）；行别为“站内”的计划使用独立的站内词库（默认站内施工方案关键词：大机；默认站内作业方案关键词：换轨、护轨、尖轨、换岔、基本轨、岔心、钢轨）。作业项目命中对应词库字眼时按方案分别提醒（施工与作业同时命中时分别提醒）；多个词用顿号、逗号、空格或换行分隔。修改后保存立即生效，并保存在本机浏览器。</div>' +
      '<div class="kw-grid">' +
      '<div class="kw-item"><label for="kw-construction">施工方案关键词（上/下行）<span>含成段更换、换轨等</span></label><textarea id="kw-construction" spellcheck="false" rows="5">' + esc(kw.construction.join('、')) + '</textarea></div>' +
      '<div class="kw-item"><label for="kw-work">作业方案关键词（上/下行）<span>含起道、起拨、捣固、改道、拨道等</span></label><textarea id="kw-work" spellcheck="false" rows="6">' + esc(kw.work.join('、')) + '</textarea></div>' +
      '<div class="kw-item"><label for="kw-station-construction">站内施工方案关键词<span>默认：大机</span></label><textarea id="kw-station-construction" spellcheck="false" rows="3">' + esc(kw.stationConstruction.join('、')) + '</textarea></div>' +
      '<div class="kw-item"><label for="kw-station-work">站内作业方案关键词<span>默认：换轨、护轨、尖轨、换岔、基本轨、岔心、钢轨</span></label><textarea id="kw-station-work" spellcheck="false" rows="4">' + esc(kw.stationWork.join('、')) + '</textarea></div>' +
      '</div>' +
      '<div class="btn-row kw-actions"><button class="btn primary sm" data-action="save-scheme-kw">保存词库</button><button class="btn ghost sm" data-action="reset-scheme-kw">恢复默认</button></div>' +
      '<div class="dnote">提示：词库修改保存后立即生效；同一项目同时命中施工和作业词库时，施工方案和作业方案分别提醒；词库修改只影响方案提醒，不影响“作业项目与负责人岗位对照表”。导入/导出请使用上方“配置统一模板”。</div></div>';

    var riskRules = R.getRiskRules();
    html += '<div class="dcard" id="risk-admin"><h3>作业项目风险提示词库（' + riskRules.length + '类）</h3>' +
      '<div class="dnote" style="margin-top:0;margin-bottom:8px">系统按作业项目、作业机具、具体地点、作业时段、点内/点外及补充说明中的关键词自动匹配风险提示，只列与本条计划相关的风险。已补入“点内防误判、确认行别、测试短路铜线”及线路车间常见作业风险。<br>请使用上方“配置统一模板”统一导出/导入；也可在本卡片“恢复默认”重新载入内置词库。</div>' +
      '<div class="btn-row kw-actions" style="margin-top:0;margin-bottom:8px"><button class="btn ghost sm" type="button" data-action="reset-risk">恢复默认</button></div>' +
      '<ul class="risk-list">' +
      riskRules.map(function (r) { return '<li><b>' + esc(r.name) + '</b>' + esc(r.tip) + '</li>'; }).join('') +
      '</ul>' +
      '<div class="dnote">统一模板的“作业项目风险提示词库”工作表中，“系统场景规则/系统自动细化”类按作业场景自动匹配，可修改提示正文但不宜删除，且请保留“风险编号”不变；新增条目请填写“风险类别名称、匹配关键词、风险提示正文”，风险编号可留空。风险提示词库只影响汇报/详情中的风险提示，不影响问题研判。</div></div>';

    html += '<div class="dcard"><h3>使用说明</h3><div class="dnote" style="margin-top:0;line-height:1.85">' +
      '1. 导入一张日计划表或变更表（.xls / .xlsx），系统自动识别模板，无需同时导入两张；导入后顶栏始终有“更换计划表”入口，可直接导入下一张表覆盖当前数据，无需先清空。<br>' +
      '2. 研判核对：负责人岗位与作业项目是否匹配；同一时段/重叠时段负责人（含带班人）是否冲突；不同负责人计划之间驻站、现场、远方、中间防护人是否冲突；补充说明执法仪后括号内人员与驻站、现场列姓名是否一致（括号里的人不在驻站/现场列也会提醒）；补充说明写有“小车负责人”但作业机具没有四轮平板小车、平板车、轨检仪时提醒；补充说明跨线人数与职工+劳务工总人数不一致时提醒；作业机具列有头灯时，头灯数量与职工+劳务工总人数不一致时提醒（机具没有头灯不研判）；补充说明“小车防护”后人名不包含在现场防护列时提醒；项目病害含转辙/可动心或补充说明含电务字眼，但非工务配合单位未填电务段时提醒；工机具或补充说明出现砍枝/除草/打药相关字眼，但作业项目未列对应字眼时提醒；进网位置/上道位置、出网位置/下道位置、补充通道的里程超出作业地点里程范围时提醒；涉及动道作业但作业机具未列轨温计时提醒；补充说明防护备品套数与现场防护人数不一致时提醒；行别列与作业地点行别是否一致（盯控点）。岗位对照表、冲突规则、盯控点开关均可在“后台维护”页自行维护。<br>' +
      '3. 同一工区、同一负责人在大时间段内（重叠或包含）的多条点内/点外配套计划，属同一作业组：负责人不算冲突，组内驻站、现场、远方、中间防护重复也不算冲突；同一负责人跨工区重叠/包含任职，或给其他负责人计划当驻站/防护，仍判冲突。<br>' +
      '4. “方案”页只对点内计划提醒：同一工区同一大时间段内存在点外大时段与点内配套计划，且配套计划文字写明“小车方案”时，只提醒点内计划（该组点内一律提醒，点外不提示）；点内文字明确写有“小车方案”也提醒；文字明确写有“动火方案/作业方案/动道方案（动道）”或计划/机具注明“灭火器”的按字面提醒；行别含“上/下”的点内计划，另按后台词库分别判断施工方案、作业方案（两个词库同时命中时分别提醒）；点外不提示；仅供内部审核，不进入领导汇报。<br>' +
      '5. “汇报”页只按工区汇总在哪里作业、干什么、有哪些针对性风险，不含任何研判问题或疑似错误；同一工区同一大时间段内既有点内又有点外计划时，只提示点内计划、不单列点外配套计划；默认使用“极简报”，每条计划压成一行（时间｜点别｜地点｜作业｜负责人｜2—3个重点风险短标签），需要逐条看长风险时可切换“完整版”，复制文本和导出的 Word 文档均随当前所选版式，采用正式报告版式、不带段徽。<br>' +
      '6. 作业地点自动识别“具体位置/具体作业地点”等明示字眼，并从作业地点原文提取站名、股道、道岔、线路及 K 里程；领导汇报的极简报、完整版及复制概要、导出文档还会自动补充识别补充说明中“作业地点、作业位置、位置”字眼后面的位置。<br>' +
      '7. 导入数据、岗位层级、方案词库、岗位对照表、风险提示词库、冲突规则、段徽 Logo 和单位名称均保存在本机浏览器；岗位层级、岗位对照表、兜底设置、方案判断词库、风险提示词库、冲突规则与盯控点、单位名称统一收拢到“配置统一模板”一个 Excel 中导出备份或修改后再导入（段徽 Logo 单独更换保存），换设备或清缓存前请先导出统一模板留存。<br>' +
      '8. 群内核对计划时，点击“计划”页右上角或本页“导出核对页（发群）”，即可离线生成一个单文件 HTML 核对页，不依赖外网；发到群里后用手机浏览器打开，全部计划逐条平铺展示、不折叠，按原表格从左到右的列顺序展示未隐藏的有效列（隐藏列不显示，项目病害等可见列保留），同一负责人同工区的点内/点外配套计划合并在同一张卡片内左右分栏对比；页面宽度自适应电脑与手机，顶部可按工区、负责人、驻站、现场筛选；负责人、行别、登记站、防护等字段标红，作业等级加粗标黄，补充说明里的作业地点、小车方案、作业方案、动火方案等字眼标红，供群内预览核对。</div></div>';
    return html;
  }

  /* ---------- 详情弹窗 ---------- */
  function kv(k, v, full) {
    var val = s(v);
    return '<div class="kv' + (full ? ' full' : '') + '"><div class="k">' + esc(k) + '</div><div class="v' + (val ? '' : ' none') + '">' + esc(val || '—') + '</div></div>';
  }
  function openModal(key) {
    if (!state.data) return;
    var e = null;
    state.data.entries.forEach(function (x) { if (x.key === key) e = x; });
    if (!e) return;
    var an = state.analysis;
    var ids = an.issueByEntry[e.key] || [];
    var html = '<div class="modal-mask" data-action="mask-close"><div class="modal-sheet" role="dialog" aria-modal="true">' +
      '<div class="mh"><div class="mh-main">' +
      '<div class="mh-top"><span class="kc' + (e.kind === 'change' ? ' chg' : '') + '">' + esc(e.key) + '</span>' +
      '<span class="tag ' + (e.dotIn ? 'tag-in' : 'tag-out') + '">' + (e.dotIn ? '点内' : '点外') + '</span>' +
      (s(e.windowNo) ? '<span class="tag tag-win">天窗 ' + esc(e.windowNo) + '</span>' : '') +
      (e.kind === 'change' ? '<span class="tag tag-win">变更计划</span>' : '') +
      '</div>' +
      '<div class="mh-title">' + esc(entryLoc(e)) + '</div>' +
      '<div class="mh-sub">' + esc(e.gq || '') + ' · ' + esc(e.timeText || '—') + '</div>' +
      '</div><button class="mh-close" data-action="close-modal" aria-label="关闭">×</button></div>' +
      '<div class="mb">';

    if (ids.length) {
      html += '<div class="m-sec">研判问题（' + ids.length + '项）</div>';
      ids.forEach(function (id) {
        var f = state.findMap[id];
        if (!f) return;
        var others = f.plans.filter(function (k) { return k !== e.key; });
        html += '<div class="m-prob ' + sevCls(f.level) + '">' +
          '<div class="mp-top"><span class="sev ' + sevCls(f.level) + '">' + esc(f.level) + '</span><span class="ftag">' + esc(f.typeName) + '</span><b>' + esc(f.title) + '</b></div>' +
          '<ul>' + f.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' +
          (f.advice ? '<div class="mp-adv"><b>建议：</b>' + esc(f.advice) + '</div>' : '') +
          (others.length ? '<div class="mp-adv"><b>冲突计划：</b>' + others.map(function (k) { return '<button class="kc" data-action="open" data-key="' + esc(k) + '" style="margin:0 2px">' + esc(k) + '</button>'; }).join('') + '</div>' : '') +
          '</div>';
      });
    }

    html += '<div class="m-sec">基本信息</div><div class="kv-grid">' +
      kv('所属工区', e.gq) +
      kv('模板类型', e.kind === 'change' ? '作业计划变更表' : '作业计划表') +
      kv('作业时段', e.timeText) +
      kv('线名/行别', [s(e.line) ? s(e.line) + '线' : '', s(e.direction)].filter(Boolean).join(' ')) +
      kv('作业区段', s(e.section) || s(e.placeShort)) +
      kv('具体作业地点', EX.locDetail(e), true) +
      kv('作业地点（原文）', s(e.place).replace(/\n/g, ' ') || s(e.place), true) +
      (s(e.planScheme) ? kv('作业方案（原文）', e.planScheme, true) : '') +
      kv('登记站', e.station) +
      kv('天窗号', s(e.windowNo) || (e.dotIn ? '未填写' : '点外无天窗')) +
      kv('作业类别', e.category) +
      kv('作业等级', e.level) +
      kv('负责人', EX.leaderLabel(e)) +
      kv('带班人', e.deputyLeader || (e.leader ? EX.leaderLabel(e) : '')) +
      '</div>';

    var sflags = R.schemeFlags(e, state.data ? state.data.entries : null);
    if (sflags.length) {
      html += '<div class="m-sec">方案提醒（内部审核）</div><div class="mscheme-box">' +
        sflags.map(function (f) {
          return '<div class="mscheme ' + (f.status === 'ok' ? 'ok' : 'chk') + '">' +
            '<div class="ms-top"><span class="si-badge ' + (f.status === 'ok' ? 'ok' : 'chk') + '">' + esc(f.label) + '</span><b>' + esc(f.name) + '</b></div>' +
            '<div class="ms-basis">' + esc(f.basis) + '</div></div>';
        }).join('') + '</div>';
    }

    html += '<div class="m-sec">人员分工与防护</div><div class="kv-grid">' +
      kv('驻站防护', e.liaison) +
      kv('现场防护', e.siteGuard) +
      kv('远方防护', e.farGuard) +
      kv('中间联络', e.midGuard) +
      (s(e.staff) || s(e.labor) ? kv('职工/劳务', [s(e.staff) ? '职工 ' + s(e.staff) + ' 人' : '', s(e.labor) ? '劳务 ' + s(e.labor) + ' 人' : ''].filter(Boolean).join(' · '), true) : '') +
      '</div>';

    var items = R.parseItems(e.itemsText);
    html += '<div class="m-sec">作业项目（' + (items.length || '—') + '项）</div>';
    if (items.length) {
      html += items.map(function (it, i) {
        return '<div class="item-row"><span class="idx">' + (i + 1) + '</span><span class="in">' + esc(it.name) + '</span>' +
          (it.qty !== null && it.qty !== undefined && it.qty !== '' ? '<span class="qty">' + esc(it.qty) + '</span>' : '') +
          (it.cat ? '<span class="cat">' + esc(it.cat) + '</span>' : '') + '</div>';
      }).join('');
    } else {
      html += '<div class="dnote" style="margin-top:0">' + (esc(s(e.itemsText).slice(0, 200)) || '—') + '</div>';
    }

    var tips = R.riskTips(e);
    if (tips.length) {
      html += '<div class="m-sec">作业风险提示</div><div class="risk-box"><ul>' + tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul></div>';
    }
    html += '</div></div></div>';
    $('modal-root').innerHTML = html;
    document.body.style.overflow = 'hidden';
  }
  function closeModal() {
    $('modal-root').innerHTML = '';
    document.body.style.overflow = '';
  }

  /* ---------- 渲染 ---------- */
  function render() {
    renderHeader();
    var view = $('view');
    var html = '';
    if (state.tab === 'plans') html = renderPlans();
    else if (state.tab === 'findings') html = renderFindings();
    else if (state.tab === 'schemes') html = renderSchemes();
    else if (state.tab === 'brief') html = renderBrief();
    else html = renderData();
    view.innerHTML = html;
  }

  /* ---------- 导入 / 示例 / 清空 ---------- */
  function handleFile(file) {
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      try {
        ensureXlsx();
        var wb = XLSX.read(new Uint8Array(fr.result), { type: 'array', cellDates: false, cellStyles: true });
        if (!wb || !wb.SheetNames || !wb.SheetNames.length) throw new Error('表格中没有工作表');
        var ws = wb.Sheets[wb.SheetNames[0]];
        var rows = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
        var kind = P.detectKind(rows);
        if (!kind) throw new Error('未识别的表格模板，请导入作业计划表或作业计划变更表');
        var entries = P.parseWorkbook(wb, kind);
        if (!entries.length) throw new Error('表格中没有可识别的计划行');
        var meta = { date: entries[0].date || '', workshop: entries[0].workshop || '', templateKind: kind, fileName: file.name };
        setData({ meta: meta, entries: entries });
        state.tab = 'plans';
        render();
        window.scrollTo(0, 0);
        toast('已识别为' + templateName(kind) + '，共 ' + entries.length + ' 条');
      } catch (err) {
        toast('导入失败：' + (err && err.message ? err.message : '文件格式不支持'));
      }
    };
    fr.onerror = function () { toast('文件读取失败，请重试'); };
    fr.readAsArrayBuffer(file);
  }
  function loadExample() {
    if (!window.__JYJ_SEED__) { toast('未内置示例数据'); return; }
    var d = JSON.parse(JSON.stringify(window.__JYJ_SEED__));
    setData(d);
    state.tab = 'plans';
    render();
    window.scrollTo(0, 0);
    toast('已载入12月22日示例（' + d.entries.length + '条）');
  }
  function clearData() {
    if (!state.data) return;
    if (!window.confirm('确定清空当前导入的计划数据？')) return;
    setData(null);
    state.tab = 'plans';
    render();
    toast('已清空数据');
  }
  function copyBrief() {
    if (!state.data) return;
    var text = EX.buildBriefText(state.data, state.analysis, state.briefRisk);
    function ok() { toast('概要已复制，可直接粘贴发送'); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
        document.body.appendChild(ta);
        ta.focus(); ta.select(); ta.setSelectionRange(0, text.length);
        var done = document.execCommand('copy');
        document.body.removeChild(ta);
        if (done) ok(); else toast('复制失败，请长按页面手动选择复制');
      } catch (e) { toast('复制失败，请手动选择复制'); }
    }
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      navigator.clipboard.writeText(text).then(ok, fallback);
    } else fallback();
  }
  function exportDoc() {
    if (!state.data) return;
    try {
      var name = EX.exportBriefDoc(state.data, state.analysis, state.logo, state.briefRisk);
      toast('已导出：' + name);
    } catch (e) { toast('导出失败，请重试'); }
  }
  function exportCheck() {
    if (!state.data) { toast('请先导入计划表'); return; }
    try {
      var name = EX.exportCheckPage(state.data, state.analysis);
      toast('已导出核对页：' + name);
    } catch (e) { toast('导出核对页失败，请重试'); }
  }
  function setBrandLogo(dataUrl) {
    if (!dataUrl) return;
    state.logo = dataUrl;
    applyBrand();
    persistBrandLogo();
    render();
    toast('段徽已更换并保存');
  }
  function handleLogoFile(file) {
    if (!file) return;
    if (file.type && file.type.indexOf('image/') !== 0) { toast('请选择 JPG 或 PNG 图片'); return; }
    var fr = new FileReader();
    fr.onload = function () {
      var img = new Image();
      img.onload = function () {
        try {
          var maxW = 440;
          var scale = Math.min(1, maxW / (img.width || maxW));
          var w = Math.max(1, Math.round((img.width || maxW) * scale));
          var h = Math.max(1, Math.round((img.height || maxW) * scale));
          var c = document.createElement('canvas');
          c.width = w; c.height = h;
          var ctx = c.getContext('2d');
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          setBrandLogo(c.toDataURL('image/jpeg', 0.88));
        } catch (e) { setBrandLogo(String(fr.result || '')); }
      };
      img.onerror = function () { toast('图片读取失败，请更换图片'); };
      img.src = String(fr.result || '');
    };
    fr.onerror = function () { toast('图片读取失败，请重试'); };
    fr.readAsDataURL(file);
  }

  /* ---------- 后台配置导入导出（岗位对照表 / 方案词库 / 风险提示词库） ---------- */
  var ADMIN_EXPORT_NAMES = {
    post: '作业项目与负责人岗位对照表.xlsx',
    kw: '方案判断词库.xlsx',
    risk: '作业项目风险提示词库.xlsx'
  };
  function splitAdminList(v) {
    return s(v).split(/[、,，;；\s]+/).map(function (x) { return s(x); }).filter(Boolean);
  }
  function adminConfigSheets(type) {
    if (type === 'post') {
      var pr = R.getPostRules();
      return [
        { name: '岗位对照表', cols: [18, 62, 16], aoa: [['类别名称', '作业项目关键词（顿号或逗号分隔）', '负责人最低岗位']].concat(pr.rows.map(function (r) {
          return [r.name || '', (r.keywords || []).join('、'), r.minPost || ''];
        })) },
        { name: '兜底设置', cols: [24, 16], aoa: [['未命中兜底岗位'], [pr.fallbackMinPost || '']] }
      ];
    }
    if (type === 'kw') {
      var kw = R.getSchemeKw();
      return [{
        name: '方案判断词库',
        cols: [20, 100],
        aoa: [
          ['方案类型', '关键词（顿号、逗号或换行分隔）'],
          ['施工方案关键词', kw.construction.join('、')],
          ['作业方案关键词', kw.work.join('、')],
          ['站内施工方案关键词', kw.stationConstruction.join('、')],
          ['站内作业方案关键词', kw.stationWork.join('、')]
        ]
      }];
    }
    if (type === 'risk') {
      var rr = R.getRiskRules();
      return [{
        name: '作业项目风险提示词库',
        cols: [16, 24, 34, 78, 20],
        aoa: [['风险编号', '风险类别名称', '匹配关键词（顿号或逗号分隔）', '风险提示正文', '规则类型']].concat(rr.map(function (r) {
          var scope = r.dynamic ? '系统自动细化' : (r.special ? '系统场景规则' : '关键词匹配');
          return [r.key || '', r.name || '', (r.kw || []).join('、'), r.tip || '', scope];
        }))
      }];
    }
    return [];
  }
  function findAdminSheet(sheets, prefer) {
    var i, hit = null;
    for (i = 0; i < sheets.length; i++) if (sheets[i].name === prefer) return sheets[i];
    for (i = 0; i < sheets.length; i++) if (String(sheets[i].name || '').indexOf(prefer) >= 0) return sheets[i];
    return sheets.length ? sheets[0] : null;
  }
  function exportAdminConfig(type) {
    try {
      ensureXlsx();
      var sheets = adminConfigSheets(type);
      if (!sheets.length) { toast('没有可导出的配置'); return; }
      var wb = XLSX.utils.book_new();
      sheets.forEach(function (sh) {
        var ws = XLSX.utils.aoa_to_sheet(sh.aoa);
        if (sh.cols) ws['!cols'] = sh.cols.map(function (w) { return { wch: w }; });
        XLSX.utils.book_append_sheet(wb, ws, sh.name);
      });
      saveWorkbook(wb, ADMIN_EXPORT_NAMES[type], '已导出：' + ADMIN_EXPORT_NAMES[type]);
    } catch (e) {
      toast('导出失败：' + (e && e.message ? e.message : '浏览器不支持导出'));
    }
  }
  function applyAdminImport(type, sheets) {
    try {
      if (!sheets || !sheets.length) return { ok: false, msg: '表格中没有工作表' };
      if (type === 'post') {
        var sh = findAdminSheet(sheets, '岗位对照表'), rows = (sh && sh.aoa) || [];
        var start = 0;
        if (rows[0] && (s(rows[0][0]).indexOf('类别') >= 0 || s(rows[0][1]).indexOf('关键词') >= 0)) start = 1;
        var parsed = [], errs = [];
        for (var i = start; i < rows.length; i++) {
          var a = rows[i] || [];
          var name = s(a[0]), kw = splitAdminList(a[1]), post = s(a[2]);
          if (!name && !kw.length && !post) continue;
          if (!name || !kw.length) { errs.push('第 ' + (i + 1) + ' 行缺少类别名称或作业项目关键词'); continue; }
          if (post === '不限') post = '';
          if (post && R.STD.ranks[post] === undefined) { errs.push('第 ' + (i + 1) + ' 行负责人最低岗位无法识别：“' + post + '”'); continue; }
          parsed.push({ name: name, keywords: kw, minPost: post });
        }
        if (errs.length) return { ok: false, msg: errs.slice(0, 2).join('；') };
        if (!parsed.length) return { ok: false, msg: '表格中没有可导入的岗位对照规则' };
        var fb = R.getPostRules().fallbackMinPost || '';
        var fbSheet = null;
        sheets.forEach(function (x) { if (!fbSheet && /兜底|设置/.test(String(x.name || ''))) fbSheet = x; });
        if (fbSheet) {
          var fa = fbSheet.aoa || [];
          for (var r = 0; r < fa.length; r++) {
            var fr = fa[r] || [];
            for (var c = 0; c < fr.length; c++) {
              var val = s(fr[c]);
              if (!val || val === '未命中兜底岗位' || val.indexOf('兜底岗位') >= 0) continue;
              if (val === '不限') { fb = ''; r = fa.length; break; }
              if (R.STD.ranks[val] !== undefined) { fb = val; r = fa.length; break; }
            }
          }
        }
        R.setPostRules({ rows: parsed, fallbackMinPost: fb });
        return { ok: true, msg: '岗位对照表已导入（' + parsed.length + ' 条）并重新研判' };
      }
      if (type === 'kw') {
        var ksh = findAdminSheet(sheets, '方案判断词库'), krows = (ksh && ksh.aoa) || [];
        var found = {}, has = false;
        for (var k = 0; k < krows.length; k++) {
          var ka = krows[k] || [];
          var t = s(ka[0]);
          if (!t || t === '方案类型' || t === '类型' || t === '关键词') continue;
          var target = '';
          if (/站内/.test(t)) target = /施工/.test(t) ? 'stationConstruction' : (/作业|动道/.test(t) ? 'stationWork' : '');
          else target = /施工/.test(t) ? 'construction' : (/作业|动道/.test(t) ? 'work' : '');
          if (!target) continue;
          if (!found[target]) found[target] = [];
          found[target] = found[target].concat(splitAdminList(ka[1]));
          has = true;
        }
        if (!has) return { ok: false, msg: '未找到“施工方案关键词 / 作业方案关键词 / 站内施工方案关键词 / 站内作业方案关键词”行' };
        var cur = R.getSchemeKw();
        var next = {
          construction: found.construction ? found.construction : cur.construction,
          work: found.work ? found.work : cur.work,
          stationConstruction: found.stationConstruction ? found.stationConstruction : cur.stationConstruction,
          stationWork: found.stationWork ? found.stationWork : cur.stationWork
        };
        if (!next.construction.length && !next.work.length && !next.stationConstruction.length && !next.stationWork.length) return { ok: false, msg: '方案关键词不能全部为空' };
        R.setSchemeKw(next);
        return { ok: true, msg: '方案判断词库已导入并立即生效' };
      }
      if (type === 'risk') {
        var rsh = findAdminSheet(sheets, '风险提示词库'), rrows = (rsh && rsh.aoa) || [];
        var rstart = 0;
        if (rrows[0] && (s(rrows[0][0]).indexOf('风险编号') >= 0 || s(rrows[0][1]).indexOf('类别') >= 0 || s(rrows[0][3]).indexOf('提示') >= 0)) rstart = 1;
        var rparsed = [], rerrs = [];
        for (var rr = rstart; rr < rrows.length; rr++) {
          var ra = rrows[rr] || [];
          var rk = s(ra[0]), rn = s(ra[1]), rkw = splitAdminList(ra[2]), rt = s(ra[3]);
          if (!rk && !rn && !rt) continue;
          if (!rn || !rt) { rerrs.push('第 ' + (rr + 1) + ' 行缺少风险类别名称或风险提示正文'); continue; }
          rparsed.push({ key: rk, name: rn, kw: rkw, tip: rt });
        }
        if (rerrs.length) return { ok: false, msg: rerrs.slice(0, 2).join('；') };
        if (!rparsed.length) return { ok: false, msg: '表格中没有可导入的风险提示词条' };
        var rout = R.setRiskRules(rparsed);
        if (!rout.length) return { ok: false, msg: '风险提示词库导入失败' };
        return { ok: true, msg: '风险提示词库已导入（' + rout.length + ' 类）并立即生效' };
      }
      return { ok: false, msg: '未知配置类型' };
    } catch (e) {
      return { ok: false, msg: e && e.message ? e.message : '文件内容无法解析' };
    }
  }
  /* ---------- 配置统一模板（岗位层级 + 岗位对照表/兜底 + 方案词库 + 风险词库 + 冲突规则/盯控点 + 单位名称） ---------- */
  var ALL_CONFIG_NAME = '计划研判系统-配置统一模板.xlsx';
  var CONFLICT_EXPORT_FIELDS = [
    ['leader.enabled', '启用负责人时段重叠冲突核对', 'bool'],
    ['leader.level', '负责人/带班人冲突等级（严重/关注/提示/不提示）', 'level'],
    ['leader.includeDeputy', '带班人纳入负责人冲突核对', 'bool'],
    ['leader.pairedExempt', '同一工区、同一负责人大时间段内配套计划不判负责人冲突', 'bool'],
    ['guard.enabled', '启用防护人员冲突核对', 'bool'],
    ['guard.roles.liaison', '纳入驻站联络员冲突核对', 'bool'],
    ['guard.roles.siteGuard', '纳入现场防护员冲突核对', 'bool'],
    ['guard.roles.farGuard', '纳入远方防护员冲突核对', 'bool'],
    ['guard.roles.midGuard', '纳入中间联络员冲突核对', 'bool'],
    ['guard.samePlan', '同一条计划一人兼多个防护岗位', 'level'],
    ['guard.sameLeader', '同一负责人不同计划间防护重叠', 'level'],
    ['guard.diffLeader', '不同负责人不同计划间防护重叠', 'level'],
    ['guard.leaderGuardSame', '同一条计划带班人兼任防护', 'level'],
    ['guard.leaderGuardCrossSame', '跨计划：负责人兼任另一计划防护', 'level'],
    ['guard.leaderGuardCrossDiff', '跨计划：不同负责人间兼任防护', 'level'],
    ['ratio.enabled', '启用驻站联络员与主防护员配比研判', 'bool'],
    ['ratio.generalMax', '点内一般作业：1名驻站联络员最多对应不同负责人的主防护员数', 'num'],
    ['ratio.specialMax', '施工及Ⅰ级维修作业：1名驻站联络员最多对应不同负责人的主防护员数', 'num'],
    ['ratio.pointOutMax', '点外上道作业：1名驻站联络员最多对应不同负责人的主防护员数', 'num'],
    ['ratio.level', '驻站联络员与主防护员配比超限提醒等级（严重/关注/提示/不提示）', 'level'],
    ['direction.enabled', '盯控点：行别与作业地点一致性核对', 'bool']
  ];
  function sheetByName(sheets, prefer) {
    var i;
    for (i = 0; i < sheets.length; i++) if (String(sheets[i].name || '') === prefer) return sheets[i];
    for (i = 0; i < sheets.length; i++) if (String(sheets[i].name || '').indexOf(prefer) >= 0) return sheets[i];
    return null;
  }
  function getByPath(obj, path) {
    var parts = path.split('.'), cur = obj, i;
    for (i = 0; i < parts.length; i++) { if (cur === null || cur === undefined) return ''; cur = cur[parts[i]]; }
    return cur;
  }
  function setByPath(obj, path, val) {
    var parts = path.split('.'), cur = obj, i;
    for (i = 0; i < parts.length - 1; i++) {
      if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = val;
  }
  function parseBoolCell(v) {
    var t = s(v);
    if (/^(是|启用|开启|true|1|y|yes)$/i.test(t)) return { ok: true, val: true };
    if (/^(否|不启用|不开启|关闭|不纳入|false|0|n|no)$/i.test(t)) return { ok: true, val: false };
    if (!t) return { ok: false };
    return { ok: false };
  }
  function parseLevelCell(v) {
    var t = s(v);
    if (!t || t === '不提示' || t === '不提醒' || t === '无' || t === '关闭' || t === '否') return { ok: true, val: '' };
    if (t === '严重' || t === '关注' || t === '提示') return { ok: true, val: t };
    return { ok: false };
  }
  function conflictSheetAoa() {
    var cr = R.getConflictRules();
    return [['设置项编号', '说明', '当前值']].concat(CONFLICT_EXPORT_FIELDS.map(function (f) {
      var v = getByPath(cr, f[0]);
      if (f[2] === 'bool') return [f[0], f[1], v ? '是' : '否'];
      if (f[2] === 'num') return [f[0], f[1], v];
      return [f[0], f[1], v || '不提示'];
    }));
  }
  function parseRankTierSheet(sheets) {
    var sh = sheetByName(sheets, '岗位层级');
    if (!sh) return null;
    var rows = sh.aoa || [], tiers = [], seen = {}, errs = [];
    for (var i = 0; i < rows.length; i++) {
      var a = rows[i] || [];
      var c0 = s(a[0]), c1 = s(a[1]);
      if (i === 0 && (c0.indexOf('序号') >= 0 || c1.indexOf('岗位层级') >= 0)) continue;
      var raw = c1 || (/^\d+$/.test(c0) ? '' : c0);
      if (!raw) continue;
      var arr = raw.split(/[、,，;；\/]+/).map(function (x) { return s(x); }).filter(Boolean);
      var row = [];
      arr.forEach(function (p) { if (!seen[p]) { seen[p] = 1; row.push(p); } });
      if (row.length) tiers.push(row);
    }
    if (!tiers.length) return { found: true, tiers: [], err: '未找到有效的岗位层级行' };
    return { found: true, tiers: tiers, err: errs.join('；') };
  }
  function parseFallbackSheetOnly(sheets) {
    var sh = sheetByName(sheets, '兜底设置');
    if (!sh) return null;
    var rows = sh.aoa || [];
    for (var r = 0; r < rows.length; r++) {
      var fr = rows[r] || [];
      for (var c = 0; c < fr.length; c++) {
        var val = s(fr[c]);
        if (!val || val === '未命中兜底岗位' || val.indexOf('兜底岗位') >= 0) continue;
        if (val === '不限') return { found: true, val: '' };
        if (R.STD.ranks[val] !== undefined) return { found: true, val: val };
      }
    }
    return { found: true, val: null };
  }
  function applyConflictSheet(sheets) {
    var sh = sheetByName(sheets, '冲突规则与盯控点') || sheetByName(sheets, '冲突规则');
    if (!sh) return { found: false };
    var rows = sh.aoa || [], cur = R.getConflictRules(), errs = [], any = false;
    for (var i = 0; i < rows.length; i++) {
      var a = rows[i] || [];
      var key = s(a[0]), val = s(a[2]);
      if (!key || key === '设置项编号' || key === '设置项') continue;
      var fld = null;
      for (var j = 0; j < CONFLICT_EXPORT_FIELDS.length; j++) if (CONFLICT_EXPORT_FIELDS[j][0] === key) { fld = CONFLICT_EXPORT_FIELDS[j]; break; }
      if (!fld) continue;
      any = true;
      if (fld[2] === 'bool') {
        var pb = parseBoolCell(val);
        if (!pb.ok) { errs.push(fld[1] + ' 请填写“是”或“否”'); continue; }
        setByPath(cur, key, pb.val);
      } else if (fld[2] === 'num') {
        var pn = parseInt(val, 10);
        if (!isFinite(pn) || pn < 1 || pn > 20 || String(pn) !== val.replace(/\.0+$/, '')) { errs.push(fld[1] + ' 请填写 1～20 的正整数'); continue; }
        setByPath(cur, key, pn);
      } else {
        var pl = parseLevelCell(val);
        if (!pl.ok) { errs.push(fld[1] + ' 请填写 严重/关注/提示/不提示'); continue; }
        setByPath(cur, key, pl.val);
      }
    }
    if (!any) return { found: true, ok: false, msg: '冲突规则表为空或设置项编号无法识别' };
    R.setConflictRules(cur);
    return { found: true, ok: !errs.length, msg: errs.slice(0, 2).join('；') };
  }
  function adminAllConfigSheets() {
    var out = [], tiers = R.getRankTiers();
    out.push({
      name: '岗位层级', cols: [8, 76],
      aoa: [['序号', '岗位层级（同一行内多个岗位为同级，用顿号分隔；按低→高排列）']].concat(tiers.map(function (t, i) { return [i + 1, t.join('、')]; }))
    });
    out = out.concat(adminConfigSheets('post'));
    out = out.concat(adminConfigSheets('kw'));
    out = out.concat(adminConfigSheets('risk'));
    out.push({ name: '冲突规则与盯控点', cols: [30, 46, 18], aoa: conflictSheetAoa() });
    out.push({ name: '单位名称', cols: [18, 60], aoa: [['设置项', '内容'], ['单位名称', state.unitName]] });
    return out;
  }
  function exportAllConfig() {
    try {
      ensureXlsx();
      var sheets = adminAllConfigSheets();
      var wb = XLSX.utils.book_new();
      sheets.forEach(function (sh) {
        var ws = XLSX.utils.aoa_to_sheet(sh.aoa);
        if (sh.cols) ws['!cols'] = sh.cols.map(function (w) { return { wch: w }; });
        XLSX.utils.book_append_sheet(wb, ws, sh.name);
      });
      saveWorkbook(wb, ALL_CONFIG_NAME, '已导出统一模板：' + ALL_CONFIG_NAME);
    } catch (e) {
      toast('导出失败：' + (e && e.message ? e.message : '浏览器不支持导出'));
    }
  }
  function applyAllConfigImport(sheets) {
    if (!sheets || !sheets.length) return { ok: false, msg: '表格中没有工作表' };
    var msgs = [], errs = [];

    // 1. 岗位层级先导入，后续岗位对照表的岗位校验按新层级识别
    var rt = parseRankTierSheet(sheets);
    if (rt) {
      if (rt.err) errs.push('岗位层级：' + rt.err);
      else { R.setRankTiers(rt.tiers); persistRankTiers(); msgs.push('岗位层级'); }
    }

    // 2. 岗位对照表 / 兜底设置
    var psh = sheetByName(sheets, '岗位对照表');
    if (psh) {
      var pres = applyAdminImport('post', sheets);
      if (!pres.ok) errs.push('岗位对照表：' + pres.msg);
      else { persistPostRules(); msgs.push('岗位对照表'); }
    } else if (sheetByName(sheets, '兜底设置')) {
      var fbOnly = parseFallbackSheetOnly(sheets);
      if (fbOnly && fbOnly.val !== null) {
        var prCur = R.getPostRules();
        prCur.fallbackMinPost = fbOnly.val;
        R.setPostRules(prCur);
        persistPostRules();
        msgs.push('兜底设置');
      } else if (fbOnly && fbOnly.val === null) {
        // 有兜底工作表但未填值，不覆盖
      }
    }

    // 3. 方案判断词库
    if (sheetByName(sheets, '方案判断词库')) {
      var kres = applyAdminImport('kw', sheets);
      if (!kres.ok) errs.push('方案判断词库：' + kres.msg);
      else { persistSchemeKw(); msgs.push('方案判断词库'); }
    }

    // 4. 风险提示词库
    if (sheetByName(sheets, '作业项目风险提示词库') || sheetByName(sheets, '风险提示词库')) {
      var rres = applyAdminImport('risk', sheets);
      if (!rres.ok) errs.push('风险提示词库：' + rres.msg);
      else { persistRiskRules(); msgs.push('风险提示词库'); }
    }

    // 5. 冲突规则与盯控点
    var cres = applyConflictSheet(sheets);
    if (cres.found) {
      if (cres.ok === false) errs.push('冲突规则与盯控点：' + cres.msg);
      else { persistConflictRules(); msgs.push('冲突规则与盯控点'); }
    }

    // 6. 单位名称
    var ush = sheetByName(sheets, '单位名称');
    if (ush) {
      var urows = ush.aoa || [], uname = '';
      for (var u = 0; u < urows.length; u++) {
        var ua = urows[u] || [];
        if (s(ua[0]) === '单位名称' && s(ua[1])) { uname = s(ua[1]); break; }
      }
      if (uname) { state.unitName = uname; persistUnitName(); msgs.push('单位名称'); }
    }

    if (!msgs.length) {
      return { ok: false, msg: errs.length ? errs.join('；') : '未找到可识别的配置工作表（岗位层级 / 岗位对照表 / 兜底设置 / 方案判断词库 / 作业项目风险提示词库 / 冲突规则与盯控点 / 单位名称）' };
    }
    refreshAnalysisAfterPostRules();
    refreshSchemesAfterKw();
    return { ok: true, msg: '已导入：' + msgs.join('、') + (errs.length ? '；未导入：' + errs.join('；') : '') };
  }
  function pickAllConfigImport() {
    state.pendingAdminImport = 'all';
    var inp = $('admin-import-file');
    if (inp) { inp.value = ''; inp.click(); }
  }

  function pickAdminImport(type) {
    state.pendingAdminImport = type;
    var inp = $('admin-import-file');
    if (inp) { inp.value = ''; inp.click(); }
  }
  function handleAdminImportFile(type, file) {
    if (!type || !file) return;
    if (!/\.(xlsx|xls)$/i.test(file.name || '')) { toast('请选择 Excel 表格（.xlsx / .xls）'); return; }
    var fr = new FileReader();
    fr.onload = function () {
      try {
        ensureXlsx();
        var wb = XLSX.read(new Uint8Array(fr.result), { type: 'array', cellDates: false });
        if (!wb || !wb.SheetNames || !wb.SheetNames.length) throw new Error('表格中没有工作表');
        var sheets = wb.SheetNames.map(function (n) {
          return { name: n, aoa: XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '' }) };
        });
        if (type === 'all') {
          var ares = applyAllConfigImport(sheets);
          if (!ares.ok) { toast('导入失败：' + ares.msg); return; }
          renderHeader(); render();
          toast(ares.msg);
          return;
        }
        var res = applyAdminImport(type, sheets);
        if (!res.ok) { toast('导入失败：' + res.msg); return; }
        if (type === 'post') { persistPostRules(); refreshAnalysisAfterPostRules(); }
        else if (type === 'kw') { persistSchemeKw(); refreshSchemesAfterKw(); }
        else if (type === 'risk') { persistRiskRules(); }
        render();
        toast(res.msg);
      } catch (e) {
        toast('导入失败：' + (e && e.message ? e.message : '文件无法识别'));
      }
    };
    fr.onerror = function () { toast('文件读取失败，请重试'); };
    fr.readAsArrayBuffer(file);
  }

  /* ---------- 事件 ---------- */
  document.addEventListener('click', function (ev) {
    var t = ev.target;
    var el = t && t.closest ? t.closest('[data-action]') : null;
    if (!el) return;
    var act = el.getAttribute('data-action');
    if (act === 'tab') {
      closeModal();
      state.tab = el.getAttribute('data-tab');
      render();
      window.scrollTo(0, 0);
    } else if (act === 'import') {
      var inp = $('file-plan'); inp.value = ''; inp.click();
    } else if (act === 'pick-logo') {
      var linp = $('logo-upload'); if (linp) { linp.value = ''; linp.click(); }
    } else if (act === 'reset-logo') {
      if (!window.confirm('确定恢复默认段徽 Logo？')) return;
      state.logo = state.defaultLogo;
      applyBrand();
      try { localStorage.removeItem(LOGO_KEY); } catch (e) { /* 忽略 */ }
      render();
      toast('已恢复默认段徽');
    } else if (act === 'save-brand') {
      var unitEl = $('brand-unit-input');
      var unitVal = s(unitEl ? unitEl.value : '');
      if (!unitVal) { toast('请填写单位名称'); return; }
      state.unitName = unitVal;
      persistUnitName();
      render();
      toast('单位名称已保存');
    } else if (act === 'load-example') {
      loadExample();
    } else if (act === 'save-scheme-kw') {
      var kws = {
        construction: readKwInput('kw-construction'),
        work: readKwInput('kw-work'),
        stationConstruction: readKwInput('kw-station-construction'),
        stationWork: readKwInput('kw-station-work')
      };
      if (!kws.construction.length && !kws.work.length && !kws.stationConstruction.length && !kws.stationWork.length) { toast('请至少填写一个关键词'); return; }
      R.setSchemeKw(kws);
      persistSchemeKw();
      refreshSchemesAfterKw();
      render();
      toast('方案词库已保存并立即生效');
    } else if (act === 'reset-scheme-kw') {
      if (!window.confirm('确定恢复默认方案词库？')) return;
      R.resetSchemeKw();
      try { localStorage.removeItem(KW_KEY); } catch (e) { /* 忽略 */ }
      refreshSchemesAfterKw();
      render();
      toast('已恢复默认方案词库');
    } else if (act === 'save-conflict-rules') {
      var crCfg = collectConflictRulesFromUi();
      R.setConflictRules(crCfg);
      persistConflictRules();
      refreshAnalysisAfterPostRules();
      render();
      toast('冲突规则与盯控点已保存并重新研判');
    } else if (act === 'reset-conflict-rules') {
      if (!window.confirm('确定恢复默认冲突规则与盯控点？')) return;
      R.resetConflictRules();
      try { localStorage.removeItem(CR_KEY); } catch (e) { /* 忽略 */ }
      refreshAnalysisAfterPostRules();
      render();
      toast('已恢复默认冲突规则');
    } else if (act === 'add-post-rule') {
      var pbox = $('post-rows');
      if (!pbox) return;
      pbox.insertAdjacentHTML('beforeend', postRowHtml({ name: '', keywords: [], minPost: '' }));
      var prows = pbox.querySelectorAll('.post-row');
      var lastRow = prows[prows.length - 1];
      if (lastRow) { var nin = lastRow.querySelector('.pr-name'); if (nin) nin.focus(); }
    } else if (act === 'del-post-rule') {
      var prow = el.closest('.post-row');
      if (prow) prow.remove();
    } else if (act === 'save-post-rules') {
      var collected = collectPostRowsFromUi();
      if (collected.err) { toast(collected.err); return; }
      var fbEl = $('post-fallback');
      R.setPostRules({ rows: collected.rows, fallbackMinPost: fbEl ? fbEl.value : '' });
      persistPostRules();
      refreshAnalysisAfterPostRules();
      render();
      toast('岗位对照表已保存并重新研判');
    } else if (act === 'reset-post-rules') {
      if (!window.confirm('确定恢复默认岗位对照表？')) return;
      R.resetPostRules();
      try { localStorage.removeItem(PR_KEY); } catch (e) { /* 忽略 */ }
      refreshAnalysisAfterPostRules();
      render();
      toast('已恢复默认岗位对照表');
    } else if (act === 'clear-data') {
      clearData();
    } else if (act === 'add-rank-tier') {
      addRankTierRow();
    } else if (act === 'rank-up') {
      moveRankRow(parseInt(el.getAttribute('data-idx'), 10), -1);
    } else if (act === 'rank-down') {
      moveRankRow(parseInt(el.getAttribute('data-idx'), 10), 1);
    } else if (act === 'rank-del') {
      removeRankRow(parseInt(el.getAttribute('data-idx'), 10));
    } else if (act === 'save-rank-tiers') {
      var rresUi = readRankRowsFromUi(false);
      if (rresUi.err) { toast(rresUi.err); return; }
      R.setRankTiers(rresUi.tiers);
      persistRankTiers();
      persistPostRules();
      refreshAnalysisAfterPostRules();
      render();
      toast('岗位层级已保存并重新研判');
    } else if (act === 'reset-rank-tiers') {
      if (!window.confirm('确定恢复默认岗位层级？')) return;
      R.resetRankTiers();
      try { localStorage.removeItem(RANK_KEY); } catch (e) { /* 忽略 */ }
      persistPostRules();
      refreshAnalysisAfterPostRules();
      render();
      toast('已恢复默认岗位层级');
    } else if (act === 'export-all-config') {
      exportAllConfig();
    } else if (act === 'import-all-config') {
      pickAllConfigImport();
    } else if (act === 'export-post') {
      exportAdminConfig('post');
    } else if (act === 'import-post') {
      pickAdminImport('post');
    } else if (act === 'export-kw') {
      exportAdminConfig('kw');
    } else if (act === 'import-kw') {
      pickAdminImport('kw');
    } else if (act === 'export-risk') {
      exportAdminConfig('risk');
    } else if (act === 'import-risk') {
      pickAdminImport('risk');
    } else if (act === 'reset-risk') {
      if (!window.confirm('确定恢复默认作业项目风险提示词库？')) return;
      R.resetRiskRules();
      try { localStorage.removeItem(RISK_KEY); localStorage.removeItem(RISK_VER_KEY); } catch (e) { /* 忽略 */ }
      render();
      toast('已恢复默认风险提示词库');
    } else if (act === 'ftype') {
      state.ftype = el.getAttribute('data-ftype'); render();
    } else if (act === 'sev') {
      state.sev = el.getAttribute('data-sev'); render();
    } else if (act === 'fkind') {
      state.fkind = el.getAttribute('data-fkind') || 'all'; render();
    } else if (act === 'open') {
      ev.stopPropagation();
      openModal(el.getAttribute('data-key'));
    } else if (act === 'close-modal') {
      closeModal();
    } else if (act === 'mask-close') {
      if (el === t) closeModal();
    } else if (act === 'brief-risk') {
      state.briefRisk = el.getAttribute('data-mode') === 'full' ? 'full' : 'brief';
      render();
    } else if (act === 'copy-brief') {
      copyBrief();
    } else if (act === 'export-doc') {
      exportDoc();
    } else if (act === 'export-check') {
      exportCheck();
    }
  });
  document.addEventListener('change', function (ev) {
    var t = ev.target;
    if (!t) return;
    if (t.id === 'file-plan') {
      if (t.files && t.files[0]) handleFile(t.files[0]);
      t.value = '';
    } else if (t.id === 'logo-upload') {
      if (t.files && t.files[0]) handleLogoFile(t.files[0]);
      t.value = '';
    } else if (t.id === 'admin-import-file') {
      if (t.files && t.files[0]) handleAdminImportFile(state.pendingAdminImport, t.files[0]);
      t.value = '';
      state.pendingAdminImport = '';
    } else if (t.id === 'gq-sel') {
      state.gq = t.value; render();
    } else if (t.id === 'fgq-sel') {
      state.fgq = t.value; render();
    }
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') closeModal();
  });

  /* ---------- 启动 ---------- */
  function init() {
    var logo = $('logo');
    state.defaultLogo = logo ? logo.src : '';
    state.logo = state.defaultLogo;
    state.unitName = DEFAULT_UNIT_NAME;
    loadBrand();
    applyBrand();
    loadSchemeKw();
    loadRankTiers();
    loadPostRules();
    loadConflictRules();
    loadRiskRules();
    load();
    buildFindMap();
    renderHeader();
    render();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  window.JYJApp = {
    state: state, render: render, openModal: openModal, closeModal: closeModal, handleFile: handleFile, loadExample: loadExample,
    adminConfigSheets: adminConfigSheets, applyAdminImport: applyAdminImport, exportAdminConfig: exportAdminConfig,
    adminAllConfigSheets: adminAllConfigSheets, applyAllConfigImport: applyAllConfigImport, exportAllConfig: exportAllConfig,
    handleAdminImportFile: handleAdminImportFile,
    exportCheck: exportCheck,
    APP_VERSION: APP_VERSION,
    APP_UPDATES: APP_UPDATES
  };
})();