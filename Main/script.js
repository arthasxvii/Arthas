const PROJECT_URL = 'https://' + 'wyjlsylvablgmthwdokl' + '.supabase.co';
const API_KEY = 'sb_publishable_ux-WH7zEWLbC6nANoE2gbQ_nEnppGz8';
const OWNER_EMAIL = 'arthasxvii@gmail.com';

let accessToken = localStorage.getItem('matsite_admin_token') || null;
let isSubAdmin = localStorage.getItem('matsite_sub_admin') === 'true';

const authBtn = document.getElementById('authBtn');
const adminNavRow = document.getElementById('adminNavRow');
const adminElements = document.querySelectorAll('.admin-only');
const ownerElements = document.querySelectorAll('.owner-only');
const loginModal = document.getElementById('loginModal');
const closeLoginBtn = document.getElementById('closeLoginBtn');
const loginForm = document.getElementById('loginForm');
const userStatusBadge = document.getElementById('userStatusBadge');

const updateModal = document.getElementById('updateModal');
const updateModalTitle = document.getElementById('updateModalTitle');
const openAddUpdateBtn = document.getElementById('openAddUpdateBtn');
const updatesHeaderBtn = document.getElementById('updatesHeaderBtn');
const closeUpdateBtn = document.getElementById('closeUpdateBtn');
const updateForm = document.getElementById('updateForm');
const editUpdateId = document.getElementById('editUpdateId');
const updateDateInput = document.getElementById('updateDateInput');
const updateTextInput = document.getElementById('updateText');
const saveUpdateBtn = document.getElementById('saveUpdateBtn');
const updatesGrid = document.getElementById('updatesGrid');

const adminsModal = document.getElementById('adminsModal');
const openAdminsBtn = document.getElementById('openAdminsBtn');
const closeAdminsBtn = document.getElementById('closeAdminsBtn');
const addAdminForm = document.getElementById('addAdminForm');
const adminsList = document.getElementById('adminsList');

const openCreativityGateBtn = document.getElementById('openCreativityGateBtn');
const creativityGateModal = document.getElementById('creativityGateModal');
const closeGateBtn = document.getElementById('closeGateBtn');
const tabGateLoginBtn = document.getElementById('tabGateLoginBtn');
const tabGateRequestBtn = document.getElementById('tabGateRequestBtn');
const gateLoginForm = document.getElementById('gateLoginForm');
const gateRequestForm = document.getElementById('gateRequestForm');

const openRequestsBtn = document.getElementById('openRequestsBtn');
const requestsModal = document.getElementById('requestsModal');
const closeRequestsBtn = document.getElementById('closeRequestsBtn');
const requestsList = document.getElementById('requestsList');

function getFormattedToday() {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return dd + '.' + mm + '.' + yyyy;
}

function hasAnyAdminRights() {
  return Boolean(accessToken || isSubAdmin);
}

function updateAdminUI() {
  const isOwner = Boolean(accessToken);
  const isStaff = hasAnyAdminRights();
  const persistentUser = localStorage.getItem('matsite_persistent_user');
  const adminNick = localStorage.getItem('matsite_admin_nick') || 'Admin';

  if (adminNavRow) {
    adminNavRow.classList.toggle('hidden', !isStaff);
  }

  adminElements.forEach(el => {
    el.classList.toggle('hidden', !isStaff);
  });

  ownerElements.forEach(el => {
    el.classList.toggle('hidden', !isOwner);
  });

  if (authBtn) {
    authBtn.textContent = (isStaff || persistentUser) ? 'Выйти' : 'Вход';
  }

  if (userStatusBadge) {
    if (isOwner) {
      const ownerName = OWNER_EMAIL.split('@')[0];
      userStatusBadge.innerHTML = '<span>' + ownerName + ':</span><span class="status-role-red">Owner</span>';
      userStatusBadge.classList.remove('hidden');
    } else if (isSubAdmin) {
      userStatusBadge.innerHTML = '<span>' + adminNick + ':</span><span class="status-role-red">Admin</span>';
      userStatusBadge.classList.remove('hidden');
    } else if (persistentUser) {
      userStatusBadge.innerHTML = '<span>' + persistentUser + ': Зарегистрирован</span>';
      userStatusBadge.classList.remove('hidden');
    } else {
      userStatusBadge.innerHTML = '';
      userStatusBadge.classList.add('hidden');
    }
  }

  loadUpdates();
}


