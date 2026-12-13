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
    '心情放松时，身体的“警报”也会少响几次。'
  ];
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
    settings: { bioPreAlert: true }
  };

  var state = {
    tab: 'home',
    filter: '7',
    medsTab: 'logs',
    reportRange: 'week',
    notif: 'granted',
    quick: null,
    quoteIndex: null,
    sheetOpen: false
  };
  var draft = {};

  /* ================= 数据 ================= */
  var data = loadData();
  if (window.I18N) {
    I18N.setLang(data.settings && data.settings.lang === 'en' ? 'en' : 'zh');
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
    return list;
  }

  function syncReminders() {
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
      stats: ['统计', '近 30 天趋势']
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
    el('fab').classList.toggle('hide', state.tab === 'stats');
  }

  function switchTab(name) {
    if (state.tab === name) return;
    state.tab = name;
    updateChrome();
    el('views').scrollTop = 0;
  }

  /* ================= 首页 ================= */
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

    /* 每日心语 */
    var qi = state.quoteIndex;
    if (qi === null || qi === undefined) {
      var dayOfYear = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
      qi = dayOfYear % QUOTES.length;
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
    html += '<div class="card">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>今日快速评分</div>' +
      '<span class="tiny">' + (recorded ? '点击可更新' : '点击即记录') + '</span></div>' +
      scaleBlock('wheals', '风团数量', WHEAL_LABEL, lv.wheals) +
      scaleBlock('itch', '瘙痒程度', ITCH_LABEL, lv.itch) +
      scaleBlock('stomach', '胃痛 / 烧心', STOMACH_LABEL, lv.stomach) +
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
        var done = todayLogs.some(function (m) { return m.reminderId === r.id; });
        medRows += '<div class="item">' +
          '<div class="item-ico' + (done ? '' : ' warn') + '">' + icon('pill') + '</div>' +
          '<div class="item-body"><div class="item-title">' + esc(r.label) + '</div>' +
          '<div class="item-sub">' + tm + ' · ' + (done ? '今日已服用' : '待服用') + '</div></div>' +
          (done
            ? '<span class="sev s1"><i></i>已完成</span>'
            : '<button class="btn sm soft" data-act="quickTake" data-rem="' + r.id + '">记录服用</button>') +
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

    var html = '<div class="seg">' +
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
        '<div class="item-sub">注射当天 9:00 提醒，前一天 20:00 预告</div></div>' +
        '<button class="switch' + (data.settings.bioPreAlert !== false ? ' on' : '') + '" data-act="bioPreAlert"></button>' +
        '</div>'
        : '<div class="empty"><b>暂无注射计划</b>在「用药 - 生物制剂」中记录后自动生成</div>') +
      '</div>';

    html += '<div class="card tight">' +
      '<div class="tiny" style="line-height:1.6">提示：部分手机（小米、华为、OPPO 等）需在系统设置中允许「自启动 / 后台运行」并关闭省电限制，提醒才能稳定送达。</div>' +
      '</div>';

    el('view-reminders').innerHTML = html;
  }

  /* ================= 统计页 ================= */
  function renderStats() {
    var d7 = lastNDays(7);
    var uas7 = d7.reduce(function (s, d) { return s + dayUAS(d); }, 0);
    var grade = uas7 === 0 ? '控制良好' : uas7 <= 15 ? '轻度活动' : uas7 <= 27 ? '中度活动' : '重度活动';

    var d30 = lastNDays(30);
    var attackDays = d30.filter(function (d) { return dayUAS(d) > 0; }).length;
    var scores = d30.map(dayUAS).filter(function (v) { return v > 0; });
    var avg = scores.length ? (scores.reduce(function (a, b) { return a + b; }, 0) / scores.length) : 0;
    var worst = d30.reduce(function (m, d) { return Math.max(m, dayUAS(d)); }, 0);
    var medCount = data.medLogs.filter(function (m) { return m.date >= d30[0]; }).length;

    var html = '<div class="card">' +
      '<div class="card-h"><div class="card-t"><span class="dot"></span>UAS7 周评分</div>' +
      '<span class="sev s' + sevLevel(uas7 / 7) + '"><i></i>' + grade + '</span></div>' +
      '<div style="display:flex;align-items:baseline;gap:8px">' +
      '<div style="font-size:34px;font-weight:700;letter-spacing:-.03em">' + uas7 + '</div>' +
      '<div class="muted" style="font-size:12.5px">/ 42 分（近 7 天每日评分之和）</div></div>' +
      '<div class="tiny" style="margin-top:8px">0 分：无风团无瘙痒 · ≤15：轻度 · 16-27：中度 · ≥28：重度</div>' +
      '</div>';

    html += '<div class="stat-grid">' +
      '<div class="stat"><b>' + attackDays + '<i>天</i></b><span>近30天发作</span></div>' +
      '<div class="stat"><b>' + (avg ? avg.toFixed(1) : '—') + '</b><span>平均评分 /6</span></div>' +
      '<div class="stat"><b>' + (worst || '—') + '</b><span>最重一天 /6</span></div>' +
      '<div class="stat"><b>' + medCount + '<i>次</i></b><span>近30天服药</span></div>' +
      '</div>';

    var range = state.reportRange || 'week';
    var pDates = periodDates(range);
    var cur = periodStats(pDates);
    var prev = periodStats(prevPeriodDates(range));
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
      '<i>天</i></b><span>较上期发作</span></div>' +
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

    html += rankCard('常见诱因', countTags('triggers'), TRIGGERS) +
      rankCard('常见部位', countTags('areas'), AREAS) +
      rankCard('用药频次', countMeds(), []);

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

  function exportReport() {
    var range = state.reportRange || 'week';
    var dates = periodDates(range);
    var cur = periodStats(dates);
    var prev = periodStats(prevPeriodDates(range));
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
    lines.push('与上期对比：发作天数 ' + (d > 0 ? '+' : '') + d + ' 天');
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
  }

  function closeSheet() {
    el('scrim').classList.remove('on');
    el('sheetWrap').classList.remove('on');
    state.sheetOpen = false;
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
        photos: []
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
      ((a.symptoms || []).length ? '<div class="tiny" style="color:#D25550;margin-top:8px">若出现胸闷、呼吸困难、喉头水肿，请立即就医。</div>' : '') +
      '</div>';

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
    if (d) a.date = d.value;
    if (t) a.time = t.value;
    if (m) a.medText = m.value;
    if (n) a.note = n.value;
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

  /* ================= 设置 ================= */
  function openSettings() {
    var html = sheetHeader('设置');
    var lang = (window.I18N && I18N.lang === 'en') ? 'en' : 'zh';
    html += '<div class="set-row"><span>' + icon('gear') + '</span><span class="grow">语言 / Language</span>' +
      '<button class="btn sm' + (lang === 'zh' ? '' : ' soft') + '" data-act="setLang" data-v="zh">中文</button>' +
      '<button class="btn sm' + (lang === 'en' ? '' : ' soft') + '" style="margin-left:6px" data-act="setLang" data-v="en">EN</button></div>';
    html += '<div class="set-row"><span>' + icon('bell') + '</span><span class="grow">通知权限</span>' +
      '<span class="val">' + (state.notif === 'granted' ? '已开启' : '未开启') + '</span>' +
      (state.notif !== 'granted' ? '<button class="btn sm soft" data-act="askNotif">开启</button>' : '') + '</div>';

    html += '<div class="set-row" data-act="exportCsv"><span>' + icon('download') + '</span>' +
      '<span class="grow">导出记录（CSV）</span><span class="val">给医生看</span></div>';

    html += '<div class="set-row" data-act="exportJson"><span>' + icon('download') + '</span>' +
      '<span class="grow">导出数据备份</span><span class="val">JSON</span></div>';

    html += '<div class="set-row" data-act="importJson"><span>' + icon('list') + '</span>' +
      '<span class="grow">从备份文本恢复</span><span class="val">粘贴导入</span></div>';

    html += '<div class="set-row" data-act="clearAll"><span style="color:#D25550">' + icon('trash') + '</span>' +
      '<span class="grow" style="color:#D25550">清空全部数据</span></div>';

    html += '<div class="card tight" style="margin-top:16px;background:#F7F9FA;box-shadow:none">' +
      '<div class="tiny" style="line-height:1.7">' + esc(A('deviceInfo') || '') + '<br>' +
      '所有记录仅保存在本机，不上传网络。建议定期导出备份，换机或重装前先备份。</div></div>';

    openSheet(html);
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
    lines.push(csvLine(['日期', '时间', '风团评分', '瘙痒评分', 'UAS总分', '胃痛/烧心(0-3)', '部位', '诱因', '伴随症状', '用药', '备注', '照片数']));
    data.attacks.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).forEach(function (a) {
      lines.push(csvLine([a.date, a.time, a.wheals, a.itch, uas(a), Number(a.stomach) || 0,
        (a.areas || []).join('、'), (a.triggers || []).join('、'), (a.symptoms || []).join('、'),
        a.medText || '', a.note || '', (a.photos || []).length]));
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

      case 'formScale':
        if (draft.attack) {
          syncAttackFields();
          draft.attack[t.dataset.key] = Number(t.dataset.v);
          renderAttackForm();
        }
        break;
      case 'chipToggle':
        if (draft.attack) {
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
          var doy = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(new Date().getFullYear(), 0, 0)) / 86400000);
          cur = doy % QUOTES.length;
        }
        state.quoteIndex = (cur + 1) % QUOTES.length;
        renderHome();
        break;
      }

      case 'foodToggle': {
        toggleFood(today(), t.dataset.v);
        renderHome();
        break;
      }

      case 'quickTake': {
        var rem = data.reminders.filter(function (r) { return r.id === t.dataset.rem; })[0];
        if (!rem) break;
        data.medLogs.push({
          id: uid(), date: today(), time: nowTime(),
          name: rem.label, dose: '', effect: '', note: '来自提醒', reminderId: rem.id,
          createdAt: Date.now()
        });
        save();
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

      case 'askNotif':
        A('requestNotifPermission');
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
      case 'exportJson':
        closeSheet();
        setTimeout(exportJson, 100);
        break;
      case 'importJson':
        importSheet();
        break;
      case 'doImport':
        doImport();
        break;
      case 'clearAll':
        confirmSheet('清空全部数据？', '所有发作、用药、提醒记录都会被删除，且无法恢复。建议先导出备份。', function () {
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
  });

  /* 图片加载失败兜底 */
  document.addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'IMG') {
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

  /* 返回键（Android 调用） */
  window.__back = function () {
    if (state.sheetOpen) { closeSheet(); return true; }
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

  /* ================= 启动 ================= */
  function boot() {
    state.notif = A('notifPermission') || 'granted';
    renderAll();
    syncReminders();
    /* 浏览器预览时标记 */
    if (!hasAndroid) {
      document.title = '荨情记（预览）';
    }
  }

  boot();
})();
