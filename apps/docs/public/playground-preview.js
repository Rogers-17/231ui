// Runs inside the playground's sandboxed preview. Instead of navigating the
// preview away, a valid form submission is reported to the playground page,
// which shows what a server would receive. Nothing is sent anywhere else.
document.addEventListener('submit', function (event) {
  var form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  event.preventDefault();
  var entries = [];
  new FormData(form).forEach(function (value, name) {
    entries.push([name, typeof value === 'string' ? value : value.name]);
  });
  window.parent.postMessage({ type: '231ui-playground-submit', entries: entries }, '*');
});