async function checkInitialAdmin() {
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
  updateAdminUI();
}

if (authBtn) {
  authBtn.addEventListener('click', () => {
    const persistentUser = localStorage.getItem('matsite_persistent_user');
    if (hasAnyAdminRights() || persistentUser) {
      accessToken = null;
      isSubAdmin = false;
      localStorage.removeItem('matsite_admin_token');
      localStorage.removeItem('matsite_sub_admin');
      localStorage.removeItem('matsite_admin_nick');
      localStorage.removeItem('matsite_persistent_user');
      sessionStorage.removeItem('matsite_temp_user');
      updateAdminUI();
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
        localStorage.removeItem('matsite_persistent_user');
        loginModal.classList.add('hidden');
        loginForm.reset();
        updateAdminUI();
        return;
      }

      const url = PROJECT_URL + '/rest/v1/site_admins?login=eq.' + encodeURIComponent(loginInput) + '&password=eq.' + encodeURIComponent(password) + '&select=*';
      const subRes = await fetch(url, {
        headers: { 'apikey': API_KEY }
      });
      const subData = await subRes.json();

      if (subRes.ok && subData.length > 0) {
        isSubAdmin = true;
        accessToken = null;
        localStorage.setItem('matsite_sub_admin', 'true');
        localStorage.setItem('matsite_admin_nick', loginInput);
        localStorage.removeItem('matsite_admin_token');
        localStorage.removeItem('matsite_persistent_user');
        loginModal.classList.add('hidden');
        loginForm.reset();
        updateAdminUI();
        return;
      }

      const reqUrl = PROJECT_URL + '/rest/v1/access_requests?login=eq.' + encodeURIComponent(loginInput) + '&password=eq.' + encodeURIComponent(password) + '&select=*';
      const reqRes = await fetch(reqUrl, {
        headers: { 'apikey': API_KEY }
      });
      const reqData = await reqRes.json();

      if (!reqRes.ok || reqData.length === 0) {
        throw new Error('Неверный логин или пароль');
      }

      if (reqData[0].status !== 'approved') {
        throw new Error('Ваша заявка ещё не подтверждена');
      }

      localStorage.setItem('matsite_persistent_user', loginInput);
      sessionStorage.removeItem('matsite_temp_user');
      loginModal.classList.add('hidden');
      loginForm.reset();
      updateAdminUI();
    } catch (err) {
      alert('Ошибка входа: ' + err.message);
    }
  });
}

function openCreateUpdateModal() {
  if (!hasAnyAdminRights()) return;
  if (editUpdateId) editUpdateId.value = '';
  if (updateModalTitle) updateModalTitle.textContent = 'Новое обновление';
  if (saveUpdateBtn) saveUpdateBtn.textContent = 'Опубликовать';
  if (updateDateInput) updateDateInput.value = getFormattedToday();
  if (updateTextInput) updateTextInput.value = '';
  if (updateModal) updateModal.classList.remove('hidden');
}

function openEditUpdateModal(item) {
  if (!hasAnyAdminRights()) return;
  if (editUpdateId) editUpdateId.value = item.id;
  if (updateModalTitle) updateModalTitle.textContent = 'Редактировать';
  if (saveUpdateBtn) saveUpdateBtn.textContent = 'Сохранить';
  if (updateDateInput) updateDateInput.value = item.date_text;
  if (updateTextInput) updateTextInput.value = item.content;
  if (updateModal) updateModal.classList.remove('hidden');
}

if (openAddUpdateBtn) {
  openAddUpdateBtn.addEventListener('click', openCreateUpdateModal);
}

if (updatesHeaderBtn) {
  updatesHeaderBtn.addEventListener('click', openCreateUpdateModal);
}

if (closeUpdateBtn) {
  closeUpdateBtn.addEventListener('click', () => {
    updateModal.classList.add('hidden');
  });
}

async function deleteUpdate(id) {
  if (!confirm('Удалить это обновление?')) return;

  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/updates?id=eq.' + id, {
      method: 'DELETE',
      headers: {
        'apikey': API_KEY,
        'Authorization': 'Bearer ' + (accessToken || API_KEY)
      }
    });
    if (!res.ok) throw new Error('Не удалось удалить');
    await loadUpdates();
  } catch (err) {
    alert(err.message);
  }
}

