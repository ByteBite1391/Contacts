// ===== State =====
const DB_KEY = 'contacts_db_v2';

const PALETTE = [
  ['#6366f1', '#4338ca'], ['#ec4899', '#be185d'], ['#10b981', '#047857'],
  ['#f59e0b', '#b45309'], ['#06b6d4', '#0e7490'], ['#8b5cf6', '#6d28d9'],
  ['#ef4444', '#b91c1c'], ['#14b8a6', '#0f766e']
];

// ===== DOM =====
const $ = (id) => document.getElementById(id);
const contactListEl = $('contactList');
const emptyStateEl  = $('emptyState');
const statsEl       = $('stats');
const searchInput   = $('searchInput');
const btnClear      = $('btnClear');
const modalOverlay  = $('modalOverlay');
const confirmOverlay= $('confirmOverlay');
const confirmText   = $('confirmText');
const modalTitle    = $('modalTitle');
const contactForm   = $('contactForm');
const toastEl       = $('toast');
const toastMsg      = $('toastMsg');

// ===== Storage =====
function loadContacts() {
  try { return JSON.parse(localStorage.getItem(DB_KEY)) || []; }
  catch { return []; }
}
function saveContacts(list) {
  localStorage.setItem(DB_KEY, JSON.stringify(list));
}

let contacts = loadContacts();
let editingId = null;
let pendingDeleteId = null;

