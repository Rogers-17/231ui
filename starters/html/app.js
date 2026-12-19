// Page script for the starter. Plain ES5-compatible JavaScript, so it runs as a
// classic script from file:// and on older browsers.
(function () {
  var root = document.documentElement;
  var toggle = document.getElementById('theme-toggle');

  // Theme switch: 231UI themes follow data-lr-theme ("light", "dark" or "auto").
  // The button is hidden in the HTML, so it never shows without JavaScript.
  if (toggle) {
    toggle.hidden = false;
    toggle.addEventListener('click', function () {
      var dark = root.getAttribute('data-lr-theme') !== 'dark';
      root.setAttribute('data-lr-theme', dark ? 'dark' : 'light');
      toggle.setAttribute('aria-pressed', String(dark));
    });
  }

  // Demo only: show the form data instead of sending it. Delete this block and
  // set the form's action and method="post" to send data to your server.
  // The submit event fires only after every 231UI element is valid.
  var form = document.getElementById('form');
  var result = document.getElementById('result');
  if (form && result) {
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var lines = [];
      new FormData(form).forEach(function (value, name) {
        lines.push(name + ' = ' + value);
      });
      result.textContent = lines.join('\n');
    });
  }
})();
