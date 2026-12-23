(function () {
  function normalize(s) {
    return String(s || '')
      .toUpperCase()
      .replace(/[\s\-_]/g, '');
  }

  function escapeHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function amazonUrl(part) {
    var tag = document.body.getAttribute('data-amazon-id') || '';
    var on = document.body.getAttribute('data-affiliate') === '1';
    if (!on || !tag || !part) return '';
    return 'https://www.amazon.co.jp/s?k=' + encodeURIComponent(part) + '&tag=' + encodeURIComponent(tag);
  }

  function fitLabel(fit) {
    if (fit === 'conditional') return '条件付き';
    if (fit === 'not-compatible') return '非適合';
    return '適合';
  }

  function kindLabel(kind) {
    return kind === 'compatible' ? '互換' : '純正';
  }

  function cardHtml(r) {
    var href = amazonUrl(r.partNumber);
    var cta = href
      ? '<a class="buy amz" href="' +
        escapeHtml(href) +
        '" aria-label="' +
        escapeHtml(r.partNumber + 'をAmazonで見る') +
        '" rel="nofollow sponsored noopener noreferrer" target="_blank">Amazonで見る</a>'
      : '';
    var notes = '';
    return (
      '<article class="part-card compat-card" data-lookup-row data-lookup-id="' +
      escapeHtml(r.id) +
      '" data-model="' +
      escapeHtml(r.model) +
      '" data-part="' +
      escapeHtml(r.partNumber) +
      '" data-maker="' +
      escapeHtml(r.maker) +
      '" data-name="' +
      escapeHtml(r.consumableName || '') +
      '">' +
      '<div class="part-card__main">' +
      '<div class="part-card__top">' +
      '<span class="mktag">' +
      escapeHtml(r.maker) +
      '</span>' +
      '<span class="model">' +
      escapeHtml(r.model) +
      '</span>' +
      '<span class="fit">公式確認済・' +
      escapeHtml(kindLabel(r.kind)) +
      '・' +
      escapeHtml(fitLabel(r.fit)) +
      '</span>' +
      '</div>' +
      '<div class="partline"><span class="partcode">' +
      escapeHtml(r.partNumber) +
      '</span><span>' +
      escapeHtml(r.consumableName || '') +
      '</span></div>' +
      notes +
      '<p class="part-card__meta"><a href="' +
      escapeHtml(r.sourceUrl) +
      '" rel="noopener" target="_blank">' +
      escapeHtml(r.sourceTitle) +
      '</a> <time datetime="' +
      escapeHtml(r.verifiedOn) +
      '">確認日 ' +
      escapeHtml(r.verifiedOn) +
      '</time></p>' +
      '</div>' +
      cta +
      '</article>'
    );
  }

  function bind(root) {
    var input =
      root.querySelector('[data-lookup-input]') ||
      document.querySelector('body.page-category [data-lookup-input]');
    var empty = root.querySelector('[data-lookup-empty]');
    var count = root.querySelector('[data-lookup-count]');
    var maker = '';
    if (!input && !root.querySelector('[data-maker-chip]')) return;

    var apply = function () {
      var rows = root.querySelectorAll('[data-lookup-row]');
      var q = normalize(input ? input.value : '');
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
        var makerOk = !maker || row.getAttribute('data-maker') === maker;
        var ok = makerOk && (!q || hay.indexOf(q) !== -1);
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

    if (input) {
      input.addEventListener('input', apply);
      if (input.form) {
        input.form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          apply();
        });
      }
    }
    root.querySelectorAll('[data-maker-chip]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        maker = chip.getAttribute('data-maker-chip') || '';
        root.querySelectorAll('[data-maker-chip]').forEach(function (c) {
          var on = c === chip;
          c.classList.toggle('on', on);
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        apply();
      });
    });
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

  function bindDash(root) {
    var input = document.querySelector('[data-dash-input]');
    var form = document.querySelector('[data-dash-search]');
    var list = root.querySelector('[data-dash-list]');
    var count = root.querySelector('[data-dash-count]');
    var empty = root.querySelector('[data-dash-empty]');
    var more = root.querySelector('[data-dash-more]');
    var totalEl = root.querySelector('[data-dash-total]');
    var pageSize = Number(root.getAttribute('data-page-size') || '12');
    var indexUrl = root.getAttribute('data-index') || '/parts-index.json';
    var pickupIds = String(root.getAttribute('data-pickup-ids') || '')
      .split(',')
      .filter(Boolean);
    var records = [];
    var shownLimit = pageSize;
    var pickupHtml = list ? list.innerHTML : '';

    function matches(r, q) {
      if (!q) return true;
      var hay = normalize([r.model, r.partNumber, r.maker, r.consumableName, r.category].join(' '));
      return hay.indexOf(q) !== -1;
    }

    function orderedRecords() {
      if (!pickupIds.length) return records;
      var picked = [];
      var rest = [];
      var seen = {};
      pickupIds.forEach(function (id) {
        var hit = records.find(function (r) { return r.id === id; });
        if (hit) {
          picked.push(hit);
          seen[id] = true;
        }
      });
      records.forEach(function (r) {
        if (!seen[r.id]) rest.push(r);
      });
      return picked.concat(rest);
    }

    function render() {
      var q = normalize(input ? input.value : '');
      var pool = q ? records.filter(function (r) { return matches(r, q); }) : orderedRecords();
      var slice = q ? pool : pool.slice(0, shownLimit);
      if (list) {
        if (!q && shownLimit <= pageSize && pickupHtml && records.length === 0) {
          list.innerHTML = pickupHtml;
        } else {
          list.innerHTML = slice.map(cardHtml).join('');
        }
      }
      if (count) count.textContent = String(q ? pool.length : Math.min(shownLimit, pool.length || pageSize));
      if (totalEl) totalEl.textContent = String(records.length || totalEl.textContent);
      if (empty) empty.hidden = (q ? pool.length : slice.length) !== 0;
      if (more) more.hidden = Boolean(q) || shownLimit >= (records.length || 0);
      document.querySelectorAll('[data-quick-model]').forEach(function (chip) {
        var on = input && normalize(chip.getAttribute('data-quick-model')) === normalize(input.value) && input.value;
        chip.classList.toggle('on', Boolean(on));
        chip.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    }

    function applyQuery(value) {
      if (input) input.value = value;
      shownLimit = pageSize;
      render();
      var target = document.getElementById('lookup-results');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    fetch(indexUrl)
      .then(function (res) { return res.json(); })
      .then(function (data) {
        records = Array.isArray(data.records) ? data.records : [];
        render();
      })
      .catch(function () {
        records = [];
      });

    if (input) {
      input.addEventListener('input', function () {
        shownLimit = pageSize;
        render();
      });
    }
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        render();
        var target = document.getElementById('lookup-results');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
    document.querySelectorAll('[data-quick-model]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        applyQuery(chip.getAttribute('data-quick-model') || '');
      });
    });
    if (more) {
      more.addEventListener('click', function () {
        shownLimit += pageSize;
        render();
      });
    }
  }

  document.querySelectorAll('[data-lookup]').forEach(bind);
  document.querySelectorAll('[data-amazon-parts]').forEach(bindAmazonParts);
  document.querySelectorAll('[data-dash]').forEach(bindDash);
})();
