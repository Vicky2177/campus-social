/* 转发只引用原动态，不复制原文或图片。 */
(function (CW) {
  'use strict';

  function quote(root) {
    if (!root) return '<div class="repost-card">原动态已被删除</div>';
    if (root.visibility !== 'public') return '<div class="repost-card">原动态已不再公开</div>';
    var author = CW.getUser(root.authorId);
    return '<a class="repost-card" href="detail.html?id=' + encodeURIComponent(root.id) + '">' +
      '<strong>@' + CW.esc(author ? author.nickname : '未知用户') + '</strong>' +
      '<div class="post-text">' + CW.esc(root.content) + '</div>' +
      (root.images.length ? '<div class="repost-images">' + root.images.map(function (image) {
        return CW.coverHTML(image);
      }).join('') + '</div>' : '') + '<small>查看原动态 →</small></a>';
  }

  CW.quoteHTML = function (post) {
    if (!post.originalId) return '';
    return '<div data-quote="' + CW.esc(post.originalId) + '">' + quote(CW.getPost(post.originalId)) + '</div>';
  };

  function refreshQuotes(id) {
    document.querySelectorAll('[data-quote]').forEach(function (node) {
      if (!id || node.dataset.quote === id) node.innerHTML = quote(CW.getPost(node.dataset.quote));
    });
  }
  document.addEventListener('scopechange', function (event) { refreshQuotes(event.detail); });
  window.addEventListener('storage', function () { refreshQuotes(); });

  CW.openRepost = function (id, onSuccess) {
    if (!CW.requireLogin()) return;
    var viewer = CW.currentUser();
    var post = CW.getPost(id);
    var root = CW.repostSource(post);
    if (!root) return CW.toast('只能转发仍然公开的动态', 'warn');

    var dialog = document.createElement('dialog');
    dialog.className = 'modal-box repost-dialog';
    dialog.setAttribute('aria-labelledby', 'repostTitle');
    dialog.innerHTML = '<form><h2 id="repostTitle">转发动态</h2>' +
      '<div class="field"><textarea aria-label="转发文案" rows="4" placeholder="说说你的想法……"></textarea></div>' +
      quote(root) + '<div class="field"><label for="repostScope">谁可以看</label>' +
      '<select id="repostScope"><option value="public">公开</option><option value="friends">仅好友</option>' +
      '<option value="private">仅自己</option></select></div>' +
      '<p role="alert"></p><div class="modal-actions"><button type="button" class="btn btn-ghost">取消</button>' +
      '<button class="btn btn-primary">确认转发</button></div></form>';
    document.body.appendChild(dialog);
    var input = dialog.querySelector('textarea');
    if (post.originalId) {
      var author = CW.getUser(post.authorId);
      input.value = ' //@' + (author ? author.nickname : '未知用户') + '：' + post.content;
    }
    dialog.onclose = function () { dialog.remove(); };
    dialog.querySelector('button').onclick = function () { dialog.close(); };
    dialog.querySelector('form').onsubmit = function (event) {
      event.preventDefault();
      var error = CW.repost(id, viewer.id, input.value, dialog.querySelector('select').value);
      if (error) {
        dialog.querySelector('[role=alert]').textContent = error;
        return;
      }
      dialog.close();
      CW.toast('转发成功 🔁');
      onSuccess();
    };
    dialog.showModal();
    input.focus();
    input.setSelectionRange(0, 0);
  };
})(window.CW);
