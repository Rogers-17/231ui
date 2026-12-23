// Applies the saved docs theme before first paint. External file (no inline
// script, strict CSP). Stores only "light" or "auto" in localStorage; the
// site default is dark, so "dark" is never stored.
(function () {
  try {
    var theme = localStorage.getItem('231ui-docs-theme');
    if (theme === 'light' || theme === 'auto')
      document.documentElement.setAttribute('data-lr-theme', theme);
  } catch {
    // Storage may be blocked; the default (dark) applies.
  }
})();
