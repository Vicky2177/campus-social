/* 发现页：横向精选轮播 + 杂志图片网格 + 话题探索 */
(function () {
  'use strict';
  var CW = window.CW, esc = CW.esc, me = CW.currentUser();

  CW.renderHeader('discover');
  CW.renderFooter();

  /* 取可见动态（游客看公开，登录看全部可见） */
  var posts = CW.visiblePosts(me).map(function (post) {
    if (!post.originalId) return post;
    var root = CW.getPost(post.originalId);
    var available = root && root.visibility === 'public';
    var summary = available ? root.content : (root ? '原动态已不再公开' : '原动态已被删除');
    return Object.assign({}, post, {
      images: available ? root.images : [],
      content: '🔁 ' + post.content + ' · ' + summary
    });
  });
  /* 精选按互动热度排序 */
  var hot = posts.slice().sort(function (a, b) {
    var sa = a.likes.length * 2 + a.comments.length + a.reposts + a.collects.length;
    var sb = b.likes.length * 2 + b.comments.length + b.reposts + b.collects.length;
    return sb - sa;
  });

  /* ================= 板块一：横向精选轮播 ================= */
  var PER_PAGE = 5;
  var page = 0;
  var pages = Math.max(1, Math.ceil(hot.length / PER_PAGE));

  function categoryOf(p) {
    var t = (p.topics && p.topics[0]) || '校园';
    return { '校园日常': 'DAILY', '摄影打卡': 'PHOTO', '校园美食': 'FOOD', '运动日常': 'SPORT',
      '学习日常': 'STUDY', '读书笔记': 'READ', '编程': 'CODE', '打卡签到': 'CHECK-IN',
      '音乐': 'MUSIC' }[t] || 'CAMPUS';
  }
  function fmtDate(ts) {
    var d = new Date(ts);
    return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
  }

  function renderPickup() {
    var slice = hot.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
    CW.qs('#pickupTrack').innerHTML = slice.map(function (p) {
      var author = CW.getUser(p.authorId);
      var cover = (p.images && p.images.length) ? CW.coverHTML(p.images[0])
        : CW.coverHTML('grad-' + ((p.id.charCodeAt(p.id.length - 1) % 8) + 1));
      return '<div class="pickup-card" data-goto="' + p.id + '">' +
        '<div class="pickup-img">' + cover + '<span class="pickup-cat">' + categoryOf(p) + '</span></div>' +
        '<div class="pickup-body">' +
          '<div class="pickup-title">' + esc(p.content.slice(0, 30)) + (p.content.length > 30 ? '…' : '') + '</div>' +
          '<div class="pickup-author">by ' + esc(author ? author.nickname : '同学') + '</div>' +
          '<div class="pickup-date">' + fmtDate(p.time) + '</div>' +
        '</div></div>';
    }).join('');
    CW.qs('#pickupPage').textContent = (page + 1) + ' / ' + pages;
    CW.qs('#pickupPrev').disabled = page <= 0;
    CW.qs('#pickupNext').disabled = page >= pages - 1;
    CW.qsa('.pickup-card').forEach(function (el) {
      el.onclick = function () { location.href = 'detail.html?id=' + el.dataset.goto; };
    });
  }
  renderPickup();
  CW.qs('#pickupPrev').onclick = function () { if (page > 0) { page--; renderPickup(); } };
  CW.qs('#pickupNext').onclick = function () { if (page < pages - 1) { page++; renderPickup(); } };

  /* ================= 板块二：杂志图片网格 ================= */
  /* 取带图的动态，最多 7 张拼贴；用不同尺寸 + 圆形 + 贴纸标签 */
  var withImages = posts.filter(function (p) { return p.images && p.images.length; }).slice(0, 7);
  if (withImages.length < 6) {
    /* 补足：用全部动态填充 */
    posts.forEach(function (p) { if (withImages.length < 7 && withImages.indexOf(p) < 0) withImages.push(p); });
  }
  var STICKERS = ['カルチャー', 'FOOD', '6 vq', 'URBAN', '特集', 'PICK UP', 'NO.957'];
  var grid = CW.qs('#magGrid');
  if (!withImages.length) {
    grid.innerHTML = '<p style="grid-column:1/-1;text-align:center;color:var(--ink-3)">还没有可展示的动态，去发布一条吧～</p>';
  } else {
    /* 版式：第1项大正方形(row1 col1)，第2项大正方形(row1 col2)，第3项圆形(row1 col3)，
       第4~6项普通(row2)，第7项普通 */
    var shapes = ['mag-lg', 'mag-lg', 'mag-round', '', '', '', ''];
    grid.innerHTML = withImages.map(function (p, i) {
      var cover = (p.images && p.images.length) ? CW.coverHTML(p.images[0])
        : CW.coverHTML('grad-' + ((i % 8) + 1));
      var label = (p.topics && p.topics[0]) ? '#' + p.topics[0] : STICKERS[i % STICKERS.length];
      var author = CW.getUser(p.authorId);
      return '<div class="mag-item ' + (shapes[i] || '') + '" data-goto="' + p.id + '">' +
        '<div class="mag-photo">' + cover + '</div>' +
        '<span class="mag-sticker s1">' + esc(STICKERS[i % STICKERS.length]) + '</span>' +
        '<span class="mag-sticker s2">' + esc(label) + '</span>' +
        '<div class="mag-caption">' + esc(p.content.slice(0, 34)) + (p.content.length > 34 ? '…' : '') +
        '<span class="mag-by">@' + esc(author ? author.nickname : '同学') + '</span></div>' +
        '</div>';
    }).join('');
    CW.qsa('.mag-item').forEach(function (el) {
      el.onclick = function () { location.href = 'detail.html?id=' + el.dataset.goto; };
    });
  }

  /* ================= 板块三：话题探索 ================= */
  var topics = {};
  CW.visiblePosts(me).forEach(function (p) { (p.topics || []).forEach(function (t) { topics[t] = (topics[t] || 0) + 1; }); });
  var THEME = { '校园日常': '🌸', '摄影打卡': '📷', '校园美食': '🍜', '运动日常': '🏀',
    '学习日常': '📚', '读书笔记': '📖', '编程': '💻', '打卡签到': '📌', '音乐': '🎵' };
  var tarr = Object.keys(topics).sort(function (a, b) { return topics[b] - topics[a]; });
  CW.qs('#topicExplore').innerHTML = tarr.map(function (t) {
    return '<a class="topic-tile" href="index.html#search=' + encodeURIComponent(t) + '">' +
      '<span class="topic-emoji">' + (THEME[t] || '🏷️') + '</span>' +
      '<span class="topic-name">#' + esc(t) + '</span>' +
      '<span class="topic-count">' + topics[t] + ' 条动态</span></a>';
  }).join('');
})();
