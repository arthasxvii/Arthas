const PROJECT_URL = 'https://' + 'wyjlsylvablgmthwdokl' + '.supabase.co';
const API_KEY = 'sb_publishable_ux-WH7zEWLbC6nANoE2gbQ_nEnppGz8';
const EYE_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>';

let accessToken = localStorage.getItem('matsite_admin_token') || null;
let isSubAdmin = localStorage.getItem('matsite_sub_admin') === 'true';
let currentAdminNick = localStorage.getItem('matsite_admin_nick') || '';

const authBtn = document.getElementById('authBtn');
const loginModal = document.getElementById('loginModal');
const closeLoginBtn = document.getElementById('closeLoginBtn');
const loginForm = document.getElementById('loginForm');

const adminPostControls = document.getElementById('adminPostControls');
const openCreatePostBtn = document.getElementById('openCreatePostBtn');
const postsBadgeBtn = document.getElementById('postsBadgeBtn');
const postsGrid = document.getElementById('postsGrid');

const postModal = document.getElementById('postModal');
const postModalTitle = document.getElementById('postModalTitle');
const closePostModalBtn = document.getElementById('closePostModalBtn');
const postForm = document.getElementById('postForm');
const editPostId = document.getElementById('editPostId');
const postDateInput = document.getElementById('postDateInput');
const postFileInput = document.getElementById('postFileInput');
const postImageUrlInput = document.getElementById('postImageUrlInput');
const postTextInput = document.getElementById('postTextInput');
const savePostBtn = document.getElementById('savePostBtn');

const commentsList = document.getElementById('commentsList');
const commentModal = document.getElementById('commentModal');
const commentModalTitle = document.getElementById('commentModalTitle');
const closeCommentModalBtn = document.getElementById('closeCommentModalBtn');
const commentForm = document.getElementById('commentForm');
const targetPostId = document.getElementById('targetPostId');
const targetPostNum = document.getElementById('targetPostNum');
const editCommentId = document.getElementById('editCommentId');
const commentAuthorInput = document.getElementById('commentAuthorInput');
const commentTextInput = document.getElementById('commentTextInput');
const saveCommentBtn = document.getElementById('saveCommentBtn');

function getFormattedDateTime() {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return dd + '.' + mm + '.' + yyyy + ' ' + hh + ':' + min;
}

function hasAnyAdminRights() {
  return Boolean(accessToken || isSubAdmin);
}

function updateAuthUI() {
  const isStaff = hasAnyAdminRights();

  if (authBtn) {
    authBtn.textContent = isStaff ? 'Выйти' : 'Вход';
  }

  if (adminPostControls) {
    adminPostControls.classList.toggle('hidden', !isStaff);
  }

  loadAllData();
}

async function checkInitialAuth() {
  if (accessToken) {
    try {
      const res = await fetch(PROJECT_URL + '/auth/v1/user', {
        headers: {
          'apikey': API_KEY,
          'Authorization': 'Bearer ' + accessToken
        }
      });
      if (!res.ok) {
        accessToken = null;
        localStorage.removeItem('matsite_admin_token');
      } else {
        const userData = await res.json();
        if (userData && userData.email && !currentAdminNick) {
          currentAdminNick = userData.email.split('@')[0];
          localStorage.setItem('matsite_admin_nick', currentAdminNick);
        }
      }
    } catch (e) {
      accessToken = null;
      localStorage.removeItem('matsite_admin_token');
    }
  }
  updateAuthUI();
}

if (authBtn) {
  authBtn.addEventListener('click', () => {
    if (hasAnyAdminRights()) {
      accessToken = null;
      isSubAdmin = false;
      currentAdminNick = '';
      localStorage.removeItem('matsite_admin_token');
      localStorage.removeItem('matsite_sub_admin');
      localStorage.removeItem('matsite_admin_nick');
      updateAuthUI();
    } else if (loginModal) {
      loginModal.classList.remove('hidden');
    }
  });
}

if (closeLoginBtn) {
  closeLoginBtn.addEventListener('click', () => {
    loginModal.classList.add('hidden');
  });
}