async function loadUpdates() {
  if (!updatesGrid) return;

  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/updates?select=*&order=created_at.desc', {
      headers: { 'apikey': API_KEY }
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Ошибка загрузки');

    updatesGrid.innerHTML = '';

    data.forEach(item => {
      const card = document.createElement('div');
      card.className = 'update-card';

      const dateEl = document.createElement('div');
      dateEl.className = 'update-date';
      dateEl.textContent = item.date_text;

      const textEl = document.createElement('div');
      textEl.className = 'update-text';
      textEl.textContent = item.content;

      card.appendChild(dateEl);
      card.appendChild(textEl);

      if (hasAnyAdminRights()) {
        const controls = document.createElement('div');
        controls.className = 'update-controls';

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'u-ctrl-btn u-edit-btn';
        editBtn.textContent = 'Ред.';
        editBtn.addEventListener('click', () => openEditUpdateModal(item));

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'u-ctrl-btn u-del-btn';
        delBtn.textContent = 'Удал.';
        delBtn.addEventListener('click', () => deleteUpdate(item.id));

        controls.appendChild(editBtn);
        controls.appendChild(delBtn);
        card.appendChild(controls);
      }

      updatesGrid.appendChild(card);
    });
  } catch (err) {
    console.error(err);
  }
}

if (updateForm) {
  updateForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!hasAnyAdminRights()) return;

    const id = editUpdateId ? editUpdateId.value : '';
    const payload = {
      date_text: updateDateInput ? updateDateInput.value.trim() : getFormattedToday(),
      content: updateTextInput ? updateTextInput.value.trim() : ''
    };

    if (!payload.content) return;

    try {
      let url = PROJECT_URL + '/rest/v1/updates';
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

      updateModal.classList.add('hidden');
      updateForm.reset();
      await loadUpdates();
    } catch (err) {
      alert('Ошибка сохранения: ' + err.message);
    }
  });
}

if (openAdminsBtn && adminsModal) {
  openAdminsBtn.addEventListener('click', () => {
    adminsModal.classList.remove('hidden');
    loadSiteAdmins();
  });
}

if (closeAdminsBtn) {
  closeAdminsBtn.addEventListener('click', () => {
    adminsModal.classList.add('hidden');
  });
}

if (addAdminForm) {
  addAdminForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!accessToken) return;

    const login = document.getElementById('newAdminLoginInput').value.trim();
    const password = document.getElementById('newAdminPassInput').value.trim();
    if (!login || !password) return;

    try {
      const res = await fetch(PROJECT_URL + '/rest/v1/site_admins', {
        method: 'POST',
        headers: {
          'apikey': API_KEY,
          'Authorization': 'Bearer ' + accessToken,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({ login, password })
      });

      if (!res.ok) {
        const err = await res.json();
        if (err.code === '23505') throw new Error('Такой админ уже существует');
        throw new Error(err.message || 'Ошибка создания админа');
      }

      addAdminForm.reset();
      await loadSiteAdmins();
    } catch (err) {
      alert(err.message);
    }
  });
}

async function loadSiteAdmins() {
  if (!adminsList) return;

  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/site_admins?select=*&order=created_at.desc', {
      headers: { 'apikey': API_KEY }
    });
    const data = await res.json();
    adminsList.innerHTML = '';

    if (!Array.isArray(data) || data.length === 0) {
      adminsList.innerHTML = '<div>Дополнительных админов нет</div>';
      return;
    }

    data.forEach(item => {
      const card = document.createElement('div');
      card.className = 'admin-item-card';

      const loginRow = document.createElement('div');
      loginRow.innerHTML = '<b>Логин админа:</b> ' + item.login;

      const passRow = document.createElement('div');
      passRow.innerHTML = '<b>Пароль:</b> ' + item.password;

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'admin-del-btn';
      delBtn.textContent = 'Удалить админа';
      delBtn.addEventListener('click', () => deleteSiteAdmin(item.id));

      card.appendChild(loginRow);
      card.appendChild(passRow);
      card.appendChild(delBtn);
      adminsList.appendChild(card);
    });
  } catch (err) {
    console.error(err);
  }
}

