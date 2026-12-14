/* 荨情记 —— 本地 Web UI 逻辑 */
(function () {
  'use strict';

  /* ================= 桥接（Android / 浏览器调试） ================= */
  var hasAndroid = typeof Android !== 'undefined' && Android !== null;

  var fallbackPhoto = {};
  var mock = {
    loadData: function () { return localStorage.getItem('urti_data') || ''; },
    saveData: function (s) { try { localStorage.setItem('urti_data', s); } catch (e) {} },
    setReminders: function () {},
    notifPermission: function () { return 'granted'; },
    requestNotifPermission: function () { toast('浏览器环境无需通知权限'); },
    deviceInfo: function () { return '浏览器预览模式'; },
    takePhoto: function (cb) { pickLocalImage(cb, true); },
    pickPhoto: function (cb) { pickLocalImage(cb, false); },
    photoData: function (name, w) { return fallbackPhoto[name] || ''; },
    deletePhotos: function () {},
    exportFile: function (name, mime, content) {
      var blob = new Blob([content], { type: mime });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      return '已下载 ' + name;
    },
    exportImage: function (name, base64) {
      var a = document.createElement('a');
      a.href = 'data:image/png;base64,' + base64;
      a.download = name;
      a.click();
      return '已下载 ' + name;
    },
    exportPdf: function (name, base64) {
      window.__pdf = { name: name, base64: base64 };
      return 'window.__pdf';
    },
    systemCheck: function () {
      return JSON.stringify({
        notif: true, exact: true, batteryUnrestricted: false,
        manufacturer: 'Browser', scheduled: 0
      });
    },
    openAutoStartSettings: function () { toast('浏览器预览无系统自启动设置'); },
    openBatterySettings: function () { toast('浏览器预览无系统电池设置'); },
    openExactAlarmSettings: function () { toast('浏览器预览无精确闹钟设置'); },
    reminderSelfTest: function () { toast('浏览器预览不发送系统通知'); },
    appLockEnabled: function () {
      try { return localStorage.getItem('urti_applock') === '1'; } catch (e) { return false; }
    },
    enableAppLock: function () {
      try { localStorage.setItem('urti_applock', '1'); } catch (e) {}
      setTimeout(function () { window.__onAppLockResult && window.__onAppLockResult(true, ''); }, 0);
    },
    disableAppLock: function () {
      try { localStorage.setItem('urti_applock', '0'); } catch (e) {}
      setTimeout(function () { window.__onAppLockResult && window.__onAppLockResult(true, ''); }, 0);
    },
    appVersion: function () { return '1.13.0'; },
    openUrl: function (url) { try { window.open(url, '_blank'); } catch (e) {} },
    clearAllData: function () { try { localStorage.removeItem('urti_data'); } catch (e) {} },
    backupStatus: function () {
      return JSON.stringify({
        dir: window.__mockBackupDirectory || '',
        hasPassword: !!window.__mockBackupEncryption,
        lastBackup: 0,
        lastResult: ''
      });
    },
    chooseBackupDirectory: function () {
      window.__mockBackupDirectory = 'browser-preview-directory';
      setTimeout(function () {
        window.__onBackupDirectory && window.__onBackupDirectory(true, window.__mockBackupDirectory);
      }, 0);
    },
    configureBackupEncryption: function (enabled) {
      window.__mockBackupEncryption = !!enabled;
      return '';
    },
    runBackupNow: function () {
      setTimeout(function () {
        window.__onBackupResult && window.__onBackupResult(false, '浏览器预览不生成真实备份文件');
      }, 0);
    },
    chooseRestoreBackup: function () {
      setTimeout(function () {
        window.__onRestoreResult && window.__onRestoreResult(false, '浏览器预览不执行真实恢复');
      }, 0);
    },
    toast: function (m) { toast(m); }
  };

  function A(method) {
    var args = Array.prototype.slice.call(arguments, 1);
    var target = hasAndroid ? Android : mock;
    try {
      if (typeof target[method] === 'function') {
        return target[method].apply(target, args);
      }
    } catch (e) {
      console.warn('bridge error', method, e);
    }
    return '';
  }

  /* 浏览器调试：本地选图并缓存为 dataURL */
  function pickLocalImage(cb, camera) {
    var input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    if (camera) input.setAttribute('capture', 'environment');
    input.onchange = function () {
      var f = input.files && input.files[0];
      if (!f) { window.__onPhoto && window.__onPhoto(cb, '', ''); return; }
      var reader = new FileReader();
      reader.onload = function () {
        var img = new Image();
        img.onload = function () {
          var scale = Math.min(1, 1000 / Math.max(img.width, img.height));
          var cv = document.createElement('canvas');
          cv.width = Math.round(img.width * scale);
          cv.height = Math.round(img.height * scale);
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          var name = 'p_' + Date.now() + '.jpg';
          fallbackPhoto[name] = cv.toDataURL('image/jpeg', 0.8);
          try { localStorage.setItem('urti_photo_' + name, fallbackPhoto[name]); } catch (e) {}
          window.__onPhoto && window.__onPhoto(cb, name, '');
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(f);
      input.value = '';
    };
    input.click();
  }

  /* ================= 常量 ================= */
  var AREAS = ['面部', '头皮', '颈部', '上肢', '手部', '躯干', '背部', '下肢', '足部', '全身'];
  var TRIGGERS = ['食物', '药物', '冷热变化', '压力情绪', '运动出汗', '感染', '酒精', '熬夜', '不明'];
  var SYMPTOMS = ['眼睑/口唇肿胀', '腹痛', '胸闷气短', '头晕', '关节痛'];
  var EFFECTS = ['明显缓解', '部分缓解', '无效'];
  var WEATHERS = ['晴', '阴', '雨', '潮湿', '干冷', '炎热'];
  var SLEEP_QUALITIES = ['好', '一般', '差'];
  var MENSTRUAL_STATES = ['不适用', '经期', '经期前', '排卵期'];
  var AE_AREAS = ['眼睑', '口唇', '舌', '喉头', '面部', '手足', '生殖器', '腹部', '其他'];

  /* 统一急诊提示：胸闷 / 气短 / 喉头水肿在 UI、报告与 PDF 中使用同一句话 */
  var EMERGENCY_NOTICE = '出现胸闷、气短、喉头水肿，请立即急诊或拨打 120。';
  var EMERGENCY_NOTICE_EN = 'Seek emergency care or call 120 for chest tightness, shortness of breath, or throat swelling.';
  function emergencyNotice() {
    return (typeof window !== 'undefined' && window.I18N && window.I18N.lang === 'en')
      ? EMERGENCY_NOTICE_EN : EMERGENCY_NOTICE;
  }
  var AE_SEVERITIES = ['轻度', '中度', '重度', '紧急'];
  var WHEAL_LABEL = ['无风团', '<20个', '20-50个', '>50个'];
  var ITCH_LABEL = ['不痒', '轻微', '明显', '剧烈'];
  var STOMACH_LABEL = ['无不适', '偶有', '明显', '持续'];
  var FOODS = ['海鲜', '牛肉', '羊肉', '鸡蛋', '牛奶', '豆类', '花生', '坚果', '小麦面食', '辛辣', '酒精', '咖啡浓茶', '加工食品', '热带水果', '冷饮'];
  var QUOTES = [
    '情绪平稳了，皮肤也会慢慢安静下来。',
    '荨麻疹会反复，但它不是治不好的病。',
    '今天不必完美，按时吃药、好好睡觉就已经很好。',
    '焦虑会放大痒感，深呼吸，把注意力放回当下。',
    '慢性荨麻疹是可控的，很多人都在一点点好转。',
    '记录是为了看清规律，不是给自己打分。',
    '发作时别急着责怪自己，情绪和免疫都需要被照顾。',
    '每天散步二十分钟，比反复查资料更有用。',
    '睡个好觉，是最便宜的抗过敏药。',
    '你已经在认真对待它了，这本身就很重要。',
    '痒是真的，难受也是真的，但它会过去。',
    '少一点“我必须马上好”，多一点“我在慢慢好”。',
    '把担心写下来交给医生判断，不必一个人扛。',
    '今天也要好好吃饭、好好呼吸、好好生活。',
    '皮肤每天都在变，一天的不适不代表治疗无效。',
    '心情放松时，身体的“警报”也会少响几次。',
    '世界很美好，出去走走，晒晒太阳，吹吹风。',
    '别困在自己的情绪里，给坏心情一点出去透气的机会。',
    '好久没找朋友聊聊天了吧，去叙叙旧，说说最近的日子。',
    '看看窗外的树、云和路人，生活不只有痒和烦恼。',
    '给自己一点温柔，就像照顾一个正在生病的朋友。',
    '把注意力从皮肤上挪开一会儿，去听一首歌、喝一杯温水。',
    '慢一点没关系，你正在朝好起来的方向走。',
    '今天也值得被好好对待，从一口热饭和一次深呼吸开始。',
    '记得适当补点维生素 D，阳光、饮食和规律作息也很重要。'
  ];

  function randomQuoteIndex(exclude) {
    if (QUOTES.length <= 1) return 0;
    var i = exclude;
    while (i === exclude) {
      i = Math.floor(Math.random() * QUOTES.length);
    }
    return i;
  }
  var MED_PRESETS = ['西替利嗪', '氯雷他定', '依巴斯汀', '左西替利嗪', '非索非那定', '奥马珠单抗', '泼尼松'];
  var WEEK = ['一', '二', '三', '四', '五', '六', '日'];

  var DEFAULT_DATA = {
    v: 1,
    attacks: [],
    medLogs: [],
    bioLogs: [],
    reminders: [],
    regimens: [],
    foodLogs: [],
    uctLogs: [],
    dlqiLogs: [],
    aectLogs: [],
    aeLogs: [],
    settings: {
      bioPreAlert: true,
      lastVisit: '',
      uctPrompt: '',
      recordReminderEnabled: true,
      recordReminderTime: '21:00',
      appLockEnabled: false,
      backupEnabled: false,
      backupTime: '03:00',
      backupEncrypted: false
    }
  };

  var state = {
    tab: 'home',
    filter: '7',
    medsTab: 'logs',
    reportRange: 'week',
    visitRange: '',
    notif: 'granted',
    quick: null,
    quoteIndex: null,
    sheetOpen: false
  };
  var draft = {};

  /* ================= 数据 ================= */
  var data = loadData();
  normalizeData();
  if (window.I18N) {
    I18N.setLang(data.settings && data.settings.lang === 'en' ? 'en' : 'zh');
  }

  function normalizeData() {
    data.settings = Object.assign({}, DEFAULT_DATA.settings, data.settings || {});
    ['attacks', 'medLogs', 'bioLogs', 'reminders', 'regimens', 'foodLogs',
      'uctLogs', 'dlqiLogs', 'aectLogs', 'aeLogs'].forEach(function (key) {
      if (!Array.isArray(data[key])) data[key] = [];
    });
  }

  function loadData() {
    try {
      var raw = A('loadData');
      if (raw) {
        var obj = JSON.parse(raw);
        return Object.assign({}, JSON.parse(JSON.stringify(DEFAULT_DATA)), obj);
      }
    } catch (e) {}
    return JSON.parse(JSON.stringify(DEFAULT_DATA));
  }

  var saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      A('saveData', JSON.stringify(data));
    }, 120);
  }

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  /* ================= 日期工具 ================= */
  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  function toISO(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function today() { return toISO(new Date()); }
  function nowTime() { return pad(new Date().getHours()) + ':' + pad(new Date().getMinutes()); }
  function parseDate(s) {
    var p = String(s || '').split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }
  function addDays(s, n) {
    var d = parseDate(s);
    d.setDate(d.getDate() + n);
    return toISO(d);
  }
  function diffDays(a, b) {
    return Math.round((parseDate(b) - parseDate(a)) / 86400000);
  }
  function fmtDateCN(s) {
    var d = parseDate(s);
    var w = ['日', '一', '二', '三', '四', '五', '六'][d.getDay()];
    return (d.getMonth() + 1) + '月' + d.getDate() + '日 周' + w;
  }
  function fmtShort(s) {
    var d = parseDate(s);
    return (d.getMonth() + 1) + '/' + d.getDate();
  }
  function weekdayISO(s) {
    var d = parseDate(s).getDay();
    return d === 0 ? 7 : d;
  }
  function dayAllowed(rem, date) {
    if (!rem.days || rem.days.length === 0) return true;
    return rem.days.indexOf(weekdayISO(date)) >= 0;
  }
  function lastNDays(n) {
    var arr = [];
    var now = new Date();
    for (var i = n - 1; i >= 0; i--) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      arr.push(toISO(d));
    }
    return arr;
  }

  /* ================= 计算 ================= */
  function uas(a) { return (Number(a.wheals) || 0) + (Number(a.itch) || 0); }

  function attacksOnDate(date) {
    return data.attacks.filter(function (a) { return a.date === date; });
  }

  function dayUasFromAttacks(attacks, date) {
    var list = (attacks || []).filter(function (a) { return a.date === date; });
    if (!list.length) return 0;
    return Math.max.apply(null, list.map(uas));
  }

  function uas7Summary(dates) {
    return uas7SummaryFromAttacks(data.attacks, dates);
  }

  function uas7SummaryFromAttacks(attacks, dates) {
    var list = dates || [];
    var recorded = list.filter(function (d) {
      return (attacks || []).some(function (a) { return a.date === d; });
    });
    var sum = recorded.reduce(function (s, d) {
      return s + dayUasFromAttacks(attacks, d);
    }, 0);
    return {
      totalDays: list.length,
      recordedDays: recorded.length,
      sum: sum,
      complete: recorded.length === list.length && list.length > 0,
      incomplete: recorded.length < list.length
    };
  }

  function uas7Grade(s) {
    if (s === 0) return '控制良好';
    if (s <= 15) return '轻度活动';
    if (s <= 27) return '中度活动';
    return '重度活动';
  }

  function sevLevel(v) {
    if (!v) return 0;
    if (v <= 2) return 1;
    if (v <= 4) return 2;
    return 3;
  }
  var SEV_NAME = ['无症状', '轻度', '中度', '重度'];
  var SEV_DESC = ['今天没有明显症状', '轻微风团或瘙痒，不影响生活', '症状明显，影响日常活动', '症状严重，明显影响睡眠或生活'];

  function dayUAS(date) {
    var list = data.attacks.filter(function (a) { return a.date === date; });
    if (!list.length) return 0;
    return Math.max.apply(null, list.map(uas));
  }

  function latestAttackOf(date) {
    var list = data.attacks.filter(function (a) { return a.date === date; });
    if (!list.length) return null;
    list.sort(function (a, b) { return (a.time || '') < (b.time || '') ? 1 : -1; });
    return list[0];
  }

  function foodsOf(date) {
    var rec = (data.foodLogs || []).filter(function (f) { return f.date === date; })[0];
    return rec ? rec.foods || [] : [];
  }

  function toggleFood(date, food) {
    if (!data.foodLogs) data.foodLogs = [];
    var rec = data.foodLogs.filter(function (f) { return f.date === date; })[0];
    if (!rec) {
      rec = { date: date, foods: [] };
      data.foodLogs.push(rec);
    }
    var i = rec.foods.indexOf(food);
    if (i >= 0) rec.foods.splice(i, 1); else rec.foods.push(food);
    save();
    return rec.foods;
  }

  function latestBio() {
    if (!data.bioLogs.length) return null;
    var list = data.bioLogs.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    return list[0];
  }

  function reminderDueToday(rem) {
    return rem.enabled && dayAllowed(rem, today());
  }

  /* ================= 提醒同步 ================= */
  function alarmsPayload() {
    var list = [];
    data.reminders.forEach(function (r) {
      if (!r.enabled) return;
      list.push({
        id: r.id,
        label: r.label,
        type: 'med',
        times: r.times,
        days: r.days,
        enabled: true
      });
    });
    var bio = latestBio();
    if (bio && bio.nextDate) {
      list.push({
        id: 'bio-auto',
        label: bio.name + (bio.dose ? ' ' + bio.dose : '') + ' 注射',
        type: 'bio',
        date: bio.nextDate,
        preAlert: data.settings.bioPreAlert !== false,
        enabled: true
      });
    }
    list.push({
      id: 'record-daily',
      label: '今天的风团和瘙痒情况记一下吧',
      type: 'record',
      time: data.settings.recordReminderTime || '21:00',
      enabled: data.settings.recordReminderEnabled !== false
    });
    return list;
  }

  function syncReminders() {
    A('saveData', JSON.stringify(data));
    A('setReminders', JSON.stringify(alarmsPayload()));
  }

  /* ================= 渲染入口 ================= */
  function $(sel) { return document.querySelector(sel); }
  function el(id) { return document.getElementById(id); }

  function icon(name) {
    return '<svg class="ico"><use href="#i-' + name + '"/></svg>';
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function sevPill(v) {
    var lv = sevLevel(v);
    return '<span class="sev s' + lv + '"><i></i>' + SEV_NAME[lv] + ' · ' + v + '/6</span>';
  }

  function tag(text, soft) {
    return '<span class="tag' + (soft ? ' soft' : '') + '">' + esc(text) + '</span>';
  }

  function renderAll() {
    renderHome();
    renderRecords();
    renderMeds();
    renderReminders();
    renderStats();
    updateChrome();
  }

  function updateChrome() {
    var titles = {
      home: ['今天', fmtDateCN(today())],
      records: ['发作记录', data.attacks.length + ' 条记录'],
      meds: ['用药', data.medLogs.length + ' 次服药 · ' + data.bioLogs.length + ' 次注射'],
      reminders: ['提醒', '按时用药，减少复发'],
      stats: ['统计', '近 30 天趋势'],
      visit: ['就诊摘要', '供就诊沟通使用']
    };
    var t = titles[state.tab] || titles.home;
    el('barTitle').textContent = t[0];
    el('barSub').textContent = t[1];

    document.querySelectorAll('.view').forEach(function (v) {
      v.classList.toggle('active', v.id === 'view-' + state.tab);
    });
    document.querySelectorAll('.tab').forEach(function (b) {
      b.classList.toggle('active', b.dataset.tab === state.tab);
    });
    el('fab').classList.toggle('hide', state.tab === 'stats' || state.tab === 'visit');
  }

  function switchTab(name) {
    if (state.tab === name) return;
    state.tab = name;
    updateChrome();
    el('views').scrollTop = 0;
  }

  /* ================= 首页 ================= */
  function hasDailyRecord(date) {
    return data.attacks.some(function (a) { return a.date === date; });
  }

  function logNoSymptoms() {
    if (hasDailyRecord(today())) {
      toast('今天已有记录');
      return;
    }
    data.attacks.push({
      id: uid(), date: today(), time: nowTime(),
      wheals: 0, itch: 0, stomach: 0,
      areas: [], triggers: [], symptoms: [], medText: '', note: '', photos: [],
      createdAt: Date.now(), quick: true, noSymptoms: true
    });
    state.quick = null;
    save();
    syncReminders();
    renderAll();
    toast('今日无症状已记录');
  }

  function renderHome() {
    var t = today();
    var latest = latestAttackOf(t);
    var score = latest ? uas(latest) : 0;
    var recorded = !!latest;
    var hour = new Date().getHours();
    var hi = hour < 6 ? '凌晨好' : hour < 11 ? '早上好' : hour < 14 ? '中午好' : hour < 18 ? '下午好' : '晚上好';

    var html = '';

    html += '<div class="hero">' +
      '<div class="hero-top"><div>' +
      '<div class="hero-hi">' + hi + '，记得记录今天的皮肤状况</div>' +
      '<div class="hero-date">' + fmtDateCN(t) + '</div>' +
      '</div>' +
      '<div class="hero-badge">' + (recorded ? '今日已记录' : '今日未记录') + '</div>' +
      '</div>' +
      '<div class="hero-mid">' +
      '<div class="hero-score">' + (recorded ? score : '—') + '<small>/6</small></div>' +
      '<div class="hero-desc">' + (recorded ? '今日症状评分：' + SEV_NAME[sevLevel(score)] + '<br>' + SEV_DESC[sevLevel(score)] : '点选下方风团与瘙痒程度<br>即可快速记录今日状态') + '</div>' +
      '</div>' +
      '<div class="hero-actions">' +
      '<button data-act="attackNew">' + icon('plus') + '记录发作</button>' +
      '<button class="primary" data-act="goRecords">查看记录</button>' +
      '</div>' +
      '</div>';

    /* 本周记录进度 */
    var monday = toISO(weekMonday(new Date()));
    var weekCount = 0;
    for (var wi = 0; wi < 7; wi++) {
      if (hasDailyRecord(addDays(monday, wi))) weekCount++;
    }
    html += '<div class="card week-card">' +
      '<div class="week-head"><div class="card-t"><span class="dot"></span>本周 UAS7</div>' +
      '<span class="week-count">已记录 ' + weekCount + '/7 天</span></div>' +
      '<div class="week-track"><i style="width:' + Math.round(weekCount / 7 * 100) + '%"></i></div>' +
      '<div class="tiny" style="margin-top:8px">每天记一次，周评分更完整</div>' +
      '</div>';

    /* 每日心语 */
    var qi = state.quoteIndex;
    if (qi === null || qi === undefined) {
      qi = randomQuoteIndex(null);
      state.quoteIndex = qi;
    }
    html += '<div class="quote-card">' +
      '<div class="quote-mark">“</div>' +
      '<div class="quote-text">' + esc(QUOTES[qi]) + '</div>' +
      '<div class="quote-foot"><span>每日一句 · 心情放轻松，症状也会轻一点</span>' +
      '<button data-act="quoteNext">换一句</button></div>' +
      '</div>';

    /* 快速评分 */
    var useQuick = state.quick && state.quickDate === t;
    var lv = useQuick ? state.quick : {
      wheals: latest ? Number(latest.wheals) : 0,
      itch: latest ? Number(latest.itch) : 0,
      stomach: latest ? Number(latest.stomach) || 0 : 0
    };
    html += '<div class="card" id="quickCard">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>今日快速评分</div>' +
      '<span class="tiny">' + (recorded ? '点击可更新' : '点击即记录') + '</span></div>' +
      scaleBlock('wheals', '风团数量', WHEAL_LABEL, lv.wheals) +
      scaleBlock('itch', '瘙痒程度', ITCH_LABEL, lv.itch) +
      scaleBlock('stomach', '胃痛 / 烧心', STOMACH_LABEL, lv.stomach) +
      (!recorded
        ? '<button class="btn ghost block sm no-symptom-btn" data-act="noSymptoms">' + icon('check') + '今日无症状</button>' +
          '<div class="tiny no-symptom-tip">没有风团和瘙痒，也可以一键打卡</div>'
        : dayUAS(t) === 0
          ? '<div class="no-symptom-done">' + icon('check') + '今日无症状已打卡</div>'
          : '') +
      '</div>';

    /* 今日饮食 */
    var foods = foodsOf(t);
    html += '<div class="card">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>今日饮食</div>' +
      '<span class="food-count">' + (foods.length ? '已记录 ' + foods.length + ' 类' : '记录易致敏食物') + '</span></div>' +
      '<div class="chip-row">' + FOODS.map(function (f) {
        return '<button class="chip' + (foods.indexOf(f) >= 0 ? ' on' : '') +
          '" data-act="foodToggle" data-v="' + esc(f) + '">' + esc(f) + '</button>';
      }).join('') + '</div>' +
      '<div class="tiny" style="margin-top:10px">海鲜、牛肉、豆类、花生等是常见诱因，吃过就点一下，方便回看规律</div>' +
      '</div>';

    /* 今日用药 */
    var dueRems = data.reminders.filter(function (r) { return reminderDueToday(r); });
    var todayLogs = data.medLogs.filter(function (m) { return m.date === t; });
    var medRows = '';
    dueRems.forEach(function (r) {
      (r.times || []).forEach(function (tm) {
        var done = todayLogs.some(function (m) {
          return m.reminderId === r.id && (m.reminderTime ? m.reminderTime === tm : true);
        });
        medRows += '<div class="item">' +
          '<div class="item-ico' + (done ? '' : ' warn') + '">' + icon('pill') + '</div>' +
          '<div class="item-body"><div class="item-title">' + esc(r.label) + '</div>' +
          '<div class="item-sub">' + tm + ' · ' + (done ? '今日已服用' : '待服用') + '</div></div>' +
          (done
            ? '<span class="sev s1"><i></i>已完成</span>'
            : '<button class="btn sm soft" data-act="quickTake" data-rem="' + r.id + '" data-time="' + tm + '">记录服用</button>') +
          '</div>';
      });
    });
    if (!medRows) {
      medRows = '<div class="empty"><b>今天还没有用药计划</b>添加服药提醒后，这里会显示待服药物</div>';
    }
    html += '<div class="card">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>今日用药</div>' +
      '<button class="link-btn" data-act="goReminders">管理提醒</button></div>' +
      medRows + '</div>';

    /* 生物制剂 */
    var bio = latestBio();
    if (bio && bio.nextDate) {
      var left = diffDays(t, bio.nextDate);
      var leftTxt = left > 0 ? ('还有 ' + left + ' 天') : left === 0 ? '就是今天' : ('已过期 ' + (-left) + ' 天');
      html += '<div class="card">' +
        '<div class="card-h"><div class="card-t"><span class="dot"></span>生物制剂</div>' +
        '<span class="tiny">' + esc(bio.name) + '</span></div>' +
        '<div style="display:flex;align-items:center;gap:12px">' +
        '<div class="item-ico">' + icon('syringe') + '</div>' +
        '<div style="flex:1"><div class="item-title">下次注射 ' + esc(bio.nextDate) + '</div>' +
        '<div class="item-sub">' + leftTxt + (bio.dose ? ' · 剂量 ' + esc(bio.dose) : '') + '</div></div>' +
        '<button class="btn sm ghost" data-act="bioNew">记录注射</button>' +
        '</div></div>';
    } else {
      html += '<div class="card">' +
        '<div class="card-h"><div class="card-t"><span class="dot"></span>生物制剂</div></div>' +
        '<div class="empty"><b>还没有注射记录</b>记录注射后自动推算下次日期并提醒</div>' +
        '<button class="btn soft block sm" data-act="bioNew">' + icon('syringe') + '记录第一次注射</button>' +
        '</div>';
    }

    /* 7 天趋势 */
    html += '<div class="card">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>近 7 天</div>' +
      '<button class="link-btn" data-act="goStats">统计</button></div>' +
      miniChart(7) + '</div>';

    el('view-home').innerHTML = html;
  }

  function scaleBlock(key, name, labels, value) {
    var out = '<div class="quick-scale"><div class="qs-head">' +
      '<span class="qs-name">' + name + '</span>' +
      '<span class="qs-val">' + labels[value] + '</span></div><div class="scale">';
    for (var i = 0; i < 4; i++) {
      out += '<button data-act="quickSet" data-key="' + key + '" data-v="' + i + '"' +
        (i === value ? ' class="on"' : '') + '><b>' + i + '</b><span>' + labels[i] + '</span></button>';
    }
    return out + '</div></div>';
  }

  function miniChart(n) {
    var days = lastNDays(n);
    var max = 6;
    var out = '<div class="chart">';
    days.forEach(function (d, i) {
      var v = dayUAS(d);
      var h = Math.max(3, Math.round(v / max * 100));
      var lv = sevLevel(v);
      var showLab = i === 0 || i === days.length - 1 || i === Math.floor(days.length / 2);
      out += '<div class="col"><div class="bar s' + lv + '" style="height:' + h + '%"></div>' +
        '<div class="lab">' + (showLab ? fmtShort(d) : '') + '</div></div>';
    });
    return out + '</div>';
  }

  /* ================= 记录页 ================= */
  function renderRecords() {
    var list = data.attacks.slice();
    if (state.filter === '7') {
      var from7 = addDays(today(), -6);
      list = list.filter(function (a) { return a.date >= from7; });
    } else if (state.filter === '30') {
      var from30 = addDays(today(), -29);
      list = list.filter(function (a) { return a.date >= from30; });
    }
    list.sort(function (a, b) {
      if (a.date === b.date) return (a.time || '') < (b.time || '') ? 1 : -1;
      return a.date < b.date ? 1 : -1;
    });

    var days7 = lastNDays(7);
    var attackDays7 = days7.filter(function (d) { return dayUAS(d) > 0; }).length;
    var scores = days7.map(dayUAS).filter(function (v) { return v > 0; });
    var avg = scores.length ? (scores.reduce(function (a, b) { return a + b; }, 0) / scores.length) : 0;

    var html = renderAeCard() + '<div class="seg">' +
      segBtn('7', '近 7 天') + segBtn('30', '近 30 天') + segBtn('all', '全部') +
      '</div>';

    html += '<div class="stat-grid" style="grid-template-columns:1fr 1fr 1fr">' +
      '<div class="stat"><b>' + attackDays7 + '<i>天</i></b><span>近7天发作</span></div>' +
      '<div class="stat"><b>' + (avg ? avg.toFixed(1) : '—') + '</b><span>平均评分</span></div>' +
      '<div class="stat"><b>' + data.attacks.length + '<i>条</i></b><span>累计记录</span></div>' +
      '</div>';

    if (!list.length) {
      html += '<div class="card"><div class="empty"><b>暂无记录</b>点击右下角 + 记录一次发作情况</div>' +
        '<button class="btn soft block sm" data-act="attackNew">' + icon('plus') + '新增记录</button></div>';
      el('view-records').innerHTML = html;
      return;
    }

    var curDate = '';
    list.forEach(function (a) {
      if (a.date !== curDate) {
        if (curDate) html += '</div>';
        curDate = a.date;
        html += '<div class="day-group"><div class="day-label"><span>' + fmtDateCN(a.date) + '</span>' +
          '<span>' + (dayUAS(a.date) ? '当日最高 ' + dayUAS(a.date) + '/6' : '') + '</span></div>';
        var dayFoods = foodsOf(a.date);
        if (dayFoods.length) {
          html += '<div class="day-food">饮食：' + esc(dayFoods.join('、')) + '</div>';
        }
      }
      var tags = '';
      (a.areas || []).forEach(function (t) { tags += tag(t); });
      (a.triggers || []).forEach(function (t) { tags += tag(t, true); });
      if (Number(a.stomach)) tags += tag('胃部 ' + STOMACH_LABEL[Number(a.stomach)]);
      var photos = (a.photos || []).slice(0, 3).map(function (n) {
        return '<img src="' + photoSrc(n, 200) + '" alt="">';
      }).join('');
      if ((a.photos || []).length > 3) {
        photos += '<div class="more">+' + ((a.photos || []).length - 3) + '</div>';
      }
      html += '<div class="rec" data-act="attackView" data-id="' + a.id + '">' +
        '<div class="rec-head">' + sevPill(uas(a)) +
        '<span class="rec-time">' + (a.time || '') + '</span></div>' +
        (tags ? '<div class="rec-tags">' + tags + '</div>' : '') +
        (a.note ? '<div class="rec-note">' + esc(a.note) + '</div>' : '') +
        (photos ? '<div class="rec-photos">' + photos + '</div>' : '') +
        '</div>';
    });
    html += '</div>';

    el('view-records').innerHTML = html;
  }

  function segBtn(val, label) {
    return '<button data-act="filter" data-v="' + val + '"' +
      (state.filter === val ? ' class="on"' : '') + '>' + label + '</button>';
  }

  /* ================= 用药页 ================= */
  function renderMeds() {
    var html = '<div class="seg">' +
      '<button data-act="medsTab" data-v="logs"' + (state.medsTab === 'logs' ? ' class="on"' : '') + '>服药记录</button>' +
      '<button data-act="medsTab" data-v="bio"' + (state.medsTab === 'bio' ? ' class="on"' : '') + '>生物制剂</button>' +
      '</div>';

    if (state.medsTab === 'logs') {
      html += regimenCard();
      var logs = data.medLogs.slice().sort(function (a, b) {
        if (a.date === b.date) return a.time < b.time ? 1 : -1;
        return a.date < b.date ? 1 : -1;
      });
      if (!logs.length) {
        html += '<div class="card"><div class="empty"><b>还没有服药记录</b>记录每天服用的抗组胺药、激素等</div>' +
          '<button class="btn soft block sm" data-act="medNew">' + icon('pill') + '记录服药</button></div>';
      } else {
        html += '<div class="card">';
        logs.slice(0, 60).forEach(function (m) {
          html += '<div class="item" data-act="medView" data-id="' + m.id + '">' +
            '<div class="item-ico">' + icon('pill') + '</div>' +
            '<div class="item-body"><div class="item-title">' + esc(m.name) +
            (m.dose ? ' <span class="tiny">' + esc(m.dose) + '</span>' : '') + '</div>' +
            '<div class="item-sub">' + m.date + ' ' + (m.time || '') +
            (m.effect ? ' · ' + esc(m.effect) : '') + '</div></div>' +
            '<span class="item-meta">' + (m.note ? esc(m.note).slice(0, 8) : '') + '</span>' +
            '</div>';
        });
        html += '</div>';
      }
    } else {
      var bios = data.bioLogs.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      var bio = latestBio();
      if (bio && bio.nextDate) {
        var left = diffDays(today(), bio.nextDate);
        html += '<div class="card" style="background:linear-gradient(135deg,#347F76,#245F59);color:#fff">' +
          '<div class="tiny" style="color:rgba(255,255,255,.75)">下次注射</div>' +
          '<div style="font-size:26px;font-weight:700;margin:6px 0 2px">' + esc(bio.nextDate) + '</div>' +
          '<div style="font-size:13px;opacity:.9">' + (left > 0 ? '还有 ' + left + ' 天' : left === 0 ? '就是今天' : '已过期 ' + (-left) + ' 天') +
          ' · ' + esc(bio.name) + (bio.dose ? ' ' + esc(bio.dose) : '') + '</div>' +
          '<button class="btn sm" style="margin-top:12px;background:rgba(255,255,255,.18);color:#fff" data-act="bioNew">记录本次注射</button>' +
          '</div>';
      }
      if (!bios.length) {
        html += '<div class="card"><div class="empty"><b>还没有注射记录</b>适合奥马珠单抗等生物制剂，自动按周期提醒</div>' +
          '<button class="btn soft block sm" data-act="bioNew">' + icon('syringe') + '记录注射</button></div>';
      } else {
        html += '<div class="card">';
        bios.forEach(function (b, i) {
          html += '<div class="item" data-act="bioEdit" data-id="' + b.id + '">' +
            '<div class="item-ico">' + icon('syringe') + '</div>' +
            '<div class="item-body"><div class="item-title">' + esc(b.name) +
            (b.dose ? ' <span class="tiny">' + esc(b.dose) + '</span>' : '') + '</div>' +
            '<div class="item-sub">' + b.date + (b.site ? ' · ' + esc(b.site) : '') +
            (i === 0 ? ' · 最近一次' : '') + '</div></div>' +
            '<div class="item-meta">下次 ' + esc(b.nextDate || '—') + '</div>' +
            '</div>';
        });
        html += '</div>';
      }
    }
    el('view-meds').innerHTML = html;
  }

  /* ================= 常用用药方案 ================= */
  function regimenCard() {
    var list = data.regimens || [];
    var body = list.length
      ? '<div class="chip-row">' + list.map(function (r) {
        return '<button class="chip" data-act="regimenApply" data-id="' + r.id + '">' +
          esc(r.label) + ' · ' + (r.meds || []).length + ' 种药</button>';
      }).join('') + '</div>'
      : '<div class="tiny" style="line-height:1.6">把常吃的药和剂量存成方案，记录时一键套用，不用每次手填</div>';
    return '<div class="card tight">' +
      '<div class="card-h" style="margin-bottom:10px"><div class="card-t"><span class="dot"></span>常用方案</div>' +
      '<button class="link-btn" data-act="regimenManage">管理</button></div>' + body + '</div>';
  }

  function openRegimenList() {
    var html = sheetHeader('常用用药方案');
    var list = data.regimens || [];
    if (!list.length) {
      html += '<div class="empty"><b>还没有方案</b>例如「早间：西替利嗪 1片 + 复方甘草酸苷 2片」</div>';
    } else {
      html += '<div class="card" style="box-shadow:none;padding:2px 16px">';
      list.forEach(function (r) {
        html += '<div class="item" data-act="regimenEdit" data-id="' + r.id + '">' +
          '<div class="item-ico">' + icon('pill') + '</div>' +
          '<div class="item-body"><div class="item-title">' + esc(r.label) + '</div>' +
          '<div class="item-sub">' + (r.meds || []).map(function (m) {
            return esc(m.name) + (m.dose ? ' ' + esc(m.dose) : '') + (m.time ? ' ' + m.time : '');
          }).join('，') + '</div></div>' +
          '<span class="item-meta">编辑</span></div>';
      });
      html += '</div>';
    }
    html += '<button class="btn block" data-act="regimenNew" style="margin-top:8px">' +
      icon('plus') + '新增方案</button>';
    openSheet(html);
  }

  function openRegimenForm(id) {
    var src;
    if (id) {
      src = data.regimens.filter(function (r) { return r.id === id; })[0];
      if (!src) return;
      src = JSON.parse(JSON.stringify(src));
    } else {
      src = { id: '', label: '', meds: [{ name: '', dose: '', time: '08:00' }] };
    }
    draft.regimen = src;
    renderRegimenForm();
  }

  function renderRegimenForm() {
    var r = draft.regimen;
    if (!r) return;
    var html = sheetHeader(r.id ? '编辑方案' : '新增方案');

    html += '<div class="field"><label>方案名称</label>' +
      '<input type="text" id="rg-label" placeholder="如：早间方案" value="' + esc(r.label) + '"></div>';

    html += '<div class="field"><label>包含药物</label><div id="rg-rows">';
    r.meds.forEach(function (m, i) {
      html += '<div class="reg-row">' +
        '<input type="text" id="rg-name-' + i + '" placeholder="药名" value="' + esc(m.name) + '">' +
        '<input type="text" id="rg-dose-' + i + '" placeholder="剂量" value="' + esc(m.dose) + '">' +
        '<input type="time" id="rg-time-' + i + '" value="' + esc(m.time || '08:00') + '">' +
        (r.meds.length > 1 ? '<button class="reg-del" data-act="regRowDel" data-i="' + i + '">×</button>' : '') +
        '</div>';
    });
    html += '</div><button class="btn ghost sm" data-act="regRowAdd" style="margin-top:2px">' +
      icon('plus') + '添加一种药</button></div>';

    html += '<div class="form-actions">' +
      (r.id ? '<button class="btn danger" data-act="regDelete">删除方案</button>' : '') +
      '<button class="btn" data-act="regSave">保存</button></div>';

    openSheet(html);
  }

  function syncRegFields() {
    var r = draft.regimen;
    if (!r) return;
    if (el('rg-label')) r.label = el('rg-label').value;
    r.meds.forEach(function (m, i) {
      var n = el('rg-name-' + i), d = el('rg-dose-' + i), t = el('rg-time-' + i);
      if (n) m.name = n.value;
      if (d) m.dose = d.value;
      if (t) m.time = t.value;
    });
  }

  function saveRegimen() {
    syncRegFields();
    var r = draft.regimen;
    if (!r) return;
    if (!r.label) { toast('请填写方案名称'); return; }
    r.meds = r.meds.filter(function (m) { return (m.name || '').trim(); });
    if (!r.meds.length) { toast('请至少填写一种药物'); return; }
    r.meds.forEach(function (m) { if (!m.time) m.time = '08:00'; });
    if (r.id) {
      var i = data.regimens.findIndex(function (x) { return x.id === r.id; });
      if (i >= 0) data.regimens[i] = r;
    } else {
      r.id = uid();
      data.regimens.push(r);
    }
    save();
    closeSheet();
    renderMeds();
    toast('方案已保存');
  }

  function applyRegimen(id) {
    var r = (data.regimens || []).filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    var html = sheetHeader('套用「' + esc(r.label) + '」');
    html += '<div class="card tight" style="box-shadow:none;background:#F7F9FA">';
    (r.meds || []).forEach(function (m) {
      html += '<div class="item" style="border:none;padding:7px 0">' +
        '<div class="item-ico">' + icon('pill') + '</div>' +
        '<div class="item-body"><div class="item-title" style="font-size:14px">' + esc(m.name) +
        (m.dose ? ' <span class="tiny">' + esc(m.dose) + '</span>' : '') + '</div>' +
        '<div class="item-sub">' + (m.time || nowTime()) + '</div></div></div>';
    });
    html += '</div><div class="tiny" style="margin:10px 0 16px">将按上面的时间为今天（' + today() + '）生成服药记录。</div>' +
      '<div class="form-actions"><button class="btn ghost" data-act="closeSheet">取消</button>' +
      '<button class="btn" data-act="regApplyConfirm" data-id="' + r.id + '">一键记录</button></div>';
    openSheet(html);
  }

  function applyRegimenNow(id) {
    var r = (data.regimens || []).filter(function (x) { return x.id === id; })[0];
    if (!r) return;
    (r.meds || []).forEach(function (m) {
      data.medLogs.push({
        id: uid(),
        date: today(),
        time: m.time || nowTime(),
        name: m.name,
        dose: m.dose || '',
        effect: '',
        note: r.label,
        createdAt: Date.now()
      });
    });
    save();
    closeSheet();
    renderAll();
    toast('已记录 ' + r.meds.length + ' 条服药');
  }

  /* ================= 提醒页 ================= */
  function renderReminders() {
    var html = '';

    if (state.notif !== 'granted') {
      html += '<div class="banner"><span>通知权限未开启，提醒可能收不到。请在系统设置中允许「荨情记」发送通知。</span>' +
        '<button data-act="askNotif">去开启</button></div>';
    }

    var rems = data.reminders.slice().sort(function (a, b) {
      var ta = (a.times && a.times[0]) || '99:99';
      var tb = (b.times && b.times[0]) || '99:99';
      return ta < tb ? -1 : 1;
    });

    var recordOn = data.settings.recordReminderEnabled !== false;
    var recordTime = data.settings.recordReminderTime || '21:00';
    html += '<div class="card record-reminder">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>每日记录提醒</div>' +
      '<button class="switch' + (recordOn ? ' on' : '') + '" data-act="recordToggle" aria-label="每日记录提醒"></button></div>' +
      '<div class="record-rem-main">' +
      '<input type="time" id="record-time" value="' + esc(recordTime) + '"' + (recordOn ? '' : ' disabled') + '>' +
      '<div class="record-rem-copy">当天已记录不再提醒；未记录会稍晚补提醒一次（可跨到次日）。</div>' +
      '</div>' +
      '<div class="tiny" style="margin-top:10px;line-height:1.6">与同一时间的服药提醒合并为一条通知，点开即可评分。</div>' +
      '</div>';

    html += '<div class="card">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>每日服药提醒</div>' +
      '<button class="link-btn" data-act="remNew">新增</button></div>';

    if (!rems.length) {
      html += '<div class="empty"><b>还没有服药提醒</b>例如「早上 西替利嗪 1片」，到点自动通知</div>';
    } else {
      rems.forEach(function (r) {
        var times = (r.times || []).join('、');
        var daysTxt = !r.days || r.days.length === 0 ? '每天' :
          r.days.length === 7 ? '每天' :
            r.days.length === 5 && r.days.indexOf(6) < 0 && r.days.indexOf(7) < 0 ? '工作日' :
              r.days.map(function (d) { return '周' + WEEK[d - 1]; }).join(' ');
        html += '<div class="rem">' +
          '<div class="rem-time">' + (times || '—') + '</div>' +
          '<div class="rem-body" data-act="remEdit" data-id="' + r.id + '">' +
          '<div class="rem-name">' + esc(r.label) + '</div>' +
          '<div class="rem-sub">' + daysTxt + (r.med ? ' · ' + esc(r.med) : '') + '</div>' +
          '</div>' +
          '<button class="switch' + (r.enabled ? ' on' : '') + '" data-act="remToggle" data-id="' + r.id + '"></button>' +
          '</div>';
      });
    }
    html += '</div>';

    /* 生物制剂提醒 */
    var bio = latestBio();
    html += '<div class="card">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>生物制剂提醒</div></div>' +
      (bio && bio.nextDate
        ? '<div class="item" style="padding-top:0">' +
        '<div class="item-ico">' + icon('syringe') + '</div>' +
        '<div class="item-body"><div class="item-title">' + esc(bio.name) + ' 下次 ' + esc(bio.nextDate) + '</div>' +
        '<div class="item-sub">注射当天 9:00 提醒，前一天 20:00 预告；错过后开机补提醒一次</div></div>' +
        '<button class="switch' + (data.settings.bioPreAlert !== false ? ' on' : '') + '" data-act="bioPreAlert"></button>' +
        '</div>'
        : '<div class="empty"><b>暂无注射计划</b>在「用药 - 生物制剂」中记录后自动生成</div>') +
      '</div>';

    html += reminderReliabilityCard();

    el('view-reminders').innerHTML = html;
  }

  function reminderReliabilityCard() {
    var check = {};
    try { check = JSON.parse(A('systemCheck')) || {}; } catch (e) {}
    function stateText(ok) { return ok ? '正常' : '需检查'; }
    function stateClass(ok) { return ok ? 's1' : 's2'; }
    var html = '<div class="card reliability-card">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>提醒可靠性</div>' +
      '<span class="tiny">' + esc(check.manufacturer || '未知厂商') + '</span></div>' +
      '<div class="reliability-grid">' +
      '<div><span>通知</span><b class="sev ' + stateClass(!!check.notif) + '">' + stateText(!!check.notif) + '</b></div>' +
      '<div><span>精确闹钟</span><b class="sev ' + stateClass(!!check.exact) + '">' + stateText(!!check.exact) + '</b></div>' +
      '<div><span>电池优化</span><b class="sev ' + stateClass(!!check.batteryUnrestricted) + '">' +
      (check.batteryUnrestricted ? '已解除限制' : '仍有限制') + '</b></div>' +
      '<div><span>已注册提醒</span><b>' + (Number(check.scheduled) || 0) + ' 项</b></div></div>' +
      '<div class="tiny" style="margin:10px 0;line-height:1.6">自启动状态无法由应用直接检测，请在厂商系统设置中手动确认允许自启动与后台运行。</div>' +
      '<div class="backup-actions">' +
      '<button class="btn ghost sm" data-act="openAutoStart">自启动设置</button>' +
      '<button class="btn ghost sm" data-act="openBattery">电池设置</button>' +
      '<button class="btn ghost sm" data-act="openExactAlarm">精确闹钟设置</button>' +
      '<button class="btn soft sm" data-act="reminderTest">发送测试通知</button></div>' +
      '<div class="tiny" style="margin-top:8px">' +
      (hasAndroid ? '自检将在 10 秒后发测试通知，请留意系统通知栏。' : '浏览器预览不发送系统通知') +
      '</div></div>';
    return html;
  }

  /* ================= 统计页 ================= */
  function renderStats() {
    var d7 = lastNDays(7);
    var uas7Info = uas7Summary(d7);

    var d30 = lastNDays(30);
    var attackDays = d30.filter(function (d) { return dayUAS(d) > 0; }).length;
    var scores = d30.map(dayUAS).filter(function (v) { return v > 0; });
    var avg = scores.length ? (scores.reduce(function (a, b) { return a + b; }, 0) / scores.length) : 0;
    var worst = d30.reduce(function (m, d) { return Math.max(m, dayUAS(d)); }, 0);
    var medCount = data.medLogs.filter(function (m) { return m.date >= d30[0]; }).length;

    var uas7Head = '<div class="card-h"><div class="card-t"><span class="dot"></span>UAS7 周评分</div>';
    if (uas7Info.complete) {
      var grade = uas7Grade(uas7Info.sum);
      uas7Head += '<span class="sev s' + sevLevel(uas7Info.sum / 7) + '"><i></i>' + grade + '</span></div>' +
        '<div style="display:flex;align-items:baseline;gap:8px">' +
        '<div style="font-size:34px;font-weight:700;letter-spacing:-.03em">' + uas7Info.sum + '</div>' +
        '<div class="muted" style="font-size:12.5px">/ 42 分（近 7 天每日评分之和）</div></div>' +
        '<div class="tiny" style="margin-top:8px">0 分：无风团无瘙痒 · ≤15：轻度 · 16-27：中度 · ≥28：重度</div>';
    } else {
      uas7Head += '<span class="tag soft">不完整 ' + uas7Info.recordedDays + '/7</span></div>' +
        '<div style="display:flex;align-items:baseline;gap:8px">' +
        '<div style="font-size:34px;font-weight:700;letter-spacing:-.03em">' + uas7Info.sum + '</div>' +
        '<div class="muted" style="font-size:12.5px">已记录 ' + uas7Info.recordedDays + ' / 7 天，缺日不计为 0</div></div>' +
        '<div class="tiny" style="margin-top:8px">记满 7 天后显示 UAS7 总分和控制分级。</div>';
    }

    var html = renderUctCard() + renderScaleCard('dlqi') + renderScaleCard('aect') + '<div class="card">' +
      uas7Head + '</div>';

    html += '<div class="stat-grid">' +
      '<div class="stat"><b>' + attackDays + '<i>天</i></b><span>近30天发作</span></div>' +
      '<div class="stat"><b>' + (avg ? avg.toFixed(1) : '—') + '</b><span>平均评分 /6</span></div>' +
      '<div class="stat"><b>' + (worst || '—') + '</b><span>最重一天 /6</span></div>' +
      '<div class="stat"><b>' + medCount + '<i>次</i></b><span>近30天服药</span></div>' +
      '</div>';

    var range = state.reportRange || 'week';
    var pDates = periodDates(range);
    var cur = periodStats(pDates);
    var prevDates = prevPeriodDates(range).slice(0, pDates.length);
    var prev = periodStats(prevDates);
    var diff = cur.attackDays - prev.attackDays;
    var isMonth = range === 'month';

    html += '<div class="card">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>周期报告</div>' +
      '<span class="tiny">' + pDates[0].slice(5) + ' 至 ' + pDates[pDates.length - 1].slice(5) + '</span></div>' +
      '<div class="seg" style="margin-bottom:14px">' +
      '<button data-act="reportRange" data-v="week"' + (!isMonth ? ' class="on"' : '') + '>本周</button>' +
      '<button data-act="reportRange" data-v="month"' + (isMonth ? ' class="on"' : '') + '>本月</button></div>' +
      '<div class="stat-grid" style="margin-bottom:2px">' +
      '<div class="stat" style="box-shadow:none;background:#F7F9FA"><b>' + cur.attackDays +
      '<i>/' + cur.days + '天</i></b><span>发作天数</span></div>' +
      '<div class="stat" style="box-shadow:none;background:#F7F9FA"><b>' + (cur.sum ? cur.avg.toFixed(1) : '—') +
      '</b><span>日均 UAS /6</span></div>' +
      '<div class="stat" style="box-shadow:none;background:#F7F9FA"><b>' + cur.meds +
      '<i>次</i></b><span>服药</span></div>' +
      '<div class="stat" style="box-shadow:none;background:#F7F9FA"><b style="color:' +
      (diff > 0 ? '#D25550' : diff < 0 ? '#3E9B6C' : 'inherit') + '">' + (diff > 0 ? '+' : '') + diff +
      '<i>天</i></b><span>与上期同期发作</span></div>' +
      '</div>' +
      '<div style="margin-top:14px">' + periodChart(pDates) + '</div>' +
      '<div class="tiny" style="margin-top:6px">' +
      (cur.worstDate ? '最重一天：' + fmtDateCN(cur.worstDate) + ' ' + cur.worst + '/6' : '本期暂无发作记录') +
      (cur.bios ? ' · 注射 ' + cur.bios + ' 次' : '') +
      (cur.stomachDays ? ' · 胃痛/烧心 ' + cur.stomachDays + ' 天' : '') + '</div>' +
      '<button class="btn soft block sm" style="margin-top:12px" data-act="exportReport">' +
      icon('download') + '导出本期报告</button>' +
      '</div>';

    html += '<div class="card">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>近 14 天趋势</div><span class="tiny">每日 UAS</span></div>' +
      miniChart(14) + '</div>';

    html += associationCard();
    html += rankCard('常见诱因', countTags('triggers'), TRIGGERS) +
      rankCard('常见部位', countTags('areas'), AREAS) +
      rankCard('用药频次', countMeds(), []);

    html += '<div class="card">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>就诊摘要</div>' +
      '<span class="tiny">给医生看</span></div>' +
      '<div class="tiny" style="line-height:1.7">把上次就诊以来的评分趋势、发作天数、用药、注射、UCT、DLQI、AECT、血管性水肿和照片整理成一页，可导出 PDF 或图片发给医生。</div>' +
      '<button class="btn soft block sm" style="margin-top:12px" data-act="visitOpen">生成就诊摘要</button></div>';

    html += '<div class="card">' +
      '<button class="btn soft block" data-act="exportCsv">' + icon('download') + '导出记录（CSV 表格）</button>' +
      '<div class="tiny" style="margin-top:10px;line-height:1.6">导出文件保存在手机「下载」目录，可直接发给医生查看。</div>' +
      '</div>';

    el('view-stats').innerHTML = html;
  }

  function weekMonday(d) {
    var day = d.getDay() === 0 ? 7 : d.getDay();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() - (day - 1));
  }

  function periodDates(range) {
    var now = new Date();
    var arr = [];
    var d;
    if (range === 'month') {
      d = new Date(now.getFullYear(), now.getMonth(), 1);
    } else {
      d = weekMonday(now);
    }
    while (d <= now) {
      arr.push(toISO(d));
      d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    }
    return arr;
  }

  function prevPeriodDates(range) {
    var now = new Date();
    var arr = [];
    var d, end;
    if (range === 'month') {
      d = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      end = new Date(now.getFullYear(), now.getMonth(), 0);
    } else {
      var mon = weekMonday(now);
      d = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() - 7);
      end = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() - 1);
    }
    while (d <= end) {
      arr.push(toISO(d));
      d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    }
    return arr;
  }

  function periodStats(dates) {
    var attackDays = 0, sum = 0, worst = 0, worstDate = '';
    dates.forEach(function (d) {
      var v = dayUAS(d);
      if (v > 0) attackDays++;
      sum += v;
      if (v > worst) { worst = v; worstDate = d; }
    });
    var meds = data.medLogs.filter(function (m) { return dates.indexOf(m.date) >= 0; }).length;
    var bios = data.bioLogs.filter(function (b) { return dates.indexOf(b.date) >= 0; }).length;
    var stomachDays = dates.filter(function (d) {
      return data.attacks.some(function (a) { return a.date === d && Number(a.stomach) > 0; });
    }).length;
    return {
      days: dates.length,
      attackDays: attackDays,
      sum: sum,
      avg: dates.length ? sum / dates.length : 0,
      worst: worst,
      worstDate: worstDate,
      meds: meds,
      bios: bios,
      stomachDays: stomachDays
    };
  }

  function periodChart(dates) {
    var out = '<div class="chart">';
    var step = dates.length > 10 ? 7 : 1;
    dates.forEach(function (d, i) {
      var v = dayUAS(d);
      var h = Math.max(3, Math.round(v / 6 * 100));
      var show = i === 0 || i === dates.length - 1 || i % step === 0;
      out += '<div class="col"><div class="bar s' + sevLevel(v) + '" style="height:' + h + '%"></div>' +
        '<div class="lab">' + (show ? fmtShort(d) : '') + '</div></div>';
    });
    return out + '</div>';
  }

  /* ================= UCT 控制评估 ================= */
  var UCT_ITEMS = [
    '过去 4 周内，荨麻疹的症状（风团、瘙痒、肿胀）在多大程度上困扰您？',
    '过去 4 周内，荨麻疹对您日常生活质量的影响有多大？',
    '过去 4 周内，您觉得荨麻疹在多大程度上没有得到控制？',
    '过去 4 周内，您有多少次因荨麻疹而需要加用药物（加量或加用其他药物）？'
  ];
  var UCT_OPTS = ['完全没有', '有一点', '有一些', '比较多', '非常多'];

  function uctList() {
    return (data.uctLogs || []).slice().sort(function (a, b) {
      if (a.date === b.date) return 0;
      return a.date < b.date ? -1 : 1;
    });
  }

  function latestUct() {
    var l = uctList();
    return l.length ? l[l.length - 1] : null;
  }

  function latestUctIn(dates) {
    var list = uctList().filter(function (u) { return dates.indexOf(u.date) >= 0; });
    return list.length ? list[list.length - 1] : null;
  }

  function uctScore(u) {
    var sum = 0;
    (u.a || []).forEach(function (v) { sum += Number(v) || 0; });
    return 16 - sum;
  }

  function uctGrade(s) { return s >= 12 ? '控制良好' : '控制欠佳'; }

  function uctThisMonth() {
    var m = today().slice(0, 7);
    return uctList().some(function (u) { return String(u.date).slice(0, 7) === m; });
  }

  function renderUctCard() {
    var latest = latestUct();
    var html = '<div class="card">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>荨麻疹控制测试（UCT）</div>' +
      '<button class="link-btn" data-act="visitOpen">就诊摘要</button></div>';

    if (!latest) {
      html += '<div class="empty" style="padding:10px 0 12px"><b>还没有做过控制评估</b>4 个问题，回忆近 4 周的情况，约 1 分钟</div>' +
        '<button class="btn soft block sm" data-act="uctNew">开始评估</button>';
    } else {
      var score = uctScore(latest);
      var good = score >= 12;
      var bars = '';
      uctList().slice(-6).forEach(function (u) {
        var s = uctScore(u);
        bars += '<div class="col"><div class="bar' + (s >= 12 ? ' on' : '') + '" style="height:' +
          Math.max(10, Math.round(s / 16 * 100)) + '%"></div>' +
          '<div class="lab">' + fmtShort(u.date) + '</div></div>';
      });
      html += '<div class="uct-row">' +
        '<div class="uct-num">' + score + '<small>/16</small></div>' +
        '<div style="flex:1">' +
        '<span class="sev s' + (good ? 1 : 2) + '"><i></i>' + uctGrade(score) + '</span>' +
        '<div class="tiny" style="margin-top:7px">评估于 ' + fmtDateCN(latest.date) + '</div>' +
        '</div></div>' +
        '<div class="tiny" style="margin-top:10px;line-height:1.6">12 分及以上提示控制良好，11 分及以下建议复诊时与医生讨论调整方案。</div>' +
        '<div class="uct-trend">' + bars + '</div>' +
        '<div class="tiny" style="margin-top:4px">近 6 次评估</div>' +
        '<button class="btn soft block sm" style="margin-top:12px" data-act="uctNew">重新评估</button>';
    }

    html += '<div class="tiny" style="margin-top:10px;line-height:1.6">UCT 是自评量表，用来了解近 4 周的控制情况，不构成诊断。</div></div>';
    return html;
  }

  function openUctForm() {
    draft.uct = { id: '', date: today(), a: [null, null, null, null] };
    renderUctForm();
  }

  function renderUctForm() {
    var u = draft.uct;
    if (!u) return;
    var html = sheetHeader('荨麻疹控制测试（UCT）');
    html += '<div class="tiny" style="margin:-4px 0 16px;line-height:1.6">请回忆过去 4 周的情况，选择最符合的一项，共 4 题。</div>';
    for (var i = 0; i < UCT_ITEMS.length; i++) {
      html += '<div class="uct-q"><div class="uct-q-t"><span class="qn">' + (i + 1) + '.</span> ' +
        UCT_ITEMS[i] + '</div><div class="uct-opts">';
      for (var j = 0; j < 5; j++) {
        html += '<button data-act="uctPick" data-i="' + i + '" data-v="' + j + '"' +
          (Number(u.a[i]) === j ? ' class="on"' : '') + '>' + UCT_OPTS[j] + '</button>';
      }
      html += '</div></div>';
    }
    html += '<div class="field"><label>评估日期</label>' +
      '<input type="date" id="u-date" value="' + esc(u.date) + '"></div>';
    html += '<div class="form-actions"><button class="btn" data-act="uctSave">保存评估</button></div>';
    openSheet(html);
  }

  function saveUct() {
    var u = draft.uct;
    if (!u) return;
    var dateInput = el('u-date');
    if (dateInput && dateInput.value) u.date = dateInput.value;
    for (var i = 0; i < 4; i++) {
      if (typeof u.a[i] !== 'number') { toast('请完成全部 4 个问题'); return; }
    }
    if (!u.id) u.id = uid();
    if (!data.uctLogs) data.uctLogs = [];
    var idx = -1;
    for (var k = 0; k < data.uctLogs.length; k++) {
      if (data.uctLogs[k].id === u.id) idx = k;
    }
    if (idx >= 0) data.uctLogs[idx] = u; else data.uctLogs.push(u);
    save();
    closeSheet();
    renderStats();
    if (state.tab === 'visit') renderVisit();
    var copy = JSON.parse(JSON.stringify(u));
    setTimeout(function () { showUctResult(copy); }, 90);
  }

  function showUctResult(u) {
    var s = uctScore(u);
    var good = s >= 12;
    var html = sheetHeader('评估结果');
    html += '<div style="text-align:center;padding:4px 0 18px">' +
      '<div style="font-size:46px;font-weight:700;letter-spacing:-.03em;line-height:1">' + s +
      '<span style="font-size:16px;color:#93A2B0;font-weight:500">/16</span></div>' +
      '<div style="margin-top:12px"><span class="sev s' + (good ? 1 : 2) + '"><i></i>' + uctGrade(s) + '</span></div>' +
      '</div>';
    html += '<div class="card tight" style="box-shadow:none;background:#F7F9FA;margin-bottom:14px">' +
      '<div class="tiny" style="line-height:1.7">' +
      (good ? '近 4 周控制情况较好，继续按医嘱用药并保持记录。' : '建议下次复诊时把这份结果给医生看，讨论是否需要调整治疗方案。') +
      '</div></div>';
    html += '<div class="form-actions">' +
      '<button class="btn ghost" data-act="closeSheet">知道了</button>' +
      '<button class="btn" data-act="visitOpen">查看就诊摘要</button></div>';
    openSheet(html);
  }

  function maybePromptUct(retry) {
    if (!data.attacks.length) return;
    if (state.sheetOpen) {
      if ((retry || 0) < 30) {
        setTimeout(function () { maybePromptUct((retry || 0) + 1); }, 800);
      }
      return;
    }
    if (uctThisMonth()) return;
    var month = today().slice(0, 7);
    if (data.settings.uctPrompt === month) return;
    data.settings.uctPrompt = month;
    save();
    openSheet(sheetHeader('本月控制评估') +
      '<div class="tiny" style="line-height:1.7;margin-bottom:14px">花 1 分钟做 4 道题，可以更清楚地看到近 4 周的控制情况，复诊时也方便给医生看。</div>' +
      '<div class="form-actions">' +
      '<button class="btn ghost" data-act="closeSheet">以后再说</button>' +
      '<button class="btn" data-act="uctNew">现在评估</button></div>');
  }

  /* ================= DLQI / AECT 通用量表 ================= */
  var DLQI_STD_OPTS = [['没有', 0], ['有一点', 1], ['比较大', 2], ['非常大', 3]];
  var DLQI_NA_OPTS = DLQI_STD_OPTS.concat([['不适用', 0]]);
  var SCALE_DEFS = {
    dlqi: {
      title: '皮肤病生活质量指数（DLQI）', logKey: 'dlqiLogs', max: 30,
      description: '10 个问题，回忆近 7 天皮肤症状对生活的影响',
      intro: '请回忆过去 7 天，选择最符合的一项。每题 0-3 分，总分越高表示影响越大。',
      disclaimer: 'DLQI 是生活质量自评工具，不构成诊断；不适用项按 0 分计。',
      items: [
        '过去 7 天内，您的皮肤有多痒、酸痛、疼痛或刺痛？',
        '过去 7 天内，您因皮肤问题感到有多尴尬或不自在？',
        '过去 7 天内，皮肤问题对购物、做家务或园艺的影响有多大？',
        '过去 7 天内，皮肤问题对您选择衣服的影响有多大？',
        '过去 7 天内，皮肤问题对社交或休闲活动的影响有多大？',
        '过去 7 天内，皮肤问题对运动的影响有多大？',
        '过去 7 天内，皮肤问题对工作或学习的影响有多大？',
        '过去 7 天内，皮肤问题对与伴侣、亲密朋友或亲属关系的影响有多大？',
        '过去 7 天内，皮肤问题对性生活的影响有多大？',
        '过去 7 天内，治疗或护理皮肤带来的困扰有多大？'
      ],
      options: null
    },
    aect: {
      title: '血管性水肿控制测试（AECT）', logKey: 'aectLogs', max: 16,
      description: '4 个问题，回忆近 4 周血管性水肿的控制情况',
      intro: '请回忆过去 4 周，选择最符合的一项。每题 0-4 分，总分越高表示控制越好。',
      disclaimer: 'AECT 是血管性水肿自评工具，不构成诊断；10 分及以上提示控制良好。',
      items: [
        '过去 4 周内，您的血管性水肿发作有多频繁？',
        '过去 4 周内，血管性水肿对您生活质量的影响有多大？',
        '过去 4 周内，发作的不可预测性让您有多困扰？',
        '过去 4 周内，您认为治疗对血管性水肿的控制程度如何？'
      ],
      options: null
    }
  };
  SCALE_DEFS.dlqi.options = [
    DLQI_STD_OPTS, DLQI_STD_OPTS, DLQI_STD_OPTS, DLQI_STD_OPTS, DLQI_STD_OPTS,
    DLQI_STD_OPTS,
    [['无法工作学习', 3], ['影响很大', 2], ['有一点', 1], ['没有', 0], ['不适用', 0]],
    DLQI_NA_OPTS, DLQI_NA_OPTS, DLQI_STD_OPTS
  ];
  SCALE_DEFS.aect.options = [
    [['每天都有', 0], ['每周多次', 1], ['每周约 1 次', 2], ['少于每周 1 次', 3], ['没有发作', 4]],
    [['极大', 0], ['较大', 1], ['中等', 2], ['轻微', 3], ['没有', 4]],
    [['非常困扰', 0], ['比较困扰', 1], ['有些困扰', 2], ['很少困扰', 3], ['完全不困扰', 4]],
    [['完全未控制', 0], ['控制较少', 1], ['部分控制', 2], ['控制较好', 3], ['完全控制', 4]]
  ];

  function scaleList(type) {
    var def = SCALE_DEFS[type];
    return (data[def.logKey] || []).slice().sort(function (a, b) {
      if (a.date === b.date) return (a.createdAt || 0) < (b.createdAt || 0) ? 1 : -1;
      return a.date < b.date ? 1 : -1;
    });
  }

  function latestScale(type, dates) {
    var list = scaleList(type);
    for (var i = 0; i < list.length; i++) {
      if (!dates || dates.indexOf(list[i].date) >= 0) return list[i];
    }
    return null;
  }

  function scaleScore(rec) {
    var sum = 0;
    (rec.a || []).forEach(function (v) { sum += Number(v) || 0; });
    return sum;
  }

  function scaleGrade(type, score) {
    if (type === 'aect') return score >= 10 ? '控制良好' : '控制欠佳';
    if (score <= 1) return '无影响';
    if (score <= 5) return '轻度影响';
    if (score <= 10) return '中度影响';
    if (score <= 20) return '非常明显';
    return '极大影响';
  }

  function renderScaleCard(type) {
    var def = SCALE_DEFS[type];
    var list = scaleList(type);
    var latest = list.length ? list[0] : null;
    var html = '<div class="card scale-card"><div class="card-h"><div class="card-t"><span class="dot"></span>' +
      def.title + '</div><button class="link-btn" data-act="scaleNew" data-type="' + type + '">开始评估</button></div>';
    if (!latest) {
      html += '<div class="empty" style="padding:10px 0 12px"><b>还没有评估记录</b>' + def.description + '</div>';
    } else {
      var score = scaleScore(latest);
      var good = type === 'aect' ? score >= 10 : score <= 1;
      html += '<div class="uct-row"><div class="uct-num">' + score + '<small>/' + def.max + '</small></div>' +
        '<div style="flex:1"><span class="sev s' + (good ? 1 : 2) + '"><i></i>' + scaleGrade(type, score) + '</span>' +
        '<div class="tiny" style="margin-top:7px">评估于 ' + fmtDateCN(latest.date) + '</div></div></div>' +
        '<div class="scale-history">' + list.slice(0, 3).map(function (rec) {
          return '<div class="vs-row"><span class="vs-k">' + rec.date + '</span><span class="vs-v">' +
            scaleScore(rec) + '/' + def.max + ' · ' + scaleGrade(type, scaleScore(rec)) + '</span></div>';
        }).join('') + '</div>';
    }
    html += '<button class="btn soft block sm" style="margin-top:10px" data-act="scaleNew" data-type="' + type + '">' +
      (latest ? '重新评估' : '开始评估') + '</button>' +
      '<div class="tiny" style="margin-top:10px;line-height:1.6">' + def.disclaimer + '</div></div>';
    return html;
  }

  function openScaleForm(type) {
    if (!SCALE_DEFS[type]) return;
    var count = SCALE_DEFS[type].items.length;
    var answers = [], picks = [];
    for (var i = 0; i < count; i++) { answers.push(null); picks.push(null); }
    draft.scale = { type: type, date: today(), a: answers, picks: picks };
    renderScaleForm();
  }

  function syncScaleFields() {
    if (draft.scale && el('scale-date')) draft.scale.date = el('scale-date').value;
  }

  function renderScaleForm() {
    var rec = draft.scale;
    if (!rec) return;
    var def = SCALE_DEFS[rec.type];
    var html = sheetHeader(def.title) +
      '<div class="tiny" style="margin:-4px 0 16px;line-height:1.6">' + def.intro + '</div>';
    def.items.forEach(function (question, i) {
      html += '<div class="uct-q"><div class="uct-q-t"><span class="qn">' + (i + 1) + '.</span> ' +
        question + '</div><div class="uct-opts scale-opts">';
      def.options[i].forEach(function (option, oi) {
        html += '<button data-act="scalePick" data-i="' + i + '" data-o="' + oi + '"' +
          (rec.picks[i] === oi ? ' class="on"' : '') + '>' + option[0] +
          '<span class="option-score">' + option[1] + '</span></button>';
      });
      html += '</div></div>';
    });
    html += '<div class="field"><label>评估日期</label><input type="date" id="scale-date" value="' +
      esc(rec.date) + '"></div><div class="tiny" style="margin-bottom:12px">' + def.disclaimer + '</div>' +
      '<button class="btn block" data-act="scaleSave">保存评估</button>';
    openSheet(html);
  }

  function saveScale() {
    syncScaleFields();
    var rec = draft.scale;
    if (!rec) return;
    var def = SCALE_DEFS[rec.type];
    if (!rec.date) { toast('请选择日期'); return; }
    for (var i = 0; i < def.items.length; i++) {
      if (typeof rec.a[i] !== 'number') { toast('请完成全部问题'); return; }
    }
    var saved = {
      id: uid(), date: rec.date, a: rec.a.slice(), score: scaleScore(rec), createdAt: Date.now()
    };
    data[def.logKey].push(saved);
    save();
    closeSheet();
    renderStats();
    if (state.tab === 'visit') renderVisit();
    toast('评估已保存');
  }

  /* ================= 就诊摘要 ================= */
  function visitDates(range) {
    if (range === 'since' && data.settings.lastVisit) {
      var days = diffDays(data.settings.lastVisit, today());
      return lastNDays(days > 0 ? days + 1 : 1);
    }
    if (range === '3m') return lastNDays(90);
    return lastNDays(28);
  }

  function visitStats(dates) {
    var st = periodStats(dates);
    st.uas7Info = uas7Summary(lastNDays(7));
    st.uas7 = st.uas7Info.sum;
    return st;
  }

  function uas7Display(info) {
    if (info.complete) return info.sum + '/42';
    return '不完整 ' + info.recordedDays + '/' + info.totalDays + '（缺日不计为 0）';
  }

  function countTagsIn(field, dates) {
    var m = {};
    data.attacks.forEach(function (a) {
      if (dates.indexOf(a.date) < 0) return;
      (a[field] || []).forEach(function (t) { m[t] = (m[t] || 0) + 1; });
    });
    return m;
  }

  function medSummary(dates) {
    var m = {};
    data.medLogs.forEach(function (x) {
      if (dates.indexOf(x.date) < 0) return;
      var k = x.name + (x.dose ? ' ' + x.dose : '');
      m[k] = (m[k] || 0) + 1;
    });
    return m;
  }

  function photosIn(dates) {
    var out = [];
    data.attacks.forEach(function (a) {
      if (dates.indexOf(a.date) < 0) return;
      (a.photos || []).forEach(function (p) {
        if (out.length < 6) out.push({ p: p, date: a.date });
      });
    });
    return out;
  }

  function sortedKeys(map, limit) {
    return Object.keys(map).sort(function (a, b) { return map[b] - map[a]; }).slice(0, limit);
  }

  function rankList(map) {
    var keys = sortedKeys(map, 6);
    if (!keys.length) return '<div class="empty" style="padding:8px 0 4px">本区间暂无数据</div>';
    var max = map[keys[0]] || 1;
    var rows = '';
    keys.forEach(function (k) {
      rows += '<div class="rank-row"><span class="nm">' + esc(k) + '</span>' +
        '<span class="rank-bar"><i style="width:' + Math.round(map[k] / max * 100) + '%"></i></span>' +
        '<span class="num">' + map[k] + '</span></div>';
    });
    return '<div class="rank">' + rows + '</div>';
  }

  function openVisit() {
    closeSheet();
    setTimeout(function () {
      renderVisit();
      switchTab('visit');
    }, 60);
  }

  function renderVisit() {
    var range = state.visitRange || (data.settings.lastVisit ? 'since' : '4w');
    state.visitRange = range;
    var dates = visitDates(range);
    var st = visitStats(dates);
    var uct = latestUctIn(dates);
    var dlqi = latestScale('dlqi', dates);
    var aect = latestScale('aect', dates);
    var aes = aeList(dates);
    var latestAe = aes.length ? aes[0] : null;
    var trigMap = countTagsIn('triggers', dates);
    var medMap = medSummary(dates);
    var photos = photosIn(dates);
    var lastVisit = data.settings.lastVisit;

    var html = '<div class="visit-head"><button class="link-btn" data-act="visitBack">‹ 返回统计</button>' +
      '<span class="tiny" style="margin-left:auto">供就诊沟通使用</span></div>';

    html += '<div class="seg">' +
      '<button data-act="visitRange" data-v="since"' + (range === 'since' ? ' class="on"' : '') + '>上次就诊以来</button>' +
      '<button data-act="visitRange" data-v="4w"' + (range === '4w' ? ' class="on"' : '') + '>近 4 周</button>' +
      '<button data-act="visitRange" data-v="3m"' + (range === '3m' ? ' class="on"' : '') + '>近 3 个月</button></div>';

    html += '<div class="card">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>统计区间</div>' +
      '<span class="tiny">' + dates[0] + ' 至 ' + dates[dates.length - 1] +
      '（' + dates.length + ' 天）</span></div>' +
      '<div class="vs-row"><span class="vs-k">上次就诊</span><span class="vs-v">' +
      (lastVisit ? lastVisit : '未记录') + '</span></div>' +
      '<button class="btn ghost block sm" style="margin-top:12px" data-act="visitMarkToday">把今天标记为就诊日</button>' +
      '</div>';

    html += '<div class="stat-grid">' +
      '<div class="stat"><b>' + st.attackDays + '<i>/' + st.days + '天</i></b><span>发作天数</span></div>' +
      '<div class="stat"><b>' + (st.sum ? st.avg.toFixed(1) : '—') + '</b><span>日均 UAS /6</span></div>' +
      '<div class="stat"><b>' + uas7Display(st.uas7Info) + '</b><span>UAS7（近 7 天）</span></div>' +
      '<div class="stat"><b>' + (st.worst || '—') + '</b><span>最重一天 /6</span></div>' +
      '</div>';

    html += '<div class="card"><div class="card-h"><div class="card-t"><span class="dot"></span>血管性水肿</div>' +
      '<span class="tiny">' + aes.length + ' 次</span></div>';
    if (latestAe) {
      html += '<div class="vs-row"><span class="vs-k">最近一次</span><span class="vs-v">' +
        latestAe.date + ' ' + (latestAe.time || '') + '</span></div>' +
        '<div class="vs-row"><span class="vs-k">部位与严重度</span><span class="vs-v">' +
        esc((latestAe.sites || []).join('、')) + ' · ' + esc(latestAe.severity || '') + '</span></div>' +
        (aeHasAirwayRisk(latestAe) ? aeEmergencyHtml() : '');
    } else {
      html += '<div class="empty" style="padding:8px 0 4px">本区间暂无血管性水肿记录</div>';
    }
    html += '</div>';

    html += '<div class="card">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>控制评估</div>' +
      '<span class="tiny">UCT</span></div>';
    if (uct) {
      var us = uctScore(uct);
      html += '<div class="uct-row"><div class="uct-num">' + us + '<small>/16</small></div>' +
        '<div style="flex:1"><span class="sev s' + (us >= 12 ? 1 : 2) + '"><i></i>' + uctGrade(us) + '</span>' +
        '<div class="tiny" style="margin-top:7px">评估于 ' + fmtDateCN(uct.date) + '</div></div></div>';
    } else {
      html += '<div class="empty" style="padding:8px 0 10px">本区间还没有 UCT 评估</div>' +
        '<button class="btn soft block sm" data-act="uctNew">现在评估</button>';
    }
    html += '<div class="vs-row"><span class="vs-k">DLQI</span><span class="vs-v">' +
      (dlqi ? scaleScore(dlqi) + '/30 · ' + scaleGrade('dlqi', scaleScore(dlqi)) + ' · ' + dlqi.date : '本区间未评估') + '</span></div>' +
      '<div class="vs-row"><span class="vs-k">AECT</span><span class="vs-v">' +
      (aect ? scaleScore(aect) + '/16 · ' + scaleGrade('aect', scaleScore(aect)) + ' · ' + aect.date : '本区间未评估') + '</span></div>';
    html += '</div>';

    html += '<div class="card"><div class="card-h"><div class="card-t"><span class="dot"></span>评分趋势</div>' +
      '<span class="tiny">每日 UAS /6</span></div>' + periodChart(dates) + '</div>';

    html += '<div class="card"><div class="card-h"><div class="card-t"><span class="dot"></span>可疑诱因</div>' +
      '<span class="tiny">出现次数</span></div>' + rankList(trigMap) + '</div>';

    var medKeys = sortedKeys(medMap, 6);
    html += '<div class="card"><div class="card-h"><div class="card-t"><span class="dot"></span>用药情况</div>' +
      '<span class="tiny">服药 ' + st.meds + ' 次</span></div>';
    if (medKeys.length) {
      medKeys.forEach(function (k) {
        html += '<div class="vs-row"><span class="vs-k">' + esc(k) + '</span>' +
          '<span class="vs-v">×' + medMap[k] + ' 次</span></div>';
      });
    } else {
      html += '<div class="empty" style="padding:8px 0 4px">本区间暂无服药记录</div>';
    }
    html += '</div>';

    var bios = data.bioLogs.filter(function (b) { return dates.indexOf(b.date) >= 0; })
      .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    html += '<div class="card"><div class="card-h"><div class="card-t"><span class="dot"></span>生物制剂注射</div>' +
      '<span class="tiny">' + bios.length + ' 次</span></div>';
    if (bios.length) {
      bios.forEach(function (b) {
        html += '<div class="vs-row"><span class="vs-k">' + b.date + '</span>' +
          '<span class="vs-v">' + esc(b.name + (b.dose ? ' ' + b.dose : '')) + '</span></div>';
      });
    } else {
      html += '<div class="empty" style="padding:8px 0 4px">本区间暂无注射记录</div>';
    }
    html += '</div>';

    if (photos.length) {
      html += '<div class="card"><div class="card-h"><div class="card-t"><span class="dot"></span>照片</div>' +
        '<span class="tiny">共 ' + photos.length + ' 张</span></div><div class="rec-photos">';
      photos.forEach(function (p) {
        html += '<img src="' + photoSrc(p.p, 200) + '" alt="">';
      });
      html += '</div></div>';
    }

    html += '<div class="card">' +
      '<div class="tiny" style="line-height:1.7">本摘要由本人日常记录整理，仅用于就诊沟通，不作为诊断依据。</div>' +
      '<button class="btn block" style="margin-top:12px" data-act="exportVisitPdf">' +
      icon('download') + '导出 PDF（含趋势图）</button>' +
      '<button class="btn soft block sm" style="margin-top:8px" data-act="exportVisitPng">' +
      icon('download') + '导出图片（发给医生）</button>' +
      '<button class="btn ghost block sm" style="margin-top:8px" data-act="exportVisitTxt">导出文字报告</button>' +
      '</div>';

    el('view-visit').innerHTML = html;
  }

  function visitLines(dates) {
    var st = visitStats(dates);
    var uct = latestUctIn(dates);
    var dlqi = latestScale('dlqi', dates);
    var aect = latestScale('aect', dates);
    var aes = aeList(dates);
    var latestAe = aes.length ? aes[0] : null;
    var trigMap = countTagsIn('triggers', dates);
    var medMap = medSummary(dates);
    var lines = [];
    lines.push('荨情记 · 就诊摘要');
    lines.push('统计区间：' + dates[0] + ' 至 ' + dates[dates.length - 1] + '（' + dates.length + ' 天）');
    lines.push('上次就诊：' + (data.settings.lastVisit || '未记录'));
    lines.push('');
    lines.push('发作天数：' + st.attackDays + ' 天');
    lines.push('UAS 累计：' + st.sum + ' 分，日均 ' + st.avg.toFixed(1) + ' 分（0-6）');
    lines.push('UAS7（近 7 天）：' + uas7Display(st.uas7Info));
    lines.push('最重一天：' + (st.worstDate ? fmtDateCN(st.worstDate) + ' ' + st.worst + '/6' : '无'));
    lines.push('服药次数：' + st.meds + ' 次');
    lines.push('生物制剂注射：' + st.bios + ' 次');
    if (uct) {
      var us = uctScore(uct);
      lines.push('UCT 控制评估：' + us + '/16（' + uctGrade(us) + '，' + uct.date + '）');
    } else {
      lines.push('UCT 控制评估：未评估');
    }
    lines.push(dlqi ? 'DLQI 生活质量评估：' + scaleScore(dlqi) + '/30（' +
      scaleGrade('dlqi', scaleScore(dlqi)) + '，' + dlqi.date + '）' : 'DLQI 生活质量评估：未评估');
    lines.push(aect ? 'AECT 控制评估：' + scaleScore(aect) + '/16（' +
      scaleGrade('aect', scaleScore(aect)) + '，' + aect.date + '）' : 'AECT 控制评估：未评估');
    lines.push('血管性水肿：' + aes.length + ' 次');
    if (latestAe) {
      lines.push('最近一次血管性水肿：' + latestAe.date + ' ' + (latestAe.time || '') +
        '（' + (latestAe.sites || []).join('、') + '，' + (latestAe.severity || '') + '）');
    }
    lines.push('');
    lines.push('【可疑诱因】');
    var tks = sortedKeys(trigMap, 6);
    if (tks.length) tks.forEach(function (k) { lines.push(k + '：' + trigMap[k] + ' 次'); });
    else lines.push('（本区间暂无记录）');
    lines.push('');
    lines.push('【用药情况】');
    var mks = sortedKeys(medMap, 8);
    if (mks.length) mks.forEach(function (k) { lines.push(k + '：' + medMap[k] + ' 次'); });
    else lines.push('（本区间暂无记录）');
    lines.push('');
    lines.push('【生物制剂】');
    var bios = data.bioLogs.filter(function (b) { return dates.indexOf(b.date) >= 0; })
      .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    if (bios.length) {
      bios.forEach(function (b) {
        lines.push(b.date + '  ' + b.name + (b.dose ? ' ' + b.dose : ''));
      });
    } else {
      lines.push('（本区间暂无记录）');
    }
    lines.push('');
    lines.push('计分说明：当日多次记录取最高分；UAS7 缺日不计为 0，未满 7 天标记为不完整。');
    var hasAirwayRisk = aes.some(aeHasAirwayRisk) || data.attacks.some(function (a) {
      return dates.indexOf(a.date) >= 0 && (a.symptoms || []).indexOf('胸闷气短') >= 0;
    });
    if (hasAirwayRisk) {
      lines.push('');
      lines.push('【急诊提示】');
      lines.push(emergencyNotice());
    }
    lines.push('说明：本摘要由本人记录整理，仅用于就诊沟通，不作为诊断依据。');
    return lines;
  }

  function exportVisitTxt() {
    var dates = visitDates(state.visitRange || (data.settings.lastVisit ? 'since' : '4w'));
    var name = '荨情记_就诊摘要_' + today() + '.txt';
    var content = visitLines(dates).join('\r\n');
    if (window.I18N) {
      name = I18N.fileName(name);
      content = I18N.exportText(content);
    }
    var res = A('exportFile', name, 'text/plain', content);
    toast(res ? '已导出到 ' + res : '导出失败');
  }

  function rrect(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function exportVisitPng(format) {
    format = format === 'pdf' ? 'pdf' : 'png';
    var range = state.visitRange || (data.settings.lastVisit ? 'since' : '4w');
    var dates = visitDates(range);
    if (format === 'pdf') {
      if (!hasAndroid) { toast('浏览器预览不生成 PDF，请在手机上导出'); return; }
      var body = visitLines(dates).join('\n');
      var title = '荨情记 · 就诊摘要';
      var pdfName = '荨情记_就诊摘要_' + today() + '.pdf';
      if (window.I18N) {
        pdfName = I18N.fileName(pdfName);
        body = I18N.exportText(body);
        title = I18N.t(title) || title;
      }
      var chart = [];
      dates.slice(-14).forEach(function (day) {
        var v = dayUAS(day);
        chart.push([day.slice(5), v == null ? -1 : v]);
      });
      var res = A('exportTextPdf', pdfName, title, body, JSON.stringify(chart));
      toast(res ? '已导出到 ' + res : '导出失败');
      return;
    }
    var st = visitStats(dates);
    var uct = latestUctIn(dates);
    var dlqi = latestScale('dlqi', dates);
    var aect = latestScale('aect', dates);
    var aes = aeList(dates);
    var latestAe = aes.length ? aes[0] : null;
    var trigMap = countTagsIn('triggers', dates);
    var medMap = medSummary(dates);
    var trig = sortedKeys(trigMap, 5);
    var meds = sortedKeys(medMap, 5);
    var photos = photosIn(dates).slice(0, 3);
    var isEn = !!(window.I18N && I18N.lang === 'en');

    var W = 750, PAD = 44;
    var nTrig = Math.max(trig.length, 1), nMed = Math.max(meds.length, 1);
    var H = 150 + 24 + 5 * 96 + 70 + 34 + 40 + 190 + 46 +
      (28 + nTrig * 48) + 40 + (28 + nMed * 48) + (photos.length ? 40 + 226 : 0) + 118;

    var cv = document.createElement('canvas');
    cv.width = W * 2;
    cv.height = H * 2;
    var g = cv.getContext('2d');
    g.scale(2, 2);
    g.fillStyle = '#F5F9F8';
    g.fillRect(0, 0, W, H);
    g.fillStyle = '#2FA79E';
    g.fillRect(0, 0, W, 132);

    function font(size, weight) {
      g.font = (weight || 400) + ' ' + size + 'px "PingFang SC","Microsoft YaHei",sans-serif';
    }
    function txt(s, x, yy, size, color, weight) {
      font(size, weight);
      g.fillStyle = color || '#17232E';
      g.textBaseline = 'top';
      g.fillText(s, x, yy);
    }
    function T(s) {
      if (!isEn) return s;
      var v = I18N.t(s);
      return v === null || v === undefined ? s : v;
    }
    function unit(n) {
      return n + (isEn ? '' : ' 次');
    }

    txt(T('荨情记 · 就诊摘要'), PAD, 34, 30, '#fff', 700);
    var rangeText = isEn
      ? (dates[0] + ' – ' + dates[dates.length - 1] + ' (' + dates.length + ' days)')
      : (dates[0] + ' 至 ' + dates[dates.length - 1] + '（' + dates.length + ' 天）');
    txt(rangeText, PAD, 80, 17, 'rgba(255,255,255,.88)');
    g.textAlign = 'right';
    txt(T('供就诊沟通使用'), W - PAD, 82, 15, 'rgba(255,255,255,.75)');
    g.textAlign = 'left';

    var metrics = [
      ['发作天数', st.attackDays + ' / ' + st.days + (isEn ? ' days' : ' 天')],
      ['日均 UAS', (st.sum ? st.avg.toFixed(1) : '0') + ' / 6'],
      ['UAS7（近 7 天）', st.uas7 + ' / 42'],
      ['最重一天', (st.worst || 0) + ' / 6'],
      ['服药次数', unit(st.meds)],
      ['生物制剂注射', unit(st.bios)],
      ['DLQI', dlqi ? scaleScore(dlqi) + ' / 30' : '—'],
      ['AECT', aect ? scaleScore(aect) + ' / 16' : '—'],
      ['血管性水肿', unit(aes.length)],
      ['最近一次血管性水肿', latestAe ? latestAe.date : '—']
    ];
    var y = 150;
    for (var i = 0; i < metrics.length; i++) {
      var col = i % 2, row = Math.floor(i / 2);
      var x = PAD + col * ((W - PAD * 2) / 2);
      var yy = y + row * 96;
      txt(T(metrics[i][0]), x, yy, 16, '#5D6E7E');
      txt(metrics[i][1], x, yy + 26, 27, '#17232E', 700);
    }

    y = 150 + 24 + 5 * 96;
    g.fillStyle = '#E5F6F3';
    rrect(g, PAD, y, W - PAD * 2, 70, 16);
    g.fill();
    txt(T('控制评估'), PAD + 22, y + 13, 15, '#5D6E7E');
    if (uct) {
      var us = uctScore(uct);
      txt(us + ' / 16', PAD + 22, y + 32, 22, us >= 12 ? '#3E9B6C' : '#D98A2B', 700);
      g.textAlign = 'right';
      txt(T(uctGrade(us)) + ' · ' + uct.date, W - PAD - 22, y + 26, 16, '#5D6E7E');
      g.textAlign = 'left';
    } else {
      txt(T('未评估'), PAD + 22, y + 32, 20, '#93A2B0', 600);
    }

    y += 70 + 40;
    txt(T('每日 UAS'), PAD, y, 17, '#17232E', 650);
    y += 34;

    var boxW = W - PAD * 2, boxH = 150;
    var n = dates.length;
    var gap = n > 40 ? 1 : 3;
    var bw = Math.max(1, (boxW - gap * (n - 1)) / n);
    for (var d = 0; d < n; d++) {
      var v = dayUAS(dates[d]);
      var h = Math.max(2, v / 6 * boxH);
      g.fillStyle = v === 0 ? '#DCE7E5' : '#2FA79E';
      g.fillRect(PAD + d * (bw + gap), y + boxH - h, bw, h);
    }
    g.fillStyle = '#E5EEEC';
    g.fillRect(PAD, y + boxH, boxW, 1);
    txt(dates[0].slice(5), PAD, y + boxH + 8, 13, '#93A2B0');
    g.textAlign = 'right';
    txt(dates[n - 1].slice(5), W - PAD, y + boxH + 8, 13, '#93A2B0');
    g.textAlign = 'left';

    y += boxH + 46;
    txt(T('可疑诱因'), PAD, y, 17, '#17232E', 650);
    y += 28;
    if (trig.length) {
      trig.forEach(function (k) {
        txt(T(k), PAD, y, 16, '#5D6E7E');
        g.textAlign = 'right';
        txt(unit(trigMap[k]), W - PAD, y, 16, '#17232E', 600);
        g.textAlign = 'left';
        y += 48;
      });
    } else {
      txt(T('本区间暂无数据'), PAD, y, 16, '#93A2B0');
      y += 48;
    }

    y += 40;
    txt(T('用药情况'), PAD, y, 17, '#17232E', 650);
    y += 28;
    if (meds.length) {
      meds.forEach(function (k) {
        txt(T(k), PAD, y, 16, '#5D6E7E');
        g.textAlign = 'right';
        txt(unit(medMap[k]), W - PAD, y, 16, '#17232E', 600);
        g.textAlign = 'left';
        y += 48;
      });
    } else {
      txt(T('本区间暂无服药记录'), PAD, y, 16, '#93A2B0');
      y += 48;
    }

    function finish() {
      var fy = H - 118;
      g.fillStyle = '#E5EEEC';
      g.fillRect(PAD, fy - 24, W - PAD * 2, 1);
      txt(T('本摘要由本人日常记录整理，仅用于就诊沟通，不作为诊断依据。'), PAD, fy, 14, '#93A2B0');
      var b64 = cv.toDataURL('image/png').split(',')[1];
      var name = '荨情记_就诊摘要_' + today() + '.png';
      if (window.I18N) name = I18N.fileName(name);
      var res = A('exportImage', name, b64);
      toast(res ? '已导出到 ' + res : '导出失败');
    }

    if (!photos.length) { finish(); return; }

    y += 40;
    txt(T('照片'), PAD, y, 17, '#17232E', 650);
    y += 34;
    var size = 190;
    var loaded = 0, total = photos.length;
    photos.forEach(function (p, idx) {
      var im = new Image();
      im.onload = function () {
        try { g.drawImage(im, PAD + idx * (size + 24), y, size, size); } catch (e) {}
        if (++loaded === total) finish();
      };
      im.onerror = function () { if (++loaded === total) finish(); };
      im.src = photoSrc(p.p, 400);
    });
  }

  function exportReport() {
    var range = state.reportRange || 'week';
    var dates = periodDates(range);
    var cur = periodStats(dates);
    var prevDates = prevPeriodDates(range).slice(0, dates.length);
    var prev = periodStats(prevDates);
    var isMonth = range === 'month';
    var lines = [];
    lines.push('荨情记 · ' + (isMonth ? '月度报告' : '本周报告'));
    lines.push('统计区间：' + dates[0] + ' 至 ' + dates[dates.length - 1] + '（' + cur.days + ' 天）');
    lines.push('');
    lines.push('发作天数：' + cur.attackDays + ' 天');
    lines.push('UAS 累计：' + cur.sum + ' 分，日均 ' + cur.avg.toFixed(1) + ' 分（0-6）');
    if (cur.worstDate) {
      lines.push('最重一天：' + fmtDateCN(cur.worstDate) + ' ' + cur.worst + '/6');
    }
    lines.push('服药次数：' + cur.meds + ' 次');
    lines.push('生物制剂注射：' + cur.bios + ' 次');
    lines.push('伴胃痛/烧心：' + cur.stomachDays + ' 天');
    var d = cur.attackDays - prev.attackDays;
    lines.push('与上期同期对比：发作天数 ' + (d > 0 ? '+' : '') + d + ' 天');
    var uct = latestUctIn(dates);
    if (uct) {
      var uctVal = uctScore(uct);
      lines.push('UCT 控制评估：' + uctVal + '/16（' + uctGrade(uctVal) + '，' + uct.date + '）');
    } else {
      lines.push('UCT 控制评估：未评估');
    }
    lines.push('');
    lines.push('【每日记录】');
    var hasDaily = false;
    dates.forEach(function (day) {
      var v = dayUAS(day);
      if (!v) return;
      hasDaily = true;
      var detail = data.attacks.filter(function (a) { return a.date === day; })
        .map(function (a) {
          return [(a.areas || []).join('、'), (a.triggers || []).join('、'),
            Number(a.stomach) ? '胃痛/烧心 ' + STOMACH_LABEL[Number(a.stomach)] : '', a.note]
            .filter(Boolean).join(' / ');
        }).filter(Boolean).join(' | ');
      lines.push(day + '  UAS ' + v + '/6' + (detail ? '  ' + detail : ''));
    });
    if (!hasDaily) lines.push('（本期无发作记录）');
    lines.push('');
    lines.push('【用药记录】');
    var medLines = data.medLogs.filter(function (m) { return dates.indexOf(m.date) >= 0; });
    if (medLines.length) {
      medLines.forEach(function (m) {
        lines.push(m.date + ' ' + (m.time || '') + '  ' + m.name +
          (m.dose ? ' ' + m.dose : '') + (m.effect ? '（' + m.effect + '）' : ''));
      });
    } else {
      lines.push('（本期无服药记录）');
    }

    lines.push('');
    lines.push('【饮食记录】');
    var foodRecs = (data.foodLogs || []).filter(function (f) { return dates.indexOf(f.date) >= 0; })
      .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    if (foodRecs.length) {
      foodRecs.forEach(function (f) {
        lines.push(f.date + '  ' + (f.foods || []).join('、'));
      });
    } else {
      lines.push('（本期未记录饮食）');
    }

    var name = '荨情记' + (isMonth ? '月度报告' : '周报') + '_' + today() + '.txt';
    var content = lines.join('\r\n');
    if (window.I18N) {
      name = I18N.fileName(name);
      content = I18N.exportText(content);
    }
    var res = A('exportFile', name, 'text/plain', content);
    toast(res ? '已导出到 ' + res : '导出失败');
  }

  function countTags(field) {
    var m = {};
    data.attacks.forEach(function (a) {
      (a[field] || []).forEach(function (t) { m[t] = (m[t] || 0) + 1; });
    });
    return m;
  }

  function countMeds() {
    var m = {};
    data.medLogs.forEach(function (x) { m[x.name] = (m[x.name] || 0) + 1; });
    return m;
  }

  function rankCard(title, map, order) {
    var keys = Object.keys(map);
    if (!keys.length) {
      return '<div class="card"><div class="card-h"><div class="card-t"><span class="dot"></span>' + title + '</div></div>' +
        '<div class="empty" style="padding:8px 0 4px">暂无数据</div></div>';
    }
    keys.sort(function (a, b) { return map[b] - map[a]; });
    if (order && order.length) {
      keys.sort(function (a, b) {
        if (map[b] !== map[a]) return map[b] - map[a];
        return order.indexOf(a) - order.indexOf(b);
      });
    }
    keys = keys.slice(0, 6);
    var max = map[keys[0]] || 1;
    var rows = '';
    keys.forEach(function (k) {
      rows += '<div class="rank-row"><span class="nm">' + esc(k) + '</span>' +
        '<span class="rank-bar"><i style="width:' + Math.round(map[k] / max * 100) + '%"></i></span>' +
        '<span class="num">' + map[k] + '</span></div>';
    });
    return '<div class="card"><div class="card-h"><div class="card-t"><span class="dot"></span>' + title + '</div></div>' +
      '<div class="rank">' + rows + '</div></div>';
  }

  /* ================= 个人记录内关联统计 ================= */
  function sleepCategory(value) {
    if (value === '' || value == null || !isFinite(Number(value))) return '';
    var hours = Number(value);
    if (hours < 6) return '少于 6 小时';
    if (hours <= 8) return '6-8 小时';
    return '多于 8 小时';
  }

  function factorOnDay(spec, attacks) {
    var present = false, known = spec.kind === 'trigger';
    attacks.forEach(function (a) {
      if (spec.kind === 'trigger') {
        if ((a.triggers || []).indexOf(spec.value) >= 0) present = true;
        return;
      }
      var value = '';
      if (spec.kind === 'sleepHours') value = sleepCategory(a.sleepHours);
      else value = a[spec.kind] || '';
      if (value !== '') known = true;
      if (value === spec.value) present = true;
    });
    return { present: present, known: known };
  }

  function averageScore(scores) {
    if (!scores.length) return 0;
    return scores.reduce(function (a, b) { return a + b; }, 0) / scores.length;
  }

  function associationRows() {
    var specs = TRIGGERS.map(function (v) { return { kind: 'trigger', value: v, label: v }; });
    WEATHERS.forEach(function (v) { specs.push({ kind: 'weather', value: v, label: '天气：' + v }); });
    ['少于 6 小时', '6-8 小时', '多于 8 小时'].forEach(function (v) {
      specs.push({ kind: 'sleepHours', value: v, label: '睡眠：' + v });
    });
    SLEEP_QUALITIES.forEach(function (v) {
      specs.push({ kind: 'sleepQuality', value: v, label: '睡眠质量：' + v });
    });
    MENSTRUAL_STATES.forEach(function (v) {
      specs.push({ kind: 'menstrual', value: v, label: '经期状态：' + v });
    });

    var days = {};
    data.attacks.forEach(function (a) {
      if (!a.date) return;
      if (!days[a.date]) days[a.date] = { attacks: [], uas: dayUAS(a.date) };
      days[a.date].attacks.push(a);
    });
    var rows = [];
    specs.forEach(function (spec) {
      var withFactor = [], withoutFactor = [];
      Object.keys(days).forEach(function (date) {
        var result = factorOnDay(spec, days[date].attacks);
        if (result.present) withFactor.push(days[date].uas);
        else if (result.known) withoutFactor.push(days[date].uas);
      });
      if (withFactor.length) {
        rows.push({
          label: spec.label, days: withFactor.length,
          average: averageScore(withFactor),
          compareDays: withoutFactor.length,
          compare: averageScore(withoutFactor)
        });
      }
    });
    return rows;
  }

  function associationCard() {
    var rows = associationRows();
    var html = '<div class="card"><div class="card-h"><div class="card-t"><span class="dot"></span>诱因与发作关联</div></div>';
    if (!rows.length) {
      html += '<div class="empty" style="padding:8px 0 4px">暂无可分析的已记录因素</div>';
    } else {
      html += '<div class="assoc-head"><span>因素</span><span>有记录与对比</span></div>';
      rows.forEach(function (row) {
        html += '<div class="assoc-row"><div class="assoc-name">' + esc(row.label) + '</div>' +
          '<div class="assoc-metrics"><span>有记录 ' + row.days + ' 天</span>' +
          '<span>平均 UAS ' + row.average.toFixed(1) + '</span>' +
          '<span>' + (row.compareDays ? '未出现该因素：平均 UAS ' + row.compare.toFixed(1) : '无对比记录') + '</span></div></div>';
      });
    }
    html += '<div class="tiny" style="margin-top:10px;line-height:1.7">仅为个人记录内共现，不代表因果；记录越少越不稳定。仅统计有记录日期，未填写因素不作为未出现，无记录日期不当作无症状。</div></div>';
    return html;
  }

  /* ================= 照片 ================= */
  var photoCache = {};
  var PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120"><rect width="120" height="120" fill="#EDF1F4"/><path d="M30 82l22-24 16 18 12-12 16 18z" fill="#D6DFE5"/><circle cx="45" cy="44" r="8" fill="#D6DFE5"/></svg>');

  function photoSrc(name, w) {
    if (!name) return PLACEHOLDER;
    var key = name + '@' + w;
    if (photoCache[key]) return photoCache[key];
    var src = '';
    try {
      src = A('photoData', name, w) || '';
    } catch (e) { src = ''; }
    if (!src) src = PLACEHOLDER;
    photoCache[key] = src;
    return src;
  }

  var photoPending = {};
  window.__onPhoto = function (cb, path, err) {
    var p = photoPending[cb];
    if (!p) return;
    delete photoPending[cb];
    if (err) { p.reject(err); return; }
    if (!path) { p.reject(''); return; }
    p.resolve(path);
  };

  function pickPhoto(camera) {
    return new Promise(function (resolve, reject) {
      var cb = 'cb' + Date.now() + Math.round(Math.random() * 1000);
      photoPending[cb] = { resolve: resolve, reject: reject };
      if (camera) A('takePhoto', cb);
      else A('pickPhoto', cb);
    });
  }

  /* ================= 底部弹层 ================= */
  function openSheet(html) {
    el('sheet').innerHTML = '<div class="sheet-grip"></div>' + html;
    el('scrim').classList.add('on');
    el('sheetWrap').classList.add('on');
    state.sheetOpen = true;
    state.sheetKind = '';
  }

  function closeSheet() {
    el('scrim').classList.remove('on');
    el('sheetWrap').classList.remove('on');
    state.sheetOpen = false;
    state.sheetKind = '';
    draft = {};
  }

  function sheetHeader(title) {
    return '<div class="sheet-h"><div class="sheet-t">' + title + '</div>' +
      '<button class="sheet-close" data-act="closeSheet">' + icon('close') + '</button></div>';
  }

  function toast(msg) {
    var t = el('toast');
    t.textContent = msg;
    t.classList.add('on');
    clearTimeout(t._tm);
    t._tm = setTimeout(function () { t.classList.remove('on'); }, 2200);
  }

  /* ================= 血管性水肿独立记录 ================= */
  function aeList(dates) {
    return (data.aeLogs || []).filter(function (rec) {
      return !dates || dates.indexOf(rec.date) >= 0;
    }).sort(function (a, b) {
      if (a.date === b.date) return (a.time || '') < (b.time || '') ? 1 : -1;
      return a.date < b.date ? 1 : -1;
    });
  }

  function aeHasAirwayRisk(rec) {
    return rec.severity === '紧急' || (rec.sites || []).some(function (site) {
      return site === '舌' || site === '喉头';
    });
  }

  function aeEmergencyHtml() {
    return '<div class="danger-note" role="alert"><b>气道警示</b><br>可能气道受累。' +
      esc(emergencyNotice()) + '</div>';
  }

  function renderAeCard() {
    var list = aeList();
    var html = '<div class="card ae-entry"><div class="card-h"><div class="card-t"><span class="dot"></span>血管性水肿</div>' +
      '<button class="btn sm danger" data-act="aeNew">记录水肿</button></div>' +
      '<div class="tiny" style="line-height:1.6;margin-bottom:8px">单独记录眼睑、口唇、舌、喉头等深部肿胀。' + esc(emergencyNotice()) + '</div>';
    if (!list.length) {
      html += '<div class="empty" style="padding:12px 0 6px">暂无血管性水肿记录</div>';
    } else {
      list.slice(0, 5).forEach(function (rec) {
        html += '<div class="item" data-act="aeEdit" data-id="' + rec.id + '">' +
          '<div class="item-ico danger">' + icon('list') + '</div><div class="item-body">' +
          '<div class="item-title">' + esc((rec.sites || []).join('、')) +
          '<span class="sev s' + (aeHasAirwayRisk(rec) ? 3 : rec.severity === '重度' ? 2 : 1) + '">' +
          esc(rec.severity || '未填写') + '</span></div>' +
          '<div class="item-sub">' + rec.date + ' ' + (rec.time || '') +
          (rec.durationHours !== '' && rec.durationHours != null ? ' · 持续 ' + rec.durationHours + ' 小时' : '') + '</div>' +
          (aeHasAirwayRisk(rec) ? '<div class="danger-text">' + esc(emergencyNotice()) + '</div>' : '') +
          '</div><span class="item-meta">编辑</span></div>';
      });
    }
    return html + '</div>';
  }

  function openAeForm(id) {
    var rec;
    if (id) {
      rec = (data.aeLogs || []).filter(function (x) { return x.id === id; })[0];
      if (!rec) return;
      rec = JSON.parse(JSON.stringify(rec));
    } else {
      rec = {
        id: '', date: today(), time: nowTime(), sites: [], severity: '轻度',
        durationHours: '', treatment: '', note: ''
      };
    }
    draft.ae = rec;
    renderAeForm();
  }

  function renderAeForm() {
    var rec = draft.ae;
    if (!rec) return;
    var html = sheetHeader(rec.id ? '编辑血管性水肿记录' : '记录血管性水肿');
    html += '<div class="field"><label>发生时间</label><div class="row-2">' +
      '<input type="date" id="ae-date" value="' + esc(rec.date) + '">' +
      '<input type="time" id="ae-time" value="' + esc(rec.time || '') + '"></div></div>';
    html += '<div class="field"><label>肿胀部位（可多选）</label><div class="chip-row">' +
      chips('sites', AE_AREAS, rec.sites) + '</div></div>';
    html += '<div class="field"><label>严重度</label><div class="chip-row">' +
      AE_SEVERITIES.map(function (severity) {
        return '<button class="chip' + (rec.severity === severity ? ' on' : '') +
          '" data-act="aeSeverity" data-v="' + severity + '">' + severity + '</button>';
      }).join('') + '</div></div>';
    if (aeHasAirwayRisk(rec)) html += aeEmergencyHtml();
    html += '<div class="field"><label>持续小时（选填）</label>' +
      '<input type="number" id="ae-duration" min="0" step="0.5" value="' + esc(rec.durationHours) + '"></div>' +
      '<div class="field"><label>处理 / 用药（选填）</label>' +
      '<input type="text" id="ae-treatment" placeholder="如：急诊处理、已用药物" value="' + esc(rec.treatment || '') + '"></div>' +
      '<div class="field"><label>备注（选填）</label><textarea id="ae-note" placeholder="症状变化、诱因或就医情况">' +
      esc(rec.note || '') + '</textarea></div>' +
      '<div class="form-actions">' + (rec.id ? '<button class="btn danger" data-act="aeDelete">删除</button>' : '') +
      '<button class="btn" data-act="aeSave">保存记录</button></div>';
    openSheet(html);
  }

  function syncAeFields() {
    var rec = draft.ae;
    if (!rec) return;
    if (el('ae-date')) rec.date = el('ae-date').value;
    if (el('ae-time')) rec.time = el('ae-time').value;
    if (el('ae-duration')) rec.durationHours = el('ae-duration').value;
    if (el('ae-treatment')) rec.treatment = el('ae-treatment').value;
    if (el('ae-note')) rec.note = el('ae-note').value;
  }

  function saveAe() {
    syncAeFields();
    var rec = draft.ae;
    if (!rec) return;
    if (!rec.date) { toast('请选择日期'); return; }
    if (!(rec.sites || []).length) { toast('请选择肿胀部位'); return; }
    if (rec.durationHours !== '') {
      rec.durationHours = Number(rec.durationHours);
      if (!isFinite(rec.durationHours) || rec.durationHours < 0) {
        toast('请输入有效的持续小时数');
        return;
      }
    }
    if (rec.id) {
      var idx = data.aeLogs.findIndex(function (x) { return x.id === rec.id; });
      if (idx >= 0) data.aeLogs[idx] = rec;
    } else {
      rec.id = uid();
      rec.createdAt = Date.now();
      data.aeLogs.push(rec);
    }
    save();
    closeSheet();
    renderRecords();
    renderVisit();
    toast('已保存');
  }

  function deleteAe() {
    var rec = draft.ae;
    if (!rec || !rec.id) return;
    confirmSheet('删除这条血管性水肿记录？', '删除后无法恢复。', function () {
      data.aeLogs = data.aeLogs.filter(function (x) { return x.id !== rec.id; });
      save();
      closeSheet();
      renderRecords();
      renderVisit();
      toast('已删除');
    });
  }

  /* ================= 发作记录表单 ================= */
  function openAttackForm(id) {
    var src;
    if (id) {
      src = data.attacks.filter(function (a) { return a.id === id; })[0];
      if (!src) return;
      src = JSON.parse(JSON.stringify(src));
    } else {
      src = {
        id: '',
        date: today(),
        time: nowTime(),
        wheals: 0,
        itch: 0,
        stomach: 0,
        areas: [],
        triggers: [],
        symptoms: [],
        medText: '',
        note: '',
        photos: [],
        weather: '',
        sleepHours: '',
        sleepQuality: '',
        menstrual: ''
      };
    }
    draft.attack = src;
    renderAttackForm();
  }

  function renderAttackForm() {
    var a = draft.attack;
    if (!a) return;
    var isEdit = !!a.id;

    var html = sheetHeader(isEdit ? '编辑发作记录' : '记录一次发作');

    html += '<div class="field"><label>发生时间</label><div class="row-2">' +
      '<input type="date" id="f-date" value="' + esc(a.date) + '">' +
      '<input type="time" id="f-time" value="' + esc(a.time || '') + '">' +
      '</div></div>';

    html += '<div class="field"><label>风团数量</label><div class="scale">' +
      scaleBtns('wheals', a.wheals) + '</div></div>';
    html += '<div class="field"><label>瘙痒程度</label><div class="scale">' +
      scaleBtns('itch', a.itch) + '</div></div>';
    html += '<div class="field"><label>胃痛 / 烧心</label><div class="scale">' +
      scaleBtns('stomach', a.stomach) + '</div></div>';

    html += '<div class="field"><label>发生部位（可多选）</label><div class="chip-row">' +
      chips('areas', AREAS, a.areas) + '</div></div>';

    html += '<div class="field"><label>可能诱因（可多选）</label><div class="chip-row">' +
      chips('triggers', TRIGGERS, a.triggers) + '</div></div>';

    html += '<div class="field"><label>伴随症状</label><div class="chip-row">' +
      chips('symptoms', SYMPTOMS, a.symptoms) + '</div>' +
      ((a.symptoms || []).length ? '<div class="tiny" style="color:#D25550;margin-top:8px">' + esc(emergencyNotice()) + '</div>' : '') +
      '</div>';

    html += '<div class="field"><label>可选关联因素</label>' +
      '<div class="row-2"><select id="f-weather" aria-label="天气"><option value="">天气：未填写</option>' +
      WEATHERS.map(function (v) { return '<option value="' + v + '"' + (a.weather === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') +
      '</select><select id="f-sleep-quality" aria-label="睡眠质量"><option value="">睡眠质量：未填写</option>' +
      SLEEP_QUALITIES.map(function (v) { return '<option value="' + v + '"' + (a.sleepQuality === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') +
      '</select></div><div class="row-2" style="margin-top:10px">' +
      '<input type="number" id="f-sleep-hours" min="0" max="24" step="0.5" placeholder="睡眠小时（选填）" value="' + esc(a.sleepHours == null ? '' : a.sleepHours) + '">' +
      '<select id="f-menstrual" aria-label="经期状态"><option value="">经期状态：未填写</option>' +
      MENSTRUAL_STATES.map(function (v) { return '<option value="' + v + '"' + (a.menstrual === v ? ' selected' : '') + '>' + v + '</option>'; }).join('') +
      '</select></div><div class="tiny" style="margin-top:7px">天气、睡眠与经期信息均为选填，用于个人记录内关联观察。</div></div>';

    html += '<div class="field"><label>当时的用药情况（选填）</label>' +
      '<input type="text" id="f-med" placeholder="如：已服西替利嗪 1 片" value="' + esc(a.medText || '') + '"></div>';

    html += '<div class="field"><label>备注（选填）</label>' +
      '<textarea id="f-note" placeholder="症状变化、持续时间、可疑食物等">' + esc(a.note || '') + '</textarea></div>';

    html += '<div class="field"><label>皮疹照片</label><div class="photo-grid" id="f-photos">' +
      photoGridHtml(a.photos) + '</div></div>';

    html += '<div class="form-actions">' +
      (isEdit ? '<button class="btn danger" data-act="attackDelete">删除</button>' : '') +
      '<button class="btn" data-act="attackSave">' + (isEdit ? '保存修改' : '保存记录') + '</button>' +
      '</div>';

    openSheet(html);
  }

  function scaleBtns(key, v) {
    var labels = key === 'wheals' ? WHEAL_LABEL : (key === 'stomach' ? STOMACH_LABEL : ITCH_LABEL);
    var out = '';
    for (var i = 0; i < 4; i++) {
      out += '<button data-act="formScale" data-key="' + key + '" data-v="' + i + '"' +
        (Number(v) === i ? ' class="on"' : '') + '><b>' + i + '</b><span>' +
        labels[i] + '</span></button>';
    }
    return out;
  }

  function chips(key, options, selected) {
    selected = selected || [];
    return options.map(function (o) {
      return '<button class="chip' + (selected.indexOf(o) >= 0 ? ' on' : '') +
        '" data-act="chipToggle" data-key="' + key + '" data-v="' + esc(o) + '">' + esc(o) + '</button>';
    }).join('');
  }

  function photoGridHtml(photos) {
    var out = '';
    (photos || []).forEach(function (n, i) {
      out += '<div class="ph"><img src="' + photoSrc(n, 200) + '" alt="">' +
        '<button class="del" data-act="photoDel" data-i="' + i + '">×</button></div>';
    });
    out += '<button class="photo-add" data-act="photoShot">' + icon('camera') + '拍照</button>' +
      '<button class="photo-add" data-act="photoPick">' + icon('image') + '相册</button>';
    return out;
  }

  function syncAttackFields() {
    var a = draft.attack;
    if (!a) return;
    var d = el('f-date'), t = el('f-time'), m = el('f-med'), n = el('f-note');
    var weather = el('f-weather'), sleepHours = el('f-sleep-hours');
    var sleepQuality = el('f-sleep-quality'), menstrual = el('f-menstrual');
    if (d) a.date = d.value;
    if (t) a.time = t.value;
    if (m) a.medText = m.value;
    if (n) a.note = n.value;
    if (weather) a.weather = weather.value;
    if (sleepHours) a.sleepHours = sleepHours.value;
    if (sleepQuality) a.sleepQuality = sleepQuality.value;
    if (menstrual) a.menstrual = menstrual.value;
  }

  function saveAttack() {
    syncAttackFields();
    var a = draft.attack;
    if (!a) return;
    if (!a.date) { toast('请选择日期'); return; }
    a.stomach = Number(a.stomach) || 0;
    if (a.id) {
      var idx = data.attacks.findIndex(function (x) { return x.id === a.id; });
      if (idx >= 0) data.attacks[idx] = a;
    } else {
      a.id = uid();
      a.createdAt = Date.now();
      data.attacks.push(a);
    }
    save();
    syncReminders();
    state.quick = null;
    closeSheet();
    renderAll();
    toast('已保存');
  }

  function deleteAttack() {
    var a = draft.attack;
    if (!a || !a.id) return;
    confirmSheet('删除这条记录？', '照片和记录将一并删除，无法恢复。', function () {
      var target = data.attacks.filter(function (x) { return x.id === a.id; })[0];
      if (target && target.photos && target.photos.length) {
        A('deletePhotos', JSON.stringify(target.photos));
      }
      data.attacks = data.attacks.filter(function (x) { return x.id !== a.id; });
      state.quick = null;
      save();
      syncReminders();
      closeSheet();
      renderAll();
      toast('已删除');
    });
  }

  function viewAttack(id) {
    var a = data.attacks.filter(function (x) { return x.id === id; })[0];
    if (!a) return;
    var html = sheetHeader(fmtDateCN(a.date) + ' ' + (a.time || ''));

    html += '<div style="margin-bottom:14px">' + sevPill(uas(a)) + '</div>';

    html += '<div class="kv"><span class="k">风团</span><span class="v">' +
      (Number(a.wheals) || 0) + ' 分 · ' + WHEAL_LABEL[Number(a.wheals) || 0] + '</span></div>';
    html += '<div class="kv"><span class="k">瘙痒</span><span class="v">' +
      (Number(a.itch) || 0) + ' 分 · ' + ITCH_LABEL[Number(a.itch) || 0] + '</span></div>';
    if (Number(a.stomach)) html += '<div class="kv"><span class="k">胃部</span><span class="v">' +
      (Number(a.stomach) || 0) + ' 分 · 胃痛/烧心 ' + STOMACH_LABEL[Number(a.stomach) || 0] + '</span></div>';
    if ((a.areas || []).length) html += '<div class="kv"><span class="k">部位</span><span class="v">' + esc(a.areas.join('、')) + '</span></div>';
    if ((a.triggers || []).length) html += '<div class="kv"><span class="k">诱因</span><span class="v">' + esc(a.triggers.join('、')) + '</span></div>';
    if ((a.symptoms || []).length) html += '<div class="kv"><span class="k">伴随</span><span class="v" style="color:#D25550">' + esc(a.symptoms.join('、')) + '</span></div>';
    if (a.medText) html += '<div class="kv"><span class="k">用药</span><span class="v">' + esc(a.medText) + '</span></div>';
    if (a.weather) html += '<div class="kv"><span class="k">天气</span><span class="v">' + esc(a.weather) + '</span></div>';
    if (a.sleepHours !== '' && a.sleepHours != null) html += '<div class="kv"><span class="k">睡眠</span><span class="v">' + esc(a.sleepHours) + ' 小时</span></div>';
    if (a.sleepQuality) html += '<div class="kv"><span class="k">睡眠质量</span><span class="v">' + esc(a.sleepQuality) + '</span></div>';
    if (a.menstrual) html += '<div class="kv"><span class="k">经期状态</span><span class="v">' + esc(a.menstrual) + '</span></div>';
    if (a.note) html += '<div class="kv"><span class="k">备注</span><span class="v">' + esc(a.note) + '</span></div>';

    if ((a.photos || []).length) {
      html += '<div class="detail-photos">' + a.photos.map(function (n) {
        return '<img src="' + photoSrc(n, 900) + '" alt="">';
      }).join('') + '</div>';
    }

    html += '<div class="form-actions" style="margin-top:16px">' +
      '<button class="btn ghost" data-act="attackEdit" data-id="' + a.id + '">编辑</button>' +
      '</div>';

    closeSheet();
    setTimeout(function () { openSheet(html); }, 60);
  }

  /* ================= 服药表单 ================= */
  function openMedForm(id) {
    var src;
    if (id) {
      src = data.medLogs.filter(function (m) { return m.id === id; })[0];
      if (!src) return;
      src = JSON.parse(JSON.stringify(src));
    } else {
      src = { id: '', name: '', dose: '', date: today(), time: nowTime(), effect: '', note: '', reminderId: '' };
    }
    draft.med = src;
    renderMedForm();
  }

  function renderMedForm() {
    var m = draft.med;
    if (!m) return;
    var html = sheetHeader(m.id ? '编辑服药记录' : '记录服药');

    html += '<div class="field"><label>药物名称</label>' +
      '<input type="text" id="m-name" placeholder="如：西替利嗪" value="' + esc(m.name) + '">' +
      '<div class="chip-row" style="margin-top:8px">' +
      MED_PRESETS.map(function (p) {
        return '<button class="chip' + (m.name === p ? ' on' : '') + '" data-act="medPreset" data-v="' + esc(p) + '">' + esc(p) + '</button>';
      }).join('') + '</div></div>';

    html += '<div class="field"><label>剂量</label>' +
      '<input type="text" id="m-dose" placeholder="如：10mg / 1片" value="' + esc(m.dose) + '"></div>';

    html += '<div class="field"><label>服用时间</label><div class="row-2">' +
      '<input type="date" id="m-date" value="' + esc(m.date) + '">' +
      '<input type="time" id="m-time" value="' + esc(m.time) + '"></div></div>';

    html += '<div class="field"><label>效果</label><div class="chip-row">' +
      EFFECTS.map(function (e) {
        return '<button class="chip' + (m.effect === e ? ' on' : '') + '" data-act="medEffect" data-v="' + esc(e) + '">' + esc(e) + '</button>';
      }).join('') + '</div></div>';

    html += '<div class="field"><label>备注（选填）</label>' +
      '<input type="text" id="m-note" placeholder="如：睡前服用" value="' + esc(m.note) + '"></div>';

    html += '<div class="form-actions">' +
      (m.id ? '<button class="btn danger" data-act="medDelete">删除</button>' : '') +
      '<button class="btn" data-act="medSave">保存</button></div>';

    openSheet(html);
  }

  function syncMedFields() {
    var m = draft.med;
    if (!m) return;
    if (el('m-name')) m.name = el('m-name').value;
    if (el('m-dose')) m.dose = el('m-dose').value;
    if (el('m-date')) m.date = el('m-date').value;
    if (el('m-time')) m.time = el('m-time').value;
    if (el('m-note')) m.note = el('m-note').value;
  }

  function saveMed() {
    syncMedFields();
    var m = draft.med;
    if (!m) return;
    if (!m.name) { toast('请填写药物名称'); return; }
    if (m.id) {
      var i = data.medLogs.findIndex(function (x) { return x.id === m.id; });
      if (i >= 0) data.medLogs[i] = m;
    } else {
      m.id = uid();
      m.createdAt = Date.now();
      data.medLogs.push(m);
    }
    save();
    closeSheet();
    renderAll();
    toast('已记录');
  }

  /* ================= 生物制剂表单 ================= */
  function openBioForm(id) {
    var src;
    if (id) {
      src = data.bioLogs.filter(function (b) { return b.id === id; })[0];
      if (!src) return;
      src = JSON.parse(JSON.stringify(src));
    } else {
      var last = latestBio();
      src = {
        id: '',
        name: last ? last.name : '奥马珠单抗',
        dose: last ? last.dose : '300mg',
        date: today(),
        site: '',
        nextDate: addDays(today(), 28),
        note: ''
      };
    }
    draft.bio = src;
    renderBioForm();
  }

  function renderBioForm() {
    var b = draft.bio;
    if (!b) return;
    var html = sheetHeader(b.id ? '编辑注射记录' : '记录生物制剂注射');

    html += '<div class="field"><label>药物</label>' +
      '<input type="text" id="b-name" value="' + esc(b.name) + '" placeholder="如：奥马珠单抗"></div>';
    html += '<div class="field"><label>剂量</label>' +
      '<input type="text" id="b-dose" value="' + esc(b.dose) + '" placeholder="如：300mg"></div>';
    html += '<div class="field"><label>注射日期</label>' +
      '<input type="date" id="b-date" value="' + esc(b.date) + '"></div>';
    html += '<div class="field"><label>注射部位（选填）</label>' +
      '<input type="text" id="b-site" value="' + esc(b.site) + '" placeholder="如：左上臂 / 腹部"></div>';
    html += '<div class="field"><label>下次注射日期</label>' +
      '<input type="date" id="b-next" value="' + esc(b.nextDate) + '">' +
      '<div class="tiny" style="margin-top:6px">默认按 28 天周期推算，可手动调整</div></div>';
    html += '<div class="field"><label>备注（选填）</label>' +
      '<input type="text" id="b-note" value="' + esc(b.note) + '"></div>';

    html += '<div class="form-actions">' +
      (b.id ? '<button class="btn danger" data-act="bioDelete">删除</button>' : '') +
      '<button class="btn" data-act="bioSave">保存</button></div>';

    openSheet(html);
  }

  function syncBioFields() {
    var b = draft.bio;
    if (!b) return;
    if (el('b-name')) b.name = el('b-name').value;
    if (el('b-dose')) b.dose = el('b-dose').value;
    if (el('b-date')) {
      var oldDate = b.date;
      b.date = el('b-date').value;
      if (el('b-next') && !el('b-next').dataset.touched) {
        b.nextDate = addDays(b.date, 28);
      }
      void oldDate;
    }
    if (el('b-site')) b.site = el('b-site').value;
    if (el('b-next')) b.nextDate = el('b-next').value;
    if (el('b-note')) b.note = el('b-note').value;
  }

  function saveBio() {
    syncBioFields();
    var b = draft.bio;
    if (!b) return;
    if (!b.name) { toast('请填写药物名称'); return; }
    if (!b.date) { toast('请选择注射日期'); return; }
    if (b.id) {
      var i = data.bioLogs.findIndex(function (x) { return x.id === b.id; });
      if (i >= 0) data.bioLogs[i] = b;
    } else {
      b.id = uid();
      b.createdAt = Date.now();
      data.bioLogs.push(b);
    }
    save();
    syncReminders();
    closeSheet();
    renderAll();
    toast('已记录，下次注射 ' + b.nextDate);
  }

  /* ================= 提醒表单 ================= */
  function openRemForm(id) {
    var src;
    if (id) {
      src = data.reminders.filter(function (r) { return r.id === id; })[0];
      if (!src) return;
      src = JSON.parse(JSON.stringify(src));
    } else {
      src = { id: '', label: '', times: ['08:00'], days: [], enabled: true, med: '' };
    }
    draft.rem = src;
    renderRemForm();
  }

  function renderRemForm() {
    var r = draft.rem;
    if (!r) return;
    var html = sheetHeader(r.id ? '编辑提醒' : '新增服药提醒');

    html += '<div class="field"><label>提醒名称</label>' +
      '<input type="text" id="r-label" placeholder="如：早上 西替利嗪 1片" value="' + esc(r.label) + '"></div>';

    html += '<div class="field"><label>提醒时间（可添加多个）</label>' +
      '<div id="r-times" style="margin-bottom:8px">' +
      (r.times || []).map(function (t, i) {
        return '<span class="time-pill">' + t + '<button data-act="remTimeDel" data-i="' + i + '">×</button></span>';
      }).join('') + '</div>' +
      '<div class="row-2"><input type="time" id="r-time-new" value="08:00">' +
      '<button class="btn ghost sm" data-act="remTimeAdd">添加时间</button></div></div>';

    html += '<div class="field"><label>重复</label><div class="chip-row" style="margin-bottom:8px">' +
      '<button class="chip' + (r.days.length === 0 ? ' on' : '') + '" data-act="remDays" data-v="all">每天</button>' +
      '<button class="chip' + (isWorkday(r.days) ? ' on' : '') + '" data-act="remDays" data-v="work">工作日</button>' +
      '</div><div class="chip-row">' +
      WEEK.map(function (w, i) {
        var d = i + 1;
        return '<button class="chip' + (r.days.indexOf(d) >= 0 ? ' on' : '') +
          '" data-act="remDay" data-v="' + d + '">周' + w + '</button>';
      }).join('') + '</div></div>';

    if (r.id) {
      html += '<div class="form-actions">' +
        '<button class="btn danger" data-act="remDelete">删除</button>' +
        '<button class="btn" data-act="remSave">保存</button></div>';
    } else {
      html += '<div class="form-actions"><button class="btn block" data-act="remSave">保存提醒</button></div>';
    }

    openSheet(html);
  }

  function isWorkday(days) {
    if (!days || days.length !== 5) return false;
    return [1, 2, 3, 4, 5].every(function (d) { return days.indexOf(d) >= 0; });
  }

  function syncRemFields() {
    var r = draft.rem;
    if (!r) return;
    if (el('r-label')) r.label = el('r-label').value;
  }

  function saveRem() {
    syncRemFields();
    var r = draft.rem;
    if (!r) return;
    if (!r.label) { toast('请填写提醒名称'); return; }
    if (!r.times || !r.times.length) { toast('请添加提醒时间'); return; }
    r.times.sort();
    if (r.id) {
      var i = data.reminders.findIndex(function (x) { return x.id === r.id; });
      if (i >= 0) data.reminders[i] = r;
    } else {
      r.id = uid();
      data.reminders.push(r);
    }
    save();
    syncReminders();
    closeSheet();
    renderAll();
    toast('提醒已保存');
    if (state.notif !== 'granted') {
      setTimeout(function () { A('requestNotifPermission'); }, 300);
    }
  }

  /* ================= 关于与版本更新 ================= */
  var UPDATE_API = 'https://api.github.com/repos/yindowsxp/urticaria-diary/releases/latest';
  var REPO_URL = 'https://github.com/yindowsxp/urticaria-diary';
  var RELEASES_URL = REPO_URL + '/releases/latest';
  var ISSUES_URL = REPO_URL + '/issues/new/choose';
  var DOCS_URL = 'https://yindowsxp.github.io/urticaria-diary/';

  function parseVersion(v) {
    if (v == null) return [0, 0, 0];
    var m = String(v).match(/(\d+)(?:\.(\d+))?(?:\.(\d+))?/);
    if (!m) return [0, 0, 0];
    return [Number(m[1]) || 0, Number(m[2]) || 0, Number(m[3]) || 0];
  }
  function compareVersions(a, b) {
    var x = parseVersion(a), y = parseVersion(b);
    for (var i = 0; i < 3; i++) {
      if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
    }
    return 0;
  }
  function shouldPromptUpdate(latestTag, current, dismissedTag) {
    if (!latestTag) return false;
    if (dismissedTag && String(latestTag) === String(dismissedTag)) return false;
    return compareVersions(latestTag, current) > 0;
  }
  function appVersionName() {
    try { var v = A('appVersion'); if (v) return String(v); } catch (e) {}
    return '1.12.0';
  }
  function dismissedUpdateTag() {
    try { return localStorage.getItem('urti_update_dismissed') || ''; } catch (e) { return ''; }
  }
  function markUpdateDismissed(tag) {
    try { localStorage.setItem('urti_update_dismissed', tag || ''); } catch (e) {}
  }
  function openExternal(url) {
    try { A('openUrl', url); } catch (e) {
      if (typeof window !== 'undefined' && window.open) window.open(url, '_blank');
    }
  }
  function plainReleaseNotes(body) {
    if (!body) return '';
    return String(body).replace(/<[^>]+>/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/^#{1,6}\s*/gm, '').replace(/^\s*[-*+]\s+/gm, '· ')
      .replace(/\r\n/g, '\n').trim();
  }
  function showUpdateSheet(info) {
    var notes = plainReleaseNotes(info.body);
    var html = sheetHeader('发现新版本 ' + (info.tag || '')) +
      '<div class="tiny" style="margin:6px 0 12px;color:#52706C">更新日志</div>' +
      '<div style="max-height:46vh;overflow:auto;font-size:13.5px;line-height:1.65;white-space:pre-wrap;background:#F7F9FA;border-radius:10px;padding:12px;color:#2A3F3C">' +
      esc(notes || '（无更新说明）') + '</div>' +
      '<div class="form-actions" style="margin-top:16px">' +
      '<button class="btn ghost" id="update-later">下次再说</button>' +
      '<button class="btn" id="update-now">立即更新</button></div>';
    openSheet(html);
    state.sheetKind = 'update';
    var later = el('update-later'), now = el('update-now');
    if (later) later.onclick = function () { markUpdateDismissed(info.tag); closeSheet(); };
    if (now) now.onclick = function () { markUpdateDismissed(info.tag); openExternal(info.apkUrl || info.htmlUrl || RELEASES_URL); closeSheet(); };
  }
  function checkForUpdates(manual) {
    if (typeof fetch !== 'function') { if (manual) toast('当前环境不支持检查更新'); return; }
    fetch(UPDATE_API, { headers: { 'Accept': 'application/vnd.github+json' } })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (rel) {
        if (!rel || rel.prerelease) { if (manual) toast(rel && rel.prerelease ? '暂无稳定更新' : '已是最新版本'); return; }
        var tag = rel.tag_name || '';
        if (shouldPromptUpdate(tag, appVersionName(), dismissedUpdateTag())) {
          var apkUrl = '';
          try { var assets = rel.assets || []; for (var i = 0; i < assets.length; i++) { if (/\.apk$/i.test(assets[i].name || '')) { apkUrl = assets[i].browser_download_url || ''; break; } } } catch (e) {}
          showUpdateSheet({ tag: tag, body: rel.body || '', apkUrl: apkUrl, htmlUrl: rel.html_url || RELEASES_URL });
        } else if (manual) { toast('已是最新版本'); }
      })
      .catch(function () { if (manual) toast('检查更新失败，请稍后再试'); });
  }
  function openAbout() {
    var v = appVersionName();
    var html = sheetHeader('关于') +
      '<div style="text-align:center;padding:18px 0 8px"><div style="font-size:20px;font-weight:600;color:#183B38">荨情记</div>' +
      '<div class="tiny" style="color:#7A8E8B;margin-top:6px">版本 v' + esc(v) + '</div></div>' +
      '<div class="tiny" style="line-height:1.7;margin:6px 0 14px;color:#52706C">由独立开发者维护，开源免费，专为慢性荨麻疹病友记录与复诊设计。所有记录仅保存在本机。</div>' +
      '<div class="set-row" data-act="checkUpdate"><span>' + icon('download') + '</span><span class="grow">检查更新</span><span class="val">v' + esc(v) + '</span></div>' +
      '<div class="set-row" data-act="openFeedback"><span>' + icon('list') + '</span><span class="grow">问题反馈与建议</span><span class="val">GitHub</span></div>' +
      '<div class="set-row" data-act="openDocs"><span>' + icon('gear') + '</span><span class="grow">使用说明与安装帮助</span></div>' +
      '<div class="set-row" data-act="openRepo"><span>' + icon('gear') + '</span><span class="grow">查看源码仓库</span><span class="val">MIT</span></div>' +
      '<div class="card tight" style="margin-top:14px;background:#F7F9FA;box-shadow:none"><div class="tiny" style="line-height:1.7">本应用仅用于个人症状记录与就医参考，不构成医疗建议。出现胸闷、呼吸困难、舌或喉头肿胀等情况，请立即急诊或拨打 120。</div></div>';
    openSheet(html);
    state.sheetKind = 'about';
  }

  /* ================= 设置 ================= */
  function openSettings() {
    var lockValue = A('appLockEnabled');
    if (typeof lockValue === 'boolean') data.settings.appLockEnabled = lockValue;
    var html = sheetHeader('设置');
    var lang = (window.I18N && I18N.lang === 'en') ? 'en' : 'zh';
    html += '<div class="set-row"><span>' + icon('gear') + '</span><span class="grow">语言 / Language</span>' +
      '<button class="btn sm' + (lang === 'zh' ? '' : ' soft') + '" data-act="setLang" data-v="zh">中文</button>' +
      '<button class="btn sm' + (lang === 'en' ? '' : ' soft') + '" style="margin-left:6px" data-act="setLang" data-v="en">EN</button></div>';
    html += '<div class="set-row"><span>' + icon('bell') + '</span><span class="grow">通知权限</span>' +
      '<span class="val">' + (state.notif === 'granted' ? '已开启' : '未开启') + '</span>' +
      (state.notif !== 'granted' ? '<button class="btn sm soft" data-act="askNotif">开启</button>' : '') + '</div>';

    html += '<div class="set-row"><span>' + icon('gear') + '</span><span class="grow">应用锁</span>' +
      '<button class="switch' + (data.settings.appLockEnabled ? ' on' : '') + '" data-act="appLockToggle" aria-label="应用锁"></button></div>' +
      '<div class="tiny settings-note">使用设备生物识别或锁屏凭据保护本机记录。</div>';

    html += '<div class="set-row" data-act="backupOpen"><span>' + icon('download') + '</span>' +
      '<span class="grow">完整备份与迁移</span><span class="val">含照片</span></div>';

    html += '<div class="tiny settings-note">以下为纯 JSON 文本备份，不含照片；完整备份与迁移才可包含照片。</div>' +
      '<div class="set-row" data-act="exportJson"><span>' + icon('download') + '</span>' +
      '<span class="grow">导出数据备份</span><span class="val">JSON</span></div>' +
      '<div class="set-row" data-act="importJson"><span>' + icon('list') + '</span>' +
      '<span class="grow">从备份文本恢复</span><span class="val">粘贴导入</span></div>';

    html += '<div class="set-row" data-act="exportCsv"><span>' + icon('download') + '</span>' +
      '<span class="grow">导出记录（CSV）</span><span class="val">给医生看</span></div>';

    html += '<div class="set-row" data-act="aboutOpen"><span>' + icon('gear') + '</span>' +
      '<span class="grow">关于</span><span class="val">v' + esc(appVersionName()) + '</span></div>';

    html += '<div class="set-row" data-act="clearAll"><span style="color:#D25550">' + icon('trash') + '</span>' +
      '<span class="grow" style="color:#D25550">清空全部数据</span></div>';

    html += '<div class="card tight" style="margin-top:16px;background:#F7F9FA;box-shadow:none">' +
      '<div class="tiny" style="line-height:1.7">' + esc(A('deviceInfo') || '') + '<br>' +
      '所有记录仅保存在本机，不上传网络。建议定期导出备份，换机或重装前先备份。</div></div>';

    openSheet(html);
    state.sheetKind = 'settings';
  }

  function backupInfo() {
    try { return JSON.parse(A('backupStatus')) || {}; } catch (e) { return {}; }
  }

  function openBackupPanel() {
    var status = backupInfo();
    var last = Number(status.lastBackup) || 0;
    var html = sheetHeader('完整备份与迁移');
    html += '<div class="tiny" style="line-height:1.7;margin-bottom:12px">将记录与照片保存到你选择的系统目录，可用于换机迁移。数据不会上传网络。</div>';
    if (!hasAndroid) {
      html += '<div class="banner"><span>浏览器预览仅模拟设置，不执行真实加密、备份或恢复。</span></div>';
    }
    html += '<div class="backup-status"><div class="kv"><span class="k">备份目录</span><span class="v backup-path">' +
      esc(status.dir || '未选择备份目录') + '</span></div>' +
      '<div class="kv"><span class="k">上次备份</span><span class="v">' +
      (last ? esc(new Date(last).toLocaleString()) : '尚未备份') + '</span></div>' +
      (status.lastResult ? '<div class="tiny backup-result">' + esc(status.lastResult) + '</div>' : '') + '</div>' +
      '<button class="btn ghost block sm" data-act="backupChooseDir">选择备份目录</button>' +
      '<div class="backup-actions" style="margin-top:10px">' +
      '<button class="btn soft" data-act="backupNow">立即备份</button>' +
      '<button class="btn ghost" data-act="backupRestore">从完整备份恢复</button></div>';

    html += '<div class="set-row" style="margin-top:10px"><span class="grow">每日自动备份</span>' +
      '<button class="switch' + (data.settings.backupEnabled ? ' on' : '') + '" data-act="backupToggle" aria-label="每日自动备份"></button></div>' +
      '<div class="field"><label>自动备份时间</label><input type="time" id="backup-time" value="' +
      esc(data.settings.backupTime || '03:00') + '"></div>' +
      '<div class="set-row"><span class="grow">加密备份</span>' +
      '<button class="switch' + (data.settings.backupEncrypted ? ' on' : '') + '" data-act="backupEncryption" aria-label="加密备份"></button></div>' +
      '<div class="tiny" style="line-height:1.7">开启时需设置至少 6 位密码；恢复加密备份时需要同一密码。密码只交给系统备份模块，不写入记录数据。</div>' +
      '<div class="tiny" style="margin-top:10px;line-height:1.7">恢复会替换当前记录，并合并备份中的照片；备份未包含的现有照片不会删除。建议先备份当前数据。</div>';
    openSheet(html);
    state.sheetKind = 'backup';
  }

  function hasBackupDirectory() {
    if (backupInfo().dir) return true;
    toast('请先选择备份目录');
    return false;
  }

  function openBackupEncryptionForm() {
    var html = sheetHeader('开启加密备份') +
      '<div class="tiny" style="line-height:1.7;margin-bottom:14px">请妥善记住密码，遗忘后可能无法恢复加密备份。</div>' +
      '<div class="field"><label>备份密码</label><input type="password" id="backup-password" autocomplete="new-password"></div>' +
      '<div class="field"><label>确认密码</label><input type="password" id="backup-password-confirm" autocomplete="new-password"></div>' +
      '<button class="btn block" data-act="backupEncryptionSave">确认开启</button>';
    openSheet(html);
    state.sheetKind = 'backupEncryption';
  }

  function configureEncryption(enabled, password) {
    var result = A('configureBackupEncryption', enabled, password);
    if (result) { toast(result); return; }
    data.settings.backupEncrypted = enabled;
    save();
    syncReminders();
    openBackupPanel();
    if (!hasAndroid) {
      toast('浏览器仅模拟开关，未执行真实加密');
    } else {
      toast(enabled ? '加密备份已开启' : '加密备份已关闭');
    }
  }

  function saveBackupEncryption() {
    var input = el('backup-password'), confirmInput = el('backup-password-confirm');
    var password = input ? input.value : '';
    var confirmation = confirmInput ? confirmInput.value : '';
    if (password.length < 6) { toast('密码至少 6 位'); return; }
    if (password !== confirmation) { toast('两次输入的密码不一致'); return; }
    if (input) input.value = '';
    if (confirmInput) confirmInput.value = '';
    configureEncryption(true, password);
    password = '';
    confirmation = '';
  }

  function startBackupRestore() {
    var html = sheetHeader('从完整备份恢复') +
      '<div class="field"><label>备份密码（加密备份必填）</label><input type="password" id="restore-password"></div>' +
      '<div class="tiny" style="margin:-4px 0 14px">未加密的备份可留空。选择文件后，恢复会替换当前记录并合并照片，不会删除其他现有照片。</div>' +
      '<button class="btn block" data-act="backupRestoreGo">选择备份文件并恢复</button>';
    openSheet(html);
    state.sheetKind = 'backupRestore';
  }

  function importSheet() {
    var html = sheetHeader('从备份恢复');
    html += '<div class="field"><label>粘贴备份内容（JSON）</label>' +
      '<textarea id="imp-text" style="min-height:160px" placeholder="粘贴导出的 .json 备份内容"></textarea></div>' +
      '<button class="btn block" data-act="doImport">恢复数据</button>' +
      '<div class="tiny" style="margin-top:10px">恢复会覆盖当前全部记录，请谨慎操作。</div>';
    openSheet(html);
  }

  function doImport() {
    var txt = el('imp-text') ? el('imp-text').value : '';
    if (!txt) { toast('请粘贴备份内容'); return; }
    try {
      var obj = JSON.parse(txt);
      if (!obj || !obj.attacks) throw new Error('格式不正确');
      data = Object.assign({}, JSON.parse(JSON.stringify(DEFAULT_DATA)), obj);
      normalizeData();
      save();
      syncReminders();
      closeSheet();
      renderAll();
      toast('已恢复 ' + (obj.attacks || []).length + ' 条记录');
    } catch (e) {
      toast('备份内容解析失败');
    }
  }

  function confirmSheet(title, desc, onOk) {
    var html = sheetHeader(title) +
      '<div class="muted" style="font-size:13.5px;line-height:1.6;margin-bottom:18px">' + desc + '</div>' +
      '<div class="form-actions"><button class="btn ghost" data-act="closeSheet">取消</button>' +
      '<button class="btn danger" id="confirm-ok">确定</button></div>';
    openSheet(html);
    var ok = el('confirm-ok');
    if (ok) {
      ok.onclick = function () { onOk(); };
    }
  }

  /* ================= 导出 ================= */
  function csvCell(v) {
    v = v == null ? '' : String(v);
    if (/[",\n]/.test(v)) return '"' + v.replace(/"/g, '""') + '"';
    return v;
  }
  function csvLine(arr) {
    return arr.map(csvCell).join(',');
  }

  function exportCsv() {
    var lines = [];
    lines.push(csvLine(['荨情记 导出时间', new Date().toLocaleString()]));
    lines.push('');
    lines.push('【发作记录】');
    lines.push(csvLine(['日期', '时间', '风团评分', '瘙痒评分', 'UAS总分', '胃痛/烧心(0-3)', '部位', '诱因', '伴随症状', '用药', '天气', '睡眠小时', '睡眠质量', '经期状态', '备注', '照片数']));
    data.attacks.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (a) {
      lines.push(csvLine([a.date, a.time, a.wheals, a.itch, uas(a), Number(a.stomach) || 0,
        (a.areas || []).join('、'), (a.triggers || []).join('、'), (a.symptoms || []).join('、'),
        a.medText || '', a.weather || '', a.sleepHours == null ? '' : a.sleepHours,
        a.sleepQuality || '', a.menstrual || '', a.note || '', (a.photos || []).length]));
    });
    lines.push('');
    lines.push('【服药记录】');
    lines.push(csvLine(['日期', '时间', '药物', '剂量', '效果', '备注']));
    data.medLogs.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (m) {
      lines.push(csvLine([m.date, m.time, m.name, m.dose || '', m.effect || '', m.note || '']));
    });
    lines.push('');
    lines.push('【生物制剂注射】');
    lines.push(csvLine(['注射日期', '药物', '剂量', '部位', '下次日期', '备注']));
    data.bioLogs.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (b) {
      lines.push(csvLine([b.date, b.name, b.dose || '', b.site || '', b.nextDate || '', b.note || '']));
    });
    lines.push('');
    lines.push('【UCT 控制评估】');
    lines.push(csvLine(['评估日期', '题目1', '题目2', '题目3', '题目4', '总分(0-16)', '控制情况']));
    (data.uctLogs || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (u) {
      var s = uctScore(u);
      lines.push(csvLine([u.date].concat(u.a || [], [s, uctGrade(s)])));
    });
    lines.push('');
    lines.push('【DLQI 生活质量评估】');
    lines.push(csvLine(['评估日期', '题目1', '题目2', '题目3', '题目4', '题目5', '题目6', '题目7', '题目8', '题目9', '题目10', '总分(0-30)', '影响程度']));
    (data.dlqiLogs || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (rec) {
      var dlqiScore = scaleScore(rec);
      lines.push(csvLine([rec.date].concat(rec.a || [], [dlqiScore, scaleGrade('dlqi', dlqiScore)])));
    });
    lines.push('');
    lines.push('【AECT 控制评估】');
    lines.push(csvLine(['评估日期', '题目1', '题目2', '题目3', '题目4', '总分(0-16)', '控制情况']));
    (data.aectLogs || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (rec) {
      var aectScore = scaleScore(rec);
      lines.push(csvLine([rec.date].concat(rec.a || [], [aectScore, scaleGrade('aect', aectScore)])));
    });
    lines.push('');
    lines.push('【血管性水肿记录】');
    lines.push(csvLine(['日期', '时间', '部位', '严重度', '持续小时', '处理/用药', '备注']));
    (data.aeLogs || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (rec) {
      lines.push(csvLine([rec.date, rec.time || '', (rec.sites || []).join('、'), rec.severity || '',
        rec.durationHours == null ? '' : rec.durationHours, rec.treatment || '', rec.note || '']));
    });
    lines.push('');
    lines.push('【饮食记录】');
    lines.push(csvLine(['日期', '食物种类']));
    (data.foodLogs || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (f) {
      lines.push(csvLine([f.date, (f.foods || []).join('、')]));
    });
    lines.push('');
    lines.push(csvLine(['说明', '评分标准：风团 0=无 1=<20个 2=20-50个 3=>50个；瘙痒 0=不痒 1=轻微 2=明显 3=剧烈；UAS=风团+瘙痒（0-6）；胃痛/烧心 0=无 1=偶有 2=明显 3=持续']));

    var name = '荨情记_记录_' + today() + '.csv';
    var content = lines.join('\r\n');
    if (window.I18N) {
      name = I18N.fileName(name);
      content = I18N.exportText(content);
    }
    var res = A('exportFile', name, 'text/csv', '\ufeff' + content);
    toast(res ? '已导出到 ' + res : '导出失败');
  }

  function exportJson() {
    var name = '荨情记_备份_' + today() + '.json';
    if (window.I18N) name = I18N.fileName(name);
    var res = A('exportFile', name, 'application/json',
      JSON.stringify(data, null, 2));
    toast(res ? '已导出到 ' + res : '导出失败');
  }

  /* ================= 事件 ================= */
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-act]');
    if (!t) return;
    var act = t.dataset.act;

    switch (act) {
      case 'closeSheet': closeSheet(); break;

      case 'setLang': {
        var lg = t.dataset.v === 'en' ? 'en' : 'zh';
        if ((data.settings.lang || 'zh') === lg) break;
        data.settings.lang = lg;
        A('saveData', JSON.stringify(data));
        if (window.I18N) I18N.setLang(lg);
        setTimeout(function () { location.reload(); }, 120);
        break;
      }

      case 'attackNew':
        closeSheet();
        setTimeout(function () { openAttackForm(); }, 50);
        break;
      case 'attackView': viewAttack(t.dataset.id); break;
      case 'attackEdit': openAttackForm(t.dataset.id); break;
      case 'attackSave': saveAttack(); break;
      case 'attackDelete': deleteAttack(); break;
      case 'aeNew':
        closeSheet();
        setTimeout(function () { openAeForm(); }, 50);
        break;
      case 'aeEdit': openAeForm(t.dataset.id); break;
      case 'aeSave': saveAe(); break;
      case 'aeDelete': deleteAe(); break;
      case 'aeSeverity':
        if (draft.ae) {
          syncAeFields();
          draft.ae.severity = t.dataset.v;
          renderAeForm();
        }
        break;

      case 'formScale':
        if (draft.attack) {
          syncAttackFields();
          draft.attack[t.dataset.key] = Number(t.dataset.v);
          renderAttackForm();
        }
        break;
      case 'chipToggle':
        if (draft.ae && t.dataset.key === 'sites') {
          syncAeFields();
          var siteIndex = draft.ae.sites.indexOf(t.dataset.v);
          if (siteIndex >= 0) draft.ae.sites.splice(siteIndex, 1);
          else draft.ae.sites.push(t.dataset.v);
          renderAeForm();
        } else if (draft.attack) {
          syncAttackFields();
          var key = t.dataset.key;
          var v = t.dataset.v;
          var arr = draft.attack[key] || (draft.attack[key] = []);
          var idx = arr.indexOf(v);
          if (idx >= 0) arr.splice(idx, 1); else arr.push(v);
          renderAttackForm();
        }
        break;
      case 'photoShot':
      case 'photoPick':
        if (draft.attack) {
          syncAttackFields();
          var photoTarget = draft.attack;
          pickPhoto(act === 'photoShot').then(function (name) {
            photoTarget.photos = photoTarget.photos || [];
            photoTarget.photos.push(name);
            renderAttackForm();
          }).catch(function (err) {
            if (err) toast(err);
          });
        }
        break;
      case 'photoDel':
        if (draft.attack) {
          var i = Number(t.dataset.i);
          var name = (draft.attack.photos || [])[i];
          if (name) A('deletePhotos', JSON.stringify([name]));
          draft.attack.photos.splice(i, 1);
          renderAttackForm();
        }
        break;

      case 'quickSet': {
        var key = t.dataset.key, v = Number(t.dataset.v);
        var latestToday = latestAttackOf(today());
        var lv = (state.quick && state.quickDate === today()) ? state.quick : {
          wheals: latestToday ? Number(latestToday.wheals) : 0,
          itch: latestToday ? Number(latestToday.itch) : 0,
          stomach: latestToday ? Number(latestToday.stomach) || 0 : 0
        };
        lv[key] = v;
        state.quick = lv;
        state.quickDate = today();
        var a = latestToday;
        if (a) {
          a.wheals = lv.wheals;
          a.itch = lv.itch;
          a.stomach = lv.stomach;
        } else {
          a = {
            id: uid(), date: today(), time: nowTime(),
            wheals: lv.wheals, itch: lv.itch, stomach: lv.stomach,
            areas: [], triggers: [], symptoms: [], medText: '', note: '', photos: [],
            createdAt: Date.now(), quick: true
          };
          data.attacks.push(a);
        }
        save();
        syncReminders();
        renderHome();
        renderRecords();
        renderStats();
        updateChrome();
        toast('已记录今日评分 ' + (lv.wheals + lv.itch) + '/6');
        break;
      }

      case 'quoteNext': {
        var cur = state.quoteIndex;
        if (cur === null || cur === undefined) {
          cur = randomQuoteIndex(null);
        }
        state.quoteIndex = randomQuoteIndex(cur);
        renderHome();
        break;
      }

      case 'foodToggle': {
        toggleFood(today(), t.dataset.v);
        renderHome();
        break;
      }

      case 'noSymptoms':
        logNoSymptoms();
        break;

      case 'quickTake': {
        var rem = data.reminders.filter(function (r) { return r.id === t.dataset.rem; })[0];
        if (!rem) break;
        data.medLogs.push({
          id: uid(), date: today(), time: nowTime(),
          name: rem.label, dose: '', effect: '', note: '来自提醒', reminderId: rem.id,
          reminderTime: t.dataset.time || '', createdAt: Date.now()
        });
        save();
        syncReminders();
        renderAll();
        toast('已记录服用');
        break;
      }

      case 'filter':
        state.filter = t.dataset.v;
        renderRecords();
        break;
      case 'goRecords': switchTab('records'); break;
      case 'goStats': switchTab('stats'); break;
      case 'goReminders': switchTab('reminders'); break;

      case 'medsTab':
        state.medsTab = t.dataset.v;
        renderMeds();
        break;

      case 'regimenManage': openRegimenList(); break;
      case 'regimenNew': openRegimenForm(); break;
      case 'regimenEdit': openRegimenForm(t.dataset.id); break;
      case 'regimenApply': applyRegimen(t.dataset.id); break;
      case 'regApplyConfirm': applyRegimenNow(t.dataset.id); break;
      case 'regRowAdd':
        if (draft.regimen) {
          syncRegFields();
          draft.regimen.meds.push({ name: '', dose: '', time: '08:00' });
          renderRegimenForm();
        }
        break;
      case 'regRowDel':
        if (draft.regimen) {
          syncRegFields();
          draft.regimen.meds.splice(Number(t.dataset.i), 1);
          renderRegimenForm();
        }
        break;
      case 'regSave': saveRegimen(); break;
      case 'regDelete':
        confirmSheet('删除这个方案？', '已记录的服药数据不受影响。', function () {
          if (draft.regimen && draft.regimen.id) {
            data.regimens = data.regimens.filter(function (x) { return x.id !== draft.regimen.id; });
            save();
            closeSheet();
            renderMeds();
            toast('已删除');
          }
        });
        break;

      case 'medNew':
        closeSheet();
        setTimeout(function () { openMedForm(); }, 50);
        break;
      case 'medView': openMedForm(t.dataset.id); break;
      case 'medSave': saveMed(); break;
      case 'medPreset':
        if (draft.med) {
          syncMedFields();
          draft.med.name = t.dataset.v;
          renderMedForm();
        }
        break;
      case 'medEffect':
        if (draft.med) {
          syncMedFields();
          draft.med.effect = draft.med.effect === t.dataset.v ? '' : t.dataset.v;
          renderMedForm();
        }
        break;
      case 'medDelete':
        confirmSheet('删除这条服药记录？', '删除后无法恢复。', function () {
          if (draft.med && draft.med.id) {
            data.medLogs = data.medLogs.filter(function (x) { return x.id !== draft.med.id; });
            save();
            closeSheet();
            renderAll();
            toast('已删除');
          }
        });
        break;

      case 'bioNew':
        closeSheet();
        setTimeout(function () { openBioForm(); }, 50);
        break;
      case 'bioEdit': openBioForm(t.dataset.id); break;
      case 'bioSave': saveBio(); break;
      case 'bioDelete':
        confirmSheet('删除这条注射记录？', '下次注射提醒会相应更新。', function () {
          if (draft.bio && draft.bio.id) {
            data.bioLogs = data.bioLogs.filter(function (x) { return x.id !== draft.bio.id; });
            save();
            syncReminders();
            closeSheet();
            renderAll();
            toast('已删除');
          }
        });
        break;

      case 'remNew':
        closeSheet();
        setTimeout(function () { openRemForm(); }, 50);
        break;
      case 'remEdit': openRemForm(t.dataset.id); break;
      case 'remSave': saveRem(); break;
      case 'remDelete':
        confirmSheet('删除这个提醒？', '删除后不再收到此提醒。', function () {
          if (draft.rem && draft.rem.id) {
            data.reminders = data.reminders.filter(function (x) { return x.id !== draft.rem.id; });
            save();
            syncReminders();
            closeSheet();
            renderAll();
            toast('已删除');
          }
        });
        break;
      case 'remToggle': {
        var r = data.reminders.filter(function (x) { return x.id === t.dataset.id; })[0];
        if (r) {
          r.enabled = !r.enabled;
          save();
          syncReminders();
          renderReminders();
          toast(r.enabled ? '已开启提醒' : '已关闭提醒');
        }
        break;
      }
      case 'remTimeAdd':
        if (draft.rem) {
          syncRemFields();
          var v = el('r-time-new') ? el('r-time-new').value : '';
          if (v && draft.rem.times.indexOf(v) < 0) {
            draft.rem.times.push(v);
            draft.rem.times.sort();
            renderRemForm();
          }
        }
        break;
      case 'remTimeDel':
        if (draft.rem) {
          syncRemFields();
          draft.rem.times.splice(Number(t.dataset.i), 1);
          renderRemForm();
        }
        break;
      case 'remDays':
        if (draft.rem) {
          syncRemFields();
          draft.rem.days = t.dataset.v === 'all' ? [] : [1, 2, 3, 4, 5];
          renderRemForm();
        }
        break;
      case 'remDay':
        if (draft.rem) {
          syncRemFields();
          var d = Number(t.dataset.v);
          var idx = draft.rem.days.indexOf(d);
          if (idx >= 0) draft.rem.days.splice(idx, 1); else draft.rem.days.push(d);
          draft.rem.days.sort();
          renderRemForm();
        }
        break;
      case 'bioPreAlert':
        data.settings.bioPreAlert = !(data.settings.bioPreAlert !== false);
        save();
        syncReminders();
        renderReminders();
        toast(data.settings.bioPreAlert ? '已开启提前一天提醒' : '已关闭提前提醒');
        break;

      case 'recordToggle':
        data.settings.recordReminderEnabled = !(data.settings.recordReminderEnabled !== false);
        save();
        syncReminders();
        renderReminders();
        toast(data.settings.recordReminderEnabled ? '已开启记录提醒' : '已关闭记录提醒');
        if (data.settings.recordReminderEnabled && state.notif !== 'granted') {
          setTimeout(function () { A('requestNotifPermission'); }, 300);
        }
        break;

      case 'askNotif':
        A('requestNotifPermission');
        break;
      case 'openAutoStart':
        A('openAutoStartSettings');
        break;
      case 'openBattery':
        A('openBatterySettings');
        break;
      case 'openExactAlarm':
        A('openExactAlarmSettings');
        break;
      case 'reminderTest':
        A('reminderSelfTest');
        toast(hasAndroid ? '10 秒后发测试通知' : '浏览器预览不发送系统通知');
        break;

      case 'exportCsv':
        closeSheet();
        setTimeout(exportCsv, 100);
        break;
      case 'reportRange':
        state.reportRange = t.dataset.v;
        renderStats();
        break;
      case 'exportReport':
        exportReport();
        break;
      case 'uctNew':
        closeSheet();
        setTimeout(function () { openUctForm(); }, 50);
        break;
      case 'uctPick':
        if (draft.uct) {
          var uDate = el('u-date');
          if (uDate && uDate.value) draft.uct.date = uDate.value;
          draft.uct.a[Number(t.dataset.i)] = Number(t.dataset.v);
          renderUctForm();
        }
        break;
      case 'uctSave':
        saveUct();
        break;
      case 'scaleNew':
        closeSheet();
        setTimeout(function () { openScaleForm(t.dataset.type); }, 50);
        break;
      case 'scalePick':
        if (draft.scale) {
          syncScaleFields();
          var scaleType = SCALE_DEFS[draft.scale.type];
          var scaleIndex = Number(t.dataset.i);
          var optionIndex = Number(t.dataset.o);
          draft.scale.picks[scaleIndex] = optionIndex;
          draft.scale.a[scaleIndex] = scaleType.options[scaleIndex][optionIndex][1];
          renderScaleForm();
        }
        break;
      case 'scaleSave':
        saveScale();
        break;
      case 'visitOpen':
        openVisit();
        break;
      case 'visitBack':
        switchTab('stats');
        break;
      case 'visitRange':
        state.visitRange = t.dataset.v;
        renderVisit();
        break;
      case 'visitMarkToday':
        data.settings.lastVisit = today();
        save();
        renderVisit();
        toast('已标记今天为就诊日');
        break;
      case 'exportVisitPng':
        exportVisitPng();
        break;
      case 'exportVisitPdf':
        exportVisitPng('pdf');
        break;
      case 'exportVisitTxt':
        exportVisitTxt();
        break;
      case 'exportJson':
        closeSheet();
        setTimeout(exportJson, 100);
        break;
      case 'importJson':
        importSheet();
        break;
      case 'aboutOpen':
        openAbout();
        break;
      case 'checkUpdate':
        checkForUpdates(true);
        break;
      case 'openFeedback':
        openExternal(ISSUES_URL);
        break;
      case 'openDocs':
        openExternal(DOCS_URL);
        break;
      case 'openRepo':
        openExternal(REPO_URL);
        break;
      case 'appLockToggle':
        state.appLockTarget = !data.settings.appLockEnabled;
        A(state.appLockTarget ? 'enableAppLock' : 'disableAppLock');
        break;
      case 'backupOpen':
        openBackupPanel();
        break;
      case 'backupChooseDir':
        A('chooseBackupDirectory');
        break;
      case 'backupNow':
        if (!hasBackupDirectory()) break;
        syncReminders();
        A('runBackupNow');
        toast('正在备份，请稍候');
        break;
      case 'backupToggle':
        var backupEnabled = !data.settings.backupEnabled;
        if (backupEnabled && !hasBackupDirectory()) break;
        data.settings.backupEnabled = backupEnabled;
        save();
        syncReminders();
        openBackupPanel();
        toast(backupEnabled ? '每日自动备份已开启' : '每日自动备份已关闭');
        break;
      case 'backupEncryption':
        if (data.settings.backupEncrypted) configureEncryption(false, '');
        else openBackupEncryptionForm();
        break;
      case 'backupEncryptionSave':
        saveBackupEncryption();
        break;
      case 'backupRestore':
        startBackupRestore();
        break;
      case 'backupRestoreGo':
        var restoreInput = el('restore-password');
        var restorePassword = restoreInput ? restoreInput.value : '';
        if (restoreInput) restoreInput.value = '';
        A('chooseRestoreBackup', restorePassword);
        restorePassword = '';
        break;
      case 'doImport':
        doImport();
        break;
      case 'clearAll':
        confirmSheet('清空全部数据？', '所有发作、用药、提醒记录都会被删除，且无法恢复。建议先导出备份。', function () {
          try { A('clearAllData'); } catch (e) {}
          data = JSON.parse(JSON.stringify(DEFAULT_DATA));
          save();
          syncReminders();
          closeSheet();
          renderAll();
          toast('已清空');
        });
        break;
    }
  });

  /* 输入同步 */
  document.addEventListener('input', function (e) {
    var id = e.target.id;
    if (!id) return;
    if (id.indexOf('f-') === 0) syncAttackFields();
    else if (id.indexOf('m-') === 0) syncMedFields();
    else if (id.indexOf('b-') === 0) syncBioFields();
    else if (id.indexOf('r-') === 0) syncRemFields();
    else if (id.indexOf('rg-') === 0) syncRegFields();
    else if (id.indexOf('ae-') === 0) syncAeFields();
  });

  /* 记录提醒与自动备份时间 */
  document.addEventListener('change', function (e) {
    if (!e.target) return;
    if (e.target.id === 'record-time') {
      var v = e.target.value;
      if (!/^\d{2}:\d{2}$/.test(v)) return;
      data.settings.recordReminderTime = v;
      save();
      syncReminders();
      toast('记录提醒时间已保存');
    } else if (e.target.id === 'backup-time') {
      var backupTime = e.target.value;
      if (!/^\d{2}:\d{2}$/.test(backupTime)) return;
      data.settings.backupTime = backupTime || '03:00';
      save();
      syncReminders();
      toast('自动备份时间已保存');
    }
  });

  /* 图片加载失败兜底 */
  document.addEventListener('error', function (e) {    if (e.target && e.target.tagName === 'IMG') {
      e.target.src = PLACEHOLDER;
    }
  }, true);

  /* 弹层遮罩 */
  el('scrim').addEventListener('click', closeSheet);

  /* 底部标签 */
  document.querySelectorAll('.tab').forEach(function (b) {
    b.addEventListener('click', function () { switchTab(b.dataset.tab); });
  });

  /* 设置 */
  el('btnSettings').addEventListener('click', openSettings);

  /* 悬浮按钮 */
  el('fab').addEventListener('click', function () {
    if (state.tab === 'home' || state.tab === 'records') openAttackForm();
    else if (state.tab === 'meds') {
      if (state.medsTab === 'logs') openMedForm(); else openBioForm();
    } else if (state.tab === 'reminders') openRemForm();
  });

  /* 通知直达今日评分 */
  window.__openQuick = function () {
    if (state.sheetOpen) closeSheet();
    switchTab('home');
    setTimeout(function () {
      var q = el('quickCard');
      if (q && q.scrollIntoView) q.scrollIntoView({ block: 'start' });
    }, 80);
    return true;
  };

  /* 返回键（Android 调用） */
  window.__back = function () {
    if (state.sheetOpen) { closeSheet(); return true; }
    if (state.tab === 'visit') { switchTab('stats'); return true; }
    if (state.tab !== 'home') { switchTab('home'); return true; }
    return false;
  };

  /* 通知权限回调 */
  window.__onPermission = function (stateStr) {
    state.notif = stateStr;
    if (state.tab === 'reminders') renderReminders();
    if (state.sheetOpen) openSettings();
    if (stateStr === 'granted') toast('通知权限已开启');
  };

  window.__onAppLockResult = function (ok, msg) {
    var target = state.appLockTarget;
    var nativeValue = A('appLockEnabled');
    if (ok && typeof target === 'boolean') data.settings.appLockEnabled = target;
    else if (typeof nativeValue === 'boolean') data.settings.appLockEnabled = nativeValue;
    state.appLockTarget = null;
    save();
    renderAll();
    if (state.sheetKind === 'settings') openSettings();
    toast(msg || (ok ? (data.settings.appLockEnabled ? '应用锁已开启' : '应用锁已关闭') : '应用锁设置失败'));
  };

  window.__onBackupDirectory = function (ok, value) {
    if (state.sheetKind === 'backup') openBackupPanel();
    if (ok) toast('备份目录已选择');
    else if (value) toast(value);
  };

  window.__onBackupResult = function (ok, value) {
    if (state.sheetKind === 'backup') openBackupPanel();
    toast(ok ? '备份完成' : (value || '备份失败'));
  };

  window.__onRestoreResult = function (ok, value) {
    if (!ok) {
      if (value) toast(value);
      return;
    }
    toast('恢复成功，即将重新载入');
    setTimeout(function () { location.reload(); }, 900);
  };

  /* 自动化测试入口：仅暴露纯数据逻辑，不访问 DOM */
  if (typeof window !== 'undefined') {
    window.__urtiTest = {
      setData: function (d) {
        data = Object.assign({}, JSON.parse(JSON.stringify(DEFAULT_DATA)), d || {});
        normalizeData();
      },
      getData: function () { return data; },
      defaultData: function () { return JSON.parse(JSON.stringify(DEFAULT_DATA)); },
      uas7SummaryFromAttacks: uas7SummaryFromAttacks,
      dayUasFromAttacks: dayUasFromAttacks,
      uas7Grade: uas7Grade,
      uas7Display: uas7Display,
      uctScore: uctScore,
      uctGrade: uctGrade,
      uctQuestion4: function () { return UCT_ITEMS[3]; },
      latestUctIn: latestUctIn,
      periodDates: periodDates,
      prevPeriodDates: prevPeriodDates,
      periodStats: periodStats,
      visitDates: visitDates,
      visitStats: visitStats,
      visitLines: visitLines,
      parseVersion: parseVersion,
      compareVersions: compareVersions,
      shouldPromptUpdate: shouldPromptUpdate,
      emergencyNotice: emergencyNotice
    };
  }

  /* ================= 启动 ================= */
  function boot() {
    state.notif = A('notifPermission') || 'granted';
    renderAll();
    syncReminders();
    /* 浏览器预览时标记 */
    if (!hasAndroid) {
      document.title = '荨情记（预览）';
    }
    setTimeout(maybePromptUct, 800);
    setTimeout(function () { checkForUpdates(false); }, 1500);
  }

  if (typeof document !== 'undefined' && !(typeof window !== 'undefined' && window.__urtiNoBoot)) {
    boot();
  }
})();
