/* 首页和详情页共用。每条回复记录直接回复对象，按首条评论分组。 */
(function (CW) {
  'use strict';
  var esc = CW.esc;

  function name(comment) {
    var author = CW.getUser(comment.authorId);
    return author ? author.nickname : '同学';
  }

  function row(comment, byId, me) {
    var parent = byId.get(comment.replyTo);
    var reply = comment.replyTo ? ' 回复 ' + (parent ? '@' + esc(name(parent)) : '已删除的评论') : '';
    var likes = comment.likes || [];
    var liked = !!me && likes.includes(me.id);
    return '<div class="comment" id="comment-' + esc(comment.id) + '" data-comment="' + esc(comment.id) + '">' +
      CW.avatarHTML(CW.getUser(comment.authorId), comment.replyTo ? 28 : 36) +
      '<div class="comment-body"><strong class="comment-author">' + esc(name(comment)) + reply + '</strong>' +
      '<span class="comment-time" title="' + CW.fmtFull(comment.time) + '">' + CW.fmtTime(comment.time) + '</span>' +
      '<div class="comment-text">' + esc(comment.content) + '</div>' +
      '<div class="comment-tools"><button data-like-comment aria-pressed="' + liked + '">' +
      (liked ? '♥ 已赞 ' : '♡ 赞 ') + likes.length + '</button><button data-reply>回复</button>' +
      (me && me.id === comment.authorId ? '<button data-delete-comment>删除</button>' : '') +
      '</div></div></div>';
  }

  CW.mountComments = function (area, postId, me, updateCount) {
    area.innerHTML = '<div class="thread-list"></div><form class="thread-editor">' +
      '<div class="reply-target" hidden><span></span> <button type="button">取消回复</button></div>' +
      '<div class="comment-form"><input aria-label="评论内容" placeholder="写下你的评论…" maxlength="200">' +
      '<button class="btn btn-rose btn-sm">发送</button></div><div class="emoji-pick"></div></form>';
    var list = area.querySelector('.thread-list');
    var form = area.querySelector('form');
    var target = form.querySelector('.reply-target');
    var input = form.querySelector('input');
    var replyTo = null;
    var byId = new Map();

    function render(openThread) {
      var post = CW.getPost(postId);
      if (!post || !CW.canSee(post, CW.currentUser())) {
        area.textContent = '动态已删除或不可见';
        return;
      }
      byId.clear();
      var threads = new Map();
      post.comments.forEach(function (item) {
        byId.set(item.id, item);
        var key = item.threadId || item.id;
        if (!threads.has(key)) threads.set(key, []);
        if (item.threadId) threads.get(key).push(item);
      });
      var expanded = new Set();
      list.querySelectorAll('details[open]').forEach(function (thread) {
        expanded.add(thread.dataset.thread);
      });
      if (openThread) expanded.add(openThread);
      var html = '';
      threads.forEach(function (replies, key) {
        html += byId.has(key) ? row(byId.get(key), byId, me) : '<small>该评论已删除</small>';
        if (replies.length) {
          html += '<details class="thread-group" data-thread="' + esc(key) + '"' +
            (expanded.has(key) ? ' open' : '') + '><summary>' +
            '<span>展开 ' + replies.length + ' 条回复</span><span>收起回复</span></summary>' +
            '<div class="thread-replies">' + replies.map(function (item) {
              return row(item, byId, me);
            }).join('') + '</div></details>';
        }
      });
      list.innerHTML = html || '<p>还没有评论，来抢沙发吧～</p>';
    }

    function cancel() {
      replyTo = null;
      target.hidden = true;
      input.placeholder = '写下你的评论…';
    }

    function changed(success, openThread) {
      if (!success) {
        CW.toast('操作失败，请刷新页面或检查存储空间', 'warn');
        return;
      }
      render(openThread);
      updateCount(byId.size);
    }

    target.querySelector('button').onclick = function () { cancel(); input.focus(); };
    list.onclick = function (event) {
      var button = event.target.closest('button');
      if (!button || !CW.requireLogin() || !me) return;
      var id = button.closest('[data-comment]').dataset.comment;
      if (button.hasAttribute('data-reply')) {
        replyTo = id;
        target.hidden = false;
        target.querySelector('span').textContent = '回复 ' + name(byId.get(id));
        input.placeholder = '写下你的回复…';
        input.focus();
      } else if (button.hasAttribute('data-like-comment')) {
        if (CW.toggleCommentLike(postId, id, me.id)) render();
        else changed(false);
      } else if (button.hasAttribute('data-delete-comment')) {
        CW.confirmBox('删除这条评论？已有回复会保留。', function () {
          var ok = CW.deleteComment(postId, id, me.id);
          if (ok && replyTo === id) cancel();
          changed(ok);
        });
      }
    };
    form.onsubmit = function (event) {
      event.preventDefault();
      if (!CW.requireLogin() || !me) return;
      if (!input.value.trim()) return CW.toast('评论不能为空', 'warn');
      var comment = CW.addComment(postId, me.id, input.value, replyTo);
      if (comment) {
        input.value = '';
        cancel();
      }
      changed(comment, comment && comment.threadId);
    };
    var picker = form.querySelector('.emoji-pick');
    ['😀','😂','🥰','😍','👍','🎉','❤️','🔥','🙏','💪','🌸','✨'].forEach(function (emoji) {
      var button = document.createElement('button');
      button.type = 'button';
      button.textContent = emoji;
      button.onclick = function () {
        if (input.value.length + emoji.length <= input.maxLength) input.value += emoji;
        input.focus();
      };
      picker.appendChild(button);
    });
    render();
  };
})(window.CW);
