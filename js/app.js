/* 首页逻辑：游客浏览 / 动态流 / 互动 / 热门 / 推荐 / 跑马灯 */
(function () {
  'use strict';
  var CW = window.CW, esc = CW.esc, me = CW.currentUser();

  CW.renderHeader('home');
  CW.renderFooter();

  /* ---- Hero 按钮 ---- */
  CW.qs('#heroActions').innerHTML = me
    ? '<a href="publish.html" class="btn btn-primary">✏️ 发布动态</a><a href="profile.html" class="btn">我的主页</a>'
    : '<a href="register.html" class="btn btn-primary">🎓 立即注册</a><a href="login.html" class="btn">登录</a>';

  if (me) { CW.touchUser(me.id); }

  /* ---- 实时时钟 ---- */
  function tick() {
    var d = new Date();
    var week = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'][d.getDay()];
    CW.qs('#infoDate').textContent = d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
    CW.qs('#infoClock').textContent = week + ' ' + [d.getHours(), d.getMinutes(), d.getSeconds()].map(function (n) { return n < 10 ? '0' + n : n; }).join(':');
  }
  tick(); setInterval(tick, 1000);

  /* ---- 统计 ---- */
  CW.qs('#statUsers').textContent = CW.getUsers().filter(function (u) { return u.status === 'active' && u.role !== 'admin'; }).length;

  if (me) CW.qs('#checkinLine').innerHTML = CW.checkedToday(me.id) ? '✅ 今日已打卡签到' : '📌 今日还没打卡，去主页签到吧';

  /* ---- 跑马灯：新动态提示 ---- */
  function renderTicker() {
    CW.qs('#statPosts').textContent = CW.visiblePosts(me).filter(function (p) { return CW.now() - p.time < 86400000; }).length;
    var lines = CW.visiblePosts(me).slice(0, 5).map(function (p) {
      var author = CW.getUser(p.authorId);
      return '<span>🔔 <b>' + esc(author ? author.nickname : '同学') + '</b> 发布了新动态：' + esc(p.content.slice(0, 20)) + '…</span>';
    });
    CW.qs('#tickerTrack').innerHTML = lines.join('') + lines.join('');
  }
  renderTicker();

  /* ---- 游客提示 ---- */
  CW.qs('#guestNote').style.display = me ? 'none' : 'block';

  /* ---- 动态卡片 ---- */
  function actionBtn(cls, icon, label, count, extra) {
    return '<button class="act ' + cls + '" ' + (extra || '') + '>' + icon + ' ' + label + (count !== undefined ? ' ' + count : '') + '</button>';
  }
  function postCard(p) {
    var author = CW.getUser(p.authorId);
    var liked = me && p.likes.indexOf(me.id) >= 0;
    var collected = me && p.collects.indexOf(me.id) >= 0;
    var vis = p.visibility === 'public' ? '公开' : (p.visibility === 'friends' ? '仅好友' : '仅自己');
    var txt = esc(p.content).replace(/#([^\s#]+)/g, '<span class="topic">#$1</span>');
    var imgs = p.images && p.images.length
      ? '<div class="post-images ' + (p.images.length >= 3 ? 'three' : p.images.length === 2 ? 'two' : 'one') + '">' + p.images.map(function (im) { return CW.coverHTML(im); }).join('') + '</div>'
      : '';
    /* 心情回应分布 */
    var moods = CW.getMoods(p), myMood = CW.myMood(p, me ? me.id : '');
    var moodCount = CW.MOODS.reduce(function (s, m) { return s + ((moods[m] && moods[m].length) || 0); }, 0);
    var moodSummary = CW.MOODS.filter(function (m) { return moods[m] && moods[m].length; }).map(function (m) {
      return '<span class="mood-bubble' + (myMood === m ? ' mine' : '') + '">' + m + ' ' + moods[m].length + '</span>';
    }).join('');
    var moodBar = (moodSummary || myMood)
      ? '<div class="mood-bar">' + (moodSummary || '') + (myMood ? '<span class="mood-mine-tag">你的回应 ' + myMood + '</span>' : '') + '</div>'
      : '';

    var actions = '<div class="post-actions">' +
      actionBtn('like' + (liked ? ' liked' : ''), liked ? '❤️' : '🤍', '赞', p.likes.length, 'data-act="like"') +
      '<button class="act mood-trigger" data-act="mood">' + (myMood || '😊') + ' 心情' + (moodCount ? ' ' + moodCount : '') + '</button>' +
      actionBtn('', '💬', '评论', p.comments.length, 'data-act="comment"') +
      actionBtn('', '🔁', '转发', p.reposts, 'data-act="repost"') +
      actionBtn(collected ? 'collected' : '', collected ? '⭐' : '☆', '收藏', '', 'data-act="collect"') +
      (me && me.id === p.authorId ? actionBtn('danger', '🗑️', '删除', '', 'data-act="delete"') : '') +
      '</div>' +
      '<div class="mood-picker" hidden>' + CW.MOODS.map(function (m) {
        return '<button type="button" class="mood-opt' + (myMood === m ? ' sel' : '') + '" data-mood="' + m + '" title="' + m + '">' + m + '</button>';
      }).join('') + '</div>';

    return '<article class="post-card" data-id="' + p.id + '">' +
      '<div class="post-head">' + CW.avatarHTML(author, 46) +
        '<div><a href="user.html?id=' + p.authorId + '" class="post-author">' + esc(author ? author.nickname : '已注销') + '</a>' +
        '<div class="post-meta">学号 ' + esc(author ? author.studentId : '-') + ' · <span class="post-visibility">' + vis + '</span></div></div>' +
        '<span class="post-time">' + CW.fmtTime(p.time) + '</span>' +
      '</div>' +
      '<div class="post-text">' + txt + '</div>' + CW.quoteHTML(p) + imgs + moodBar + actions +
      '<div class="comment-area"></div>' +
      '</article>';
  }

  function renderFeed() {
    var mode = CW.qs('#feed-mode').value;
    var posts = mode === 'following' ? CW.feedFor(me) : CW.visiblePosts(me);
    var host = CW.qs('#feedList');
    host.innerHTML = posts.length ? posts.map(postCard).join('')
      : '<div class="card empty"><div>🌱</div><p>这里还没有动态，去发布第一条吧！</p></div>';
    CW.qsa('.feed-tabs button').forEach(function (b) { b.classList.toggle('active', b.dataset.mode === mode); });
  }
  renderFeed();

  /* ---- 关注 / 全站切换 ---- */
  CW.qsa('.feed-tabs button').forEach(function (btn) {
    btn.onclick = function () {
      CW.qs('#feed-mode').value = btn.dataset.mode;
      renderFeed();
    };
  });

  /* ---- 动态互动（事件委托） ---- */
  CW.qs('#feedList').addEventListener('click', function (e) {
    /* 心情选项点击：优先处理 */
    var moodOpt = e.target.closest('[data-mood]');
    if (moodOpt) {
      if (!CW.requireLogin()) return;
      var mcard = e.target.closest('.post-card');
      var chosen = CW.setMood(mcard.dataset.id, me.id, moodOpt.dataset.mood);
      CW.toast(chosen ? '已回应 ' + chosen : '已取消心情回应');
      renderFeed(); return;
    }
    var btn = e.target.closest('[data-act]'); if (!btn) return;
    var card = e.target.closest('.post-card'), id = card.dataset.id;
    var act = btn.dataset.act;

    if (act === 'mood') {
      if (!CW.requireLogin()) return;
      var panel = CW.qs('.mood-picker', card);
      CW.qsa('.mood-picker', CW.qs('#feedList')).forEach(function (p) { if (p !== panel) p.style.display = 'none'; });
      if (!panel) return;
      CW.qsa('.mood-picker', CW.qs('#feedList')).forEach(function (p) { p.hidden = true; });
      panel.hidden = !panel.hidden;
      return;
    }

    if (act === 'comment') {
      if (!CW.requireLogin()) return;
      var area = CW.qs('.comment-area', card);
      if (area.innerHTML) { area.innerHTML = ''; return; }
      var p = CW.getPost(id);
      area.innerHTML = '<div class="comment-form"><input placeholder="写下你的评论…" maxlength="200"><button class="btn btn-rose btn-sm" data-send>发送</button></div>' +
        (p.comments.length ? '<div>' + p.comments.map(function (c) {
          var cu = CW.getUser(c.authorId);
          return '<div class="comment">' + CW.avatarHTML(cu, 32) + '<div class="comment-body"><span class="comment-author">' + esc(cu ? cu.nickname : '同学') + '</span><span class="comment-time">' + CW.fmtTime(c.time) + '</span><div class="comment-text">' + esc(c.content) + '</div></div></div>';
        }).join('') + '</div>' : '');
      var input = CW.qs('input', area);
      input.focus();
      CW.qs('[data-send]', area).onclick = function () {
        if (!input.value.trim()) return CW.toast('评论不能为空', 'warn');
        CW.addComment(id, me.id, input.value.trim());
        CW.toast('评论成功 💬'); renderFeed();
      };
      input.onkeydown = function (ev) { if (ev.key === 'Enter') CW.qs('[data-send]', area).click(); };
      return;
    }
    if (!CW.requireLogin()) return;
    var post = CW.getPost(id);
    if (act === 'like') { CW.toggleLike(id, me.id); CW.toast(post.likes.indexOf(me.id) >= 0 ? '已点赞 ❤️' : '已取消点赞'); }
    else if (act === 'repost') { return CW.openRepost(id, function () { renderFeed(); renderSide(); renderTicker(); }); }
    else if (act === 'collect') { var c = CW.toggleCollect(id, me.id); CW.toast(c ? '已收藏 ⭐' : '已取消收藏'); }
    else if (act === 'delete') {
      CW.confirmBox('确定删除这条动态吗？删除后无法恢复。', function () {
        CW.deletePost(id, me.id); CW.toast('已删除'); renderTicker(); renderFeed(); renderSide();
      });
      return;
    }
    renderFeed(); renderSide();
  });

  /* ---- 缘分盲盒：随机匹配一位校友 ---- */
  var blindMatch = null;
  function renderBlindBox() {
    var host = CW.qs('#blindBox'); if (!host) return;
    if (!blindMatch) {
      host.innerHTML =
        '<div class="blind-idle"><div class="blind-emoji">🎁</div>' +
        '<p>今天想认识哪位校友？<br>拆开盲盒，遇见同频的 TA</p>' +
        '<button class="btn btn-primary btn-sm" id="blindOpen">拆开盲盒 ✨</button></div>';
      CW.qs('#blindOpen', host).onclick = function () {
        if (!CW.requireLogin()) return;
        var pool = CW.getUsers().filter(function (u) {
          return u.role !== 'admin' && u.status === 'active' && u.id !== me.id &&
            !CW.isFollowing(me.id, u.id);
        });
        if (!pool.length) { CW.toast('你已经关注了所有校友，太厉害了！', 'warn'); return; }
        blindMatch = pool[Math.floor(Math.random() * pool.length)];
        renderBlindBox();
        CW.toast('缘分到了！来看看这位新朋友 🎉');
      };
      return;
    }
    var u = blindMatch, shared = (u.tags || []).filter(function (t) {
      return (me.tags || []).indexOf(t) >= 0;
    });
    host.innerHTML =
      '<div class="blind-result">' +
      '<div class="blind-avatar">' + CW.avatarHTML(u, 64) + '</div>' +
      '<div class="blind-name">' + esc(u.nickname) + '</div>' +
      '<div class="blind-meta">@' + esc(u.studentId) + ' · ' + esc((u.tags || []).slice(0, 2).join(' / ') || '校园同学') + '</div>' +
      (shared.length ? '<div class="blind-shared">✨ 你俩都喜欢 #' + esc(shared[0]) + '</div>' : '<div class="blind-shared">✨ 也许能发现新的共同爱好</div>') +
      '<div class="blind-btns"><a class="btn btn-sm" href="user.html?id=' + u.id + '">看看 TA</a>' +
      '<button class="btn btn-sm btn-primary" id="blindFollow">+ 关注</button></div>' +
      '<button class="blind-again" id="blindAgain">🔄 再抽一次</button></div>';
    CW.qs('#blindFollow', host).onclick = function () {
      CW.toggleFollow(me.id, u.id); CW.toast('已关注 ' + u.nickname + ' 💚');
      this.textContent = '已关注 ✓'; this.disabled = true; renderSide();
    };
    CW.qs('#blindAgain', host).onclick = function () {
      var pool = CW.getUsers().filter(function (x) {
        return x.role !== 'admin' && x.status === 'active' && x.id !== me.id &&
          x.id !== u.id && !CW.isFollowing(me.id, x.id);
      });
      if (!pool.length) { CW.toast('没有更多候选校友啦', 'warn'); return; }
      blindMatch = pool[Math.floor(Math.random() * pool.length)]; renderBlindBox();
    };
  }

  /* ---- 侧栏：热门推荐（按点赞动态更新） ---- */
  function renderSide() {
    var hot = CW.hotPosts(5);
    CW.qs('#hotList').innerHTML = hot.map(function (p, i) {
      return '<div class="hot-item" data-goto="' + p.id + '"><span class="hot-rank">' + (i + 1) + '</span><div><div class="hot-title">' + esc(p.content.slice(0, 26)) + (p.content.length > 26 ? '…' : '') + '</div><div class="hot-num">❤️ ' + p.likes.length + ' · 💬 ' + p.comments.length + '</div></div></div>';
    }).join('');
    var recs = CW.recommendUsers(me, 4);
    CW.qs('#recommendList').innerHTML = recs.map(function (u) {
      return '<div class="hot-item" style="cursor:default">' + CW.avatarHTML(u, 40) +
        '<div style="flex:1"><div class="hot-title"><a href="user.html?id=' + u.id + '">' + esc(u.nickname) + '</a></div><div class="hot-num">' + esc(u.bio.slice(0, 18)) + (u.bio.length > 18 ? '…' : '') + '</div></div>' +
        '<button class="btn btn-sm ' + (me && CW.isFollowing(me.id, u.id) ? 'btn-ghost' : 'btn-primary') + '" data-follow="' + u.id + '">' + (me && CW.isFollowing(me.id, u.id) ? '已关注' : '+关注') + '</button></div>';
    }).join('');
    var topics = {};
    CW.visiblePosts(me).forEach(function (p) { p.topics.forEach(function (t) { topics[t] = (topics[t] || 0) + 1; }); });
    var arr = Object.keys(topics).sort(function (a, b) { return topics[b] - topics[a]; }).slice(0, 6);
    CW.qs('#topicList').innerHTML = arr.map(function (t) {
      return '<span class="tag-chip" style="margin:0 6px 8px 0;display:inline-block">#' + esc(t) + ' <small>(' + topics[t] + ')</small></span>';
    }).join('');

    renderBlindBox();

    CW.qsa('[data-goto]').forEach(function (el) { el.onclick = function () { location.href = 'detail.html?id=' + el.dataset.goto; }; });
    CW.qsa('[data-follow]').forEach(function (b) {
      b.onclick = function () {
        if (!CW.requireLogin()) return;
        var added = CW.toggleFollow(me.id, b.dataset.follow);
        CW.toast(added ? '关注成功 💚' : '已取关'); renderSide(); renderFeed();
      };
    });
  }
  renderSide();

  /* ---- 主题切换 ---- */
  CW.qs('#themeToggle').onclick = function () {
    if (!me) return CW.toast('登录后即可切换夜间模式', 'warn');
    var theme = CW.getUser(me.id).theme === 'dark' ? 'light' : 'dark';
    CW.updateUser(me.id, { theme: theme });
    CW.applyTheme();
    CW.qs('#themeToggle').textContent = theme === 'dark' ? '☀️' : '🌙';
    CW.toast(theme === 'dark' ? '已切换到夜间模式' : '已切换到日间模式');
  };
  if (me && CW.getUser(me.id).theme === 'dark') CW.qs('#themeToggle').textContent = '☀️';

  /* ---- 搜索（URL hash） ---- */
  if (location.hash.indexOf('#search=') === 0) {
    var kw = decodeURIComponent(location.hash.slice(8));
    var r = CW.search(kw);
    var box = document.createElement('div');
    box.className = 'card';
    box.innerHTML = '<h2 class="section-title">搜索「' + esc(kw) + '」</h2><p>找到 ' + r.users.length + ' 位用户，' + r.posts.length + ' 条动态</p>' +
      r.users.map(function (u) { return '<a class="tag-chip" style="display:inline-block;margin:4px" href="user.html?id=' + u.id + '">' + CW.avatarHTML(u, 26) + ' ' + esc(u.nickname) + '</a>'; }).join('');
    CW.qs('#feedList').insertBefore(box, CW.qs('#feedList').firstChild);
  }
})();
