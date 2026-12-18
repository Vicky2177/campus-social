/* 他人主页：展示公开动态、关注/取关、私信（界面展示） */
(function () {
  'use strict';
  var CW = window.CW, esc = CW.esc;
  CW.renderHeader(''); CW.renderFooter();

  var me = CW.currentUser();
  var params = new URLSearchParams(location.search);
  var target = CW.getUser(params.get('id'));
  if (!target) {
    CW.qs('#userBox').innerHTML = '<div class="card empty"><div>😶</div><p>用户不存在</p></div>';
    return;
  }
  CW.touchUser(target.id);

  var postCount = CW.getPosts().filter(function (p) { return p.authorId === target.id && p.visibility === 'public'; }).length;
  var following = me && CW.isFollowing(me.id, target.id);

  CW.qs('#userBox').innerHTML =
    '<div class="profile-head">' +
      '<div class="profile-main">' + CW.avatarHTML(target, 92) +
        '<div><h1 class="profile-name">' + esc(target.nickname) + '</h1><div class="profile-sid">学号：' + esc(target.studentId) + '</div></div>' +
      '</div>' +
      '<p class="profile-bio">' + esc(target.bio || '这个人很懒，还没有写简介～') + '</p>' +
      '<div class="profile-tags">' + target.tags.map(function (t) { return '<span class="tag-chip sel" style="pointer-events:none">#' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<div class="profile-stat">' +
        '<div class="stat"><b>' + postCount + '</b><span>公开动态</span></div>' +
        '<div class="stat"><b>' + target.followers.length + '</b><span>粉丝</span></div>' +
        '<div class="stat"><b>' + target.following.length + '</b><span>关注</span></div>' +
        '<div class="stat"><b>' + target.views + '</b><span>访问量</span></div>' +
      '</div>' +
      '<div class="profile-actions">' +
        (me && me.id !== target.id
          ? '<button class="btn ' + (following ? 'btn-ghost' : 'btn-primary') + '" id="btnFollow">' + (following ? '✓ 已关注' : '➕ 关注 TA') + '</button><button class="btn" id="btnMsg">💬 私信</button>'
          : (!me ? '<a href="login.html" class="btn btn-primary">登录后关注</a>' : '<a href="profile.html" class="btn">查看我的主页</a>')) +
      '</div>' +
    '</div>';

  if (CW.qs('#btnFollow')) CW.qs('#btnFollow').onclick = function () {
    if (!CW.requireLogin()) return;
    var added = CW.toggleFollow(me.id, target.id);
    CW.toast(added ? '关注成功 💚' : '已取消关注');
    this.textContent = added ? '✓ 已关注' : '➕ 关注 TA';
    this.className = 'btn ' + (added ? 'btn-ghost' : 'btn-primary');
    CW.qs('.profile-stat .stat:nth-child(2) b').textContent = CW.getUser(target.id).followers.length;
  };
  if (CW.qs('#btnMsg')) CW.qs('#btnMsg').onclick = function () {
    CW.toast('私信功能演示：已打开与 ' + target.nickname + ' 的对话框（仅界面展示）', 'ok');
  };

  /* TA 的动态（仅公开可见） */
  var posts = CW.postsByUser(target.id, me);
  CW.qs('#userPosts').innerHTML = posts.length ? posts.map(function (p) {
    var liked = me && p.likes.indexOf(me.id) >= 0;
    var txt = esc(p.content).replace(/#([^\s#]+)/g, '<span class="topic">#$1</span>');
    return '<article class="post-card">' +
      '<div class="post-head">' + CW.avatarHTML(target, 44) + '<div><span class="post-author">' + esc(target.nickname) + '</span><div class="post-meta">' + CW.fmtTime(p.time) + ' · ' + (p.visibility === 'public' ? '公开' : p.visibility === 'friends' ? '仅好友' : '仅自己') + '</div></div></div>' +
      '<div class="post-text">' + txt + '</div>' +
      (p.images && p.images.length ? '<div class="post-images ' + (p.images.length > 1 ? 'two' : 'one') + '">' + p.images.map(function (im) { return CW.coverHTML(im); }).join('') + '</div>' : '') +
      '<div class="post-actions"><a href="detail.html?id=' + p.id + '" class="act">❤️ ' + p.likes.length + ' · 💬 ' + p.comments.length + ' 查看</a></div></article>';
  }).join('') : '<div class="card empty"><div>🌱</div><p>TA 还没有公开的动态</p></div>';
})();