async function deleteSiteAdmin(id) {
  if (!confirm('Удалить этого админа?')) return;

  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/site_admins?id=eq.' + id, {
      method: 'DELETE',
      headers: {
        'apikey': API_KEY,
        'Authorization': 'Bearer ' + accessToken
      }
    });
    if (!res.ok) throw new Error('Ошибка удаления');
    await loadSiteAdmins();
  } catch (err) {
    alert(err.message);
  }
}

if (openCreativityGateBtn) {
  openCreativityGateBtn.addEventListener('click', () => {
    const persistentUser = localStorage.getItem('matsite_persistent_user');
    const tempUser = sessionStorage.getItem('matsite_temp_user');

    if (hasAnyAdminRights() || persistentUser || tempUser) {
      window.location.href = '../Creativity/creativity.html';
      return;
    }
    creativityGateModal.classList.remove('hidden');
  });
}

if (closeGateBtn) {
  closeGateBtn.addEventListener('click', () => {
    creativityGateModal.classList.add('hidden');
  });
}

if (tabGateLoginBtn && tabGateRequestBtn) {
  tabGateLoginBtn.addEventListener('click', () => {
    tabGateLoginBtn.classList.add('active');
    tabGateRequestBtn.classList.remove('active');
    gateLoginForm.classList.remove('hidden');
    gateRequestForm.classList.add('hidden');
  });

  tabGateRequestBtn.addEventListener('click', () => {
    tabGateRequestBtn.classList.add('active');
    tabGateLoginBtn.classList.remove('active');
    gateRequestForm.classList.remove('hidden');
    gateLoginForm.classList.add('hidden');
  });
}

if (gateLoginForm) {
  gateLoginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const login = document.getElementById('gateLoginInput').value.trim();
    const password = document.getElementById('gatePassInput').value;

    try {
      const url = PROJECT_URL + '/rest/v1/access_requests?login=eq.' + encodeURIComponent(login) + '&password=eq.' + encodeURIComponent(password) + '&select=*';
      const res = await fetch(url, {
        headers: { 'apikey': API_KEY }
      });
      const data = await res.json();

      if (!res.ok || data.length === 0) {
        throw new Error('Неверный логин или пароль');
      }

      if (data[0].status !== 'approved') {
        throw new Error('Ваша заявка ещё не подтверждена владельцем');
      }

      sessionStorage.setItem('matsite_temp_user', login);
      window.location.href = '../Creativity/creativity.html';
    } catch (err) {
      alert(err.message);
    }
  });
}

if (gateRequestForm) {
  gateRequestForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      login: document.getElementById('reqLoginInput').value.trim(),
      password: document.getElementById('reqPassInput').value.trim(),
      user_name: document.getElementById('reqNameInput').value.trim(),
      where_known: document.getElementById('reqWhereInput').value.trim(),
      pet_name: document.getElementById('reqPetInput').value.trim(),
      status: 'pending'
    };

    try {
      const res = await fetch(PROJECT_URL + '/rest/v1/access_requests', {
        method: 'POST',
        headers: {
          'apikey': API_KEY,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify(payload)
      });

      if (!res.ok) {
        const err = await res.json();
        if (err.code === '23505') throw new Error('Такой логин уже занят');
        throw new Error(err.message || 'Ошибка отправки заявки');
      }

      alert('Заявка отправлена! Ожидайте подтверждения.');
      gateRequestForm.reset();
      creativityGateModal.classList.add('hidden');
    } catch (err) {
      alert(err.message);
    }
  });
}

if (openRequestsBtn && requestsModal) {
  openRequestsBtn.addEventListener('click', () => {
    requestsModal.classList.remove('hidden');
    loadAccessRequests();
  });
}

if (closeRequestsBtn) {
  closeRequestsBtn.addEventListener('click', () => {
    requestsModal.classList.add('hidden');
  });
}

