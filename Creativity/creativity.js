const PROJECT_URL = 'https://' + 'wyjlsylvablgmthwdokl' + '.supabase.co';
const API_KEY = 'sb_publishable_ux-WH7zEWLbC6nANoE2gbQ_nEnppGz8';

let accessToken = localStorage.getItem('matsite_admin_token') || null;
let isSubAdmin = localStorage.getItem('matsite_sub_admin') === 'true';
let persistentUser = localStorage.getItem('matsite_persistent_user') || null;
let tempUser = sessionStorage.getItem('matsite_temp_user') || null;

const authBtn = document.getElementById('authBtn');
const adminPostControls = document.getElementById('adminPostControls');
const openCreatePostBtn = document.getElementById('openCreatePostBtn');
const creativityBadgeBtn = document.getElementById('creativityBadgeBtn');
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

async function verifyAccess() {
  if (hasAnyAdminRights()) {
    if (adminPostControls) {
      adminPostControls.classList.remove('hidden');
    }
    loadCreativityPosts();
    return;
  }

  const activeUser = persistentUser || tempUser;
  if (!activeUser) {
    window.location.replace('../Main/index.html');
    return;
  }

  try {
    const url = PROJECT_URL + '/rest/v1/access_requests?login=eq.' + encodeURIComponent(activeUser) + '&select=status';
    const res = await fetch(url, {
      headers: { 'apikey': API_KEY }
    });
    const data = await res.json();

    if (!res.ok || data.length === 0 || data[0].status !== 'approved') {
      localStorage.removeItem('matsite_persistent_user');
      sessionStorage.removeItem('matsite_temp_user');
      window.location.replace('../Main/index.html');
      return;
    }

    loadCreativityPosts();
  } catch (err) {
    window.location.replace('../Main/index.html');
  }
}

if (authBtn) {
  authBtn.addEventListener('click', () => {
    localStorage.removeItem('matsite_admin_token');
    localStorage.removeItem('matsite_sub_admin');
    localStorage.removeItem('matsite_admin_nick');
    localStorage.removeItem('matsite_persistent_user');
    sessionStorage.removeItem('matsite_temp_user');
    window.location.replace('../Main/index.html');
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

if (creativityBadgeBtn) {
  creativityBadgeBtn.addEventListener('click', () => {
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

  const res = await fetch(PROJECT_URL + '/storage/v1/object/creativity_images/' + fileName, {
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

  return PROJECT_URL + '/storage/v1/object/public/creativity_images/' + fileName;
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

      let url = PROJECT_URL + '/rest/v1/creativity_posts';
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
        throw new Error(errData.message || 'Ошибка сохранения');
      }

      postModal.classList.add('hidden');
      postForm.reset();
      await loadCreativityPosts();
    } catch (err) {
      alert(err.message);
    } finally {
      savePostBtn.disabled = false;
    }
  });
}

async function deletePost(id) {
  if (!confirm('Удалить этот пост?')) return;

  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/creativity_posts?id=eq.' + id, {
      method: 'DELETE',
      headers: {
        'apikey': API_KEY,
        'Authorization': 'Bearer ' + (accessToken || API_KEY)
      }
    });

    if (!res.ok) throw new Error('Не удалось удалить пост');
    await loadCreativityPosts();
  } catch (err) {
    alert(err.message);
  }
}

async function loadCreativityPosts() {
  if (!postsGrid) return;

  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/creativity_posts?select=*&order=created_at.asc', {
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
        img.alt = 'Фото #' + num;
        body.appendChild(img);
      }

      if (item.content) {
        const textEl = document.createElement('div');
        textEl.className = 'post-text';
        textEl.textContent = item.content;
        body.appendChild(textEl);
      }

      card.appendChild(body);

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
        card.appendChild(controls);
      }

      postsGrid.appendChild(card);
    });
  } catch (err) {
    console.error(err);
  }
}

verifyAccess();