// ===== Helpers =====
function escapeHtml(str = '') {
  return String(str).replace(/[&<>"']/g, m => (
    { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[m]
  ));
}

function initials(first = '', last = '') {
  const a = (first.trim()[0] || '').toUpperCase();
  const b = (last.trim()[0] || '').toUpperCase();
  return (a + b) || '?';
}

function avatarGradient(name = '') {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  const idx = Math.abs(hash) % PALETTE.length;
  return PALETTE[idx];
}

let toastTimer;
function showToast(msg, isError = false) {
  toastMsg.textContent = msg;
  toastEl.classList.toggle('error', isError);
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

// ===== Render =====
function render() {
  const q = searchInput.value.trim().toLowerCase();
  const filtered = !q ? contacts : contacts.filter(c =>
    `${c.firstName} ${c.lastName}`.toLowerCase().includes(q) ||
    c.phone.includes(q) ||
    (c.email || '').toLowerCase().includes(q) ||
    (c.address || '').toLowerCase().includes(q)
  );

  contactListEl.innerHTML = '';

  btnClear.hidden = !q;

  if (filtered.length === 0) {
    emptyStateEl.classList.add('show');
    statsEl.textContent = q
      ? 'نتیجه‌ای یافت نشد'
      : `مجموع مخاطبین: ۰`;
    return;
  }

  emptyStateEl.classList.remove('show');

  const total = contacts.length;
  statsEl.textContent = q
    ? `${filtered.length} نتیجه از ${total} مخاطب`
    : `مجموع مخاطبین: ${total}`;

  const frag = document.createDocumentFragment();

  filtered.forEach(c => {
    const card = document.createElement('div');
    card.className = 'contact-card';

    const [g1, g2] = avatarGradient(c.firstName + c.lastName);
    const fullName = `${escapeHtml(c.firstName)} ${escapeHtml(c.lastName)}`;

    card.innerHTML = `
      <div class="card-top">
        <div class="avatar" style="background: linear-gradient(135deg, ${g1}, ${g2})">
          ${initials(c.firstName, c.lastName)}
        </div>
        <div class="card-info">
          <div class="contact-name">${fullName}</div>
        </div>
      </div>

      <div class="contact-meta">
        <div class="meta-row phone">
          <svg width="14" height="14"><use href="#i-phone"/></svg>
          <span>${escapeHtml(c.phone)}</span>
        </div>
        ${c.email ? `
          <div class="meta-row email">
            <svg width="14" height="14"><use href="#i-mail"/></svg>
            <span>${escapeHtml(c.email)}</span>
          </div>` : ''}
        ${c.address ? `
          <div class="meta-row">
            <svg width="14" height="14"><use href="#i-pin"/></svg>
            <span>${escapeHtml(c.address)}</span>
          </div>` : ''}
      </div>

      <div class="card-actions">
        <button class="action-btn call" data-action="call" data-id="${c.id}">
          <svg width="14" height="14"><use href="#i-phone"/></svg>
          <span>تماس</span>
        </button>
        <button class="action-btn edit" data-action="edit" data-id="${c.id}">
          <svg width="14" height="14"><use href="#i-edit"/></svg>
          <span>ویرایش</span>
        </button>
        <button class="action-btn delete" data-action="delete" data-id="${c.id}">
          <svg width="14" height="14"><use href="#i-trash"/></svg>
          <span>حذف</span>
        </button>
      </div>
    `;
    frag.appendChild(card);
  });

  contactListEl.appendChild(frag);
}

// ===== Modal (add / edit) =====
function openModal(contact = null) {
  contactForm.reset();

  if (contact) {
    modalTitle.textContent = 'ویرایش مخاطب';
    editingId = contact.id;
    $('contactId').value = contact.id;
    $('firstName').value = contact.firstName;
    $('lastName').value  = contact.lastName;
    $('phone').value     = contact.phone;
    $('email').value     = contact.email || '';
    $('address').value   = contact.address || '';
  } else {
    modalTitle.textContent = 'افزودن مخاطب جدید';
    editingId = null;
    $('contactId').value = '';
  }

  modalOverlay.classList.add('active');
  setTimeout(() => $('firstName').focus(), 150);
}

function closeModal() {
  modalOverlay.classList.remove('active');
  editingId = null;
}

// ===== Confirm delete =====
function openConfirm(contact) {
  pendingDeleteId = contact.id;
  confirmText.textContent =
    `آیا از حذف «${contact.firstName} ${contact.lastName}» مطمئن هستید؟ این عمل قابل بازگشت نیست.`;
  confirmOverlay.classList.add('active');
}

function closeConfirm() {
  confirmOverlay.classList.remove('active');
  pendingDeleteId = null;
}

// ===== Events =====
$('btnAdd').addEventListener('click', () => openModal());
$('btnCancel').addEventListener('click', closeModal);
$('btnCancelX').addEventListener('click', closeModal);

modalOverlay.addEventListener('click', e => {
  if (e.target === modalOverlay) closeModal();
});

confirmOverlay.addEventListener('click', e => {
  if (e.target === confirmOverlay) closeConfirm();
});

$('confirmCancel').addEventListener('click', closeConfirm);

$('confirmDelete').addEventListener('click', () => {
  if (!pendingDeleteId) return;
  contacts = contacts.filter(c => c.id !== pendingDeleteId);
  saveContacts(contacts);
  closeConfirm();
  render();
  showToast('مخاطب با موفقیت حذف شد');
});

searchInput.addEventListener('input', render);
btnClear.addEventListener('click', () => {
  searchInput.value = '';
  searchInput.focus();
  render();
});

// Submit (add / edit)
contactForm.addEventListener('submit', e => {
  e.preventDefault();

  const data = {
    firstName: $('firstName').value.trim(),
    lastName : $('lastName').value.trim(),
    phone    : $('phone').value.trim(),
    email    : $('email').value.trim(),
    address  : $('address').value.trim()
  };

  if (!data.firstName || !data.lastName || !data.phone) {
    showToast('لطفاً فیلدهای ستاره‌دار را پر کنید', true);
    return;
  }

  if (editingId) {
    const i = contacts.findIndex(c => c.id === editingId);
    contacts[i] = { ...contacts[i], ...data };
    showToast('مخاطب با موفقیت ویرایش شد');
  } else {
    contacts.unshift({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      ...data,
      createdAt: new Date().toISOString()
    });
    showToast('مخاطب جدید اضافه شد');
  }

  saveContacts(contacts);
  closeModal();
  render();
});

// Card actions
contactListEl.addEventListener('click', e => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;

  const id = btn.dataset.id;
  const action = btn.dataset.action;
  const contact = contacts.find(c => c.id === id);
  if (!contact) return;

  if (action === 'edit')   openModal(contact);
  if (action === 'delete') openConfirm(contact);
  if (action === 'call')   window.location.href = `tel:${contact.phone}`;
});

// ===== Export / Import =====
$('btnExport').addEventListener('click', () => {
  if (contacts.length === 0) {
    showToast('مخاطبی برای خروجی وجود ندارد', true);
    return;
  }
  const blob = new Blob([JSON.stringify(contacts, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `contacts-backup-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
  showToast('پشتیبان‌گیری انجام شد');
});

$('importFile').addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (ev) => {
    try {
      const data = JSON.parse(ev.target.result);
      if (!Array.isArray(data)) throw new Error();
      const valid = data.filter(c => c.firstName && c.lastName && c.phone);
      if (valid.length === 0) {
        showToast('فایل معتبر نیست', true);
        return;
      }
      if (!confirm(`${valid.length} مخاطب پیدا شد. جایگزین شود؟`)) return;
      contacts = valid.map(c => ({
        id: c.id || Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
        firstName: c.firstName, lastName: c.lastName,
        phone: c.phone, email: c.email || '', address: c.address || '',
        createdAt: c.createdAt || new Date().toISOString()
      }));
      saveContacts(contacts);
      render();
      showToast('بازیابی با موفقیت انجام شد');
    } catch {
      showToast('خطا در خواندن فایل', true);
    }
  };
  reader.readAsText(file);
  e.target.value = '';
});

// ===== Keyboard =====
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (modalOverlay.classList.contains('active')) closeModal();
    if (confirmOverlay.classList.contains('active')) closeConfirm();
  }
  if (e.key === 'Enter' && e.ctrlKey) {
    if (modalOverlay.classList.contains('active')) contactForm.requestSubmit();
  }
});

// ===== Init =====
render();