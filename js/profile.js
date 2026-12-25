/* 个人主页：资料展示与编辑、打卡签到、历史动态、相册墙 */
(function () {
  'use strict';
  var CW = window.CW, esc = CW.esc;
  CW.renderHeader('profile'); CW.renderFooter();

  var me = CW.currentUser();
  if (!me) { CW.toast('请先登录', 'warn'); setTimeout(function () { location.href = 'login.html'; }, 800); return; }

  var ALL_TAGS = ['摄影', '设计', '编程', '跑步', '篮球', '咖啡', '美食', '音乐', '电影', '阅读', '学习', '旅行', '逛展', '写作', '健身', '钢琴'];
  var EMOJIS = ['🐻', '🐱', '🐼', '🦊', '🐨', '🐯', '🦁', '🐰', '🐧', '🦄', '🐸', '🐙'];
  var editAvatar = '🐻', editTags = [];

  function renderProfile() {
    me = CW.getUser(me.id);
    var posts = CW.getPosts();
    var postCount = posts.filter(function (p) { return p.authorId === me.id; }).length;
    var checked = CW.checkedToday(me.id);
    CW.qs('#profileBox').innerHTML =
      '<div class="profile-head">' +
        '<div class="profile-info">' +
        '<div class="profile-details">' +
        '<div class="profile-main">' + CW.avatarHTML(me, 92) +
          '<div><h1 class="profile-name">' + esc(me.nickname) + '</h1><div class="profile-sid">学号：' + esc(me.studentId) + ' · ' + (me.role === 'admin' ? '管理员' : '在校学生') + '</div></div>' +
        '</div>' +
        '<p class="profile-bio">' + esc(me.bio || '这个人很懒，还没有写简介～') + '</p>' +
        '<div class="profile-tags">' + (me.tags.length ? me.tags.map(function (t) { return '<span class="tag-chip sel" style="pointer-events:none">#' + esc(t) + '</span>'; }).join('') : '<span style="color:var(--ink-3);font-size:13px">还没有添加兴趣标签</span>') + '</div>' +
        '<div class="profile-stat">' +
          '<div class="stat"><b>' + postCount + '</b><span>动态</span></div>' +
          CW.profileLists(me) +
          '<div class="stat"><b>' + me.views + '</b><span>访问量</span></div>' +
          '<div class="stat"><b>' + CW.fmtTime(me.lastActive) + '</b><span>最近活跃</span></div>' +
        '</div>' +
        '<div class="profile-actions">' +
          (me.role === 'admin' ? '' : '<button class="btn" data-recovery="' + esc(me.id) + '">生成恢复码</button>') +
          '<button class="btn btn-primary" id="btnEdit">✏️ 编辑资料</button>' +
          '<button class="btn ' + (checked ? 'btn-ghost' : 'btn-rose') + '" id="btnCheckin">' + (checked ? '✅ 今日已签到' : '📌 打卡签到') + '</button>' +
          '<a href="publish.html" class="btn">➕ 发布动态</a>' +
        '</div>' +
        '</div>' +
        '<div class="profile-calendar" id="profileCalendar"></div>' +
        '</div>' +
      '</div>' +
      '<div class="card" style="margin-top:22px"><h3 class="side-title">🖼️ 相册墙</h3>' +
        (function () {
          var imgs = [];
          posts.forEach(function (p) { if (p.authorId === me.id) imgs = imgs.concat(p.images); });
          if (!imgs.length) return '<p style="color:var(--ink-3);font-size:13px">还没有照片，发布带图动态后会显示在这里～</p>';
          return '<div class="photo-wall">' + imgs.slice(0, 12).map(function (im) { return CW.coverHTML(im); }).join('') + '</div>';
        })() +
      '</div>';

    CW.qs('#btnEdit').onclick = openEdit;
    CW.qs('#btnCheckin').onclick = function () { doCheckinAction(); };
    renderCalendar();
  }

  function doCheckinAction() {
    if (CW.doCheckin(me.id)) { CW.toast(CW.t('checkinDone')); renderProfile(); }
    else CW.toast(CW.t('checkinAgain'), 'warn');
  }

  /* ---------- 右侧签到日历 ---------- */
  var nowDate = new Date();
  var calYear = nowDate.getFullYear(), calMonth = nowDate.getMonth();
  function pad2(n) { return n < 10 ? '0' + n : '' + n; }

  function renderCalendar() {
    var host = CW.qs('#profileCalendar'); if (!host) return;
    var stats = CW.checkinStats(me.id);
    var weekdays = CW.t('weekdays');
    var today = CW.todayKey();
    var first = new Date(calYear, calMonth, 1);
    var startDay = first.getDay();
    var daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    var prefix = calYear + '-' + pad2(calMonth + 1) + '-';
    var isCurrentMonth = calYear === nowDate.getFullYear() && calMonth === nowDate.getMonth();
    var cells = '';
    for (var i = 0; i < startDay; i++) cells += '<span class="cal-cell cal-blank"></span>';
    for (var d = 1; d <= daysInMonth; d++) {
      var key = prefix + pad2(d);
      var isDone = !!stats.dates[key];
      var isToday = key === today;
      var isFuture = key > today;
      cells += '<span class="cal-cell' + (isDone ? ' done' : '') + (isToday ? ' today' : '') + (isFuture ? ' future' : '') + '" title="' + key + '">' +
        '<i>' + d + '</i>' + (isDone ? '<em>✓</em>' : '') + '</span>';
    }
    host.innerHTML =
      '<div class="checkin-card">' +
        '<div class="cal-head">' +
          '<button type="button" class="cal-nav" id="calPrev" aria-label="Previous month">‹</button>' +
          '<strong>' + CW.t('monthFmt')(calYear, calMonth) + '</strong>' +
          '<button type="button" class="cal-nav" id="calNext" aria-label="Next month"' + (isCurrentMonth ? ' disabled' : '') + '>›</button>' +
        '</div>' +
        '<div class="cal-week">' + weekdays.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div>' +
        '<div class="cal-grid">' + cells + '</div>' +
      '</div>';
    CW.qs('#calPrev').onclick = function () {
      calMonth--; if (calMonth < 0) { calMonth = 11; calYear--; }
      renderCalendar();
    };
    CW.qs('#calNext').onclick = function () {
      if (calYear === nowDate.getFullYear() && calMonth === nowDate.getMonth()) return;
      calMonth++; if (calMonth > 11) { calMonth = 0; calYear++; }
      renderCalendar();
    };
  }
  document.addEventListener('cw:langchange', renderCalendar);

  function openEdit() {
    editAvatar = me.avatar; editTags = me.tags.slice();
    var f = CW.qs('#editForm');
    f.followersPrivacy.value = me.followersPrivacy || 'public';
    f.followingPrivacy.value = me.followingPrivacy || 'public';
    f.nickname.value = me.nickname; f.bio.value = me.bio || '';
    CW.qs('#editAvatarPicker').innerHTML = EMOJIS.map(function (e) {
      return '<button type="button" class="avatar-opt' + (e === editAvatar ? ' sel' : '') + '" data-emoji="' + e + '" style="background:' + CW.avatarColor(e) + '">' + e + '</button>';
    }).join('');
    CW.qsa('#editAvatarPicker .avatar-opt').forEach(function (b) {
      b.onclick = function () {
        CW.qsa('#editAvatarPicker .avatar-opt').forEach(function (x) { x.classList.remove('sel'); });
        b.classList.add('sel'); editAvatar = b.dataset.emoji;
      };
    });
    CW.qs('#editTagPicker').innerHTML = ALL_TAGS.map(function (t) {
      return '<button type="button" class="tag-chip' + (editTags.indexOf(t) >= 0 ? ' sel' : '') + '" data-tag="' + t + '">#' + t + '</button>';
    }).join('');
    CW.qsa('#editTagPicker .tag-chip').forEach(function (b) {
      b.onclick = function () {
        b.classList.toggle('sel'); var t = b.dataset.tag, i = editTags.indexOf(t);
        if (i >= 0) editTags.splice(i, 1); else editTags.push(t);
      };
    });
    CW.qs('#editModal').style.display = 'flex';
  }
  CW.qs('#editCancel').onclick = function () { CW.qs('#editModal').style.display = 'none'; };
  CW.qs('#editModal').onclick = function (e) { if (e.target.id === 'editModal') CW.qs('#editModal').style.display = 'none'; };
  CW.qs('#editForm').onsubmit = function (e) {
    e.preventDefault();
    var nickname = e.target.nickname.value.trim();
    if (nickname.length < 2) return CW.toast('昵称至少 2 个字', 'warn');
    CW.updateUser(me.id, { nickname: nickname, bio: e.target.bio.value.trim(), avatar: editAvatar, tags: editTags,
      followersPrivacy: e.target.followersPrivacy.value, followingPrivacy: e.target.followingPrivacy.value });
    if (!CW.saveOK()) return CW.toast('资料保存失败，请检查浏览器存储空间', 'warn');
    CW.qs('#editModal').style.display = 'none';
    CW.toast('资料已更新 ✨'); renderProfile(); CW.renderHeader('profile');
  };

  var saved = location.hash === '#saved';
  CW.qs('#postsTab').onclick = function () { location.hash = 'posts'; };
  CW.qs('#savedTab').onclick = function () { location.hash = 'saved'; };
  window.addEventListener('hashchange', function () {
    saved = location.hash === '#saved';
    renderMyPosts();
  });

  function renderMyPosts() {
    var viewer = CW.currentUser();
    if (!viewer || viewer.id !== me.id) return location.reload();
    var mine = CW.getPosts().filter(function (p) { return p.authorId === me.id; });
    var favorites = CW.visiblePosts(viewer).filter(function (p) { return p.collects.indexOf(me.id) >= 0; });
    CW.qs('#postsTab').setAttribute('aria-pressed', !saved);
    CW.qs('#savedTab').setAttribute('aria-pressed', saved);
    CW.qs('#myPostCount').textContent = '(' + mine.length + ')';
    CW.qs('#savedCount').textContent = '(' + favorites.length + ')';
    var posts = saved ? favorites : mine;
    var empty = saved ? '还没有可查看的收藏，点击动态上的 ☆ 即可收藏。' :
      '还没有发布动态，<a href="publish.html" style="color:var(--rose);font-weight:800">去发布第一条</a>';
    CW.qs('#myPosts').innerHTML = posts.length ? posts.map(function (p) {
      var author = CW.getUser(p.authorId) || { nickname: '未知用户' };
      var href = p.authorId === me.id ? 'profile.html' : 'user.html?id=' + encodeURIComponent(p.authorId);
      var txt = CW.postText(p.content);
      return '<article class="post-card" data-id="' + p.id + '">' +
        '<div class="post-head">' + CW.avatarHTML(author, 42) + '<div><a href="' + href + '" class="post-author">' + esc(author.nickname) + '</a><div class="post-meta">' + CW.fmtFull(p.time) + ' · ' + CW.scopeLabel(p) + '</div></div>' +
        (saved ? '<button class="btn btn-ghost btn-sm" style="margin-left:auto" data-remove="' + p.id + '">取消收藏</button>' :
        CW.postMenu(p)) + '</div>' +
        CW.postInfo(p) + '<div class="post-text">' + txt + '</div>' + CW.quoteHTML(p) +
        CW.imageGrid(p.images) +
        '<div class="post-actions"><a href="detail.html?id=' + p.id + '" class="act" style="cursor:pointer">❤️ ' + p.likes.length + ' · 💬 ' + p.comments.length + ' 查看详情</a></div></article>';
    }).join('') : '<div class="card empty"><p>' + empty + '</p></div>';

    CW.qsa('[data-remove]').forEach(function (button) {
      button.onclick = function () {
        var viewer = CW.currentUser();
        if (!viewer || viewer.id !== me.id) return location.reload();
        var post = CW.getPost(button.dataset.remove);
        if (post && post.collects.indexOf(me.id) >= 0) CW.toggleCollect(post.id, me.id);
        renderMyPosts();
        if (!CW.saveOK()) CW.toast('收藏修改未能保存', 'warn');
      };
    });
  }

  renderProfile(); renderMyPosts();
})();
