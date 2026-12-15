const PROJECT_URL = 'https://' + 'wyjlsylvablgmthwdokl' + '.supabase.co';
const API_KEY = 'sb_publishable_ux-WH7zEWLbC6nANoE2gbQ_nEnppGz8';

let accessToken = localStorage.getItem('matsite_admin_token') || null;
let isSubAdmin = localStorage.getItem('matsite_sub_admin') === 'true';
let currentRulesText = '';

const authBtn = document.getElementById('authBtn');
const loginModal = document.getElementById('loginModal');
const closeLoginBtn = document.getElementById('closeLoginBtn');
const loginForm = document.getElementById('loginForm');

const anonForm = document.getElementById('anonForm');
const anonInput = document.getElementById('anonInput');
const anonPostsGrid = document.getElementById('anonPostsGrid');

const editModal = document.getElementById('editModal');
const closeEditBtn = document.getElementById('closeEditBtn');
const editForm = document.getElementById('editForm');
const editPostId = document.getElementById('editPostId');
const editPostText = document.getElementById('editPostText');

const openRulesBtn = document.getElementById('openRulesBtn');
const rulesModal = document.getElementById('rulesModal');
const closeRulesBtn = document.getElementById('closeRulesBtn');
const rulesTextDisplay = document.getElementById('rulesTextDisplay');
const rulesAdminBar = document.getElementById('rulesAdminBar');
const editRulesBtn = document.getElementById('editRulesBtn');
const editRulesForm = document.getElementById('editRulesForm');
const rulesTextarea = document.getElementById('rulesTextarea');

function hasAnyAdminRights() {
  return Boolean(accessToken || isSubAdmin);
}

function updateAuthUI() {
  if (authBtn) {
    authBtn.textContent = hasAnyAdminRights() ? 'Выйти' : 'Вход';
  }
  if (rulesAdminBar) {
    rulesAdminBar.classList.toggle('hidden', !hasAnyAdminRights());
  }
  loadAnonPosts();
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
      localStorage.removeItem('matsite_admin_token');
      localStorage.removeItem('matsite_sub_admin');
      localStorage.removeItem('matsite_admin_nick');
      localStorage.removeItem('matsite_persistent_user');
      sessionStorage.removeItem('matsite_temp_user');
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
        localStorage.setItem('matsite_admin_token', accessToken);
        localStorage.setItem('matsite_admin_nick', loginInput.split('@')[0]);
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
      localStorage.setItem('matsite_sub_admin', 'true');
      localStorage.setItem('matsite_admin_nick', loginInput);
      localStorage.removeItem('matsite_admin_token');
      loginModal.classList.add('hidden');
      loginForm.reset();
      updateAuthUI();
    } catch (err) {
      alert('Ошибка входа: ' + err.message);
    }
  });
}

async function loadRules() {
  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/anon_rules?id=eq.1&select=content', {
      headers: { 'apikey': API_KEY }
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data) && data.length > 0) {
      currentRulesText = data[0].content;
    }
  } catch (err) {
    console.error(err);
  }
}

if (openRulesBtn && rulesModal) {
  openRulesBtn.addEventListener('click', async () => {
    await loadRules();
    rulesTextDisplay.textContent = currentRulesText || 'Правила пока не добавлены.';
    rulesTextDisplay.classList.remove('hidden');
    editRulesForm.classList.add('hidden');
    if (rulesAdminBar) {
      rulesAdminBar.classList.toggle('hidden', !hasAnyAdminRights());
    }
    rulesModal.classList.remove('hidden');
  });
}

if (closeRulesBtn) {
  closeRulesBtn.addEventListener('click', () => {
    rulesModal.classList.add('hidden');
  });
}

if (editRulesBtn) {
  editRulesBtn.addEventListener('click', () => {
    if (!hasAnyAdminRights()) return;
    rulesTextarea.value = currentRulesText;
    rulesTextDisplay.classList.add('hidden');
    rulesAdminBar.classList.add('hidden');
    editRulesForm.classList.remove('hidden');
  });
}

