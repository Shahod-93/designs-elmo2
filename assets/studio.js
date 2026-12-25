/* Designs Elmo2 — studio layer: WhatsApp CTAs, brief, reels, admin register */
(function () {
  'use strict';
  var WA = '201212831807';            // رقم واتساب الاستوديو
  var $ = function (s) { return document.querySelector(s); };
  var $$ = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };
  var TESTIMONIALS = [];              // آراء العملاء — تتضاف هنا

  var MSG = {
    package: 'مرحباً، شفت موقع Designs Elmo2 وعايز أعرف أكتر عن باقة النمو: 8 ريلز في الشهر بـ1,200 ريال.',
    single: 'مرحباً، عايز أطلب ريل واحد بـ150 ريال. ده تفاصيل الشغل:'
  };

  function waLink(kind) {
    return 'https://wa.me/' + WA + '?text=' + encodeURIComponent(MSG[kind] || MSG.package);
  }

  /* ---------- WhatsApp CTAs ---------- */
  function wireWa() {
    $$('[data-wa]').forEach(function (a) {
      a.setAttribute('href', waLink(a.getAttribute('data-wa')));
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    });
  }

  /* ---------- sticky CTA ---------- */
  function wireSticky() {
    var el = $('#stickyCta');
    if (!el) return;
    el.setAttribute('href', waLink('package'));
    el.setAttribute('target', '_blank');
    el.setAttribute('rel', 'noopener');
    var onScroll = function () {
      if (window.innerWidth >= 640) { el.classList.remove('show'); return; }
      el.classList.toggle('show', window.scrollY > 520 && !document.body.classList.contains('editing'));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* ---------- brief form ---------- */
  function fmtDate(v) {
    if (!v) return 'مش محدد';
    var p = v.split('-');
    return p.length === 3 ? p[2] + '/' + p[1] + '/' + p[0] : v;
  }

  function briefText() {
    var brand = ($('#bfBrand') && $('#bfBrand').value.trim()) || '—';
    var svc = $('#bfService') ? $('#bfService').value : '';
    var count = $('#bfCount') ? $('#bfCount').value : '';
    var deadline = fmtDate($('#bfDeadline') ? $('#bfDeadline').value : '');
    var budget = ($('#bfBudget') && $('#bfBudget').value.trim()) || 'مش محددة';
    var notes = ($('#bfNotes') && $('#bfNotes').value.trim()) || '—';
    return 'بريف مشروع — Designs Elmo2\n' +
      '• النشاط: ' + brand + '\n' +
      '• الخدمة: ' + svc + '\n' +
      '• عدد القطع: ' + count + '\n' +
      '• الموعد النهائي: ' + deadline + '\n' +
      '• الميزانية: ' + budget + '\n' +
      '• تفاصيل: ' + notes;
  }

  function wireBrief() {
    var form = $('#briefForm');
    if (!form) return;
    var prev = $('#briefPreview');
    var upd = function () { if (prev) prev.textContent = briefText(); };
    ['#bfBrand', '#bfService', '#bfCount', '#bfDeadline', '#bfBudget', '#bfNotes'].forEach(function (s) {
      var el = $(s);
      if (!el) return;
      el.addEventListener('input', upd);
      el.addEventListener('change', upd);
    });
    upd();
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var err = $('#briefError');
      if (!$('#bfBrand').value.trim()) {
        err.textContent = 'اكتب اسم النشاط الأول عشان نعرف نبعت لمين.';
        err.hidden = false;
        $('#bfBrand').focus();
        return;
      }
      err.hidden = true;
      window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(briefText()), '_blank', 'noopener');
    });
  }

  /* ---------- reels modal ---------- */
  function wireReels() {
    var modal = $('#videoModal');
    if (!modal) return;
    var vid = $('#vmVideo');
    var cap = $('#vmCap');
    var close = function () {
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
      modal.hidden = true;
      document.body.classList.remove('lock');
    };
    $$('.reel').forEach(function (b) {
      b.addEventListener('click', function () {
        vid.src = b.getAttribute('data-src');
        cap.textContent = b.getAttribute('data-title') + ' — ' + b.getAttribute('data-meta');
        modal.hidden = false;
        document.body.classList.add('lock');
        vid.play().catch(function () {});
      });
    });
    $('#vmClose').addEventListener('click', close);
    modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !modal.hidden) close(); });
  }

  /* ---------- testimonials ---------- */
  function renderReviews() {
    var sec = $('#reviews');
    var box = $('#reviewGrid');
    if (!sec || !box) return;
    if (!TESTIMONIALS.length) { sec.hidden = true; return; }
    box.innerHTML = TESTIMONIALS.map(function (t) {
      return '<article class="review"><p>«' + t.text + '»</p><b>' + t.name + '</b><i>' + (t.biz || '') + '</i></article>';
    }).join('');
    sec.hidden = false;
  }

  /* ---------- admin: client register ---------- */
  var KEY = 'e2_clients_v1';
  function loadRows() {
    try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; }
  }
  function saveRows(rows) {
    try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch (e) {}
  }
  function money(n) {
    n = Number(n) || 0;
    return n.toLocaleString('en-US');
  }
  function renderReg() {
    var rows = loadRows();
    var table = $('#regTable');
    var empty = $('#regEmpty');
    var totals = $('#regTotals');
    if (!table) return;
    var head = '<thead><tr><th>العميل</th><th>التواصل</th><th>الخدمة</th><th>السعر</th><th>الحالة</th><th>التاريخ</th><th></th></tr></thead>';
    var body = rows.map(function (r, i) {
      return '<tr><td>' + esc(r.client) + '</td><td dir="ltr">' + esc(r.contact || '—') + '</td><td>' + esc(r.service || '—') +
        '</td><td>' + money(r.price) + ' ريال</td><td><span class="st">' + esc(r.status || 'جديد') + '</span></td><td dir="ltr">' +
        esc(r.date || '') + '</td><td><button class="reg-del" type="button" data-i="' + i + '">حذف</button></td></tr>';
    }).join('');
    table.innerHTML = rows.length ? head + '<tbody>' + body + '</tbody>' : '';
    empty.hidden = rows.length > 0;
    var total = rows.reduce(function (s, r) { return s + (Number(r.price) || 0); }, 0);
    var paid = rows.filter(function (r) { return r.status === 'مدفوع'; }).reduce(function (s, r) { return s + (Number(r.price) || 0); }, 0);
    var open = rows.filter(function (r) { return r.status !== 'مدفوع'; }).length;
    totals.innerHTML = '<div>مشاريع مسجّلة<b>' + rows.length + '</b></div>' +
      '<div>المتفق عليه<b>' + money(total) + ' ريال</b></div>' +
      '<div>المستلم<b>' + money(paid) + ' ريال</b></div>' +
      '<div>مفتوح<b>' + open + '</b></div>';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function wireRegister() {
    var form = $('#regForm');
    if (!form) return;
    $('#regDate').value = new Date().toISOString().slice(0, 10);
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var client = $('#regClient').value.trim();
      if (!client) return;
      var rows = loadRows();
      rows.unshift({
        client: client,
        contact: $('#regContact').value.trim(),
        service: $('#regService').value.trim(),
        price: $('#regPrice').value,
        status: $('#regStatus').value,
        date: $('#regDate').value
      });
      saveRows(rows);
      $('#regClient').value = ''; $('#regContact').value = ''; $('#regPrice').value = '';
      renderReg();
    });
    $('#regTable').addEventListener('click', function (e) {
      var b = e.target.closest('.reg-del');
      if (!b) return;
      var rows = loadRows();
      rows.splice(Number(b.getAttribute('data-i')), 1);
      saveRows(rows);
      renderReg();
    });
    $('#regExport').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify(loadRows(), null, 2)], { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'designs-elmo2-clients.json';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
    });
    $('#regImport').addEventListener('change', function () {
      var f = this.files && this.files[0];
      if (!f) return;
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var data = JSON.parse(String(fr.result));
          if (Array.isArray(data)) { saveRows(data.concat(loadRows())); renderReg(); }
        } catch (e) {}
      };
      fr.readAsText(f);
      this.value = '';
    });
    renderReg();
  }

  /* ---------- edit mode -> show register ---------- */
  function watchEditing() {
    var zone = $('#studioRegister');
    if (!zone) return;
    var sync = function () {
      var on = document.body.classList.contains('editing');
      zone.hidden = !on;
      if (on) renderReg();
    };
    new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    sync();
  }

  function boot() {
    wireWa(); wireSticky(); wireBrief(); wireReels(); renderReviews(); wireRegister(); watchEditing();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
