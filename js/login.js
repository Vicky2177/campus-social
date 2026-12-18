/* 登录逻辑：记住我 / 密码可见 / 忘记密码 / 登录校验
 * 采用 document 级事件委托并最先绑定，避免任何初始化异常导致交互整体失效 */
(function () {
  'use strict';
  var CW = window.CW;
  var REMEMBER_KEY = 'campusweb_remember';

  /* ---- 1. 密码可见：最先绑定，文档级委托 ---- */
  document.addEventListener('click', function (e) {
    var t = e.target;
    var btn = t && t.closest ? t.closest('#pwdToggle') : (t && t.id === 'pwdToggle' ? t : null);
    if (!btn) return;
    var input = document.getElementById('loginPwd');
    if (!input) return;
    var show = input.type === 'password';
    try { input.type = show ? 'text' : 'password'; } catch (err) {}
    btn.textContent = show ? '隐藏' : '显示';
    try { input.focus(); } catch (err) {}
  }, true);

  /* ---- 2. 登录提交：文档级委托 ---- */
  document.addEventListener('submit', function (e) {
    if (!e.target || e.target.id !== 'loginForm') return;
    e.preventDefault();
    doLogin();
  }, true);

  function doLogin() {
    var err = document.getElementById('loginErr');
    try {
      if (!CW) { if (err) err.textContent = '页面脚本未加载完成，请刷新页面后重试'; return; }
      var sidEl = document.getElementById('loginSid'), pwdEl = document.getElementById('loginPwd');
      var sid = ((sidEl && sidEl.value) || '').trim();
      var pwd = (pwdEl && pwdEl.value) || '';
      if (err) err.textContent = '';
      if (!sid || !pwd) { if (err) err.textContent = '请填写学号和密码'; return; }

      var user = CW.findUser(sid, pwd);
      if (!user) {
        var exists = CW.getUserByStudent(sid);
        if (err) err.textContent = (exists && exists.status === 'banned')
          ? '该账号已被封禁，请联系管理员' : '学号或密码错误，请重试';
        CW.toast('登录失败', 'warn');
        return;
      }
      try {
        var rm = document.getElementById('rememberMe');
        if (rm && rm.checked) localStorage.setItem(REMEMBER_KEY, sid);
        else localStorage.removeItem(REMEMBER_KEY);
      } catch (e2) {}

      var saved = CW.setSession(user.id);
      if (!saved) {
        if (err) err.textContent = '登录状态保存失败：浏览器存储不可用，请关闭无痕模式或检查隐私设置';
        CW.toast('登录状态保存失败', 'warn');
        return;
      }
      try { CW.updateUser(user.id, { lastActive: CW.now() }); } catch (e3) {}
      CW.toast('登录成功，欢迎回来 👋');
      /* replace 而非 href：登录页不留在历史栈，按返回键不会「退回登录」 */
      var target = user.role === 'admin' ? 'admin.html' : 'index.html';
      setTimeout(function () { location.replace(target); }, 500);
    } catch (ex) {
      if (err) err.textContent = '登录异常：' + ((ex && ex.message) ? ex.message : '请点击「重置演示数据」后重试');
      if (CW && CW.toast) CW.toast('登录异常，请重置演示数据', 'warn');
    }
  }

  if (!CW) return;

  /* ---- 3. 其余初始化：逐项隔离，互不牵连 ---- */
  try { CW.renderHeader(''); CW.renderFooter(); } catch (e) {}

  try {
    var remembered = localStorage.getItem(REMEMBER_KEY);
    if (remembered) {
      var sidInput = document.getElementById('loginSid'), rmInput = document.getElementById('rememberMe');
      if (sidInput) sidInput.value = remembered;
      if (rmInput) rmInput.checked = true;
    }
  } catch (e) {}

  try {
    var forgot = document.getElementById('forgotPwd');
    if (forgot) forgot.onclick = function (e) {
      e.preventDefault();
      var sid = prompt('请输入注册时的学号，我们将重置密码并提示：');
      if (!sid) return;
      var u = CW.getUserByStudent(sid);
      if (!u) return CW.toast('未找到该学号对应的账号', 'warn');
      CW.updateUser(u.id, { password: '123456' });
      CW.confirmBox('已将该账号密码重置为 123456，是否返回登录？', function () {
        var p = document.getElementById('loginPwd'); if (p) p.value = '';
      });
    };
  } catch (e) {}

  try {
    var reset = document.getElementById('btnResetData');
    if (reset) reset.onclick = function () {
      CW.confirmBox('确定重置演示数据吗？将清除所有注册用户和动态，恢复到初始状态。', function () {
        CW.resetAll();
        CW.toast('数据已重置，请重新登录');
        setTimeout(function () { location.reload(); }, 700);
      });
    };
  } catch (e) {}
})();