async function loadAccessRequests() {
  if (!requestsList) return;

  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/access_requests?select=*&order=created_at.desc', {
      headers: { 'apikey': API_KEY }
    });
    const data = await res.json();
    requestsList.innerHTML = '';

    if (!Array.isArray(data) || data.length === 0) {
      requestsList.innerHTML = '<div class="request-card">Заявок пока нет</div>';
      return;
    }

    data.forEach(item => {
      const card = document.createElement('div');
      card.className = 'request-card';

      const statusText = item.status === 'approved' ? 'Подтверждён' : 'Ожидает';

      const r1 = document.createElement('div');
      r1.innerHTML = '<b>Логин:</b> ' + item.login + ' | <b>Статус:</b> ' + statusText;

      const r2 = document.createElement('div');
      r2.innerHTML = '<b>Имя:</b> ' + item.user_name;

      const r3 = document.createElement('div');
      r3.innerHTML = '<b>Животное:</b> ' + item.pet_name;

      const r4 = document.createElement('div');
      r4.innerHTML = '<b>Где знакомы:</b> ' + item.where_known;

      card.appendChild(r1);
      card.appendChild(r2);
      card.appendChild(r3);
      card.appendChild(r4);

      const actions = document.createElement('div');
      actions.className = 'request-actions';

      if (item.status !== 'approved') {
        const approveBtn = document.createElement('button');
        approveBtn.type = 'button';
        approveBtn.className = 'req-approve-btn';

                approveBtn.textContent = 'Подтвердить';
        approveBtn.addEventListener('click', () => approveRequest(item.id));
        actions.appendChild(approveBtn);
      }

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'admin-del-btn';
      delBtn.style.marginTop = '0';
      delBtn.textContent = 'Удалить';
      delBtn.addEventListener('click', () => deleteRequest(item.id));
      actions.appendChild(delBtn);

      card.appendChild(actions);
      requestsList.appendChild(card);
    });
  } catch (err) {
    console.error(err);
  }
}

async function approveRequest(id) {
  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/access_requests?id=eq.' + id, {
      method: 'PATCH',
      headers: {
        'apikey': API_KEY,
        'Authorization': 'Bearer ' + accessToken,
        'Content-Type': 'application/json',
        'Prefer': 'return=minimal'
      },
      body: JSON.stringify({ status: 'approved' })
    });
    if (!res.ok) throw new Error('Ошибка подтверждения');
    await loadAccessRequests();
  } catch (err) {
    alert(err.message);
  }
}

async function deleteRequest(id) {
  if (!confirm('Удалить эту заявку?')) return;

  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/access_requests?id=eq.' + id, {
      method: 'DELETE',
      headers: {
        'apikey': API_KEY,
        'Authorization': 'Bearer ' + accessToken
      }
    });
    if (!res.ok) throw new Error('Ошибка удаления');
    await loadAccessRequests();
  } catch (err) {
    alert(err.message);
  }
}

checkInitialAdmin();

const bioTextBanner = document.getElementById('bioTextBanner');
const editBioBtn = document.getElementById('editBioBtn');
const bioModal = document.getElementById('bioModal');
const closeBioModalBtn = document.getElementById('closeBioModalBtn');
const bioForm = document.getElementById('bioForm');
const bioTextarea = document.getElementById('bioTextarea');

let currentBioText = bioTextBanner ? bioTextBanner.textContent.trim() : '';

async function loadBio() {
  if (!bioTextBanner) return;

  try {
    const res = await fetch(PROJECT_URL + '/rest/v1/site_bio?id=eq.1&select=content', {
      headers: { 'apikey': API_KEY }
    });
    const data = await res.json();
    if (res.ok && Array.isArray(data) && data.length > 0 && data[0].content) {
      currentBioText = data[0].content;
      bioTextBanner.textContent = currentBioText;
    }
  } catch (err) {
    console.error(err);
  }
}

if (editBioBtn && bioModal) {
  editBioBtn.addEventListener('click', () => {
    if (!hasAnyAdminRights()) return;
    bioTextarea.value = currentBioText;
    bioModal.classList.remove('hidden');
  });
}

if (closeBioModalBtn) {
  closeBioModalBtn.addEventListener('click', () => {
    bioModal.classList.add('hidden');
  });
}

if (bioForm) {
  bioForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!hasAnyAdminRights()) return;

    const newBio = bioTextarea.value.trim();
    if (!newBio) return;

    try {
      const res = await fetch(PROJECT_URL + '/rest/v1/site_bio?id=eq.1', {
        method: 'PATCH',
        headers: {
          'apikey': API_KEY,
          'Authorization': 'Bearer ' + (accessToken || API_KEY),
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({ content: newBio })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Ошибка сохранения био');
      }

      currentBioText = newBio;
      bioTextBanner.textContent = currentBioText;
      bioModal.classList.add('hidden');
    } catch (err) {
      alert(err.message);
    }
  });
}

loadBio();

