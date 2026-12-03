// ===== دیتابیس JSON با LocalStorage =====
const DB_KEY = 'contacts_db';

function loadContacts() {
  try {
    return JSON.parse(localStorage.getItem(DB_KEY)) || [];
  } catch {
    return [];
  }
}

function saveContacts(contacts) {
  localStorage.setItem(DB_KEY, JSON.stringify(contacts));
}

// ===== المان‌ها =====
const contactListEl = document.getElementById('contactList');
const emptyStateEl  = document.getElementById('emptyState');
const statsEl       = document.getElementById('stats');
const searchInput   = document.getElementById('searchInput');
const modalOverlay  = document.getElementById('modalOverlay');
const modalTitle    = document.getElementById('modalTitle');
const contactForm   = document.getElementById('contactForm');
const btnAdd        = document.getElementById('btnAdd');
const btnCancel     = document.getElementById('btnCancel');
const toastEl       = document.getElementById('toast');

let contacts = loadContacts();
let editingId = null;

// ===== رندر لیست =====
function render() {
  const query = searchInput.value.trim().toLowerCase();
  const filtered = contacts.filter(c =>
    (c.firstName + ' ' + c.lastName).toLowerCase().includes(query) ||
    c.phone.includes(query) ||
    (c.email || '').toLowerCase().includes(query)
  );

  contactListEl.innerHTML = '';

  if (filtered.length === 0) {
    emptyStateEl.classList.remove('hidden');
    statsEl.textContent = query
      ? 'نتیجه‌ای یافت نشد'
      : `تعداد مخاطبین: ${contacts.length}`;
    return;
  }
  emptyStateEl.classList.add('hidden');
  statsEl.textContent = query
    ? `${filtered.length} نتیجه از ${contacts.length} مخاطب`
    : `تعداد مخاطبین: ${contacts.length}`;

  filtered.forEach(c => {
    const card = document.createElement('div');
    card.className = 'contact-card';
    card.innerHTML = `
      <div class="contact-info">
        <div class="contact-name">${escapeHtml(c.firstName)} ${escapeHtml(c.lastName)}</div>
        <div class="contact-phone">📞 ${escapeHtml(c.phone)}</div>
        ${c.email ? `<div class="contact-email">✉️ ${escapeHtml(c.email)}</div>` : ''}
      </div>
      <div class="contact-actions">
        <button class="btn-call" title="تماس" data-action="call" data-id="${c.id}">📞</button>
        <button class="btn-edit" title="ویرایش" data-action="edit" data-id="${c.id}">✏️</button>
        <button class="btn-delete" title="حذف" data-action="delete" data-id="${c.id}">🗑️</button>
      </div>
    `;
    contactListEl.appendChild(card);
  });
}

// ===== جلوگیری از XSS =====
function escapeHtml(str = '') {
  return String(str).replace(/[&<>"']/g, m => (
    { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[m]
  ));
}

// ===== Toast =====
let toastTimer;
function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

// ===== Modal =====
function openModal(contact = null) {
  contactForm.reset();
  if (contact) {
    modalTitle.textContent = 'ویرایش مخاطب';
    editingId = contact.id;
    document.getElementById('contactId').value = contact.id;
    document.getElementById('firstName').value = contact.firstName;
    document.getElementById('lastName').value = contact.lastName;
    document.getElementById('phone').value = contact.phone;
    document.getElementById('email').value = contact.email || '';
    document.getElementById('address').value = contact.address || '';
  } else {
    modalTitle.textContent = 'افزودن مخاطب';
    editingId = null;
    document.getElementById('contactId').value = '';
  }
  modalOverlay.classList.add('active');
}

function closeModal() {
  modalOverlay.classList.remove('active');
}

// ===== رویدادها =====
btnAdd.addEventListener('click', () => openModal());
btnCancel.addEventListener('click', closeModal);

modalOverlay.addEventListener('click', e => {
  if (e.target === modalOverlay) closeModal();
});

searchInput.addEventListener('input', render);

// فرم ثبت / ویرایش
contactForm.addEventListener('submit', e => {
  e.preventDefault();

  const data = {
    firstName: document.getElementById('firstName').value.trim(),
    lastName : document.getElementById('lastName').value.trim(),
    phone    : document.getElementById('phone').value.trim(),
    email    : document.getElementById('email').value.trim(),
    address  : document.getElementById('address').value.trim()
  };

  if (!data.firstName || !data.lastName || !data.phone) {
    showToast('⚠️ لطفاً فیلدهای ستاره‌دار را پر کنید');
    return;
  }

  if (editingId) {
    const idx = contacts.findIndex(c => c.id === editingId);
    contacts[idx] = { ...contacts[idx], ...data };
    showToast('✅ مخاطب ویرایش شد');
  } else {
    contacts.unshift({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      ...data,
      createdAt: new Date().toISOString()
    });
    showToast('✅ مخاطب اضافه شد');
  }

  saveContacts(contacts);
  closeModal();
  render();
});

// عملیات روی کارت‌ها
contactListEl.addEventListener('click', e => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = btn.dataset.id;
  const action = btn.dataset.action;
  const contact = contacts.find(c => c.id === id);
  if (!contact) return;

  if (action === 'edit') {
    openModal(contact);
  } else if (action === 'delete') {
    if (confirm(`آیا از حذف «${contact.firstName} ${contact.lastName}» مطمئن هستید؟`)) {
      contacts = contacts.filter(c => c.id !== id);
      saveContacts(contacts);
      render();
      showToast('🗑️ مخاطب حذف شد');
    }
  } else if (action === 'call') {
    window.location.href = `tel:${contact.phone}`;
  }
});

// ===== اجرای اولیه =====
render();