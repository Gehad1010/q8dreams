const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const ROOT_DIR = __dirname;
const DATA_DIR = path.join(ROOT_DIR, 'data');
const DATA_FILE = path.join(DATA_DIR, 'orders.json');
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json');
const LANDINGS_FILE = path.join(DATA_DIR, 'landings.json');
const CONFIG_FILE = path.join(ROOT_DIR, 'config.json');

const adminTokens = new Set();
const incompleteTimers = new Map();

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.mp4': 'video/mp4',
  '.mov': 'video/quicktime',
  '.ico': 'image/x-icon',
};

const DEFAULT_BUNDLES = [
  { qty: '1', label: 'وسادة واحدة', badge: '', price: '18.00', oldPrice: '24.00' },
  { qty: '2', label: 'وسادتان', badge: 'الأكثر طلباً', price: '32.40', oldPrice: '36.00' },
  { qty: '3', label: '3 وسادات', badge: 'خصم 15%', price: '45.90', oldPrice: '54.00' },
  { qty: '4', label: '4 وسادات', badge: 'وفّر 20 د.ك', price: '52.00', oldPrice: '72.00' },
];

const DEFAULT_LANDINGS = [
  {
    slug: 'lp-pain',
    title: 'آلام الرقبة والمكاتب',
    template: 'lp-pain.html',
    published: true,
    builtIn: true,
    bundles: JSON.parse(JSON.stringify(DEFAULT_BUNDLES)),
  },
  {
    slug: 'lp-sleep',
    title: 'النوم العميق',
    template: 'lp-sleep.html',
    published: true,
    builtIn: true,
    bundles: JSON.parse(JSON.stringify(DEFAULT_BUNDLES)),
  },
  {
    slug: 'lp-gift',
    title: 'العائلة والهدية',
    template: 'lp-gift.html',
    published: true,
    builtIn: true,
    bundles: JSON.parse(JSON.stringify(DEFAULT_BUNDLES)),
  },
];

const DEFAULT_SETTINGS = {
  adminUsername: process.env.ADMIN_USERNAME || 'admin',
  adminPassword: process.env.ADMIN_PASSWORD || 'q8dreams2026',
  courierPhone: '',
  telegramBotToken: process.env.TELEGRAM_BOT_TOKEN || '',
  telegramChatId: process.env.TELEGRAM_CHAT_ID || '',
  incompleteNotifyDelaySeconds: 120,
  pixels: {
    tiktokPixelId: '',
    clarityId: '',
    ga4MeasurementId: '',
  },
  scripts: {
    headCode: '',
    bodyStartCode: '',
    footerCode: '',
  },
  legal: {
    privacy: {
      title: 'سياسة الخصوصية',
      body: `نحترم في متجر Q8Dreams خصوصية بياناتك الشخصية بالكامل.\n\n1. البيانات التي نجمعها: نجمع فقط الاسم ورقم الهاتف وعنوان التوصيل داخل دولة الكويت لغرض تنفيذ طلبك وتوصيله عبر المندوب.\n2. استخدام البيانات: تُستخدم بياناتك حصرياً لتأكيد الطلب، التنسيق للتوصيل خلال 24 ساعة، وخدمة ما بعد البيع.\n3. مشاركة البيانات: لا نبيع أو نؤجر بياناتك لأي طرف ثالث، وتُشارك فقط مع مندوب التوصيل المختص بتسليم طلبك.\n4. ملفات تعريف الارتباط وأدوات القياس: نستخدم أدوات قياس وتحليل قياسية لتحسين تجربة الموقع وجودة الإعلانات.`,
    },
    terms: {
      title: 'شروط الاستخدام',
      body: `باستخدامك لموقع Q8Dreams وإتمام الطلب، فإنك توافق على الشروط التالية:\n\n1. الطلبات متاحة حالياً للتوصيل داخل دولة الكويت فقط.\n2. جميع الأسعار معروضة بالدينار الكويتي (د.ك) وتشمل التوصيل المجاني لجميع الباقات.\n3. الدفع يتم نقداً عند الاستلام بعد فحص المنتج مع المندوب.\n4. يلتزم العميل بتقديم رقم هاتف وعنوان صحيحين لضمان سرعة التوصيل خلال 24 ساعة.`,
    },
    refund: {
      title: 'سياسة الاستبدال والاسترجاع',
      body: `نحرص في Q8Dreams على رضاك التام عن جودة الوسادة قبل الدفع وبعده:\n\n1. الفحص قبل الدفع: يحق لك فتح العبوة وفحص الوسادة والتأكد من خامتها ومقاسها مع المندوب قبل دفع أي مبلغ، وفي حال عدم مناسبتها يمكنك رفض الاستلام مجاناً دون أي رسوم.\n2. الاسترجاع بعد الاستخدام: نظراً لكون الوسادة من منتجات الاستخدام الشخصي والطبي المباشر، لا يمكن إرجاعها بعد فتحها واستلامها حفاظاً على الصحة العامة.\n3. ضمان العيوب المصنعية: في حال وجود أي عيب مصنعي، نوفر استبدالاً مجانياً وفورياً دون أي تكلفة إضافية.`,
    },
    contact: {
      title: 'اتصل بنا',
      body: `يسعدنا تواصلك معنا في أي وقت لمتابعة طلباتك أو الاستفسار عن وسادة الفراشة الطبية:\n\n• المتجر: Q8Dreams — دولة الكويت\n• ساعات العمل والتوصيل: يومياً من 9 صباحاً حتى 10 مساءً\n• التوصيل: خلال 24 ساعة داخل جميع مناطق الكويت\n• الدعم والاستفسارات: يمكنك الرد على رسالة تأكيد المندوب أو التواصل عبر صفحة الطلب وسنعاود الاتصال بك فوراً.`,
    },
  },
};

