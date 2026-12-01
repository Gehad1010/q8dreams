/* ==========================================================================
   Q8Dreams Reusable Store & Tracking Module (store-module.js)
   اربط هذا الملف مع tracking-config.js في أي صفحة هبوط HTML لأي منتج جديد
   ========================================================================== */

(function () {
  const pageConfig = window.Q8_PAGE_META || {};
  const landingName = pageConfig.landing || document.body.dataset.landing || 'default';
  const productName = pageConfig.product || document.body.dataset.product || 'وسادة الفراشة الطبية';

  document.addEventListener('DOMContentLoaded', () => {
    applyDynamicBundles();
    initTrackingPixels();
    initGallery();
    initOrderScrollAndSticky();
    initOrderForm();
    initFaq();
    initReveals();
    initTaglineReveal();
  });

  function applyDynamicBundles() {
    const landingData = window.Q8_LANDING_DATA;
    if (!landingData || !Array.isArray(landingData.bundles)) return;
    const opts = document.querySelectorAll('.bundle-opt');
    if (!opts.length) return;

    landingData.bundles.forEach((b, idx) => {
      const btn = opts[idx];
      if (!btn) return;
      btn.dataset.qty = b.qty;
      btn.dataset.price = b.price;
      btn.dataset.old = b.oldPrice;

      const labelEl = btn.querySelector('.bundle-top-row strong');
      if (labelEl && b.label) labelEl.textContent = b.label;
      const priceEl = btn.querySelector('.bundle-price-row .h4');
      if (priceEl) priceEl.textContent = `${b.price} د.ك`;
      const oldEl = btn.querySelector('.bundle-old');
      if (oldEl) oldEl.textContent = b.oldPrice;

      const tagEl = btn.querySelector('.bundle-tag');
      if (tagEl && b.badge) tagEl.textContent = b.badge;
    });

    const first = landingData.bundles[0];
    if (first) {
      const dp = document.getElementById('display-price');
      const doEl = document.getElementById('display-old');
      const ot = document.getElementById('order-total');
      const sp = document.getElementById('sticky-price');
      if (dp) dp.textContent = `${first.price} د.ك`;
      if (doEl) doEl.textContent = `${first.oldPrice} د.ك`;
      if (ot) ot.textContent = `${first.price} د.ك`;
      if (sp) sp.textContent = `${first.price} د.ك`;
    }
  }

  function initOrderScrollAndSticky() {
    const priceBar = document.querySelector('.price-bar');
    const orderForm = document.getElementById('order-form');
    const target = priceBar || orderForm;
    const navWrap = document.querySelector('.nav-wrap');
    const stickyBar = document.querySelector('.sticky-mobile-cta');

    if (target) {
      document.querySelectorAll('a[href="#order-form"]').forEach((link) => {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          const navOffset = navWrap ? navWrap.getBoundingClientRect().height + 14 : 68;
          const top = target.getBoundingClientRect().top + window.scrollY - navOffset;
          window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
        });
      });
    }

    if (stickyBar && orderForm && 'IntersectionObserver' in window) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            stickyBar.classList.toggle('is-hidden', entry.isIntersecting);
          });
        },
        { threshold: 0.2 }
      );
      obs.observe(orderForm);
    }
  }

  /* ------------------------------------------------------------------------
     1. Pixels Loader & Event Dispatcher (TikTok + Clarity + GA4)
     ------------------------------------------------------------------------ */
  function initTrackingPixels() {
    const cfg = window.Q8_TRACKING_CONFIG || {};

    // TikTok Pixel
    if (cfg.tiktokPixelId) {
      !(function (w, d, t) {
        w.TiktokAnalyticsObject = t;
        const ttq = (w[t] = w[t] || []);
        ttq.methods = ['page', 'track', 'identify', 'instances', 'debug', 'on', 'off', 'once', 'ready', 'alias', 'group', 'enableCookie', 'disableCookie'];
        ttq.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))); }; };
        for (let i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
        ttq.load = function (e) {
          const s = d.createElement('script');
          s.async = true;
          s.src = `https://analytics.tiktok.com/i18n/pixel/events.js?sdkid=${e}&lib=${t}`;
          d.head.appendChild(s);
        };
        ttq.load(cfg.tiktokPixelId);
        ttq.page();
        ttq.track('ViewContent', { content_name: productName, content_category: landingName });
      })(window, document, 'ttq');
    }

    // Microsoft Clarity
    if (cfg.clarityId) {
      (function (c, l, a, r, i, t, y) {
        c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
        t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
        y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
      })(window, document, 'clarity', 'script', cfg.clarityId);
    }

    // Google Analytics 4
    if (cfg.ga4MeasurementId) {
      const s = document.createElement('script');
      s.async = true;
      s.src = `https://www.googletagmanager.com/gtag/js?id=${cfg.ga4MeasurementId}`;
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag('js', new Date());
      window.gtag('config', cfg.ga4MeasurementId, { page_title: `${productName} - ${landingName}` });
    }
  }

  function trackEvent(eventName, valueKwd, qty) {
    try {
      if (window.ttq) {
        if (eventName === 'begin_checkout') {
          window.ttq.track('InitiateCheckout', { content_name: productName, value: Number(valueKwd), currency: 'KWD' });
        } else if (eventName === 'purchase') {
          window.ttq.track('CompletePayment', { content_name: productName, quantity: Number(qty), value: Number(valueKwd), currency: 'KWD' });
        }
      }
      if (window.gtag) {
        window.gtag('event', eventName, {
          currency: 'KWD',
          value: Number(valueKwd),
          items: [{ item_name: productName, item_category: landingName, quantity: Number(qty) }],
        });
      }
    } catch {}
  }

  /* ------------------------------------------------------------------------
     2. Gallery Switcher + Arrows + Touch Swipe + Fullscreen Zoom Lightbox
     ------------------------------------------------------------------------ */
  function initGallery() {
    const thumbs = Array.from(document.querySelectorAll('.thumb-btn'));
    const img = document.getElementById('stage-img');
    const video = document.getElementById('stage-video');
    const stage = document.querySelector('.gallery-stage');
    const prevBtn = document.querySelector('.gallery-arrow-prev');
    const nextBtn = document.querySelector('.gallery-arrow-next');
    const zoomHint = document.querySelector('.gallery-zoom-hint');
    if (!thumbs.length || !img) return;

    let currentIdx = Math.max(0, thumbs.findIndex((t) => t.classList.contains('is-active')));

    const selectSlide = (idx) => {
      currentIdx = (idx + thumbs.length) % thumbs.length;
      const btn = thumbs[currentIdx];
      thumbs.forEach((t) => t.classList.remove('is-active'));
      btn.classList.add('is-active');

      if (btn.dataset.type === 'video' && video) {
        img.hidden = true;
        if (zoomHint) zoomHint.hidden = true;
        video.hidden = false;
        const srcEl = video.querySelector('source');
        if (srcEl && srcEl.getAttribute('src') !== btn.dataset.src) {
          srcEl.setAttribute('src', btn.dataset.src);
          video.load();
        }
        video.play().catch(() => {});
      } else {
        if (video) { video.pause(); video.hidden = true; }
        img.hidden = false;
        if (zoomHint) zoomHint.hidden = false;
        img.src = btn.dataset.src;
      }
    };

    thumbs.forEach((btn, i) => {
      btn.addEventListener('click', () => selectSlide(i));
    });

    prevBtn?.addEventListener('click', (e) => { e.stopPropagation(); selectSlide(currentIdx - 1); });
    nextBtn?.addEventListener('click', (e) => { e.stopPropagation(); selectSlide(currentIdx + 1); });

    // Horizontal swipe on mobile
    if (stage) {
      let startX = 0;
      stage.addEventListener('touchstart', (e) => { startX = e.changedTouches[0].clientX; }, { passive: true });
      stage.addEventListener('touchend', (e) => {
        const diff = e.changedTouches[0].clientX - startX;
        if (Math.abs(diff) > 40) {
          selectSlide(diff > 0 ? currentIdx - 1 : currentIdx + 1);
        }
      }, { passive: true });
    }

    // Fullscreen Lightbox Modal for natural-size viewing & zoom
    const imageThumbs = thumbs.filter((t) => t.dataset.type !== 'video');
    let lb = document.getElementById('q8-lightbox');
    if (!lb && imageThumbs.length) {
      lb = document.createElement('div');
      lb.id = 'q8-lightbox';
      lb.className = 'lightbox';
      lb.hidden = true;
      lb.innerHTML = `
        <button type="button" class="lightbox-close" aria-label="إغلاق"><i class="ph ph-x"></i></button>
        <button type="button" class="lightbox-nav lightbox-prev" aria-label="السابق"><i class="ph ph-caret-right"></i></button>
        <img class="lightbox-img" src="" alt="معاينة الصورة بالحجم الكامل" />
        <button type="button" class="lightbox-nav lightbox-next" aria-label="التالي"><i class="ph ph-caret-left"></i></button>
      `;
      document.body.appendChild(lb);
    }

    if (lb) {
      const lbImg = lb.querySelector('.lightbox-img');
      const lbClose = lb.querySelector('.lightbox-close');
      const lbPrev = lb.querySelector('.lightbox-prev');
      const lbNext = lb.querySelector('.lightbox-next');
      let lbIdx = 0;

      const openLb = (src) => {
        lbIdx = Math.max(0, imageThumbs.findIndex((t) => t.dataset.src === src));
        lbImg.src = imageThumbs[lbIdx].dataset.src;
        lbImg.classList.remove('is-zoomed');
        lb.hidden = false;
        document.body.style.overflow = 'hidden';
      };

      const closeLb = () => {
        lb.hidden = true;
        lbImg.classList.remove('is-zoomed');
        document.body.style.overflow = '';
      };

      img.addEventListener('click', () => openLb(img.getAttribute('src')));
      lbClose.addEventListener('click', closeLb);
      lb.addEventListener('click', (e) => { if (e.target === lb) closeLb(); });
      lbImg.addEventListener('click', () => lbImg.classList.toggle('is-zoomed'));
      lbPrev.addEventListener('click', (e) => {
        e.stopPropagation();
        lbIdx = (lbIdx - 1 + imageThumbs.length) % imageThumbs.length;
        lbImg.classList.remove('is-zoomed');
        lbImg.src = imageThumbs[lbIdx].dataset.src;
      });
      lbNext.addEventListener('click', (e) => {
        e.stopPropagation();
        lbIdx = (lbIdx + 1) % imageThumbs.length;
        lbImg.classList.remove('is-zoomed');
        lbImg.src = imageThumbs[lbIdx].dataset.src;
      });
      document.addEventListener('keydown', (e) => {
        if (!lb.hidden && e.key === 'Escape') closeLb();
      });
    }
  }

  /* ------------------------------------------------------------------------
     3. Reusable Order Form + Phone Confirmation + Lead Capture
     ------------------------------------------------------------------------ */
  function getSessionId() {
    const key = `q8_session_${landingName}`;
    let id = sessionStorage.getItem(key);
    if (!id) {
      id = (crypto && crypto.randomUUID)
        ? crypto.randomUUID()
        : `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      sessionStorage.setItem(key, id);
    }
    return id;
  }

  function initOrderForm() {
    const form = document.getElementById('order-form');
    if (!form) return;

    const bundles = document.querySelectorAll('.bundle-opt');
    const priceEl = document.getElementById('display-price');
    const oldEl = document.getElementById('display-old');
    const totalEl = document.getElementById('order-total');
    const stickyEl = document.getElementById('sticky-price');
    const statusEl = document.getElementById('form-status');
    const submitBtn = document.getElementById('submit-btn');

    let selected = { qty: '1', price: '18.00', old: '24.00' };
    const activeBundle = document.querySelector('.bundle-opt.is-selected');
    if (activeBundle) {
      selected = { qty: activeBundle.dataset.qty, price: activeBundle.dataset.price, old: activeBundle.dataset.old };
    }

    const sessionId = getSessionId();
    const urlParams = new URLSearchParams(window.location.search);
    const utmSource = urlParams.get('utm_source') || '';
    let isSubmitted = false;
    let checkoutTracked = false;
    let timer = null;

    const nameIn = document.getElementById('customer-name');
    const phoneIn = document.getElementById('customer-phone');
    const phoneConfirmIn = document.getElementById('customer-phone-confirm');
    const govIn = document.getElementById('customer-gov');
    const addrIn = document.getElementById('customer-address');

    phoneConfirmIn?.addEventListener('paste', (e) => e.preventDefault());

    const payload = (status) => ({
      sessionId,
      landing: landingName,
      product: productName,
      utmSource,
      name: nameIn ? nameIn.value.trim() : '',
      phone: phoneIn ? phoneIn.value.trim() : '',
      altPhone: phoneConfirmIn ? phoneConfirmIn.value.trim() : '',
      governorate: govIn ? govIn.value.trim() : '',
      address: addrIn ? addrIn.value.trim() : '',
      qty: selected.qty,
      total: selected.price,
      status,
    });

    const saveLocal = (data) => {
      try {
        const list = JSON.parse(localStorage.getItem('q8_local_orders') || '[]');
        const now = new Date().toISOString();
        let ex = list.find((o) => o.sessionId === data.sessionId && o.status === 'incomplete');
        if (ex) {
          Object.assign(ex, data, { updatedAt: now });
          if (data.status === 'completed') {
            ex.fulfillmentStatus = 'جديد';
            ex.orderNumber = `Q8-${1001 + list.filter((o) => o.status === 'completed').length - 1}`;
            ex.completedAt = now;
          }
          localStorage.setItem('q8_local_orders', JSON.stringify(list));
          return ex;
        }
        const item = {
          id: `loc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          ...data,
          orderNumber: data.status === 'completed'
            ? `Q8-${1001 + list.filter((o) => o.status === 'completed').length}`
            : `LEAD-${String(list.length + 1).padStart(4, '0')}`,
          fulfillmentStatus: data.status === 'completed' ? 'جديد' : 'لم يكتمل',
          createdAt: now,
          updatedAt: now,
        };
        list.push(item);
        localStorage.setItem('q8_local_orders', JSON.stringify(list));
        return item;
      } catch { return null; }
    };

    const saveDraft = () => {
      const p = payload('incomplete');
      if (isSubmitted || (p.name.length < 2 && p.phone.length < 3 && p.address.length < 3)) return;
      if (!checkoutTracked) {
        checkoutTracked = true;
        trackEvent('begin_checkout', selected.price, selected.qty);
      }
      if (window.location.protocol === 'file:') { saveLocal(p); return; }
      fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(p),
      }).catch(() => saveLocal(p));
    };

    const scheduleDraft = () => {
      clearTimeout(timer);
      timer = setTimeout(saveDraft, 500);
    };

    bundles.forEach((b) => {
      b.addEventListener('click', () => {
        bundles.forEach((x) => { x.classList.remove('is-selected'); x.setAttribute('aria-checked', 'false'); });
        b.classList.add('is-selected');
        b.setAttribute('aria-checked', 'true');
        selected = { qty: b.dataset.qty, price: b.dataset.price, old: b.dataset.old };
        if (priceEl) priceEl.textContent = `${selected.price} د.ك`;
        if (oldEl) oldEl.textContent = `${selected.old} د.ك`;
        if (totalEl) totalEl.textContent = `${selected.price} د.ك`;
        if (stickyEl) stickyEl.textContent = `${selected.price} د.ك`;
        scheduleDraft();
      });
    });

    const rules = [
      { el: nameIn, err: document.getElementById('err-name'), ok: (v) => v.trim().length >= 3 },
      { el: phoneIn, err: document.getElementById('err-phone'), ok: (v) => /^\d{8}$/.test(v.replace(/\s+/g, '')) },
      {
        el: phoneConfirmIn,
        err: document.getElementById('err-phone-confirm'),
        ok: (v) => {
          const clean = v.replace(/\s+/g, '');
          return clean === '' || /^\d{8}$/.test(clean);
        },
      },
      { el: addrIn, err: document.getElementById('err-address'), ok: (v) => v.trim().length >= 5 },
    ];

    rules.forEach(({ el, err }) => {
      if (!el) return;
      el.addEventListener('input', () => { el.classList.remove('is-error'); err?.classList.remove('is-visible'); scheduleDraft(); });
      el.addEventListener('change', scheduleDraft);
    });

    window.addEventListener('pagehide', () => {
      const p = payload('incomplete');
      if (!isSubmitted && (p.name.length >= 2 || p.phone.length >= 3) && navigator.sendBeacon && window.location.protocol !== 'file:') {
        navigator.sendBeacon('/api/orders', new Blob([JSON.stringify(p)], { type: 'application/json' }));
      }
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      let bad = false;
      rules.forEach(({ el, err, ok }) => {
        if (!el) return;
        const valid = ok(el.value);
        el.classList.toggle('is-error', !valid);
        err?.classList.toggle('is-visible', !valid);
        if (!valid) bad = true;
      });

      if (bad) {
        saveDraft();
        if (statusEl) {
          statusEl.className = 'form-msg is-error';
          statusEl.innerHTML = '<i class="ph ph-warning-circle"></i><span>يرجى مراجعة الحقول المطلوبة وإدخال أرقام هاتف صحيحة.</span>';
        }
        return;
      }

      clearTimeout(timer);
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.querySelector('span').textContent = 'جاري تسجيل طلبك...';
      }

      try {
        const data = payload('completed');
        let order = null;
        if (window.location.protocol !== 'file:') {
          const res = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data),
          });
          if (res.ok) order = (await res.json()).order;
        }
        if (!order) order = saveLocal(data);
        if (!order) throw new Error('Save failed');

        isSubmitted = true;
        trackEvent('purchase', selected.price, selected.qty);
        sessionStorage.setItem('q8_last_order', JSON.stringify(order));
        sessionStorage.removeItem(`q8_session_${landingName}`);
        window.location.href = `/thank-you.html?id=${encodeURIComponent(order.id)}`;
      } catch {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.querySelector('span').textContent = 'اطلب الآن وادفع عند الاستلام';
        }
        if (statusEl) {
          statusEl.className = 'form-msg is-error';
          statusEl.innerHTML = '<i class="ph ph-warning-circle"></i><span>تعذر إرسال الطلب حالياً. حاول مرة أخرى.</span>';
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     4. FAQ, Scroll Reveals & Tagline Reveal
     ------------------------------------------------------------------------ */
  function initFaq() {
    document.querySelectorAll('.faq-trigger').forEach((btn) => {
      btn.addEventListener('click', () => {
        const card = btn.closest('.faq-card');
        const open = card.classList.contains('is-open');
        card.classList.toggle('is-open', !open);
        btn.setAttribute('aria-expanded', String(!open));
      });
    });
  }

  function initReveals() {
    const items = document.querySelectorAll('.reveal');
    if (!items.length) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      items.forEach((i) => i.classList.add('is-visible'));
      return;
    }
    const obs = new IntersectionObserver((entries, o) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); o.unobserve(e.target); }
      });
    }, { threshold: 0.12 });
    items.forEach((i) => obs.observe(i));
  }

  function initTaglineReveal() {
    const el = document.getElementById('tagline-reveal');
    if (!el) return;
    el.innerHTML = el.textContent.trim().split(/\s+/).map((w) => `<span class="reveal-word">${w}</span>`).join(' ');
    const words = Array.from(el.querySelectorAll('.reveal-word'));
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      words.forEach((w) => w.classList.add('is-visible'));
      return;
    }
    let raf = false;
    const update = () => {
      raf = false;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.85 - rect.top) / (vh * 0.5)));
      const count = Math.round(p * words.length);
      words.forEach((w, idx) => w.classList.toggle('is-visible', idx < count));
    };
    window.addEventListener('scroll', () => { if (!raf) { raf = true; requestAnimationFrame(update); } }, { passive: true });
    update();
  }
})();
