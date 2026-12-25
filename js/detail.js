/* 动态详情：全文、点赞数、评论列表+时间戳、点赞/收藏/转发、评论表情 */
(function () {
  'use strict';
  var CW = window.CW, esc = CW.esc;
  CW.renderHeader(''); CW.renderFooter();

  var me = CW.currentUser();
  var id = new URLSearchParams(location.search).get('id');
  var p = CW.getPost(id);
  if (!p) { CW.qs('#detailBox').innerHTML = '<div class="card empty"><div>😶</div><p>动态不存在或已被删除</p></div>'; return; }
  if (!CW.canSee(p, me)) { CW.qs('#detailBox').innerHTML = '<div class="card empty"><div>🔒</div><p>这条动态仅对特定人群可见</p></div>'; return; }
  if (me) CW.recordVisit(id, me.id);

  var author = CW.getUser(p.authorId);

  function render() {
    p = CW.getPost(id);
    var liked = me && p.likes.indexOf(me.id) >= 0;
    var collected = me && p.collects.indexOf(me.id) >= 0;
    var txt = CW.postText(p.content);

    CW.qs('#detailBox').innerHTML =
      '<article class="post-card">' +
        '<div class="post-head">' + CW.avatarHTML(author, 52) +
          '<div><a href="user.html?id=' + author.id + '" class="post-author">' + esc(author.nickname) + '</a><div class="post-meta">学号 ' + esc(author.studentId) + ' · ' + CW.scopeLabel(p) + '</div></div>' +
          '<div class="post-controls"><span class="post-time">' + CW.fmtFull(p.time) + '</span>' + CW.postMenu(p) + '</div>' + '</div>' +
        CW.postInfo(p) + '<div class="post-text" style="font-size:16px;margin-top:18px">' + txt + '</div>' + CW.quoteHTML(p) +
        CW.imageGrid(p.images) +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">' + CW.postTopics(p).map(function (t) { return '<a class="tag-chip sel" href="' + CW.topicUrl(t) + '">#' + esc(t) + '</a>'; }).join('') + '</div>' +
        '<div class="post-actions">' +
          '<button class="act ' + (liked ? 'liked' : '') + '" id="dLike">' + (liked ? '❤️' : '🤍') + ' 赞 ' + p.likes.length + '</button>' +
          '<button class="act ' + (collected ? 'collected' : '') + '" id="dCollect">' + (collected ? '⭐' : '☆') + ' 收藏 ' + p.collects.length + '</button>' +
          '<button class="act" id="dRepost">🔁 转发 ' + p.reposts + '</button>' +
          '<span class="act" style="cursor:default">💬 <span data-total>' + p.comments.length + '</span> 条评论</span>' +
        '</div>' +
      '</article>' +
      '<div class="card">' +
        '<h3 class="side-title">💬 评论列表 <span style="font-size:13px;color:var(--ink-3)">(<span data-total>' + p.comments.length + '</span>)</span></h3>' +
        '<div id="comments"></div>' +
      '</div>';

    CW.qs('#dLike').onclick = function () { if (!CW.requireLogin()) return; CW.toggleLike(id, me.id); CW.toast(CW.getPost(id).likes.indexOf(me.id) >= 0 ? '已点赞 ❤️' : '已取消点赞'); render(); };
    CW.qs('#dCollect').onclick = function () { if (!CW.requireLogin()) return; var c = CW.toggleCollect(id, me.id); CW.toast(c ? '已收藏 ⭐' : '已取消收藏'); render(); };
    CW.qs('#dRepost').onclick = function () { if (!CW.requireLogin()) return; CW.openRepost(id, render); };

    CW.mountComments(CW.qs('#comments'), id, me, function (count) {
      CW.qsa('[data-total]').forEach(function (node) { node.textContent = count; });
    });
  }

  render();
  var focus = document.getElementById(location.hash.slice(1));
  if (focus && focus.matches('.comment')) {
    var thread = focus.closest('details');
    if (thread) thread.open = true;
    focus.scrollIntoView({ block: 'center' });
  }
})();
