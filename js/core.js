/* ============================================================
 * Campus Web · 校园生活交友平台
 * core.js —— 数据层 / 工具函数 / 公共组件
 * 纯前端实现，使用 localStorage 模拟数据库
 * ============================================================ */
(function (global) {
  'use strict';

  var KEY = 'campusweb_db_v2';
  var OLD_KEY = 'campusweb_db_v1';
  var SESSION_KEY = 'campusweb_session';
  var LANG_KEY = 'campusweb_lang';

  /* ---------- 工具 ---------- */
  function uid(prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }
  function now() { return Date.now(); }
  /* 本地日期键 YYYY-MM-DD（避免 UTC 换算导致凌晨签到算到前一天） */
  function dateKey(d) {
    var x = d || new Date();
    return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
  }
  function todayKey() { return dateKey(new Date()); }
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function fmtTime(ts) {
    var d = new Date(ts), diff = Date.now() - ts;
    var m = Math.floor(diff / 60000), h = Math.floor(diff / 3600000), day = Math.floor(diff / 86400000);
    if (m < 1) return '刚刚';
    if (m < 60) return m + ' 分钟前';
    if (h < 24) return h + ' 小时前';
    if (day === 1) return '昨天 ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (day < 7) return day + ' 天前';
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }
  function fmtFull(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* 头像：用 emoji + 背景色 */
  var AVATAR_COLORS = ['#FFC0CB', '#00E534', '#FFD93D', '#A78BFA', '#FF8A65', '#4FC3F7', '#F06292', '#81C784'];
  var AVATAR_EMOJIS = ['🐻', '🐱', '🐼', '🦊', '🐨', '🐯', '🦁', '🐰', '🐧', '🦄', '🐸', '🐙'];
  function avatarColor(seed) {
    var s = String(seed || ''), sum = 0;
    for (var i = 0; i < s.length; i++) sum += s.charCodeAt(i);
    return AVATAR_COLORS[sum % AVATAR_COLORS.length];
  }
  function avatarHTML(user, size) {
    size = size || 44;
    if (!user) return '';
    var bg = user.avatarColor || avatarColor(user.nickname || user.studentId);
    var emoji = user.avatar || '🙂';
    return '<span class="avatar" style="width:' + size + 'px;height:' + size + 'px;background:' + esc(bg) + ';font-size:' + Math.round(size * 0.5) + 'px">' + esc(emoji) + '</span>';
  }

  /* ---------- 数据库 ---------- */
  function defaultDB() {
    var t = now();
    var day = 86400000;
    var users = [
      { id: 'u_admin', studentId: 'admin', password: 'admin123', nickname: '教务管理员', avatar: '🛡️', avatarColor: '#333333', bio: '校园平台管理员，维护社区秩序～', tags: ['管理', '校园'], role: 'admin', status: 'active', regTime: t - 200 * day, lastActive: t - 3600000, views: 128, photos: [], theme: 'light' },
      { id: 'u_lin', studentId: '20230101', password: '123456', nickname: '林小满', avatar: '🐻', avatarColor: '#FFC0CB', bio: '设计系 · 喜欢拍照和逛展，记录大学的每一天 📷', tags: ['摄影', '设计', '逛展'], role: 'user', status: 'active', regTime: t - 180 * day, lastActive: t - 5 * 60000, views: 862, photos: [], theme: 'light' },
      { id: 'u_zhou', studentId: '20230215', password: '123456', nickname: '周游记', avatar: '🦊', avatarColor: '#FFD93D', bio: '计算机系 · 咖啡续命中，热爱跑步与代码', tags: ['跑步', '编程', '咖啡'], role: 'user', status: 'active', regTime: t - 150 * day, lastActive: t - 2 * 3600000, views: 534, photos: [], theme: 'light' },
      { id: 'u_chen', studentId: '20230328', password: '123456', nickname: '橙子汽水', avatar: '🐼', avatarColor: '#00E534', bio: '新闻系 · 校园记者，爱吃爱写爱生活', tags: ['美食', '写作', '音乐'], role: 'user', status: 'active', regTime: t - 120 * day, lastActive: t - 40 * 60000, views: 421, photos: [], theme: 'light' },
      { id: 'u_wu', studentId: '20230406', password: '123456', nickname: '吴所谓', avatar: '🐯', avatarColor: '#A78BFA', bio: '体育系 · 篮球队队长，周末一定在球场', tags: ['篮球', '健身', '旅行'], role: 'user', status: 'active', regTime: t - 100 * day, lastActive: t - 6 * 3600000, views: 377, photos: [], theme: 'light' },
      { id: 'u_su', studentId: '20230512', password: '123456', nickname: '苏苏不想起', avatar: '🐰', avatarColor: '#F06292', bio: '外语系 · 追剧读书，偶尔写点小作文', tags: ['阅读', '电影', '学习'], role: 'user', status: 'active', regTime: t - 80 * day, lastActive: t - 25 * 60000, views: 296, photos: [], theme: 'light' },
      { id: 'u_han', studentId: '20230619', password: '123456', nickname: '韩寒同学', avatar: '🐧', avatarColor: '#4FC3F7', bio: '经管系 · 图书馆常驻选手，考证中', tags: ['学习', '考研', '钢琴'], role: 'user', status: 'active', regTime: t - 60 * day, lastActive: t - 12 * 3600000, views: 188, photos: [], theme: 'light' }
    ];
    users.forEach(function (u, i) {
      u.followers = i === 1 ? ['u_zhou', 'u_chen', 'u_su'] : (i === 2 ? ['u_lin', 'u_wu'] : []);
      u.following = [];
    });
    // 补全 following
    users.forEach(function (u) {
      users.forEach(function (o) { if (o.followers.indexOf(u.id) >= 0) u.following.push(o.id); });
    });
    /* 社交名片演示资料（P1） */
    var seedCards = {
      u_lin: { intent: '想认识同样喜欢摄影、逛展和 citywalk 的同学，周末可以一起出片、一起吃饭～', lookingFor: ['摄影搭子', '周末 citywalk', '探店搭子'], availability: ['周三下午', '周五晚上', '周末全天'], skillsHave: ['摄影', '海报排版', '穿搭'], skillsWant: ['视频剪辑', '日语', '滑板'] },
      u_zhou: { intent: '正在找固定自习与晨跑搭子，也欢迎一起聊项目、喝咖啡 ☕', lookingFor: ['自习搭子', '晨跑搭子', '编程队友'], availability: ['每天 19:00 后', '周末上午'], skillsHave: ['编程', '跑步', '咖啡'], skillsWant: ['摄影', '英语口语'] },
      u_chen: { intent: '爱吃爱写爱生活，想找饭搭子和校园探店伙伴 🍰', lookingFor: ['饭搭子', '探店搭子', '写作搭子'], availability: ['中午', '周末'], skillsHave: ['写作', '美食探店', '音乐'], skillsWant: ['摄影', '视频剪辑'] },
      u_wu: { intent: '球场常驻，周末约球、约健身都欢迎 🏀', lookingFor: ['篮球搭子', '健身搭子'], availability: ['周三下午', '周末全天'], skillsHave: ['篮球', '健身', '旅行'], skillsWant: ['海报排版', '摄影'] },
      u_su: { intent: '图书馆和电影爱好者，想找安静看书、交流书影音的朋友 📖', lookingFor: ['自习搭子', '观影搭子'], availability: ['周二/周四下午', '周末晚上'], skillsHave: ['阅读', '电影', '学习'], skillsWant: ['日语', '滑板'] },
      u_han: { intent: '图书馆常驻选手，一起刷题、一起考证，互相监督 📚', lookingFor: ['考研搭子', '自习搭子'], availability: ['每天 19:00-22:00'], skillsHave: ['学习', '考研', '钢琴'], skillsWant: ['编程', '摄影'] }
    };
    users.forEach(function (u) {
      u.card = seedCards[u.id] || { intent: '', lookingFor: [], availability: [], skillsHave: [], skillsWant: [] };
    });

    function post(id, authorId, content, images, topics, visibility, agoHours, likes, comments, reposts, collects) {
      return {
        id: id, authorId: authorId, content: content, images: images || [], topics: topics || [],
        visibility: visibility || 'public', time: t - agoHours * 3600000,
        likes: likes || [], comments: comments || [], reposts: reposts || 0, collects: collects || []
      };
    }
    var posts = [
      post('p1', 'u_lin', '终于等到学校樱花开啦！🌸 每年这个时候都要来这里拍一组，今年的天空格外蓝。 voting：你觉得晴天好看还是阴天好看？',
        ['grad-1'], ['校园日常', '摄影打卡'], 'public', 2,
        ['u_zhou', 'u_chen', 'u_su', 'u_wu', 'u_han'],
        [{ id: 'c1', authorId: 'u_chen', content: '构图绝了！求带飞 📷', time: t - 1 * 3600000 }, { id: 'c2', authorId: 'u_su', content: '阴天才有氛围感哈哈', time: t - 30 * 60000 }], 3, ['u_zhou']),
      post('p2', 'u_zhou', '凌晨两点的实验室，咖啡是续命的。项目终于跑通了，记录一下这历史性时刻 ☕💻 #程序员的日常',
        ['grad-2'], ['学习日常', '编程'], 'public', 5,
        ['u_lin', 'u_wu', 'u_han'],
        [{ id: 'c3', authorId: 'u_lin', content: '太拼啦注意休息！', time: t - 3 * 3600000 }], 1, []),
      post('p3', 'u_chen', '食堂新出的草莓蛋糕只要 8 块钱！！🍰 强烈推荐给各位，甜度刚好，吃完幸福感拉满。',
        ['grad-3'], ['校园美食', '探店'], 'public', 8,
        ['u_lin', 'u_zhou', 'u_su', 'u_wu', 'u_han', 'u_admin'],
        [{ id: 'c4', authorId: 'u_wu', content: '明天就去冲！', time: t - 6 * 3600000 }, { id: 'c5', authorId: 'u_zhou', content: '已打卡，确实好吃 😋', time: t - 4 * 3600000 }, { id: 'c6', authorId: 'u_lin', content: '求食堂名字～', time: t - 2 * 3600000 }], 8, ['u_lin', 'u_su']),
      post('p4', 'u_wu', '周末篮球赛，我们队逆风翻盘拿了冠军！🏀 感谢每一位队友，这就是团队的力量。',
        ['grad-4'], ['运动日常', '篮球'], 'public', 26,
        ['u_lin', 'u_zhou', 'u_chen'],
        [{ id: 'c7', authorId: 'u_zhou', content: '恭喜恭喜！下次带我一个', time: t - 20 * 3600000 }], 2, []),
      post('p5', 'u_su', '分享最近在读的一本书《也许你该找个人聊聊》，在图书馆坐了一下午，有被治愈到。📖',
        ['grad-5'], ['读书笔记', '学习日常'], 'public', 30,
        ['u_lin', 'u_chen'], [], 0, ['u_lin']),
      post('p6', 'u_han', '图书馆自习打卡第 30 天 ✌️ 从一开始的坐不住到现在每天来报到，坚持真的会有回报。一起加油！',
        ['grad-6'], ['学习日常', '打卡签到'], 'public', 50,
        ['u_zhou', 'u_su'], [{ id: 'c8', authorId: 'u_su', content: '一起加油！', time: t - 40 * 3600000 }], 0, []),
      post('p7', 'u_lin', '（仅好友可见）和室友们的深夜火锅局，太快乐了！🍲 这种日子要好好珍惜。',
        ['grad-7'], ['校园日常'], 'friends', 72,
        ['u_chen'], [], 0, []),
      post('p8', 'u_chen', '今天的晚霞染红了整片天，下课路上随手一拍，分享给你们。🌇',
        ['grad-8'], ['摄影打卡', '校园日常'], 'public', 96,
        ['u_lin', 'u_zhou', 'u_su', 'u_wu', 'u_han'],
        [{ id: 'c9', authorId: 'u_lin', content: '像油画一样！', time: t - 90 * 3600000 }], 5, ['u_lin'])
    ];

    return {
      users: users,
      posts: posts,
      checkins: [
        { userId: 'u_han', date: new Date().toISOString().slice(0, 10) },
        { userId: 'u_lin', date: new Date().toISOString().slice(0, 10) },
        { userId: 'u_zhou', date: new Date(Date.now() - day).toISOString().slice(0, 10) }
      ],
      /* P1 认识申请：预置一条来自周游记的待处理申请，便于登录演示账号体验 */
      applyRequests: [
        { id: 'r_seed_1', from: 'u_wu', to: 'u_lin', reason: '看到你拍的樱花，想约周末一起去植物园拍人像～', common: '都爱摄影 · 2 个共同兴趣', goal: '周末一起拍照 / 逛展', time: t - 40 * 60000, status: 'pending' }
      ],
      /* P3 浏览足迹 */
      visits: [
        { userId: 'u_lin', postId: 'p3', time: t - 35 * 60000 },
        { userId: 'u_lin', postId: 'p2', time: t - 5 * 3600000 }
      ],
      /* P5 草稿箱 */
      drafts: [
        { id: 'd_seed_1', authorId: 'u_lin', content: '期末周图书馆三楼组队自习，每天 19:00-22:00，有一起的吗？📚', images: [], topics: ['学习日常'], visibility: 'public', authorMood: '', time: t - 4 * 3600000 },
        { id: 'd_seed_2', authorId: 'u_lin', content: '周日约拍企划：樱花大道 + 老教学楼，自带相机，互出片～', images: ['grad-1'], topics: ['摄影打卡'], visibility: 'public', authorMood: '🤩 激动', time: t - 20 * 3600000 }
      ]
    };
  }
  /* 旧数据无缝补齐新字段，保证 v2 数据库升级后不丢数据 */
  function ensureSchema(d) {
    if (!d || !Array.isArray(d.users) || !Array.isArray(d.posts)) return d;
    if (!Array.isArray(d.checkins)) d.checkins = [];
    if (!Array.isArray(d.visits)) d.visits = [];
    if (!Array.isArray(d.drafts)) d.drafts = [];
    if (!Array.isArray(d.applyRequests)) d.applyRequests = [];
    d.posts.forEach(function (p) { if (typeof p.pinned !== 'boolean') p.pinned = false; });
    d.users.forEach(function (u) {
      if (!u.card || typeof u.card !== 'object') u.card = {};
      ['intent', 'lookingFor', 'availability', 'skillsHave', 'skillsWant'].forEach(function (k) {
        if (Array.isArray(u.card[k])) return;
        if (typeof u.card[k] !== 'string') u.card[k] = (k === 'intent') ? '' : [];
      });
    });
    return d;
  }

  /* 缓存：同一页面会话内返回同一对象引用，保证各 API 修改的是同一份数据；
     页面跳转时重新加载脚本，会从 localStorage 重新读取，跨页数据依然持久化 */
  var _cache = null, _cacheRaw = null;
  /* 校验数据结构是否合法，非法则返回 null 触发重建 */
  function isValid(d) {
    return !!(d && Array.isArray(d.users) && Array.isArray(d.posts) && Array.isArray(d.checkins) &&
      d.users.length > 0 && d.users.every(function (u) { return u && typeof u.id === 'string' && Array.isArray(u.followers) && Array.isArray(u.following); }));
  }
  /* 确保管理员账号存在且状态正常，防止后台被锁死 */
  function healAdmin(d) {
    var admin = d.users.filter(function (u) { return u.role === 'admin'; })[0];
    if (!admin) {
      admin = { id: 'u_admin', studentId: 'admin', password: 'admin123', nickname: '教务管理员', avatar: '🛡️',
        avatarColor: '#333333', bio: '校园平台管理员，维护社区秩序～', tags: ['管理', '校园'], role: 'admin',
        status: 'active', regTime: Date.now(), lastActive: Date.now(), views: 0, photos: [], theme: 'light', followers: [], following: [] };
      d.users.unshift(admin);
    } else { admin.status = 'active'; admin.password = 'admin123'; admin.studentId = 'admin'; }
  }
  function readRaw() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function load() {
    var raw = readRaw();
    /* 兼容旧版本数据：若 v2 不存在但 v1 存在且合法，则迁移过来 */
    if (!raw) {
      var old = null;
      try { old = localStorage.getItem(OLD_KEY); } catch (e) {}
      if (old) { try { var od = JSON.parse(old); if (isValid(od)) raw = old; } catch (e) {} }
    }
    if (raw) {
      try {
        var parsed = JSON.parse(raw);
        if (isValid(parsed)) {
          healAdmin(parsed);
          ensureSchema(parsed);
          _cache = parsed; _cacheRaw = JSON.stringify(parsed);
          try { localStorage.setItem(KEY, _cacheRaw); } catch (e) {}
          return _cache;
        }
      } catch (e) { /* 数据损坏，走下方重建 */ }
    }
    return resetAll();
  }
  var lastSaveError = false;
  function save(d) {
    _cache = d;
    try {
      _cacheRaw = JSON.stringify(d);
      localStorage.setItem(KEY, _cacheRaw);
      lastSaveError = false;
    } catch (e) { lastSaveError = true; }
    if (!lastSaveError && typeof global.CWCloudNotifySave === 'function') {
      try { global.CWCloudNotifySave(); } catch (e) {}
    }
    return !lastSaveError;
  }
  function saveOK() { return !lastSaveError; }
  /* 每次取库时检测其它标签页是否写入了新数据，避免旧内存快照把数据覆盖回去 */
  function db() {
    var raw = readRaw();
    if (_cache && isValid(_cache)) {
      if (raw === _cacheRaw) return _cache;
      if (raw) {
        try {
          var d = JSON.parse(raw);
          if (isValid(d)) {
            ensureSchema(d); _cache = d; _cacheRaw = JSON.stringify(d);
            if (_cacheRaw !== raw) { try { localStorage.setItem(KEY, _cacheRaw); } catch (e) {} }
            return _cache;
          }
        } catch (e) {}
      }
    }
    return load();
  }
  /* 强制重置为干净的种子数据（供用户手动恢复演示环境） */
  function resetAll() {
    _cache = ensureSchema(defaultDB());
    _cacheRaw = JSON.stringify(_cache);
    lastSaveError = false;
    try {
      localStorage.setItem(KEY, _cacheRaw);
      localStorage.removeItem(OLD_KEY);
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem('campusweb_remember');
    } catch (e) {}
    if (typeof global.CWCloudNotifySave === 'function') {
      try { global.CWCloudNotifySave(); } catch (e) {}
    }
    return _cache;
  }

  /* ---------- 会话 ---------- */
  function getSession() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
  }
  function setSession(userId) {
    try {
      if (userId) {
        var s = JSON.stringify({ userId: userId, time: now() });
        localStorage.setItem(SESSION_KEY, s);
        return localStorage.getItem(SESSION_KEY) === s;
      }
      localStorage.removeItem(SESSION_KEY);
      return true;
    } catch (e) { return false; }
  }
  function currentUser() {
    var s = getSession(); if (!s || !s.userId) return null;
    var u = getUser(s.userId);
    if (!u) { try { localStorage.removeItem(SESSION_KEY); } catch (e) {} return null; }
    return u;
  }
  function isAdmin() { var u = currentUser(); return !!(u && u.role === 'admin'); }

  /* ---------- 用户 API ---------- */
  function getUsers() { return db().users; }
  function getUser(id) { return getUsers().filter(function (u) { return u.id === id; })[0] || null; }
  function getUserByStudent(sid) { return getUsers().filter(function (u) { return u.studentId === sid; })[0] || null; }
  function findUser(sid, pwd) {
    var u = getUserByStudent(sid);
    return (u && u.password === pwd && u.status !== 'banned') ? u : null;
  }
  function createUser(data) {
    var database = db();
    var u = {
      id: uid('u'), studentId: data.studentId, password: data.password,
      nickname: data.nickname, avatar: data.avatar || '🙂', avatarColor: data.avatarColor || avatarColor(data.nickname),
      bio: data.bio || '', tags: data.tags || [], role: 'user', status: 'active',
      regTime: now(), lastActive: now(), views: 0, photos: [], theme: 'light', followers: [], following: []
    };
    database.users.push(u); save(database); return u;
  }
  function updateUser(id, patch) {
    var database = db();
    var u = getUser(id); if (!u) return null;
    Object.keys(patch).forEach(function (k) { u[k] = patch[k]; });
    save(database); return u;
  }
  function setStatus(id, status) { return updateUser(id, { status: status }); }
  function resetProfile(id) {
    var database = db(); var u = getUser(id); if (!u) return null;
    u.bio = ''; u.tags = []; u.avatar = '🙂'; u.avatarColor = avatarColor(u.nickname); u.photos = [];
    save(database); return u;
  }
  function touchUser(id) {
    var database = db(); var u = getUser(id); if (!u) return;
    u.lastActive = now(); u.views = (u.views || 0) + 1; save(database);
  }

  /* ---------- 动态 API ---------- */
  function getPosts() { return db().posts; }
  function getPost(id) { return getPosts().filter(function (p) { return p.id === id; })[0] || null; }
  function createPost(data) {
    var database = db();
    var p = {
      id: uid('p'), authorId: data.authorId, content: data.content, images: data.images || [],
      topics: data.topics || [], visibility: data.visibility || 'public', time: now(),
      likes: [], comments: [], reposts: 0, collects: []
    };
    if (data.authorMood) p.authorMood = data.authorMood;
    if (data.originalId) p.originalId = data.originalId;
    if (data.parentId) p.parentId = data.parentId;
    if (p.originalId) {
      var source = getPost(p.parentId || p.originalId);
      if (source && canSee(p, getUser(source.authorId))) notify(database, 'repost', p.authorId, source.authorId, p.id);
    }
    database.posts.unshift(p); save(database); return p;
  }
  function deletePost(id, userId) {
    var database = db(); var p = getPost(id);
    if (!p || p.authorId !== userId) return false;
    [p.originalId, p.parentId].forEach(function (ref) {
      var source = ref && getPost(ref);
      if (source) source.reposts = Math.max(0, source.reposts - 1);
    });
    database.notices = (database.notices || []).filter(function (item) { return item.postId !== id; });
    database.posts = database.posts.filter(function (x) { return x.id !== id; });
    save(database); return true;
  }
  function updatePost(id, userId, patch) {
    var database = db(), p = getPost(id), viewer = currentUser();
    if (!viewer || viewer.id !== userId || !p || p.authorId !== userId) return false;
    var keys = p.originalId ? ['content', 'visibility'] : ['content', 'topics', 'visibility', 'images', 'authorMood'];
    var next = Object.assign({}, p);
    keys.forEach(function (key) { if (patch[key] !== undefined) next[key] = patch[key]; });
    if (!next.content.trim() || next.images.length > 9 ||
        !['public', 'friends', 'private'].includes(next.visibility)) return false;
    if (keys.some(function (key) {
      return key !== 'visibility' && patch[key] !== undefined &&
        JSON.stringify(p[key] || '') !== JSON.stringify(next[key] || '');
    })) next.editedAt = now();
    var posts = database.posts.map(function (item) { return item.id === id ? next : item; });
    return save(Object.assign({}, database, { posts: posts }));
  }
  /* 可见性：游客只能看 public；登录用户可看 public + 自己的 friends/private + 好友的 friends */
  function canSee(post, viewer) {
    if (post.visibility === 'public') return true;
    if (!viewer) return false;
    if (post.authorId === viewer.id) return true;
    if (post.visibility === 'friends') return isFollowing(viewer.id, post.authorId) && isFollowing(post.authorId, viewer.id);
    return false;
  }
  function visiblePosts(viewer) {
    return getPosts().filter(function (p) { return canSee(p, viewer); })
      .sort(function (a, b) { return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || b.time - a.time; });
  }

  /* ---------- 互动 API ---------- */
  // 通知与触发它的互动一起保存，只记录引用，展示时重新检查可见性。
  function notify(data, kind, from, to, postId, commentId, remove) {
    if (from === to) return;
    var list = (data.notices || []).filter(function (item) {
      return !(item.kind === kind && item.from === from && item.to === to &&
        item.postId === postId && item.commentId === commentId);
    });
    if (!remove) list.unshift({ id: uid('n'), kind: kind, from: from, to: to,
      postId: postId, commentId: commentId, time: now(), read: false });
    data.notices = list;
  }

  function notices() {
    var viewer = currentUser();
    if (!viewer) return [];
    var data = db();
    var posts = new Map(data.posts.map(function (p) { return [p.id, p]; }));
    return (data.notices || []).filter(function (item) {
      if (item.to !== viewer.id) return false;
      if (!item.postId) return true;
      var post = posts.get(item.postId);
      return post && canSee(post, viewer) &&
        (!item.commentId || post.comments.some(function (c) { return c.id === item.commentId; }));
    });
  }

  function markNotices(id) {
    var items = notices().filter(function (item) { return !item.read && (!id || item.id === id); });
    if (!items.length) return true;
    items.forEach(function (item) { item.read = true; });
    return save(db());
  }

  function conversations() {
    var viewer = currentUser();
    if (!viewer) return [];
    return (db().messages || []).filter(function (m) { return m.from === viewer.id || m.to === viewer.id; });
  }

  function sendMessage(from, to, content) {
    var viewer = currentUser(), peer = getUser(to);
    if (!viewer || viewer.id !== from || !peer || from === to ||
        viewer.status !== 'active' || peer.status !== 'active' || !content.trim() || content.length > 500) return false;
    var data = db();
    var message = { id: uid('dm'), from: from, to: to, text: content.trim(), time: now(), read: false };
    return save(Object.assign({}, data, { messages: (data.messages || []).concat(message) }));
  }

  function readChat(from) {
    var viewer = currentUser();
    if (!viewer) return false;
    var incoming = conversations().filter(function (m) { return m.from === from && m.to === viewer.id && !m.read; });
    if (!incoming.length) return true;
    incoming.forEach(function (m) { m.read = true; });
    return save(db());
  }

  function unreadChatCount() {
    var viewer = currentUser();
    return conversations().filter(function (m) { return m.to === viewer.id && !m.read; }).length;
  }

  function unreadCount() {
    var u = currentUser();
    var pending = u ? (db().applyRequests || []).filter(function (a) {
      return a.to === u.id && a.status === 'pending';
    }).length : 0;
    return unreadChatCount() + notices().filter(function (item) { return !item.read; }).length + pending;
  }

  function toggleLike(postId, userId) {
    var database = db(); var p = getPost(postId); if (!p) return false;
    var i = p.likes.indexOf(userId);
    notify(database, 'like', userId, p.authorId, postId, null, i >= 0);
    if (i >= 0) p.likes.splice(i, 1); else p.likes.push(userId);
    save(database); return i < 0;
  }
  function toggleCollect(postId, userId) {
    var database = db(); var p = getPost(postId); if (!p) return false;
    var i = p.collects.indexOf(userId);
    if (i >= 0) p.collects.splice(i, 1); else p.collects.push(userId);
    save(database); return i < 0;
  }
  function repostSource(post) {
    if (!post || post.visibility !== 'public') return null;
    var root = post.originalId ? getPost(post.originalId) : post;
    return root && root.visibility === 'public' ? root : null;
  }

  function repost(postId, viewerId, text, scope) {
    var viewer = currentUser();
    if (!viewer || viewer.id !== viewerId) return '登录账号已变更，请刷新页面';
    var post = getPost(postId);
    var root = repostSource(post);
    if (!root) return '动态已删除或不再公开，无法转发';
    if (['public', 'friends', 'private'].indexOf(scope) < 0) return '请选择可见范围';
    // 原动态统计全部转发，转发动态只统计直接转发。与新动态一次写入。
    root.reposts++;
    if (post !== root) post.reposts++;
    createPost({
      authorId: viewerId, originalId: root.id, parentId: post !== root ? post.id : null,
      content: text.trim() || '转发动态', visibility: scope
    });
    return saveOK() ? '' : '保存失败，请检查浏览器存储空间';
  }
  /* 心情回应：moods = { '❤️': [userId,...], ... }，一人一心情，点同款取消 */
  var MOODS = ['❤️', '😂', '😮', '😢', '🔥', '👏'];
  function getMoods(post) {
    if (!post) return {};
    if (!post.moods || typeof post.moods !== 'object') post.moods = {};
    return post.moods;
  }
  function myMood(post, userId) {
    var m = getMoods(post);
    for (var i = 0; i < MOODS.length; i++) if (m[MOODS[i]] && m[MOODS[i]].indexOf(userId) >= 0) return MOODS[i];
    return '';
  }
  function setMood(postId, userId, mood) {
    var database = db();
    var p = getPost(postId); if (!p || MOODS.indexOf(mood) < 0) return '';
    var m = getMoods(p);
    var prev = myMood(p, userId);
    if (prev) { var pi = m[prev].indexOf(userId); if (pi >= 0) m[prev].splice(pi, 1); }
    var added = prev !== mood;
    if (added) { if (!m[mood]) m[mood] = []; m[mood].push(userId); }
    save(database);
    return added ? mood : '';
  }
  function commentPost(postId, userId) {
    var viewer = currentUser(), post = getPost(postId);
    return viewer && viewer.id === userId && post && canSee(post, viewer) ? post : null;
  }

  function addComment(postId, userId, content, replyTo) {
    var database = db(), post = commentPost(postId, userId);
    content = content.trim();
    if (!post || !content || content.length > 200) return null;
    var comment = { id: uid('c'), authorId: userId, content: content, time: now(), likes: [] };
    var parent;
    if (replyTo) {
      parent = post.comments.find(function (item) { return item.id === replyTo; });
      if (!parent) return null;
      comment.replyTo = parent.id;
      comment.threadId = parent.threadId || parent.id;
    }
    if (parent) notify(database, 'reply', userId, parent.authorId, postId, comment.id);
    if (!parent || parent.authorId !== post.authorId) notify(database, 'comment', userId, post.authorId, postId, comment.id);
    post.comments.push(comment);
    return save(database) ? comment : null;
  }

  function toggleCommentLike(postId, commentId, userId) {
    var database = db(), post = commentPost(postId, userId);
    if (!post) return false;
    var comment = post.comments.find(function (item) { return item.id === commentId; });
    if (!comment) return false;
    var likes = comment.likes || [];
    notify(database, 'commentLike', userId, comment.authorId, postId, commentId, likes.includes(userId));
    comment.likes = likes.includes(userId) ? likes.filter(function (id) { return id !== userId; }) : likes.concat(userId);
    return save(database);
  }

  function deleteComment(postId, commentId, userId) {
    var database = db(), post = commentPost(postId, userId);
    if (!post) return false;
    var index = post.comments.findIndex(function (item) {
      return item.id === commentId && item.authorId === userId;
    });
    if (index < 0) return false;
    database.notices = (database.notices || []).filter(function (item) {
      return item.postId !== postId || item.commentId !== commentId;
    });
    post.comments.splice(index, 1);
    return save(database);
  }
  function isFollowing(me, target) {
    var u = getUser(me); return !!(u && u.following.indexOf(target) >= 0);
  }
  function toggleFollow(me, target) {
    if (me === target) return false;
    var database = db(); var a = getUser(me), b = getUser(target); if (!a || !b) return false;
    var i = a.following.indexOf(target);
    notify(database, 'follow', me, target, null, null, i >= 0);
    if (i >= 0) { a.following.splice(i, 1); var j = b.followers.indexOf(me); if (j >= 0) b.followers.splice(j, 1); }
    else { a.following.push(target); b.followers.push(me); }
    save(database); return i < 0;
  }
  function postsByUser(userId, viewer) { return visiblePosts(viewer).filter(function (p) { return p.authorId === userId; }); }
  function hotPosts(n) {
    var arr = getPosts().filter(function (p) { return p.visibility === 'public'; });
    arr.sort(function (a, b) { return (b.likes.length + b.comments.length * 2 + b.reposts) - (a.likes.length + a.comments.length * 2 + a.reposts); });
    return arr.slice(0, n || 5);
  }
  function feedFor(viewer) {
    if (viewer && qs('#feed-mode') && qs('#feed-mode').value === 'following') {
      return visiblePosts(viewer).filter(function (p) { return p.authorId === viewer.id || isFollowing(viewer.id, p.authorId); });
    }
    return visiblePosts(viewer);
  }
  function recommendUsers(viewer, n) {
    var arr = getUsers().filter(function (u) { return u.status === 'active' && u.role !== 'admin' && (!viewer || u.id !== viewer.id); });
    if (viewer) arr.sort(function (a, b) {
      var at = a.tags.filter(function (t) { return viewer.tags.indexOf(t) >= 0; }).length;
      var bt = b.tags.filter(function (t) { return viewer.tags.indexOf(t) >= 0; }).length;
      return bt - at || b.followers.length - a.followers.length;
    });
    else arr.sort(function (a, b) { return b.followers.length - a.followers.length; });
    return arr.slice(0, n || 4);
  }
  function topicUrl(tag) {
    return 'index.html?topic=' + encodeURIComponent(tag) + '#feedList';
  }
  function postTopics(post) {
    var inline = (post.content.match(/#[^\s#]+/g) || []).map(function (tag) { return tag.slice(1); });
    return Array.from(new Set(post.topics.concat(inline)));
  }
  function search(keyword) {
    var kw = keyword.trim().toLowerCase(); if (!kw) return { users: [], posts: [] };
    var users = getUsers().filter(function (u) { return (u.nickname + u.studentId + u.bio + u.tags.join('')).toLowerCase().indexOf(kw) >= 0 && u.status === 'active'; });
    var posts = getPosts().filter(function (p) { return (p.content + p.topics.join('')).toLowerCase().indexOf(kw) >= 0 && p.visibility === 'public'; });
    return { users: users, posts: posts };
  }
  function checkinsOf(userId) {
    return db().checkins.filter(function (c) { return c.userId === userId; })
      .map(function (c) { return c.date; }).sort();
  }
  function checkinStats(userId) {
    var dates = checkinsOf(userId);
    var set = {};
    dates.forEach(function (d) { set[d] = true; });
    var nowD = new Date();
    var monthPrefix = nowD.getFullYear() + '-' + pad(nowD.getMonth() + 1) + '-';
    var monthCount = dates.filter(function (d) { return d.indexOf(monthPrefix) === 0; }).length;
    /* 连续签到：今天未签则从昨天起往前逐日回溯 */
    var streak = 0;
    var cur = new Date(nowD.getFullYear(), nowD.getMonth(), nowD.getDate());
    if (!set[dateKey(cur)]) cur.setDate(cur.getDate() - 1);
    while (set[dateKey(cur)]) { streak++; cur.setDate(cur.getDate() - 1); }
    return { today: !!set[todayKey()], monthCount: monthCount, streak: streak, total: dates.length, dates: set, todayKey: todayKey() };
  }
  function doCheckin(userId) {
    var database = db(); var today = todayKey();
    var exists = database.checkins.some(function (c) { return c.userId === userId && c.date === today; });
    if (exists) return false;
    database.checkins.push({ userId: userId, date: today }); save(database); return true;
  }
  function checkedToday(userId) {
    var today = todayKey();
    return db().checkins.some(function (c) { return c.userId === userId && c.date === today; });
  }

  /* ---------- P3 浏览足迹与互动索引 ---------- */
  function recordVisit(postId, userId) {
    if (!userId || !getPost(postId)) return false;
    var database = db();
    database.visits = (database.visits || []).filter(function (x) {
      return !(x.userId === userId && x.postId === postId);
    });
    database.visits.unshift({ userId: userId, postId: postId, time: now() });
    database.visits = database.visits.slice(0, 300);
    return save(database);
  }
  function visitsOf(userId) {
    return (db().visits || []).filter(function (x) { return x.userId === userId; })
      .sort(function (a, b) { return b.time - a.time; });
  }
  function removeVisit(userId, postId) {
    var database = db();
    database.visits = (database.visits || []).filter(function (x) {
      return !(x.userId === userId && x.postId === postId);
    });
    return save(database);
  }
  function clearVisits(userId) {
    var database = db();
    database.visits = (database.visits || []).filter(function (x) { return x.userId !== userId; });
    return save(database);
  }
  function likedPostsOf(userId) {
    return getPosts().filter(function (p) { return p.likes.indexOf(userId) >= 0; })
      .sort(function (a, b) { return b.time - a.time; });
  }

  /* ---------- P5 草稿箱与置顶 ---------- */
  function getDrafts(userId) {
    return (db().drafts || []).filter(function (x) { return x.authorId === userId; })
      .sort(function (a, b) { return b.time - a.time; });
  }
  function getDraft(id) {
    return (db().drafts || []).filter(function (x) { return x.id === id; })[0] || null;
  }
  function saveDraft(data) {
    var database = db();
    if (!data.content || !data.content.trim()) return null;
    if (data.id) database.drafts = (database.drafts || []).filter(function (x) { return x.id !== data.id; });
    var item = {
      id: data.id || uid('d'), authorId: data.authorId, content: data.content.trim(),
      images: data.images || [], topics: data.topics || [], visibility: data.visibility || 'public',
      authorMood: data.authorMood || '', time: now()
    };
    database.drafts.unshift(item);
    database.drafts = database.drafts.slice(0, 60);
    return save(database) ? item : null;
  }
  function deleteDraft(id, userId) {
    var database = db();
    database.drafts = (database.drafts || []).filter(function (x) {
      return !(x.id === id && x.authorId === userId);
    });
    return save(database);
  }
  function publishDraft(id, userId) {
    var draft = getDraft(id);
    if (!draft || draft.authorId !== userId) return null;
    var created = createPost({
      authorId: userId, content: draft.content, images: draft.images,
      topics: draft.topics, visibility: draft.visibility, authorMood: draft.authorMood
    });
    if (created) deleteDraft(id, userId);
    return created;
  }
  function togglePin(id, userId) {
    var database = db(), p = getPost(id);
    if (!p || p.authorId !== userId) return false;
    p.pinned = !p.pinned;
    return save(database);
  }

  /* ---------- P1 社交名片与认识申请 ---------- */
  function commonEvidence(viewer, target) {
    if (!viewer || !target) return [];
    var mutual = getUsers().filter(function (u) {
      return u.id !== viewer.id && u.id !== target.id &&
        isFollowing(viewer.id, u.id) && isFollowing(target.id, u.id);
    });
    var sharedTags = (viewer.tags || []).filter(function (t) {
      return (target.tags || []).indexOf(t) >= 0;
    });
    var out = [];
    if (mutual.length) out.push(mutual.length + ' 位共同关注');
    if (sharedTags.length) out.push(sharedTags.length + ' 个共同兴趣');
    return out;
  }
  function sendApply(from, to, reason, common, goal) {
    var database = db();
    if (from === to || !getUser(from) || !getUser(to) || !reason || !reason.trim()) return null;
    var dup = (database.applyRequests || []).some(function (a) {
      return a.from === from && a.to === to && a.status === 'pending';
    });
    if (dup) return null;
    var req = { id: uid('r'), from: from, to: to, reason: reason.trim(),
      common: common || '', goal: goal || '', time: now(), status: 'pending' };
    database.applyRequests.unshift(req);
    return save(database) ? req : null;
  }
  function appliesFor(userId) {
    return (db().applyRequests || []).filter(function (a) { return a.to === userId; })
      .sort(function (a, b) { return b.time - a.time; });
  }
  function appliesBy(userId) {
    return (db().applyRequests || []).filter(function (a) { return a.from === userId; })
      .sort(function (a, b) { return b.time - a.time; });
  }
  function applyBetween(a, b) {
    return (db().applyRequests || []).filter(function (r) {
      return (r.from === a && r.to === b) || (r.from === b && r.to === a);
    }).sort(function (x, y) { return y.time - x.time; })[0] || null;
  }
  function respondApply(id, userId, accept) {
    var database = db();
    var req = (database.applyRequests || []).filter(function (x) { return x.id === id && x.to === userId; })[0];
    if (!req || req.status !== 'pending') return false;
    req.status = accept ? 'accepted' : 'declined';
    req.respondTime = now();
    if (accept) {
      var a = getUser(req.from), b = getUser(req.to);
      if (a && b) {
        if (a.following.indexOf(b.id) < 0) { a.following.push(b.id); b.followers.push(a.id); }
        if (b.following.indexOf(a.id) < 0) { b.following.push(a.id); a.followers.push(b.id); }
        notify(database, 'follow', a.id, b.id, null);
        database.messages = database.messages || [];
        database.messages.push({
          id: uid('m'), from: b.id, to: a.id,
          text: '我们互相认识啦 ✨ 可以聊聊「' + (req.goal || '校园生活') + '」，也可以直接私信我～',
          time: now(), read: false
        });
      }
    }
    return save(database);
  }

  /* ---------- P8 校园年度回忆（纯本地聚合） ---------- */
  function annualReport(userId) {
    var database = db(), year = new Date().getFullYear(), start = new Date(year, 0, 1).getTime();
    var mine = getPosts().filter(function (p) { return p.authorId === userId && p.time >= start; });
    var likesReceived = mine.reduce(function (s, p) { return s + p.likes.length; }, 0);
    var commentsReceived = mine.reduce(function (s, p) { return s + p.comments.length; }, 0);
    var collectsReceived = mine.reduce(function (s, p) { return s + p.collects.length; }, 0);
    var peers = {};
    mine.forEach(function (p) {
      p.likes.forEach(function (uid) { if (uid !== userId) peers[uid] = (peers[uid] || 0) + 2; });
      p.comments.forEach(function (c) { if (c.authorId !== userId) peers[c.authorId] = (peers[c.authorId] || 0) + 3; });
    });
    getPosts().forEach(function (p) {
      if (p.authorId === userId) return;
      if (p.likes.indexOf(userId) >= 0) peers[p.authorId] = (peers[p.authorId] || 0) + 1;
      p.comments.forEach(function (c) { if (c.authorId === userId) peers[p.authorId] = (peers[p.authorId] || 0) + 2; });
    });
    var topPeerId = Object.keys(peers).sort(function (a, b) { return peers[b] - peers[a]; })[0];
    var months = new Array(12).fill(0);
    mine.forEach(function (p) { months[new Date(p.time).getMonth()] += 1; });
    (database.checkins || []).forEach(function (c) {
      if (c.userId === userId && c.date.indexOf(year + '-') === 0) months[(+c.date.slice(5, 7)) - 1] += 0.5;
    });
    months = months.map(function (v) { return Math.round(v * 2) / 2; });
    var topics = {};
    mine.forEach(function (p) { (p.topics || []).forEach(function (tag) { topics[tag] = (topics[tag] || 0) + 1; }); });
    var keywords = Object.keys(topics).sort(function (a, b) { return topics[b] - topics[a]; }).slice(0, 4);
    var top = mine.slice().sort(function (a, b) {
      return (b.likes.length + b.comments.length * 2) - (a.likes.length + a.comments.length * 2);
    })[0];
    var checkin = checkinStats(userId);
    return {
      year: year, posts: mine.length, likesReceived: likesReceived,
      commentsReceived: commentsReceived, collectsReceived: collectsReceived,
      streak: checkin.streak, totalCheckins: checkin.total,
      visits: visitsOf(userId).length,
      likesGiven: getPosts().filter(function (p) { return p.likes.indexOf(userId) >= 0; }).length,
      topPeer: topPeerId ? getUser(topPeerId) : null,
      months: months, keywords: keywords, top: top
    };
  }

  /* ---------- 配图：用 CSS 渐变 + emoji 模拟校园照片（免外部图片依赖） ---------- */
  var COVERS = {
    'grad-1': { emoji: '🌸', g: 'linear-gradient(135deg,#ffd1dc,#ffb6c1 45%,#a8e6ff)' },
    'grad-2': { emoji: '💻', g: 'linear-gradient(135deg,#2b2b40,#4a4a6a 55%,#6b6b9a)' },
    'grad-3': { emoji: '🍰', g: 'linear-gradient(135deg,#ffe0ec,#ffc0cb 50%,#fff3c4)' },
    'grad-4': { emoji: '🏀', g: 'linear-gradient(135deg,#ffb74d,#ff8a65 50%,#e64a19)' },
    'grad-5': { emoji: '📖', g: 'linear-gradient(135deg,#c8e6c9,#a5d6a7 50%,#fff9c4)' },
    'grad-6': { emoji: '📚', g: 'linear-gradient(135deg,#b3e5fc,#81d4fa 50%,#e1f5fe)' },
    'grad-7': { emoji: '🍲', g: 'linear-gradient(135deg,#ffcc80,#ffab91 50%,#ff8a65)' },
    'grad-8': { emoji: '🌇', g: 'linear-gradient(135deg,#ffab91,#f06292 50%,#7e57c2)' }
  };
  function coverHTML(key) {
    /* 真实照片：dataURL（本地上传压缩后），全站统一渲染 */
    if (typeof key === 'string' && key.indexOf('data:image/') === 0) {
      return '<span class="cover has-photo"><img class="cover-photo" src="' + key + '" alt="校园照片" loading="lazy"></span>';
    }
    var c = COVERS[key] || { emoji: '📷', g: 'linear-gradient(135deg,#ffd1dc,#c8e6c9)' };
    return '<span class="cover" style="background:' + c.g + '"><span>' + c.emoji + '</span></span>';
  }

  /* ---------- 公共组件：Toast / 确认框 / 导航 ---------- */
  function toast(msg, type) {
    var el = document.createElement('div');
    el.className = 'toast toast-' + (type || 'ok');
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.classList.add('show'); }, 10);
    setTimeout(function () { el.classList.remove('show'); setTimeout(function () { el.remove(); }, 300); }, 2200);
  }
  function confirmBox(msg, onYes) {
    var wrap = document.createElement('div');
    wrap.className = 'modal-mask';
    wrap.innerHTML = '<div class="modal-box"><p>' + esc(msg) + '</p><div class="modal-actions"><button class="btn btn-ghost" data-no>取消</button><button class="btn btn-danger" data-yes>确定</button></div></div>';
    document.body.appendChild(wrap);
    qs('[data-no]', wrap).onclick = function () { wrap.remove(); };
    qs('[data-yes]', wrap).onclick = function () { wrap.remove(); onYes(); };
    wrap.onclick = function (e) { if (e.target === wrap) wrap.remove(); };
  }
  function applyTheme() {
    var u = currentUser(); var theme = u && u.theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
  }
  function requireLogin() {
    if (!currentUser()) { toast('请先登录哦～', 'warn'); setTimeout(function () { location.href = 'login.html'; }, 900); return false; }
    return true;
  }

  /* ---------- 中英文双语（导航区） ---------- */
  var I18N = {
    zh: {
      brandSub: '校园生活交友平台',
      home: '首页', discover: '发现', publish: '发布动态', profile: '我的主页',
      messages: '消息', admin: '管理后台', login: '登录', register: '免费注册', logout: '退出',
      searchPlaceholder: '搜索同学或动态', searchLabel: '搜索同学或动态',
      footerTagline: '校园生活交友平台 · 记录你的大学时光',
      about: '关于我们', privacy: '隐私政策', contact: '联系我们',
      footerCopy: '© 2026 Campus Web · 课程设计作品',
      enterKeyword: '请输入搜索关键词',
      logoutConfirm: '确定退出登录吗？',
      langTip: 'Switch to English',
      checkinTitle: '签到日历', checkinBtn: '今日签到', checkedBtn: '今日已签到',
      checkinMonthDays: '本月签到', checkinStreak: '连续签到', checkinTotal: '累计签到',
      checkinDone: '打卡成功！连续努力中 🔥', checkinAgain: '今天已经打过卡啦',
      weekdays: ['日', '一', '二', '三', '四', '五', '六'],
      monthFmt: function (y, m) { return y + '年' + (m + 1) + '月'; }
    },
    en: {
      brandSub: 'CAMPUS SOCIAL',
      home: 'Home', discover: 'Discover', publish: 'Post', profile: 'My Profile',
      messages: 'Messages', admin: 'Admin', login: 'Log in', register: 'Sign up', logout: 'Log out',
      searchPlaceholder: 'Search students or posts', searchLabel: 'Search students or posts',
      footerTagline: 'Campus Life & Social · Record your college days',
      about: 'About', privacy: 'Privacy', contact: 'Contact',
      footerCopy: '© 2026 Campus Web · Course Project',
      enterKeyword: 'Please enter a keyword',
      logoutConfirm: 'Log out of your account?',
      langTip: '切换为中文',
      checkinTitle: 'Check-in Calendar', checkinBtn: 'Check in', checkedBtn: 'Checked in',
      checkinMonthDays: 'This month', checkinStreak: 'Streak', checkinTotal: 'Total',
      checkinDone: 'Checked in! Keep it going 🔥', checkinAgain: 'Already checked in today',
      weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      monthFmt: function (y, m) {
        var names = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
        return names[m] + ' ' + y;
      }
    }
  };
  /* 默认英文；用户点「中」后写入 'zh' 并持久保留。
     若预览环境禁用或隔离 localStorage，则用 URL 参数 ?lang= 兜底，保证按钮始终有效。 */
  var memLang = null;
  function storageOK() {
    try { localStorage.setItem('__cw_lang_test', '1'); localStorage.removeItem('__cw_lang_test'); return true; }
    catch (e) { return false; }
  }
  function urlLang() {
    try { var m = /(?:^|[?&])lang=(zh|en)(?:&|$)/.exec(location.search); return m ? m[1] : null; }
    catch (e) { return null; }
  }
  function getLang() {
    var u = urlLang();
    if (u) return u;
    if (memLang) return memLang;
    try { var s = localStorage.getItem(LANG_KEY); if (s === 'zh' || s === 'en') return s; } catch (e) {}
    return 'en';
  }
  function setLang(lang) {
    var l = lang === 'en' ? 'en' : 'zh';
    memLang = l;
    try { localStorage.setItem(LANG_KEY, l); } catch (e) {}
    try {
      var u = new URL(location.href);
      u.searchParams.set('lang', l);
      history.replaceState(null, '', u.toString());
    } catch (e) {}
    document.documentElement.setAttribute('lang', l === 'en' ? 'en' : 'zh-CN');
    document.dispatchEvent(new CustomEvent('cw:langchange', { detail: { lang: l } }));
    return l;
  }
  /* 启动时把 URL 参数同步到 localStorage；只有确认能持久保存才清理参数 */
  (function adoptUrlLang() {
    var u = urlLang();
    if (!u || !storageOK()) return;
    try {
      localStorage.setItem(LANG_KEY, u);
      if (localStorage.getItem(LANG_KEY) === u) {
        var nu = new URL(location.href);
        nu.searchParams.delete('lang');
        history.replaceState(null, '', nu.toString());
      }
    } catch (e) {}
  })();
  function t(key) {
    var dict = I18N[getLang()] || I18N.zh;
    return dict[key] != null ? dict[key] : (I18N.zh[key] != null ? I18N.zh[key] : key);
  }

  /* ---------- 全站翻译：短语词典 + DOM 自动替换 ---------- */
var PHRASES = {
  "校园生活交友平台": "Campus Life & Social",
  "首页": "Home",
  "发现": "Discover",
  "发布动态": "Post",
  "我的主页": "My Profile",
  "消息": "Messages",
  "管理后台": "Admin",
  "登录": "Log in",
  "免费注册": "Sign up",
  "退出": "Log out",
  "注册": "Sign up",
  "立即登录": "Log in",
  "立即注册": "Sign up",
  "忘记密码？": "Forgot password?",
  "找回密码": "Reset password",
  "欢迎回来": "Welcome back",
  "加入 campus": "Join campus",
  "学生": "Student",
  "在校学生": "Student",
  "学号": "Student ID",
  "密码": "Password",
  "昵称": "Nickname",
  "游客": "Guest",
  "管理员": "Admin",
  "角色": "Role",
  "状态": "Status",
  "正常": "Active",
  "已封禁": "Banned",
  "已注销": "Deactivated",
  "已解封": "Unbanned",
  "封禁": "Ban",
  "解封": "Unban",
  "保存": "Save",
  "取消": "Cancel",
  "关闭": "Close",
  "删除": "Delete",
  "发送": "Send",
  "回复": "Reply",
  "查看": "View",
  "查看详情": "View details",
  "返回首页": "Back to Home",
  "← 返回首页": "← Back to Home",
  "返回私信列表": "Back to Messages",
  "← 私信列表": "← Messages",
  "知道了": "Got it",
  "处理中…": "Loading…",
  "展开": "Expand",
  "收起回复": "Hide replies",
  "取消回复": "Cancel reply",
  "下一张": "Next",
  "上一张": "Previous",
  "下一组": "Next set",
  "上一组": "Previous set",
  "不显示": "Hidden",
  "显示": "Show",
  "隐藏": "Hide",
  "放大第": "Zoom photo #",
  "放大图片": "Zoom photo",
  "图片预览": "Photo preview",
  "移除图片": "Remove photo",
  "前移": "Move earlier",
  "后移": "Move later",
  "确认修改": "Confirm changes",
  "保存修改": "Save changes",
  "已保存修改": "Changes saved",
  "已保存": "Saved",
  "确认转发": "Confirm repost",
  "确认密码 *": "Confirm password *",
  "再次输入密码": "Re-enter password",
  "请再次输入密码": "Please re-enter password",
  "再输入一次密码": "Enter password again",
  "两次密码不一致": "Passwords do not match",
  "密码至少 6 位": "Password must be at least 6 characters",
  "至少 6 位": "At least 6 characters",
  "新密码": "New password",
  "新密码至少 6 位，不能全为空格": "New password needs at least 6 characters and cannot be all spaces",
  "6–20 位": "6–20 characters",
  "学号 *": "Student ID *",
  "密码 *": "Password *",
  "昵称 *": "Nickname *",
  "分享此刻的想法 *": "Share what is on your mind *",
  "如 20230101": "e.g. 20230101",
  "请输入学号": "Please enter your student ID",
  "请输入密码": "Please enter your password",
  "请输入昵称": "Please enter a nickname",
  "请填写学号和密码": "Please enter student ID and password",
  "请填写内容": "Please enter some content",
  "请检查填写内容": "Please check your input",
  "学号应为 6-12 位数字": "Student ID must be 6–12 digits",
  "该学号已注册": "This student ID is already registered",
  "昵称至少 2 个字": "Nickname must be at least 2 characters",
  "选填，最多 120 字": "Optional, up to 120 characters",
  "支持 JPG / PNG / WEBP，自动压缩，最多 9 张": "JPG / PNG / WEBP supported, auto-compressed, max 9 photos",
  "最多选择 9 张图片": "Select up to 9 photos",
  "最多 9 张，已截取前": "Max 9 photos, keeping the first",
  "最多 9 张，请先移除已有图片": "Max 9 photos, please remove some first",
  "内容超出字数限制": "Content exceeds the character limit",
  "/ 500 字": "/ 500 chars",
  "字 · 仅编辑转发文案和可见范围": "chars · Edit caption and visibility only",
  "内容太短了，多写几个字吧": "Too short, write a few more words",
  "动态内容不能为空": "Post content cannot be empty",
  "评论不能为空": "Comment cannot be empty",
  "请输入私信内容": "Please enter a message",
  "写下你的评论…": "Write a comment…",
  "写下你的回复…": "Write a reply…",
  "输入私信，Enter 发送，Shift + Enter 换行": "Type a message · Enter to send, Shift + Enter for new line",
  "记住我（下次自动填学号）": "Remember me (auto-fill student ID)",
  "· 还没有账号？": "· No account yet?",
  "已经有账号了？": "Already have an account?",
  "课堂演示 · 聊天记录仅保存在当前浏览器": "Class demo · Chats are stored only in this browser",
  "🧪 演示账号：": "🧪 Demo accounts:",
  "学生：20230101 / 123456": "Student: 20230101 / 123456",
  "管理员：admin / admin123": "Admin: admin / admin123",
  "♻️ 重置演示数据（登录/注册异常时点击）": "♻️ Reset demo data (click if login/signup fails)",
  "确定重置演示数据吗？将清除所有注册用户和动态，恢复到初始状态。": "Reset all demo data? This clears all registered users and posts and restores defaults.",
  "数据已重置，请重新登录": "Data reset. Please log in again",
  "登录异常，请重置演示数据": "Login error, please reset demo data",
  "注册异常，请重置演示数据": "Signup error, please reset demo data",
  "注册异常，请点击登录页的「重置演示数据」后重试": "Signup error, click \"Reset demo data\" on the login page and retry",
  "请点击「重置演示数据」后重试": "Click \"Reset demo data\" and retry",
  "注册成功但登录状态保存失败": "Registered, but login state could not be saved",
  "注册成功，欢迎加入 campus. 🎉": "Registered! Welcome to campus. 🎉",
  "注册未保存，请检查本地存储空间": "Registration not saved, please check local storage",
  "登录状态保存失败：浏览器存储不可用，请关闭无痕模式或检查隐私设置": "Could not save login state: browser storage unavailable. Disable private mode or check privacy settings",
  "登录状态保存失败：浏览器存储不可用，请检查隐私设置": "Could not save login state: browser storage unavailable, check privacy settings",
  "登录状态保存失败": "Could not save login state",
  "登录成功，欢迎回来 👋": "Logged in! Welcome back 👋",
  "登录失败": "Login failed",
  "学号或密码错误，请重试": "Invalid student ID or password, please retry",
  "该账号已被封禁，请联系管理员": "This account is banned. Please contact an admin",
  "请先登录": "Please log in first",
  "请先登录再发布": "Please log in before posting",
  "请先登录哦～": "Please log in first～",
  "登录异常：": "Login error: ",
  "页面脚本未加载完成，请刷新页面后重试": "Page scripts are not ready. Refresh and retry",
  "账号已变更，请刷新页面": "Account changed, please refresh the page",
  "操作失败，请刷新页面或检查存储空间": "Action failed. Refresh or check storage space",
  "保存失败，请刷新后重试。": "Save failed. Refresh and retry",
  "资料保存失败，请检查浏览器存储空间": "Could not save profile. Check browser storage",
  "删除失败，请刷新后重试": "Delete failed. Refresh and retry",
  "发送失败，请检查账号状态和存储空间": "Send failed. Check account status and storage",
  "已读状态保存失败": "Could not save read status",
  "未能保存已读状态": "Could not save read status",
  "收藏修改未能保存": "Could not save bookmark change",
  "未能生成恢复码": "Could not generate recovery code",
  "重置失败，请检查浏览器存储空间及访问环境": "Reset failed. Check browser storage and access environment",
  "本地存储空间不足，图片过多。请减少照片数量后重试。": "Not enough local storage. Use fewer photos and retry.",
  "存储空间不足，请减少照片": "Storage full, please use fewer photos",
  "请使用本地文件、localhost 或 HTTPS 访问，检查存储空间后在个人主页重试。": "Use local file, localhost or HTTPS, check storage, then retry on your profile.",
  "确定退出登录吗？": "Log out of your account?",
  "无法打开该会话。": "Could not open this conversation.",
  "用户不存在": "User not found",
  "未知用户": "Unknown user",
  "动态不存在或已被删除": "Post not found or deleted",
  "动态已删除或不可见": "Post deleted or not visible",
  "动态不存在或你没有编辑权限。": "Post not found or you cannot edit it.",
  "无法修改这条动态": "Cannot edit this post",
  "无法修改这条动态，请检查权限和内容。": "Cannot edit this post. Check permissions and content.",
  "动态已被删除或修改，请先复制文案再刷新。": "This post was deleted or edited. Copy your text before refreshing.",
  "只能转发仍然公开的动态": "Only public posts can be reposted",
  "这条动态仅对特定人群可见": "This post is visible only to selected people",
  "仅管理员可访问该功能": "Admin access only",
  "原动态已不再公开": "Original post is no longer public",
  "原动态已被删除": "Original post was deleted",
  "该评论已删除": "Comment deleted",
  "已删除的评论": "Deleted comment",
  "删除这条评论？已有回复会保留。": "Delete this comment? Existing replies will be kept.",
  "确定删除这条动态？删除后无法恢复。": "Delete this post? This cannot be undone.",
  "放弃尚未保存的修改？": "Discard unsaved changes?",
  "campus. 校园生活交友平台 · 首页": "campus. · Campus Life & Social | Home",
  "发现 · campus. 校园生活交友平台": "Discover · campus.",
  "动态详情 · campus. 校园生活交友平台": "Post · campus.",
  "发布动态 · campus. 校园生活交友平台": "New Post · campus.",
  "我的主页 · campus. 校园生活交友平台": "My Profile · campus.",
  "管理后台 · campus. 校园生活交友平台": "Admin · campus.",
  "登录 · campus. 校园生活交友平台": "Log in · campus.",
  "注册 · campus. 校园生活交友平台": "Sign up · campus.",
  "个人主页 · campus. 校园生活交友平台": "Profile · campus.",
  "消息中心 · campus.": "Notifications · campus.",
  "编辑动态 · campus.": "Edit Post · campus.",
  "私信 · campus.": "Direct Messages · campus.",
  "TODAY · 今日校园": "TODAY · Campus",
  "在这里遇见同校的伙伴，分享课堂、食堂、球场和每一个闪闪发光的日常。": "Meet people on campus and share classes, dining halls, courts and every shining moment.",
  "🎓 校内社交 · 记录你的大学时光": "🎓 Campus social · Record your college days",
  "👀 你现在以": "👀 You are browsing as",
  "身份浏览，可以查看公开动态；登录后可点赞、评论、关注并发布动态。": "Browse public posts; log in to like, comment, follow and post.",
  "🌐 全站动态": "🌐 Campus Feed",
  "💚 关注动态": "💚 Following",
  "🔥 热门推荐": "🔥 Trending",
  "✨ 本周精选 · PICK UP": "✨ Weekly PICK UP",
  "💚 可能感兴趣的人": "💚 People you may like",
  "🏷️ 热门话题": "🏷️ Trending Topics",
  "🏷️ 探索话题": "🏷️ Explore Topics",
  "本周热门话题": "Weekly Hot Topics",
  "📰 校园画报": "📰 Campus Magazine",
  "🎁 缘分盲盒": "🎁 Blind Box",
  "✨ 也许能发现新的共同爱好": "✨ You might share new interests",
  "✨ 你俩都喜欢 #": "✨ You both like #",
  "今天想认识哪位校友？": "Who would you like to meet today?",
  "拆开盲盒，遇见同频的 TA": "Open the box and meet someone on your wavelength",
  "拆开盲盒 ✨": "Open blind box ✨",
  "🔄 再抽一次": "🔄 Draw again",
  "➕ 关注 TA": "➕ Follow",
  "没有更多候选校友啦": "No more candidates for now",
  "全校已有": "Campus has",
  "位同学加入": "students joined",
  "今日新增": "New today",
  "位用户，": " users, ",
  "，未添加": ", none added",
  "条公开动态": " public posts",
  "➕ 发布动态": "➕ New Post",
  "✏️ 发布动态": "✏️ New Post",
  "🚀 发布动态": "🚀 Post",
  "去发布第一条": "Write the first post",
  "这里还没有动态，去发布第一条吧！": "No posts here yet, write the first one!",
  "还没有可展示的动态，去发布一条吧～": "No posts to show yet, create one～",
  "TA 还没有公开的动态": "No public posts yet",
  "还没有发布动态，": "No posts yet, ",
  "还没有照片，发布带图动态后会显示在这里～": "No photos yet, they appear here after you post with photos～",
  "🖼️ 相册墙": "🖼️ Photo Wall",
  "张照片": "photos",
  "张图片": "photos",
  "搜索「": "Search \"",
  "清除搜索 ×": "Clear search ×",
  "清除筛选 ×": "Clear filter ×",
  "没有匹配的公开动态": "No matching public posts",
  "没有匹配的同学": "No matching students",
  "找到": "Found ",
  "」</h2>": "\"</h2>",
  "共": "Total",
  "条动态": "posts",
  "条评论": "comments",
  "条回复": "replies",
  "条未读通知": "unread notifications",
  "条动态</strong><a href=\"index.html#feedList\">清除筛选 ×</a></div>": "posts</strong><a href=\"index.html#feedList\">Clear filter ×</a></div>",
  "评论与回复": "Comments & Replies",
  "💬 评论列表": "💬 Comments",
  "💬 评论": "💬 Comment",
  "还没有评论，来抢沙发吧～": "No comments yet, be the first～",
  "♡ 赞": "♡ Like",
  "♥ 已赞": "♥ Liked",
  "赞 ": "Like ",
  "已取消点赞": "Like removed",
  "已点赞 ❤": "Liked ❤",
  "收藏 ": "Bookmark ",
  "🔁 转发": "🔁 Repost",
  "🔁 转发 ": "🔁 Repost ",
  "转发动态": "Repost",
  "转发成功 🔁": "Reposted 🔁",
  "转发了你的动态": "reposted your post",
  "收藏": "Bookmark",
  "已收藏": "Bookmarked",
  "已取消收藏": "Bookmark removed",
  "取消收藏": "Remove bookmark",
  "还没有可查看的收藏，点击动态上的 ☆ 即可收藏。": "No bookmarks yet. Tap ☆ on a post to save it.",
  "修改权限": "Edit visibility",
  "删除动态": "Delete post",
  "编辑动态": "Edit post",
  "可见范围": "Visibility",
  "谁可以看": "Who can see",
  "谁可以看这条动态": "Who can see this post",
  "所有人可见": "Everyone",
  "🌐 公开（所有人可见）": "🌐 Public (everyone)",
  "公开": "Public",
  "公开动态": "Public post",
  "💚 仅好友可见": "💚 Friends only",
  "互相关注的用户可见": "Visible to mutual followers",
  "仅好友": "Friends",
  "仅自己": "Only me",
  "🔒 仅自己可见": "🔒 Only me",
  "只有自己可以查看": "Only you can view this",
  "仅自己可见": "Only me",
  "取消编辑": "Cancel edit",
  "已编辑 ·": "Edited ·",
  "查看原动态": "View original post",
  "查看原动态 →": "View original post →",
  "发布成功，你的动态已出现在首页 🎉": "Posted! Your update is now on the feed 🎉",
  "话题标签（可多选，或手动在正文输入 #话题）": "Topic tags (multi-select, or type #topic in your post)",
  "添加图片（上传真实照片 或 选择风格贴图）": "Add photos (upload real photos or pick a style cover)",
  "📷 上传本地照片": "📷 Upload photos",
  "也可选择下方风格贴图（无照片时替代）": "Or pick a style cover below (used when no photo is uploaded)",
  "说说你的想法……": "Share your thoughts…",
  "心情": "Mood",
  "此刻心情": "Mood right now",
  "你的回应": "Your reaction",
  "已回应": "Reacted",
  "已取消心情回应": "Reaction removed",
  "😊 开心": "😊 Happy",
  "😌 平静": "😌 Calm",
  "😢 难过": "😢 Sad",
  "😴 疲惫": "😴 Tired",
  "🤩 激动": "🤩 Excited",
  "💌 私信": "💌 Message",
  "💬 私信": "💬 Message",
  "➕ 关注": "➕ Follow",
  "+关注": "+ Follow",
  "+ 关注": "+ Follow",
  "✓ 已关注": "✓ Following",
  "已关注 ✓": "Following ✓",
  "已关注": "Following",
  "已取关": "Unfollowed",
  "已取消关注": "Unfollowed",
  "关注成功 💚": "Following 💚",
  "登录后关注": "Log in to follow",
  "关注": "Follow",
  "关注了你": "followed you",
  "互相关注": "Mutual follow",
  "粉丝": "Followers",
  "动态": "Posts",
  "动态数": "Posts",
  "访问量": "Views",
  "最近活跃": "Last active",
  "注册时间": "Joined",
  "学号：": "Student ID: ",
  "个人简介": "Bio",
  "介绍一下自己吧，比如专业、爱好…": "Tell us about yourself, major, hobbies…",
  "这个人很懒，还没有写简介～": "No bio yet～",
  "兴趣标签": "Interests",
  "兴趣标签（可多选）": "Interests (multi-select)",
  "还没有添加兴趣标签": "No interests added yet",
  "选择头像": "Choose avatar",
  "编辑资料": "Edit profile",
  "主页内容": "Profile sections",
  "我的动态": "My Posts",
  "我的收藏": "Saved",
  "全部通知": "All notifications",
  "全部通知标为已读": "Mark all as read",
  "通知已读完": "All notifications read",
  "还没有这类通知": "No notifications here",
  "消息类型": "Type",
  "收到的赞": "Likes",
  "评论了你的动态": "commented on your post",
  "回复了你的评论": "replied to your comment",
  "赞了你的动态": "liked your post",
  "赞了你的评论": "liked your comment",
  "发布了新动态：": "posted a new update: ",
  "消息中心": "Notifications",
  "私信内容": "Message",
  "聊天记录": "Chat history",
  "还没有私信，去同学主页点击「私信」打个招呼吧。": "No direct messages yet. Say hi via \"Message\" on a profile.",
  "你们还没有聊过，打个招呼吧！": "You have not chatted yet, say hello!",
  "我：": "Me: ",
  "· 已读": "· Read",
  "· 未读": "· Unread",
  " · 已读": " · Read",
  " · 未读": " · Unread",
  " · 此码仅显示一次，请单独保存。重新生成后旧码失效。": " · Shown once only. Save it now; generating a new code invalidates this one.",
  "一次性恢复码": "One-time recovery code",
  "保存一次性恢复码": "Save one-time recovery code",
  "生成恢复码": "Generate recovery code",
  "生成新恢复码？旧码将立即失效。": "Generate a new code? The old one will be invalidated.",
  "生成新恢复码？旧码将立即失效": "Generate a new code? The old one will be invalidated.",
  "补发恢复码": "Issue recovery code",
  "适用于本浏览器中的学生账号。没有恢复码？请联系演示管理员核实身份后补发。": "For student accounts in this browser. Lost your code? Contact the demo admin to verify and issue a new one.",
  "可直接粘贴含横线的恢复码": "Paste the code including hyphens",
  "学号或恢复码无效，或账号不可用": "Invalid student ID or recovery code, or account unavailable",
  "密码已重置，请重新登录并在主页生成新恢复码": "Password reset. Log in again and generate a new recovery code on your profile",
  "重置密码": "Reset password",
  "🛡️ 用户管理后台": "🛡️ User Admin",
  "🛡️ 管理员：": "🛡️ Admin: ",
  "个账号 · 管理员可封禁违规用户、重置用户资料": "accounts · Admins can ban users and reset profiles",
  "确定封禁「": "Ban \"",
  "确定重置「": "Reset profile of \"",
  "」吗？该用户将无法登录。": "\"? This user will no longer be able to log in.",
  "」的资料（简介、标签、头像、相册）吗？": "\" profile (bio, tags, avatar, photos)?",
  "重置资料": "Reset profile",
  "打卡签到": "Check in",
  "📌 打卡签到": "📌 Check in",
  "✅ 今日已签到": "✅ Checked in today",
  "✅ 今日已打卡签到": "✅ Checked in today",
  "📌 今日还没打卡，去主页签到吧": "📌 Not checked in today, go to your profile",
  "记得来打卡签到哦 ✌️": "Remember to check in ✌️",
  "刚刚": "Just now",
  "分钟前": " min ago",
  "小时前": " hr ago",
  "天前": " days ago",
  "昨天 ": "Yesterday ",
  "可见": "visible",
  "登录 campus.，继续记录校园生活 💚": "Log in to campus. and keep recording your college life 💚",
  "用学号注册，开启你的校园社交生活 🎓": "Sign up with your student ID and start your campus social life 🎓",
  "🎉 完成注册": "🎉 Complete Sign-up",
  "今天发生了什么有趣的事？用 #话题 标记主题吧～": "What happened today? Use #topic to tag it～",
  "想让大家怎么称呼你": "What should we call you?",
  "全校已有 ": "Campus has ",
  "今日新增 ": "New today ",
  "转发": "Repost",
  "私信": "Message",
  "特集": "Feature",
  "カルチャー": "Culture",
  "已完成": "Completed",
  "未完成": "Pending",
  "TA 的动态": "Posts by this user",
  "同学": "Student",
  "校园同学": "Campus students",
  "查看我的主页": "View my profile",
  "看看 TA": "View profile",
  "校园日常": "Campus Life",
  "#校园日常": "#CampusLife",
  "代码": "Code",
  "操作": "Actions",
  "动态操作": "Post actions",
  "评论内容": "Comment text",
  "转发文案": "Repost caption",
  /* P1 / P3 / P5 / P8 新增界面词条 */
  "社交名片": "Social Card",
  "交友意向": "Looking to meet",
  "当前在找的搭子": "Looking for a partner",
  "可约时段": "Available time",
  "我会": "I can offer",
  "我想学": "I want to learn",
  "共同关系证据": "Shared connections",
  "认识申请": "Intro Request",
  "发认识申请": "Send intro request",
  "接受并互相关注": "Accept & follow each other",
  "婉拒": "Decline",
  "申请理由": "A short reason",
  "共同点": "Common ground",
  "想一起做的事": "Plan to do together",
  "已发送申请": "Request sent",
  "已接受": "Accepted",
  "已婉拒": "Declined",
  "浏览足迹": "Browsing history",
  "我赞过的": "Posts I liked",
  "仅自己可见": "Only visible to me",
  "清空足迹": "Clear history",
  "草稿箱": "Drafts",
  "存为草稿": "Save draft",
  "继续编辑": "Continue editing",
  "置顶": "Pin",
  "取消置顶": "Unpin",
  "按最新": "Newest",
  "按热度": "Popular",
  "年度回忆": "Year in Review",
  "我的 2026 校园回忆": "My 2026 Campus Year",
  "生成分享卡片": "Create share card",
  "一键发布到动态流": "Publish to feed",
  "收到的认识申请": "Received intro requests",

  /* ---------- 种子内容（动态 / 用户 / 话题 / 名片 / 评论 / 草稿） ---------- */
  "教务管理员": "Academic Admin",
  "林小满": "Lin Xiaoman",
  "周游记": "Zhou Youji",
  "橙子汽水": "Orange Soda",
  "吴所谓": "Wu Suowei",
  "苏苏不想起": "Susu",
  "韩寒同学": "Han Han",
  "校园平台管理员，维护社区秩序～": "Campus platform admin, keeping our community friendly and safe~",
  "设计系 · 喜欢拍照和逛展，记录大学的每一天 📷": "Design major · Into photography and exhibitions, capturing every day of college 📷",
  "计算机系 · 咖啡续命中，热爱跑步与代码": "CS major · Powered by coffee, into running and code",
  "新闻系 · 校园记者，爱吃爱写爱生活": "Journalism major · Campus reporter, into food, writing and life",
  "体育系 · 篮球队队长，周末一定在球场": "PE major · Captain of the basketball team, on the court every weekend",
  "外语系 · 追剧读书，偶尔写点小作文": "Languages major · Binge-watching and reading, with the occasional essay",
  "经管系 · 图书馆常驻选手，考证中": "Business major · Library regular, studying for certifications",
  "管理": "Admin",
  "校园": "Campus",
  "摄影": "Photography",
  "设计": "Design",
  "逛展": "Exhibitions",
  "跑步": "Running",
  "编程": "Coding",
  "咖啡": "Coffee",
  "美食": "Food",
  "写作": "Writing",
  "音乐": "Music",
  "篮球": "Basketball",
  "健身": "Fitness",
  "旅行": "Travel",
  "阅读": "Reading",
  "电影": "Movies",
  "学习": "Study",
  "考研": "Grad Exam",
  "钢琴": "Piano",
  "摄影打卡": "Photo Walk",
  "学习日常": "Study Life",
  "校园美食": "Campus Food",
  "探店": "Food Hunting",
  "运动日常": "Sports",
  "读书笔记": "Book Notes",
  "程序员的日常": "Coder Life",
  "想认识同样喜欢摄影、逛展和 citywalk 的同学，周末可以一起出片、一起吃饭～": "Looking for classmates who also love photography, exhibitions and citywalks — let's shoot and grab a bite on weekends~",
  "摄影搭子": "Photo buddy",
  "周末 citywalk": "Weekend citywalk",
  "探店搭子": "Food buddy",
  "周三下午": "Wed afternoon",
  "周五晚上": "Fri evening",
  "周末全天": "All weekend",
  "视频剪辑": "Video editing",
  "日语": "Japanese",
  "滑板": "Skateboarding",
  "正在找固定自习与晨跑搭子，也欢迎一起聊项目、喝咖啡 ☕": "Looking for a regular study and morning-run partner — also up for project chats and coffee ☕",
  "自习搭子": "Study buddy",
  "晨跑搭子": "Morning run buddy",
  "编程队友": "Coding teammate",
  "每天 19:00 后": "After 7:00 pm daily",
  "周末上午": "Weekend mornings",
  "英语口语": "Spoken English",
  "爱吃爱写爱生活，想找饭搭子和校园探店伙伴 🍰": "Love food, writing and life — looking for a meal buddy and campus food explorer 🍰",
  "饭搭子": "Meal buddy",
  "写作搭子": "Writing buddy",
  "中午": "Lunchtime",
  "周末": "Weekends",
  "美食探店": "Food exploring",
  "球场常驻，周末约球、约健身都欢迎 🏀": "Always on the court — join me for basketball or gym sessions on weekends 🏀",
  "篮球搭子": "Basketball buddy",
  "健身搭子": "Gym buddy",
  "图书馆和电影爱好者，想找安静看书、交流书影音的朋友 📖": "Library and film lover — looking for friends to read quietly and swap book, film and music picks 📖",
  "观影搭子": "Movie buddy",
  "周二/周四下午": "Tue / Thu afternoons",
  "周末晚上": "Weekend evenings",
  "图书馆常驻选手，一起刷题、一起考证，互相监督 📚": "Library regular — let's practice problems, prep for exams and keep each other motivated 📚",
  "考研搭子": "Grad exam buddy",
  "每天 19:00-22:00": "7:00–10:00 pm daily",
  "终于等到学校樱花开啦！🌸 每年这个时候都要来这里拍一组，今年的天空格外蓝。 voting：你觉得晴天好看还是阴天好看？": "The campus cherry blossoms are finally out! 🌸 I come here every year for a photo set, and the sky is extra blue today. Voting: sunny or cloudy — which do you prefer?",
  "凌晨两点的实验室，咖啡是续命的。项目终于跑通了，记录一下这历史性时刻 ☕💻 ": "2 a.m. in the lab, powered by coffee. Our project finally compiled — marking the historic moment ☕💻 ",
  "食堂新出的草莓蛋糕只要 8 块钱！！🍰 强烈推荐给各位，甜度刚好，吃完幸福感拉满。": "The new strawberry cake in the canteen is only 8 yuan!! 🍰 Highly recommend — perfectly sweet and pure happiness.",
  "周末篮球赛，我们队逆风翻盘拿了冠军！🏀 感谢每一位队友，这就是团队的力量。": "Weekend basketball game — we came back from behind to win the championship! 🏀 Thanks to every teammate; that is the power of teamwork.",
  "分享最近在读的一本书《也许你该找个人聊聊》，在图书馆坐了一下午，有被治愈到。📖": "Sharing a book I have been reading, Maybe You Should Talk to Someone. Spent the whole afternoon in the library and felt truly healed. 📖",
  "图书馆自习打卡第 30 天 ✌️ 从一开始的坐不住到现在每天来报到，坚持真的会有回报。一起加油！": "Day 30 of library check-in ✌️ From not being able to sit still to showing up every day — consistency pays off. Keep going!",
  "（仅好友可见）和室友们的深夜火锅局，太快乐了！🍲 这种日子要好好珍惜。": "(Friends only) Late-night hotpot with my roommates — so much fun! 🍲 These are the days to treasure.",
  "今天的晚霞染红了整片天，下课路上随手一拍，分享给你们。🌇": "Today's sunset painted the whole sky red. Snapped this on my way out of class — sharing it with you. 🌇",
  "构图绝了！求带飞 📷": "Amazing composition! Take me shooting with you next time 📷",
  "阴天才有氛围感哈哈": "Cloudy days have the better vibe, haha",
  "太拼啦注意休息！": "So dedicated — get some rest!",
  "明天就去冲！": "Running there tomorrow!",
  "已打卡，确实好吃 😋": "Checked in — it really is delicious 😋",
  "求食堂名字～": "Which canteen is it~",
  "恭喜恭喜！下次带我一个": "Congrats! Count me in next time",
  "一起加油！": "Let's keep going!",
  "像油画一样！": "Looks like an oil painting!",
  "看到你拍的樱花，想约周末一起去植物园拍人像～": "Saw your cherry blossom photos — want to shoot portraits at the botanical garden this weekend~",
  "都爱摄影 · 2 个共同兴趣": "Both love photography · 2 shared interests",
  "周末一起拍照 / 逛展": "Weekend photo walk / exhibitions",
  "期末周图书馆三楼组队自习，每天 19:00-22:00，有一起的吗？📚": "Finals week study group on library floor 3, 7:00–10:00 pm daily — anyone joining? 📚",
  "周日约拍企划：樱花大道 + 老教学楼，自带相机，互出片～": "Sunday photo plan: Cherry Blossom Avenue + the old teaching building. Bring your camera, shoot each other~",
  "海报排版": "Poster Design",
  "穿搭": "Outfits",
  "登录后即可生成属于你的校园年度报告": "Log in to generate your own Campus Annual Report",
  "📊 月度创作活跃": "📊 Monthly Activity",
  "统计每月发布的动态与签到记录，随使用实时更新": "Tracks posts and check-ins published each month, updating in real time",
  "🏆 年度高光时刻": "🏆 Annual Highlights",
  "我的年度关键词": "My Keyword of the Year",
  "所有数据均在本地聚合，不涉及上传与隐私外泄": "All data is aggregated locally — nothing is uploaded, so your privacy stays intact",
  "设计报告 · campus. 校园生活交友平台": "Design Report · campus. Campus Life & Social",
  "校园生活交友平台 · 设计报告": "Campus Life & Social · Design Report",
  "基于 HTML5 + CSS3 + JavaScript 的校内社交互动模拟系统": "A Campus Social Interaction Simulator Built with HTML5 + CSS3 + JavaScript",
  "📘 课程：基于 Web 的编程": "📘 Course: Web Programming",
  "🎓 主题：校园生活交友平台": "🎓 Topic: Campus Life & Social",
  "🗓️ 版本：V1.0": "🗓️ Version: V1.0",
  "👤 类型：课程设计作品": "👤 Type: Course Design Project",
  "一、项目概述": "1. Project Overview",
  "二、需求分析": "2. Requirements Analysis",
  "三、设计思路": "3. Design Approach",
  "四、技术架构": "4. Technical Architecture",
  "五、功能模块": "5. Functional Modules",
  "六、数据设计": "6. Data Design",
  "七、创新特色": "7. Innovations",
  "八、演示流程": "8. Demo Walkthrough",
  "九、总结展望": "9. Conclusion & Outlook",
  "项目概述": "Project Overview",
  "本项目是一个": "This project is a ",
  "模拟的校内社交互动平台": "simulated campus social interaction platform",
  "，产品代号": ", codenamed ",
  "（校园波普）。它参考了微博、抖音、小红书等主流社交平台的信息流与互动机制，面向高校学生群体，围绕\"记录校园生活、结识同校伙伴\"的核心目标，构建了一个包含游客浏览、用户注册登录、动态发布、点赞评论、关注社交、后台管理等完整功能的 Web 应用。": "(Campus Pop). Drawing on the feeds and interaction patterns of mainstream social platforms, it targets university students with one core goal — document campus life and meet classmates — and delivers a complete web application with guest browsing, registration and login, posting, likes and comments, follow-based socializing, and admin moderation.",
  "1.1 项目背景": "1.1 Background",
  "高校生活中，同学之间的兴趣交流往往受限于班级、社团的物理边界。一个校内社交平台可以让学生在统一身份体系（学号）下分享生活、发现同好。本项目以课程设计的形式，完整模拟这类平台的产品的核心链路。": "On campus, interest-based connections are often limited by classes and clubs. A campus platform lets students share life and find like-minded peers under a unified identity system (student ID). As a course project, this work simulates the complete product flow of such a platform.",
  "1.2 设计目标": "1.2 Design Goals",
  "功能完整：": "Complete features: ",
  "覆盖题目要求的全部必做模块，并实现多项可选增强功能。": "Covers every required module plus several optional enhancements.",
  "视觉出众：": "Distinctive visuals: ",
  "借鉴日本《POPEYE》杂志的波普编辑风格，形成统一且高辨识度的设计语言。": "Inspired by the pop editorial style of Japan's POPEYE magazine, creating a consistent and instantly recognizable design language.",
  "体验流畅：": "Smooth experience: ",
  "布局清晰、交互即时反馈、响应式适配移动端。": "Clear layout, instant feedback, and responsive mobile adaptation.",
  "零依赖部署：": "Zero-dependency deployment: ",
  "纯前端实现，双击 HTML 即可运行，便于答辩演示。": "Pure front-end implementation — open the HTML file directly for a hassle-free demo.",
  "需求分析": "Requirements Analysis",
  "2.1 用户角色": "2.1 User Roles",
  "普通游客": "Guest",
  "浏览首页与公开动态，不可点赞、评论、关注；可引导注册登录。": "Can browse the homepage and public posts, but cannot like, comment or follow; prompted to sign up.",
  "注册用户（学生）": "Registered Student",
  "注册登录、发布图文动态、点赞评论关注收藏、编辑主页、打卡签到。": "Register and log in, publish text-and-image posts, like, comment, follow, bookmark, edit profile and check in daily.",
  "系统管理员": "Administrator",
  "进入管理后台，查看全部账号，执行封禁/解封、重置资料等操作。": "Access the admin console to review accounts, suspend or restore users, and reset profiles.",
  "2.2 功能需求清单": "2.2 Feature Checklist",
  "模块": "Module",
  "必做需求": "Required Features",
  "实现状态": "Status",
  "首页浏览": "Homepage Browsing",
  "Logo、导航、动态流、游客只读": "Logo, navigation, feed, read-only guest access",
  "用户系统": "User System",
  "学号注册校验、头像昵称简介标签、登录三项交互、个人主页、管理员管理": "Student ID validation, avatar/nickname/bio/tags, three login interactions, profile page, admin management",
  "动态模块": "Post Module",
  "图文发布、点赞评论删除、详情页、话题标签、可见范围": "Text-and-image publishing, likes, comments, deletion, detail page, topic tags, visibility",
  "互动社交": "Social Interaction",
  "访问他人主页、关注取关、粉丝关注数、双视图切换": "Visit profiles, follow/unfollow, follower counts, dual feed views",
  "个性化": "Personalization",
  "热门推荐、兴趣推荐、夜间模式、打卡、搜索、相册墙、访问量": "Trending, interest-based recommendations, dark mode, check-in, search, photo wall, profile views",
  "设计思路": "Design Approach",
  "视觉设计以日本潮流杂志《POPEYE》为参照，提炼其": "Visual design takes Japan's POPEYE magazine as a reference, distilling its ",
  "波普撞色、圆润粗体、贴纸化标签、编辑式排版": "pop color contrasts, rounded bold type, sticker-like tags, and editorial layout",
  "四大特征，并迁移到社交产品的界面语言中。": "four signature traits and translating them into a social product interface.",
  "3.1 配色方案": "3.1 Color Palette",
  "荧光绿 LOGO": "Neon green logo",
  "樱花粉 底色": "Sakura pink base",
  "玫红 强调": "Magenta accents",
  "奶油黄 内容底": "Cream yellow content ground",
  "墨黑 描边": "Ink black outlines",
  "以荧光绿与樱花粉形成强记忆点，玫红承担所有强调与操作提示，奶油黄作为内容区底色降低视觉疲劳，墨黑描边统一勾勒所有卡片，形成\"贴纸拼贴\"般的杂志质感。": "Neon green and sakura pink create a memorable identity; magenta carries all emphasis and action cues; cream yellow softens the content area; ink black outlines unify every card into a sticker-collage magazine feel.",
  "3.2 字体与布局": "3.2 Typography & Layout",
  "展示字体：": "Display font: ",
  "Dela Gothic One（圆润粗体）仅用于": "Dela Gothic One (rounded bold) is used only for ",
  "等纯英文品牌 LOGO 与数字，传达 POP 张力；中文标题、昵称、日期等统一使用系统中文黑体栈（PingFang SC / 微软雅黑），避免日文字体渲染简体中文出现粗黑块与字形错位。": "pure-English brand logos and numerals to convey pop energy; Chinese headings, nicknames and dates use a system sans-serif stack (PingFang SC / Microsoft YaHei), avoiding the heavy blocks and glyph shifts caused by Japanese fonts rendering Simplified Chinese.",
  "正文字体：": "Body font: ",
  "DM Sans 搭配系统中文无衬线字体与彩色 Emoji 字体，信息密度高时依然清晰。": "DM Sans paired with a system Chinese sans-serif and color emoji font stays legible even at high information density.",
  "布局：": "Layout: ",
  "顶部粉色导航栏 + 巨型手绘 LOGO 首屏 + 主内容区（左动态流 / 右侧栏）+ 页脚；统一": "Pink top navbar + oversized hand-drawn logo hero + main area (feed left / sidebar right) + footer, unified by ",
  "大圆角与硬边阴影。": "large rounded corners and hard-edged shadows.",
  "\"设计不是把页面填满，而是让每一个元素都像杂志版面里经过编辑取舍的内容。\" —— 本项目设计原则": "\"Design is not about filling a page, but making every element feel deliberately edited like a magazine spread.\" — Our design principle",
  "技术架构": "Technical Architecture",
  "4.1 技术选型": "4.1 Technology Choices",
  "系统采用": "The system uses a ",
  "纯前端三层结构": "pure front-end three-layer structure",
  "，不依赖后端与数据库服务，使用浏览器 localStorage 模拟数据持久化，满足课程\"HTML5 + CSS3 + JS\"的技术要求，同时保证零配置即可运行。": ", with no backend or database server. Browser localStorage simulates persistence, meeting the course's HTML5 + CSS3 + JS requirement while running with zero configuration.",
  "页面结构": "Page Structure",
  "视觉与响应式": "Visuals & Responsiveness",
  "业务逻辑": "Business Logic",
  "数据持久化": "Data Persistence",
  "4.2 文件结构": "4.2 File Structure",
  "首页（游客/用户动态流）": "Homepage (guest/user feed)",
  "登录 / 注册": "Log in / Sign up",
  "动态详情": "Post Detail",
  "个人主页 / 他人主页": "My Profile / User Profile",
  "本设计报告": "This Design Report",
  "全局样式与主题": "Global Styles & Themes",
  "数据层 + 工具 + 公共组件": "Data Layer + Utilities + Shared Components",
  "页面逻辑": "Page Logic",
  "4.3 核心机制": "4.3 Core Mechanisms",
  "数据层：": "Data layer: ",
  "封装所有增删改查 API，采用单例缓存 + localStorage 持久化，保证跨页面数据一致。": "Encapsulates all CRUD APIs with a singleton cache plus localStorage persistence for consistent cross-page data.",
  "组件复用：": "Component reuse: ",
  "统一的导航栏、页脚、头像、卡片、Toast、确认框渲染函数，各页面共享。": "Shared renderers for the navbar, footer, avatars, cards, toasts and confirm dialogs across all pages.",
  "状态管理：": "State management: ",
  "通过 session 记录当前登录用户，角色字段区分学生与管理员。": "A session records the signed-in user, while a role field distinguishes students from administrators.",
  "功能模块详解": "Functional Modules in Detail",
  "5.1 首页与游客浏览": "5.1 Homepage & Guest Browsing",
  "首页包含巨型品牌 LOGO、导航栏、实时日期时钟信息卡、动态流与右侧三栏侧栏（热门推荐 / 可能感兴趣的人 / 热门话题）。": "The homepage includes an oversized brand logo, navbar, live date-and-clock info card, feed, and a three-block sidebar (Trending / People You May Like / Hot Topics).",
  "可浏览全部公开动态，但互动按钮会引导登录；页面底部跑马灯实时滚动最新动态提示。": "can read all public posts, while interaction buttons prompt them to log in; a bottom ticker scrolls the latest updates in real time.",
  "5.2 用户系统": "5.2 User System",
  "注册：": "Registration: ",
  "学号（6-12 位数字且唯一）、昵称、密码二次确认均带即时校验与异常提示；支持选择 emoji 头像、填写简介、勾选兴趣标签。": "Student ID (6–12 unique digits), nickname and password confirmation all have live validation and error messages; users can pick an emoji avatar, write a bio and select interest tags.",
  "登录：": "Login: ",
  "提供\"记住我\"（本地回填学号）、\"密码可见/隐藏\"切换、\"忘记密码\"（按学号重置为初始密码）完整交互。": "Includes Remember me (pre-fills the student ID), a show/hide password toggle, and Forgot password (resets to the initial password by student ID).",
  "个人主页：": "Profile: ",
  "展示动态数/粉丝/关注/访问量/最近活跃时间、兴趣标签、相册墙；支持编辑资料与打卡签到；可编辑、删除自己的历史动态。": "Shows post, follower, following and view counts, last active time, interest tags and a photo wall; supports profile editing, daily check-in, and editing or deleting your own posts.",
  "管理后台：": "Admin console: ",
  "仅管理员可进入，表格列出全部账号，支持封禁/解封与重置资料。": "Admin-only; lists all accounts in a table with suspend/restore and profile reset actions.",
  "5.3 动态发布与浏览": "5.3 Publishing & Browsing Posts",
  "发布页支持输入图文内容（500 字计数）、最多 3 张校园风格配图、话题标签多选、可见范围（公开 / 仅好友 / 仅自己）设置。": "The editor supports text and images (500-character counter), up to 3 campus-themed images, multiple topic tags, and visibility (Public / Friends only / Only me).",
  "动态流支持点赞、评论（含表情快捷插入）、转发、收藏；": "The feed supports likes, comments (with quick emoji insertion), reposts and bookmarks; ",
  "仅本人": "only the author",
  "可见删除按钮。": "sees the delete button.",
  "详情页展示全文、完整时间戳、点赞/收藏数、评论列表与评论删除。": "The detail page shows the full text, complete timestamp, like and bookmark counts, and a comment list with deletion.",
  "5.4 互动与社交": "5.4 Interactions & Social",
  "可访问他人主页浏览其公开动态，支持关注 / 取关，实时更新粉丝数。": "Visit classmates' profiles to read their public posts, follow or unfollow, with live follower counts.",
  "首页可在\"全站动态\"与\"关注动态\"两种视图间切换；私信为界面级演示。": "Switch between All Posts and Following feeds on the homepage; direct messaging is an interface-level demo.",
  "提供夜间模式主题切换，偏好随用户账号保存。": "A dark mode toggle saves the preference to the user account.",
  "数据设计": "Data Design",
  "系统使用 localStorage 存储一个 JSON 数据库，核心实体如下：": "The system stores a JSON database in localStorage with these core entities:",
  "实体": "Entity",
  "关键字段": "Key Fields",
  "说明": "Description",
  "User 用户": "User",
  "角色区分学生/管理员，状态支持封禁": "Role separates students and admins; status supports suspension",
  "Post 动态": "Post",
  "可见范围控制隐私": "Visibility controls privacy",
  "Comment 评论": "Comment",
  "内嵌于动态": "Embedded in a post",
  "Checkin 签到": "Checkin",
  "每日去重": "One per day",
  "Session 会话": "Session",
  "独立键存储": "Stored under its own key",
  "// 可见性判定逻辑（core.js）": "// Visibility check (core.js)",
  "// 公开：所有人": "// Public: everyone",
  "// 游客止步": "// Guests stop here",
  "// 本人可见": "// Author only",
  "// 好友可见": "// Friends only",
  "// 其余仅自己": "// Everyone else: only self",
  "创新特色": "Innovative Highlights",
  "智能热门推荐": "Smart Trending",
  "按点赞、评论、转发加权自动排序，互动越多排名越高，实时更新。": "Weighted ranking by likes, comments and reposts — more interaction, higher rank, updated live.",
  "兴趣图谱推荐": "Interest-Graph Recommendations",
  "依据用户兴趣标签匹配度与粉丝数，推荐\"可能感兴趣的人\"。": "Recommends people you may like based on tag overlap and follower counts.",
  "夜间模式": "Dark Mode",
  "基于 CSS 变量的一键主题切换，偏好持久化到账号。": "One-click theme switching driven by CSS variables, persisted per account.",
  "每日打卡签到": "Daily Check-in",
  "按日期去重的签到机制，配合访问量、活跃时间增强个性化。": "Date-deduplicated check-ins paired with view counts and active time for personalization.",
  "全局搜索": "Global Search",
  "跨用户、动态、话题的关键字检索，结果直接跳转。": "Keyword search across users, posts and topics with direct navigation to results.",
  "相册墙与贴纸配图": "Photo Wall & Sticker Images",
  "动态配图自动汇入个人相册墙；免外部图片依赖的渐变模拟图。": "Post images flow automatically into the profile photo wall; gradient placeholder art removes external image dependencies.",
  "此外，题目中的可选项——话题标签、可见范围、动态编辑撤回、评论表情、收藏转发、私信界面、响应式布局等均已落地，形成完整度较高的产品雏形。": "Optional items from the brief — topic tags, visibility, post editing, comment emojis, bookmarks and reposts, messaging UI, responsive layout — are all implemented, forming a well-rounded prototype.",
  "演示流程": "Demo Walkthrough",
  "建议按以下脚本进行答辩演示，完整覆盖三类角色与核心链路：": "Follow this script to cover all three roles and the core user journey:",
  "游客浏览：": "Guest browsing: ",
  "打开首页，展示 Logo、动态流与侧栏；点击点赞按钮，观察引导登录提示，说明游客只读权限。": "Open the homepage to show the logo, feed and sidebar; click Like to demonstrate the login prompt and read-only guest permissions.",
  "注册流程：": "Registration: ",
  "进入注册页，演示学号格式校验、重复学号提示、头像/标签选择，完成注册并自动登录。": "Open the sign-up page, show student ID format and duplicate checks, avatar and tag selection, then complete registration and auto-login.",
  "发布动态：": "Publishing: ",
  "在发布页输入含": "On the editor page, enter text with ",
  "#话题": "#topic",
  "的内容，选择配图与可见范围，发布后返回首页看到动态出现在时间流顶部。": ", pick an image and visibility, publish, and return home to see it at the top of the feed.",
  "互动操作：": "Interactions: ",
  "对动态点赞、评论（插入表情）、收藏、转发；切换\"全站/关注\"视图。": "Like, comment (with an emoji), bookmark and repost a post; switch between All Posts and Following views.",
  "社交关系：": "Social connections: ",
  "访问林小满主页，点击关注，观察粉丝数变化；首页切换\"关注动态\"查看其动态。": "Visit Lin Xiaoman's profile, click Follow, watch the follower count change, then switch to the Following feed to see her posts.",
  "个人中心：": "Personal center: ",
  "进入我的主页，编辑资料、打卡签到、查看相册墙与访问量；切换夜间模式。": "Open My Profile, edit details, check in, view the photo wall and visit count, and toggle dark mode.",
  "后台管理：": "Admin console: ",
  "使用": "Sign in with ",
  "登录，进入管理后台，演示封禁与重置资料。": "to open the admin console and demonstrate suspension and profile reset.",
  "提示：普通演示账号 20230101 / 123456；管理员账号 admin / admin123。数据保存在浏览器中，可随时清空 localStorage 重置演示环境。": "Tip: demo student 20230101 / 123456; admin admin / admin123. Data lives in the browser — clear localStorage anytime to reset the demo.",
  "总结与展望": "Conclusion & Outlook",
  "本项目在 POPEYE 杂志风格的基础上，完成了一个功能完整、视觉统一、交互流畅的校园社交模拟平台。系统严格遵循 HTML5 + CSS3 + JavaScript 的技术要求，通过模块化的数据层与组件复用，实现了游客浏览、用户系统、动态互动、社交关系与多项个性化功能，并通过了覆盖注册登录、CRUD、权限、可见性、打卡与管理操作的功能测试。": "Building on the POPEYE magazine aesthetic, this project delivers a feature-complete, visually cohesive and responsive campus social simulator. Strictly following the HTML5 + CSS3 + JavaScript brief, a modular data layer and reusable components implement guest browsing, user accounts, post interactions, social relationships and personalization, verified by tests covering registration, login, CRUD, permissions, visibility, check-in and admin actions.",
  "9.1 收获": "9.1 What We Learned",
  "掌握前端三件套协同构建完整应用的工程方法": "Mastered building a complete application with HTML, CSS and JavaScript together",
  "理解数据建模、状态管理与权限控制的客户端实现": "Understood client-side data modeling, state management and access control",
  "实践了从视觉参考到设计语言提炼再到界面落地的设计流程": "Practiced the full design flow from visual reference to design language to implementation",
  "9.2 后续展望": "9.2 Future Work",
  "若进一步扩展，可引入后端服务与真实数据库实现多端数据同步，接入图片真实上传与消息实时推送，并补充群组、年度回顾等深度社交玩法。当前版本作为课程设计作品，已能完整呈现产品核心价值链。": "Future extensions could add a backend and real database for cross-device sync, real image uploads and real-time messaging, plus groups and annual recollections. As a course project, the current version already presents the complete core value chain.",
  "👀 你现在以 <b>游客</b> 身份浏览，可以查看公开动态；登录后可点赞、评论、关注并发布动态。": "👀 You are browsing as a <b>guest</b>. Public posts are open to everyone; log in to like, comment, follow and post.",
  "👀 你现在以 ": "👀 You are browsing as a ",
  " 身份浏览，可以查看公开动态；登录后可点赞、评论、关注并发布动态。": ". Public posts are open to everyone; log in to like, comment, follow and post.",
};

  var PHRASE_KEYS = Object.keys(PHRASES).sort(function (a, b) { return b.length - a.length; });
  var PHRASE_RE = new RegExp(PHRASE_KEYS.map(function (k) {
    return k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }).join('|'), 'g');
  var MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WEEK_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function tr(str) {
    if (typeof str !== 'string' || getLang() !== 'en') return str;
    str = str.replace(/(\d{4})年(\d{1,2})月(\d{1,2})日/g, function (_, y, m, d) {
      return MONTHS_EN[(+m) - 1] + ' ' + (+d) + ', ' + y;
    });
    str = str.replace(/(\d{4})年(\d{1,2})月/g, function (_, y, m) {
      return MONTHS_EN[(+m) - 1] + ' ' + y;
    });
    str = str.replace(/星期[日一二三四五六]/g, function (w) {
      return WEEK_EN['日一二三四五六'.indexOf(w.charAt(2))];
    });
    return str.replace(PHRASE_RE, function (m) { return PHRASES[m] != null ? PHRASES[m] : m; });
  }
  /* 让所有页面的 innerHTML / textContent 渲染自动经过翻译 */
  (function hookDomTranslation() {
    try {
      var htmlDesc = Object.getOwnPropertyDescriptor(Element.prototype, 'innerHTML');
      if (htmlDesc && htmlDesc.set) {
        Object.defineProperty(Element.prototype, 'innerHTML', {
          configurable: true, enumerable: htmlDesc.enumerable,
          get: function () { return htmlDesc.get.call(this); },
          set: function (v) { return htmlDesc.set.call(this, typeof v === 'string' ? tr(v) : v); }
        });
      }
      var textDesc = Object.getOwnPropertyDescriptor(Node.prototype, 'textContent');
      if (textDesc && textDesc.set) {
        Object.defineProperty(Node.prototype, 'textContent', {
          configurable: true, enumerable: textDesc.enumerable,
          get: function () { return textDesc.get.call(this); },
          set: function (v) { return textDesc.set.call(this, typeof v === 'string' ? tr(v) : v); }
        });
      }
      var origInsert = Element.prototype.insertAdjacentHTML;
      if (origInsert) {
        Element.prototype.insertAdjacentHTML = function (pos, html) {
          return origInsert.call(this, pos, typeof html === 'string' ? tr(html) : html);
        };
      }
    } catch (e) {}
  })();
  function applyI18nDOM() {
    if (getLang() !== 'en') return;
    try {
      document.title = tr(document.title);
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          if (!n.nodeValue || !/[\u4e00-\u9fff]/.test(n.nodeValue)) return NodeFilter.FILTER_REJECT;
          var tag = n.parentNode && n.parentNode.tagName;
          if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TEXTAREA') return NodeFilter.FILTER_REJECT;
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      var nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      for (var i = 0; i < nodes.length; i++) nodes[i].nodeValue = tr(nodes[i].nodeValue);
      var els = document.querySelectorAll('[placeholder],[title],[aria-label],[value]');
      for (var j = 0; j < els.length; j++) {
        var el = els[j];
        if (el.hasAttribute('placeholder')) el.setAttribute('placeholder', tr(el.getAttribute('placeholder')));
        if (el.hasAttribute('title')) el.setAttribute('title', tr(el.getAttribute('title')));
        if (el.hasAttribute('aria-label')) el.setAttribute('aria-label', tr(el.getAttribute('aria-label')));
        if (el.hasAttribute('value') && (el.tagName === 'INPUT' || el.tagName === 'BUTTON')) {
          var tp = el.getAttribute('type');
          if (!tp || tp === 'text' || tp === 'submit' || tp === 'button' || tp === 'search' || tp === 'password') {
            el.setAttribute('value', tr(el.getAttribute('value')));
          }
        }
      }
    } catch (e) {}
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyI18nDOM);
  else applyI18nDOM();
  window.addEventListener('load', applyI18nDOM);

  document.documentElement.setAttribute('lang', getLang() === 'en' ? 'en' : 'zh-CN');

  /* 动态导航渲染：pages 传入当前页标识 */
  function renderHeader(active) {
    var u = currentUser();
    var host = document.getElementById('site-header'); if (!host) return;
    var nav = [
      { key: 'home', text: t('home'), href: 'index.html' },
      { key: 'explore', text: t('discover'), href: 'discover.html' },
      { key: 'publish', text: t('publish'), href: 'publish.html' },
      { key: 'profile', text: t('profile'), href: 'profile.html' }
    ];
    if (u) {
      var count = unreadCount();
      nav.push({ key: 'messages', text: t('messages') + (count ? ' <b class="unread">' + count + '</b>' : ''), href: 'messages.html' });
    }
    if (u && u.role === 'admin') nav.push({ key: 'admin', text: t('admin'), href: 'admin.html' });
    var links = nav.map(function (n) {
      return '<a href="' + n.href + '" class="nav-link' + (active === n.key ? ' active' : '') + '">' + n.text + '</a>';
    }).join('');
    var lang = getLang();
    var langBtn = '<button type="button" class="lang-switch" id="btnLang" title="' + esc(t('langTip')) + '" aria-label="Language">' +
      '<span class="lang-opt' + (lang === 'zh' ? ' active' : '') + '">中</span><span class="lang-sep">/</span>' +
      '<span class="lang-opt' + (lang === 'en' ? ' active' : '') + '">EN</span></button>';
    var userArea = u
      ? '<div class="user-area">' + avatarHTML(u, 38) + '<a href="profile.html" class="nav-user">' + esc(u.nickname) + '</a><button class="btn-logout" id="btnLogout">' + t('logout') + '</button></div>'
      : '<div class="user-area"><a href="login.html" class="nav-link">' + t('login') + '</a><a href="register.html" class="btn btn-primary btn-sm">' + t('register') + '</a></div>';
    var kw = location.hash.indexOf('#search=') === 0 ? decodeURIComponent(location.hash.slice(8)) : '';
    var searchBox =
      '<form class="header-search" id="headerSearch" role="search">' +
      '<input id="headerSearchInput" type="search" value="' + esc(kw) + '" placeholder="' + esc(t('searchPlaceholder')) + '" aria-label="' + esc(t('searchLabel')) + '">' +
      '<button type="submit" aria-label="Search">🔍</button></form>';
    host.innerHTML =
      '<div class="brand"><a href="index.html"><span class="brand-bubble">campus</span><span class="brand-dot">.</span></a><span class="brand-sub">' + esc(t('brandSub')) + '</span></div>' +
      searchBox +
      '<nav class="main-nav">' + links + '</nav>' +
      langBtn +
      userArea;
    applyTheme();
    var langSwitch = document.getElementById('btnLang');
    if (langSwitch) langSwitch.onclick = function () {
      setLang(getLang() === 'zh' ? 'en' : 'zh');
      location.reload();
    };
    var searchForm = document.getElementById('headerSearch');
    if (searchForm) searchForm.onsubmit = function (event) {
      event.preventDefault();
      var word = document.getElementById('headerSearchInput').value.trim();
      if (!word) { toast(t('enterKeyword'), 'warn'); return; }
      var target = 'index.html' + (urlLang() ? '?lang=' + urlLang() : '') + '#search=' + encodeURIComponent(word);
      if (location.pathname.split('/').pop() === 'index.html' && location.hash === '#search=' + encodeURIComponent(word)) {
        window.dispatchEvent(new Event('hashchange'));
      } else location.href = target;
    };
    var logout = document.getElementById('btnLogout');
    if (logout) logout.onclick = function () {
      confirmBox(t('logoutConfirm'), function () { setSession(null); location.href = 'index.html'; });
    };
  }
  function renderFooter() {
    var host = document.getElementById('site-footer'); if (!host) return;
    host.innerHTML = '<div class="footer-inner"><span class="footer-logo">campus<span class="brand-dot">.</span></span><span>' + esc(t('footerTagline')) + '</span>' +
      '<span class="footer-links"><a href="#">' + t('about') + '</a><a href="#">' + t('privacy') + '</a><a href="#">' + t('contact') + '</a></span>' +
      '<span>' + t('footerCopy') + '</span></div>';
  }

  /* 无本地存储权限时，站内页面跳转自动延续 ?lang=，保证中英切换跨页有效 */
  document.addEventListener('click', function (e) {
    var ul = urlLang();
    if (!ul) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.hasAttribute('download') || a.target === '_blank') return;
    try {
      var u = new URL(a.getAttribute('href'), location.href);
      if (u.protocol !== location.protocol || u.host !== location.host || !/\.html$/i.test(u.pathname)) return;
      if (u.searchParams.get('lang') !== ul) { u.searchParams.set('lang', ul); a.setAttribute('href', u.toString()); }
    } catch (err) {}
  }, true);

  /* ---------- 导出 ---------- */
  global.CW = {
    conversations: conversations, sendMessage: sendMessage, readChat: readChat, unreadChatCount: unreadChatCount,
    notices: notices, markNotices: markNotices, unreadCount: unreadCount,
    KEY: KEY, uid: uid, now: now, esc: esc, fmtTime: fmtTime, fmtFull: fmtFull, qs: qs, qsa: qsa,
    dateKey: dateKey, todayKey: todayKey, getLang: getLang, setLang: setLang, t: t, tr: tr, applyI18nDOM: applyI18nDOM,
    avatarHTML: avatarHTML, avatarColor: avatarColor, coverHTML: coverHTML,
    db: db, save: save, saveOK: saveOK, resetAll: resetAll,
    getSession: getSession, setSession: setSession, currentUser: currentUser, isAdmin: isAdmin,
    getUsers: getUsers, getUser: getUser, getUserByStudent: getUserByStudent, findUser: findUser,
    createUser: createUser, updateUser: updateUser, setStatus: setStatus, resetProfile: resetProfile, touchUser: touchUser,
    getPosts: getPosts, getPost: getPost, createPost: createPost, deletePost: deletePost, updatePost: updatePost,
    visiblePosts: visiblePosts, canSee: canSee, postsByUser: postsByUser, hotPosts: hotPosts, feedFor: feedFor,
    recommendUsers: recommendUsers, search: search, topicUrl: topicUrl, postTopics: postTopics,
    toggleLike: toggleLike, toggleCollect: toggleCollect, repost: repost, repostSource: repostSource, addComment: addComment, toggleCommentLike: toggleCommentLike, deleteComment: deleteComment,
    MOODS: MOODS, getMoods: getMoods, myMood: myMood, setMood: setMood,
    isFollowing: isFollowing, toggleFollow: toggleFollow,
    doCheckin: doCheckin, checkedToday: checkedToday, checkinsOf: checkinsOf, checkinStats: checkinStats,
    recordVisit: recordVisit, visitsOf: visitsOf, removeVisit: removeVisit, clearVisits: clearVisits, likedPostsOf: likedPostsOf,
    getDrafts: getDrafts, getDraft: getDraft, saveDraft: saveDraft, deleteDraft: deleteDraft, publishDraft: publishDraft, togglePin: togglePin,
    commonEvidence: commonEvidence, sendApply: sendApply, appliesFor: appliesFor, appliesBy: appliesBy, applyBetween: applyBetween, respondApply: respondApply,
    annualReport: annualReport,
    toast: toast, confirmBox: confirmBox, applyTheme: applyTheme, requireLogin: requireLogin,
    renderHeader: renderHeader, renderFooter: renderFooter
  };
})(window);
