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
      var shownIds = {};
      var shown = 0;
      rows.forEach(function (row) {
        var hay = normalize(
          row.getAttribute('data-model') +
            ' ' +
            row.getAttribute('data-part') +
            ' ' +
            row.getAttribute('data-maker') +
            ' ' +
            row.getAttribute('data-name'),
        );
        var ok = !q || hay.indexOf(q) !== -1;
        row.hidden = !ok;
        if (!ok) return;
        var id = row.getAttribute('data-lookup-id') || '';
        if (!shownIds[id]) {
          shownIds[id] = true;
          shown += 1;
        }
      });
      if (count) count.textContent = String(shown);
      if (empty) empty.hidden = shown !== 0 || rows.length === 0;
    };

    input.addEventListener('input', apply);
    apply();
  }

  function bindAmazonParts(root) {
    var input = root.querySelector('[data-amazon-parts-input]');
    var items = root.querySelectorAll('[data-amazon-part]');
    var empty = root.querySelector('[data-amazon-parts-empty]');
    var count = root.querySelector('[data-amazon-parts-count]');
    if (!input) return;

    var apply = function () {
      var q = normalize(input.value);
      var shown = 0;
      items.forEach(function (item) {
        var hay = normalize(item.getAttribute('data-part') + ' ' + item.getAttribute('data-models'));
        var ok = !q || hay.indexOf(q) !== -1;
        item.hidden = !ok;
        if (ok) shown += 1;
      });
      if (count) count.textContent = String(shown);
      if (empty) empty.hidden = shown !== 0 || items.length === 0;
    };

    input.addEventListener('input', apply);
    apply();
  }

  document.querySelectorAll('[data-lookup]').forEach(bind);
  document.querySelectorAll('[data-amazon-parts]').forEach(bindAmazonParts);
})();
