/* ==========================================================================
   Q8Dreams Admin Panel (Orders + Courier WhatsApp + Landings/Pricing + Pixels + Legal + Account)
   ========================================================================== */

let allOrders = [];
let allLandings = [];
let appSettings = {};
let activeFilter = 'all';
let activeLanding = 'all';
let searchQuery = '';

document.addEventListener('DOMContentLoaded', () => {
  initAuth();
  initTabs();
  initOrderControls();
  initLandingEditor();
  initSettingsForms();
});

function getToken() {
  return sessionStorage.getItem('q8_admin_token') || '';
}

function authHeaders(extra = {}) {
  return { Authorization: `Bearer ${getToken()}`, ...extra };
}

function showToast(msg, isErr = false) {
  const el = document.getElementById('admin-toast');
  if (!el) return;
  el.textContent = msg;
  el.className = `toast-msg body-5 ${isErr ? 'is-err' : 'is-ok'}`;
  setTimeout(() => { el.className = 'toast-msg body-5'; }, 3500);
}

function showLogin() {
  document.getElementById('login-view').hidden = false;
  document.getElementById('dashboard-view').hidden = true;
  document.getElementById('logout-btn').hidden = true;
}

function showDashboard() {
  document.getElementById('login-view').hidden = true;
  document.getElementById('dashboard-view').hidden = false;
  document.getElementById('logout-btn').hidden = false;
  if (window.location.protocol === 'file:') {
    const toast = document.getElementById('admin-toast');
    if (toast) {
      toast.innerHTML = 'أنت تفتح الصفحة عبر <code>file://</code> بدون سيرفر. لعمل جميع المزايا والطلبات افتح: <a href="http://localhost:3000/orders.html" style="text-decoration:underline; font-weight:700;">http://localhost:3000/orders.html</a>';
      toast.className = 'toast-msg body-5 is-err';
    }
  }
  loadAllData();
}

function initAuth() {
  const loginForm = document.getElementById('login-form');
  const loginErr = document.getElementById('login-error');
  const logoutBtn = document.getElementById('logout-btn');

  if (getToken()) showDashboard();
  else showLogin();

  logoutBtn?.addEventListener('click', () => {
    sessionStorage.removeItem('q8_admin_token');
    showLogin();
  });

  loginForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginErr.className = 'form-status body-5';
    loginErr.textContent = '';

    const username = document.getElementById('admin-user').value.trim();
    const password = document.getElementById('admin-pass').value;

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      if (!res.ok) {
        loginErr.className = 'form-status is-error body-5';
        loginErr.innerHTML = '<i class="ph ph-warning-circle"></i><span>اسم المستخدم أو كلمة المرور غير صحيحة.</span>';
        return;
      }
      const { token } = await res.json();
      sessionStorage.setItem('q8_admin_token', token);
      showDashboard();
    } catch {
      loginErr.className = 'form-status is-error body-5';
      loginErr.innerHTML = '<i class="ph ph-warning-circle"></i><span>تأكد من تشغيل السيرفر (http://localhost:3000/orders.html).</span>';
    }
  });
}

function initTabs() {
  document.querySelectorAll('.admin-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.admin-tab').forEach((b) => b.classList.remove('is-active'));
      document.querySelectorAll('.tab-panel').forEach((p) => { p.hidden = true; });
      btn.classList.add('is-active');
      document.getElementById(btn.dataset.tab).hidden = false;
    });
  });
}

async function loadAllData() {
  await Promise.all([loadSettings(), loadLandings(), loadOrders()]);
}

/* --------------------------------------------------------------------------
   1. Settings, Pixels, Legal & Account
   -------------------------------------------------------------------------- */
