const search = document.querySelector('#guide-search');
const cards = [...document.querySelectorAll('.guide-card')];
const count = document.querySelector('#guide-count');
const normalize = value => String(value || '').toLocaleLowerCase('ko-KR').replace(/\\s+/g, ' ').trim();
function filterGuides() {
  const query = normalize(search?.value);
  let visible = 0;
  for (const card of cards) {
    const match = !query || normalize(card.textContent).includes(query);
    card.hidden = !match;
    if (match) visible += 1;
  }
  if (count) count.textContent = query ? visible + ' / ' + cards.length + '개 가이드' : cards.length + '개 가이드';
}
search?.addEventListener('input', filterGuides);
filterGuides();
