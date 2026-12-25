/* 他人主页：展示公开动态、关注/取关、私信 */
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
  var myPending = !!(me && CW.appliesBy(me.id).some(function (r) {
    return r.to === target.id && r.status === 'pending';
  }));
  var mutual = me && following && CW.isFollowing(target.id, me.id);
  var applyBtn = '';
  if (me && me.id !== target.id && !mutual) {
    applyBtn = myPending
      ? '<button class="btn btn-ghost" disabled>✉ 已发认识申请</button>'
      : '<button class="btn btn-primary" id="btnApply">✉ 发认识申请</button>';
  }

  CW.qs('#userBox').innerHTML =
    '<div class="profile-head">' +
      '<div class="profile-main">' + CW.avatarHTML(target, 92) +
        '<div><h1 class="profile-name">' + esc(target.nickname) + '</h1><div class="profile-sid">学号：' + esc(target.studentId) + '</div></div>' +
      '</div>' +
      '<p class="profile-bio">' + esc(target.bio || '这个人很懒，还没有写简介～') + '</p>' +
      '<div class="profile-tags">' + target.tags.map(function (t) { return '<span class="tag-chip sel" style="pointer-events:none">#' + esc(t) + '</span>'; }).join('') + '</div>' +
      CW.socialCardHTML(target, me, false) +
      '<div class="profile-stat">' +
        '<div class="stat"><b>' + postCount + '</b><span>公开动态</span></div>' +
        CW.profileLists(target) +
        '<div class="stat"><b>' + target.views + '</b><span>访问量</span></div>' +
      '</div>' +
      '<div class="profile-actions">' +
        (me && me.id !== target.id
          ? '<button class="btn ' + (following ? 'btn-ghost' : 'btn-primary') + '" id="btnFollow">' + (following ? '✓ 已关注' : '➕ 关注 TA') + '</button>' +
            '<a class="btn" id="btnMsg" href="chat.html?id=' + encodeURIComponent(target.id) + '">💬 私信</a>' + applyBtn
          : (!me ? '<a href="login.html" class="btn btn-primary">登录后关注</a>' : '<a href="profile.html" class="btn">查看我的主页</a>')) +
      '</div>' +
    '</div>';

  if (CW.qs('#btnFollow')) CW.qs('#btnFollow').onclick = function () {
    if (!CW.requireLogin()) return;
    var added = CW.toggleFollow(me.id, target.id);
    CW.toast(added ? '关注成功 💚' : '已取消关注');
    this.textContent = added ? '✓ 已关注' : '➕ 关注 TA';
    this.className = 'btn ' + (added ? 'btn-ghost' : 'btn-primary');
    CW.qs('[data-count="followers"] b').textContent = CW.getUser(target.id).followers.length;
  };
  if (CW.qs('#btnApply')) CW.qs('#btnApply').onclick = function () {
    CW.openApplyDialog(CW.getUser(target.id), function () { location.reload(); });
  };


  /* TA 的动态（仅公开可见） */
  var posts = CW.postsByUser(target.id, me);
  CW.qs('#userPosts').innerHTML = posts.length ? posts.map(function (p) {
    var liked = me && p.likes.indexOf(me.id) >= 0;
    var txt = CW.postText(p.content);
    return '<article class="post-card">' +
      '<div class="post-head">' + CW.avatarHTML(target, 44) + '<div><span class="post-author">' + esc(target.nickname) + '</span><div class="post-meta">' + CW.fmtTime(p.time) + ' · ' + (p.visibility === 'public' ? '公开' : p.visibility === 'friends' ? '仅好友' : '仅自己') + '</div></div></div>' +
      CW.postInfo(p) + '<div class="post-text">' + txt + '</div>' + CW.quoteHTML(p) +
      CW.imageGrid(p.images) +
      '<div class="post-actions"><a href="detail.html?id=' + p.id + '" class="act">❤️ ' + p.likes.length + ' · 💬 ' + p.comments.length + ' 查看</a></div></article>';
  }).join('') : '<div class="card empty"><div>🌱</div><p>TA 还没有公开的动态</p></div>';
})();