async function loadSettings() {
  const res = await fetch('/api/admin/settings', { headers: authHeaders() });
  if (res.status === 401) { sessionStorage.removeItem('q8_admin_token'); return showLogin(); }
  if (!res.ok) return;
  appSettings = (await res.json()).settings || {};

  document.getElementById('quick-courier-phone').value = appSettings.courierPhone || '';
  document.getElementById('px-tiktok').value = appSettings.pixels?.tiktokPixelId || '';
  document.getElementById('px-clarity').value = appSettings.pixels?.clarityId || '';
  document.getElementById('px-ga4').value = appSettings.pixels?.ga4MeasurementId || '';
  document.getElementById('sc-head').value = appSettings.scripts?.headCode || '';
  document.getElementById('sc-body').value = appSettings.scripts?.bodyStartCode || '';
  document.getElementById('sc-footer').value = appSettings.scripts?.footerCode || '';

  ['privacy', 'terms', 'refund', 'contact'].forEach((k) => {
    document.getElementById(`lg-${k}-title`).value = appSettings.legal?.[k]?.title || '';
    document.getElementById(`lg-${k}-body`).value = appSettings.legal?.[k]?.body || '';
  });

  document.getElementById('acc-user').value = appSettings.adminUsername || 'admin';
  document.getElementById('acc-courier').value = appSettings.courierPhone || '';
  document.getElementById('acc-delay').value = appSettings.incompleteNotifyDelaySeconds || 120;
  document.getElementById('acc-tg-token').value = appSettings.telegramBotToken || '';
  document.getElementById('acc-tg-chat').value = appSettings.telegramChatId || '';
}

async function saveSettings(partial, msg) {
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: authHeaders({ 'Content-Type': 'application/json' }),
    body: JSON.stringify(partial),
  });
  if (!res.ok) return showToast('تعذر حفظ الإعدادات', true);
  appSettings = (await res.json()).settings;
  showToast(msg);
}

function initSettingsForms() {
  document.getElementById('save-courier-btn')?.addEventListener('click', async () => {
    const val = document.getElementById('quick-courier-phone').value.trim();
    document.getElementById('acc-courier').value = val;
    await saveSettings({ courierPhone: val }, 'تم حفظ رقم واتساب المندوب');
    renderTable();
  });

  document.getElementById('pixels-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveSettings({
      pixels: {
        tiktokPixelId: document.getElementById('px-tiktok').value.trim(),
        clarityId: document.getElementById('px-clarity').value.trim(),
        ga4MeasurementId: document.getElementById('px-ga4').value.trim(),
      },
      scripts: {
        headCode: document.getElementById('sc-head').value,
        bodyStartCode: document.getElementById('sc-body').value,
        footerCode: document.getElementById('sc-footer').value,
      },
    }, 'تم حفظ البيكسلز والأكواد وتطبيقها على جميع الصفحات');
  });

  document.getElementById('legal-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    await saveSettings({
      legal: {
        privacy: { title: document.getElementById('lg-privacy-title').value, body: document.getElementById('lg-privacy-body').value },
        terms: { title: document.getElementById('lg-terms-title').value, body: document.getElementById('lg-terms-body').value },
        refund: { title: document.getElementById('lg-refund-title').value, body: document.getElementById('lg-refund-body').value },
        contact: { title: document.getElementById('lg-contact-title').value, body: document.getElementById('lg-contact-body').value },
      },
    }, 'تم حفظ الصفحات القانونية بنجاح');
  });

  document.getElementById('account-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = {
      adminUsername: document.getElementById('acc-user').value.trim(),
      courierPhone: document.getElementById('acc-courier').value.trim(),
      incompleteNotifyDelaySeconds: Number(document.getElementById('acc-delay').value) || 120,
      telegramBotToken: document.getElementById('acc-tg-token').value.trim(),
      telegramChatId: document.getElementById('acc-tg-chat').value.trim(),
    };
    const newPass = document.getElementById('acc-pass').value;
    if (newPass) body.adminPassword = newPass;
    await saveSettings(body, 'تم تحديث بيانات الحساب والإعدادات');
    document.getElementById('quick-courier-phone').value = body.courierPhone;
    document.getElementById('acc-pass').value = '';
  });
}

/* --------------------------------------------------------------------------
   2. Landings & Pricing Clone/Edit
   -------------------------------------------------------------------------- */
async function loadLandings() {
  const res = await fetch('/api/admin/landings', { headers: authHeaders() });
  if (!res.ok) return;
  allLandings = (await res.json()).landings || [];
  renderLandingsTable();
  populateLandingFilter();
}

function populateLandingFilter() {
  const sel = document.getElementById('landing-filter');
  if (!sel) return;
  const current = sel.value;
  sel.innerHTML = '<option value="all">كل اللاندنجات</option>' +
    allLandings.map((l) => `<option value="${escapeHtml(l.slug)}">${escapeHtml(l.title)} (${escapeHtml(l.slug)})</option>`).join('');
  sel.value = current || 'all';
}

