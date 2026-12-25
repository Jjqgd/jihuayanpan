/* 计划研判系统 · 研判规则（仅三类：负责人岗位匹配 / 负责人时段冲突 / 防护人员冲突） */
(function (global) {
  'use strict';

  function s(v) { return v === null || v === undefined ? '' : String(v).replace(/\u00a0/g, ' ').trim(); }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function fmtMin(m) {
    if (m === null || m === undefined) return '';
    var d = Math.floor(m / 1440), r = ((m % 1440) + 1440) % 1440;
    return (d > 0 ? '次日 ' : '') + pad2(Math.floor(r / 60)) + ':' + pad2(r % 60);
  }

  /* ============ 一、岗位与项目匹配标准（v1 初稿，待按车间口径校准） ============ */
  var STD = {
    ranks: {},
    postAliases: {},
    // 施工类：负责人须为副主任及以上
    construction: ['更换道岔', '更换钢轨', '更换轨枕', '更换尖轨', '更换基本轨', '更换辙叉', '成组更换', '换轨', '换岔', '焊轨', '焊接', '铝热焊', '焊补', '焊修', '切割钢轨', '锯轨', '清筛', '拨接', '成段更换', '大机', '卸砟', '应力放散', '锚固', '插入道岔', '冻结', '更换枕木', '换枕'],
    // 维修类：负责人须为班长及以上
    maintenance: ['起道', '捣固', '改道', '拨道', '打磨', '磨光', '更换', '整修', '整理道床', '防断', '巡检', '检查', '探伤', '测量', '涂油', '砍枝', '除草', '打药', '紧固', '补充', '方正', '调整', '复紧'],
    // 一般性作业：不作岗位要求
    general: ['学习培训', '库房整理', '线下转运', '平整场地', '道床坡脚以外', '工作量调查', '其他在道床坡脚以外', '非上道', '培训', '学习', '整理库房', '内业'],
    rules: [
      { key: 'construction', name: '施工类项目', minPost: '副主任', desc: '更换道岔/钢轨/轨枕、焊轨、切割、清筛、拨接等施工类项目，负责人须为副主任及以上岗位' },
      { key: 'maintenance2', name: '维修类项目2', minPost: '副主任', desc: '更换护轨、更换胶结绝缘接头、胶结绝缘接头、绝缘接头、人工清挖翻浆、破底清筛，负责人须为副主任及以上岗位' },
      { key: 'maintenance', name: '维修类项目', minPost: '班长', desc: '起道、捣固、改道、打磨、更换整修零配件、检查巡检等维修类项目，负责人须为班长及以上岗位' },
      { key: 'general', name: '一般性作业', minPost: '', desc: '学习培训、库房整理、线下转运、道床坡脚以外等非上道一般作业，对负责人岗位不作特殊要求' }
    ]
  };

  /* ============ 一、一 岗位层级（后台可维护：同一行多个岗位视为同级） ============ */
  var DEFAULT_RANK_TIERS = [
    ['劳务工'], ['职工'], ['副班长'], ['班长'], ['副工长'],
    ['工长', '技术员'], ['车间干部', '副主任'], ['主任', '书记', '支部书记']
  ];
  var RANK_TIERS = [];
  function normalizeRankTiers(src) {
    var list = Object.prototype.toString.call(src) === '[object Array]' ? src : DEFAULT_RANK_TIERS;
    var tiers = [], seen = {};
    list.forEach(function (row) {
      var posts = [];
      if (Object.prototype.toString.call(row) === '[object Array]') posts = row.slice();
      else if (row && Object.prototype.toString.call(row.posts) === '[object Array]') posts = row.posts.slice();
      else posts = s(row).split(/[、,，;；\n\r\t ]+/);
      var clean = [];
      posts.forEach(function (p) {
        var x = s(p);
        if (x && !seen[x]) { seen[x] = 1; clean.push(x); }
      });
      if (clean.length) tiers.push(clean);
    });
    return tiers.length ? tiers : DEFAULT_RANK_TIERS.map(function (a) { return a.slice(); });
  }
  function syncRankMaps() {
    var ranks = {}, aliases = {};
    RANK_TIERS.forEach(function (posts, idx) {
      posts.forEach(function (p) {
        ranks[p] = idx;
        aliases[p] = p;
        if (p !== '车间' && aliases['车间' + p] === undefined) aliases['车间' + p] = p;
      });
    });
    if (ranks['主任'] !== undefined) aliases['车间主任'] = '主任';
    if (ranks['副主任'] !== undefined) aliases['车间副主任'] = '副主任';
    STD.ranks = ranks;
    STD.postAliases = aliases;
  }
  function getRankTiers() { return RANK_TIERS.map(function (a) { return a.slice(); }); }
  function setRankTiers(tiers) {
    RANK_TIERS = normalizeRankTiers(tiers);
    syncRankMaps();
    if (POST_RULES) {
      POST_RULES.rows.forEach(function (r) { if (r.minPost && STD.ranks[r.minPost] === undefined) r.minPost = ''; });
      if (POST_RULES.fallbackMinPost && STD.ranks[POST_RULES.fallbackMinPost] === undefined) POST_RULES.fallbackMinPost = '';
    }
    return getRankTiers();
  }
  function resetRankTiers() {
    RANK_TIERS = DEFAULT_RANK_TIERS.map(function (a) { return a.slice(); });
    syncRankMaps();
    if (POST_RULES) {
      POST_RULES.rows.forEach(function (r) { if (r.minPost && STD.ranks[r.minPost] === undefined) r.minPost = ''; });
      if (POST_RULES.fallbackMinPost && STD.ranks[POST_RULES.fallbackMinPost] === undefined) POST_RULES.fallbackMinPost = '';
    }
    return getRankTiers();
  }
  RANK_TIERS = DEFAULT_RANK_TIERS.map(function (a) { return a.slice(); });
  syncRankMaps();

  // 后台可维护的“作业项目—负责人最低岗位”对照表（可在后台维护页增删改）
  var DEFAULT_POST_RULES = {
    rows: [
      { id: 'r_construction', name: '施工类项目', keywords: STD.construction.slice(), minPost: '副主任' },
      { id: 'r_maintenance2', name: '维修类项目2', keywords: ['更换护轨', '更换胶结绝缘接头', '胶结绝缘接头', '绝缘接头', '人工清挖翻浆', '破底清筛'], minPost: '副主任' },
      { id: 'r_maintenance', name: '维修类项目', keywords: STD.maintenance.slice(), minPost: '班长' },
      { id: 'r_general', name: '一般性作业', keywords: STD.general.slice(), minPost: '' }
    ],
    fallbackMinPost: '班长'
  };
  var POST_RULES = clonePostRules(DEFAULT_POST_RULES);

  function clonePostRules(cfg) {
    return {
      rows: (cfg.rows || []).map(function (r) {
        return { id: s(r.id), name: s(r.name), keywords: (r.keywords || []).slice(), minPost: s(r.minPost) };
      }),
      fallbackMinPost: s(cfg.fallbackMinPost)
    };
  }
  function normalizePostRules(cfg) {
    var hasRows = !!(cfg && Object.prototype.toString.call(cfg.rows) === '[object Array]');
    var src = hasRows ? cfg.rows : DEFAULT_POST_RULES.rows;
    var rows = [];
    src.forEach(function (r, idx) {
      if (!r) return;
      var name = s(r.name);
      var keywords = Object.prototype.toString.call(r.keywords) === '[object Array]' ? r.keywords : s(r.keywords).split(/[、,，;；\s]+/);
      keywords = cleanKwListLocal(keywords);
      var minPost = s(r.minPost);
      if (minPost && STD.ranks[minPost] === undefined) minPost = '';
      if (!name && !keywords.length) return;
      rows.push({ id: s(r.id) || ('r' + (idx + 1)), name: name || ('规则' + (rows.length + 1)), keywords: keywords, minPost: minPost });
    });
    var fb;
    if (cfg && Object.prototype.hasOwnProperty.call(cfg, 'fallbackMinPost')) {
      fb = s(cfg.fallbackMinPost);
      if (fb && STD.ranks[fb] === undefined) fb = '';
    } else {
      fb = DEFAULT_POST_RULES.fallbackMinPost;
    }
    return { rows: rows, fallbackMinPost: fb };
  }
  function getPostRules() { return clonePostRules(POST_RULES); }
  function setPostRules(cfg) { POST_RULES = normalizePostRules(cfg); return getPostRules(); }
  function resetPostRules() { POST_RULES = clonePostRules(DEFAULT_POST_RULES); return getPostRules(); }

  /* ============ 一之二、冲突规则与盯控点（后台可维护） ============ */
  var LEVELS = ['严重', '关注', '提示'];
  var DEFAULT_CONFLICT_RULES = {
    leader: { enabled: true, level: '严重', includeDeputy: true, pairedExempt: true },
    guard: {
      enabled: true,
      roles: { liaison: true, siteGuard: true, farGuard: true, midGuard: true },
      samePlan: '关注',
      sameLeader: '关注',
      diffLeader: '严重',
      leaderGuardSame: '严重',
      leaderGuardCrossSame: '严重',
      leaderGuardCrossDiff: '严重'
    },
    ratio: { enabled: true, level: '严重', generalMax: 2, specialMax: 1, pointOutMax: 1 },
    direction: { enabled: true }
  };
  function normLevel(v, def) {
    if (v === undefined || v === null) return def;
    var x = s(v);
    if (x === '' || x === '不提示' || x === '关闭') return '';
    return LEVELS.slice().indexOf(x) >= 0 ? x : def;
  }
  function normMax(v, def) {
    var n = parseInt(v, 10);
    if (!isFinite(n) || n < 1) return def;
    if (n > 20) return 20;
    return n;
  }
  function cloneConflictRules(cfg) {
    cfg = cfg || {};
    var l = cfg.leader || {}, g = cfg.guard || {}, r = g.roles || {}, rt = cfg.ratio || {}, d = cfg.direction || {};
    return {
      leader: {
        enabled: l.enabled !== false,
        level: normLevel(l.level, DEFAULT_CONFLICT_RULES.leader.level),
        includeDeputy: l.includeDeputy !== false,
        pairedExempt: l.pairedExempt !== false
      },
      guard: {
        enabled: g.enabled !== false,
        roles: {
          liaison: r.liaison !== false,
          siteGuard: r.siteGuard !== false,
          farGuard: r.farGuard !== false,
          midGuard: r.midGuard !== false
        },
        samePlan: normLevel(g.samePlan, DEFAULT_CONFLICT_RULES.guard.samePlan),
        sameLeader: normLevel(g.sameLeader, DEFAULT_CONFLICT_RULES.guard.sameLeader),
        diffLeader: normLevel(g.diffLeader, DEFAULT_CONFLICT_RULES.guard.diffLeader),
        leaderGuardSame: normLevel(g.leaderGuardSame, DEFAULT_CONFLICT_RULES.guard.leaderGuardSame),
        leaderGuardCrossSame: normLevel(g.leaderGuardCrossSame, DEFAULT_CONFLICT_RULES.guard.leaderGuardCrossSame),
        leaderGuardCrossDiff: normLevel(g.leaderGuardCrossDiff, DEFAULT_CONFLICT_RULES.guard.leaderGuardCrossDiff)
      },
      ratio: {
        enabled: rt.enabled !== false,
        level: normLevel(rt.level, DEFAULT_CONFLICT_RULES.ratio.level),
        generalMax: normMax(rt.generalMax, DEFAULT_CONFLICT_RULES.ratio.generalMax),
        specialMax: normMax(rt.specialMax, DEFAULT_CONFLICT_RULES.ratio.specialMax),
        pointOutMax: normMax(rt.pointOutMax, DEFAULT_CONFLICT_RULES.ratio.pointOutMax)
      },
      direction: { enabled: !(d && d.enabled === false) }
    };
  }
  var CONFLICT_RULES = cloneConflictRules(DEFAULT_CONFLICT_RULES);
  function getConflictRules() { return cloneConflictRules(CONFLICT_RULES); }
  function setConflictRules(cfg) { CONFLICT_RULES = cloneConflictRules(cfg); return getConflictRules(); }
  function resetConflictRules() { CONFLICT_RULES = cloneConflictRules(DEFAULT_CONFLICT_RULES); return getConflictRules(); }

  /* 行别与作业地点一致性：识别方向词（避开“站内上道”等上道作业字样） */
  function parseDirCell(v) {
    var t = s(v).replace(/\s+/g, '');
    var station = /站内/.test(t);
    var both = /上下行|上、下行/.test(t);
    var up = /上行/.test(t) || /站内上$/.test(t) || /^上$/.test(t);
    var down = /下行/.test(t) || /站内下$/.test(t) || /^下$/.test(t);
    if (both) { up = true; down = true; }
    var single = /^单/.test(t) || /单行|单线/.test(t);
    return { raw: t, station: station, up: up, down: down, both: both, single: single };
  }
  function parseLocDir(place) {
    var t = s(place);
    // “站内上道/非上道/区间上道”中的“上道”是作业方式，不是“上行”
    var both = /上下行|上、下行|上行及下行/.test(t) || (/上行/.test(t) && /下行/.test(t));
    var up = /上行/.test(t);
    var down = /下行/.test(t);
    var station = /站内/.test(t);
    var single = /单行|单线/.test(t);
    return { station: station, up: up, down: down, both: both, single: single };
  }
  function checkDirection(e) {
    var d = parseDirCell(e && e.direction);
    if (!d.raw) return null;
    var place = s(e.place) || s(e.placeShort) || '';
    var l = parseLocDir(place);
    var shortPlace = place.replace(/\s+/g, ' ').slice(0, 70) + (place.length > 70 ? '…' : '');
    var problems = [], level = '';

    function contradiction(msg) { problems.push(msg); level = '严重'; }
    function missing(msg) { problems.push(msg); if (!level) level = '关注'; }

    var cellLabel = d.raw;
    if (d.station) {
      if (!l.station) contradiction('行别列为“' + cellLabel + '”，但作业地点未写明“站内”');
      if (d.up && !d.down) {
        if (l.down && !l.up) contradiction('行别列为“' + cellLabel + '”，作业地点写的是“下行”');
        else if (!l.up && !l.both) missing('行别列为“' + cellLabel + '”，但作业地点未写明“上行”');
      }
      if (d.down && !d.up) {
        if (l.up && !l.down) contradiction('行别列为“' + cellLabel + '”，作业地点写的是“上行”');
        else if (!l.down && !l.both) missing('行别列为“' + cellLabel + '”，但作业地点未写明“下行”');
      }
      if (d.both && !l.both) {
        if (!(l.up && l.down)) missing('行别列为“' + cellLabel + '”，但作业地点未写明“上下行”');
      }
    } else if (d.single) {
      if (l.up || l.down) contradiction('行别列为“' + cellLabel + '”（单线/单行），但作业地点写的是“' + (l.up ? '上行' : '下行') + '”');
      else if (!l.single) missing('行别列为“' + cellLabel + '”，但作业地点未写明“单行/单线”');
    } else {
      if (d.up && !d.down) {
        if (l.down && !l.up) contradiction('行别列为“上行”，作业地点写的是“下行”');
        else if (!l.up && !l.both) missing('行别列为“上行”，但作业地点未写明“上行”');
      }
      if (d.down && !d.up) {
        if (l.up && !l.down) contradiction('行别列为“下行”，作业地点写的是“上行”');
        else if (!l.down && !l.both) missing('行别列为“下行”，但作业地点未写明“下行”');
      }
      if (d.both && !l.both) {
        if (!(l.up && l.down)) missing('行别列为“上下行”，但作业地点未写明“上下行”');
      }
    }
    // 同一计划同一处作业地点同时写有上行、下行，行别却只写其中一个方向
    if (!d.both && !d.single && l.both && (d.up || d.down)) {
      missing('行别列为“' + cellLabel + '”，但作业地点同时写了“上行、下行”，无法确认对应行别');
    }
    if (!problems.length) return { ok: true };
    return {
      level: level || '关注',
      title: e.key + ' 行别“' + cellLabel + '”与作业地点不一致',
      lines: [
        '计划 ' + e.key + '（' + (e.gq || '未填工区') + '，' + (e.timeText || '—') + '）：' + problems.join('；') + '。',
        '作业地点原文：' + (shortPlace || '（空）')
      ],
      advice: '核对并统一行别列与作业地点：行别列写“站内”的，作业地点应写明“站内”；写“上行/下行/站内上/站内下”的，作业地点应写明对应行别。'
    };
  }

  /* ============ 二、作业项目风险提示词库（按关键词/作业情境匹配） ============ */
  function hasTool(e, kws) { return !!containsAny(s(e.tools), kws); }

  var RISK_RULES = [
    { key: 'dotIn', name: '点内天窗作业', special: 'dotInOn', tip: '点内作业：严格按调度命令和天窗时间进出网，未给点或点毕前必须下道，不得超范围、超前准备' },
    { key: 'dotOut', name: '点外上道作业', special: 'dotOutOn', tip: '点外无封锁天窗：严禁侵入限界、提前上道，驻站与现场防护保持联控，来车提前下道' },
    { key: 'adjacent', name: '点外邻近营业线', special: 'adjacentOut', tip: '点外非上道邻近正线：按规定做好邻近营业线登记，工具材料码放不侵限，严禁擅自上道' },
    { key: 'station', name: '站内上道', special: 'stationOn', tip: '站内股道多、调车频繁：上道前与驻站联络员确认动态，设好现场/远方防护，跨股道执行“一站、二看、三通过”' },
    { key: 'night', name: '夜间作业', special: 'night', tip: '夜间作业：头灯、移动照明配足电量，加强防护联控和人员互控，防疲劳、误判、漏看信号' },
    { key: 'winter', name: '冬季作业', special: 'winter', tip: '冬季低温：做好防寒防滑防冻，关注轨温变化及防断应急，临边登高作业先清除冰雪' },
    { key: 'trackGeo', name: '起道/捣固/改道/拨道', kw: ['起道', '起拨', '捣固', '改道', '拨道', '轨距调整', '调整轨距', '整理道床', '匀砟'], tip: function (e, hits) {
      var txt = hits.join(',');
      var seg = [];
      if (/起道|起拨/.test(txt)) seg.push('起道' + (hasTool(e, ['液压起道机', '压机杆']) ? '（液压起道机、压机杆防挤压滑落）' : '') + '分段控制起道量');
      if (/捣固/.test(txt)) {
        var mech = hasTool(e, ['内燃冲击式捣固镐', '捣固镐', '冲击镐']);
        seg.push((mech ? '内燃捣固镐/手工捣固' : '手工捣固') + '防镐头、三齿耙砸伤' + (mech ? '、燃油远离火源' : ''));
      }
      if (/改道|拨道|轨距调整|调整轨距/.test(txt)) seg.push('改道、拨道防撬棍滑脱挤伤');
      if (/整理道床|匀砟/.test(txt)) seg.push('整理道床保持道床阻力稳定');
      var end = /起道|捣固/.test(txt) ? '作业后复核水平、三角坑、轨距和道岔密贴' : '作业后复核轨距、方向和道岔密贴';
      return seg.join('；') + '；' + end;
    } },
    { key: 'turnout', name: '道岔区作业', kw: ['道岔'], skipIf: ['trackGeo'], tip: '道岔区作业防尖轨、辙叉挤压及道岔转换伤人，涉及转辙部分电务未到场严禁动转辙，作业后扳动试验确认表示' },
    { key: 'fastener', name: '更换/紧固联结零件', kw: ['联结零件', '零配件', '胶垫', '紧固', '复紧', '螺栓', '扣件', '轨距块'], tip: '拆换螺栓、扣件、胶垫防手锤/扳手挤压伤，旧件、垫片、螺栓及时回收，严禁遗留侵限' },
    { key: 'grind', name: '打磨/磨光', kw: ['打磨', '磨光', '砂轮'], tip: '打磨、磨光火花飞溅：砂轮片无裂纹、护罩齐全，戴护目镜，火花避开人员及可燃物，现场备灭火器' },
    { key: 'cut', name: '钢轨切割/锯轨', kw: ['切割', '锯轨'], tip: '切割、锯轨：砂轮片方向避开人员，防灼烫飞溅，清除周边可燃物，作业后清理火种' },
    { key: 'weld', name: '焊接/动火', kw: ['焊接', '焊轨', '焊补', '铝热焊', '焊修', '气割', '电焊'], tip: '焊接、气割动火：清除周边可燃物，戴隔热护具、护目镜，现场备灭火器，动火后专人留守复查火种' },
    { key: 'replacePart', name: '更换钢轨/道岔/辙叉', kw: ['更换钢轨', '更换尖轨', '更换基本轨', '更换辙叉', '换岔', '更换道岔', '成组更换', '插入道岔'], tip: '更换钢轨、道岔、辙叉：起重翻轨防挤压砸伤，落实把关干部，作业后检查扣件及几何尺寸' },
    { key: 'sleepers', name: '更换/方正轨枕', kw: ['更换轨枕', '换枕', '方正轨枕', '抽换轨枕', '更换枕木'], tip: '更换、方正轨枕：抬运防砸伤扭伤，抽换枕木防道床坍塌，作业后回填夯实、恢复道床阻力' },
    { key: 'diseaseBreak', name: '防断检查', kw: ['防断'], tip: '防断检查：按轨温及伤损台账逐处检查，发现断缝、伤损立即登记上报并按规定处置' },
    { key: 'inspect', name: '巡检/手工检查', kw: ['巡检', '巡查', '检查'], tip: '检查巡检走行距离长，保持联络畅通、专人瞭望，跨线执行“一站、二看、三通过”' },
    { key: 'measure', name: '测量/磨耗/焊缝调查', kw: ['正矢', '曲线', '磨耗', '焊缝', '轨距测量', '水平测量', '道尺', '轨检仪', '轨道检查仪', '支距尺'], tip: '测量调查（曲线正矢、磨耗、焊缝等）：弦线、道尺等器具跨轨测量设专人瞭望，读数后及时撤出防侵限，站线内注意邻线来车' },
    { key: 'survey', name: '工作量调查', kw: ['工作量调查'], tip: '现场工作量调查：注意走行和来车安全，测量工具不侵限，调查数据现场核对准确' },
    { key: 'electricMeasure', name: '电阻测量', kw: ['电阻测量', '电阻测试'], tip: '电阻测量：使用电阻测试仪前检查电量、表笔绝缘，测量时人体不得碰触两轨防触电，测量位置来车前及时撤离' },
    { key: 'trim', name: '砍枝除草打药', kw: ['砍枝', '除草', '打药', '修剪', '喷洒'], tip: function (e, hits) {
      var sp = /打药|喷洒/.test(hits.join(','));
      return '砍枝除草' + (sp ? '打药' : '') + '：砍刀、镰刀防割伤，戴防护手套' + (sp ? '；打药戴防毒口罩、护目镜和手套，注意风向防药液中毒' : '') + '；防蛇虫叮咬';
    } },
    { key: 'offtrack', name: '线下转运/平整场地', kw: ['线下转运', '转运机工具', '转运', '搬运', '平整场地'], tip: '线下转运、平整场地：搬运防砸伤扭伤，机具材料码放稳固不侵限，邻近正线按规定登记并设防护' },
    { key: 'outsideBallast', name: '道床坡脚以外作业', kw: ['道床坡脚以外'], tip: '道床坡脚以外作业：虽在坡脚外，邻近正线仍须按规定登记、设好防护，工具材料码放不侵限，严禁擅自上道' },
    { key: 'marker', name: '埋桩/标志刷新', kw: ['标桩', '标志', '刷新', '标识', '警示牌', '标牌'], tip: '埋设标桩、刷新标志：作业前探明电缆、光缆等管线位置防误挖，工具材料不得侵限' },
    { key: 'slope', name: '路肩/水沟/栅栏/护坡整修', kw: ['路肩', '水沟', '盖板', '栅栏', '绿篱', '声屏障', '防抛网', '护坡', '挡墙', '排水沟', '天沟', '清淤', '护网', '防护网', '封闭网'], tip: '路肩、水沟、栅栏整修：临边作业防坍塌坠落，规范系挂安全绳，工具材料防坠入侵限' },
    { key: 'ballast', name: '卸砟/轨料整理', kw: ['卸砟', '轨料', '堆载', '补充道砟', '旧料', '轨料回收'], tip: '卸砟、轨料整理：防车辆碰撞和轨料滚落砸伤，卸砟及堆放不得侵入限界、不得偏载' },
    { key: 'largeMachine', name: '大机作业', kw: ['大机', '捣固车', '稳定车', '配砟车', '打磨车'], tip: '大机作业：严格执行调度命令、防护及避让距离，人员进入机械盲区前必须联控确认' },
    { key: 'bridge', name: '桥隧涵作业', kw: ['桥梁', '隧道', '涵洞', '桥上', '隧道内'], tip: '桥隧涵作业：临边设防护栏杆并系安全绳，防高处坠落和工具材料坠入限界' },
    { key: 'flood', name: '防洪防汛作业', kw: ['防洪', '防汛', '溜坍', '塌方'], tip: '防洪防汛作业：关注雨情水情，警惕边坡溜坍、路基下沉，遇险先撤离再报告' },
    { key: 'stress', name: '应力放散/轨温控制', kw: ['应力放散', '轨温控制'], tip: '应力放散、轨温控制：按锁定轨温组织作业，持续监测轨温，防胀轨、断轨' },
    { key: 'lifting', name: '吊装/起吊作业', kw: ['吊装', '起重', '吊车'], tip: '吊装作业：设专职指挥和防护，吊臂、吊物不得侵入限界或接触网，人员严禁站在吊物下方' },
    { key: 'pipe', name: '电缆/光缆/管线防护', kw: ['电缆', '光缆', '管线'], tip: '既有电缆、光缆、管线附近作业先探明位置，严禁盲目开挖，防止挖断影响行车' },
    { key: 'insulation', name: '绝缘接头/胶结绝缘检查', kw: ['胶结绝缘', '绝缘接头', '绝缘'], tip: '绝缘接头、胶结绝缘处检查：防轨道电路红光带或短路，使用绝缘工具，检查后确认绝缘性能' },
    { key: 'training', name: '学习培训', kw: ['学习培训', '培训', '学习'], tip: '室内学习培训，不涉及营业线上道作业；注意往返途交通安全' },
    { key: 'warehouse', name: '库房整理', kw: ['库房整理', '整理库房'], tip: '库房整理：重物搬抬防砸伤，登高取物防坠落，注意用电及消防' },
    { key: 'signalCoop', name: '电务配合/道岔调试', special: 'signalCoop', tip: '电务配合：电务未到场严禁动设转辙部分，按点内约定时间配合调试道岔、轨道电路，作业后共同确认表示' },
    { key: 'sharedWindow', name: '共用天窗/多工区交叉', special: 'sharedWindow', tip: '共用天窗：与共用工区确认作业分界和进出网路径，加强驻站、现场联控，防止误入对方作业区段' },
    { key: 'cross', name: '跨线/跨站线', special: 'cross', tip: '跨线、跨站线：按跨线点集中通过，执行“一站、二看、三通过”，专人防护，作业后按原路返回' },
    { key: 'passage', name: '备用通道门/进出网', special: 'passage', tip: '备用通道门、进出网：按规定通道进出，进出门前后清点人员机具，严禁擅自变更进出网地点' },
    { key: 'external', name: '厂家/外单位配合', special: 'external', tip: '厂家、外单位人员配合：作业前安全交底并纳入统一防护，限定活动范围，不得单独进入营业线' },
    { key: 'vehicle', name: '汽车配合', special: 'vehicle', tip: '汽车配合：停靠安全地点，不侵入限界，装卸材料设专人指挥，驾驶员不得远离车辆' },
    { key: 'cart', name: '小车/平板小车', special: 'cart', tip: '四轮平板小车：明确小车负责人、防护人和走行路径，停放防溜，严禁溜放、超载和无防护推行' },
    { key: 'ladder', name: '梯子/登高', special: 'ladder', tip: '使用梯子登高：梯脚防滑、专人扶梯，禁止站在梯子最上层，工具用工具袋传递防坠落砸伤' },
    { key: 'tarp', name: '篷布遮盖', special: 'tarp', tip: '篷布遮盖：绑扎牢固，防大风吹起侵限，列车通过前确认无松脱并防压伤' },
    { key: 'rope', name: '安全绳/临边防护', special: 'rope', tip: '配备安全绳：临边、登高作业必须挂设牢固、高挂低用，作业前专人检查确认' },
    { key: 'dotInMisjudge', name: '点内防误判', kw: ['点内防误判', '防误判'], tip: '点内防误判：作业前共同核对调度命令、天窗起止时间、行别、股道和道岔号，防止误判行别、误入邻线、超范围作业' },
    { key: 'confirmDirection', name: '确认行别', kw: ['确认行别', '核对行别', '行别确认', '确认上下行'], tip: '确认行别：作业前与驻站联络员、现场防护员共同核对确认上行/下行及站内股道，防止误判行别、上错道' },
    { key: 'shortCircuitWire', name: '测试短路铜线', kw: ['测试短路铜线', '短路铜线', '铜线测试', '短路线测试'], tip: '测试短路铜线：使用前检查铜线绝缘和夹具完好，按规定顺序装设、拆除，防止轨道电路红光带或短路，作业后确认撤除并清点' },
    { key: 'oil', name: '涂油/螺栓保养', kw: ['涂油', '螺栓保养', '螺栓除锈'], tip: '涂油、螺栓保养：油漆、油料远离火源，戴手套护目，作业后清理油污，工具材料不得遗留侵限' },
    { key: 'railGap', name: '轨缝/轨撑/拉杆整修', kw: ['轨缝', '轨撑', '轨距拉杆', '拉杆', '轨距杆'], tip: '轨缝、轨撑、轨距拉杆整修：撬动防滑脱挤伤，拆卸后及时恢复紧固，防止轨距变化和部件侵限' },
    { key: 'crossing', name: '道口/人行过道', kw: ['道口', '人行过道', '平过道'], tip: '道口、人行过道作业：设专人防护和警示，铺面、护轨、轮缘槽整修后确认平顺，工具材料及时撤离限界' },
    { key: 'heightLimit', name: '限高架/上跨设备', kw: ['限高架', '防撞架', '上跨桥', '立交桥'], tip: '限高架、上跨设备作业：登高防坠落，构配件防坠入侵限，作业后确认净空和限高标志符合要求' },
    { key: 'flawDetect', name: '钢轨探伤', kw: ['探伤'], tip: '钢轨探伤：仪器上道设专人防护，来车提前下道避让，发现伤损按规定标记、复核并上报，严禁漏检' },
    { key: 'excavator', name: '挖机/挖掘机配合', kw: ['挖机', '挖掘机'], tip: '挖掘机配合：设专人指挥，作业半径内严禁站人，挖臂与接触网、电缆保持安全距离，防止挖断电缆、碰触接触网' },
    { key: 'railCar', name: '轨道车配合', kw: ['轨道车', '轨道平车'], tip: '轨道车配合：严格执行调度命令和拦停防护，装卸路料防偏载、防坠落，人员机具提前撤离限界' },
    { key: 'temporaryPower', name: '临时用电/发电机', kw: ['发电机', '临时用电', '配电箱', '电焊机'], tip: '临时用电、发电机作业：一机一闸一漏保，线路架空或穿管保护，防触电、防漏电起火，作业完毕断电' },
    { key: 'dangerTree', name: '危树处理/砍树', kw: ['危树', '砍树', '修剪树枝', '倒树'], tip: '危树处理、砍树：设专人监护和防护，控制倒树方向，保持与接触网、线路安全距离，防止倒树侵限、碰网' },
    { key: 'foreignObject', name: '异物/杂物清理', kw: ['异物', '清理垃圾', '垃圾', '杂物'], tip: '异物、杂物清理：作业人员注意来车，清理物及时装袋或运离，严禁堆放侵限，防止异物上线和火灾' },
    { key: 'emergency', name: '应急抢修', kw: ['抢修', '应急处置', '抢险', '临时处置'], tip: '应急抢修：先防护后作业，设专人瞭望和联控，人员机具及时撤离限界，按应急程序报告并做好现场记录' },
    { key: 'avoidTrain', name: '来车避让', kw: ['来车', '避车', '列车通过'], tip: '来车避让：列车通过前提前下道，人员机具撤出限界并确认，执行“先下道后举报”，严禁抢点作业' }
  ];

  /* ============ 二、一 风险提示词库（后台可维护、可导入导出） ============ */
  function defaultRiskConfig() {
    return RISK_RULES.map(function (r) {
      var fn = typeof r.tip === 'function' ? r.tip : null;
      return {
        key: r.key,
        name: r.name,
        kw: (r.kw || []).slice(),
        special: r.special || '',
        skipIf: (r.skipIf || []).slice(),
        tipFn: fn,
        tipText: fn ? '' : s(r.tip)
      };
    });
  }
  var RISK_CONFIG = defaultRiskConfig();
  // 简报用短标签：只给关键词，不展开长句
  var RISK_SHORT = {
    dotIn: '点内防超范围', dotOut: '点外防侵限', adjacent: '邻近营业线', station: '站内防来车', night: '夜间防疲劳', winter: '冬季防断防滑',
    trackGeo: '起拨捣改防挤伤', turnout: '道岔防挤伤', fastener: '扣件防挤压', grind: '打磨防飞溅', cut: '切割防灼烫', weld: '动火防火',
    replacePart: '重件防砸伤', sleepers: '换枕防坍塌', diseaseBreak: '防断检查', inspect: '巡检防来车', measure: '测量防侵限',
    survey: '调查防来车', electricMeasure: '电阻测量防触电', trim: '砍树打药防伤害', offtrack: '搬运防砸伤', outsideBallast: '坡脚外防侵限',
    marker: '标志防挖断', slope: '临边防坠落', ballast: '卸砟防滚落', largeMachine: '大机防盲区', bridge: '桥隧防坠落',
    flood: '防洪防溜坍', stress: '防胀防断', lifting: '吊装防坠物', pipe: '管线防挖断', insulation: '绝缘防红光带',
    training: '培训防途安', warehouse: '库房防砸坠', signalCoop: '电务联控防误动', sharedWindow: '共用天窗防误入', cross: '跨线一站二看三通过',
    passage: '通道门防遗留', external: '外单位防失管', vehicle: '汽车防侵限', cart: '小车防溜防脱', ladder: '登高防坠落',
    tarp: '篷布防松脱', rope: '安全绳高挂低用', dotInMisjudge: '点内防误判', confirmDirection: '确认行别', shortCircuitWire: '短路铜线防红光带',
    oil: '涂油防污染', railGap: '轨缝防变化', crossing: '道口防侵限', heightLimit: '限高架防坠物', flawDetect: '探伤防漏检',
    excavator: '挖机防触电挖断', railCar: '轨道车防侵限', temporaryPower: '临电防触电', dangerTree: '危树防倒侵限',
    foreignObject: '异物防侵限', emergency: '抢修先防护', avoidTrain: '来车提前下道'
  };
  function riskBaselineTip(r) {
    if (!r) return '';
    if (r.tipFn) return s(r.tipFn({ tools: '', position: '', place: '', dotIn: false, date: '' }, r.kw || []));
    return s(r.tipText);
  }
  function getRiskRules() {
    return RISK_CONFIG.map(function (r) {
      var dynamic = !!r.tipFn;
      return {
        key: r.key,
        name: r.name,
        kw: (r.kw || []).slice(),
        tip: dynamic ? riskBaselineTip(r) : s(r.tipText),
        special: r.special || '',
        dynamic: dynamic
      };
    });
  }
  function setRiskRules(rows) {
    if (Object.prototype.toString.call(rows) !== '[object Array]') return getRiskRules();
    var builtin = {}, out = [], seen = {};
    RISK_RULES.forEach(function (r) { builtin[r.key] = r; });
    rows.forEach(function (row, idx) {
      if (!row) return;
      var name = s(row.name), tip = s(row.tip), key = s(row.key);
      if (!name || !tip) return;
      if (!key) {
        key = 'custom_r' + (idx + 1);
        while (seen[key] || builtin[key]) key += '_';
      }
      if (seen[key]) {
        key = key + '_' + (idx + 1);
        while (seen[key] || builtin[key]) key += '_';
      }
      seen[key] = 1;
      var kw = Object.prototype.toString.call(row.kw) === '[object Array]'
        ? cleanKwListLocal(row.kw)
        : cleanKwListLocal(s(row.kw).split(/[、,，;；\s]+/));
      var base = builtin[key] || null;
      var special = base && base.special ? base.special : '';
      var skipIf = base && base.skipIf ? base.skipIf.slice() : [];
      var fn = base && typeof base.tip === 'function' ? base.tip : null;
      var baseline = fn ? s(fn({ tools: '', position: '', place: '', dotIn: false, date: '' }, base.kw || [])) : '';
      var useFn = !!fn && tip === baseline;
      out.push({ key: key, name: name, kw: kw, special: special, skipIf: skipIf, tipFn: useFn ? fn : null, tipText: useFn ? '' : tip });
    });
    if (!out.length) return getRiskRules();
    RISK_CONFIG = out;
    return getRiskRules();
  }
  function resetRiskRules() {
    RISK_CONFIG = defaultRiskConfig();
    return getRiskRules();
  }

  /* ============ 二之二、方案提醒：点内计划文字字面 + 上/下行计划按作业项目判断 ============ */
  var WORK_DEFAULT_KW = cleanKwListLocal(['起道', '起拨', '捣固', '改道', '拨道', '轨距调整', '调整轨距', '方正轨枕', '抽换轨枕', '清挖翻浆', '清筛', '破底']);
  var STATION_CONSTRUCTION_DEFAULT_KW = cleanKwListLocal(['大机']);
  var STATION_WORK_DEFAULT_KW = cleanKwListLocal(['换轨', '护轨', '尖轨', '换岔', '基本轨', '岔心', '钢轨']);
  var DEFAULT_SCHEME_KW = {
    construction: STD.construction.slice(),
    work: WORK_DEFAULT_KW,
    stationConstruction: STATION_CONSTRUCTION_DEFAULT_KW,
    stationWork: STATION_WORK_DEFAULT_KW
  };
  var SCHEME_KW = {
    construction: DEFAULT_SCHEME_KW.construction.slice(),
    work: DEFAULT_SCHEME_KW.work.slice(),
    stationConstruction: DEFAULT_SCHEME_KW.stationConstruction.slice(),
    stationWork: DEFAULT_SCHEME_KW.stationWork.slice()
  };

  function cleanKwListLocal(arr) {
    var out = [], seen = {};
    (arr || []).forEach(function (v) {
      var x = s(v);
      if (x && !seen[x]) { seen[x] = 1; out.push(x); }
    });
    return out;
  }
  function getSchemeKw() {
    return {
      construction: SCHEME_KW.construction.slice(),
      work: SCHEME_KW.work.slice(),
      stationConstruction: SCHEME_KW.stationConstruction.slice(),
      stationWork: SCHEME_KW.stationWork.slice()
    };
  }
  function setSchemeKw(cfg) {
    cfg = cfg || {};
    if (Object.prototype.toString.call(cfg.construction) === '[object Array]') SCHEME_KW.construction = cleanKwListLocal(cfg.construction);
    var workArr = Object.prototype.toString.call(cfg.work) === '[object Array]' ? cfg.work.slice() : null;
    // 兼容旧版词库：旧“动道方案”词全部并入“作业方案”
    if (Object.prototype.toString.call(cfg.track) === '[object Array]') workArr = (workArr || []).concat(cfg.track);
    if (workArr) SCHEME_KW.work = cleanKwListLocal(workArr);
    if (Object.prototype.toString.call(cfg.stationConstruction) === '[object Array]') SCHEME_KW.stationConstruction = cleanKwListLocal(cfg.stationConstruction);
    if (Object.prototype.toString.call(cfg.stationWork) === '[object Array]') SCHEME_KW.stationWork = cleanKwListLocal(cfg.stationWork);
    return getSchemeKw();
  }
  function resetSchemeKw() {
    SCHEME_KW = {
      construction: DEFAULT_SCHEME_KW.construction.slice(),
      work: DEFAULT_SCHEME_KW.work.slice(),
      stationConstruction: DEFAULT_SCHEME_KW.stationConstruction.slice(),
      stationWork: DEFAULT_SCHEME_KW.stationWork.slice()
    };
    return getSchemeKw();
  }

  var SCHEME_TYPES = [
    { key: 'cart', name: '小车方案', literal: true, kws: ['小车方案'], desc: '仅看“点内”计划：同一工区同一大时间段内存在点外大时段与点内配套计划时，若配套计划文字中写明“小车方案”（如“是否有小车方案：有”），则该组点内计划一律提醒编制“小车方案”；点内计划文字写有“小车方案”的也提醒；点外计划不提示。' },
    { key: 'fire', name: '动火方案', literal: true, kws: ['动火方案'], desc: '仅看“点内”计划：计划文字中明确写有“动火方案”，或计划/作业机具中注明配备“灭火器”时提醒；点外计划不提示。' },
    { key: 'work', name: '作业方案', literal: true, kws: ['作业方案', '动道方案', '动道'], infer: true, desc: '仅看“点内”计划：文字明确写有“作业方案/动道方案（动道）”直接提醒；行别含“上/下”时按“作业方案词库”判断（默认起道、起拨、捣固、改道、拨道、轨距调整、调整轨距、方正轨枕、抽换轨枕、清挖翻浆、清筛、破底）；行别为“站内”时按“站内作业方案词库”判断（默认换轨、护轨、尖轨、换岔、基本轨、岔心、钢轨）；词库均可在“后台维护”页维护。' },
    { key: 'construction', name: '施工方案', infer: true, desc: '仅看“点内”计划：行别含“上/下”时按“施工方案词库”判断（默认更换道岔/钢轨/轨枕、焊轨、清筛、拨接、大机等）；行别为“站内”时按“站内施工方案词库”判断（默认大机）；词库均可在“后台维护”页维护。' }
  ];

  function uniqPush(arr, v) { if (v && arr.indexOf(v) < 0) arr.push(v); }

  function schemeLiteralHit(text, kw) {
    if (!text || !kw) return false;
    var t = String(text);
    var neg = '无|没有|不需要|不用|无需|不涉及|未涉及|未办理|未写|未明确|未注明|未提|不填';
    // 排除“无小车方案 / 不需要动火方案 / 动火方案未写 / 动道方案：无”等否定或未填写写法
    var variants = kw === '动道' ? ['动道方案', '动道'] : [kw];
    variants.forEach(function (v) {
      var escKw = v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      t = t.replace(new RegExp('(?:' + neg + ')\\s*' + escKw, 'g'), '');
      t = t.replace(new RegExp(escKw + '\\s*[:：]?\\s*(?:' + neg + ')', 'g'), '');
    });
    for (var i = 0; i < variants.length; i++) {
      if (t.indexOf(variants[i]) >= 0) return true;
    }
    return false;
  }

  function dirHasUpDown(e) {
    return /[上下]/.test(s(e && e.direction));
  }

  // 点内计划：行别为“站内”时按站内词库判断；行别含“上/下”时按既有词库判断。
  // 施工方案与作业方案词库分别判断，命中哪个提醒哪个；两个词库同时命中时分别提醒
  function inferSchemeFlags(e) {
    if (!e || !e.dotIn) return [];
    var dir = s(e.direction);
    var station = dir.indexOf('站内') >= 0;
    if (!station && !dirHasUpDown(e)) return [];
    var items = parseItems(e.itemsText).map(function (x) { return x.name; });
    var extra = '';
    var em = s(e.note).match(/补充作业项目\s*[:：]\s*([^\n；;]+)/);
    if (em) extra = s(em[1]);
    var workText = items.join('\n') + (extra ? '\n' + extra : '');
    if (!s(workText)) workText = s(e.itemsText);
    var head = station
      ? '点内计划，行别“' + dir + '”为站内，'
      : '点内计划，行别“' + dir + '”含上/下行字眼，';
    var kwC = station ? SCHEME_KW.stationConstruction : SCHEME_KW.construction;
    var kwW = station ? SCHEME_KW.stationWork : SCHEME_KW.work;
    var nameC = station ? '站内施工方案词库' : '施工方案词库';
    var nameW = station ? '站内作业方案词库' : '作业方案词库';
    var flags = [];
    var hitC = containsAny(workText, kwC);
    if (hitC) flags.push({ key: 'construction', basis: head + '作业项目含“' + hitC + '”，命中' + nameC });
    var hitW = containsAny(workText, kwW);
    if (hitW) flags.push({ key: 'work', basis: head + '作业项目含“' + hitW + '”，命中' + nameW });
    return flags;
  }

  // 同一工区“点外大时间段 + 点内配套计划”：配套计划文字写明“小车方案”的，该组点内计划一律提醒小车方案；点外不提醒
  function cartCompanionMap(entries) {
    var map = {};
    var list = entries || [];
    function hasCartText(x) {
      if (!x) return false;
      var txt = [s(x.planScheme), s(x.note), s(x.itemsText), s(x.reason)].join('\n');
      return schemeLiteralHit(txt, '小车方案');
    }
    list.forEach(function (outE) {
      if (!outE || outE.dotIn) return;
      var gq = s(outE.gq);
      if (!gq || outE.start === null || outE.start === undefined || outE.end === null || outE.end === undefined) return;
      var candidates = [];
      list.forEach(function (inE) {
        if (!inE || !inE.dotIn || s(inE.gq) !== gq) return;
        if (inE.key === outE.key) return;
        if (inE.start === null || inE.start === undefined || inE.end === null || inE.end === undefined) return;
        if (outE.start <= inE.start && outE.end >= inE.end) candidates.push(inE);
      });
      if (!candidates.length) return;
      var hasLiteral = hasCartText(outE) || candidates.some(hasCartText);
      if (!hasLiteral) return;
      candidates.forEach(function (inE) {
        if (!map[inE.key]) map[inE.key] = outE;
      });
    });
    return map;
  }

  function schemeFlags(e, entries) {
    if (!e || !e.dotIn) return [];
    var text = [s(e.planScheme), s(e.note), s(e.itemsText), s(e.reason)].join('\n');
    var flags = [], flagMap = {};
    function addFlag(key, basis) {
      if (flagMap[key]) {
        if (basis && flagMap[key].basis.indexOf(basis) < 0) flagMap[key].basis += '；' + basis;
        return;
      }
      var t = null;
      SCHEME_TYPES.forEach(function (x) { if (x.key === key) t = x; });
      if (!t) return;
      var f = { key: t.key, name: t.name, status: 'ok', label: '需' + t.name, short: t.name, basis: basis || '' };
      flagMap[key] = f;
      flags.push(f);
    }
    SCHEME_TYPES.forEach(function (t) {
      if (!t.literal) return;
      var hits = (t.kws || []).filter(function (k) { return schemeLiteralHit(text, k); });
      if (hits.length) addFlag(t.key, '点内计划文字中明确写有“' + hits[0] + '”');
    });
    // 小车方案：同一工区同一大时间段内存在点外大时段与点内配套计划，且配套计划文字写明“小车方案”时，只提醒点内计划
    var cartComp = entries ? cartCompanionMap(entries)[e.key] : null;
    if (cartComp) addFlag('cart', '同一工区同一大时间段内有多条点内外配套计划，且计划文字写明“小车方案”（点外大时段 ' + cartComp.key + ' 覆盖本条点内计划），点内计划一律提醒小车方案');
    // 动火方案：计划/作业机具中注明配备“灭火器”也提醒
    var fireText = [s(e.planScheme), s(e.note), s(e.itemsText), s(e.reason), s(e.tools)].join('\n');
    if (schemeLiteralHit(fireText, '灭火器')) addFlag('fire', '点内计划或作业机具中注明配备“灭火器”');
    inferSchemeFlags(e).forEach(function (f) { addFlag(f.key, f.basis); });
    // 按 SCHEME_TYPES 固定顺序输出
    var ordered = [];
    SCHEME_TYPES.forEach(function (t) { if (flagMap[t.key]) ordered.push(flagMap[t.key]); });
    return ordered;
  }

  /* ============ 人员解析 ============ */
  function splitPersons(text) {
    var t = s(text);
    if (!t) return [];
    var out = [], cur = '', depth = 0, i, ch;
    for (i = 0; i < t.length; i++) {
      ch = t.charAt(i);
      if (ch === '（' || ch === '(') depth++;
      if (ch === '）' || ch === ')') depth = Math.max(0, depth - 1);
      var sep = (depth === 0) && /[、,，;；\/\n\r\t]/.test(ch);
      if (sep) { if (cur.trim()) out.push(cur.trim()); cur = ''; }
      else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    // 括号外空格分隔的多人
    var out2 = [];
    out.forEach(function (tok) {
      var buf = '', d = 0, arr = [];
      for (var k = 0; k < tok.length; k++) {
        var c = tok.charAt(k);
        if (c === '（' || c === '(') d++;
        if (c === '）' || c === ')') d = Math.max(0, d - 1);
        if (c === ' ' && d === 0) { if (buf.trim()) arr.push(buf.trim()); buf = ''; } else buf += c;
      }
      if (buf.trim()) arr.push(buf.trim());
      (arr.length > 1 ? arr : [tok]).forEach(function (x) { out2.push(x); });
    });
    return out2.map(parsePerson).filter(function (p) { return p.name; });
  }

  function parsePerson(raw) {
    var full = s(raw);
    var tokens = [];
    full.replace(/[（(]([^（）()]*)[)）]/g, function (_, inner) { tokens.push(s(inner)); return ''; });
    var name = full.replace(/[（(][^（）()]*[)）]/g, '').replace(/\s+/g, '').trim();
    var post = '', level = '';
    tokens.forEach(function (tk) {
      if (!tk) return;
      if (/级$/.test(tk) && tk.length <= 4) { level = tk; return; }
      var mapped = STD.postAliases[tk];
      if (mapped) post = mapped;
    });
    return { raw: full, name: name, post: post, level: level };
  }

  /* ============ 作业项目解析 ============ */
  function parseItems(text) {
    var t = s(text);
    if (!t) return [];
    var parts = t.split(/\s*计划\s*[:：]\s*/);
    var items = [];
    for (var i = 0; i < parts.length; i++) {
      var seg = parts[i].replace(/^\s+|\s+$/g, '');
      if (!seg) continue;
      if (i > 0) {
        var m = seg.match(/^([\d.]+)\s*([\s\S]*)$/);
        if (m) {
          if (items.length) items[items.length - 1].qty = m[1];
          seg = m[2];
        }
      }
      seg = seg.trim();
      if (!seg) continue;
      var cat = '', name = seg;
      var mm = seg.match(/^([\s\S]*?)[\s\u3000]+(维修[ⅠⅡⅢⅣⅤIVX]*|施工[\u4e00-\u9fa5ⅠⅡⅢⅣⅤIVX0-9]*|检查|其他|整修)\s*$/);
      if (mm) { name = mm[1].trim(); cat = mm[2]; }
      else {
        var sp = seg.split(/\s{2,}/);
        if (sp.length > 1) { cat = sp[sp.length - 1].trim(); name = sp.slice(0, sp.length - 1).join(' ').trim(); }
      }
      name = name.replace(/\s+/g, ' ').trim();
      if (!name) continue;
      if (/^[（(]\s*\d+[.、]/.test(name)) continue;
      items.push({ name: name, cat: cat, qty: null });
    }
    return items;
  }

  function splitUnit(name) {
    var m = name.match(/^([\s\S]+?)[（(]([^（）()]*)[)）]\s*$/);
    if (m && m[2].length <= 6) return { core: m[1].trim(), unit: m[2].trim() };
    return { core: name, unit: '' };
  }

  function mergeItems(items) {
    var order = [], map = {};
    items.forEach(function (it) {
      var su = splitUnit(it.name);
      var key = su.core + '|' + su.unit;
      if (!map[key]) { map[key] = { core: su.core, unit: su.unit, qty: 0, hasQty: false, count: 0 }; order.push(key); }
      var g = map[key];
      g.count++;
      if (it.qty !== null && it.qty !== undefined && it.qty !== '' && !isNaN(Number(it.qty))) { g.qty += Number(it.qty); g.hasQty = true; }
    });
    return order.map(function (k) {
      var g = map[k];
      var q = g.hasQty ? (Math.round(g.qty * 100) / 100) : '';
      return g.core + (g.hasQty ? q + g.unit : '');
    });
  }

  function containsAny(text, arr) {
    for (var i = 0; i < arr.length; i++) if (text.indexOf(arr[i]) >= 0) return arr[i];
    return '';
  }

  function classifyItem(name, dotIn) {
    // 对照表可后台维护：同一项目命中多行时取岗位要求最高的一行（不限视为最低）
    var hit = null, hitRank = -1, hitKw = '';
    POST_RULES.rows.forEach(function (r) {
      if (!r.keywords || !r.keywords.length) return;
      var kw = containsAny(name, r.keywords);
      if (!kw) return;
      var rk = r.minPost ? (STD.ranks[r.minPost] || 0) : 0;
      if (!hit || rk > hitRank || (rk === hitRank && kw.length > hitKw.length)) { hit = r; hitRank = rk; hitKw = kw; }
    });
    if (hit) return { kind: hit.name, kindName: hit.name, minPost: hit.minPost, hitKw: hitKw, ruleId: hit.id };
    if (dotIn && POST_RULES.fallbackMinPost) return { kind: '点内', kindName: '点内作业（未命中专项规则）', minPost: POST_RULES.fallbackMinPost };
    return { kind: '一般', kindName: '一般性作业', minPost: '' };
  }

  function isOnTrack(e) {
    var pos = s(e.position), place = s(e.place);
    if (/非上道/.test(pos)) return false;
    if (/^[（(]?非上道/.test(place)) return false;
    if (/(站内|区间)?上道/.test(place) && !/非上道/.test(place)) return true;
    if (/上道/.test(pos)) return true;
    if (/^站内$|^区间$|站内[+﹢＋]区间|^区间[+﹢＋]/.test(pos)) return true;
    return false;
  }

  /* 驻站联络员与主防护员配比研判辅助：现场防护人即主防护员 */
  function isPointOutOnTrack(e) {
    var wt = s(e.workType), place = s(e.place);
    return wt.indexOf('点外') >= 0 && place.indexOf('上道') >= 0 && place.indexOf('非上道') < 0;
  }
  function isSpecialRatioWork(e) {
    var txt = [s(e.category), s(e.planType), s(e.workType), s(e.itemsText)].join(' ');
    if (/施工/.test(txt)) return true;
    var lv = s(e.level);
    if (/^(Ⅰ|I)(级)?$/.test(lv) && /维修/.test(txt)) return true;
    if (/Ⅰ级维修|I级维修|Ⅰ级|I级/.test(txt) && /维修/.test(txt)) return true;
    if (/维修\s*(Ⅰ|I)(?![ⅠⅡⅢⅣⅤ])/.test(txt)) return true;
    return false;
  }

  function isNight(e) {
    if (e.start === null || e.start === undefined || e.end === null || e.end === undefined) return false;
    return e.end > 18 * 60 + 30 || e.start < 6 * 60 || e.end > 1440;
  }

  function isIndoor(e) { return /学习培训|库房整理|培训|学习/.test(s(e.itemsText) + s(e.note)); }

  function matchedRisks(e) {
    var itemsRaw = s(e.itemsText);
    var fullText = [itemsRaw, s(e.note), s(e.planScheme), s(e.reason)].join('\n');
    var extraWork = '';
    var em = s(e.note).match(/补充作业项目\s*[:：]\s*([^\n；;]+)/);
    if (em) extraWork = s(em[1]);
    var parsedNames = parseItems(itemsRaw).map(function (x) { return x.name; }).join('\n');
    var workText = [parsedNames, extraWork, s(e.planScheme)].join('\n');
    var posPlace = s(e.position) + s(e.place);
    var indoor = isIndoor(e);
    var month = 0;
    var dm = s(e.date).match(/^\d{4}-(\d{2})/);
    if (dm) month = parseInt(dm[1], 10);
    var out = [], used = {}, order = 0;
    RISK_CONFIG.forEach(function (r) {
      var hit = false, hits = [];
      if (r.special === 'dotInOn') hit = !!e.dotIn && isOnTrack(e) && !indoor;
      else if (r.special === 'dotOutOn') hit = !e.dotIn && isOnTrack(e) && !indoor;
      else if (r.special === 'adjacentOut') hit = !e.dotIn && !isOnTrack(e) && !indoor && /非上道|站内|区间|邻近|线路/.test(posPlace);
      else if (r.special === 'stationOn') hit = /站内/.test(s(e.position)) && isOnTrack(e) && !indoor;
      else if (r.special === 'night') hit = isNight(e);
      else if (r.special === 'winter') hit = (month === 12 || month === 1 || month === 2) && !indoor;
      else if (r.special === 'signalCoop') hit = /电务配合|电务调试|转辙/.test(fullText);
      else if (r.special === 'sharedWindow') hit = /天窗共用/.test(fullText);
      else if (r.special === 'cross') hit = /跨线|跨站线|横越/.test(fullText);
      else if (r.special === 'passage') hit = /备用通道门|进出门|进出网|通道门/.test(fullText);
      else if (r.special === 'external') hit = /厂家|外单位/.test(fullText);
      else if (r.special === 'vehicle') hit = /汽车配合/.test(fullText);
      else if (r.special === 'cart') hit = /小车|平板车/.test(fullText + '\n' + s(e.tools));
      else if (r.special === 'ladder') hit = /梯子|登高/.test(fullText + '\n' + s(e.tools));
      else if (r.special === 'tarp') hit = /篷布/.test(fullText + '\n' + s(e.tools));
      else if (r.special === 'rope') hit = /安全绳/.test(fullText + '\n' + s(e.tools));
      else if (r.kw && r.kw.length) {
        var kwText = r.key === 'insulation' ? fullText : workText;
        r.kw.forEach(function (k) { if (kwText.indexOf(k) >= 0) hits.push(k); });
        hit = hits.length > 0;
      }
      if (!hit) return;
      if (r.skipIf && r.skipIf.some(function (k) { return used[k]; })) return;
      if (!used[r.key]) {
        used[r.key] = 1;
        out.push({
          key: r.key,
          name: r.name,
          short: RISK_SHORT[r.key] || r.name || '',
          tip: r.tipFn ? r.tipFn(e, hits) : s(r.tipText),
          idx: order++
        });
      }
    });
    return out;
  }

  function riskTips(e) {
    return matchedRisks(e).map(function (x) { return x.tip; });
  }

  // 简要重点提醒的优先级：具体作业风险 > 关键联控/配合 > 场景底线 > 冬季/通道等通用项
  var BRIEF_PRIORITY = {
    weld: 100, grind: 100, cut: 100,
    emergency: 96, trackGeo: 95, replacePart: 94, sleepers: 93, largeMachine: 92, lifting: 92, bridge: 91, stress: 91, flood: 91, cart: 90, shortCircuitWire: 90,
    dotInMisjudge: 89, confirmDirection: 89, excavator: 88, temporaryPower: 88, diseaseBreak: 88, signalCoop: 87, sharedWindow: 86, slope: 85, pipe: 84, electricMeasure: 83,
    railCar: 87, crossing: 86, heightLimit: 86, flawDetect: 87, dangerTree: 84, avoidTrain: 83,
    dotIn: 82, dotOut: 82, adjacent: 82, station: 81, night: 80,
    foreignObject: 80, ballast: 78, marker: 77, trim: 76, offtrack: 75, outsideBallast: 74, railGap: 73, fastener: 73, turnout: 72, oil: 72,
    inspect: 70, measure: 70, survey: 70, insulation: 70, external: 68, vehicle: 67, ladder: 66, cross: 66, tarp: 65, rope: 64, passage: 62,
    winter: 50, training: 10, warehouse: 10
  };

  function keyRiskTips(e, max) {
    max = max || 4;
    var all = matchedRisks(e);
    if (all.length <= max) return all.map(function (x) { return x.tip; });
    var ranked = all.slice().sort(function (a, b) {
      var pa = BRIEF_PRIORITY[a.key] || 60, pb = BRIEF_PRIORITY[b.key] || 60;
      if (pa !== pb) return pb - pa;
      return a.idx - b.idx;
    });
    return ranked.slice(0, max).sort(function (a, b) { return a.idx - b.idx; }).map(function (x) { return x.tip; });
  }
  function keyRiskLabels(e, max) {
    max = max || 3;
    var all = matchedRisks(e);
    var ranked = all.slice().sort(function (a, b) {
      var pa = BRIEF_PRIORITY[a.key] || 60, pb = BRIEF_PRIORITY[b.key] || 60;
      if (pa !== pb) return pb - pa;
      return a.idx - b.idx;
    });
    var out = [], seen = {};
    for (var i = 0; i < ranked.length && out.length < max; i++) {
      var lb = ranked[i].short || ranked[i].name;
      if (lb && !seen[lb]) { seen[lb] = 1; out.push(lb); }
    }
    return out;
  }

  function detectSchemes(entries) {
    var out = {};
    SCHEME_TYPES.forEach(function (t) { out[t.key] = { key: t.key, name: t.name, desc: t.desc, confirmed: [], check: [] }; });
    (entries || []).forEach(function (e) {
      schemeFlags(e, entries).forEach(function (f) {
        var g = out[f.key];
        if (!g) return;
        var item = { key: e.key, gq: e.gq || '', timeText: e.timeText || '', dotIn: !!e.dotIn, label: f.label, basis: f.basis };
        (f.status === 'ok' ? g.confirmed : g.check).push(item);
      });
    });
    return SCHEME_TYPES.map(function (t) { return out[t.key]; });
  }

  /* 补充说明：只提取“执法仪：5340（文斌）”这类执法仪后括号内的人员姓名 */
  function extractNoteGuardNames(note) {
    var t = s(note), out = [], seen = {};
    if (!t) return out;
    function pushName(x) {
      x = s(x).replace(/\s+/g, '');
      if (!x) return;
      if (!/^[\u4e00-\u9fa5·]{2,4}$/.test(x)) return;
      if (/^(执法|记录|编号|号码|手机|现场|驻站|防护|人员|负责|小车|平板|轨检)/.test(x)) return;
      if (!seen[x]) { seen[x] = 1; out.push(x); }
    }
    var re = /(?:执法记录仪|执法仪)(?:编号|号码|号)?\s*[:：]\s*([^；;\n]*)/g, m;
    while ((m = re.exec(t))) {
      var seg = s(m[1] || '');
      if (!seg) continue;
      var cut = seg.search(/\d+\s*[.、]\s*[\u4e00-\u9fa5]/);
      if (cut >= 0) seg = seg.slice(0, cut);
      var pre = /[（(]([^（）()]{1,12})[)）]/g, pm;
      while ((pm = pre.exec(seg))) {
        var inner = s(pm[1]);
        var parts = inner.split(/[、,，\/\s]+/);
        for (var i = 0; i < parts.length; i++) pushName(parts[i]);
      }
    }
    return out;
  }

  function checkGuardNoteNames(e) {
    var noteNames = extractNoteGuardNames(e && e.note);
    if (!noteNames.length) return null;
    var lia = [], site = [];
    splitPersons(e.liaison).forEach(function (p) { if (p.name && lia.indexOf(p.name) < 0) lia.push(p.name); });
    splitPersons(e.siteGuard).forEach(function (p) { if (p.name && site.indexOf(p.name) < 0) site.push(p.name); });
    var cols = [];
    lia.concat(site).forEach(function (n) { if (n && cols.indexOf(n) < 0) cols.push(n); });
    var miss = noteNames.filter(function (n) {
      return !cols.some(function (c) { return c.indexOf(n) >= 0; });
    });
    var snippet = '';
    var sm = s(e.note).match(/(?:执法记录仪|执法仪)[^；;\n]*/);
    if (sm) snippet = s(sm[0]);
    return { ok: !miss.length, noteNames: noteNames, lia: lia, site: site, miss: miss, snippet: snippet };
  }

  function mentionsCartLeader(note) {
    var t = s(note);
    if (!t) return false;
    t = t.replace(/(?:无|没有|未设|不设|未写|无需|不用)\s*小车负责人/g, '');
    return t.indexOf('小车负责人') >= 0;
  }

  function hasCartTool(e) {
    var t = s(e && e.tools);
    if (!t) return false;
    return /四轮平板小车|平板车|平板小车|轨检仪|轨道检查仪/.test(t);
  }

  /* ============ 二之二、补充说明与作业计划一致性研判辅助 ============ */
  // 变更表没有单独的“补充说明”列，补充说明常写在作业项目末尾的“（1.定位手机……）”括号内
  function embeddedNoteText(itemsText) {
    var t = s(itemsText);
    if (!t) return '';
    var i1 = t.lastIndexOf('（1.'), i2 = t.lastIndexOf('(1.');
    var idx = Math.max(i1, i2);
    if (idx < 0) {
      i1 = t.lastIndexOf('（1、'); i2 = t.lastIndexOf('(1、');
      idx = Math.max(i1, i2);
    }
    if (idx >= 0) {
      var seg = t.slice(idx);
      if (/定位手机|执法仪|防护备品|跨线人数|小车防护|电务|补充内容|补充说明|是否有小车/.test(seg)) return seg;
    }
    var tail = t.match(/[（(][^（）()]*(?:定位手机|执法仪|跨线人数|防护备品|小车防护)[\s\S]*$/);
    return tail ? tail[0] : '';
  }

  function entryNoteText(e) {
    var parts = [];
    if (e && s(e.note)) parts.push(s(e.note));
    var emb = e ? embeddedNoteText(e.itemsText) : '';
    if (emb) parts.push(emb);
    return parts.join('\n');
  }

  // 仅取作业项目名称（含补充作业项目），不把括号里的补充说明算作作业项目
  function workItemText(e) {
    var items = parseItems(e && e.itemsText).map(function (x) { return x.name; });
    var extra = '';
    var em = s(e && e.note).match(/补充作业项目\s*[:：]\s*([^\n；;]+)/);
    if (em) extra = s(em[1]);
    var out = items.join('\n');
    if (extra) out += (out ? '\n' : '') + extra;
    return out;
  }

  function staffTotal(e) {
    var a = s(e && e.staff), b = s(e && e.labor);
    if (!a && !b) return null;
    var na = parseInt(a.replace(/[^\d]/g, ''), 10);
    var nb = parseInt(b.replace(/[^\d]/g, ''), 10);
    if (isNaN(na)) na = 0;
    if (isNaN(nb)) nb = 0;
    return na + nb;
  }

  function toolQty(tools, name) {
    var t = s(tools);
    if (!t) return null;
    var esc = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    var re = new RegExp(esc + '(?![\\u4e00-\\u9fa5])\\s*(?:[:：xX×]\\s*)?(?:[（(]\\s*)?(\\d+)?');
    var m = t.match(re);
    if (!m) return null;
    if (m[1] === undefined || m[1] === '') return 1;
    return parseInt(m[1], 10);
  }

  function extractCartGuardNames(note) {
    var t = s(note), out = [], seen = {};
    if (!t) return out;
    t = t.replace(/(?:无|没有|未设|不设|无需|不用)\s*小车防护(?:员|人员)?/g, '');
    var re = /小车防护(?:负责人|人员|员)?\s*(?:[:：]|为|是)?\s*([^；;。\n\r]*)/g, m;
    while ((m = re.exec(t))) {
      var seg = s(m[1] || '');
      if (!seg) continue;
      var cut = seg.search(/是否有小车|小车负责|小车方案|防护备品|定位手机|\d+\s*[.、]/);
      if (cut >= 0) seg = seg.slice(0, cut);
      seg = seg.replace(/^[由给]\s*/, '').replace(/(?:担任|负责)[\s\S]*$/, '');
      splitPersons(seg).forEach(function (p) {
        var nm = s(p.name).replace(/\s+/g, '');
        if (!nm || /^(无|没有|未设|不设|无需|不用|方案|人员|现场|防护)$/.test(nm)) return;
        if (nm.length > 8) return;
        if (!seen[nm]) { seen[nm] = 1; out.push(nm); }
      });
    }
    return out;
  }

  function parseMileageTokens(text) {
    var t = s(text), out = [], m;
    if (!t) return out;
    var re = /K\s*(\d{1,4})\s*(?:[+＋﹢]|\.)\s*(\d{1,3}(?:\.\d+)?)/gi;
    while ((m = re.exec(t))) out.push({ start: m.index, end: m.index + m[0].length, meter: parseInt(m[1], 10) * 1000 + parseFloat(m[2]) });
    if (!out.length) {
      var bre = /\[[A-Za-z]+\s*(\d{2,4})\.(\d{1,3})\]/g;
      while ((m = bre.exec(t))) out.push({ start: m.index, end: m.index + m[0].length, meter: parseInt(m[1], 10) * 1000 + parseFloat(m[2]) });
    }
    return out;
  }

  function parseMileagePoints(text) {
    return parseMileageTokens(text).map(function (x) { return x.meter; });
  }

  // 作业地点有多个里程区段时按区段分别判断，避免两段之间的空隙被误当成合法范围
  function mileageIntervalsOf(text) {
    var t = s(text), toks = parseMileageTokens(t);
    if (toks.length < 2) return [];
    var intervals = [];
    for (var i = 0; i < toks.length - 1; i++) {
      var between = t.slice(toks[i].end, toks[i + 1].start);
      if (between.length <= 12 && /[至到~～—–－-]/.test(between)) {
        var a = toks[i].meter, b = toks[i + 1].meter;
        intervals.push({ min: Math.min(a, b), max: Math.max(a, b) });
      }
    }
    if (!intervals.length) {
      var mn = toks[0].meter, mx = toks[0].meter;
      toks.forEach(function (x) { if (x.meter < mn) mn = x.meter; if (x.meter > mx) mx = x.meter; });
      intervals.push({ min: mn, max: mx });
    }
    return intervals;
  }

  function fmtMileage(m) {
    var total = Math.round(Number(m) || 0);
    var km = Math.floor(total / 1000), r = total - km * 1000;
    return 'K' + km + '+' + (r < 10 ? '00' : r < 100 ? '0' : '') + r;
  }

  // 轨温计：只认真正扰动道床/轨道几何的动道作业，避免把“钢轨磨耗测量、打磨、巡检”等误判为动道
  var TRACK_DISTURB_KW = ['起道', '起拨', '捣固', '改道', '拨道', '轨距调整', '调整轨距', '方正轨枕', '抽换轨枕', '清挖翻浆', '清筛', '破底', '换轨', '换岔', '换枕', '更换道岔', '更换钢轨', '更换轨枕', '更换尖轨', '更换基本轨', '更换辙叉', '更换护轨', '更换枕木', '成组更换', '成段更换', '插入道岔', '焊轨', '钢轨焊接', '焊接钢轨', '铝热焊', '铝热焊接', '拨接', '应力放散', '锚固'];

  function trackDisturbInfo(e) {
    if (!e || isIndoor(e)) return null;
    var wt = workItemText(e);
    var litText = [s(e.planScheme), entryNoteText(e)].join('\n');
    var lit = schemeLiteralHit(litText, '动道');
    var hit = containsAny(wt, TRACK_DISTURB_KW);
    if (!hit && !lit) return null;
    var desc = [];
    if (hit) desc.push('作业项目含“' + hit + '”');
    if (lit) desc.push('计划文字含“动道”');
    return { desc: desc.join('，'), items: wt || s(e.itemsText) };
  }

  function vegTriggerInfo(e) {
    var hits = [];
    var tools = s(e && e.tools);
    var note = entryNoteText(e);
    var tk = containsAny(tools, ['砍刀', '镰刀', '割草机', '割灌机', '除草机', '打药机', '喷雾器', '喷药器', '修枝剪', '高枝剪', '油锯', '电锯', '砍枝', '除草', '打药']);
    if (tk) hits.push({ src: '作业机具', kw: tk });
    var nk = containsAny(note, ['砍枝', '除草', '打药', '砍树', '修剪', '剪枝', '喷洒']);
    if (nk) hits.push({ src: '补充说明', kw: nk });
    return hits;
  }

  function truncText(t, n) {
    t = s(t).replace(/\s+/g, ' ');
    return t.length > n ? t.slice(0, n) + '…' : t;
  }

  /* ============ 研判主流程 ============ */
  function overlap(a, b) {
    if (a.start === null || a.start === undefined || b.start === null || b.start === undefined) return null;
    var s0 = Math.max(a.start, b.start), e0 = Math.min(a.end, b.end);
    if (e0 > s0) return { start: s0, end: e0, min: e0 - s0 };
    return null;
  }

  function roleName(field) {
    return { leader: '负责人', deputyLeader: '带班人', liaison: '驻站防护', siteGuard: '现场防护', farGuard: '远方防护', midGuard: '中间联络' }[field] || field;
  }

  function entryType(e) { return e.dotIn ? '点内' : '点外'; }
  function primaryLeader(e) {
    var ps = splitPersons(e.leader);
    return ps.length ? ps[0].name : '';
  }
  function primaryLeaderLabel(e) {
    var ps = splitPersons(e.leader);
    if (!ps.length) return '未填写';
    var p = ps[0];
    return p.name + (p.post ? '（' + p.post + '）' : '');
  }
  function leaderKey(e) { return primaryLeader(e); }

  // 同一作业组：同一工区、同一负责人、时段重叠或包含（大时间段内多条点内/点外配套计划）
  function sameGroupLeader(a, b) {
    if (!a || !b) return false;
    var la = primaryLeader(a), lb = primaryLeader(b);
    if (!la || la !== lb) return false;
    var ga = s(a.gq), gb = s(b.gq);
    if (!ga || ga !== gb) return false;
    return !!overlap(a, b);
  }

  // 同一作业组“点外大时段 + 点内天窗”配套：同负责人、同工区、一条点内一条点外、点内被点外完全包含
  function isPairedOverlap(a, b) {
    if (!!a.dotIn === !!b.dotIn) return false;
    var la = leaderKey(a), lb = leaderKey(b);
    if (!la || la !== lb) return false;
    if (s(a.gq) !== s(b.gq) || !s(a.gq)) return false;
    var inE = a.dotIn ? a : b, outE = a.dotIn ? b : a;
    if (outE.start === null || outE.end === null || inE.start === null || inE.end === null) return false;
    return outE.start <= inE.start && outE.end >= inE.end;
  }

  function analyze(entries, meta) {
    entries = entries || [];
    meta = meta || {};
    var findings = [], passes = [], seq = 0;
    function addF(level, type, typeName, title, plans, lines, advice, person) {
      seq++;
      findings.push({
        id: 'F' + (seq < 10 ? '0' + seq : seq), level: level, type: type, typeName: typeName,
        title: title, plans: plans, lines: lines, advice: advice, person: person || ''
      });
    }
    function addPass(title, lines, plans) { passes.push({ title: title, lines: lines || [], plans: plans || [] }); }

    // 人员岗位簿：同一姓名在负责人/带班人字段出现过的岗位
    var postBook = {};
    entries.forEach(function (e) {
      ['leader', 'deputyLeader'].forEach(function (f) {
        splitPersons(e[f]).forEach(function (p) { if (p.post && !postBook[p.name]) postBook[p.name] = p.post; });
      });
    });
    function postOf(p) { return p.post || postBook[p.name] || ''; }

    // ------- 1. 负责人岗位与作业项目匹配 -------
    var posOK = 0, posChecked = 0;
    entries.forEach(function (e) {
      var items = parseItems(e.itemsText);
      var itemCls = items.map(function (it) { return { name: it.name, cls: classifyItem(it.name, e.dotIn) }; });
      var reqPost = '', reqCls = null;
      itemCls.forEach(function (x) {
        if (x.cls.minPost && (!reqPost || (STD.ranks[x.cls.minPost] || 0) > (STD.ranks[reqPost] || 0))) { reqPost = x.cls.minPost; reqCls = x; }
      });
      if (!items.length && e.dotIn && POST_RULES.fallbackMinPost) { reqPost = POST_RULES.fallbackMinPost; reqCls = { name: '点内作业', cls: { kindName: '点内作业（未命中专项规则）', minPost: POST_RULES.fallbackMinPost } }; }
      var leaders = splitPersons(e.leader);
      if (!leaders.length) {
        addF('关注', 'positionMismatch', '负责人岗位不匹配', e.key + ' 未填写作业负责人', [e.key], ['计划 ' + e.key + '（' + e.gq + '，' + e.timeText + '）负责人栏为空。'], '补填作业负责人及其岗位。');
        return;
      }
      var lp = leaders[0];
      var post = postOf(lp);
      if (!reqPost) { if (post) posOK++; return; }
      posChecked++;
      var kindDesc = reqCls ? ('含「' + reqCls.name.replace(/[（(][^（）()]*[)）]/g, '') + '」等' + reqCls.cls.kindName) : '点内作业';
      if (!post) {
        addF('提示', 'positionMismatch', '负责人岗位不匹配', e.key + ' 负责人未注明岗位，无法核对', [e.key],
          ['计划 ' + e.key + '（' + e.gq + '，' + e.timeText + '）：作业项目为' + kindDesc + '，要求负责人为' + reqPost + '及以上；负责人“' + lp.name + '”未注明岗位。'],
          '在负责人栏按“姓名（岗位）”格式注明岗位，便于核对。', lp.name);
        return;
      }
      var need = STD.ranks[reqPost] || 0, have = STD.ranks[post];
      if (have === undefined) {
        addF('提示', 'positionMismatch', '负责人岗位不匹配', e.key + ' 负责人岗位“' + post + '”不在匹配标准内', [e.key],
          ['计划 ' + e.key + '（' + e.gq + '，' + e.timeText + '）：负责人“' + lp.name + '”岗位为“' + post + '”，' + kindDesc + '按标准要求' + reqPost + '及以上。'],
          '核对岗位名称或按标准调整负责人。', lp.name);
      } else if (have < need) {
        addF('严重', 'positionMismatch', '负责人岗位不匹配', e.key + ' 负责人 ' + lp.name + '（' + post + '）与作业项目不匹配', [e.key],
          ['计划 ' + e.key + '（' + e.gq + '，' + e.timeText + '）：作业项目' + kindDesc + '，负责人应为' + reqPost + '及以上，实际为' + post + '（' + lp.name + '），低于要求。'],
          '改由' + reqPost + '及以上岗位人员担任负责人，或调整作业项目。', lp.name);
      } else {
        posOK++;
      }
      var deputies = splitPersons(e.deputyLeader).filter(function (p) { return p.name && p.name !== lp.name; });
      deputies.forEach(function (dp) {
        var dpost = postOf(dp);
        if (!dpost || STD.ranks[dpost] === undefined) return;
        if (STD.ranks[dpost] < need) {
          addF('关注', 'positionMismatch', '带班人岗位不匹配', e.key + ' 带班人 ' + dp.name + '（' + dpost + '）与作业项目不匹配', [e.key],
            ['计划 ' + e.key + '（' + e.gq + '，' + e.timeText + '）：作业项目' + kindDesc + '，带班人应为' + reqPost + '及以上，实际为' + dpost + '（' + dp.name + '）。'],
            '调整带班人。', dp.name);
        }
      });
    });
    if (entries.length && posChecked > 0 && posOK === posChecked) addPass('负责人岗位与作业项目匹配（' + posOK + ' 条）', ['按现行岗位匹配标准核对，' + posOK + ' 条有岗位要求的计划负责人均符合要求。']);

    // ------- 2. 负责人（含带班人）重叠时段冲突（规则可后台维护） -------
    var LR = CONFLICT_RULES.leader;
    var pairedCount = 0;
    if (LR.enabled) {
      var leadMap = {};
      entries.forEach(function (e) {
        var names = {};
        splitPersons(e.leader).forEach(function (p) { names[p.name] = '负责人'; });
        if (LR.includeDeputy) splitPersons(e.deputyLeader).forEach(function (p) { if (p.name && !names[p.name]) names[p.name] = '带班人'; });
        Object.keys(names).forEach(function (n) {
          if (!leadMap[n]) leadMap[n] = [];
          leadMap[n].push({ e: e, role: names[n] });
        });
      });
      Object.keys(leadMap).forEach(function (name) {
        var list = leadMap[name];
        for (var i = 0; i < list.length; i++) {
          for (var j = i + 1; j < list.length; j++) {
            var A = list[i], B = list[j];
            if (A.e.key === B.e.key) continue;
            var ov = overlap(A.e, B.e);
            if (!ov) continue;
            if (LR.pairedExempt && sameGroupLeader(A.e, B.e)) { pairedCount++; continue; }
            var a = A.e, b = B.e;
            var lines = [
              a.key + '（' + a.gq + '，' + entryType(a) + '，' + a.timeText + '）由' + name + '任' + A.role + '；' + b.key + '（' + b.gq + '，' + entryType(b) + '，' + b.timeText + '）由' + name + '任' + B.role + '。',
              '两条计划重叠 ' + fmtMin(ov.start) + '—' + fmtMin(ov.end) + '，共 ' + ov.min + ' 分钟，同一人无法同时负责两个作业面。'
            ];
            if (LR.level) addF(LR.level, 'leaderConflict', '负责人时段冲突', name + ' 在重叠时段同时担任 ' + a.key + '、' + b.key + ' 的负责人', [a.key, b.key], lines,
              '将其中一条计划的负责人（或带班人）更换为未在同一时段担责的人员，或错开作业时段。', name);
          }
        }
      });
      if (pairedCount && LR.pairedExempt) addPass('同一工区同一负责人配套安排（' + pairedCount + ' 组）', ['同一工区、同一负责人在大时间段内的多条点内/点外配套计划，属同一作业组，不判为负责人冲突；组内防护岗位重复也不判冲突。']);
    }

    // ------- 3. 防护人员（驻站/现场/远方/中间）重叠冲突（规则可后台维护） -------
    var GR = CONFLICT_RULES.guard;
    var guardFields = ['liaison', 'siteGuard', 'farGuard', 'midGuard'].filter(function (f) { return GR.roles[f] !== false; });
    var guardMap = {};
    if (GR.enabled) {
      entries.forEach(function (e) {
        var per = {};
        guardFields.forEach(function (f) {
          splitPersons(e[f]).forEach(function (p) {
            if (!p.name) return;
            if (!per[p.name]) per[p.name] = { e: e, roles: [], fields: [] };
            if (per[p.name].roles.indexOf(roleName(f)) < 0) per[p.name].roles.push(roleName(f));
            per[p.name].fields.push(f);
          });
        });
        Object.keys(per).forEach(function (n) { if (!guardMap[n]) guardMap[n] = []; guardMap[n].push(per[n]); });
      });

      Object.keys(guardMap).forEach(function (name) {
        var list = guardMap[name];
        list.forEach(function (x) {
          if (x.fields.length >= 2 && GR.samePlan) {
            addF(GR.samePlan, 'guardConflict', '防护人员冲突', x.e.key + ' 中 ' + name + ' 同时担任' + x.roles.join('、'), [x.e.key],
              ['计划 ' + x.e.key + '（' + x.e.gq + '，' + x.e.timeText + '）的' + x.roles.join('、') + '均填写为' + name + '，一人兼多个防护岗位。'],
              '分别安排不同人员担任各防护岗位。', name);
          }
        });
        for (var i = 0; i < list.length; i++) {
          for (var j = i + 1; j < list.length; j++) {
            var A = list[i], B = list[j];
            if (A.e.key === B.e.key) continue;
            var ov = overlap(A.e, B.e);
            if (!ov) continue;
            var a = A.e, b = B.e;
            var sameLeader = primaryLeader(a) === primaryLeader(b);
            if (sameGroupLeader(a, b)) continue;
            var diffLeader = !sameLeader;
            var level = diffLeader ? GR.diffLeader : GR.sameLeader;
            if (!level) continue;
            var allRoles = A.roles.concat(B.roles).filter(function (v, k, arr) { return arr.indexOf(v) === k; });
            var lines = [
              name + ' 在 ' + a.key + '（' + a.gq + '，负责人' + primaryLeaderLabel(a) + '，' + entryType(a) + '，' + a.timeText + '）任' + A.roles.join('、') + '；在 ' + b.key + '（' + b.gq + '，负责人' + primaryLeaderLabel(b) + '，' + entryType(b) + '，' + b.timeText + '）任' + B.roles.join('、') + '。',
              '两条计划重叠 ' + fmtMin(ov.start) + '—' + fmtMin(ov.end) + '，共 ' + ov.min + ' 分钟' + (diffLeader ? '，且分属不同负责人（不同作业组）' : '') + '。'
            ];
            var title = diffLeader
              ? name + ' 同时担任不同负责人的 ' + a.key + '、' + b.key + ' 防护'
              : name + ' 在重叠时段同时担任 ' + a.key + '、' + b.key + ' 的' + allRoles.join('/') + '防护';
            addF(level, 'guardConflict', '防护人员冲突', title, [a.key, b.key], lines,
              diffLeader ? '同一防护人员不得同时为两个作业组防护：更换其中一条计划的' + allRoles.join('/') + '，或错开作业时段。' : '确认是否同一作业面；如非同一作业面，应更换其中一条计划的防护人员或错开时段。', name);
          }
        }
      });
    }

    // ------- 4. 负责人/带班人 与 防护岗位 交叉冲突（规则可后台维护） -------
    if (GR.enabled) {
      entries.forEach(function (e) {
        var leadNames = {}, leadRoles = {}, ownLeaderNames = {};
        splitPersons(e.leader).forEach(function (p) { leadNames[p.name] = 1; leadRoles[p.name] = '负责人'; ownLeaderNames[p.name] = 1; });
        if (LR.includeDeputy) splitPersons(e.deputyLeader).forEach(function (p) { if (p.name && !leadNames[p.name]) { leadNames[p.name] = 1; leadRoles[p.name] = '带班人'; } });
        guardFields.forEach(function (f) {
          splitPersons(e[f]).forEach(function (p) {
            // 负责人本人在自己负责的计划内兼任防护不判冲突；不是本条计划负责人（如带班人）兼任防护仍提醒
            if (leadNames[p.name] && !ownLeaderNames[p.name] && GR.leaderGuardSame) {
              addF(GR.leaderGuardSame, 'guardConflict', '防护人员冲突', e.key + ' 中 ' + p.name + ' 既任' + leadRoles[p.name] + '又任' + roleName(f), [e.key],
                ['计划 ' + e.key + '（' + e.gq + '，' + e.timeText + '）：' + p.name + ' 同时填写为' + leadRoles[p.name] + '和' + roleName(f) + '。'],
                '负责人不得兼任防护岗位，另行安排防护人员。', p.name);
            }
          });
        });
      });
      var leadEntries = {}, guardEntries = {};
      entries.forEach(function (e) {
        var seenL = {};
        splitPersons(e.leader).forEach(function (p) { if (p.name && !seenL[p.name]) { seenL[p.name] = 1; (leadEntries[p.name] = leadEntries[p.name] || []).push(e); } });
        if (LR.includeDeputy) splitPersons(e.deputyLeader).forEach(function (p) { if (p.name && !seenL[p.name]) { seenL[p.name] = 1; (leadEntries[p.name] = leadEntries[p.name] || []).push(e); } });
        guardFields.forEach(function (f) {
          splitPersons(e[f]).forEach(function (p) {
            if (!p.name) return;
            if (!guardEntries[p.name]) guardEntries[p.name] = [];
            if (!guardEntries[p.name].some(function (x) { return x.e.key === e.key && x.role === roleName(f); })) guardEntries[p.name].push({ e: e, role: roleName(f) });
          });
        });
      });
      Object.keys(leadEntries).forEach(function (name) {
        if (!guardEntries[name]) return;
        leadEntries[name].forEach(function (a) {
          guardEntries[name].forEach(function (g) {
            var b = g.e;
            if (a.key === b.key) return;
            var ov = overlap(a, b);
            if (!ov) return;
            if (sameGroupLeader(a, b)) return;
            var sameLeader = primaryLeader(a) === primaryLeader(b);
            var level = sameLeader ? GR.leaderGuardCrossSame : GR.leaderGuardCrossDiff;
            if (!level) return;
            addF(level, 'guardConflict', '防护人员冲突', name + ' 在 ' + a.key + ' 任负责人，同时在 ' + b.key + ' 任' + g.role, [a.key, b.key],
              [name + '：' + a.key + '（' + a.gq + '，' + entryType(a) + '，' + a.timeText + '）任负责人；' + b.key + '（' + b.gq + '，负责人' + primaryLeaderLabel(b) + '，' + entryType(b) + '，' + b.timeText + '）任' + g.role + '。',
               '两条计划重叠 ' + fmtMin(ov.start) + '—' + fmtMin(ov.end) + '，共 ' + ov.min + ' 分钟，负责人精力无法兼顾防护。'],
              '免去其' + g.role + '，另行安排专职防护人员，或错开作业时段。', name);
          });
        });
      });
    }

    // ------- 4.5 驻站联络员与主防护员（现场防护人）配比（规则可后台维护，默认开启） -------
    // 口径：按不同负责人归组计数；一条计划无论几名现场防护人都只算 1 名主防护；
    //       同一负责人同一重叠时段有多条计划（含点内点外配套计划）时，现场防护人必须同姓名。
    var RR = CONFLICT_RULES.ratio;
    var ratioChecked = 0, ratioFindings = 0;
    if (RR && RR.enabled) {
      var ratioMap = {};
      entries.forEach(function (e) {
        if (!e.dotIn && !isPointOutOnTrack(e)) return;
        var liaNames = [],
          guardNames = [];
        splitPersons(e.liaison).forEach(function (p) { if (p.name && liaNames.indexOf(p.name) < 0) liaNames.push(p.name); });
        splitPersons(e.siteGuard).forEach(function (p) { if (p.name && guardNames.indexOf(p.name) < 0) guardNames.push(p.name); });
        if (!liaNames.length || !guardNames.length) return;
        guardNames.sort();
        liaNames.forEach(function (ln) {
          if (!ratioMap[ln]) ratioMap[ln] = [];
          ratioMap[ln].push({
            e: e,
            leader: primaryLeader(e),
            guards: guardNames.slice(),
            isOut: isPointOutOnTrack(e),
            isSpecial: isSpecialRatioWork(e)
          });
        });
      });
      Object.keys(ratioMap).forEach(function (liaName) {
        var list = ratioMap[liaName];
        ratioChecked += list.length;
        var times = [];
        list.forEach(function (it) {
          if (it.e.start !== null && it.e.start !== undefined && it.e.end !== null && it.e.end !== undefined) {
            times.push(it.e.start); times.push(it.e.end);
          }
        });
        times.sort(function (a, b) { return a - b; });
        var uTimes = [];
        times.forEach(function (t) { if (!uTimes.length || uTimes[uTimes.length - 1] !== t) uTimes.push(t); });
        var worst = null, nameIssues = {};
        for (var ti = 0; ti < uTimes.length - 1; ti++) {
          var t0 = uTimes[ti], t1 = uTimes[ti + 1];
          if (t1 <= t0) continue;
          var active = [];
          list.forEach(function (it) {
            if (overlap(it.e, { start: t0, end: t1 })) active.push(it);
          });
          if (!active.length) continue;
          var groups = [], groupMap = {}, hasOut = false, hasSpecial = false;
          active.forEach(function (it) {
            if (it.isOut) hasOut = true;
            if (it.isSpecial) hasSpecial = true;
            var lk = it.leader || ('@' + it.e.key);
            if (!groupMap[lk]) {
              groupMap[lk] = {
                key: lk, leader: it.leader || '未填写负责人',
                guards: [], plans: [], planGuards: {}
              };
              groups.push(groupMap[lk]);
            }
            var grp = groupMap[lk];
            if (grp.plans.indexOf(it.e.key) < 0) grp.plans.push(it.e.key);
            if (!grp.planGuards[it.e.key]) grp.planGuards[it.e.key] = it.guards.slice();
            it.guards.forEach(function (gn) {
              if (grp.guards.indexOf(gn) < 0) grp.guards.push(gn);
            });
          });
          // 同一负责人同一重叠时段有多条计划时，各计划现场防护人姓名必须一致
          groups.forEach(function (grp) {
            if (grp.key.charAt(0) === '@' || grp.plans.length < 2) return;
            var sig0 = null, diff = false, allNames = [];
            grp.plans.forEach(function (pk) {
              var gs = (grp.planGuards[pk] || []).slice().sort();
              var sig = gs.join('|');
              if (sig0 === null) sig0 = sig; else if (sig !== sig0) diff = true;
              gs.forEach(function (gn) { if (allNames.indexOf(gn) < 0) allNames.push(gn); });
            });
            if (!diff) return;
            var ex = nameIssues[grp.key];
            if (!ex || grp.plans.length > ex.plans.length) {
              nameIssues[grp.key] = {
                start: t0, end: t1, leader: grp.leader, plans: grp.plans.slice(),
                planGuards: grp.planGuards, names: allNames.slice()
              };
            }
          });
          var limit = hasOut ? RR.pointOutMax : (hasSpecial ? RR.specialMax : RR.generalMax);
          if (limit && groups.length > limit) {
            var excess = groups.length - limit;
            if (!worst || excess > worst.excess || (excess === worst.excess && groups.length > worst.count)) {
              worst = {
                start: t0, end: t1, count: groups.length, limit: limit, excess: excess,
                hasOut: hasOut, hasSpecial: hasSpecial, groups: groups.slice(), plans: active.slice()
              };
            }
          }
        }
        if (RR.level) {
          Object.keys(nameIssues).forEach(function (lk) {
            var ni = nameIssues[lk];
            ratioFindings++;
            var pks = ni.plans.slice().sort();
            var det = [];
            ni.plans.forEach(function (pk) {
              var pe = null;
              list.forEach(function (it) { if (it.e.key === pk && !pe) pe = it.e; });
              var timeTxt = pe ? (s(pe.timeText) || ((pe.start !== null && pe.start !== undefined && pe.end !== null && pe.end !== undefined) ? fmtMin(pe.start) + '—' + fmtMin(pe.end) : '')) : '';
              var tail = '现场防护人：' + (ni.planGuards[pk] || []).join('、');
              det.push(pk + '（' + (pe ? (isPointOutOnTrack(pe) ? '点外上道' : entryType(pe)) : '') + (timeTxt ? '，' + timeTxt : '') + '，' + tail + '）');
            });
            var lines = [
              '负责人“' + ni.leader + '”在 ' + fmtMin(ni.start) + '—' + fmtMin(ni.end) + ' 重叠时段内有多条计划，但各计划填写的现场防护人姓名不一致（' + ni.names.join('、') + '）。',
              '按防护研判口径：同一负责人名下同一重叠时段有多条计划（含点内点外配套计划），现场防护人必须同姓名。',
              '涉及计划：' + det.join('；') + '。'
            ];
            addF(RR.level, 'guardLeaderGuardDiff', '同一负责人重叠计划防护员不一致',
              '负责人 ' + ni.leader + ' 同一时段多条计划的现场防护人不一致',
              pks, lines, '把该负责人同期各条计划的现场防护人统一为同一人姓名，或错开作业时段。', ni.leader);
          });
          if (worst) {
            ratioFindings++;
            var planKeys = [];
            worst.plans.forEach(function (it) { if (planKeys.indexOf(it.e.key) < 0) planKeys.push(it.e.key); });
            planKeys.sort();
            var guardDesc = worst.groups.map(function (grp) {
              return grp.leader + '（现场防护人：' + grp.guards.join('、') + '；计划：' + grp.plans.join('、') + '）';
            }).join('、');
            var kindName = worst.hasOut ? '点外上道作业' : (worst.hasSpecial ? '施工及Ⅰ级维修作业' : '点内一般作业');
            var planLines = [];
            var seenPlan = {};
            worst.plans.forEach(function (it) {
              if (seenPlan[it.e.key]) return;
              seenPlan[it.e.key] = 1;
              var timeTxt = s(it.e.timeText) || ((it.e.start !== null && it.e.start !== undefined && it.e.end !== null && it.e.end !== undefined) ? fmtMin(it.e.start) + '—' + fmtMin(it.e.end) : '');
              var tail = '负责人：' + (it.leader || '未填写') + '，现场防护人：' + it.guards.join('、') + (it.guards.length > 1 ? '（多人只计 1 名主防护）' : '');
              planLines.push(it.e.key + '（' + (it.isOut ? '点外上道' : entryType(it.e)) + (timeTxt ? '，' + timeTxt : '') + '，' + tail + '）');
            });
            var lines = [
              '在 ' + fmtMin(worst.start) + '—' + fmtMin(worst.end) + ' 重叠时段内，驻站联络员“' + liaName + '”按不同负责人归组，共对应 ' + worst.count + ' 名主防护员（现场防护人）：' + guardDesc + '。',
              '计数口径：按不同负责人归组，一个负责人占 1 个名额；一条计划内无论填写几名现场防护人，也只按 1 名主防护计数，不按现场防护人姓名重复累加。',
              '按后台配比规则：点内一般作业 1 名驻站联络员最多对应 ' + RR.generalMax + ' 名不同负责人的主防护员，施工及Ⅰ级维修作业最多 ' + RR.specialMax + ' 名，点外上道作业最多 ' + RR.pointOutMax + ' 名；当前属于' + kindName + '，上限 ' + worst.limit + ' 名，超出 ' + worst.excess + ' 名。',
              '涉及计划：' + planLines.join('；') + '。'
            ];
            addF(RR.level, 'guardRatio', '驻站与主防护员配比',
              '驻站联络员 ' + liaName + ' 同一时段对应 ' + worst.count + ' 名不同负责人的主防护员（' + kindName + '限 ' + worst.limit + ' 名）',
              planKeys, lines, '按不同负责人归组调整该时段的驻站联络员或作业计划，使同一负责人同期多条计划只占 1 个名额并统一现场防护人姓名，且同一驻站联络员在同一重叠时段对应的主防护员不超过上限。', liaName);
          }
        }
      });
      if (ratioChecked > 0 && ratioFindings === 0) addPass('驻站联络员与主防护员配比（' + ratioChecked + ' 条计划）', ['按后台配比规则和负责人归组核对，各驻站联络员在同一重叠时段对应的主防护员均未超过上限，且同一负责人重叠计划现场防护人均同姓名。']);
    }

    // ------- 5. 盯控点：行别列与作业地点行别一致（规则可后台维护） -------
    var dirOK = 0, dirChecked = 0;
    if (CONFLICT_RULES.direction.enabled) {
      entries.forEach(function (e) {
        var chk = checkDirection(e);
        if (!chk) return;
        if (chk.ok) { dirOK++; dirChecked++; return; }
        dirChecked++;
        addF(chk.level, 'directionMismatch', '行别与作业地点不一致', chk.title, [e.key], chk.lines, chk.advice);
      });
      if (dirChecked > 0 && dirOK === dirChecked) addPass('行别与作业地点一致（' + dirOK + ' 条）', ['按行别列（站内/上行/下行/站内上/站内下/单行）逐条与作业地点原文核对，行别一致。']);
    }

    // ------- 6. 补充说明执法仪编号后人员 与 驻站/现场列一致性 -------
    var guardNoteChecked = 0, guardNoteFindings = 0;
    entries.forEach(function (e) {
      var gc = checkGuardNoteNames(e);
      if (!gc) return;
      guardNoteChecked++;
      if (gc.ok) return;
      guardNoteFindings++;
      var probs = [];
      if (gc.miss.length) probs.push('补充说明执法仪括号内人员“' + gc.miss.join('、') + '”不在驻站、现场列中');
      var lines = [
        '计划 ' + e.key + '（' + (e.gq || '未填工区') + '，' + (e.timeText || '—') + '）：补充说明执法仪括号内人员：' + gc.noteNames.join('、') +
          '；驻站列：' + (gc.lia.length ? gc.lia.join('、') : '（空）') +
          '；现场列：' + (gc.site.length ? gc.site.join('、') : '（空）') + '。' + probs.join('；') + '。'
      ];
      if (gc.snippet) lines.push('补充说明原文（执法仪部分）：' + gc.snippet);
      addF('关注', 'guardNoteMismatch', '执法仪人员与驻站现场不一致',
        e.key + ' 补充说明执法仪括号内人员与驻站、现场列不一致', [e.key], lines,
        '核对补充说明执法仪括号内人员与驻站、现场列姓名，统一为实际担任驻站、现场防护的人员姓名。', gc.miss[0] || '');
    });
    if (guardNoteChecked > 0 && guardNoteFindings === 0) addPass('执法仪人员与驻站、现场一致（' + guardNoteChecked + ' 条）', ['补充说明中执法仪后括号内的人员姓名与驻站、现场列填写姓名一致。']);

    // ------- 7. 补充说明写有小车负责人，但工机具无对应小车/轨检仪 -------
    var cartToolChecked = 0, cartToolFindings = 0;
    entries.forEach(function (e) {
      if (!mentionsCartLeader(e.note)) return;
      cartToolChecked++;
      if (hasCartTool(e)) return;
      cartToolFindings++;
      var snip = s(e.note).match(/小车负责人[^；;\n]{0,60}/);
      var snipTxt = snip ? s(snip[0]) : '小车负责人';
      var toolsTxt = s(e.tools);
      var lines = [
        '计划 ' + e.key + '（' + (e.gq || '未填工区') + '，' + (e.timeText || '—') + '）：补充说明写有“' + snipTxt + '”，但作业机具中未找到“四轮平板小车 / 平板车 / 轨检仪”。',
        '作业机具原文：' + (toolsTxt ? (toolsTxt.length > 120 ? toolsTxt.slice(0, 120) + '…' : toolsTxt) : '（空）')
      ];
      addF('关注', 'cartToolMissing', '小车负责人与机具不匹配',
        e.key + ' 补充说明写了小车负责人，但工机具缺少小车/平板车/轨检仪', [e.key], lines,
        '核对补充说明与作业机具：如确实使用小车，应在作业机具中补充四轮平板小车、平板车或轨检仪；如未使用小车，应修改补充说明中的小车负责人内容。', '');
    });
    if (cartToolChecked > 0 && cartToolFindings === 0) addPass('小车负责人与作业机具匹配（' + cartToolChecked + ' 条）', ['补充说明写有“小车负责人”的计划，作业机具均列有四轮平板小车、平板车或轨检仪。']);

    // ------- 8. 补充说明跨线人数 与 职工+劳务工总人数一致 -------
    var crossLineChecked = 0, crossLineFindings = 0;
    entries.forEach(function (e) {
      if (e.kind === 'change') return;
      var note = entryNoteText(e);
      var crossText = [s(e.crossLine), note].filter(Boolean).join('\n');
      var m = crossText.match(/跨线人数\s*(?:为|共|约|大约)?\s*[:：]?\s*(\d+)\s*[人名]?/);
      if (!m) return;
      crossLineChecked++;
      var cnt = parseInt(m[1], 10);
      var total = staffTotal(e);
      if (total !== null && cnt === total) return;
      crossLineFindings++;
      var snip = s((crossText.match(/跨线人数\s*(?:为|共|约|大约)?\s*[:：]?\s*\d+\s*[人名]?/) || ['跨线人数：' + cnt + '人'])[0]);
      var staffTxt = s(e.staff) || '未填';
      var laborTxt = s(e.labor) || '未填';
      if (total === null) {
        addF('关注', 'crossLineCountMismatch', '跨线人数与总人数不一致',
          e.key + ' 写了跨线人数，但未填职工、劳务工总人数',
          [e.key],
          ['计划 ' + e.key + '（' + (e.gq || '未填工区') + '，' + (e.timeText || '—') + '）：补充说明/跨线位置写有“' + snip + '”（跨线 ' + cnt + ' 人），但职工数为“' + staffTxt + '”、劳务工为“' + laborTxt + '”，无法核对总人数。', '原文：' + truncText(crossText, 120)],
          '补填作业计划表中的职工数和劳务工数，并核对跨线人数是否与职工、劳务工总人数一致。', '');
      } else {
        addF('关注', 'crossLineCountMismatch', '跨线人数与总人数不一致',
          e.key + ' 跨线人数' + cnt + '人与职工、劳务工总人数' + total + '人不一致',
          [e.key],
          ['计划 ' + e.key + '（' + (e.gq || '未填工区') + '，' + (e.timeText || '—') + '）：补充说明/跨线位置写有“' + snip + '”；作业计划表职工数 ' + staffTxt + ' 人、劳务工 ' + laborTxt + ' 人，合计 ' + total + ' 人，与跨线人数 ' + cnt + ' 人不一致。', '原文：' + truncText(crossText, 120)],
          '核对跨线人数与作业人数：按实际跨线人员修改补充说明中的跨线人数，或调整职工、劳务工人数，确保两者一致。', '');
      }
    });
    if (crossLineChecked > 0 && crossLineFindings === 0) addPass('跨线人数与职工、劳务工总人数一致（' + crossLineChecked + ' 条）', ['补充说明/跨线位置写有“跨线人数”的计划，跨线人数均与职工数、劳务工数之和一致。']);

    // ------- 9. 作业机具列有头灯时，头灯数量 与 职工+劳务工总人数一致 -------
    var headlampChecked = 0, headlampFindings = 0;
    entries.forEach(function (e) {
      if (e.kind === 'change' || isIndoor(e)) return;
      var total = staffTotal(e);
      if (total === null) return;
      var qty = toolQty(e.tools, '头灯');
      if (qty === null) return; // 机具没有头灯就不研判
      headlampChecked++;
      if (qty === total) return;
      headlampFindings++;
      var staffTxt = s(e.staff) || '0';
      var laborTxt = s(e.labor) || '0';
      var lines = ['计划 ' + e.key + '（' + (e.gq || '未填工区') + '，' + (e.timeText || '—') + '）：职工数 ' + staffTxt + ' 人、劳务工 ' + laborTxt + ' 人，合计 ' + total + ' 人；作业机具列“头灯”' + qty + '个，与总人数不一致（应配 ' + total + ' 个）。', '作业机具原文：' + (truncText(s(e.tools), 120) || '（空）')];
      addF('关注', 'headlampCountMismatch', '头灯数量与总人数不一致',
        e.key + ' 头灯' + qty + '个，与职工、劳务工总人数' + total + '人不一致',
        [e.key], lines,
        '在作业机具中按职工与劳务工总人数配齐头灯（共' + total + '个），或核对并更正职工数、劳务工数。', '');
    });
    if (headlampChecked > 0 && headlampFindings === 0) addPass('头灯数量与职工、劳务工总人数一致（' + headlampChecked + ' 条）', ['作业机具列有“头灯”的计划，头灯数量均与职工数、劳务工数之和一致；未列头灯的计划不纳入研判。']);

    // ------- 10. 补充说明“小车防护”后人员 必须在现场防护列中 -------
    var cartGuardChecked = 0, cartGuardFindings = 0;
    entries.forEach(function (e) {
      var note = entryNoteText(e);
      var names = extractCartGuardNames(note);
      if (!names.length) return;
      cartGuardChecked++;
      var siteRaw = s(e.siteGuard);
      var siteNames = splitPersons(e.siteGuard).map(function (p) { return p.name; });
      var miss = names.filter(function (n) {
        if (siteRaw.indexOf(n) >= 0) return false;
        return !siteNames.some(function (sn) { return sn.indexOf(n) >= 0; });
      });
      if (!miss.length) return;
      cartGuardFindings++;
      var sm = note.match(/小车防护(?:负责人|人员|员)?[^；;\n]*/);
      var lines = ['计划 ' + e.key + '（' + (e.gq || '未填工区') + '，' + (e.timeText || '—') + '）：补充说明写“小车防护：' + names.join('、') + '”；现场防护列为“' + (siteRaw || '（空）') + '”。' + miss.map(function (n) { return '“' + n + '”'; }).join('、') + '未包含在现场防护人员姓名中。'];
      if (sm) lines.push('补充说明原文（小车防护部分）：' + truncText(sm[0], 100));
      addF('关注', 'cartGuardMismatch', '小车防护与现场防护不一致',
        e.key + ' 补充说明小车防护“' + miss.join('、') + '”不在现场防护列中',
        [e.key], lines,
        '核对补充说明“小车防护”后的人员姓名与作业计划现场防护列：小车防护人员必须在现场防护列中（现场防护姓名包含该姓名即可），不一致时修改补充说明或现场防护人员。', miss[0]);
    });
    if (cartGuardChecked > 0 && cartGuardFindings === 0) addPass('小车防护人员与现场防护列一致（' + cartGuardChecked + ' 条）', ['补充说明写有“小车防护”的计划，其后人员姓名均包含在现场防护列中。']);

    // ------- 11. 转辙、可动心或补充说明电务 → 非工务配合单位应有电务段 -------
    var elecChecked = 0, elecFindings = 0;
    entries.forEach(function (e) {
      var disease = s(e.disease);
      var note = entryNoteText(e);
      var coop = s(e.nonRailCoop);
      var why = [];
      var dm = disease.match(/转辙|可动心/);
      if (dm) why.push('项目病害含“' + dm[0] + '”');
      var nm = note.match(/电务[^；;。\n]*/);
      if (nm) why.push('补充说明含“' + truncText(nm[0], 40) + '”');
      if (!why.length) return;
      elecChecked++;
      if (coop.indexOf('电务段') >= 0) return;
      elecFindings++;
      var lines = ['计划 ' + e.key + '（' + (e.gq || '未填工区') + '，' + (e.timeText || '—') + '）：' + why.join('；') + '；但“非工务配合单位”列为“' + (coop || '（空）') + '”，未找到“电务段”字眼。'];
      if (disease) lines.push('项目病害摘录：' + truncText(disease, 100));
      addF('关注', 'electricCoopMissing', '非工务配合单位缺少电务段',
        e.key + ' 涉及转辙/可动心或电务作业，非工务配合单位未填电务段',
        [e.key], lines,
        '涉及转辙、可动心轨或补充说明写明电务配合时，应在“非工务配合单位”列填写电务段（如南昌电务段）；确无需电务配合的，请核实并修正项目病害或补充说明。', '');
    });
    if (elecChecked > 0 && elecFindings === 0) addPass('转辙、可动心及电务配合单位已填写电务段（' + elecChecked + ' 条）', ['项目病害含转辙、可动心字眼或补充说明含电务字眼的计划，“非工务配合单位”列均填写了电务段。']);

    // ------- 12. 工机具或补充说明有砍枝、除草、打药 → 作业项目应有对应字眼 -------
    var vegChecked = 0, vegFindings = 0;
    entries.forEach(function (e) {
      var triggers = vegTriggerInfo(e);
      if (!triggers.length) return;
      vegChecked++;
      var wt = workItemText(e);
      var hit = containsAny(wt, ['砍枝', '除草', '打药']);
      if (hit) return;
      vegFindings++;
      var lines = ['计划 ' + e.key + '（' + (e.gq || '未填工区') + '，' + (e.timeText || '—') + '）：' + triggers.map(function (x) { return x.src + '出现“' + x.kw + '”'; }).join('、') + '；但作业项目未找到“砍枝 / 除草 / 打药”字眼。'];
      lines.push('作业项目摘录：' + (truncText(wt, 120) || '（空）'));
      if (s(e.tools)) lines.push('作业机具摘录：' + truncText(s(e.tools), 100));
      if (s(e.note)) lines.push('补充说明摘录：' + truncText(entryNoteText(e), 120));
      addF('关注', 'vegetationItemMissing', '砍枝除草打药作业项目未列',
        e.key + ' 工机具/补充说明涉及砍枝、除草、打药，但作业项目未列相应字眼',
        [e.key], lines,
        '核对作业项目与工机具、补充说明：如实际有砍枝、除草、打药作业，应在作业项目中补充“砍枝 / 除草 / 打药”相应项目；如不涉及，应删除相应工机具或补充说明。', '');
    });
    if (vegChecked > 0 && vegFindings === 0) addPass('砍枝除草打药作业项目一致（' + vegChecked + ' 条）', ['工机具或补充说明涉及砍枝、除草、打药的计划，作业项目均列有对应字眼。']);

    // ------- 13. 进网地址、出网位置、补充通道的里程 应在作业地点里程范围内 -------
    var mileageChecked = 0, mileageFindings = 0;
    entries.forEach(function (e) {
      var place = s(e.place);
      var intervals = mileageIntervalsOf(place);
      if (!intervals.length) return;
      var fields = e.kind === 'change'
        ? [['inPos', '上道位置'], ['outPos', '下道位置'], ['extraPassage', '补充通道']]
        : [['inPos', '进网位置'], ['outPos', '出网位置'], ['extraPassage', '补充通道']];
      var bad = [], any = false;
      fields.forEach(function (f) {
        var raw = s(e[f[0]]);
        if (!raw) return;
        var pts = parseMileagePoints(raw);
        if (!pts.length) return;
        any = true;
        var outPts = pts.filter(function (x) {
          return !intervals.some(function (iv) { return x >= iv.min && x <= iv.max; });
        });
        if (outPts.length) bad.push({ label: f[1], raw: raw, out: outPts });
      });
      if (!any) return;
      mileageChecked++;
      if (!bad.length) return;
      mileageFindings++;
      var rangeTxt = intervals.map(function (iv) { return fmtMileage(iv.min) + '至' + fmtMileage(iv.max); }).join('、');
      var badTxt = bad.map(function (b) {
        var outs = [];
        b.out.forEach(function (x) { var t = fmtMileage(x); if (outs.indexOf(t) < 0) outs.push(t); });
        return b.label + '“' + truncText(b.raw, 60) + '”（里程 ' + outs.join('、') + ' 超出）';
      }).join('；');
      var badLabels = [];
      bad.forEach(function (b) { if (badLabels.indexOf(b.label) < 0) badLabels.push(b.label); });
      var lines = ['计划 ' + e.key + '（' + (e.gq || '未填工区') + '，' + (e.timeText || '—') + '）：作业地点里程范围为 ' + rangeTxt + '；' + badTxt + '，超出作业地点里程范围。', '作业地点原文：' + truncText(place, 110)];
      addF('关注', 'mileageOutOfRange', '进网出网或补充通道里程超出作业地点范围',
        e.key + ' ' + badLabels.join('/') + '里程超出作业地点范围（' + rangeTxt + '）',
        [e.key], lines,
        '核对作业门进网地址（进网位置/上道位置）、出网位置及补充通道的里程，确保都在作业地点里程范围内；不一致时修改相应位置或作业地点范围。', '');
    });
    if (mileageChecked > 0 && mileageFindings === 0) addPass('进网、出网及补充通道里程均在作业地点范围内（' + mileageChecked + ' 条）', ['作业地点有明确里程范围的计划，进网位置/上道位置、出网位置及补充通道的里程均在作业地点范围内。']);

    // ------- 14. 涉及动道作业 → 作业计划应有轨温计 -------
    var thermoChecked = 0, thermoFindings = 0;
    entries.forEach(function (e) {
      var td = trackDisturbInfo(e);
      if (!td) return;
      thermoChecked++;
      var qty = toolQty(e.tools, '轨温计');
      if (qty !== null && qty > 0) return;
      thermoFindings++;
      var lines = ['计划 ' + e.key + '（' + (e.gq || '未填工区') + '，' + (e.timeText || '—') + '）：涉及动道作业（' + td.desc + '），但作业机具' + (qty === 0 ? '中“轨温计”数量为 0' : '中未列“轨温计”') + '。', '作业项目摘录：' + truncText(td.items, 120)];
      if (s(e.tools)) lines.push('作业机具原文：' + truncText(s(e.tools), 110));
      addF('关注', 'trackThermometerMissing', '动道作业未配轨温计',
        e.key + ' 涉及动道作业（' + td.desc + '），作业机具未列轨温计',
        [e.key], lines,
        '凡涉及起道、拨道、改道、捣固、更换道岔/钢轨/轨枕、清筛、破底等动道作业，应在作业机具中配备并填写“轨温计”，并按规定测量轨温。', '');
    });
    if (thermoChecked > 0 && thermoFindings === 0) addPass('动道作业已配轨温计（' + thermoChecked + ' 条）', ['涉及动道作业的计划，作业机具均列有轨温计。']);

    // ------- 15. 补充说明防护备品套数 与 现场防护人数一致 -------
    var supplyChecked = 0, supplyFindings = 0;
    entries.forEach(function (e) {
      var note = entryNoteText(e);
      if (!note) return;
      var m = note.match(/防护(?:员)?备品(?:数量|套数)?\s*[:：]?\s*(\d+)\s*套/);
      if (!m) return;
      supplyChecked++;
      var n = parseInt(m[1], 10);
      var siteRaw = s(e.siteGuard);
      var gn = [];
      splitPersons(e.siteGuard).forEach(function (p) { if (p.name && gn.indexOf(p.name) < 0) gn.push(p.name); });
      var gc = gn.length;
      if (n === gc) return;
      supplyFindings++;
      var snippet = s((note.match(/防护(?:员)?备品[^；;，。\n]*/) || [m[0]])[0]);
      var lines = ['计划 ' + e.key + '（' + (e.gq || '未填工区') + '，' + (e.timeText || '—') + '）：补充说明写有“' + snippet + '”（防护备品 ' + n + ' 套），现场防护列为“' + (siteRaw || '（空）') + '”' + (gc ? '，共 ' + gc + ' 名现场防护人员' : '，未填现场防护人员') + '，备品套数与现场防护人数不一致。'];
      addF('关注', 'guardSupplyMismatch', '防护备品套数与现场防护人数不一致',
        e.key + ' 防护备品' + n + '套与现场防护' + gc + '人不一致',
        [e.key], lines,
        '按现场防护人数配齐防护备品套数（1 名现场防护员配 1 套），修改补充说明中的备品套数或调整现场防护人员。', '');
    });
    if (supplyChecked > 0 && supplyFindings === 0) addPass('防护备品套数与现场防护人数一致（' + supplyChecked + ' 条）', ['补充说明写有“防护备品×套”的计划，备品套数均与现场防护列人数一致。']);

    // 排序：严重 > 关注 > 提示
    var lvRank = { '严重': 0, '关注': 1, '提示': 2 };
    findings.sort(function (x, y) {
      if (lvRank[x.level] !== lvRank[y.level]) return lvRank[x.level] - lvRank[y.level];
      if (x.plans[0] !== y.plans[0]) return String(x.plans[0]).localeCompare(String(y.plans[0]));
      return 0;
    });
    findings.forEach(function (f, i) { f.id = 'F' + (i + 1 < 10 ? '0' + (i + 1) : (i + 1)); });

    var counts = { '严重': 0, '关注': 0, '提示': 0 };
    var issueByEntry = {};
    findings.forEach(function (f) {
      counts[f.level]++;
      f.plans.forEach(function (k) { if (!issueByEntry[k]) issueByEntry[k] = []; if (issueByEntry[k].indexOf(f.id) < 0) issueByEntry[k].push(f.id); });
    });

    var gqSet = {}, personSet = {}, inCnt = 0, outCnt = 0, planCnt = 0, chgCnt = 0;
    entries.forEach(function (e) {
      if (e.gq) gqSet[e.gq] = 1;
      if (e.kind === 'change') chgCnt++; else planCnt++;
      if (e.dotIn) inCnt++; else outCnt++;
      ['leader', 'deputyLeader', 'liaison', 'siteGuard', 'farGuard', 'midGuard'].forEach(function (f) {
        splitPersons(e[f]).forEach(function (p) { if (p.name) personSet[p.name] = 1; });
      });
    });

    return {
      date: meta.date || (entries[0] && entries[0].date) || '',
      workshop: meta.workshop || (entries[0] && entries[0].workshop) || '',
      templateKind: meta.templateKind || (entries[0] && entries[0].kind) || 'plan',
      findings: findings, passes: passes, counts: counts, issueByEntry: issueByEntry,
      stats: {
        total: entries.length, planCount: planCnt, changeCount: chgCnt,
        dotInCount: inCnt, dotOutCount: outCnt, gqCount: Object.keys(gqSet).length,
        personCount: Object.keys(personSet).length, issueCount: findings.length
      }
    };
  }

  var api = {
    analyze: analyze,
    parseItems: parseItems,
    mergeItems: mergeItems,
    splitPersons: splitPersons,
    parsePerson: parsePerson,
    classifyItem: classifyItem,
    isOnTrack: isOnTrack,
    isPointOutOnTrack: isPointOutOnTrack,
    isSpecialRatioWork: isSpecialRatioWork,
    riskTips: riskTips,
    keyRiskTips: keyRiskTips,
    keyRiskLabels: keyRiskLabels,
    schemeFlags: schemeFlags,
    cartCompanionMap: cartCompanionMap,
    sameGroupLeader: sameGroupLeader,
    isPairedOverlap: isPairedOverlap,
    primaryLeader: primaryLeader,
    inferSchemeFlags: inferSchemeFlags,
    dirHasUpDown: dirHasUpDown,
    detectSchemes: detectSchemes,
    SCHEME_TYPES: SCHEME_TYPES,
    DEFAULT_SCHEME_KW: DEFAULT_SCHEME_KW,
    getSchemeKw: getSchemeKw,
    setSchemeKw: setSchemeKw,
    resetSchemeKw: resetSchemeKw,
    roleName: roleName,
    fmtMin: fmtMin,
    overlap: overlap,
    primaryLeaderLabel: primaryLeaderLabel,
    DEFAULT_CONFLICT_RULES: DEFAULT_CONFLICT_RULES,
    getConflictRules: getConflictRules,
    setConflictRules: setConflictRules,
    resetConflictRules: resetConflictRules,
    parseDirCell: parseDirCell,
    parseLocDir: parseLocDir,
    checkDirection: checkDirection,
    extractNoteGuardNames: extractNoteGuardNames,
    checkGuardNoteNames: checkGuardNoteNames,
    mentionsCartLeader: mentionsCartLeader,
    hasCartTool: hasCartTool,
    entryNoteText: entryNoteText,
    workItemText: workItemText,
    staffTotal: staffTotal,
    toolQty: toolQty,
    extractCartGuardNames: extractCartGuardNames,
    parseMileagePoints: parseMileagePoints,
    mileageIntervalsOf: mileageIntervalsOf,
    fmtMileage: fmtMileage,
    trackDisturbInfo: trackDisturbInfo,
    vegTriggerInfo: vegTriggerInfo,
    TRACK_DISTURB_KW: TRACK_DISTURB_KW,
    STD: STD,
    DEFAULT_RANK_TIERS: DEFAULT_RANK_TIERS,
    getRankTiers: getRankTiers,
    setRankTiers: setRankTiers,
    resetRankTiers: resetRankTiers,
    DEFAULT_POST_RULES: DEFAULT_POST_RULES,
    getPostRules: getPostRules,
    setPostRules: setPostRules,
    resetPostRules: resetPostRules,
    RISK_RULES: RISK_RULES,
    getRiskRules: getRiskRules,
    setRiskRules: setRiskRules,
    resetRiskRules: resetRiskRules
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.JYJRules = api;
})(typeof window !== 'undefined' ? window : globalThis);