if (editRulesForm) {
  editRulesForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!hasAnyAdminRights()) return;

    const newText = rulesTextarea.value.trim();

    try {
      const res = await fetch(PROJECT_URL + '/rest/v1/anon_rules?id=eq.1', {
        method: 'PATCH',
        headers: {
          'apikey': API_KEY,
          'Authorization': 'Bearer ' + (accessToken || API_KEY),
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({ content: newText })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Ошибка сохранения правил');
      }

      currentRulesText = newText;
      rulesTextDisplay.textContent = currentRulesText;
      editRulesForm.classList.add('hidden');
      rulesTextDisplay.classList.remove('hidden');
      rulesAdminBar.classList.remove('hidden');
    } catch (err) {
      alert(err.message);
    }
  });
}

if (anonForm) {
  anonForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const content = anonInput.value.trim();
    if (!content) return;

    try {
      const res = await fetch(PROJECT_URL + '/rest/v1/anon_posts', {
        method: 'POST',
        headers: {
          'apikey': API_KEY,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({ content })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Ошибка отправки');
      }

      anonForm.reset();
      await loadAnonPosts();
    } catch (err) {
      alert(err.message);
    }
  });
}

function openEditPostModal(item) {
  if (!hasAnyAdminRights()) return;
  editPostId.value = item.id;
  editPostText.value = item.content;
  editModal.classList.remove('hidden');
}

if (closeEditBtn) {
  closeEditBtn.addEventListener('click', () => {
    editModal.classList.add('hidden');
  });
}

if (editForm) {
  editForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!hasAnyAdminRights()) return;

    const id = editPostId.value;
    const content = editPostText.value.trim();
    if (!id || !content) return;

    try {
      const res = await fetch(PROJECT_URL + '/rest/v1/anon_posts?id=eq.' + id, {
        method: 'PATCH',
        headers: {
          'apikey': API_KEY,
          'Authorization': 'Bearer ' + (accessToken || API_KEY),
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({ content })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Ошибка сохранения');
      }

      editModal.classList.add('hidden');
      await loadAnonPosts();
    } catch (err) {
      alert(err.message);
    }
  });
}

async function deleteAnonPost(id) {
  if (!confirm('Удалить этот пост?')) return;

  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/anon_posts?id=eq.' + id, {
      method: 'DELETE',
      headers: {
        'apikey': API_KEY,
        'Authorization': 'Bearer ' + (accessToken || API_KEY)
      }
    });

    if (!res.ok) throw new Error('Не удалось удалить');
    await loadAnonPosts();
  } catch (err) {
    alert(err.message);
  }
}

async function loadAnonPosts() {
  if (!anonPostsGrid) return;

  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/anon_posts?select=*&order=created_at.asc', {
      headers: { 'apikey': API_KEY }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка загрузки');

    anonPostsGrid.innerHTML = '';

    data.forEach((item, index) => {
      const card = document.createElement('div');
            card.className = 'anon-post-card';

      const textEl = document.createElement('div');
      textEl.textContent = item.content + ' #' + (index + 1);
      card.appendChild(textEl);

      if (hasAnyAdminRights()) {
        const controls = document.createElement('div');
        controls.className = 'post-controls';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'p-ctrl-btn p-edit-btn';
        editBtn.textContent = 'Ред.';
        editBtn.addEventListener('click', () => openEditPostModal(item));

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'p-ctrl-btn p-del-btn';
        delBtn.textContent = 'Удал.';
        delBtn.addEventListener('click', () => deleteAnonPost(item.id));

        controls.appendChild(editBtn);
        controls.appendChild(delBtn);
        card.appendChild(controls);
      }

      anonPostsGrid.appendChild(card);
    });
  } catch (err) {
    console.error(err);
  }
}

checkInitialAuth();
loadRules();

