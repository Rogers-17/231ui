// Runs in <head> before first paint. External file (no inline script, strict
// CSP).
// 1. Applies the saved docs theme. Stores only "light" or "auto" in
//    localStorage; the site default is dark, so "dark" is never stored.
// 2. Cross-document view transitions (site.css) reject their promises when a
//    page is hidden mid-navigation. That is expected, so it is not reported as
//    an error. This must run before first paint to see "pagereveal".
(function () {
  try {
    var theme = localStorage.getItem('231ui-docs-theme');
    if (theme === 'light' || theme === 'auto')
      document.documentElement.setAttribute('data-lr-theme', theme);
  } catch {
    // Storage may be blocked; the default (dark) applies.
  }

  function quiet(event) {
    var transition = event.viewTransition;
    if (!transition) return;
    var ignore = function () {};
    transition.ready.catch(ignore);
    transition.finished.catch(ignore);
    transition.updateCallbackDone.catch(ignore);
  }
  window.addEventListener('pageswap', quiet);
  window.addEventListener('pagereveal', quiet);
})();