if (loginForm) {
  loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const loginInput = document.getElementById('adminEmail').value.trim();
    const password = document.getElementById('adminPassword').value;

    try {
      if (loginInput.includes('@')) {
        const res = await fetch(PROJECT_URL + '/auth/v1/token?grant_type=password', {
          method: 'POST',
          headers: {
            'apikey': API_KEY,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ email: loginInput, password })
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error_description || data.msg || 'Неверный логин или пароль');
        }

        accessToken = data.access_token;
        isSubAdmin = false;
        currentAdminNick = loginInput.split('@')[0];
        localStorage.setItem('matsite_admin_token', accessToken);
        localStorage.setItem('matsite_admin_nick', currentAdminNick);
        localStorage.removeItem('matsite_sub_admin');
        loginModal.classList.add('hidden');
        loginForm.reset();
        updateAuthUI();
        return;
      }

      const url = PROJECT_URL + '/rest/v1/site_admins?login=eq.' + encodeURIComponent(loginInput) + '&password=eq.' + encodeURIComponent(password) + '&select=*';
      const subRes = await fetch(url, {
        headers: { 'apikey': API_KEY }
      });
      const subData = await subRes.json();

      if (!subRes.ok || subData.length === 0) {
        throw new Error('Неверный логин или пароль');
      }

      isSubAdmin = true;
      accessToken = null;
      currentAdminNick = loginInput;
      localStorage.setItem('matsite_sub_admin', 'true');
      localStorage.setItem('matsite_admin_nick', currentAdminNick);
      localStorage.removeItem('matsite_admin_token');
      loginModal.classList.add('hidden');
      loginForm.reset();
      updateAuthUI();
    } catch (err) {
      alert('Ошибка входа: ' + err.message);
    }
  });
}

function openCreatePostModal() {
  if (!hasAnyAdminRights()) return;
  editPostId.value = '';
  postModalTitle.textContent = 'Новый пост';
  savePostBtn.textContent = 'Опубликовать';
  postDateInput.value = getFormattedDateTime();
  postFileInput.value = '';
  postImageUrlInput.value = '';
  postTextInput.value = '';
  postModal.classList.remove('hidden');
}

function openEditPostModal(item) {
  if (!hasAnyAdminRights()) return;
  editPostId.value = item.id;
  postModalTitle.textContent = 'Редактировать пост';
  savePostBtn.textContent = 'Сохранить';
  postDateInput.value = item.date_text;
  postFileInput.value = '';
  postImageUrlInput.value = item.image_url || '';
  postTextInput.value = item.content || '';
  postModal.classList.remove('hidden');
}

if (openCreatePostBtn) {
  openCreatePostBtn.addEventListener('click', openCreatePostModal);
}

if (postsBadgeBtn) {
  postsBadgeBtn.addEventListener('click', () => {
    if (hasAnyAdminRights()) openCreatePostModal();
  });
}

if (closePostModalBtn) {
  closePostModalBtn.addEventListener('click', () => {
    postModal.classList.add('hidden');
  });
}

async function uploadImageFile(file) {
  const ext = file.name.split('.').pop();
  const fileName = Date.now() + '_' + Math.random().toString(36).slice(2) + '.' + ext;

  const res = await fetch(PROJECT_URL + '/storage/v1/object/post_images/' + fileName, {
    method: 'POST',
    headers: {
      'apikey': API_KEY,
      'Authorization': 'Bearer ' + (accessToken || API_KEY),
      'Content-Type': file.type
    },
    body: file
  });

  if (!res.ok) {
    throw new Error('Ошибка загрузки изображения');
  }

  return PROJECT_URL + '/storage/v1/object/public/post_images/' + fileName;
}

if (postForm) {
  postForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!hasAnyAdminRights()) return;

    const id = editPostId.value;
    const dateText = postDateInput.value.trim() || getFormattedDateTime();
    const content = postTextInput.value.trim();
    let imageUrl = postImageUrlInput.value.trim();
    const file = postFileInput.files[0];

    if (!content && !imageUrl && !file) {
      alert('Добавь текст или фото');
      return;
    }

    try {
      savePostBtn.disabled = true;

      if (file) {
        imageUrl = await uploadImageFile(file);
      }

      const payload = {
        date_text: dateText,
        content: content,
        image_url: imageUrl
      };

      let url = PROJECT_URL + '/rest/v1/posts';
      let method = 'POST';

      if (id) {
        url += '?id=eq.' + id;
        method = 'PATCH';
      }

      const res = await fetch(url, {
        method: method,
        headers: {
          'apikey': API_KEY,
          'Authorization': 'Bearer ' + (accessToken || API_KEY),
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Ошибка сохранения поста');
      }

      postModal.classList.add('hidden');
      postForm.reset();
      await loadAllData();
    } catch (err) {
      alert(err.message);
    } finally {
      savePostBtn.disabled = false;
    }
  });
}

