/* P1 社交名片与认识申请：本人 / 访客主页共用组件 */
(function (CW) {
  'use strict';
  var esc = CW.esc;

  function chips(arr, cls) {
    if (!arr || !arr.length) return '<span class="hint">暂未填写</span>';
    return arr.map(function (x) {
      return '<span class="sc-chip ' + (cls || '') + '">' + esc(x) + '</span>';
    }).join('');
  }

  CW.socialCardHTML = function (user, viewer, ownerMode) {
    var c = user.card || {};
    var ev = CW.commonEvidence(viewer, user);
    return '<div class="social-card">' +
      '<div class="sc-head"><span class="sc-badge">✦ 社交名片</span>' +
      (ownerMode ? '<span class="hint">访问你主页的同学可以看到这张名片</span>' :
        (ev.length ? '<span class="sc-evidence">🔗 ' + esc(ev.join(' · ')) + '</span>' : '')) +
      '</div>' +
      '<div class="sc-row"><div class="sc-k">交友意向</div><div class="sc-v">' + esc(c.intent || '还没有填写交友意向～') + '</div></div>' +
      '<div class="sc-row"><div class="sc-k">当前在找的搭子</div><div class="sc-chips">' + chips(c.lookingFor, 'pink') + '</div></div>' +
      '<div class="sc-row"><div class="sc-k">可约时段</div><div class="sc-chips">' + chips(c.availability, 'cream') + '</div></div>' +
      '<div class="sc-skills">' +
        '<div><div class="sc-k">我会</div><div class="sc-chips">' + chips(c.skillsHave, 'green') + '</div></div>' +
        '<div><div class="sc-k">我想学</div><div class="sc-chips">' + chips(c.skillsWant, '') + '</div></div>' +
      '</div></div>';
  };

  CW.openApplyDialog = function (target, onDone) {
    var me = CW.currentUser();
    if (!me) return CW.requireLogin();
    var ev = CW.commonEvidence(me, target);
    var dialog = document.createElement('dialog');
    dialog.className = 'modal-box apply-dialog';
    dialog.innerHTML =
      '<h2 class="section-title" style="margin-top:0">✉ 发认识申请给 ' + esc(target.nickname) + '</h2>' +
      '<form>' +
        '<div class="field"><label>申请理由（一句话说明为什么想认识 TA）</label>' +
          '<textarea name="reason" maxlength="120" placeholder="例：看到你拍的樱花，想约周末一起拍照～"></textarea></div>' +
        '<div class="field"><label>共同点</label><div class="sc-chips" id="applyCommon">' +
          (ev.length ? ev.map(function (x) {
            return '<button type="button" class="sc-chip pick on" data-v="' + esc(x) + '">' + esc(x) + '</button>';
          }).join('') : '<span class="hint">暂无共同关注或兴趣，也可以直接写理由</span>') +
        '</div></div>' +
        '<div class="field"><label>想一起做的事</label><select name="goal">' +
          '<option>周末一起拍照 / 逛展</option><option>找固定自习搭子</option>' +
          '<option>探店 / 约饭</option><option>运动 / 约球</option><option>技能互教</option></select></div>' +
        '<div class="err" role="alert"></div>' +
        '<div class="modal-actions"><button type="button" class="btn btn-ghost">取消</button>' +
          '<button type="submit" class="btn btn-primary">发送认识申请</button></div>' +
      '</form>';
    document.body.appendChild(dialog);
    dialog.onclose = function () { dialog.remove(); };
    dialog.querySelector('button').onclick = function () { dialog.close(); };
    dialog.querySelector('#applyCommon').onclick = function (e) {
      var b = e.target.closest('.pick'); if (b) b.classList.toggle('on');
    };
    dialog.querySelector('form').onsubmit = function (e) {
      e.preventDefault();
      var reason = e.target.elements.reason.value.trim();
      var alertBox = e.target.querySelector('[role=alert]');
      if (reason.length < 5) { alertBox.textContent = '请至少写 5 个字，说明为什么想认识 TA'; return; }
      var common = Array.prototype.slice.call(dialog.querySelectorAll('#applyCommon .pick.on'))
        .map(function (b) { return b.dataset.v; }).join(' · ');
      var req = CW.sendApply(me.id, target.id, reason, common, e.target.elements.goal.value);
      if (!req) { alertBox.textContent = '你已经发过申请啦，等待对方回应～'; return; }
      dialog.close();
      CW.toast('认识申请已送达，对方可在消息中心回应 ✨');
      if (onDone) onDone();
    };
    dialog.showModal();
    dialog.querySelector('textarea').focus();
  };
})(window.CW);
