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

  var author = CW.getUser(p.authorId);

  function render() {
    p = CW.getPost(id);
    var liked = me && p.likes.indexOf(me.id) >= 0;
    var collected = me && p.collects.indexOf(me.id) >= 0;
    var txt = esc(p.content).replace(/#([^\s#]+)/g, '<span class="topic">#$1</span>');

    var commentsHTML = p.comments.length ? p.comments.map(function (c) {
      var cu = CW.getUser(c.authorId);
      var canDel = me && c.authorId === me.id;
      return '<div class="comment">' + CW.avatarHTML(cu, 40) +
        '<div class="comment-body"><span class="comment-author">' + esc(cu ? cu.nickname : '同学') + '</span><span class="comment-time">' + CW.fmtFull(c.time) + ' · ' + CW.fmtTime(c.time) + '</span>' +
        '<div class="comment-text">' + esc(c.content) + '</div></div>' +
        (canDel ? '<button class="comment-del" data-delc="' + c.id + '">删除</button>' : '') + '</div>';
    }).join('') : '<p style="color:var(--ink-3);text-align:center;padding:20px">还没有评论，来抢沙发吧～</p>';

    CW.qs('#detailBox').innerHTML =
      '<article class="post-card">' +
        '<div class="post-head">' + CW.avatarHTML(author, 52) +
          '<div><a href="user.html?id=' + author.id + '" class="post-author">' + esc(author.nickname) + '</a><div class="post-meta">学号 ' + esc(author.studentId) + '</div></div>' +
          '<span class="post-time">' + CW.fmtFull(p.time) + '</span></div>' +
        '<div class="post-text" style="font-size:16px;margin-top:18px">' + txt + '</div>' + CW.quoteHTML(p) +
        (p.images && p.images.length ? '<div class="post-images ' + (p.images.length > 1 ? 'two' : 'one') + '">' + p.images.map(function (im) { return CW.coverHTML(im); }).join('') + '</div>' : '') +
        '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">' + p.topics.map(function (t) { return '<span class="tag-chip sel" style="pointer-events:none">#' + esc(t) + '</span>'; }).join('') + '</div>' +
        '<div class="post-actions">' +
          '<button class="act ' + (liked ? 'liked' : '') + '" id="dLike">' + (liked ? '❤️' : '🤍') + ' 赞 ' + p.likes.length + '</button>' +
          '<button class="act ' + (collected ? 'collected' : '') + '" id="dCollect">' + (collected ? '⭐' : '☆') + ' 收藏 ' + p.collects.length + '</button>' +
          '<button class="act" id="dRepost">🔁 转发 ' + p.reposts + '</button>' +
          '<span class="act" style="cursor:default">💬 ' + p.comments.length + ' 条评论</span>' +
        '</div>' +
      '</article>' +
      '<div class="card">' +
        '<h3 class="side-title">💬 评论列表 <span style="font-size:13px;color:var(--ink-3)">(' + p.comments.length + ')</span></h3>' +
        commentsHTML +
        '<div class="comment-form"><input id="commentInput" placeholder="写下你的评论…" maxlength="200"><button class="btn btn-rose" id="sendComment">发送</button></div>' +
        '<div class="emoji-pick" id="emojiPick"></div>' +
      '</div>';

    CW.qs('#dLike').onclick = function () { if (!CW.requireLogin()) return; CW.toggleLike(id, me.id); CW.toast(CW.getPost(id).likes.indexOf(me.id) >= 0 ? '已点赞 ❤️' : '已取消点赞'); render(); };
    CW.qs('#dCollect').onclick = function () { if (!CW.requireLogin()) return; var c = CW.toggleCollect(id, me.id); CW.toast(c ? '已收藏 ⭐' : '已取消收藏'); render(); };
    CW.qs('#dRepost').onclick = function () { if (!CW.requireLogin()) return; CW.openRepost(id, render); };

    CW.qsa('[data-delc]').forEach(function (b) {
      b.onclick = function () { CW.confirmBox('删除这条评论？', function () { CW.deleteComment(id, b.dataset.delc, me.id); CW.toast('已删除'); render(); }); };
    });

    var input = CW.qs('#commentInput');
    function send() {
      if (!CW.requireLogin()) return;
      if (!input.value.trim()) return CW.toast('评论不能为空', 'warn');
      CW.addComment(id, me.id, input.value.trim()); CW.toast('评论成功 💬'); render();
    }
    CW.qs('#sendComment').onclick = send;
    input.onkeydown = function (e) { if (e.key === 'Enter') send(); };

    var emojis = ['😀', '😂', '🥰', '😍', '👍', '🎉', '❤️', '🔥', '🙏', '💪', '🌸', '✨'];
    CW.qs('#emojiPick').innerHTML = emojis.map(function (e) { return '<button type="button" data-emoji="' + e + '">' + e + '</button>'; }).join('');
    CW.qsa('#emojiPick button').forEach(function (b) { b.onclick = function () { input.value += b.dataset.emoji; input.focus(); }; });
  }

  render();
})();
