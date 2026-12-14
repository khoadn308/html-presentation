/* HTML PRESENTATION – trang chủ: tải dữ liệu, tìm kiếm, lọc, sắp xếp, chia sẻ */
(() => {
  'use strict';

  const DATA_URL = 'data/presentations.json';
  const $ = (sel, root = document) => root.querySelector(sel);

  const el = {
    header: $('.site-header'), nav: $('#nav'), menuBtn: $('#menuBtn'), searchBtn: $('#searchBtn'),
    grid: $('#grid'), count: $('#count'), q: $('#q'), sort: $('#sort'), chips: $('#chips'),
    empty: $('#empty'), error: $('#error'), errorMsg: $('#errorMsg'),
    reset: $('#reset'), retry: $('#retry'), toTop: $('#toTop'), toast: $('#toast'), year: $('#year')
  };
  const state = { items: [], q: '', cat: 'all', sort: 'newest' };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Tiện ích ---------- */
  // Bỏ dấu tiếng Việt để tìm kiếm "thuyet trinh" vẫn ra "thuyết trình"
  const normalize = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();

  const formatDate = (iso) => {
    const d = new Date(String(iso) + 'T00:00:00');
    return isNaN(d) ? String(iso || '') : d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const viewUrl = (id) => new URL('view.html?id=' + encodeURIComponent(id), window.location.href).href;

  let toastTimer;
  const toast = (msg) => {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2400);
  };

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    if (!ok) throw new Error('copy failed');
  };

  const share = async (item) => {
    const url = viewUrl(item.id);
    if (navigator.share) {
      try { await navigator.share({ title: item.title, text: item.description, url }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await copyText(url); toast('Đã sao chép liên kết bài thuyết trình'); }
    catch { window.prompt('Sao chép liên kết này:', url); }
  };

  const svg = (path) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('width', '16'); s.setAttribute('height', '16'); s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none'); s.setAttribute('stroke', 'currentColor'); s.setAttribute('stroke-width', '2');
    s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', path); s.appendChild(p);
    return s;
  };

  const make = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  };

  /* ---------- Hiệu ứng xuất hiện khi cuộn ---------- */
  const io = ('IntersectionObserver' in window && !reduceMotion)
    ? new IntersectionObserver((entries) => {
        entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })
    : null;
  const reveal = (node) => { if (io) io.observe(node); else node.classList.add('in'); };

  /* ---------- Dựng thẻ bài ---------- */
  const buildCard = (item, index) => {
    const li = make('li', 'card');
    li.setAttribute('data-reveal', '');
    li.style.setProperty('--d', Math.min(index, 5) * 70 + 'ms');
    const href = 'view.html?id=' + encodeURIComponent(item.id);

    const cover = make('a', 'cover');
    cover.href = href; cover.tabIndex = -1; cover.setAttribute('aria-hidden', 'true');
    const img = new Image();
    img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.width = 1280; img.height = 720;
    img.src = item.cover || '';
    img.addEventListener('error', () => {
      img.remove(); cover.classList.add('noimg'); cover.prepend(make('span', '', (item.title || '?').trim().charAt(0).toUpperCase()));
    }, { once: true });
    cover.appendChild(img);
    if (item.demo) cover.appendChild(make('span', 'badge', 'Dữ liệu demo'));

    const body = make('div', 'card-body');
    const meta = make('div', 'meta');
    if (item.category) meta.appendChild(make('span', 'tag', item.category));
    const time = make('time', '', formatDate(item.date));
    if (item.date) time.dateTime = item.date;
    meta.appendChild(time);

    const actions = make('div', 'actions');
    const view = make('a', 'btn btn-primary', 'View Presentation');
    view.href = href;
    view.setAttribute('aria-label', 'Xem bài thuyết trình: ' + item.title);
    const shareBtn = make('button', 'btn btn-ghost');
    shareBtn.type = 'button';
    shareBtn.append(svg('M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v14'), document.createTextNode('Share'));
    shareBtn.setAttribute('aria-label', 'Chia sẻ: ' + item.title);
    shareBtn.addEventListener('click', () => share(item));
    actions.append(view, shareBtn);

    body.append(meta, make('h3', '', item.title), make('p', '', item.description || ''), actions);
    li.append(cover, body);
    return li;
  };

  /* ---------- Lọc + sắp xếp + hiển thị ---------- */
  const visibleItems = () => {
    const q = normalize(state.q);
    let list = state.items.filter((it) =>
      (state.cat === 'all' || it.category === state.cat) &&
      (!q || normalize(it.title).includes(q) || normalize(it.description).includes(q)));
    const byDate = (a, b) => String(b.date).localeCompare(String(a.date));
    if (state.sort === 'newest') list.sort(byDate);
    else if (state.sort === 'oldest') list.sort((a, b) => -byDate(a, b));
    else list.sort((a, b) => a.title.localeCompare(b.title, 'vi'));
    return list;
  };

  const render = () => {
    const list = visibleItems();
    el.grid.replaceChildren();
    list.forEach((it, i) => { const c = buildCard(it, i); el.grid.appendChild(c); reveal(c); });
    el.grid.setAttribute('aria-busy', 'false');
    el.empty.hidden = list.length > 0 || state.items.length === 0;
    const total = state.items.length;
    el.count.textContent = list.length === total
      ? total + ' bài thuyết trình'
      : 'Hiển thị ' + list.length + ' / ' + total + ' bài thuyết trình';
  };

  const renderChips = () => {
    const cats = [...new Set(state.items.map((i) => i.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'vi'));
    el.chips.replaceChildren();
    ['all', ...cats].forEach((c) => {
      const b = make('button', 'chip', c === 'all' ? 'Tất cả' : c);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(state.cat === c));
      b.addEventListener('click', () => {
        state.cat = c;
        el.chips.querySelectorAll('.chip').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        render();
      });
      el.chips.appendChild(b);
    });
  };

  const skeletons = () => {
    el.grid.replaceChildren();
    for (let i = 0; i < 3; i++) el.grid.appendChild(make('li', 'card skeleton'));
    el.grid.setAttribute('aria-busy', 'true');
  };

  /* ---------- Tải dữ liệu ---------- */
  const load = async () => {
    el.error.hidden = true; el.empty.hidden = true;
    el.count.textContent = 'Đang tải…';
    skeletons();
    try {
      const res = await fetch(DATA_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      if (!Array.isArray(data)) throw new Error('presentations.json phải là một mảng []');
      state.items = data.filter((it) => it && it.id && it.title && it.file)
        .map((it) => ({ ...it, id: String(it.id), title: String(it.title), description: String(it.description || ''), category: it.category ? String(it.category) : '' }));
      renderChips();
      render();
    } catch (err) {
      console.warn('Không tải được dữ liệu:', err);
      el.grid.replaceChildren(); el.grid.setAttribute('aria-busy', 'false');
      el.count.textContent = '';
      el.errorMsg.textContent = location.protocol === 'file:'
        ? 'Trang đang mở trực tiếp từ ổ đĩa. Hãy mở bằng Live Server hoặc từ GitHub Pages.'
        : 'Hãy kiểm tra file data/presentations.json có tồn tại và đúng cú pháp JSON.';
      el.error.hidden = false;
    }
  };

  /* ---------- Sự kiện giao diện ---------- */
  const onScroll = () => el.header.classList.toggle('scrolled', window.scrollY > 12);
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const setMenu = (open) => {
    el.nav.classList.toggle('open', open);
    el.menuBtn.setAttribute('aria-expanded', String(open));
    el.menuBtn.setAttribute('aria-label', open ? 'Đóng menu' : 'Mở menu');
  };
  el.menuBtn.addEventListener('click', () => setMenu(!el.nav.classList.contains('open')));
  el.nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false); });

  el.searchBtn.addEventListener('click', () => {
    setMenu(false);
    $('#presentations').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
    setTimeout(() => el.q.focus({ preventScroll: true }), reduceMotion ? 0 : 450);
  });

  let debounce;
  el.q.addEventListener('input', () => { clearTimeout(debounce); debounce = setTimeout(() => { state.q = el.q.value; render(); }, 120); });
  el.sort.addEventListener('change', () => { state.sort = el.sort.value; render(); });
  el.reset.addEventListener('click', () => {
    state.q = ''; state.cat = 'all'; el.q.value = '';
    renderChips(); render();
  });
  el.retry.addEventListener('click', load);
  el.toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }));
  el.year.textContent = new Date().getFullYear();

  document.querySelectorAll('[data-reveal]').forEach(reveal);
  load();
})();
