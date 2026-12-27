/* Designs Elmo2 — portfolio app
   Data: Supabase (tables pf_projects / pf_site / pf_social, bucket "portfolio")
*/
(function () {
  'use strict';

  const SB_URL = 'https://lishvwjlcgtongoaikht.supabase.co';
  const SB_KEY = 'sb_publishable_tZ0DryckY0_AwlmXAy4Ngw__K2KixcO';
  const ADMIN_EMAIL = 's89005215@gmail.com';
  const BUCKET = 'portfolio';
  const USE_TRANSFORM = false;          // Supabase image resizing for the grid
  const MAX_VIDEO = 60 * 1024 * 1024;  // 60 MB per uploaded video

  const sb = window.supabase.createClient(SB_URL, SB_KEY, {
    auth: { persistSession: true, autoRefreshToken: true }
  });

  const $ = (s) => document.querySelector(s);
  const $$ = (s) => Array.from(document.querySelectorAll(s));

  const state = {
    projects: [],
    site: {},
    social: [],
    editing: false,
    lbIndex: 0,
    editingProject: null
  };

  /* ---------------- helpers ---------------- */

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }

  function isStorage(url) {
    return typeof url === 'string' && url.indexOf(SB_URL + '/storage/v1/object/public/' + BUCKET + '/') === 0;
  }

  // Grid-sized version of a stored image (keeps the original untouched).
  // Optimized local copies of the studio's own design work (media/design/<name>).
  const LOCAL_DESIGN = {
    'w02-d.jpg': 1, 'w03-d.jpg': 1, 'w04-d.jpg': 1, 'w05-d.jpg': 1, 'w06-d.jpg': 1,
    'w07-d.jpg': 1, 'w08-d.jpg': 1, 'w09-d.jpg': 1, 'w10-d.jpg': 1, 'w11-d.jpg': 1
  };
  // Pieces whose own artwork carries someone else's phone number / QR, so they stay out of the page.
  const HIDDEN_WORK = { 'w10-d.jpg': 1 };

  function displaySrc(url, width) {
    if (!url) return '';
    const m = /\/portfolio\/works\/([\w.-]+)$/.exec(url);
    if (m && LOCAL_DESIGN[m[1]]) return 'media/design/' + m[1];
    if (!USE_TRANSFORM || !isStorage(url)) return url;
    return url.replace('/storage/v1/object/public/', '/storage/v1/render/image/public/') +
      '?width=' + (width || 900) + '&quality=82&resize=contain';
  }

  function fullSrc(url) {
    return url || '';
  }

  function parseEmbed(url) {
    if (!url) return null;
    const u = String(url).trim();
    let m;
    if ((m = u.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{6,})/)))
      return { provider: 'youtube', id: m[1], label: 'يوتيوب', thumb: 'https://i.ytimg.com/vi/' + m[1] + '/hqdefault.jpg', src: 'https://www.youtube.com/embed/' + m[1] + '?autoplay=1&rel=0&playsinline=1' };
    if ((m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/)))
      return { provider: 'vimeo', id: m[1], label: 'فيميو', thumb: null, src: 'https://player.vimeo.com/video/' + m[1] + '?autoplay=1' };
    if ((m = u.match(/instagram\.com\/(?:p|reel|reels|tv)\/([\w-]+)/)))
      return { provider: 'instagram', id: m[1], label: 'إنستجرام', thumb: null, src: 'https://www.instagram.com/p/' + m[1] + '/embed/' };
    if ((m = u.match(/tiktok\.com\/(?:@[\w.\-]+\/video\/(\d+)|v\/(\d+)|embed\/v2\/(\d+))/))) {
      const id = m[1] || m[2] || m[3];
      return { provider: 'tiktok', id: id, label: 'تيك توك', thumb: null, src: 'https://www.tiktok.com/embed/v2/' + id };
    }
    if ((m = u.match(/facebook\.com\/.+\/videos\/(\d+)/)))
      return { provider: 'facebook', id: m[1], label: 'فيسبوك', thumb: null, src: 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(u) + '&show_text=false' };
    return { provider: 'link', id: null, label: 'رابط', thumb: null, src: u };
  }

  function playIcon() {
    return '<svg viewBox="0 0 12 14" fill="currentColor" aria-hidden="true"><path d="M1 1.2v11.6L11 7z"/></svg>';
  }

  const SOCIAL_ICONS = {
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none"/></svg>',
    behance: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8.6 6.2c1.6 0 2.7.9 2.7 2.3 0 .9-.5 1.6-1.1 1.9.9.3 1.5 1.1 1.5 2.2 0 1.6-1.2 2.6-3 2.6H4V6.2h4.6zm-.3 3.6c.7 0 1.1-.4 1.1-1s-.4-1-1.1-1H6v2h2.3zm.2 3.8c.8 0 1.2-.4 1.2-1.1 0-.7-.4-1.1-1.2-1.1H6v2.2h2.5zM15 9.6h4.8v1.2H15zM17.6 8.2c2 0 3.3 1.4 3.3 3.6v.4h-4.9c.1 1 .7 1.5 1.7 1.5.7 0 1.2-.3 1.5-.8h1.5c-.4 1.4-1.6 2.2-3 2.2-2 0-3.4-1.4-3.4-3.4s1.3-3.5 3.3-3.5zm0 1.3c-.8 0-1.4.5-1.6 1.4h3.1c-.1-.9-.7-1.4-1.5-1.4z"/></svg>',
    facebook: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 21v-7h2.4l.4-2.9h-2.8V9.3c0-.8.2-1.4 1.4-1.4h1.5V5.3c-.3 0-1.2-.1-2.2-.1-2.2 0-3.6 1.3-3.6 3.8v2.1H8.2V14h2.4v7h2.9z"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 5.8c-.8-.5-1.4-1.3-1.6-2.3h-2.5v11.2c0 1.2-.9 2.1-2.1 2.1s-2.1-.9-2.1-2.1.9-2.1 2.1-2.1c.2 0 .4 0 .6.1V10c-.2 0-.4-.1-.6-.1-2.6 0-4.7 2.1-4.7 4.7s2.1 4.7 4.7 4.7 4.7-2.1 4.7-4.7V9.3c1 .7 2.2 1.1 3.5 1.1V8c-.7 0-1.4-.2-2-.5z"/></svg>',
    whatsapp: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3.5a8.4 8.4 0 0 0-7.2 12.7L3.6 20.4l4.3-1.1A8.4 8.4 0 1 0 12 3.5zm0 1.6a6.8 6.8 0 1 1-3.5 12.6l-.4-.2-2.5.6.6-2.4-.2-.4A6.8 6.8 0 0 1 12 5.1zm-2.7 3.2c-.2 0-.5.1-.7.4-.2.3-.8.8-.8 1.9s.8 2.2.9 2.4c.1.2 1.5 2.4 3.7 3.2 1.8.7 2.2.6 2.6.6.4 0 1.3-.5 1.5-1.1.2-.5.2-1 .1-1.1l-.8-.4c-.4-.2-1.2-.6-1.4-.7-.2-.1-.3-.1-.5.1l-.6.8c-.1.2-.3.2-.5.1-.2-.1-.9-.3-1.7-1-.6-.6-1-1.2-1.2-1.4-.1-.2 0-.3.1-.4l.3-.4c.1-.1.1-.2.2-.4 0-.1 0-.3 0-.4l-.6-1.4c-.2-.4-.3-.4-.5-.4h-.4z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 4h2.8l-6.1 7 6.6 9h-5.2l-4-5.5L6.9 20H4l6.4-7.3L4 4h5.3l3.7 5.1L17.5 4zm-1 14.2h1.5L7.6 5.7H6l10.5 12.5z"/></svg>',
    twitter: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.5 4h2.8l-6.1 7 6.6 9h-5.2l-4-5.5L6.9 20H4l6.4-7.3L4 4h5.3l3.7 5.1L17.5 4zm-1 14.2h1.5L7.6 5.7H6l10.5 12.5z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.9 8.4H4.3V20h2.6V8.4zM5.6 4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2zM20 13.5c0-3-1.6-4.4-3.7-4.4-1.7 0-2.5.9-2.9 1.6V8.4h-2.6V20h2.6v-6.2c0-1.3.6-2.1 1.7-2.1s1.6.8 1.6 2.1V20H20v-6.5z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 7.6c-.2-.9-.9-1.6-1.8-1.8C18.2 5.4 12 5.4 12 5.4s-6.2 0-7.8.4c-.9.2-1.6.9-1.8 1.8C2 9.2 2 12 2 12s0 2.8.4 4.4c.2.9.9 1.6 1.8 1.8 1.6.4 7.8.4 7.8.4s6.2 0 7.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.6.4-4.4.4-4.4s0-2.8-.4-4.4zM10 15.2V8.8l5.2 3.2L10 15.2z"/></svg>',
    pinterest: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3a9 9 0 0 0-3.3 17.4c-.1-.7-.2-1.8 0-2.6l1.2-5s-.3-.6-.3-1.5c0-1.4.8-2.5 1.9-2.5.9 0 1.3.7 1.3 1.5 0 .9-.6 2.3-.9 3.5-.3 1.1.5 2 1.6 2 2 0 3.4-2.5 3.4-5.5 0-2.3-1.5-4-4.3-4-3.1 0-5.1 2.3-5.1 4.9 0 .9.3 1.6.7 2.1.1.1.1.2.1.4l-.3 1c0 .2-.2.3-.4.2-1.2-.5-1.9-1.9-1.9-3.5C5.7 8 8.2 5 12.4 5c3.4 0 5.7 2.5 5.7 5.1 0 3.5-2 6.2-4.8 6.2-1 0-1.9-.5-2.2-1.1l-.6 2.3c-.2.8-.8 1.9-1.2 2.5A9 9 0 1 0 12 3z"/></svg>',
    dribbble: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="M5 8.5c4.5 1.2 9.5 1 13.5-1M3.5 14.5c4-1 9.5-.5 13 3M9 3.5c3 3.5 5.5 8.5 6.5 16.5"/></svg>',
    telegram: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 4.5 2.9 11.4c-.9.3-.9 1.4 0 1.7l4.3 1.4 1.7 5.1c.2.7 1.1.9 1.6.3l2.4-2.5 4.4 3.2c.6.4 1.4.1 1.6-.6L21.9 5.5c.2-.8-.5-1.3-1.2-1zM8.7 13.9l8.7-5.4-7.1 6.4-.3 3-1.3-4z"/></svg>',
    threads: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 3.5c-4.6 0-7.4 3.2-7.4 8.5s2.8 8.5 7.4 8.5c3.6 0 6.1-1.8 6.1-4.4 0-2.4-1.9-3.8-4.4-3.8-1.9 0-3.2.9-3.2 2.3 0 1.2 1 2 2.3 2 1.7 0 2.7-1.3 2.7-3.4 0-2.5-1.7-4.2-4.2-4.2"/></svg>',
    snapchat: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3c2.5 0 4 1.8 4 4.4 0 .8-.1 1.5-.1 2.1.5.2 1.2.1 1.8-.1.4-.1.8.1.9.4.1.4-.2.7-.7.9-.6.2-1.5.5-1.5 1.1 0 .7 1.7 2.9 3.6 3.2.3 0 .4.3.4.5 0 .5-1 .9-1.9 1-.1 0-.2.2-.2.4-.1.4-.2.8-.6.8-.4 0-.8-.1-1.4-.1-.9 0-1.2.3-1.9.8-.8.6-1.6 1.2-3 1.2s-2.2-.6-3-1.2c-.7-.5-1-.8-1.9-.8-.6 0-1 .1-1.4.1-.4 0-.5-.4-.6-.8 0-.2-.1-.4-.2-.4-.9-.1-1.9-.5-1.9-1 0-.2.1-.5.4-.5 1.9-.3 3.6-2.5 3.6-3.2 0-.6-.9-.9-1.5-1.1-.5-.2-.8-.5-.7-.9.1-.3.5-.5.9-.4.6.2 1.3.3 1.8.1 0-.6-.1-1.3-.1-2.1C8 4.8 9.5 3 12 3z"/></svg>',
    email: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m4 7 8 6 8-6"/></svg>',
    link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/></svg>'
  };

  function iconFor(url, label) {
    const s = ((url || '') + ' ' + (label || '')).toLowerCase();
    if (s.indexOf('instagram') > -1) return SOCIAL_ICONS.instagram;
    if (s.indexOf('behance') > -1) return SOCIAL_ICONS.behance;
    if (s.indexOf('facebook') > -1 || s.indexOf('fb.com') > -1) return SOCIAL_ICONS.facebook;
    if (s.indexOf('tiktok') > -1) return SOCIAL_ICONS.tiktok;
    if (s.indexOf('whatsapp') > -1 || s.indexOf('wa.me') > -1) return SOCIAL_ICONS.whatsapp;
    if (s.indexOf('twitter') > -1 || s.indexOf('x.com') > -1) return SOCIAL_ICONS.x;
    if (s.indexOf('linkedin') > -1) return SOCIAL_ICONS.linkedin;
    if (s.indexOf('youtube') > -1 || s.indexOf('youtu.be') > -1) return SOCIAL_ICONS.youtube;
    if (s.indexOf('pinterest') > -1) return SOCIAL_ICONS.pinterest;
    if (s.indexOf('dribbble') > -1) return SOCIAL_ICONS.dribbble;
    if (s.indexOf('telegram') > -1 || s.indexOf('t.me') > -1) return SOCIAL_ICONS.telegram;
    if (s.indexOf('threads') > -1) return SOCIAL_ICONS.threads;
    if (s.indexOf('snapchat') > -1 || s.indexOf('snap.com') > -1) return SOCIAL_ICONS.snapchat;
    if (s.indexOf('mailto') > -1 || s.indexOf('@') > -1) return SOCIAL_ICONS.email;
    return SOCIAL_ICONS.link;
  }

  let toastTimer;
  function toast(msg, isErr) {
    const t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show' + (isErr ? ' err' : '');
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.className = 'toast'; t.hidden = true; }, 3200);
  }

  function showError(el, msg) {
    if (!msg) { el.hidden = true; el.textContent = ''; return; }
    el.hidden = false;
    el.textContent = msg;
  }

  /* ---------------- data ---------------- */

  async function loadAll() {
    const [p, s, so] = await Promise.all([
      sb.from('pf_projects').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
      sb.from('pf_site').select('*').eq('id', 1).maybeSingle(),
      sb.from('pf_social').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true })
    ]);
    if (p.error) console.error(p.error);
    if (s.error) console.error(s.error);
    if (so.error) console.error(so.error);
    state.projects = p.data || [];
    state.site = s.data || {};
    state.social = so.data || [];
  }

  /* ---------------- render ---------------- */

  function hiddenByFile(p) {
    const m = /\/portfolio\/works\/([\w.-]+)$/.exec(p.image_url || '');
    return !!(m && HIDDEN_WORK[m[1]]);
  }

  function visibleProjects() {
    return state.projects.filter((x) => state.editing || (x.visible !== false && !hiddenByFile(x)));
  }

  function renderSite() {
    const s = state.site || {};
    if (s.hero_sub && !$('#heroSub').hasAttribute('data-fixed')) $('#heroSub').textContent = s.hero_sub;
    if (s.about && !$('#aboutText').hasAttribute('data-fixed')) $('#aboutText').textContent = s.about;
    $('#year').textContent = new Date().getFullYear();
    document.title = (s.hero_title || 'Designs Elmo2') + ' — استوديو مونتاج وتصميم';

    // contact buttons
    const actions = [];
    const phone = (s.phone || '').replace(/[^\d+]/g, '') || '201212831807';
    const waMsg = encodeURIComponent('مرحباً، شفت موقع Designs Elmo2 وعايز أعرف أكتر عن باقة النمو: 8 ريلز في الشهر بـ1,200 ريال.');
    if (phone) {
      const wa = 'https://wa.me/' + phone.replace(/^\+/, '') + '?text=' + waMsg;
      actions.push('<a class="btn btn-solid" href="' + esc(wa) + '" target="_blank" rel="noopener">كلّمنا على واتساب</a>');
    }
    if (s.email) {
      actions.push('<a class="btn btn-ghost" href="mailto:' + esc(s.email) + '">إيميل</a>');
    }
    $('#contactActions').innerHTML = actions.join('');

    // hide the contact section until there is something to contact with
    const contactSection = document.getElementById('contact');
    if (contactSection) contactSection.hidden = (!actions.length && !state.social.length);

    // socials
    const holder = $('#socials');
    if (holder) holder.remove();
    if (state.social.length) {
      const wrap = document.createElement('div');
      wrap.className = 'socials';
      wrap.id = 'socials';
      wrap.innerHTML = state.social.map((l) =>
        '<a class="social" href="' + esc(l.url) + '" target="_blank" rel="noopener">' +
        iconFor(l.url, l.label) + '<span>' + esc(l.label || 'رابط') + '</span></a>'
      ).join('');
      $('#contactActions').after(wrap);
    }
  }

  function cardMedia(p) {
    if (p.kind === 'link') {
      const em = parseEmbed(p.embed_url);
      const thumb = p.image_url || (em && em.thumb) || '';
      if (thumb) {
        return '<img src="' + esc(displaySrc(thumb, 900)) + '" alt="' + esc(p.title) + '" decoding="async">' +
          '<span class="card-play">' + playIcon() + (em ? em.label : 'فيديو') + '</span>';
      }
      return '<div class="card-placeholder" style="aspect-ratio:4/3;display:grid;place-items:center;background:linear-gradient(135deg,#1a1a1d,#2a2a2f);color:#f6f3ec;font-weight:700">' +
        (em ? em.label : 'فيديو') + '</div><span class="card-play">' + playIcon() + 'تشغيل</span>';
    }
    if (p.kind === 'video') {
      return '<video src="' + esc(p.video_url) + '"' + (p.image_url ? ' poster="' + esc(p.image_url) + '"' : '') +
        ' preload="metadata" muted playsinline loop></video><span class="card-play">' + playIcon() + 'فيديو</span>';
    }
    return '<img src="' + esc(displaySrc(p.image_url, 900)) + '" alt="' + esc(p.title) + '" decoding="async">';
  }

  function renderGallery() {
    const grid = $('#grid');
    const list = visibleProjects();
    $('#workCount').textContent = list.length ? list.length + ' عمل' : '';
    $('#empty').hidden = list.length > 0;
    grid.innerHTML = list.map((p, i) => {
      const tools = state.editing ? (
        '<div class="card-tools">' +
        '<button class="ctool" data-act="up" data-id="' + p.id + '" title="تحريك لأعلى" ' + (i === 0 ? 'disabled' : '') + '>↑</button>' +
        '<button class="ctool" data-act="down" data-id="' + p.id + '" title="تحريك لأسفل" ' + (i === list.length - 1 ? 'disabled' : '') + '>↓</button>' +
        '<button class="ctool" data-act="edit" data-id="' + p.id + '" title="تعديل">✎</button>' +
        '<button class="ctool" data-act="visible" data-id="' + p.id + '" title="' + (p.visible === false ? 'إظهار في الصفحة' : 'إخفاء من الصفحة') + '">' + (p.visible === false ? '◌' : '◉') + '</button>' +
        '<button class="ctool" data-act="del" data-id="' + p.id + '" title="حذف">🗑</button>' +
        '</div>') : '';
      return '<article class="card' + (p.visible === false ? ' hidden-item' : '') + '" data-id="' + p.id + '" data-index="' + i + '">' +
        '<div class="card-media">' + cardMedia(p) + '</div>' + tools +
        '<div class="card-body">' +
        (p.category ? '<p class="card-cat">' + esc(p.category) + '</p>' : '') +
        '<h3 class="card-title">' + esc(p.title) + '</h3>' +
        (p.description ? '<p class="card-desc">' + esc(p.description) + '</p>' : '') +
        '</div></article>';
    }).join('');

    // reveal
    requestAnimationFrame(() => {
      $$('#grid .card').forEach((el, i) => {
        setTimeout(() => el.classList.add('in'), Math.min(i * 55, 500));
      });
    });

    // categories datalist
    const cats = Array.from(new Set(state.projects.map((p) => p.category).filter(Boolean)));
    $('#catList').innerHTML = cats.map((c) => '<option value="' + esc(c) + '">').join('');
  }

  function renderMarquee() {
    const base = ['سوشيال ميديا', 'هوية بصرية', 'كروت شخصية', 'دعوات', 'أغلفة', 'شهادات', 'مونتاج فيديو'];
    const cats = Array.from(new Set(state.projects.map((p) => p.category).filter(Boolean)));
    const items = base.concat(cats.filter((c) => base.indexOf(c) === -1));
    const one = items.map((t) => '<span>' + esc(t) + '</span>').join('');
    $('#marqueeTrack').innerHTML = one + one;
  }

  function render() {
    renderSite();
    renderGallery();
    renderMarquee();
  }

  /* ---------------- lightbox ---------------- */

  function openLightbox(index) {
    const list = visibleProjects();
    if (!list.length) return;
    state.lbIndex = Math.max(0, Math.min(index, list.length - 1));
    const p = list[state.lbIndex];
    const stage = $('#lbStage');
    if (p.kind === 'link') {
      const em = parseEmbed(p.embed_url);
      if (em && em.provider !== 'link') {
        stage.innerHTML = '<iframe src="' + esc(em.src) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>';
      } else {
        stage.innerHTML = '<div style="text-align:center;color:#f6f3ec"><p style="margin-bottom:14px">الفيديو على ' + esc(em ? em.label : 'منصة خارجية') + '</p>' +
          '<a class="btn btn-solid" href="' + esc(p.embed_url) + '" target="_blank" rel="noopener">افتح الفيديو</a></div>';
      }
    } else if (p.kind === 'video') {
      stage.innerHTML = '<video src="' + esc(p.video_url) + '"' + (p.image_url ? ' poster="' + esc(p.image_url) + '"' : '') + ' controls autoplay playsinline></video>';
    } else {
      stage.innerHTML = '<img src="' + esc(fullSrc(p.image_url)) + '" alt="' + esc(p.title) + '">';
    }
    $('#lbCat').textContent = p.category || '';
    $('#lbTitle').textContent = p.title || '';
    $('#lbDesc').textContent = p.description || '';
    const lb = $('#lightbox');
    lb.hidden = false;
    requestAnimationFrame(() => lb.classList.add('open'));
    document.body.classList.add('lock');
    $('#lbPrev').style.visibility = list.length > 1 ? 'visible' : 'hidden';
    $('#lbNext').style.visibility = list.length > 1 ? 'visible' : 'hidden';
  }

  function closeLightbox() {
    const lb = $('#lightbox');
    lb.classList.remove('open');
    $('#lbStage').innerHTML = '';
    setTimeout(() => { lb.hidden = true; }, 250);
    document.body.classList.remove('lock');
  }

  function stepLightbox(dir) {
    const list = visibleProjects();
    if (!list.length) return;
    state.lbIndex = (state.lbIndex + dir + list.length) % list.length;
    openLightbox(state.lbIndex);
  }

  /* ---------------- auth / edit mode ---------------- */

  async function checkSession() {
    const { data } = await sb.auth.getSession();
    if (data && data.session) enterEditMode();
  }

  function enterEditMode() {
    state.editing = true;
    document.body.classList.add('editing');
    $('#editbar').hidden = false;
    render();
    toast('وضع التعديل شغّال');
  }

  function exitEditMode() {
    state.editing = false;
    document.body.classList.remove('editing');
    $('#editbar').hidden = true;
    render();
  }

  async function login(password) {
    const { error } = await sb.auth.signInWithPassword({ email: ADMIN_EMAIL, password: password });
    if (error) throw error;
  }

  /* ---------------- uploads ---------------- */

  function uid() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'x' + Date.now() + Math.random().toString(16).slice(2);
  }

  function fileExt(file) {
    const m = /\.([a-z0-9]+)$/i.exec(file.name || '');
    if (m) return m[1].toLowerCase();
    const t = (file.type || '').split('/')[1] || 'bin';
    return t === 'jpeg' ? 'jpg' : t;
  }

  // Downscale a photo for the grid; keeps the original file untouched.
  function makeDisplay(file, maxEdge, quality) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
          if (scale >= 0.98) { URL.revokeObjectURL(url); return resolve(null); }
          const c = document.createElement('canvas');
          c.width = Math.round(img.width * scale);
          c.height = Math.round(img.height * scale);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          c.toBlob((blob) => {
            URL.revokeObjectURL(url);
            resolve(blob);
          }, 'image/jpeg', quality || 0.86);
        } catch (e) {
          URL.revokeObjectURL(url);
          resolve(null);
        }
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }

  async function uploadBlob(path, blob, contentType) {
    const { error } = await sb.storage.from(BUCKET).upload(path, blob, {
      contentType: contentType || blob.type || 'application/octet-stream',
      cacheControl: '31536000',
      upsert: false
    });
    if (error) throw error;
    return sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
  }

  /* ---------------- project editor ---------------- */

  function openEditor(project) {
    state.editingProject = project || null;
    $('#editorTitle').textContent = project ? 'تعديل العمل' : 'عمل جديد';
    $('#fTitle').value = project ? project.title || '' : '';
    $('#fCategory').value = project ? project.category || '' : '';
    $('#fDesc').value = project ? project.description || '' : '';
    $('#fLink').value = project && project.kind === 'link' ? project.embed_url || '' : '';
    $('#fFile').value = '';
    $('#fPoster').value = '';
    $('#fVisible').checked = project ? project.visible !== false : true;
    $('#deleteBtn').hidden = !project;
    showError($('#editorError'), '');
    const drop = $('#fileDrop');
    drop.classList.remove('has-file');
    drop.querySelector('.file-drop-text').textContent = 'ارفعي صورة أو فيديو من جهازك';
    $('#posterField').hidden = !(project && (project.kind === 'link' || project.kind === 'video'));
    renderMediaCurrent(project);
    openOverlay('#editorOverlay');
  }

  function renderMediaCurrent(project) {
    const box = $('#mediaCurrent');
    if (!project) { box.innerHTML = ''; return; }
    if (project.kind === 'video' && project.video_url) {
      box.innerHTML = '<div class="mc-note">فيديو مرفوع: <b>' + esc(project.video_url.split('/').pop()) + '</b></div>';
    } else if (project.kind === 'link') {
      box.innerHTML = '<div class="mc-note">لينك: <b dir="ltr">' + esc(project.embed_url || '') + '</b></div>';
    } else if (project.image_url) {
      box.innerHTML = '<img src="' + esc(displaySrc(project.image_url, 400)) + '" alt="">';
    } else {
      box.innerHTML = '<div class="mc-note">مفيش ميديا.</div>';
    }
  }

  async function saveProject(ev) {
    ev.preventDefault();
    const btn = $('#saveBtn');
    const errEl = $('#editorError');
    showError(errEl, '');
    const title = $('#fTitle').value.trim();
    const category = $('#fCategory').value.trim();
    const description = $('#fDesc').value.trim();
    const link = $('#fLink').value.trim();
    const file = $('#fFile').files[0];
    const poster = $('#fPoster').files[0];
    const visible = $('#fVisible').checked;
    const p = state.editingProject;

    if (!title) { showError(errEl, 'اكتبي عنوان للعمل.'); return; }
    if (!file && !link && !(p && (p.image_url || p.video_url || p.embed_url))) {
      showError(errEl, 'اختاري صورة أو فيديو، أو حطي لينك.'); return;
    }
    if (file && file.type.indexOf('video') === 0 && file.size > MAX_VIDEO) {
      showError(errEl, 'الفيديو أكبر من ٦٠ ميجا. ارفعيه على يوتيوب أو إنستجرام وحطي اللينك.'); return;
    }

    btn.disabled = true;
    const oldText = btn.textContent;
    btn.textContent = 'جاري الحفظ…';
    try {
      const patch = { title: title, category: category, description: description, visible: visible };

      if (file) {
        if (file.type.indexOf('video') === 0) {
          btn.textContent = 'جاري رفع الفيديو…';
          const path = 'media/' + uid() + '.' + fileExt(file);
          patch.kind = 'video';
          patch.video_url = await uploadBlob(path, file, file.type);
          patch.embed_url = null;
        } else {
          btn.textContent = 'جاري رفع الصورة…';
          patch.kind = 'image';
          patch.video_url = null;
          patch.embed_url = null;
          const disp = await makeDisplay(file, 1400, 0.85);
          if (disp) {
            // one lighter copy for the grid, the untouched original for the big view
            const durl = await uploadBlob('media/' + uid() + '-d.jpg', disp, 'image/jpeg');
            const fullUrl = await uploadBlob('media/' + uid() + '-full.' + fileExt(file), file, file.type);
            patch.image_url = durl;
            patch.image_full_url = fullUrl;
          } else {
            patch.image_url = await uploadBlob('media/' + uid() + '.' + fileExt(file), file, file.type);
            patch.image_full_url = null;
          }
        }
      } else if (link) {
        patch.kind = 'link';
        patch.embed_url = link;
        patch.video_url = null;
        if (!p || !p.image_url) patch.image_url = (parseEmbed(link) || {}).thumb || null;
      }

      if (poster) {
        btn.textContent = 'جاري رفع الغلاف…';
        patch.image_url = await uploadBlob('media/' + uid() + '.' + fileExt(poster), poster, poster.type);
      }

      if (p) {
        const { error } = await sb.from('pf_projects').update(patch).eq('id', p.id);
        if (error) throw error;
        // free the files this project no longer points at
        const stale = [];
        ['image_url', 'image_full_url', 'video_url'].forEach((k) => {
          if (k in patch && p[k] && p[k] !== patch[k] && isStorage(p[k])) stale.push(p[k]);
        });
        const stalePaths = stale
          .map((u) => decodeURIComponent(u.split('/object/public/' + BUCKET + '/')[1] || ''))
          .filter(Boolean);
        if (stalePaths.length) await sb.storage.from(BUCKET).remove(stalePaths);
      } else {
        const maxOrder = state.projects.reduce((m, x) => Math.max(m, x.sort_order || 0), 0);
        patch.sort_order = maxOrder + 10;
        const { error } = await sb.from('pf_projects').insert(patch);
        if (error) throw error;
      }

      await loadAll();
      render();
      closeOverlay('#editorOverlay');
      toast('تم الحفظ');
    } catch (e) {
      console.error(e);
      showError(errEl, 'حصلت مشكلة: ' + (e.message || 'جرّبي تاني'));
    } finally {
      btn.disabled = false;
      btn.textContent = oldText;
    }
  }

  async function deleteProject() {
    const p = state.editingProject;
    if (!p) return;
    if (!confirm('تحذفي «' + p.title + '» نهائي؟')) return;
    try {
      const urls = [p.image_url, p.image_full_url, p.video_url].filter(isStorage);
      const { error } = await sb.from('pf_projects').delete().eq('id', p.id);
      if (error) throw error;
      for (const u of urls) {
        const path = decodeURIComponent(u.split('/object/public/' + BUCKET + '/')[1] || '');
        if (path) await sb.storage.from(BUCKET).remove([path]);
      }
      await loadAll();
      render();
      closeOverlay('#editorOverlay');
      toast('تم الحذف');
    } catch (e) {
      console.error(e);
      showError($('#editorError'), 'مش قادرة أحذف: ' + (e.message || ''));
    }
  }

  async function moveProject(id, dir) {
    const list = visibleProjects();
    const i = list.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= list.length) return;
    const a = list[i], b = list[j];
    try {
      const ao = a.sort_order || 0, bo = b.sort_order || 0;
      await sb.from('pf_projects').update({ sort_order: bo === ao ? bo + dir : bo }).eq('id', a.id);
      await sb.from('pf_projects').update({ sort_order: ao === bo ? ao - dir : ao }).eq('id', b.id);
      await loadAll();
      render();
    } catch (e) { toast('مش قادرة أرتّب: ' + e.message, true); }
  }

  async function toggleVisible(id) {
    const p = state.projects.find((x) => x.id === id);
    if (!p) return;
    const { error } = await sb.from('pf_projects').update({ visible: p.visible === false }).eq('id', id);
    if (error) { toast('مش قادرة أغيّر: ' + error.message, true); return; }
    await loadAll();
    render();
  }

  /* ---------------- site editor ---------------- */

  function openSiteEditor() {
    const s = state.site || {};
    $('#sHeroSub').value = s.hero_sub || '';
    $('#sAbout').value = s.about || '';
    $('#sEmail').value = s.email || '';
    $('#sPhone').value = s.phone || '';
    showError($('#siteError'), '');
    openOverlay('#siteOverlay');
  }

  async function saveSite(ev) {
    ev.preventDefault();
    const patch = {
      hero_sub: $('#sHeroSub').value.trim(),
      about: $('#sAbout').value.trim(),
      email: $('#sEmail').value.trim(),
      phone: $('#sPhone').value.trim(),
      updated_at: new Date().toISOString()
    };
    const { error } = await sb.from('pf_site').update(patch).eq('id', 1);
    if (error) { showError($('#siteError'), 'مش قادرة أحفظ: ' + error.message); return; }
    await loadAll();
    render();
    closeOverlay('#siteOverlay');
    toast('تم حفظ بيانات الصفحة');
  }

  /* ---------------- social editor ---------------- */

  function renderSocialList() {
    const box = $('#socialList');
    if (!state.social.length) {
      box.innerHTML = '<p class="sheet-sub">مفيش روابط لسه.</p>';
      return;
    }
    box.innerHTML = state.social.map((l, i) =>
      '<div class="social-row">' +
      '<span class="sr-label">' + esc(l.label || 'رابط') + '</span>' +
      '<span class="sr-url">' + esc(l.url) + '</span>' +
      '<span class="sr-actions">' +
      '<button type="button" data-sact="up" data-id="' + l.id + '" ' + (i === 0 ? 'disabled' : '') + '>↑</button>' +
      '<button type="button" data-sact="down" data-id="' + l.id + '" ' + (i === state.social.length - 1 ? 'disabled' : '') + '>↓</button>' +
      '<button type="button" data-sact="del" data-id="' + l.id + '">✕</button>' +
      '</span></div>'
    ).join('');
  }

  async function addSocial(ev) {
    ev.preventDefault();
    const label = $('#soLabel').value.trim();
    const url = $('#soUrl').value.trim();
    showError($('#socialError'), '');
    if (!url) return;
    const maxOrder = state.social.reduce((m, x) => Math.max(m, x.sort_order || 0), 0);
    const { error } = await sb.from('pf_social').insert({ label: label || 'رابط', url: url, sort_order: maxOrder + 10 });
    if (error) { showError($('#socialError'), 'مش قادرة أضيف: ' + error.message); return; }
    $('#soLabel').value = '';
    $('#soUrl').value = '';
    await loadAll();
    renderSocialList();
    render();
    toast('تمت الإضافة');
  }

  async function socialAction(act, id) {
    const list = state.social;
    const i = list.findIndex((x) => x.id === id);
    if (i < 0) return;
    if (act === 'del') {
      if (!confirm('تحذفي الرابط؟')) return;
      const { error } = await sb.from('pf_social').delete().eq('id', id);
      if (error) { toast(error.message, true); return; }
    } else {
      const j = i + (act === 'up' ? -1 : 1);
      if (j < 0 || j >= list.length) return;
      const a = list[i], b = list[j];
      await sb.from('pf_social').update({ sort_order: b.sort_order || 0 }).eq('id', a.id);
      await sb.from('pf_social').update({ sort_order: a.sort_order || 0 }).eq('id', b.id);
    }
    await loadAll();
    renderSocialList();
    render();
  }

  /* ---------------- overlays ---------------- */

  function openOverlay(sel) {
    const el = $(sel);
    el.hidden = false;
    requestAnimationFrame(() => el.classList.add('open'));
    document.body.classList.add('lock');
  }

  function closeOverlay(sel) {
    const el = $(sel);
    el.classList.remove('open');
    setTimeout(() => { el.hidden = true; }, 220);
    if (!$$('.overlay.open').length) document.body.classList.remove('lock');
  }

  /* ---------------- events ---------------- */

  function bind() {
    // nav background
    const onScroll = () => {
      const tb = $('#topbar');
      const y = window.scrollY;
      tb.classList.toggle('solid', y > 40);
      const heroH = $('.hero').offsetHeight;
      tb.classList.toggle('on-light', y > heroH - 80);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // grid clicks
    $('#grid').addEventListener('click', (e) => {
      const tool = e.target.closest('[data-act]');
      if (tool && state.editing) {
        const id = tool.getAttribute('data-id');
        const act = tool.getAttribute('data-act');
        if (act === 'up') moveProject(id, -1);
        else if (act === 'down') moveProject(id, 1);
        else if (act === 'visible') toggleVisible(id);
        else if (act === 'del') {
          const p = state.projects.find((x) => x.id === id);
          state.editingProject = p;
          deleteProject();
        } else if (act === 'edit') {
          const p = state.projects.find((x) => x.id === id);
          openEditor(p);
        }
        return;
      }
      const card = e.target.closest('.card');
      if (card) openLightbox(parseInt(card.getAttribute('data-index'), 10));
    });

    // lightbox
    $('#lbClose').addEventListener('click', closeLightbox);
    $('#lbPrev').addEventListener('click', () => stepLightbox(-1));
    $('#lbNext').addEventListener('click', () => stepLightbox(1));
    $('#lightbox').addEventListener('click', (e) => {
      if (e.target.id === 'lightbox') closeLightbox();
    });
    document.addEventListener('keydown', (e) => {
      if ($('#lightbox').hidden) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') stepLightbox(1);
      if (e.key === 'ArrowRight') stepLightbox(-1);
    });

    // login
    $('#adminLink').addEventListener('click', () => {
      showError($('#loginError'), '');
      $('#pw').value = '';
      openOverlay('#loginOverlay');
      setTimeout(() => $('#pw').focus(), 120);
    });
    $$('[data-close-login]').forEach((b) => b.addEventListener('click', () => closeOverlay('#loginOverlay')));
    $('#loginOverlay').addEventListener('click', (e) => { if (e.target.id === 'loginOverlay') closeOverlay('#loginOverlay'); });
    $('#loginForm').addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = $('#loginBtn');
      btn.disabled = true; btn.textContent = 'بيدخل…';
      try {
        await login($('#pw').value);
        closeOverlay('#loginOverlay');
        enterEditMode();
      } catch (err) {
        showError($('#loginError'), 'كلمة السر غلط. جرّبي تاني.');
      } finally {
        btn.disabled = false; btn.textContent = 'دخول';
      }
    });

    // edit bar
    $('#btnAdd').addEventListener('click', () => openEditor(null));
    $('#btnSite').addEventListener('click', openSiteEditor);
    $('#btnSocial').addEventListener('click', () => { renderSocialList(); openOverlay('#socialOverlay'); });
    $('#btnLogout').addEventListener('click', async () => {
      await sb.auth.signOut();
      exitEditMode();
      toast('خرجتي من وضع التعديل');
    });

    // editor
    $$('[data-close-editor]').forEach((b) => b.addEventListener('click', () => closeOverlay('#editorOverlay')));
    $('#editorOverlay').addEventListener('click', (e) => { if (e.target.id === 'editorOverlay') closeOverlay('#editorOverlay'); });
    $('#editorForm').addEventListener('submit', saveProject);
    $('#deleteBtn').addEventListener('click', deleteProject);
    $('#fFile').addEventListener('change', () => {
      const f = $('#fFile').files[0];
      const drop = $('#fileDrop');
      if (f) {
        drop.classList.add('has-file');
        drop.querySelector('.file-drop-text').textContent = '✓ ' + f.name;
        $('#posterField').hidden = f.type.indexOf('video') !== 0;
      } else {
        drop.classList.remove('has-file');
        drop.querySelector('.file-drop-text').textContent = 'ارفعي صورة أو فيديو من جهازك';
      }
    });

    // site editor
    $$('[data-close-site]').forEach((b) => b.addEventListener('click', () => closeOverlay('#siteOverlay')));
    $('#siteOverlay').addEventListener('click', (e) => { if (e.target.id === 'siteOverlay') closeOverlay('#siteOverlay'); });
    $('#siteForm').addEventListener('submit', saveSite);

    // social editor
    $$('[data-close-social]').forEach((b) => b.addEventListener('click', () => closeOverlay('#socialOverlay')));
    $('#socialOverlay').addEventListener('click', (e) => { if (e.target.id === 'socialOverlay') closeOverlay('#socialOverlay'); });
    $('#socialForm').addEventListener('submit', addSocial);
    $('#socialList').addEventListener('click', (e) => {
      const b = e.target.closest('[data-sact]');
      if (!b || b.disabled) return;
      socialAction(b.getAttribute('data-sact'), b.getAttribute('data-id'));
    });
  }

  /* ---------------- boot ---------------- */

  async function boot() {
    bind();
    try {
      await loadAll();
    } catch (e) {
      console.error(e);
    }
    render();
    await checkSession();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
