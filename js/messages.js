(function (CW) {
  'use strict';
  var me = CW.currentUser(), q = CW.qs, esc = CW.esc;
  if (!me) return location.replace('login.html');
  CW.renderFooter();
  var labels = { like: '赞了你的动态', commentLike: '赞了你的评论', follow: '关注了你',
    comment: '评论了你的动态', reply: '回复了你的评论', repost: '转发了你的动态' };
  var groups = { likes: ['like', 'commentLike'], comments: ['comment', 'reply'], follow: ['follow'], repost: ['repost'] };

  function noticeRow(item) {
    var sender = CW.getUser(item.from);
    var post = item.postId && CW.getPost(item.postId);
    var comment = post && post.comments.find(function (c) { return c.id === item.commentId; });
    var text = comment ? comment.content : post ? post.content : sender.bio;
    var href = post ? 'detail.html?id=' + encodeURIComponent(post.id) : 'user.html?id=' + encodeURIComponent(sender.id);
    if (comment) href += '#comment-' + encodeURIComponent(comment.id);
    return '<a class="inbox-row" data-notice="' + esc(item.id) + '" href="' + href + '">' +
      CW.avatarHTML(sender, 42) + '<div><strong>' + esc(sender.nickname) + '</strong> ' + labels[item.kind] +
      '<p>' + esc((text || '').slice(0, 90)) + '</p></div><small>' + CW.fmtTime(item.time) +
      (item.read ? '' : ' <b class="unread">未读</b>') + '</small></a>';
  }

  function renderChats() {
    var peers = new Map();
    CW.conversations().slice().reverse().forEach(function (m) {
      var id = m.from === me.id ? m.to : m.from;
      if (!peers.has(id)) peers.set(id, { last: m, unread: 0 });
      if (m.to === me.id && !m.read) peers.get(id).unread++;
    });
    var html = '';
    peers.forEach(function (info, id) {
      var peer = CW.getUser(id);
      if (!peer) return;
      html += '<a class="inbox-row" href="chat.html?id=' + encodeURIComponent(id) + '">' +
        CW.avatarHTML(peer, 42) + '<div><strong>' + esc(peer.nickname) + '</strong><p>' +
        (info.last.from === me.id ? '我：' : '') + esc(info.last.text.slice(0, 60)) +
        '</p></div><small>' + CW.fmtTime(info.last.time) +
        (info.unread ? ' <b class="unread">' + info.unread + '</b>' : '') + '</small></a>';
    });
    q('#chatPanel').innerHTML = html || '<p class="empty">还没有私信，去同学主页点击「私信」打个招呼吧。</p>';
  }

  function render() {
    var viewer = CW.currentUser();
    if (!viewer || viewer.id !== me.id) return location.replace('messages.html');
    CW.renderHeader('messages');
    var tab = location.hash.slice(1) || 'all';
    CW.qsa('.inbox-tabs a').forEach(function (link) { link.classList.toggle('selected', link.hash === '#' + tab); });
    var dm = CW.unreadChatCount();
    q('#chatTab').textContent = '私信' + (dm ? ' (' + dm + ')' : '');
    q('#noticePanel').hidden = tab === 'chats';
    q('#chatPanel').hidden = tab !== 'chats';
    if (tab === 'chats') return renderChats();
    var all = CW.notices();
    var list = all.filter(function (item) { return !Object.hasOwn(groups, tab) || groups[tab].includes(item.kind); });
    var unread = all.filter(function (item) { return !item.read; }).length;
    q('#noticeCount').textContent = unread ? unread + ' 条未读通知' : '通知已读完';
    q('#readAll').disabled = !unread;
    q('#notices').innerHTML = list.map(noticeRow).join('') || '<p class="empty">还没有这类通知</p>';
  }

  q('#notices').onclick = function (event) {
    var link = event.target.closest('[data-notice]');
    if (link && !CW.markNotices(link.dataset.notice)) CW.toast('未能保存已读状态', 'warn');
  };
  q('#readAll').onclick = function () {
    if (!CW.markNotices()) CW.toast('未能保存已读状态', 'warn');
    render();
  };
  window.addEventListener('hashchange', render);
  window.addEventListener('storage', render);
  window.addEventListener('pageshow', render);
  render();
})(window.CW);