async function deletePost(id) {
  if (!confirm('Удалить этот пост и все его комментарии?')) return;

  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/posts?id=eq.' + id, {
      method: 'DELETE',
      headers: {
        'apikey': API_KEY,
        'Authorization': 'Bearer ' + (accessToken || API_KEY)
      }
    });

    if (!res.ok) throw new Error('Не удалось удалить пост');
    await loadAllData();
  } catch (err) {
    alert(err.message);
  }
}

function openCreateCommentModal(postId, postNum) {
  editCommentId.value = '';
  targetPostId.value = postId;
  targetPostNum.value = postNum;
  commentModalTitle.textContent = 'Комментарий к посту #' + postNum;
  saveCommentBtn.textContent = 'Отправить';

  if (hasAnyAdminRights()) {
    commentAuthorInput.value = currentAdminNick || 'Admin';
  } else {
    commentAuthorInput.value = '';
  }

  commentTextInput.value = '';
  commentModal.classList.remove('hidden');
}

function openEditCommentModal(comment) {
  if (!hasAnyAdminRights()) return;
  editCommentId.value = comment.id;
  targetPostId.value = comment.post_id;
  targetPostNum.value = comment.post_num;
  commentModalTitle.textContent = 'Редактировать комментарий #' + comment.post_num;
  saveCommentBtn.textContent = 'Сохранить';
  commentAuthorInput.value = comment.author_name;
  commentTextInput.value = comment.content;
  commentModal.classList.remove('hidden');
}

if (closeCommentModalBtn) {
  closeCommentModalBtn.addEventListener('click', () => {
    commentModal.classList.add('hidden');
  });
}

if (commentForm) {
  commentForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const id = editCommentId.value;
    const postId = Number(targetPostId.value);
    const postNum = Number(targetPostNum.value);
    const rawAuthor = commentAuthorInput.value.trim();
    const content = commentTextInput.value.trim();

    if (!content) return;

    const isStaff = hasAnyAdminRights();
    const authorName = rawAuthor || (isStaff ? (currentAdminNick || 'Admin') : 'AnonUser');

    try {
      let url = PROJECT_URL + '/rest/v1/post_comments';
      let method = 'POST';
      let payload;

      if (id) {
        url += '?id=eq.' + id;
        method = 'PATCH';
        payload = {
          author_name: authorName,
          content: content
        };
      } else {
        payload = {
          post_id: postId,
          post_num: postNum,
          author_name: authorName,
          is_admin: isStaff,
          content: content
        };
      }

      const res = await fetch(url, {
        method: method,
        headers: {
          'apikey': API_KEY,
          'Authorization': 'Bearer ' + (accessToken || API_KEY),
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Ошибка сохранения комментария');
      }

      commentModal.classList.add('hidden');
      commentForm.reset();
      await loadComments();
    } catch (err) {
      alert(err.message);
    }
  });
}

async function deleteComment(id) {
  if (!confirm('Удалить этот комментарий?')) return;

  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/post_comments?id=eq.' + id, {
      method: 'DELETE',
      headers: {
        'apikey': API_KEY,
        'Authorization': 'Bearer ' + (accessToken || API_KEY)
      }
    });

    if (!res.ok) throw new Error('Не удалось удалить комментарий');
    await loadComments();
  } catch (err) {
    alert(err.message);
  }
}

async function registerPostViews(posts) {
  if (hasAnyAdminRights()) return;

  let viewedIds = [];
  try {
    viewedIds = JSON.parse(localStorage.getItem('matsite_viewed_posts') || '[]');
  } catch (e) {
    viewedIds = [];
  }

  let hasNew = false;

  for (const item of posts) {
    if (!viewedIds.includes(item.id)) {
      viewedIds.push(item.id);
      hasNew = true;

      fetch(PROJECT_URL + '/rest/v1/rpc/increment_post_view', {
        method: 'POST',
        headers: {
          'apikey': API_KEY,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ row_id: item.id })
      }).catch(() => {});

      const counterEl = document.getElementById('views-count-' + item.id);
      if (counterEl) {
        counterEl.innerHTML = EYE_ICON_SVG + '<span>' + ((item.views || 0) + 1) + '</span>';
      }
    }
  }

  if (hasNew) {
    localStorage.setItem('matsite_viewed_posts', JSON.stringify(viewedIds));
  }
}

