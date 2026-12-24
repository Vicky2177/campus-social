(function (CW) {
  'use strict';
  var q = CW.qs, me = CW.currentUser();
  if (!me) return location.replace('login.html');
  var peer = CW.getUser(new URLSearchParams(location.search).get('id'));
  CW.renderFooter();
  CW.renderHeader('messages');
  if (!peer || peer.id === me.id) {
    q('.chat').innerHTML = '<p>无法打开该会话。</p><a href="messages.html#chats">返回私信列表</a>';
    return;
  }
  var input = q('#compose textarea'), history = q('#history');
  q('#peer').href = 'user.html?id=' + encodeURIComponent(peer.id);
  q('#peer').textContent = peer.nickname;
  function render() {
    var viewer = CW.currentUser();
    if (!viewer || viewer.id !== me.id) return location.replace('messages.html#chats');
    if (!document.hidden && !CW.readChat(peer.id)) CW.toast('已读状态保存失败', 'warn');
    CW.renderHeader('messages');
    var messages = CW.conversations().filter(function (m) { return m.from === peer.id || m.to === peer.id; });
    history.innerHTML = messages.map(function (m) {
      var mine = m.from === me.id;
      return '<div class="bubble-row' + (mine ? ' mine' : '') + '">' + CW.avatarHTML(mine ? me : peer, 34) +
        '<div><div class="bubble">' + CW.esc(m.text) + '</div><small>' + CW.fmtFull(m.time) +
        (mine ? (m.read ? ' · 已读' : ' · 未读') : '') + '</small></div></div>';
    }).join('') || '<p class="empty">你们还没有聊过，打个招呼吧！</p>';
    history.scrollTop = history.scrollHeight;
  }
  q('#compose').onsubmit = function (event) {
    event.preventDefault();
    if (!input.value.trim()) return CW.toast('请输入私信内容', 'warn');
    if (!CW.sendMessage(me.id, peer.id, input.value)) return CW.toast('发送失败，请检查账号状态和存储空间', 'warn');
    input.value = '';
    render();
    input.focus();
  };
  input.onkeydown = function (event) {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      q('#compose').requestSubmit();
    }
  };
  ['😊','👋','😂','❤️','👍'].forEach(function (emoji) {
    var button = document.createElement('button');
    button.type = 'button';
    button.textContent = emoji;
    button.onclick = function () {
      if (input.value.length + emoji.length <= input.maxLength) input.setRangeText(emoji, input.selectionStart, input.selectionEnd, 'end');
      input.focus();
    };
    q('.emoji-pick').appendChild(button);
  });
  window.addEventListener('storage', render);
  window.addEventListener('pageshow', render);
  document.addEventListener('visibilitychange', render);
  render();
})(window.CW);
