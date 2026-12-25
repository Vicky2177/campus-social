/* P8 校园年度回忆：纯本地数据聚合与分享 */
(function () {
  'use strict';
  var CW = window.CW, esc = CW.esc;
  CW.renderHeader(''); CW.renderFooter();

  var me = CW.currentUser();
  if (!me) { CW.toast('请先登录', 'warn'); setTimeout(function () { location.href = 'login.html'; }, 800); return; }
  var r = CW.annualReport(me.id);

  CW.qs('#annualCover').dataset.year = r.year;
  CW.qs('#annualTitle').innerHTML = '我的 ' + r.year + ' 校园回忆';
  CW.qs('#annualWho').textContent = me.nickname + ' · 学号 ' + me.studentId + ' · ' + (me.tags || []).slice(0, 3).map(function (t) { return '#' + t; }).join(' ');
  CW.qs('.annual-sticker').textContent = '✨ ' + r.year + ' ANNUAL';

  CW.qs('#annualStats').innerHTML =
    '<div class="stat-card green"><div class="label">发布动态</div><div class="val">' + r.posts + '<small>条</small></div><div class="foot">写下的校园片段</div></div>' +
    '<div class="stat-card pink"><div class="label">收到点赞</div><div class="val">' + r.likesReceived + '<small>次</small></div><div class="foot">评论 ' + r.commentsReceived + ' · 收藏 ' + r.collectsReceived + '</div></div>' +
    '<div class="stat-card cream"><div class="label">连续签到</div><div class="val">' + r.streak + '<small>天</small></div><div class="foot">今年累计打卡 ' + r.totalCheckins + ' 天</div></div>' +
    '<div class="stat-card"><div class="label">最常互动同学</div><div class="val val-name">' + (r.topPeer ? esc(r.topPeer.nickname) + ' ' + esc(r.topPeer.avatar || '') : '暂无') + '</div><div class="foot">互相点赞、评论最多的伙伴</div></div>' +
    '<div class="stat-card"><div class="label">浏览足迹</div><div class="val">' + r.visits + '<small>条</small></div><div class="foot">仅自己可见的回看索引</div></div>' +
    '<div class="stat-card cream"><div class="label">赞过的动态</div><div class="val">' + r.likesGiven + '<small>条</small></div><div class="foot">给同学的鼓励与共鸣</div></div>';

  var months = r.months, max = Math.max.apply(null, months.concat([1]));
  CW.qs('#annualBars').innerHTML = months.map(function (v, i) {
    var h = Math.max(6, Math.round(v / max * 120));
    return '<div class="bar-col"><span class="bar-val">' + (v % 1 ? v.toFixed(1) : v) + '</span>' +
      '<div class="bar' + (v === max ? ' top' : '') + '" style="height:' + h + 'px"></div>' +
      '<span class="bar-lbl">' + (i + 1) + '月</span></div>';
  }).join('');

  CW.qs('#annualHighlight').innerHTML = r.top
    ? '<div class="highlight">' +
        '<div class="highlight-k">♥ 年度 TOP 1 · ' + r.top.likes.length + ' 赞 · ' + r.top.comments.length + ' 评论</div>' +
        '<p class="post-text">' + CW.postText(r.top.content) + '</p>' +
        '<div class="hint">' + CW.fmtFull(r.top.time) + ' · ' + (r.top.topics || []).map(function (t) { return '#' + esc(t); }).join(' ') +
        ' · <a href="detail.html?id=' + encodeURIComponent(r.top.id) + '" style="color:var(--rose);font-weight:800">查看详情 ›</a></div>' +
      '</div>'
    : '<div class="card empty" style="margin:0"><p>还没有发布动态，去 <a href="publish.html" style="color:var(--rose);font-weight:800">发布第一条</a>，让它成为年度高光吧～</p></div>';

  CW.qs('#annualKeywords').innerHTML = r.keywords.length
    ? r.keywords.map(function (k, i) { return '<span class="tag-chip' + (i < 2 ? ' sel' : '') + '" style="pointer-events:none">#' + esc(k) + '</span>'; }).join('')
    : '<span class="hint">发布带话题的动态后，这里会出现你的年度关键词</span>';

  function published() {
    return CW.getPosts().some(function (p) {
      return p.authorId === me.id && p.content.indexOf('校园回忆出炉') >= 0;
    });
  }
  CW.qs('#publishHint').textContent = published() ? '✓ 已发布到动态流，可前往「我的动态」查看' : '';

  CW.qs('#btnShareCard').onclick = function () {
    CW.qs('#shareCardInner').innerHTML =
      '<span class="tag-chip sel" style="pointer-events:none">✦ ' + r.year + ' CAMPUS REPORT</span>' +
      '<h3 style="margin:10px 0 4px;font-size:26px">我的校园年记</h3>' +
      '<p class="hint">' + esc(me.nickname) + ' · ' + esc(me.studentId) + '</p>' +
      '<div class="chips" style="justify-content:center;margin:12px 0">' +
        '<span class="tag-chip sel" style="pointer-events:none">动态 ' + r.posts + '</span>' +
        '<span class="tag-chip sel" style="pointer-events:none">获赞 ' + r.likesReceived + '</span>' +
        '<span class="tag-chip sel" style="pointer-events:none">签到 ' + r.streak + ' 天</span>' +
      '</div>' +
      '<div class="hint">' + r.keywords.map(function (k) { return '#' + esc(k); }).join(' ') + '</div>' +
      '<div class="hint" style="margin-top:8px">「campus. 校园生活交友平台」</div>';
    CW.qs('#shareModal').style.display = 'flex';
  };
  CW.qs('#btnCloseModal').onclick = function () { CW.qs('#shareModal').style.display = 'none'; };
  CW.qs('#shareModal').onclick = function (e) { if (e.target.id === 'shareModal') this.style.display = 'none'; };

  CW.qs('#btnPublishReport').onclick = function () {
    if (published()) return CW.toast('你今年已经发布过校园回忆啦～', 'warn');
    var text = '📅 我的 ' + r.year + ' 校园回忆出炉啦！今年发布了 ' + r.posts + ' 条动态、收到 ' + r.likesReceived +
      ' 次点赞、连续签到 ' + r.streak + ' 天，最常互动的伙伴是 ' + (r.topPeer ? r.topPeer.nickname : '每一位同校同学') +
      ' 🌸 感谢一起走过的你们～';
    CW.createPost({ authorId: me.id, content: text, topics: ['校园日常'], visibility: 'public' });
    if (!CW.saveOK()) return CW.toast('发布失败，请检查浏览器存储空间', 'warn');
    CW.toast('年度回忆已发布到动态流 ✨');
    CW.qs('#publishHint').textContent = '✓ 已发布到动态流，可前往「我的动态」查看';
    CW.qs('#btnPublishReport').disabled = true;
  };
})();
