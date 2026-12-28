/* 注册逻辑：学号校验、表单验证、头像/标签选择 */
(function () {
  'use strict';
  var CW = window.CW;
  CW.renderHeader(''); CW.renderFooter();

  var selectedAvatar = '🐻';
  var selectedTags = [];
  var ALL_TAGS = ['摄影', '设计', '编程', '跑步', '篮球', '咖啡', '美食', '音乐', '电影', '阅读', '学习', '旅行', '逛展', '写作', '健身', '钢琴'];

  /* 头像选择器 */
  var emojis = ['🐻', '🐱', '🐼', '🦊', '🐨', '🐯', '🦁', '🐰', '🐧', '🦄', '🐸', '🐙'];
  CW.qs('#avatarPicker').innerHTML = emojis.map(function (e, i) {
    return '<button type="button" class="avatar-opt' + (i === 0 ? ' sel' : '') + '" data-emoji="' + e + '" style="background:' + CW.avatarColor(e) + '">' + e + '</button>';
  }).join('');
  CW.qsa('.avatar-opt').forEach(function (b) {
    b.onclick = function () {
      CW.qsa('.avatar-opt').forEach(function (x) { x.classList.remove('sel'); });
      b.classList.add('sel'); selectedAvatar = b.dataset.emoji;
    };
  });

  /* 标签选择器 */
  CW.qs('#tagPicker').innerHTML = ALL_TAGS.map(function (t) {
    return '<button type="button" class="tag-chip" data-tag="' + t + '">#' + t + '</button>';
  }).join('');
  CW.qsa('.tag-chip').forEach(function (b) {
    b.onclick = function () {
      b.classList.toggle('sel');
      var t = b.dataset.tag, i = selectedTags.indexOf(t);
      if (i >= 0) selectedTags.splice(i, 1); else selectedTags.push(t);
    };
  });

  /* 密码可见切换 */
  CW.qs('[data-toggle-pwd]').onclick = function () {
    var input = CW.qs('input[name=password]');
    var show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    this.classList.toggle('is-show', show);
    this.setAttribute('aria-pressed', show ? 'true' : 'false');
    this.setAttribute('aria-label', show ? '隐藏密码' : '显示密码');
    this.setAttribute('title', show ? '隐藏密码' : '显示密码');
  };

  function setErr(name, msg) { CW.qs('#err-' + name).textContent = msg || ''; }

  CW.qs('#regForm').onsubmit = function (e) {
    e.preventDefault();
    try {
    var f = e.target;
    var sid = f.studentId.value.trim();
    var nickname = f.nickname.value.trim();
    var pwd = f.password.value;
    var pwd2 = f.password2.value;
    var ok = true;
    ['studentId', 'nickname', 'password', 'password2'].forEach(function (n) { setErr(n, ''); });

    if (!sid) { setErr('studentId', '请输入学号'); ok = false; }
    else if (!/^\d{6,12}$/.test(sid)) { setErr('studentId', '学号应为 6-12 位数字'); ok = false; }
    else if (CW.getUserByStudent(sid)) { setErr('studentId', '该学号已注册'); ok = false; }

    if (!nickname) { setErr('nickname', '请输入昵称'); ok = false; }
    else if (nickname.length < 2) { setErr('nickname', '昵称至少 2 个字'); ok = false; }

    if (!pwd) { setErr('password', '请输入密码'); ok = false; }
    else if (pwd.length < 6) { setErr('password', '密码至少 6 位'); ok = false; }

    if (!pwd2) { setErr('password2', '请再次输入密码'); ok = false; }
    else if (pwd !== pwd2) { setErr('password2', '两次密码不一致'); ok = false; }

    if (!ok) { CW.toast('请检查填写内容', 'warn'); return; }

    var user = CW.createUser({
      studentId: sid, password: pwd, nickname: nickname,
      avatar: selectedAvatar, avatarColor: CW.avatarColor(sid),
      bio: f.bio.value.trim(), tags: selectedTags
    });
    if (!CW.saveOK()) return CW.toast('注册未保存，请检查本地存储空间', 'warn');
    if (!CW.setSession(user.id)) {
      setErr('studentId', '登录状态保存失败：浏览器存储不可用，请检查隐私设置');
      CW.toast('注册成功但登录状态保存失败', 'warn');
      return;
    }
    CW.toast('注册成功，欢迎加入 campus. 🎉');
    CW.issueRecovery(user.id, function () { location.replace('index.html'); });
    } catch (err) {
      setErr('studentId', '注册异常，请点击登录页的「重置演示数据」后重试');
      CW.toast('注册异常，请重置演示数据', 'warn');
    }
  };
})();
