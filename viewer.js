/* HTML PRESENTATION – trang xem: tìm bài theo ?id=, nhúng iframe, toàn màn hình, chia sẻ */
(() => {
  'use strict';

  const DATA_URL = 'data/presentations.json';
  const LOAD_TIMEOUT = 20000;
  const $ = (s) => document.querySelector(s);

  const el = {
    stage: $('#stage'), frame: $('#frame'), loading: $('#vLoading'), error: $('#vError'), errorMsg: $('#vErrorMsg'),
    retry: $('#vRetry'), notFound: $('#notFound'), title: $('#vTitle'), meta: $('#vMeta'),
    fit: $('#fitBtn'), fitLbl: $('#fitLbl'), share: $('#shareBtn'), fs: $('#fsBtn'), exitFs: $('#exitFs'),
    toast: $('#toast'), hint: $('#rotateHint')
  };
  let current = null;
  let timer = null;

  const setMeta = (sel, attr, val) => { const n = document.querySelector(sel); if (n) n.setAttribute(attr, val); };
  const abs = (path) => new URL(path, window.location.href).href;

  let toastTimer;
  const toast = (msg) => {
    el.toast.textContent = msg; el.toast.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => el.toast.classList.remove('show'), 2400);
  };

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) { await navigator.clipboard.writeText(text); return; }
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;opacity:0';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove();
    if (!ok) throw new Error('copy failed');
  };

  const shareCurrent = async () => {
    if (!current) return;
    const url = window.location.href;
    if (navigator.share) {
      try { await navigator.share({ title: current.title, text: current.description || '', url }); return; }
      catch (e) { if (e && e.name === 'AbortError') return; }
    }
    try { await copyText(url); toast('Đã sao chép liên kết bài thuyết trình'); }
    catch { window.prompt('Sao chép liên kết này:', url); }
  };

  /* ---------- Trạng thái hiển thị ---------- */
  const showLoading = () => { el.loading.hidden = false; el.error.hidden = true; };
  const showError = (msg) => {
    clearTimeout(timer);
    el.loading.hidden = true; el.error.hidden = false;
    if (msg) el.errorMsg.textContent = msg;
  };
  const showNotFound = () => {
    el.stage.hidden = true; el.notFound.hidden = false; el.hint.hidden = true;
    el.title.textContent = 'Không tìm thấy bài thuyết trình';
    document.title = 'Không tìm thấy bài – HTML PRESENTATION';
  };

  /* ---------- Mở bài ---------- */
  const openPresentation = async (item) => {
    showLoading();
    // Kiểm tra file tồn tại trước (GitHub Pages trả 404 bằng một trang HTML khác, iframe sẽ không báo lỗi)
    let missing = false;
    try {
      const r = await fetch(item.file, { method: 'HEAD', cache: 'no-cache' });
      missing = !r.ok;
    } catch (e) { /* mở từ file:// hoặc lỗi mạng: vẫn thử tải iframe */ }
    if (missing) { showError('Không tìm thấy file ' + item.file + '. Hãy kiểm tra đường dẫn "file" trong data/presentations.json.'); return; }

    clearTimeout(timer);
    timer = setTimeout(() => showError('Bài thuyết trình tải quá lâu. Hãy kiểm tra kết nối mạng rồi thử lại.'), LOAD_TIMEOUT);
    el.frame.onload = () => {
      clearTimeout(timer);
      el.loading.hidden = true;
      try { el.frame.contentWindow.focus(); } catch (e) { /* bỏ qua */ }
    };
    el.frame.src = item.file; // đường dẫn lấy từ dữ liệu của bạn, không lấy từ URL người dùng
  };

  /* ---------- Toàn màn hình ---------- */
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;
  const isFs = () => fsElement() === el.stage || el.stage.classList.contains('pseudo-fs');

  const enterFs = async () => {
    const req = el.stage.requestFullscreen || el.stage.webkitRequestFullscreen;
    if (req) {
      try { await req.call(el.stage); return; } catch (e) { /* dùng phương án dự phòng */ }
    }
    el.stage.classList.add('pseudo-fs'); el.exitFs.hidden = false;
    document.body.style.overflow = 'hidden';
  };
  const exitFs = () => {
    if (fsElement()) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); }
    el.stage.classList.remove('pseudo-fs'); el.exitFs.hidden = true;
  };
  const syncFs = () => { try { el.frame.contentWindow.focus(); } catch (e) { /* bỏ qua */ } };

  /* ---------- Khởi tạo ---------- */
  const init = async () => {
    const id = new URLSearchParams(window.location.search).get('id');
    if (!id) { showNotFound(); return; }

    let list;
    try {
      const res = await fetch(DATA_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      list = await res.json();
      if (!Array.isArray(list)) throw new Error('Dữ liệu không hợp lệ');
    } catch (err) {
      console.warn('Không tải được dữ liệu:', err);
      el.stage.hidden = false; el.title.textContent = 'Không tải được dữ liệu';
      el.loading.hidden = true; el.error.hidden = false;
      el.errorMsg.textContent = location.protocol === 'file:'
        ? 'Trang đang mở trực tiếp từ ổ đĩa. Hãy mở bằng Live Server hoặc từ GitHub Pages.'
        : 'Không đọc được data/presentations.json.';
      el.retry.onclick = () => location.reload();
      return;
    }

    const item = list.find((it) => it && String(it.id) === id && it.file);
    if (!item) { showNotFound(); return; }
    current = item;

    document.title = item.title + ' – HTML PRESENTATION';
    setMeta('meta[name="description"]', 'content', item.description || 'Bài thuyết trình trên HTML PRESENTATION.');
    setMeta('meta[property="og:title"]', 'content', item.title);
    setMeta('meta[property="og:description"]', 'content', item.description || '');
    setMeta('meta[property="og:url"]', 'content', window.location.href);
    if (item.cover) setMeta('meta[property="og:image"]', 'content', abs(item.cover));

    el.title.textContent = item.title;
    el.frame.title = 'Bài thuyết trình: ' + item.title;
    el.meta.textContent = [item.category, item.date].filter(Boolean).join(' – ');
    el.stage.hidden = false; el.fit.hidden = false; el.share.hidden = false; el.fs.hidden = false;

    el.share.addEventListener('click', shareCurrent);
    el.fs.addEventListener('click', () => (isFs() ? exitFs() : enterFs()));
    el.exitFs.addEventListener('click', exitFs);
    el.retry.onclick = () => { el.frame.removeAttribute('src'); openPresentation(item); };
    el.fit.addEventListener('click', () => {
      const fill = el.stage.classList.toggle('fill');
      el.fit.setAttribute('aria-pressed', String(fill));
      el.fitLbl.textContent = fill ? 'Lấp đầy' : 'Tỷ lệ 16:9';
    });
    document.addEventListener('fullscreenchange', syncFs);
    document.addEventListener('webkitfullscreenchange', syncFs);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && el.stage.classList.contains('pseudo-fs')) exitFs();
    });

    openPresentation(item);
  };

  init();
})();
