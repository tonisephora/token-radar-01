// Token Launch Radar's dashboard. It reads window.RADAR (written beside dashboard/
// by main.ts) and renders the ranked board, its filters, a per-protocol detail view,
// the live-token peers, the peer multiples and the method. No network: every byte
// it shows is in data.js. The model sandbox recomputes implied values in the
// browser only; board.json keeps the submitted model.
(function () {
  'use strict';
  var DATA = window.RADAR;
  var meta = document.getElementById('meta');
  if (!DATA) { if (meta) meta.textContent = 'No radar data found beside this page.'; return; }

  var state = { q: '', category: 'all', chain: 'all', mintvl: 0, watchonly: false, sort: 'implied', tab: 'board', selected: null, gw: 0.4, cap: 3.0 };
  var sandboxOn = false;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtUsd(n) {
    if (n == null || !isFinite(n)) return 'n/a';
    if (Math.abs(n) >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B';
    if (Math.abs(n) >= 1e6) return '$' + (n / 1e6).toFixed(1) + 'M';
    if (Math.abs(n) >= 1e3) return '$' + Math.round(n / 1e3) + 'K';
    return '$' + Math.round(n);
  }
  function fmtFull(n) { return n == null ? 'n/a' : '$' + Math.round(n).toLocaleString('en-US'); }
  function fmtPct(n) {
    if (n == null || !isFinite(n)) return 'n/a';
    return (n > 0 ? '+' : '') + n.toFixed(2) + '%';
  }
  function fmtAge(d) {
    if (d == null) return 'unknown';
    if (d >= 365) return (d / 365).toFixed(1) + 'y';
    return Math.max(0, Math.round(d)) + 'd';
  }
  function fmtMult(m) { return (Math.round(m * 100) / 100).toFixed(2) + 'x'; }

  /** The sandbox's recompute of one row: same factors, the sliders' weight and cap. */
  function recomputed(r) {
    var mult = Math.min(r.category_multiple, state.cap);
    var g = 1 + (r.growth_pct / 100) * state.gw;
    return Math.max(1, Math.round(r.tvl_usd * mult * g * r.maturity_multiplier * r.chain_multiplier));
  }
  function shownValue(r) { return sandboxOn ? recomputed(r) : r.implied_value_usd; }

  var $ = function (id) { return document.getElementById(id); };

  // ---- header, stats, filter options -------------------------------------
  meta.textContent = 'Snapshot ' + DATA.as_of + ' · ' + DATA.board_size + ' pre-token protocols ranked · ' +
    DATA.watchlist_size + ' on the watchlist · ' + DATA.live_size + ' live-token peers priced';
  $('src').textContent = DATA.source;
  var top10 = DATA.rows.slice(0, 10).reduce(function (s, r) { return s + r.implied_value_usd; }, 0);
  $('stats').innerHTML =
    stat(DATA.board_size, 'protocols ranked') +
    stat(DATA.watchlist_size, 'on the watchlist') +
    stat(fmtUsd(top10), 'implied value, top 10') +
    stat(fmtMult(DATA.global_multiple), 'global peer multiple');
  function stat(v, label) { return '<div class="stat"><b>' + esc(v) + '</b><span>' + esc(label) + '</span></div>'; }

  var cats = {}, chains = {};
  DATA.rows.forEach(function (r) {
    cats[r.category || '(no category)'] = 1;
    r.chains.forEach(function (c) { chains[c] = 1; });
  });
  fillSelect($('category'), Object.keys(cats).sort());
  fillSelect($('chain'), Object.keys(chains).sort());
  function fillSelect(sel, values) {
    values.forEach(function (v) {
      var o = document.createElement('option');
      o.value = v; o.textContent = v;
      sel.appendChild(o);
    });
  }
  $('global-mult').textContent = fmtMult(DATA.global_multiple);

  // ---- tabs ----------------------------------------------------------------
  document.querySelectorAll('.tabs button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      state.tab = btn.getAttribute('data-tab');
      document.querySelectorAll('.tabs button').forEach(function (b) { b.classList.toggle('active', b === btn); });
      ['board', 'live', 'peers', 'method'].forEach(function (t) {
        $('view-' + t).hidden = t !== state.tab;
      });
    });
  });

  // ---- filtering, sorting, rendering ---------------------------------------
  function visibleRows() {
    var q = state.q.trim().toLowerCase();
    var rows = DATA.rows.filter(function (r) {
      if (q && r.name.toLowerCase().indexOf(q) < 0 && r.slug.toLowerCase().indexOf(q) < 0) return false;
      if (state.category !== 'all' && (r.category || '(no category)') !== state.category) return false;
      if (state.chain !== 'all' && r.chains.indexOf(state.chain) < 0) return false;
      if (state.watchonly && !r.on_watchlist) return false;
      if (r.tvl_usd < state.mintvl) return false;
      return true;
    });
    var by = {
      implied: function (a, b) { return shownValue(b) - shownValue(a); },
      tvl: function (a, b) { return b.tvl_usd - a.tvl_usd; },
      growth: function (a, b) { return (b.change_7d == null ? -1e9 : b.change_7d) - (a.change_7d == null ? -1e9 : a.change_7d); },
      age: function (a, b) { return (b.age_days == null ? -1 : b.age_days) - (a.age_days == null ? -1 : a.age_days); },
      name: function (a, b) { return a.name < b.name ? -1 : 1; },
    }[state.sort] || function (a, b) { return a.rank - b.rank; };
    rows.sort(function (a, b) { return by(a, b) || (a.rank - b.rank); });
    return rows;
  }

  function renderBoard() {
    var rows = visibleRows();
    $('count').textContent = 'Showing ' + rows.length + ' of ' + DATA.rows.length + ' ranked protocols' +
      (sandboxOn ? ' · sandbox active: growth weight ' + state.gw.toFixed(2) + ', multiple cap ' + state.cap.toFixed(2) + 'x — values recomputed, board.json unchanged' : '');
    $('rows').innerHTML = rows.map(function (r) {
      var ch = r.chains.slice(0, 2).join(', ') + (r.chains.length > 2 ? ' +' + (r.chains.length - 2) : '');
      return '<tr data-slug="' + esc(r.slug) + '">' +
        '<td class="num">' + r.rank + '</td>' +
        '<td><b>' + esc(r.name) + '</b>' + (r.on_watchlist ? ' <span class="tag watch">watchlist</span>' : '') + '</td>' +
        '<td>' + esc(r.category || '—') + '</td>' +
        '<td class="chains">' + esc(ch || '—') + '</td>' +
        '<td class="num">' + fmtUsd(r.tvl_usd) + '</td>' +
        '<td class="num ' + (r.change_7d == null ? '' : r.change_7d < 0 ? 'down' : 'up') + '">' + fmtPct(r.change_7d) + '</td>' +
        '<td class="num"><b>' + fmtUsd(shownValue(r)) + '</b></td>' +
        '<td class="num">' + fmtMult(r.category_multiple) + '</td>' +
        '<td><span class="conf ' + r.confidence + '">' + r.confidence + '</span></td></tr>';
    }).join('');
  }

  function renderLive() {
    $('live-rows').innerHTML = DATA.live.map(function (p) {
      var mult = p.tvl_usd > 0 && p.mcap_usd != null ? p.mcap_usd / p.tvl_usd : null;
      return '<tr><td><b>' + esc(p.name) + '</b></td><td>' + esc(p.category || '—') + '</td>' +
        '<td class="num">' + fmtUsd(p.tvl_usd) + '</td><td class="num">' + fmtUsd(p.mcap_usd) + '</td>' +
        '<td class="num">' + (mult == null ? 'n/a' : fmtMult(mult)) + '</td>' +
        '<td class="num ' + (p.change_7d == null ? '' : p.change_7d < 0 ? 'down' : 'up') + '">' + fmtPct(p.change_7d) + '</td></tr>';
    }).join('');
  }

  function renderPeers() {
    $('peer-rows').innerHTML = DATA.peers.map(function (p) {
      return '<tr><td>' + esc(p.category) + '</td><td class="num">' + p.peers + '</td><td class="num">' + fmtMult(p.median_multiple) + (p.fallback ? ' <span class="tag">global fallback</span>' : '') + '</td></tr>';
    }).join('');
  }

  // ---- detail view ----------------------------------------------------------
  function openDetail(slug) {
    var r = null;
    for (var i = 0; i < DATA.rows.length; i++) if (DATA.rows[i].slug === slug) r = DATA.rows[i];
    if (!r) return;
    state.selected = slug;
    var peers = DATA.live.filter(function (p) { return p.category === r.category; }).slice(0, 5);
    var peerHtml = peers.length ? '<table class="work"><thead><tr><th>Live peer</th><th>Market cap</th><th>MCap / TVL</th></tr></thead><tbody>' +
      peers.map(function (p) {
        var m = p.tvl_usd > 0 && p.mcap_usd != null ? p.mcap_usd / p.tvl_usd : null;
        return '<tr><td>' + esc(p.name) + '</td><td class="num">' + fmtUsd(p.mcap_usd) + '</td><td class="num">' + (m == null ? 'n/a' : fmtMult(m)) + '</td></tr>';
      }).join('') + '</tbody></table>'
      : '<p class="fine">No live-token peer in this category — the row falls back to the global median multiple.</p>';
    $('d-body').innerHTML =
      '<h2 id="d-name">' + esc(r.name) + '</h2>' +
      '<p class="sub">Rank #' + r.rank + ' · ' + esc(r.category || 'no category') + ' · ' + esc(r.chains.join(', ') || 'no chain') +
      ' · listed ' + (r.listed_at || 'unknown') + ' · ' + (r.on_watchlist ? 'on the watchlist' : 'below the watchlist floor') + '</p>' +
      '<div class="kv">' +
      '<div><b>' + fmtFull(r.implied_value_usd) + '</b><span>implied value</span></div>' +
      '<div><b>' + fmtUsd(r.tvl_usd) + '</b><span>TVL</span></div>' +
      '<div><b>' + fmtPct(r.change_7d) + '</b><span>TVL, 7 days</span></div>' +
      '<div><b>' + fmtAge(r.age_days) + '</b><span>tracked for</span></div>' +
      '<div><b>' + fmtMult(r.category_multiple) + '</b><span>peer multiple (' + r.category_peers + (r.category_peers === 1 ? ' peer' : ' peers') + ')</span></div>' +
      '<div><b>' + r.confidence + '</b><span>confidence</span></div></div>' +
      (r.risk_flags.length ? '<div class="flags">' + r.risk_flags.map(function (f) { return '<span class="flag">' + esc(f) + '</span>'; }).join('') + '</div>' : '') +
      '<h3>How the value is worked out</h3>' +
      '<table class="work"><tbody>' +
      '<tr><td>TVL</td><td class="num">' + fmtFull(r.tvl_usd) + '</td></tr>' +
      '<tr><td>&times; peer multiple (' + esc(r.category || 'no category') + ', ' + r.category_peers + (r.category_peers === 1 ? ' live peer' : ' live peers') + ')</td><td class="num">' + fmtMult(r.category_multiple) + '</td></tr>' +
      '<tr><td>&times; growth (' + fmtPct(r.growth_pct) + ' over 7 days, weight 0.40)</td><td class="num">' + r.growth_multiplier.toFixed(2) + '&times;</td></tr>' +
      '<tr><td>&times; maturity (' + fmtAge(r.age_days) + ' tracked)</td><td class="num">' + r.maturity_multiplier.toFixed(2) + '&times;</td></tr>' +
      '<tr><td>&times; chains (' + r.chains.length + ' chain' + (r.chains.length === 1 ? '' : 's') + ')</td><td class="num">' + r.chain_multiplier.toFixed(2) + '&times;</td></tr>' +
      '<tr><td><b>= implied value</b></td><td class="num"><b>' + fmtFull(r.implied_value_usd) + '</b></td></tr>' +
      '</tbody></table>' +
      '<h3>Farm plan — seven steps</h3><ol>' +
      r.farm_steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' +
      '<h3>Live-token peers in this category</h3>' + peerHtml;
    $('detail').hidden = false;
    document.body.style.overflow = 'hidden';
  }
  function closeDetail() {
    $('detail').hidden = true;
    document.body.style.overflow = '';
    state.selected = null;
  }

  // ---- events ---------------------------------------------------------------
  $('q').addEventListener('input', function (e) { state.q = e.target.value; renderBoard(); });
  $('category').addEventListener('change', function (e) { state.category = e.target.value; renderBoard(); });
  $('chain').addEventListener('change', function (e) { state.chain = e.target.value; renderBoard(); });
  $('mintvl').addEventListener('change', function (e) { state.mintvl = Number(e.target.value); renderBoard(); });
  $('watchonly').addEventListener('change', function (e) { state.watchonly = e.target.checked; renderBoard(); });
  $('sort').addEventListener('change', function (e) { state.sort = e.target.value; renderBoard(); });
  document.querySelectorAll('#board thead th[data-sort]').forEach(function (th) {
    th.addEventListener('click', function () {
      var map = { rank: 'implied', name: 'name', category: 'implied', tvl: 'tvl', growth: 'growth', implied: 'implied' };
      state.sort = map[th.getAttribute('data-sort')] || 'implied';
      $('sort').value = state.sort;
      renderBoard();
    });
  });
  $('rows').addEventListener('click', function (e) {
    var tr = e.target.closest('tr[data-slug]');
    if (tr) openDetail(tr.getAttribute('data-slug'));
  });
  $('d-close').addEventListener('click', closeDetail);
  $('detail').addEventListener('click', function (e) { if (e.target === $('detail')) closeDetail(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDetail(); });

  function syncSandbox() {
    sandboxOn = Number($('gw').value) !== 0.4 || Number($('cap').value) !== 3.0;
    state.gw = Number($('gw').value);
    state.cap = Number($('cap').value);
    $('gw-val').textContent = state.gw.toFixed(2);
    $('cap-val').textContent = state.cap.toFixed(2) + '×';
    renderBoard();
  }
  $('gw').addEventListener('input', syncSandbox);
  $('cap').addEventListener('input', syncSandbox);
  $('sandbox-reset').addEventListener('click', function () {
    $('gw').value = '0.4'; $('cap').value = '3';
    syncSandbox();
  });

  renderBoard();
  renderLive();
  renderPeers();
})();
