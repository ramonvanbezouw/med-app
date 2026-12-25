// Runs before the app starts, so the first paint already has the right colors
// (no white flash on a dark phone). ThemeService stores the choice.
(function () {
  var theme = null;
  try {
    theme = localStorage.getItem('doosje-theme');
  } catch (e) {}
  if (theme !== 'light' && theme !== 'dark') {
    theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  document.documentElement.dataset.theme = theme;
  document
    .querySelector('meta[name="theme-color"]')
    .setAttribute('content', theme === 'dark' ? '#0F1320' : '#EEF2F9');
})();
