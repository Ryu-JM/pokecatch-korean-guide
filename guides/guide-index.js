const search = document.querySelector('#guide-search');
const cards = [...document.querySelectorAll('.guide-card')];
const count = document.querySelector('#guide-count');
const empty = document.querySelector('#guide-empty');
const sections = [...document.querySelectorAll('.guide-section')];
const normalize = value => String(value || '').toLocaleLowerCase('ko-KR').replace(/\s+/g, ' ').trim();
function filterGuides() {
  const query = normalize(search?.value);
  let visible = 0;
  for (const card of cards) {
    const match = !query || normalize(card.textContent).includes(query);
    card.hidden = !match;
    if (match) visible += 1;
  }
  for (const section of sections) {
    section.hidden = !section.querySelector('.guide-card:not([hidden])');
  }
  if (count) count.textContent = query ? visible + ' / ' + cards.length + '개 가이드' : cards.length + '개 가이드';
  if (empty) empty.hidden = visible !== 0;
}
search?.addEventListener('input', filterGuides);
filterGuides();
