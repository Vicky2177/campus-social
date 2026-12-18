/* 本地课程演示。恢复码只显示一次，使用后失效。 */
(function (CW) {
  'use strict';
  function modal(title, html, onClose) {
    var box = document.createElement('dialog');
    box.className = 'modal-box recovery';
    box.setAttribute('aria-labelledby', 'recoveryTitle');
    box.innerHTML = '<h2 id="recoveryTitle">' + title + '</h2>' + html;
    box.onclose = function () { box.remove(); if (onClose) onClose(); };
    document.body.appendChild(box);
    box.querySelector('[data-close]').onclick = function () { box.close(); };
    box.showModal();
    return box;
  }

  async function digest(code) {
    var raw = new TextEncoder().encode(code.replace(/[\s-]/g, '').toUpperCase());
    var bytes = await crypto.subtle.digest('SHA-256', raw);
    return Array.from(new Uint8Array(bytes), function (b) { return b.toString(16).padStart(2, '0'); }).join('');
  }

  CW.issueRecovery = async function (id, onClose) {
    try {
      var bytes = crypto.getRandomValues(new Uint8Array(12));
      var code = Array.from(bytes, function (b) { return b.toString(16).padStart(2, '0'); }).join('').toUpperCase();
      var hash = await digest(code);
      var actor = CW.currentUser(), user = CW.getUser(id);
      if (!actor || !user || user.role === 'admin' || (actor.id !== id && actor.role !== 'admin')) throw Error();
      CW.updateUser(id, { recoveryHash: hash });
      if (!CW.saveOK()) throw Error();
      modal('保存一次性恢复码', '<p>学号 ' + CW.esc(user.studentId) + ' · 此码仅显示一次，请单独保存。重新生成后旧码失效。</p>' +
        '<code>' + code.match(/.{4}/g).join('-') + '</code>' +
        '<div class="modal-actions"><button class="btn btn-primary" data-close>已保存</button></div>', onClose);
    } catch (error) {
      modal('未能生成恢复码', '<p>请使用本地文件、localhost 或 HTTPS 访问，检查存储空间后在个人主页重试。</p>' +
        '<button class="btn" data-close>知道了</button>', onClose);
    }
  };

  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-recovery]');
    if (!button) return;
    var target = CW.getUser(button.dataset.recovery);
    if (!target) return;
    CW.confirmBox('为 ' + target.nickname + ' 生成新恢复码？旧码将立即失效。', function () {
      CW.issueRecovery(target.id);
    });
  });

  CW.recoverPassword = function () {
    var box = modal('找回密码', '<p>适用于本浏览器中的学生账号。没有恢复码？请联系演示管理员核实身份后补发。</p>' +
      '<form><div class="field"><label>学号<input name="sid" autocomplete="username" required></label></div>' +
      '<div class="field"><label>一次性恢复码<input name="code" autocomplete="off" placeholder="可直接粘贴含横线的恢复码" required></label></div>' +
      '<div class="field"><label>新密码<input type="password" name="pwd" placeholder="6–20 位" maxlength="20" autocomplete="new-password" required></label></div>' +
      '<div class="field"><label>确认新密码<input type="password" name="again" maxlength="20" autocomplete="new-password" required></label></div>' +
      '<div role="alert" class="err"></div><div class="modal-actions"><button class="btn" type="button" data-close>取消</button>' +
      '<button class="btn btn-primary" type="submit">重置密码</button></div></form>');
    var form = box.querySelector('form'), fields = form.elements;
    fields.sid.value = CW.qs('#loginSid').value;
    form.onsubmit = async function (event) {
      event.preventDefault();
      var error = form.querySelector('[role=alert]'), submit = form.querySelector('[type=submit]');
      var password = fields.pwd.value, sid = fields.sid.value.trim();
      if (password.length < 6 || !password.trim()) { error.textContent = '新密码至少 6 位，不能全为空格'; return; }
      if (password !== fields.again.value) { error.textContent = '两次密码不一致'; return; }
      submit.disabled = true;
      try {
        var hash = await digest(fields.code.value);
        if (!box.open) return;
        var user = CW.getUserByStudent(sid);
        if (!user || user.role === 'admin' || user.status !== 'active' || user.recoveryHash !== hash) {
          error.textContent = '学号或恢复码无效，或账号不可用';
          return;
        }
        CW.updateUser(user.id, { password: password, recoveryHash: null });
        if (!CW.saveOK()) throw Error();
        if (CW.currentUser() && CW.currentUser().id === user.id) CW.setSession(null);
        box.close();
        CW.qs('#loginSid').value = sid;
        CW.qs('#loginPwd').value = '';
        CW.qs('#loginPwd').focus();
        CW.toast('密码已重置，请重新登录并在主页生成新恢复码');
      } catch (err) {
        error.textContent = '重置失败，请检查浏览器存储空间及访问环境';
      } finally { submit.disabled = false; }
    };
  };
})(window.CW);