function renderLandingsTable() {
  const tbody = document.getElementById('landings-tbody');
  if (!tbody) return;
  tbody.innerHTML = allLandings.map((l) => {
    const url = l.builtIn ? `/${l.slug}.html` : `/p/${l.slug}`;
    const p1 = l.bundles?.[0]?.price || '18.00';
    return `
      <tr>
        <td class="body-4">${escapeHtml(l.title)}</td>
        <td dir="ltr"><a href="${url}" target="_blank" style="color:var(--brand-primary); text-decoration:underline;">${url}</a></td>
        <td>${escapeHtml(l.template)}</td>
        <td class="num-tabular body-4">${escapeHtml(p1)} د.ك</td>
        <td><span class="badge ${l.published ? 'badge-completed' : 'badge-incomplete'} caption-3">${l.published ? 'منشورة' : 'مسودة'}</span></td>
        <td>
          <div class="action-row">
            <button type="button" class="icon-btn le-edit-btn" data-slug="${escapeHtml(l.slug)}">تعديل الأسعار</button>
            <button type="button" class="icon-btn le-clone-btn" data-slug="${escapeHtml(l.slug)}">نسخ الصفحة</button>
            ${!l.builtIn ? `<button type="button" class="icon-btn le-del-btn" data-slug="${escapeHtml(l.slug)}"><i class="ph ph-trash"></i></button>` : ''}
          </div>
        </td>
      </tr>
    `;
  }).join('');

  tbody.querySelectorAll('.le-edit-btn').forEach((b) => b.addEventListener('click', () => openLandingEditor(b.dataset.slug, 'edit')));
  tbody.querySelectorAll('.le-clone-btn').forEach((b) => b.addEventListener('click', () => openLandingEditor(b.dataset.slug, 'clone')));
  tbody.querySelectorAll('.le-del-btn').forEach((b) => {
    b.addEventListener('click', async () => {
      await fetch(`/api/admin/landings/${encodeURIComponent(b.dataset.slug)}`, { method: 'DELETE', headers: authHeaders() });
      showToast('تم حذف الصفحة');
      loadLandings();
    });
  });
}

function openLandingEditor(slug, mode) {
  const item = allLandings.find((l) => l.slug === slug);
  if (!item) return;
  const form = document.getElementById('landing-editor-form');
  form.hidden = false;
  document.getElementById('le-mode').value = mode;
  document.getElementById('landing-editor-title').textContent = mode === 'clone' ? `نسخ من (${item.title})` : `تعديل (${item.title})`;
  document.getElementById('le-title').value = mode === 'clone' ? `${item.title} - نسخة` : item.title;
  const slugIn = document.getElementById('le-slug');
  slugIn.value = mode === 'clone' ? `${item.slug}-2` : item.slug;
  slugIn.readOnly = mode === 'edit';
  document.getElementById('le-template').value = item.template;
  document.getElementById('le-template').disabled = mode === 'edit';
  document.getElementById('le-published').value = String(item.published);

  const wrap = document.getElementById('le-bundles-wrap');
  wrap.innerHTML = item.bundles.map((b, i) => `
    <div class="bundle-edit-row" data-idx="${i}">
      <input type="text" class="input num-tabular be-qty" value="${escapeHtml(b.qty)}" readonly />
      <input type="text" class="input be-label" value="${escapeHtml(b.label)}" placeholder="التسمية" />
      <input type="text" class="input be-badge" value="${escapeHtml(b.badge || '')}" placeholder="شارة (اختياري)" />
      <input type="text" dir="ltr" class="input num-tabular be-price" value="${escapeHtml(b.price)}" placeholder="السعر" />
      <input type="text" dir="ltr" class="input num-tabular be-old" value="${escapeHtml(b.oldPrice)}" placeholder="قبل الخصم" />
    </div>
  `).join('');

  form.scrollIntoView({ behavior: 'smooth' });
}

