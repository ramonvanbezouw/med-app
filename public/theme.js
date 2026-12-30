// Runs before the app starts, so the first paint already has the right colors
// (no white flash on a dark phone). ThemeService stores the choices.
(function () {
  var theme = null;
  var palette = null;
  try {
    theme = localStorage.getItem('doosje-theme');
    palette = localStorage.getItem('smeerbeer-palette');
  } catch (e) {}
  if (theme !== 'light' && theme !== 'dark') {
    theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  var page = {
    raspbearry: { light: '#F8EFF3', dark: '#1A0F15' },
    bluebearry: { light: '#EEF2F9', dark: '#0F1320' },
    sulfur: { light: '#F8F4DC', dark: '#14120A' },
    pawple: { light: '#F4F0FB', dark: '#140F1E' },
    ambear: { light: '#FDF1E3', dark: '#1A1108' },
    umbear: { light: '#F3EDE7', dark: '#15100D' },
    forest: { light: '#EDF5EC', dark: '#0C150F' },
  };
  if (!palette || !page.hasOwnProperty(palette)) palette = 'raspbearry';
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.palette = palette;
  document.querySelector('meta[name="theme-color"]').setAttribute('content', page[palette][theme]);
})();