function ensureDataFiles() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]', 'utf8');
  if (!fs.existsSync(LANDINGS_FILE)) {
    fs.writeFileSync(LANDINGS_FILE, JSON.stringify(DEFAULT_LANDINGS, null, 2), 'utf8');
  }
  if (!fs.existsSync(SETTINGS_FILE)) {
    const initial = JSON.parse(JSON.stringify(DEFAULT_SETTINGS));
    try {
      if (fs.existsSync(CONFIG_FILE)) {
        const legacy = JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8'));
        if (legacy.telegramBotToken) initial.telegramBotToken = legacy.telegramBotToken;
        if (legacy.telegramChatId) initial.telegramChatId = legacy.telegramChatId;
        if (legacy.incompleteNotifyDelaySeconds) {
          initial.incompleteNotifyDelaySeconds = legacy.incompleteNotifyDelaySeconds;
        }
      }
    } catch {}
    fs.writeFileSync(SETTINGS_FILE, JSON.stringify(initial, null, 2), 'utf8');
  }
}

function readJson(filePath, fallback) {
  ensureDataFiles();
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJson(filePath, data) {
  ensureDataFiles();
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function getSettings() {
  const saved = readJson(SETTINGS_FILE, {});
  return {
    ...DEFAULT_SETTINGS,
    ...saved,
    pixels: { ...DEFAULT_SETTINGS.pixels, ...(saved.pixels || {}) },
    scripts: { ...DEFAULT_SETTINGS.scripts, ...(saved.scripts || {}) },
    legal: { ...DEFAULT_SETTINGS.legal, ...(saved.legal || {}) },
  };
}

function readOrders() {
  return readJson(DATA_FILE, []);
}

function writeOrders(orders) {
  writeJson(DATA_FILE, orders);
}

function readLandings() {
  return readJson(LANDINGS_FILE, DEFAULT_LANDINGS);
}

function writeLandings(landings) {
  writeJson(LANDINGS_FILE, landings);
}

async function sendTelegramNotification(order) {
  const cfg = getSettings();
  if (!cfg.telegramBotToken || !cfg.telegramChatId) return;

  const isCompleted = order.status === 'completed';
  const cleanPhone = String(order.phone || '').replace(/\D/g, '');
  const waLine = cleanPhone.length === 8 ? `\n💬 واتساب مباشر: https://wa.me/965${cleanPhone}` : '';
  const altPhoneLine = order.altPhone && order.altPhone !== order.phone ? `\n📞 رقم بديل: ${order.altPhone}` : '';

  const text = isCompleted
    ? `✅ طلب جديد مكتمل (${order.orderNumber})\n` +
      `🏷️ اللاندنج: ${order.landing || 'default'}${order.utmSource ? ` (${order.utmSource})` : ''}\n` +
      `👤 الاسم: ${order.name || '-'}\n` +
      `📱 الهاتف: ${order.phone || '-'}${altPhoneLine}\n` +
      `📍 العنوان: ${[order.governorate, order.address].filter(Boolean).join('، ') || '-'}\n` +
      `🛏️ الكمية: ${order.qty} وسادة\n` +
      `💰 الإجمالي: ${order.total} د.ك (الدفع عند الاستلام)${waLine}`
    : `⏳ عميل أدخل بياناته ولم يضغط طلب (${order.orderNumber})\n` +
      `🏷️ اللاندنج: ${order.landing || 'default'}\n` +
      `👤 الاسم: ${order.name || 'لم يُكتب'}\n` +
      `📱 الهاتف: ${order.phone || 'لم يُكتب'}\n` +
      `📍 العنوان: ${[order.governorate, order.address].filter(Boolean).join('، ') || 'غير مكتمل'}\n` +
      `🛏️ الباقة المختارة: ${order.qty} وسادة (${order.total} د.ك)${waLine}`;

  try {
    await fetch(`https://api.telegram.org/bot${cfg.telegramBotToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: cfg.telegramChatId,
        text,
        disable_web_page_preview: true,
      }),
    });
  } catch (err) {
    console.error('Telegram notification error:', err.message);
  }
}

function scheduleIncompleteNotification(orderId, sessionId) {
  const cfg = getSettings();
  const delayMs = (Number(cfg.incompleteNotifyDelaySeconds) || 120) * 1000;
  if (incompleteTimers.has(sessionId)) clearTimeout(incompleteTimers.get(sessionId));

  const timer = setTimeout(() => {
    incompleteTimers.delete(sessionId);
    const orders = readOrders();
    const order = orders.find((o) => o.id === orderId);
    if (!order || order.status !== 'incomplete' || order.notifiedIncomplete) return;
    if (!order.phone && !order.name) return;

    order.notifiedIncomplete = true;
    writeOrders(orders);
    sendTelegramNotification(order);
  }, delayMs);

  incompleteTimers.set(sessionId, timer);
}

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 2e6) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function nextOrderNumber(orders) {
  const completedCount = orders.filter((o) => o.status === 'completed').length;
  return `Q8-${1001 + completedCount}`;
}

function isAuthorizedAdmin(req) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  return Boolean(token && adminTokens.has(token));
}

async function handleApi(req, res, urlObj) {
  const pathname = urlObj.pathname;

  // POST /api/admin/login
  if (req.method === 'POST' && pathname === '/api/admin/login') {
    try {
      const data = await parseBody(req);
      const settings = getSettings();
      if (data.username === settings.adminUsername && data.password === settings.adminPassword) {
        const token = crypto.randomBytes(24).toString('hex');
        adminTokens.add(token);
        return sendJson(res, 200, { token, username: settings.adminUsername });
      }
      return sendJson(res, 401, { error: 'بيانات الدخول غير صحيحة' });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body' });
    }
  }

  // GET /api/admin/settings
  if (req.method === 'GET' && pathname === '/api/admin/settings') {
    if (!isAuthorizedAdmin(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    return sendJson(res, 200, { settings: getSettings() });
  }

  // PUT /api/admin/settings
  if (req.method === 'PUT' && pathname === '/api/admin/settings') {
    if (!isAuthorizedAdmin(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const body = await parseBody(req);
      const current = getSettings();
      const updated = {
        ...current,
        adminUsername: body.adminUsername ? String(body.adminUsername).trim() : current.adminUsername,
        adminPassword: body.adminPassword ? String(body.adminPassword) : current.adminPassword,
        courierPhone: body.courierPhone !== undefined ? String(body.courierPhone).trim() : current.courierPhone,
        telegramBotToken: body.telegramBotToken !== undefined ? String(body.telegramBotToken).trim() : current.telegramBotToken,
        telegramChatId: body.telegramChatId !== undefined ? String(body.telegramChatId).trim() : current.telegramChatId,
        incompleteNotifyDelaySeconds: body.incompleteNotifyDelaySeconds !== undefined
          ? Number(body.incompleteNotifyDelaySeconds) || 120
          : current.incompleteNotifyDelaySeconds,
        pixels: body.pixels ? { ...current.pixels, ...body.pixels } : current.pixels,
        scripts: body.scripts ? { ...current.scripts, ...body.scripts } : current.scripts,
        legal: body.legal ? { ...current.legal, ...body.legal } : current.legal,
      };
      writeJson(SETTINGS_FILE, updated);
      return sendJson(res, 200, { settings: updated });
    } catch {
      return sendJson(res, 400, { error: 'Invalid settings payload' });
    }
  }

  // GET /api/admin/landings
  if (req.method === 'GET' && pathname === '/api/admin/landings') {
    if (!isAuthorizedAdmin(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    return sendJson(res, 200, { landings: readLandings() });
  }

  // POST /api/admin/landings (create/clone landing page)
  if (req.method === 'POST' && pathname === '/api/admin/landings') {
    if (!isAuthorizedAdmin(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const body = await parseBody(req);
      const slug = String(body.slug || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '-');
      if (!slug) return sendJson(res, 400, { error: 'الرابط (slug) مطلوب بالإنجليزية' });

      const landings = readLandings();
      if (landings.some((l) => l.slug === slug)) {
        return sendJson(res, 409, { error: 'هذا الرابط مستخدم بالفعل، اختر اسماً آخر' });
      }

      const newLanding = {
        slug,
        title: String(body.title || slug).trim(),
        template: ['lp-pain.html', 'lp-sleep.html', 'lp-gift.html'].includes(body.template)
          ? body.template
          : 'lp-gift.html',
        published: body.published !== false,
        builtIn: false,
        bundles: Array.isArray(body.bundles) && body.bundles.length === 4
          ? body.bundles
          : JSON.parse(JSON.stringify(DEFAULT_BUNDLES)),
      };
      landings.push(newLanding);
      writeLandings(landings);
      return sendJson(res, 201, { landing: newLanding });
    } catch {
      return sendJson(res, 400, { error: 'Invalid landing payload' });
    }
  }

  // PUT /api/admin/landings/:slug
  if (req.method === 'PUT' && pathname.startsWith('/api/admin/landings/')) {
    if (!isAuthorizedAdmin(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const slug = decodeURIComponent(pathname.replace('/api/admin/landings/', ''));
      const body = await parseBody(req);
      const landings = readLandings();
      const target = landings.find((l) => l.slug === slug);
      if (!target) return sendJson(res, 404, { error: 'Landing not found' });

      if (body.title !== undefined) target.title = String(body.title).trim();
      if (body.published !== undefined) target.published = Boolean(body.published);
      if (Array.isArray(body.bundles) && body.bundles.length === 4) target.bundles = body.bundles;

      writeLandings(landings);
      return sendJson(res, 200, { landing: target });
    } catch {
      return sendJson(res, 400, { error: 'Invalid update payload' });
    }
  }

  // DELETE /api/admin/landings/:slug
  if (req.method === 'DELETE' && pathname.startsWith('/api/admin/landings/')) {
    if (!isAuthorizedAdmin(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    const slug = decodeURIComponent(pathname.replace('/api/admin/landings/', ''));
    const landings = readLandings();
    const target = landings.find((l) => l.slug === slug);
    if (!target) return sendJson(res, 404, { error: 'Landing not found' });
    if (target.builtIn) return sendJson(res, 400, { error: 'لا يمكن حذف الصفحات الأساسية' });

    writeLandings(landings.filter((l) => l.slug !== slug));
    return sendJson(res, 200, { ok: true });
  }

  // GET /api/orders (Admin only)
  if (req.method === 'GET' && pathname === '/api/orders') {
    if (!isAuthorizedAdmin(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    const orders = readOrders().sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    return sendJson(res, 200, { orders });
  }

  // GET /api/orders/:id (Thank-you page lookup by UUID)
  if (req.method === 'GET' && pathname.startsWith('/api/orders/')) {
    const id = decodeURIComponent(pathname.replace('/api/orders/', ''));
    const order = readOrders().find((o) => o.id === id);
    if (!order) return sendJson(res, 404, { error: 'Order not found' });
    return sendJson(res, 200, { order });
  }

  // POST /api/orders
  if (req.method === 'POST' && pathname === '/api/orders') {
    try {
      const data = await parseBody(req);
      const orders = readOrders();
      const now = new Date().toISOString();
      const sessionId = String(data.sessionId || '').trim() || crypto.randomUUID();
      const incomingStatus = data.status === 'completed' ? 'completed' : 'incomplete';

      let existing = orders.find((o) => o.sessionId === sessionId && o.status === 'incomplete');
      if (!existing && incomingStatus === 'completed' && data.orderId) {
        existing = orders.find((o) => o.id === data.orderId);
      }

      if (existing) {
        existing.landing = data.landing ?? existing.landing;
        existing.product = data.product ?? existing.product;
        existing.utmSource = data.utmSource ?? existing.utmSource;
        existing.name = data.name ?? existing.name;
        existing.phone = data.phone ?? existing.phone;
        existing.altPhone = data.altPhone ?? existing.altPhone;
        existing.governorate = data.governorate ?? existing.governorate;
        existing.address = data.address ?? existing.address;
        existing.qty = data.qty ?? existing.qty;
        existing.total = data.total ?? existing.total;
        existing.updatedAt = now;

        if (incomingStatus === 'completed' && existing.status !== 'completed') {
          existing.status = 'completed';
          existing.orderNumber = nextOrderNumber(orders);
          existing.fulfillmentStatus = 'جديد';
          existing.completedAt = now;
          if (incompleteTimers.has(sessionId)) {
            clearTimeout(incompleteTimers.get(sessionId));
            incompleteTimers.delete(sessionId);
          }
          writeOrders(orders);
          sendTelegramNotification(existing);
          return sendJson(res, 200, { order: existing });
        }

        writeOrders(orders);
        if (existing.status === 'incomplete') scheduleIncompleteNotification(existing.id, sessionId);
        return sendJson(res, 200, { order: existing });
      }

      const newOrder = {
        id: crypto.randomUUID(),
        sessionId,
        landing: String(data.landing || 'default').trim(),
        product: String(data.product || 'وسادة الفراشة الطبية').trim(),
        utmSource: String(data.utmSource || '').trim(),
        orderNumber:
          incomingStatus === 'completed'
            ? nextOrderNumber(orders)
            : `LEAD-${String(orders.length + 1).padStart(4, '0')}`,
        name: String(data.name || '').trim(),
        phone: String(data.phone || '').trim(),
        altPhone: String(data.altPhone || '').trim(),
        governorate: String(data.governorate || '').trim(),
        address: String(data.address || '').trim(),
        qty: String(data.qty || '1'),
        total: String(data.total || '18.00'),
        status: incomingStatus,
        fulfillmentStatus: incomingStatus === 'completed' ? 'جديد' : 'لم يكتمل',
        createdAt: now,
        updatedAt: now,
        completedAt: incomingStatus === 'completed' ? now : null,
      };

      orders.push(newOrder);
      writeOrders(orders);
      if (newOrder.status === 'completed') {
        if (incompleteTimers.has(sessionId)) {
          clearTimeout(incompleteTimers.get(sessionId));
          incompleteTimers.delete(sessionId);
        }
        sendTelegramNotification(newOrder);
      } else {
        scheduleIncompleteNotification(newOrder.id, sessionId);
      }
      return sendJson(res, 201, { order: newOrder });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body' });
    }
  }

  // PATCH /api/orders/:id (Admin only)
  if (req.method === 'PATCH' && pathname.startsWith('/api/orders/')) {
    if (!isAuthorizedAdmin(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    try {
      const id = decodeURIComponent(pathname.replace('/api/orders/', ''));
      const data = await parseBody(req);
      const orders = readOrders();
      const order = orders.find((o) => o.id === id);
      if (!order) return sendJson(res, 404, { error: 'Order not found' });

      if (data.fulfillmentStatus) order.fulfillmentStatus = String(data.fulfillmentStatus);
      order.updatedAt = new Date().toISOString();
      writeOrders(orders);
      return sendJson(res, 200, { order });
    } catch {
      return sendJson(res, 400, { error: 'Invalid request body' });
    }
  }

  // DELETE /api/orders/:id (Admin only)
  if (req.method === 'DELETE' && pathname.startsWith('/api/orders/')) {
    if (!isAuthorizedAdmin(req)) return sendJson(res, 401, { error: 'Unauthorized' });
    const id = decodeURIComponent(pathname.replace('/api/orders/', ''));
    const orders = readOrders();
    const filtered = orders.filter((o) => o.id !== id);
    if (filtered.length === orders.length) return sendJson(res, 404, { error: 'Order not found' });
    writeOrders(filtered);
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 404, { error: 'API route not found' });
}

function renderDynamicLanding(res, landing, urlObj) {
  const templatePath = path.join(ROOT_DIR, landing.template);
  if (!fs.existsSync(templatePath)) {
    res.writeHead(404);
    return res.end('Template not found');
  }

  if (!landing.published && urlObj.searchParams.get('preview') !== '1') {
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end('<h2 style="font-family:sans-serif;text-align:center;margin-top:60px;">هذه الصفحة غير منشورة حالياً</h2>');
  }

  const settings = getSettings();
  let html = fs.readFileSync(templatePath, 'utf8');

  // Normalize relative paths so /p/<slug> works identically to /<file>.html
  html = html
    .replace(/href="\.\/(assets|lp-base\.css|styles\.css)/g, 'href="/$1')
    .replace(/src="\.\/(assets|tracking-config\.js|store-module\.js)/g, 'src="/$1')
    .replace(/data-src="\.\/(assets)/g, 'data-src="/$1')
    .replace(/poster="\.\/(assets)/g, 'poster="/$1')
    .replace(/data-landing="[^"]*"/, `data-landing="${landing.slug}"`);

  const injectHead = `
  <script>
    window.Q8_TRACKING_CONFIG = ${JSON.stringify(settings.pixels || {})};
    window.Q8_LANDING_DATA = ${JSON.stringify({ slug: landing.slug, title: landing.title, bundles: landing.bundles })};
  </script>
  ${settings.scripts.headCode || ''}
  </head>`;

  html = html.replace('</head>', injectHead);

  if (settings.scripts.bodyStartCode) {
    html = html.replace(/<body([^>]*)>/, `<body$1>\n${settings.scripts.bodyStartCode}`);
  }
  if (settings.scripts.footerCode) {
    html = html.replace('</body>', `${settings.scripts.footerCode}\n</body>`);
  }

  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

function renderLegalPage(res, key) {
  const settings = getSettings();
  const page = settings.legal[key];
  const tplPath = path.join(ROOT_DIR, 'legal.html');
  if (!page || !fs.existsSync(tplPath)) {
    res.writeHead(404);
    return res.end('Legal page not found');
  }

  let html = fs.readFileSync(tplPath, 'utf8');
  const safeTitle = String(page.title || '').replace(/</g, '&lt;');
  const safeBody = String(page.body || '').replace(/</g, '&lt;');

  html = html
    .replace('<title>معلومات قانونية | Q8Dreams</title>', `<title>${safeTitle} | Q8Dreams</title>`)
    .replace('<h1 id="legal-title" class="heading-3">...</h1>', `<h1 id="legal-title" class="heading-3">${safeTitle}</h1>`)
    .replace('<div id="legal-body" class="body-3" style="color: var(--ink-secondary); white-space: pre-line; line-height: 1.9;"></div>',
      `<div id="legal-body" class="body-3" style="color: var(--ink-secondary); white-space: pre-line; line-height: 1.9;">${safeBody}</div>`);

  if (settings.scripts.headCode) html = html.replace('</head>', `${settings.scripts.headCode}\n</head>`);
  if (settings.scripts.footerCode) html = html.replace('</body>', `${settings.scripts.footerCode}\n</body>`);

  res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

function serveStatic(req, res, urlObj) {
  let reqPath = decodeURIComponent(urlObj.pathname);
  if (reqPath === '/') reqPath = '/index.html';

  // Dynamic Legal Pages: /legal/privacy, /legal/terms, /legal/refund, /legal/contact
  if (reqPath.startsWith('/legal/')) {
    const key = reqPath.replace('/legal/', '').replace(/\.html$/, '');
    return renderLegalPage(res, key);
  }

  // Dynamic Cloned Landings: /p/<slug>
  if (reqPath.startsWith('/p/')) {
    const slug = reqPath.replace('/p/', '').replace(/\/$/, '');
    const landing = readLandings().find((l) => l.slug === slug);
    if (!landing) {
      res.writeHead(404);
      return res.end('Landing page not found');
    }
    return renderDynamicLanding(res, landing, urlObj);
  }

  // Built-in Landings with dynamic settings & prices: /lp-pain.html, /lp-sleep.html, /lp-gift.html
  const baseName = reqPath.replace(/^\//, '');
  if (['lp-pain.html', 'lp-sleep.html', 'lp-gift.html'].includes(baseName)) {
    const slug = baseName.replace('.html', '');
    const landing = readLandings().find((l) => l.slug === slug);
    if (landing) return renderDynamicLanding(res, landing, urlObj);
  }

  const filePath = path.normalize(path.join(ROOT_DIR, reqPath));
  if (!filePath.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  // Never expose data/* or config.json directly
  if (filePath.startsWith(DATA_DIR) || filePath === CONFIG_FILE) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('404 Not Found');
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const range = req.headers.range;

    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stats.size - 1;
      const chunkSize = end - start + 1;

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stats.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': contentType,
      });
      fs.createReadStream(filePath, { start, end }).pipe(res);
    } else {
      res.writeHead(200, {
        'Content-Length': stats.size,
        'Content-Type': contentType,
      });
      fs.createReadStream(filePath).pipe(res);
    }
  });
}

const server = http.createServer((req, res) => {
  const urlObj = new URL(req.url, `http://${req.headers.host}`);
  if (urlObj.pathname.startsWith('/api/')) {
    return handleApi(req, res, urlObj);
  }
  return serveStatic(req, res, urlObj);
});

server.listen(PORT, () => {
  ensureDataFiles();
  console.log(`Q8Dreams standalone store running at http://localhost:${PORT}`);
});
