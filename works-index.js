const filters = document.querySelector('.categories');
const cards = document.querySelectorAll('.tiles > li');
filters.hidden = false;
filters.addEventListener('click', event => {
  const selected = event.target.closest('button');
  if (!selected) return;
  for (const button of filters.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(button === selected));
  }
  const category = selected.dataset.filter;
  for (const card of cards) {
    card.hidden = category !== 'すべて' && !card.dataset.kind.split(' ').includes(category);
  }
});

const overlay = document.querySelector('.image-overlay');
const fullImage = overlay.querySelector('.full-image');
const closePreview = overlay.querySelector('.close-preview');
document.querySelector('.tiles').addEventListener('click', event => {
  const link = event.target.closest('.zoom-link');
  if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  fullImage.alt = link.querySelector('img').alt;
  fullImage.src = link.href;
  overlay.classList.toggle('long-preview', link.closest('li').dataset.kind === 'Webサイト');
  overlay.showModal();
  overlay.scrollTop = 0;
});
closePreview.addEventListener('click', () => overlay.close());
overlay.addEventListener('click', event => {
  if (event.target === overlay) overlay.close();
});
overlay.addEventListener('close', () => fullImage.removeAttribute('src'));
