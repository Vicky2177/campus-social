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
      ]
    };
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
          if (isValid(d)) { _cache = d; _cacheRaw = raw; return _cache; }
        } catch (e) {}
      }
    }
    return load();
  }
  /* 强制重置为干净的种子数据（供用户手动恢复演示环境） */
  function resetAll() {
    _cache = defaultDB();
    _cacheRaw = JSON.stringify(_cache);
    lastSaveError = false;
    try {
      localStorage.setItem(KEY, _cacheRaw);
      localStorage.removeItem(OLD_KEY);
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem('campusweb_remember');
    } catch (e) {}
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
  function visiblePosts(viewer) { return getPosts().filter(function (p) { return canSee(p, viewer); }).sort(function (a, b) { return b.time - a.time; }); }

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
    return unreadChatCount() + notices().filter(function (item) { return !item.read; }).length;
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
      brandSub: 'CAMPUS LIFE & SOCIAL',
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
  function getLang() { try { return localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'zh'; } catch (e) { return 'zh'; } }
  function setLang(lang) {
    var l = lang === 'en' ? 'en' : 'zh';
    try { localStorage.setItem(LANG_KEY, l); } catch (e) {}
    document.documentElement.setAttribute('lang', l === 'en' ? 'en' : 'zh-CN');
    document.dispatchEvent(new CustomEvent('cw:langchange', { detail: { lang: l } }));
    return l;
  }
  function t(key) {
    var dict = I18N[getLang()] || I18N.zh;
    return dict[key] != null ? dict[key] : (I18N.zh[key] != null ? I18N.zh[key] : key);
  }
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
      renderHeader(active);
      renderFooter();
    };
    var searchForm = document.getElementById('headerSearch');
    if (searchForm) searchForm.onsubmit = function (event) {
      event.preventDefault();
      var word = document.getElementById('headerSearchInput').value.trim();
      if (!word) { toast(t('enterKeyword'), 'warn'); return; }
      var target = 'index.html#search=' + encodeURIComponent(word);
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

  /* ---------- 导出 ---------- */
  global.CW = {
    conversations: conversations, sendMessage: sendMessage, readChat: readChat, unreadChatCount: unreadChatCount,
    notices: notices, markNotices: markNotices, unreadCount: unreadCount,
    KEY: KEY, uid: uid, now: now, esc: esc, fmtTime: fmtTime, fmtFull: fmtFull, qs: qs, qsa: qsa,
    dateKey: dateKey, todayKey: todayKey, getLang: getLang, setLang: setLang, t: t,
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
    toast: toast, confirmBox: confirmBox, applyTheme: applyTheme, requireLogin: requireLogin,
    renderHeader: renderHeader, renderFooter: renderFooter
  };
})(window);
