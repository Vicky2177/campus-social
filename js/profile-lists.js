/* 本人和访客主页共用的关系列表 */
(function (CW) {
  'use strict';
  var labels = { followers: '粉丝', following: '关注' };
  var dialog = document.createElement('dialog');
  dialog.className = 'profile-list';
  dialog.setAttribute('aria-labelledby', 'listTitle');
  dialog.innerHTML = '<header><strong id="listTitle"></strong><button class="btn btn-sm">关闭</button></header><div class="list-body"></div>';
  document.body.appendChild(dialog);
  var body = dialog.querySelector('.list-body');
  dialog.querySelector('button').onclick = function () { dialog.close(); };

  function allowed(owner, key) {
    var viewer = CW.currentUser();
    return (viewer && viewer.id === owner.id) || owner[key + 'Privacy'] !== 'private';
  }

  CW.profileLists = function (owner) {
    return Object.keys(labels).map(function (key) {
      var content = '<b>' + owner[key].length + '</b><span>' + labels[key] + '</span>';
      if (!allowed(owner, key)) return '<div class="stat" data-count="' + key + '">' + content + '</div>';
      return '<button class="stat" data-count="' + key + '" data-list="' + key + '" data-owner="' +
        CW.esc(owner.id) + '" aria-haspopup="dialog">' + content + '</button>';
    }).join('');
  };

  function person(user, owner) {
    var mutual = CW.isFollowing(owner.id, user.id) && CW.isFollowing(user.id, owner.id);
    return '<a class="list-row" href="user.html?id=' + encodeURIComponent(user.id) + '">' +
      CW.avatarHTML(user, 40) + '<strong>' + CW.esc(user.nickname) + '</strong>' +
      (mutual ? '<small>互相关注</small>' : '') + ' ›</a>';
  }

  document.addEventListener('click', function (event) {
    var trigger = event.target.closest('button[data-list]');
    if (!trigger) return;
    var owner = CW.getUser(trigger.dataset.owner);
    var key = trigger.dataset.list;
    if (!owner || !Object.hasOwn(labels, key) || !allowed(owner, key)) return;
    dialog.querySelector('#listTitle').textContent = labels[key];
    body.innerHTML = owner[key].map(CW.getUser).filter(Boolean).map(function (user) {
      return person(user, owner);
    }).join('') || '<p>暂无' + labels[key] + '</p>';
    dialog.showModal();
    body.scrollTop = 0;
  });
})(window.CW);
