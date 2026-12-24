/* 管理后台：权限校验、用户列表、封禁/解封、重置资料 */
(function () {
  'use strict';
  var CW = window.CW, esc = CW.esc;
  CW.renderHeader('admin'); CW.renderFooter();

  var me = CW.currentUser();
  if (!me || me.role !== 'admin') {
    CW.qs('#adminGate').innerHTML = '<div class="card empty"><div>🔒</div><p>仅管理员可访问该功能</p><a href="index.html" class="btn">返回首页</a></div>';
    return;
  }

  CW.qs('#adminContent').style.display = 'block';

  function render() {
    var users = CW.getUsers();
    CW.qs('#userTotal').textContent = users.length;
    CW.qs('#userTable').innerHTML = users.map(function (u) {
      var postCount = CW.getPosts().filter(function (p) { return p.authorId === u.id; }).length;
      var roleBadge = u.role === 'admin' ? '<span class="badge badge-admin">管理员</span>' : '<span class="badge">学生</span>';
      var statusBadge = u.status === 'banned' ? '<span class="badge badge-ban">已封禁</span>' : '<span class="badge badge-ok">正常</span>';
      var ops = u.role === 'admin' ? '<span style="color:var(--ink-3)">—</span>' :
        '<button class="btn btn-ghost btn-sm" data-recovery="' + u.id + '">补发恢复码</button> ' +
        '<button class="btn btn-ghost btn-sm" data-reset="' + u.id + '">重置资料</button> ' +
        '<button class="btn ' + (u.status === 'banned' ? 'btn-ghost' : 'btn-danger') + ' btn-sm" data-ban="' + u.id + '">' + (u.status === 'banned' ? '解封' : '封禁') + '</button>';
      return '<tr>' +
        '<td>' + CW.avatarHTML(u, 36) + '</td>' +
        '<td><b>' + esc(u.nickname) + '</b></td>' +
        '<td>' + esc(u.studentId) + '</td>' +
        '<td>' + roleBadge + '</td><td>' + statusBadge + '</td>' +
        '<td>' + postCount + '</td><td>' + CW.fmtFull(u.regTime) + '</td>' +
        '<td>' + ops + '</td></tr>';
    }).join('');

    CW.qsa('[data-ban]').forEach(function (b) {
      b.onclick = function () {
        var u = CW.getUser(b.dataset.ban);
        if (u.status === 'banned') {
          CW.setStatus(u.id, 'active'); CW.toast('已解封 ' + u.nickname); render();
        } else {
          CW.confirmBox('确定封禁「' + u.nickname + '」吗？该用户将无法登录。', function () {
            CW.setStatus(u.id, 'banned'); CW.toast('已封禁 ' + u.nickname); render();
          });
        }
      };
    });
    CW.qsa('[data-reset]').forEach(function (b) {
      b.onclick = function () {
        var u = CW.getUser(b.dataset.reset);
        CW.confirmBox('确定重置「' + u.nickname + '」的资料（简介、标签、头像、相册）吗？', function () {
          CW.resetProfile(u.id); CW.toast('已重置 ' + u.nickname + ' 的资料'); render();
        });
      };
    });
  }
  render();
})();