async function loadPosts() {
  if (!postsGrid) return {};

  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/posts?select=*&order=created_at.asc', {
      headers: { 'apikey': API_KEY }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка загрузки постов');

    const postNumberMap = {};
    data.forEach((item, index) => {
      postNumberMap[item.id] = index + 1;
    });

    const displayPosts = [...data].reverse();
    postsGrid.innerHTML = '';

    displayPosts.forEach(item => {
      const num = postNumberMap[item.id];

      const wrapper = document.createElement('div');
      wrapper.className = 'post-wrapper';

      const card = document.createElement('div');
      card.className = 'post-card';

      const meta = document.createElement('div');
      meta.className = 'post-meta';

      const dateEl = document.createElement('div');
      dateEl.className = 'post-date';
      dateEl.textContent = item.date_text;

      const numEl = document.createElement('div');
      numEl.className = 'post-num';
      numEl.textContent = 'Номер поста: #' + num;

      meta.appendChild(dateEl);
      meta.appendChild(numEl);
      card.appendChild(meta);

      const body = document.createElement('div');
      body.className = 'post-body';

      if (item.image_url) {
        const img = document.createElement('img');
        img.className = 'post-image';
        img.src = item.image_url;
        img.alt = 'Фото поста #' + num;
        body.appendChild(img);
      }

      if (item.content) {
        const textEl = document.createElement('div');
        textEl.className = 'post-text';
        textEl.textContent = item.content;
        body.appendChild(textEl);
      }

      card.appendChild(body);

      const footer = document.createElement('div');
      footer.className = 'post-footer-actions';

      const commentBtn = document.createElement('button');
      commentBtn.type = 'button';
      commentBtn.className = 'leave-comment-btn';
      commentBtn.textContent = 'Оставить комментарий';
      commentBtn.addEventListener('click', () => openCreateCommentModal(item.id, num));
      footer.appendChild(commentBtn);

      if (hasAnyAdminRights()) {
        const controls = document.createElement('div');
        controls.className = 'post-admin-controls';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'ctrl-btn edit-btn';
        editBtn.textContent = 'Ред.';
        editBtn.addEventListener('click', () => openEditPostModal(item));

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'ctrl-btn del-btn';
        delBtn.textContent = 'Удал.';
        delBtn.addEventListener('click', () => deletePost(item.id));

        controls.appendChild(editBtn);
        controls.appendChild(delBtn);
        footer.appendChild(controls);
      }

      card.appendChild(footer);
      wrapper.appendChild(card);

      const viewsEl = document.createElement('div');
      viewsEl.className = 'post-views';
      viewsEl.id = 'views-count-' + item.id;
      viewsEl.innerHTML = EYE_ICON_SVG + '<span>' + (item.views || 0) + '</span>';
      wrapper.appendChild(viewsEl);

      postsGrid.appendChild(wrapper);
    });

    registerPostViews(displayPosts);

    return postNumberMap;
  } catch (err) {
    console.error(err);
    return {};
  }
}

async function loadComments(postNumberMap) {
  if (!commentsList) return;

  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/post_comments?select=*&order=created_at.desc', {
      headers: { 'apikey': API_KEY }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка загрузки комментариев');

    commentsList.innerHTML = '';

    data.forEach(comment => {
      const pill = document.createElement('div');
      pill.className = 'comment-pill';

      const displayNum = (postNumberMap && postNumberMap[comment.post_id]) ? postNumberMap[comment.post_id] : comment.post_num;

      const authorSpan = document.createElement('span');
      authorSpan.className = comment.is_admin ? 'comment-author-admin' : 'comment-author-user';
      authorSpan.textContent = comment.author_name;

      const restSpan = document.createElement('span');
      restSpan.textContent = '(' + displayNum + ') : ' + comment.content;

      pill.appendChild(authorSpan);
      pill.appendChild(restSpan);

      if (hasAnyAdminRights()) {
        const actions = document.createElement('span');
        actions.className = 'comment-actions';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'c-mini-btn edit-btn';
        editBtn.textContent = 'Ред.';
        editBtn.addEventListener('click', () => openEditCommentModal(comment));

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'c-mini-btn del-btn';
        delBtn.textContent = 'Удал.';
        delBtn.addEventListener('click', () => deleteComment(comment.id));

        actions.appendChild(editBtn);
        actions.appendChild(delBtn);
        pill.appendChild(actions);
      }

      commentsList.appendChild(pill);
    });
  } catch (err) {
    console.error(err);
  }
}

async function loadAllData() {
  const map = await loadPosts();
  await loadComments(map);
}

checkInitialAuth();
