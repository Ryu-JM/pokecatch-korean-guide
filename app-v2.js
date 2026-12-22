// PokeCatch Strategy Lab v2 bootstrap
// Ranking and battle data are deliberately kept separate from presentation.
document.documentElement.dataset.app = "pokecatch-strategy-lab";
document.querySelectorAll('.topbar nav a').forEach(link => {
  link.addEventListener('click', () => {
    document.querySelectorAll('.topbar nav a').forEach(item => item.removeAttribute('aria-current'));
    link.setAttribute('aria-current', 'location');
  });
});