function initLandingEditor() {
  const form = document.getElementById('landing-editor-form');
  document.getElementById('le-cancel')?.addEventListener('click', () => { form.hidden = true; });
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const mode = document.getElementById('le-mode').value;
    const slug = document.getElementById('le-slug').value.trim();
    const bundles = Array.from(document.querySelectorAll('.bundle-edit-row')).map((row) => ({
      qty: row.querySelector('.be-qty').value.trim(),
      label: row.querySelector('.be-label').value.trim(),
      badge: row.querySelector('.be-badge').value.trim(),
      price: row.querySelector('.be-price').value.trim(),
      oldPrice: row.querySelector('.be-old').value.trim(),
    }));

    const payload = {
      slug,
      title: document.getElementById('le-title').value.trim(),
      template: document.getElementById('le-template').value,
      published: document.getElementById('le-published').value === 'true',
      bundles,
    };

    const url = mode === 'clone' ? '/api/admin/landings' : `/api/admin/landings/${encodeURIComponent(slug)}`;
    const method = mode === 'clone' ? 'POST' : 'PUT';
    const res = await fetch(url, {
      method,
      headers: authHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      return showToast(err.error || 'تعذر الحفظ', true);
    }
    form.hidden = true;
    showToast(mode === 'clone' ? `تم إنشاء ونشر الصفحة /p/${slug}` : 'تم تحديث الأسعار بنجاح');
    loadLandings();
  });
}

/* --------------------------------------------------------------------------
   3. Orders Table & Courier WhatsApp Dispatch
   -------------------------------------------------------------------------- */
function initOrderControls() {
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');
      activeFilter = btn.dataset.filter;
      renderTable();
    });
  });

  document.getElementById('landing-filter')?.addEventListener('change', (e) => {
    activeLanding = e.target.value;
    renderTable();
  });

  document.getElementById('search-input')?.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderTable();
  });

  document.getElementById('refresh-btn')?.addEventListener('click', loadOrders);
  document.getElementById('export-btn')?.addEventListener('click', exportCsv);
}

async function loadOrders() {
  const res = await fetch('/api/orders', { headers: authHeaders() });
  if (res.status === 401) { sessionStorage.removeItem('q8_admin_token'); return showLogin(); }
  if (!res.ok) return;
  allOrders = (await res.json()).orders || [];
  renderStats();
  renderTable();
}

function renderStats() {
  const completed = allOrders.filter((o) => o.status === 'completed');
  const incomplete = allOrders.filter((o) => o.status !== 'completed');
  const revenue = completed.reduce((sum, o) => sum + (parseFloat(o.total) || 0), 0);

  document.getElementById('stat-total').textContent = String(allOrders.length);
  document.getElementById('stat-completed').textContent = String(completed.length);
  document.getElementById('stat-incomplete').textContent = String(incomplete.length);
  document.getElementById('stat-revenue').textContent = `${revenue.toFixed(2)} د.ك`;
}

function getFilteredOrders() {
  return allOrders.filter((o) => {
    if (activeFilter !== 'all' && o.status !== activeFilter) return false;
    const land = o.landing || 'default';
    if (activeLanding !== 'all' && land !== activeLanding) return false;
    if (!searchQuery) return true;
    return [o.orderNumber, o.landing, o.name, o.phone, o.altPhone, o.address].join(' ').toLowerCase().includes(searchQuery);
  });
}

function buildCourierWaUrl(o) {
  const rawCourier = String(appSettings.courierPhone || '').replace(/\D/g, '');
  if (!rawCourier) return null;
  const courierNum = rawCourier.length === 8 ? `965${rawCourier}` : rawCourier;
  const msg =
    `📦 طلب توصيل جديد (${o.orderNumber})\n` +
    `👤 العميل: ${o.name || '-'}\n` +
    `📱 الهاتف: ${o.phone || '-'}${o.altPhone && o.altPhone !== o.phone ? `\n📞 بديل: ${o.altPhone}` : ''}\n` +
    `📍 العنوان: ${[o.governorate, o.address].filter(Boolean).join('، ') || '-'}\n` +
    `🛏️ الكمية: ${o.qty} وسادة\n` +
    `💰 التحصيل عند الاستلام: ${o.total} د.ك`;
  return `https://wa.me/${courierNum}?text=${encodeURIComponent(msg)}`;
}

