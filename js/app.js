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
    var txt = CW.postText(p.content);
    var imgs = CW.imageGrid(p.images);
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
      '</div>' +
      '<div class="mood-picker" hidden>' + CW.MOODS.map(function (m) {
        return '<button type="button" class="mood-opt' + (myMood === m ? ' sel' : '') + '" data-mood="' + m + '" title="' + m + '">' + m + '</button>';
      }).join('') + '</div>';

    return '<article class="post-card" data-id="' + p.id + '">' +
      '<div class="post-head">' + CW.avatarHTML(author, 46) +
        '<div><a href="user.html?id=' + p.authorId + '" class="post-author">' + esc(author ? author.nickname : '已注销') + '</a>' +
        '<div class="post-meta">学号 ' + esc(author ? author.studentId : '-') + ' · ' + CW.scopeLabel(p) + '</div></div>' +
        '<div class="post-controls"><span class="post-time">' + CW.fmtTime(p.time) + '</span>' + CW.postMenu(p) + '</div>' +
      '</div>' +
      CW.postInfo(p) + '<div class="post-text">' + txt + '</div>' + CW.quoteHTML(p) + imgs + moodBar + actions +
      '<div class="comment-area"></div>' +
      '</article>';
  }

  var topic = new URLSearchParams(location.search).get('topic');
  function renderFeed() {
    var mode = CW.qs('#feed-mode').value;
    var posts = mode === 'following' ? CW.feedFor(me) : CW.visiblePosts(me);
    var host = CW.qs('#feedList');
    var heading = '';
    if (topic) {
      posts = posts.filter(function (post) { return CW.postTopics(post).includes(topic); });
      heading = '<div class="topic-filter"><strong>#' + esc(topic) + ' · ' + posts.length +
        ' 条动态</strong><a href="index.html#feedList">清除筛选 ×</a></div>';
    }
    host.innerHTML = heading + (posts.length ? posts.map(postCard).join('')
      : '<div class="card empty"><div>🌱</div><p>这里还没有动态，去发布第一条吧！</p></div>');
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
      if (!panel) return;
      var shouldOpen = panel.hidden;
      CW.qsa('.mood-picker', CW.qs('#feedList')).forEach(function (p) {
        p.hidden = true;
        p.style.display = '';
      });
      panel.hidden = !shouldOpen;
      return;
    }

    if (act === 'comment') {
      var area = CW.qs('.comment-area', card);
      if (area.firstChild) { area.replaceChildren(); return; }
      CW.mountComments(area, id, me, function (count) {
        btn.textContent = '💬 评论 ' + count;
        renderSide();
      });
      return;
    }
    if (!CW.requireLogin()) return;
    var post = CW.getPost(id);
    if (act === 'like') { CW.toggleLike(id, me.id); CW.toast(post.likes.indexOf(me.id) >= 0 ? '已点赞 ❤️' : '已取消点赞'); }
    else if (act === 'repost') { return CW.openRepost(id, function () { renderFeed(); renderSide(); renderTicker(); }); }
    else if (act === 'collect') { var c = CW.toggleCollect(id, me.id); CW.toast(c ? '已收藏 ⭐' : '已取消收藏'); }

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
  document.addEventListener('scopechange', renderSide);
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
    var topics = Object.create(null);
    CW.visiblePosts(me).forEach(function (p) { CW.postTopics(p).forEach(function (t) { topics[t] = (topics[t] || 0) + 1; }); });
    var arr = Object.keys(topics).sort(function (a, b) { return topics[b] - topics[a]; }).slice(0, 6);
    CW.qs('#topicList').innerHTML = arr.map(function (t) {
      return '<a href="' + CW.topicUrl(t) + '" class="tag-chip" style="margin:0 6px 8px 0;display:inline-block">#' + esc(t) + ' <small>(' + topics[t] + ')</small></a>';
    }).join('');

    renderBlindBox();
    var annualHost = CW.qs('#annualTeaser');
    if (annualHost) {
      annualHost.innerHTML = me
        ? '<p style="font-size:13px;color:var(--ink-2);margin:0 0 10px">看看今年你在校园留下的动态、签到与互动足迹～</p>' +
          '<a href="annual.html" class="btn btn-primary btn-sm">🎴 生成我的年度回忆</a>'
        : '<p style="font-size:13px;color:var(--ink-3);margin:0">登录后即可生成属于你的校园年度报告</p>';
    }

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
  function renderSearch() {
    var old = document.getElementById('searchResult');
    if (old) old.remove();
    var input = document.getElementById('headerSearchInput');
    if (location.hash.indexOf('#search=') !== 0) { if (input) input.value = ''; return; }
    var kw = decodeURIComponent(location.hash.slice(8)).trim();
    if (!kw) return;
    if (input) input.value = kw;
    var r = CW.search(kw);
    var users = r.users.map(function (u) {
      return '<a class="tag-chip search-user" href="user.html?id=' + encodeURIComponent(u.id) + '">' +
        CW.avatarHTML(u, 26) + ' ' + esc(u.nickname) + '</a>';
    }).join('') || '<p class="search-empty">没有匹配的同学</p>';
    var posts = r.posts.map(function (p) {
      var author = CW.getUser(p.authorId);
      return '<a class="search-post" href="detail.html?id=' + encodeURIComponent(p.id) + '">' +
        '<div><b>' + esc(author ? author.nickname : '同学') + '</b>　' +
        esc(p.content.slice(0, 90)) + (p.content.length > 90 ? '…' : '') + '</div>' +
        '<small>' + CW.fmtTime(p.time) + ' · ' +
        CW.postTopics(p).map(function (t) { return '#' + esc(t); }).join(' ') + '</small></a>';
    }).join('') || '<p class="search-empty">没有匹配的公开动态</p>';
    var box = document.createElement('div');
    box.id = 'searchResult';
    box.className = 'card search-result';
    box.innerHTML = '<div class="search-head"><h2 class="section-title">搜索「' + esc(kw) + '」</h2>' +
      '<a class="btn btn-ghost btn-sm" href="index.html#feedList">清除搜索 ×</a></div>' +
      '<p>找到' + r.users.length + '位用户，' + r.posts.length + '条公开动态</p>' +
      '<h3>同学</h3><div class="search-chips">' + users + '</div>' +
      '<h3>动态</h3><div class="search-posts">' + posts + '</div>';
    CW.qs('#feedList').insertBefore(box, CW.qs('#feedList').firstChild);
  }
  window.addEventListener('hashchange', renderSearch);
  renderSearch();
})();
