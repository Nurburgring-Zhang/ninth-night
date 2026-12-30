(() => {
  const header = document.getElementById('siteHeader');
  const onScroll = () => header && header.classList.toggle('is-scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  const dialog = document.getElementById('lightbox');
  const img = document.getElementById('lightboxImg');
  const caption = document.getElementById('lightboxCaption');
  const closeBtn = dialog && dialog.querySelector('.lightbox-close');
  if (!dialog || typeof dialog.showModal !== 'function') return;

  document.querySelectorAll('.shot').forEach(shot => {
    shot.addEventListener('click', () => {
      const source = shot.querySelector('img');
      const cap = shot.querySelector('.shot-caption');
      if (!source) return;
      img.src = shot.dataset.full || source.currentSrc || source.src;
      img.alt = source.alt || '';
      caption.textContent = cap ? cap.innerText.replace(/\s*\n\s*/g, ' ') : '';
      if (document.activeElement instanceof HTMLElement) shot.dataset.prevFocus = 'true';
      dialog.showModal();
    });
  });
  closeBtn && closeBtn.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    img.removeAttribute('src');
    const prev = document.querySelector('.shot[data-prev-focus]');
    if (prev) { prev.removeAttribute('data-prev-focus'); prev.focus(); }
  });
})();
