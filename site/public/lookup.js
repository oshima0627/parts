(function () {
  function normalize(s) {
    return String(s || '')
      .toUpperCase()
      .replace(/[\s\-_]/g, '');
  }

  function bind(root) {
    var input = root.querySelector('[data-lookup-input]');
    var rows = root.querySelectorAll('[data-lookup-row]');
    var empty = root.querySelector('[data-lookup-empty]');
    var count = root.querySelector('[data-lookup-count]');
    if (!input) return;

    var apply = function () {
      var q = normalize(input.value);
      var shown = 0;
      rows.forEach(function (row) {
        var hay = normalize(row.getAttribute('data-model') + ' ' + row.getAttribute('data-part') + ' ' + row.getAttribute('data-maker'));
        var ok = !q || hay.indexOf(q) !== -1;
        row.hidden = !ok;
        if (ok) shown += 1;
      });
      if (count) count.textContent = String(shown);
      if (empty) empty.hidden = shown !== 0 || rows.length === 0;
    };

    input.addEventListener('input', apply);
    apply();
  }

  document.querySelectorAll('[data-lookup]').forEach(bind);
})();
