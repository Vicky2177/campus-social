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
  var selectedImages = [], selectedTopics = [];

  /* ---- 本地照片上传：FileReader 读取 → canvas 压缩 → dataURL ---- */
  var photoInput = CW.qs('#photoInput');
  var uploadLabel = CW.qs('.btn-upload');
  if (photoInput) photoInput.onchange = function () {
    var files = Array.prototype.slice.call(photoInput.value ? photoInput.files : []);
    if (!files.length) return;
    var room = 3 - selectedImages.length;
    if (room <= 0) { CW.toast('最多 3 张，请先移除已有图片', 'warn'); photoInput.value = ''; return; }
    if (files.length > room) { CW.toast('最多 3 张，已截取前 ' + room + ' 张', 'warn'); files = files.slice(0, room); }
    uploadLabel.classList.add('busy'); uploadLabel.textContent = '⏳ 处理中…';
    var results = [], done = 0;
    files.forEach(function (file) {
      if (!/^image\//.test(file.type)) { done++; check(); return; }
      compressImage(file, 900, 0.72, function (dataUrl) {
        results.push(dataUrl); done++; check();
      });
    });
    function check() {
      if (done < files.length) return;
      results.forEach(function (u) { if (selectedImages.length < 3) selectedImages.push(u); });
      uploadLabel.classList.remove('busy'); uploadLabel.textContent = '📷 上传本地照片';
      photoInput.value = ''; renderPreview();
      CW.toast('照片已添加 ' + results.length + ' 张 📸');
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
      else { if (selectedImages.length >= 3) return CW.toast('最多选择 3 张图片', 'warn'); selectedImages.push(key); }
      b.classList.toggle('sel');
      renderPreview();
    };
  });
  function renderPreview() {
    CW.qs('#imagePreview').className = 'post-images ' + (selectedImages.length >= 3 ? 'three' : selectedImages.length === 2 ? 'two' : 'one');
    CW.qs('#imagePreview').innerHTML = selectedImages.map(function (key, idx) {
      var isData = key.indexOf('data:image/') === 0;
      return '<div style="position:relative">' + CW.coverHTML(key) +
        '<button type="button" data-rm="' + idx + '" title="移除" style="position:absolute;top:4px;right:4px;border:2px solid #fff;background:var(--ink);color:#fff;border-radius:50%;width:26px;height:26px;cursor:pointer;font-size:15px;line-height:1">×</button>' +
        (isData ? '<span style="position:absolute;left:4px;bottom:4px;background:rgba(20,20,20,.7);color:#fff;font-size:10px;padding:2px 6px;border-radius:6px">真实照片</span>' : '') +
        '</div>';
    }).join('');
    CW.qsa('[data-rm]').forEach(function (b) { b.onclick = function () {
      var idx = parseInt(b.dataset.rm, 10);
      var removed = selectedImages[idx];
      selectedImages.splice(idx, 1);
      var chip = CW.qs('[data-img="' + removed + '"]');
      if (chip) chip.classList.remove('sel');
      renderPreview();
    }; });
  }

  /* 话题选择 */
  CW.qs('#topicPicker').innerHTML = ALL_TOPICS.map(function (t) {
    return '<button type="button" class="tag-chip" data-topic="' + t + '">#' + t + '</button>';
  }).join('');
  CW.qsa('[data-topic]').forEach(function (b) {
    b.onclick = function () {
      b.classList.toggle('sel'); var t = b.dataset.topic, i = selectedTopics.indexOf(t);
      if (i >= 0) selectedTopics.splice(i, 1); else selectedTopics.push(t);
    };
  });

  /* 字数统计 */
  CW.qs('#postContent').oninput = function () { CW.qs('#charCount').textContent = this.value.length; };

  CW.qs('#publishForm').onsubmit = function (e) {
    e.preventDefault();
    var content = CW.qs('#postContent').value.trim();
    var err = CW.qs('#pubErr'); err.textContent = '';
    if (!content) { err.textContent = '动态内容不能为空'; return CW.toast('请填写内容', 'warn'); }
    if (content.length < 2) { err.textContent = '内容太短了，多写几个字吧'; return; }

    /* 合并正文中手动输入的 #话题 */
    var inline = content.match(/#([^\s#]+)/g) || [];
    inline.forEach(function (tag) { var t = tag.slice(1); if (selectedTopics.indexOf(t) < 0) selectedTopics.push(t); });

    CW.createPost({
      authorId: me.id, content: content, images: selectedImages,
      topics: selectedTopics, visibility: CW.qs('select[name=visibility]').value
    });
    if (!CW.saveOK()) {
      err.textContent = '本地存储空间不足，图片过多。请减少照片数量后重试。';
      CW.toast('存储空间不足，请减少照片', 'error');
      return;
    }
    CW.toast('发布成功，你的动态已出现在首页 🎉');
    setTimeout(function () { location.href = 'index.html'; }, 900);
  };
})();
