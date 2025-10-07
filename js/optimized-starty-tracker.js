/**
 * Starty Analytics - Script de Tracking Otimizado
 * Versão: 3.0.0
 * 
 * Instalação:
 * <script src="https://seu-dominio.com/optimized-starty-tracker.js"></script>
 */

(function() {
  'use strict';

  const c = window.startyConfig || {};
  const API = c.api_endpoint || 'https://vulxugahqszvnsgnuwwd.supabase.co/functions/v1/track-event';
  const D = c.debug || false;

  function l(...a) { D && console.log('[Starty]', ...a); }
  
  function g() { return 's_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now(); }
  
  function s() {
    let id = localStorage.getItem('s_sid');
    if (!id) {
      id = g();
      localStorage.setItem('s_sid', id);
    }
    return id;
  }

  function u() {
    const p = new URLSearchParams(location.search);
    const utms = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_adset'].forEach(k => {
      const v = p.get(k);
      if (v) utms[k] = v;
    });
    
    if (Object.keys(utms).length > 0) {
      localStorage.setItem('s_utms', JSON.stringify(utms));
      l('UTMs:', utms);
    }
    
    try {
      const stored = localStorage.getItem('s_utms');
      return Object.keys(utms).length > 0 ? utms : (stored ? JSON.parse(stored) : {});
    } catch { return {}; }
  }

  function t(e, x = {}) {
    const d = {
      domain: location.hostname,
      path: location.pathname,
      event: e,
      extra: x,
      utms: u(),
      session_id: s(),
      timestamp: new Date().toISOString()
    };

    l('Track:', e);
    
    fetch(API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(d)
    }).then(r => r.ok ? l('OK:', e) : console.error('Fail:', e, r.status))
      .catch(err => console.error('Error:', e, err));
  }

  // Page view
  t('pageview');

  // Scroll tracking
  let st = {}, dt = {};
  function cs() {
    const targets = [{ s: '#oferta, .oferta, [data-scroll="oferta"]', n: 'oferta' }];
    targets.forEach(tg => {
      if (st[tg.n]) return;
      const el = document.querySelector(tg.s);
      if (el) {
        const r = el.getBoundingClientRect();
        const et = r.top + scrollY;
        const eh = r.height;
        const vh = innerHeight;
        const sp = scrollY + vh;
        if (sp >= et + (eh * 0.5)) {
          st[tg.n] = true;
          t('scroll', { scroll_block: tg.n });
        }
      }
    });

    const pct = Math.round((scrollY + innerHeight) / document.body.scrollHeight * 100);
    [25, 50, 75, 90].forEach(d => {
      if (pct >= d && !dt[d]) {
        dt[d] = true;
        t('scroll', { scroll_depth: d });
      }
    });
  }

  let st_to;
  addEventListener('scroll', () => {
    clearTimeout(st_to);
    st_to = setTimeout(cs, 100);
  });

  // Form tracking
  addEventListener('submit', e => {
    if (e.target.tagName === 'FORM') {
      const f = e.target;
      const fid = f.id || f.className || 'unnamed';
      const fd = new FormData(f);
      const fields = [];
      for (let [k] of fd.entries()) fields.push(k);
      t('form_submit', { form_id: fid, form_fields: fields, form_action: f.action || location.href });
    }
  });

  addEventListener('focusin', e => {
    if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) {
      const f = e.target.closest('form');
      if (f && !f.dataset.sTracked) {
        f.dataset.sTracked = 'true';
        const fid = f.id || f.className || 'unnamed';
        t('form_interaction', { form_id: fid });
      }
    }
  });

  // Click tracking
  addEventListener('click', e => {
    const link = e.target.closest('a');
    if (link && link.href) {
      const url = new URL(link.href, location.origin);
      
      if (url.hostname !== location.hostname) {
        t('outbound_click', { url: link.href, text: link.textContent.trim().substring(0, 100) });
      }
      
      if (['.cta', '.btn-cta', '[data-cta]', '.comprar', '.assinar', '.cadastrar'].some(sel => link.matches(sel))) {
        t('cta_click', { url: link.href, text: link.textContent.trim().substring(0, 100), cta_type: 'button' });
      }
    }
  });

  // UTM click tracking
  const utms = u();
  if (Object.keys(utms).length > 0) {
    t('ad_click', { referrer: document.referrer });
  }

  // Public API
  window.startyTracker = window.startyTracker || {};
  window.startyTracker.track = t;
  window.startyTracker.trackLead = (d = {}) => t('lead_generated', d);

})();