function renderTable() {
  const tbody = document.getElementById('orders-tbody');
  const emptyState = document.getElementById('empty-state');
  const list = getFilteredOrders();

  if (!list.length) {
    tbody.innerHTML = '';
    emptyState.hidden = false;
    return;
  }

  emptyState.hidden = true;
  tbody.innerHTML = list.map((o) => {
    const isCompleted = o.status === 'completed';
    const badge = isCompleted
      ? '<span class="badge badge-completed caption-3">مكتمل</span>'
      : '<span class="badge badge-incomplete caption-3">غير مكتمل</span>';

    const cleanPhone = (o.phone || '').replace(/\D/g, '');
    const clientWa = cleanPhone.length === 8 ? `https://wa.me/965${cleanPhone}` : null;
    const courierWa = buildCourierWaUrl(o);

    const dateStr = new Date(o.completedAt || o.updatedAt).toLocaleString('ar-KW', {
      month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    });

    const fulfillmentSelect = isCompleted
      ? `<select class="input caption-4" style="min-height:32px; padding:4px 8px; width:110px;" data-id="${escapeHtml(o.id)}">
          ${['جديد', 'تم التأكيد', 'تم التوصيل', 'ملغي'].map((opt) => `<option value="${opt}" ${o.fulfillmentStatus === opt ? 'selected' : ''}>${opt}</option>`).join('')}
         </select>`
      : '<span class="caption-4" style="color:var(--ink-muted);">متروك</span>';

    return `
      <tr>
        <td class="num-tabular body-4">${escapeHtml(o.orderNumber || '-')}</td>
        <td><span class="caption-3" style="background:var(--surface-muted); padding:3px 8px; border-radius:999px;">${escapeHtml(o.landing || 'default')}</span></td>
        <td>${badge}</td>
        <td class="body-4">${escapeHtml(o.name || 'بدون اسم')}</td>
        <td class="num-tabular" dir="ltr">
          ${escapeHtml(o.phone || '-')}
          ${o.altPhone && o.altPhone !== o.phone ? `<div class="caption-4" style="color:var(--ink-muted);">بديل: ${escapeHtml(o.altPhone)}</div>` : ''}
        </td>
        <td>${escapeHtml([o.governorate, o.address].filter(Boolean).join('، ') || '-')}</td>
        <td class="num-tabular">${escapeHtml(o.qty)} • <strong>${escapeHtml(o.total)} د.ك</strong></td>
        <td>${fulfillmentSelect}</td>
        <td class="caption-4" style="color:var(--ink-muted);">${escapeHtml(dateStr)}</td>
        <td>
          <div class="action-row">
            ${courierWa ? `<a href="${courierWa}" target="_blank" rel="noopener" class="icon-btn icon-btn-green" title="إرسال الطلب للمندوب"><i class="ph ph-paper-plane-tilt"></i> للمندوب</a>` : `<button type="button" class="icon-btn no-courier-btn" title="أضف رقم المندوب بالأعلى"><i class="ph ph-paper-plane-tilt"></i> للمندوب</button>`}
            ${clientWa ? `<a href="${clientWa}" target="_blank" rel="noopener" class="icon-btn" title="واتساب العميل"><i class="ph ph-whatsapp-logo"></i></a>` : ''}
            <button type="button" class="icon-btn delete-btn" data-id="${escapeHtml(o.id)}" title="حذف"><i class="ph ph-trash"></i></button>
          </div>
        </td>
      </tr>
    `;
  }).join('');

  tbody.querySelectorAll('.no-courier-btn').forEach((b) => {
    b.addEventListener('click', () => {
      showToast('أدخل رقم واتساب المندوب في الأعلى واحفظه أولاً', true);
      document.getElementById('quick-courier-phone')?.focus();
    });
  });

  tbody.querySelectorAll('select[data-id]').forEach((sel) => {
    sel.addEventListener('change', async () => {
      await fetch(`/api/orders/${encodeURIComponent(sel.dataset.id)}`, {
        method: 'PATCH',
        headers: authHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ fulfillmentStatus: sel.value }),
      });
      loadOrders();
    });
  });

  tbody.querySelectorAll('.delete-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await fetch(`/api/orders/${encodeURIComponent(btn.dataset.id)}`, { method: 'DELETE', headers: authHeaders() });
      loadOrders();
    });
  });
}

function exportCsv() {
  const headers = ['المرجع', 'اللاندنج', 'الحالة', 'الاسم', 'الهاتف', 'بديل', 'العنوان', 'الكمية', 'الإجمالي', 'التنفيذ', 'الوقت'];
  const rows = getFilteredOrders().map((o) => [
    o.orderNumber, o.landing || 'default', o.status === 'completed' ? 'مكتمل' : 'غير مكتمل',
    o.name, o.phone, o.altPhone || '', [o.governorate, o.address].filter(Boolean).join('، '),
    o.qty, o.total, o.fulfillmentStatus, o.completedAt || o.updatedAt,
  ]);
  const csv = '\uFEFF' + [headers, ...rows].map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  a.download = `q8dreams-orders-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}
