/* 发布动态：内容校验、图片选择、话题标签、可见范围 */
(function () {
  'use strict';
  var CW = window.CW;
  CW.renderHeader('publish'); CW.renderFooter();

  var me = CW.currentUser();
  if (!me) { CW.toast('请先登录再发布', 'warn'); setTimeout(function () { location.href = 'login.html'; }, 800); return; }

  var ALL_TOPICS = ['校园日常', '学习日常', '摄影打卡', '校园美食', '运动日常', '读书笔记', '打卡签到', '编程', '音乐'];
  var IMAGE_OPTS = [
    { key: 'grad-1', emoji: '🌸', label: '樱花' }, { key: 'grad-2', emoji: '💻', label: '代码' },
    { key: 'grad-3', emoji: '🍰', label: '美食' }, { key: 'grad-4', emoji: '🏀', label: '运动' },
    { key: 'grad-5', emoji: '📖', label: '阅读' }, { key: 'grad-6', emoji: '📚', label: '学习' },
    { key: 'grad-7', emoji: '🍲', label: '聚餐' }, { key: 'grad-8', emoji: '🌇', label: '风景' }
  ];
  var params = new URLSearchParams(location.search);
  var post = CW.getPost(params.get('edit'));
  var draft = params.has('draft') ? CW.getDraft(params.get('draft')) : null;
  var form = CW.qs('#publishForm'), text = CW.qs('#postContent');
  var scope = form.elements.visibility, mood = CW.qs('#authorMood');
  var submit = CW.qs('[type=submit]', form), cancel = CW.qs('a.btn-ghost', form);
  if (params.has('edit') && (!post || post.authorId !== me.id)) {
    form.textContent = '动态不存在或你没有编辑权限。';
    return;
  }
  if (params.has('draft') && (!draft || draft.authorId !== me.id)) {
    form.textContent = '草稿不存在或你没有编辑权限。';
    return;
  }
  var selectedImages = post ? post.images.slice() : (draft ? (draft.images || []).slice() : []);
  var selectedTopics = post ? post.topics.slice() : (draft ? (draft.topics || []).slice() : []);
  var repost = post && post.originalId;
  var destination = 'index.html';
  if (draft) {
    destination = 'profile.html#drafts';
    document.title = '继续编辑草稿 · campus.';
    CW.qs('.section-title').textContent = '💾 继续编辑草稿';
    submit.textContent = '🚀 发布草稿';
    cancel.href = destination;
    cancel.textContent = '返回草稿箱';
    text.value = draft.content;
    scope.value = draft.visibility || 'public';
    mood.value = draft.authorMood || '';
    ALL_TOPICS = Array.from(new Set(ALL_TOPICS.concat(selectedTopics)));
  } else if (post) {
    var from = params.get('from');
    destination = from === 'detail' ? 'detail.html?id=' + encodeURIComponent(post.id) :
      from === 'index' ? 'index.html' : 'profile.html';
    document.title = '编辑动态 · campus.';
    CW.qs('.section-title').textContent = '✏️ 编辑动态';
    submit.textContent = '保存修改';
    cancel.href = destination;
    cancel.textContent = '取消编辑';
    text.value = post.content;
    scope.value = post.visibility;
    mood.value = post.authorMood || '';
    ALL_TOPICS = Array.from(new Set(ALL_TOPICS.concat(selectedTopics)));
    if (repost) {
      ['#imagePicker', '#topicPicker', '#authorMood'].forEach(function (selector) {
        CW.qs(selector).closest('.field').hidden = true;
      });
      text.maxLength = Math.max(500, text.value.length);
      text.nextElementSibling.lastChild.textContent = ' / ' + text.maxLength + ' 字 · 仅编辑转发文案和可见范围';
    }
  }
  function signature() {
    return JSON.stringify([text.value, scope.value, mood.value, selectedImages, selectedTopics]);
  }
  var initial = signature(), finished = false;
  function dirty() { return !finished && (photoInput.disabled || initial !== signature()); }
  window.addEventListener('beforeunload', function (event) {
    if (dirty()) { event.preventDefault(); event.returnValue = ''; }
  });
  cancel.onclick = function (event) {
    event.preventDefault();
    function leave() { finished = true; location.replace(destination); }
    if (dirty()) CW.confirmBox('放弃尚未保存的修改？', leave);
    else leave();
  };

  /* ---- 本地照片上传：FileReader 读取 → canvas 压缩 → dataURL ---- */
  var photoInput = CW.qs('#photoInput');
  var uploadLabel = CW.qs('.btn-upload');
  if (photoInput) photoInput.onchange = function () {
    var files = Array.prototype.slice.call(photoInput.value ? photoInput.files : []);
    if (!files.length) return;
    var room = 9 - selectedImages.length;
    if (room <= 0) { CW.toast('最多 9 张，请先移除已有图片', 'warn'); photoInput.value = ''; return; }
    if (files.length > room) { CW.toast('最多 9 张，已截取前 ' + room + ' 张', 'warn'); files = files.slice(0, room); }
    uploadLabel.classList.add('busy'); uploadLabel.textContent = '⏳ 处理中…';
    var results = [], done = 0;
    photoInput.disabled = submit.disabled = true;
    files.forEach(function (file, index) {
      if (!/^image\//.test(file.type)) { done++; check(); return; }
      compressImage(file, 900, 0.72, function (dataUrl) {
        if (dataUrl) results[index] = dataUrl; done++; check();
      });
    });
    function check() {
      if (done < files.length) return;
      photoInput.disabled = submit.disabled = false;
      results = results.filter(Boolean).slice(0, 9 - selectedImages.length);
      selectedImages.push.apply(selectedImages, results);
      uploadLabel.classList.remove('busy'); uploadLabel.textContent = '📷 上传本地照片';
      photoInput.value = ''; renderPreview();
      var skipped = files.length - results.length;
      CW.toast('已添加 ' + results.length + ' 张照片' + (skipped ? '，未添加 ' + skipped + ' 张' : ''), skipped ? 'warn' : 'ok');
    }
  };

  /* 把图片文件压缩成合适大小的 dataURL，避免 localStorage 超限 */
  function compressImage(file, maxSide, quality, cb) {
    var reader = new FileReader();
    reader.onload = function (ev) {
      var img = new Image();
      img.onload = function () {
        var w = img.width, h = img.height, scale = Math.min(1, maxSide / Math.max(w, h));
        var cw = Math.round(w * scale), ch = Math.round(h * scale);
        var canvas = document.createElement('canvas'); canvas.width = cw; canvas.height = ch;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, 0, 0, cw, ch);
        try { cb(canvas.toDataURL('image/jpeg', quality)); }
        catch (e) { cb(ev.target.result); }
      };
      img.onerror = function () { cb(''); };
      img.src = ev.target.result;
    };
    reader.onerror = function () { cb(''); };
    reader.readAsDataURL(file);
  }

  /* 图片选择 */
  CW.qs('#imagePicker').innerHTML = IMAGE_OPTS.map(function (o) {
    return '<button type="button" class="tag-chip" data-img="' + o.key + '">' + o.emoji + ' ' + o.label + '</button>';
  }).join('');
  CW.qsa('[data-img]').forEach(function (b) {
    b.onclick = function () {
      var key = b.dataset.img, i = selectedImages.indexOf(key);
      if (i >= 0) selectedImages.splice(i, 1);
      else { if (selectedImages.length >= 9) return CW.toast('最多选择 9 张图片', 'warn'); selectedImages.push(key); }
      renderPreview();
    };
  });
  function renderPreview() {
    CW.qs('#imagePreview').className = 'post-images ' + (selectedImages.length >= 3 ? 'three' : selectedImages.length === 2 ? 'two' : 'one');
    CW.qs('#imagePreview').innerHTML = selectedImages.map(function (key, idx) {
      return '<div style="position:relative"><button class="zoom-photo" type="button" aria-label="放大图片">' +
        CW.coverHTML(key) + '</button><div class="photo-tools">' +
        (idx ? '<button type="button" aria-label="前移" data-step="-1">←</button>' : '') +
        '<button type="button" aria-label="移除图片" data-step="0">×</button>' +
        (idx < selectedImages.length - 1 ? '<button type="button" aria-label="后移" data-step="1">→</button>' : '') +
        '</div></div>';
    }).join('');
    CW.qsa('[data-img]').forEach(function (chip) {
      chip.classList.toggle('sel', selectedImages.includes(chip.dataset.img));
    });
    CW.qsa('.photo-tools').forEach(function (tools, index) {
      tools.onclick = function (event) {
        if (!event.target.hasAttribute('data-step')) return;
        var step = Number(event.target.dataset.step);
        var image = selectedImages.splice(index, 1)[0];
        if (step) selectedImages.splice(index + step, 0, image);
        renderPreview();
      };
    });
  }
  renderPreview();

  /* 话题选择 */
  CW.qs('#topicPicker').innerHTML = ALL_TOPICS.map(function (t) {
    return '<button type="button" class="tag-chip" data-topic="' + CW.esc(t) + '">#' + CW.esc(t) + '</button>';
  }).join('');
  CW.qsa('[data-topic]').forEach(function (b) {
    b.classList.toggle('sel', selectedTopics.includes(b.dataset.topic));
    b.onclick = function () {
      b.classList.toggle('sel'); var t = b.dataset.topic, i = selectedTopics.indexOf(t);
      if (i >= 0) selectedTopics.splice(i, 1); else selectedTopics.push(t);
    };
  });

  /* 字数统计 */
  CW.qs('#postContent').oninput = function () { CW.qs('#charCount').textContent = this.value.length; };

  text.oninput();

  /* P5 存为草稿：完整保留正文、图片、话题、心情与可见范围 */
  CW.qs('#btnSaveDraft').onclick = function () {
    var content = text.value.trim();
    if (!content) { CW.qs('#pubErr').textContent = '写点内容再存草稿吧'; return CW.toast('内容为空，暂不能存草稿', 'warn'); }
    var inline = content.match(/#([^\s#]+)/g) || [];
    var topics = Array.from(new Set(selectedTopics.concat(inline.map(function (tag) { return tag.slice(1); }))));
    var saved = CW.saveDraft({
      id: draft ? draft.id : undefined,
      authorId: me.id, content: content, images: selectedImages,
      topics: topics, visibility: scope.value, authorMood: mood.value
    });
    if (!saved || !CW.saveOK()) return CW.toast('草稿保存失败，请检查浏览器存储空间', 'warn');
    finished = true;
    CW.toast('已存入草稿箱，随时可以继续编辑 💾');
    setTimeout(function () { location.replace('profile.html#drafts'); }, 450);
  };

  form.onsubmit = function (e) {
    e.preventDefault();
    var content = text.value.trim();
    var err = CW.qs('#pubErr'); err.textContent = '';
    if (!content) { err.textContent = '动态内容不能为空'; return CW.toast('请填写内容', 'warn'); }
    if (submit.disabled || finished) return;
    var viewer = CW.currentUser();
    if (!viewer || viewer.id !== me.id) { err.textContent = '账号已变更，请刷新页面'; return; }
    if (post) {
      var latest = CW.getPost(post.id);
      if (!latest || latest.editedAt !== post.editedAt || latest.visibility !== post.visibility) {
        err.textContent = '动态已被删除或修改，请先复制文案再刷新。';
        return;
      }
    }
    if (content.length > text.maxLength) { err.textContent = '内容超出字数限制'; return; }
    if (!repost && content.length < 2) { err.textContent = '内容太短了，多写几个字吧'; return; }

    /* 合并正文中手动输入的 #话题 */
    var inline = content.match(/#([^\s#]+)/g) || [];
    var topics = Array.from(new Set(selectedTopics.concat(inline.map(function (tag) { return tag.slice(1); }))));
    var changes = { content: content, visibility: scope.value };
    if (!repost) Object.assign(changes, { topics: topics, images: selectedImages, authorMood: mood.value });
    if (post) {
      if (!CW.updatePost(post.id, me.id, changes) && CW.saveOK()) {
        err.textContent = '无法修改这条动态，请检查权限和内容。';
        return;
      }
    } else if (draft) {
      CW.createPost(Object.assign({ authorId: me.id }, changes));
      CW.deleteDraft(draft.id, me.id);
    } else {
      CW.createPost(Object.assign({ authorId: me.id }, changes));
    }
    if (!CW.saveOK()) {
      err.textContent = '本地存储空间不足，图片过多。请减少照片数量后重试。';
      CW.toast('存储空间不足，请减少照片', 'error');
      return;
    }
    finished = true; submit.disabled = true;
    CW.toast(post ? '已保存修改' : (draft ? '草稿已发布到动态流 🎉' : '发布成功，你的动态已出现在首页 🎉'));
    setTimeout(function () { location.replace(destination); }, 450);
  };
})();
