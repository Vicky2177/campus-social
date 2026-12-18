(function (CW) {
  'use strict';
  CW.postText = function (content) {
    return content.split(/(#[^\s#]+)/g).map(function (part, index) {
      return index % 2 ? '<a class="topic" href="' + CW.topicUrl(part.slice(1)) + '">' + CW.esc(part) + '</a>' : CW.esc(part);
    }).join('');
  };

  CW.postInfo = function (post) {
    var labels = [];
    if (post.authorMood) labels.push(CW.esc(post.authorMood));
    if (post.editedAt) labels.push('已编辑 · ' + CW.fmtFull(post.editedAt));
    return labels.length ? '<div class="post-meta edit-info">' + labels.join('　') + '</div>' : '';
  };

  CW.postMenu = function (post) {
    var me = CW.currentUser();
    if (!me || post.authorId !== me.id) return '';
    var from = location.pathname.split('/').pop().split('.')[0] || 'index';
    var url = 'publish.html?edit=' + encodeURIComponent(post.id) + '&amp;from=' + encodeURIComponent(from);
    return '<details class="post-menu"><summary aria-label="动态操作">•••</summary><div>' +
      '<a href="' + url + '">编辑动态</a><a href="' + url + '#scope">修改权限</a>' +
      '<button data-delete-post="' + CW.esc(post.id) + '">删除动态</button></div></details>';
  };

  CW.imageGrid = function (images) {
    if (!images || !images.length) return '';
    var layout = images.length >= 3 ? 'three' : images.length === 2 ? 'two' : 'one';
    return '<div class="post-images ' + layout + '">' + images.map(function (key, i) {
      return '<button type="button" class="zoom-photo" aria-label="放大第 ' + (i + 1) + ' 张图片">' +
        CW.coverHTML(key) + '</button>';
    }).join('') + '</div>';
  };

  function preview(button) {
    var photos = Array.from(button.closest('.post-images').querySelectorAll('.zoom-photo'));
    var index = photos.indexOf(button);
    var dialog = document.createElement('dialog');
    dialog.className = 'photo-dialog';
    dialog.setAttribute('aria-label', '图片预览');
    dialog.innerHTML = '<div></div><footer><button>上一张</button><span aria-live="polite"></span>' +
      '<button>下一张</button><button>关闭</button></footer>';
    var controls = dialog.querySelectorAll('button');
    function show(step) {
      index = (index + step + photos.length) % photos.length;
      dialog.firstChild.replaceChildren(photos[index].firstChild.cloneNode(true));
      dialog.querySelector('footer span').textContent = (index + 1) + ' / ' + photos.length;
    }
    controls[0].hidden = controls[1].hidden = photos.length === 1;
    controls[0].onclick = function () { show(-1); };
    controls[1].onclick = function () { show(1); };
    controls[2].onclick = function () { dialog.close(); };
    dialog.onkeydown = function (event) {
      if (event.key === 'ArrowLeft') show(-1);
      if (event.key === 'ArrowRight') show(1);
    };
    dialog.onclose = function () { dialog.remove(); };
    document.body.appendChild(dialog);
    show(0);
    dialog.showModal();
  }

  document.addEventListener('click', function (event) {
    document.querySelectorAll('.post-menu[open]').forEach(function (menu) {
      if (!menu.contains(event.target)) menu.open = false;
    });
    var image = event.target.closest('.zoom-photo');
    if (image) preview(image);
    var remove = event.target.closest('[data-delete-post]');
    if (!remove) return;
    CW.confirmBox('确定删除这条动态？删除后无法恢复。', function () {
      var me = CW.currentUser();
      if (!me || !CW.deletePost(remove.dataset.deletePost, me.id) || !CW.saveOK()) {
        return CW.toast('删除失败，请刷新后重试', 'warn');
      }
      if (CW.qs('#detailBox')) location.replace('profile.html');
      else location.reload();
    });
  });
})(window.CW);
