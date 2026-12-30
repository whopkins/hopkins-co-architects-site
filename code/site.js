{
  const SITE = window.SITE,
    H = SITE.homes,
    LABELS = SITE.labels,
    FIRM = SITE.firm,
    CONTACT = SITE.contact,
    FRONT = SITE.front,
    C = 8,
    $ = (s, r = document) => r.querySelector(s),
    main = $('#main');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';'),
    slug = (s) =>
      s
        .toLowerCase()
        .replace(/[^a-z]+/g, '-')
        .replace(/^-|-$/g, '');
  const named = (list, key) => Object.fromEntries(list.filter((x) => x[key]).map((x) => [x.name, x[key]]));
  const ST = Object.fromEntries(SITE.styles.map((x) => [x.name, x])),
    PG = named([...LABELS.rooms, ...LABELS.details], 'book_page');
  const OLD = Object.fromEntries(SITE.styles.flatMap((x) => (x.old_names || []).map((o) => [slug(o), slug(x.name)])));
  const NAMES = Object.keys(ST),
    by = Object.fromEntries(H.map((h) => [h.id, h]));
  // Every photo as a flat list: home, position in home, view, room, elements
  const P = H.flatMap((h) => h.p.map((p, j) => ({ h, j, k: p[0], v: p[1], r: p[2], e: p[3] })));
  const VIEW = Object.fromEntries(LABELS.shows.filter((x) => x.filter_name).map((x) => [x.name, x.filter_name]));
  const SET = named(SITE.settings, 'summary');
  // Names used when a photo links to every other photo like it
  const ALL = named([...LABELS.shows, ...LABELS.rooms, ...LABELS.details], 'plural');
  const COUNT = {};
  P.forEach((p) =>
    new Set([p.v === 'Facade' ? p.v : '', p.r, ...p.e]).forEach((x) => (COUNT[x] = (COUNT[x] || 0) + 1)),
  );
  // Some details lead with chosen photos (first_photo_ids in content/photo-labels.yml), then other indoor ones
  const LEAD = named(LABELS.details, 'first_photo_ids');
  const ordered = (ps) => {
    const lead = F.e.size === 1 && !F.r.size && LEAD[[...F.e][0]];
    if (!lead) return ps;
    const rank = (p) => {
      const i = lead.indexOf(p.k);
      return i >= 0 ? i : p.v === 'Interior' ? 1000 : 2000;
    };
    return [...ps].sort((a, b) => rank(a) - rank(b));
  };
  // The design file: photo numbers a visitor saved, kept in this browser
  const PK = new Map(P.map((p) => [p.k, p])),
    store = (k, v) => {
      try {
        if (v === undefined) return localStorage.getItem(k);
        localStorage.setItem(k, v);
      } catch {
        return null;
      }
    };
  const saved = new Set(
    (store('hopkins-file') || '')
      .split('.')
      .map(Number)
      .filter((k) => PK.has(k)),
  );
  let note = store('hopkins-note') || '';
  const saveBtn = (k, cls = '') => `<button class="save ${cls}" data-save="${k}"></button>`;
  const marks = () => {
    document.querySelectorAll('[data-save]').forEach((b) => {
      const on = saved.has(+b.dataset.save),
        m = b.classList.contains('mini');
      b.setAttribute('aria-pressed', on);
      // Smaller screens leave out "Personal" so the button fits
      b.innerHTML = m
        ? on
          ? '✓'
          : '+'
        : `${on ? '✓ In' : '+ Save to'} <span class="more">Personal </span>Design File`;
      const t = on ? 'Remove from Personal Design File' : 'Save to Personal Design File';
      b.title = t;
      if (m) b.setAttribute('aria-label', t);
    });
    const f = $('.filelink');
    f.classList.toggle('has', saved.size > 0);
    $('b', f).textContent = saved.size || '';
  };
  const toggle = (k) => {
    saved.has(k) ? saved.delete(k) : saved.add(k);
    store('hopkins-file', [...saved].join('.'));
    marks();
    if (saved.has(k)) firstSave();
  };
  // The first time a visitor saves a photo, say where it went
  const tip = $('#tip');
  let told = store('hopkins-tip'),
    hide;
  const firstSave = () => {
    if (told) return;
    told = '1';
    store('hopkins-tip', told);
    tip.innerHTML = `<p>Saved to your Personal Design File. You may send your selections to the firm at any time.</p>${$('.full') ? '' : '<a href="#file">View</a>'}<button aria-label="Close">×</button>`;
    $('.full')?.append(tip);
    tip.inert = false;
    tip.classList.add('on');
    hide = setTimeout(closeTip, 12000);
  };
  const closeTip = () => {
    clearTimeout(hide);
    tip.classList.remove('on');
    tip.innerHTML = '';
  };
  tip.onclick = (e) => {
    if (e.target.closest('a,button')) setTimeout(closeTip);
  };
  // Drawing and photo of the same house, with a line to drag between them
  const pair = (h, f) => `homes/${h.id}/${f}.webp?v=${h.d[3]}`;
  const compare = (h) =>
    `<div class="cmp" style="--ar:${h.d[0] / h.d[1]}"><img src="${pair(h, 'drawing-photo')}" alt="Photo of ${esc(h.t)}" width="${h.d[0]}" height="${h.d[1]}" loading="lazy"><img class="dr" src="${pair(h, 'drawing')}" alt="Drawing of ${esc(h.t)}" width="${h.d[0]}" height="${h.d[1]}" loading="lazy"><span>The Rendering</span><span>The Finished Home</span><i></i><input type="range" min="0" max="100" step="0.2" value="50" aria-label="Slide between the rendering and the finished home"></div>`;
  document.addEventListener('input', (e) => {
    if (e.target.matches('.cmp input')) e.target.parentNode.style.setProperty('--x', e.target.value + '%');
  });
  const F = { s: new Set(), w: new Set(), r: new Set(), e: new Set(), v: new Set() };
  let mode = 'homes',
    list = H,
    open = { s: 1, w: 1, r: 1 },
    scroll = 0,
    cur = '',
    from = '',
    shown = 0,
    stop = () => {};
  const GROUPS = [
    ['s', 'Style', NAMES, (p) => [p.h.s]],
    ['w', 'Setting', Object.keys(SET), (p) => p.h.w],
    ['r', 'Room', LABELS.rooms.map((x) => x.name), (p) => [p.r]],
    [
      'e',
      'Design Element',
      LABELS.details.map((x) => x.name).filter((k) => P.some((p) => p.e.includes(k))),
      (p) => p.e,
    ],
    ['v', 'View', Object.keys(VIEW), (p) => [p.v]],
  ];
  const GET = Object.fromEntries(GROUPS.map((g) => [g[0], g[3]]));
  const hit = (p, skip) => GROUPS.every(([k]) => k === skip || !F[k].size || GET[k](p).some((x) => F[k].has(x)));
  const bg = (h, j) => {
    const n = h.p.length,
      c = Math.min(C, n),
      r = Math.ceil(n / C);
    return `background-image:url(${thumbs(h)});background-size:${c * 100}% ${r * 100}%;background-position:${c > 1 ? ((j % C) / (c - 1)) * 100 : 0}% ${r > 1 ? (Math.floor(j / C) / (r - 1)) * 100 : 0}%`;
  };
  const CAPTION = named(LABELS.shows, 'caption');
  const lab = (p) => p.r || CAPTION[p.v] || p.v || 'Photo';
  // Where the pictures are. AT finds the home and photo for a photo's id.
  const AT = new Map(H.flatMap((h) => h.p.map((p) => [p[0], [h, p]])));
  const large = (k) => {
    const [h, p] = AT.get(k);
    return `homes/${h.id}/photos/${p[6]}?v=${h.v}`;
  };
  const src = (k) => {
    const [h, p] = AT.get(k);
    return p[5] ? `generated/small-photos/${h.id}/${p[6]}?v=${h.v}` : large(k);
  };
  const cover = (h) => `generated/covers/${h.id}.webp?v=${h.v}`,
    thumbs = (h) => `generated/thumbnails/${h.id}.webp?v=${h.v}`;
  // The part of a photo to keep when a frame crops it
  const keep = (p) => (p[7] === undefined ? '' : `object-position:${p[7]}% ${p[7]}%`);
  const best = (p) => (p[5] ? large(p[0]) : src(p[0])),
    sub = (h) => (h.s ? h.sub : 'Style to Be Confirmed'),
    plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const cardHTML = (h) =>
    `<a class="card" href="#home-${h.id}" data-id="${h.id}"><span class="shot"><img src="${cover(h)}" alt="${esc(h.t)}" loading="lazy" width="560" height="420"><i hidden></i></span><b>${esc(h.t)}</b><small>${esc(sub(h))}</small></a>`;

  // The drawings on the front page: flipAt is the one showing, kept while the visitor looks around
  let flipAt = 0;
  function turning(DR) {
    const box = $('.turn'),
      N = DR.length,
      pics = [...main.querySelectorAll('.cmp img')];
    const load = (h) => {
      const m = ['drawing-photo', 'drawing'].map((f) => {
        const x = new Image();
        x.src = pair(h, f);
        return x;
      });
      return Promise.all(m.map((x) => x.decode().catch(() => {})));
    };
    const label = () => {
      const h = DR[flipAt];
      box.querySelectorAll('[data-turn]').forEach((b, i) => b.setAttribute('aria-pressed', i === flipAt));
      $('.flip span', box).textContent = `${flipAt + 1} of ${N}`;
      $('.now', box).innerHTML = `<a href="#home-${h.id}">See All Photos of This Home</a><b>${esc(h.t)}</b>`;
    };
    const turn = async (n) => {
      flipAt = (n + N) % N;
      const h = DR[flipAt];
      label();
      await load(h);
      if (DR[flipAt] !== h) return;
      // Both pictures change together, so a drawing never sits beside the wrong house
      ['drawing-photo', 'drawing'].forEach((f, i) => {
        pics[i].src = pair(h, f);
        pics[i].alt = `${i ? 'Drawing' : 'Photo'} of ${h.t}`;
      });
      load(DR[(flipAt + 1) % N]);
    };
    box.onclick = (e) => {
      const b = e.target.closest('button');
      if (b) turn(b.dataset.turn ? +b.dataset.turn : flipAt + +b.dataset.by);
    };
    label();
  }
  function start() {
    const S = FRONT.big_photos.map((x) => [
        by[x.home],
        best(by[x.home].p.find((p) => p[6] === x.photo) || by[x.home].p[0]),
        x.position ?? 50,
      ]),
      DR = [by[FRONT.drawing], ...H.filter((h) => h.d && h.id !== FRONT.drawing)];
    const T = SITE.styles.filter((x) => x.picture_from).map((x) => [x.name, x.picture_from]);
    const R = FRONT.look_closer.map((x) => [x.label, x.home, x.title]);
    const find = (h, x) =>
      by[h].p
        .filter((p) => p[2] === x || p[3].includes(x))
        .sort(
          (a, b) =>
            (b[1] === (x === 'Porches and Verandas' ? 'Outdoor Living' : 'Interior')) -
            (a[1] === (x === 'Porches and Verandas' ? 'Outdoor Living' : 'Interior')),
        )[0];
    main.innerHTML = `<h1 class="skip">The Hopkins Company Architects</h1><div class="hero">${S.map(([h, u, y], n) => `<a href="#home-${h.id}" class="${n ? '' : 'on'}" ${n ? 'tabindex="-1"' : ''}><img src="${u}" style="object-position:50% ${y}%" alt="${esc(h.t)}" ${n ? 'loading="lazy"' : 'fetchpriority="high"'}><span>${esc(h.t)}<small>${esc(sub(h))}</small></span></a>`).join('')}<div class="dots">${S.map(([h], n) => `<button data-dot="${n}" aria-pressed="${!n}" aria-label="Show ${esc(h.t)}"><i></i></button>`).join('')}</div></div>
<section class="say short wrap wide"><p>“Every home that we create will be an individual architectural expression of our Clients’ aesthetic preferences.”</p><cite>George Hopkins, Jr.</cite></section>
<section class="sec wrap wide draw"><h2>From Drawing to Finished Home</h2><p>Move the line across the picture to compare the architect’s drawing with the completed home.</p>${compare(DR[flipAt])}<div class="turn"><p class="names">${DR.map((h, n) => `<button data-turn="${n}">${esc(h.t)}</button>`).join('')}</p><p class="now" aria-live="polite"></p><div class="flip"><button data-by="-1" aria-label="Previous drawing">←</button><span></span><button data-by="1" aria-label="Next drawing">→</button></div></div></section>
<section class="sec wrap wide"><h2>Browse by Style</h2><div class="styles">${T.map(([s, i]) => `<a href="#style-${slug(s)}"><span class="shot"><img src="${cover(by[i])}" alt="" loading="lazy"></span><b>${esc(s)}</b><small>${plural(H.filter((h) => h.s === s).length, 'Home')}</small></a>`).join('')}</div></section>
<section class="sec wrap wide"><h2>Browse by Setting</h2><div class="styles three">${SITE.settings
      .filter((x) => x.picture_from)
      .map((x) => [x.name, x.picture_from])
      .map(
        ([s, i]) =>
          `<a href="#setting-${slug(s)}"><span class="shot"><img src="${cover(by[i])}" alt="" loading="lazy"></span><b>${s}</b><small>${plural(H.filter((h) => h.w.includes(s)).length, 'Home')}</small></a>`,
      )
      .join('')}</div></section>
<section class="sec wrap wide"><h2>Look Closer</h2><div class="rooms">${R.map(([x, h, n]) => `<a href="#photos-${slug(x)}"><img src="${best(find(h, x))}" style="${keep(find(h, x))}" alt="" loading="lazy"><span>${n}</span></a>`).join('')}</div></section>
<section class="sec wrap wide together"><h2>${esc(PLAN.title)}</h2><ol>${PLAN.steps.map((x) => `<li>${esc(x.title)}</li>`).join('')}</ol><a class="btn" href="#planning">See the Six Steps</a></section>
<section class="band"><div class="wrap wide"><img src="images/book-cover.webp" alt="Cover of Creating Your Architectural Style" width="424" height="424" loading="lazy"><div><h2>Creating Your Architectural Style</h2><p>George Hopkins’ book explains how to plan a fine home, how to recognize each architectural style, and how rooms and details come together.</p><a class="btn" href="#book">Look Inside the Book</a></div></div></section>`;
    turning(DR);
    const A = [...main.querySelectorAll('.hero a')],
      D = [...main.querySelectorAll('.dots button')];
    let n = 0,
      t;
    const go = (x) => {
      n = x;
      A.forEach((a, i) => {
        a.classList.toggle('on', i === n);
        a.tabIndex = i === n ? 0 : -1;
      });
      D.forEach((d, i) => d.setAttribute('aria-pressed', i === n));
    };
    const play = () => {
      clearInterval(t);
      if (!matchMedia('(prefers-reduced-motion:reduce)').matches) t = setInterval(() => go((n + 1) % A.length), 6000);
    };
    play();
    D.forEach(
      (d, i) =>
        (d.onclick = () => {
          go(i);
          clearInterval(t);
        }),
    );
    const box = $('.hero');
    box.onmouseenter = () => clearInterval(t);
    box.onmouseleave = play;
    stop = () => clearInterval(t);
  }

  const tile = (p) =>
    `<div class="ph"><a href="#home-${p.h.id}--${p.j + 1}"><span class="shot"><i style="${bg(p.h, p.j)}"></i></span><small>${esc(p.h.t)}</small></a>${saveBtn(p.k, 'mini')}</div>`;
  function portfolio() {
    main.innerHTML = `<div class="wrap wide port"><aside class="side" aria-label="Filters"></aside><section><div class="res" aria-live="polite"></div><div class="about" hidden></div><div class="cards">${H.map(cardHTML).join('')}</div><div class="photos" hidden></div><p class="none" hidden>No homes or photographs match every filter selected. Remove a filter to see more.</p></section></div>`;
    $('.side').innerHTML =
      `<div class="seg"><button data-mode="homes">Homes</button><button data-mode="photos">Photos</button></div><button id="fbtn" aria-expanded="false">Filters</button><div class="opts">${GROUPS.map(([k, t, o]) => `<details data-g="${k}" ${open[k] || F[k].size ? 'open' : ''}><summary>${t}</summary>${o.map((x) => `<button class="f" data-k="${k}" data-x="${esc(x)}">${esc(VIEW[x] || x)}<span></span></button>`).join('')}</details>`).join('')}</div>`;
    $('.side').ontoggle = 0;
    main.querySelectorAll('.side details').forEach((d) => (d.ontoggle = () => (open[d.dataset.g] = d.open)));
    $('#fbtn').onclick = (e) => e.target.setAttribute('aria-expanded', $('.side').classList.toggle('open'));
    paint();
  }
  function paint() {
    const ps = ordered(P.filter((p) => hit(p))),
      first = new Map();
    ps.forEach((p) => first.has(p.h) || first.set(p.h, p));
    const deep = F.r.size || F.e.size || F.v.size;
    list = ps.length && ordered(ps) !== ps ? [...first.keys()] : H.filter((h) => first.has(h));
    shown = ps.length;
    main.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === mode));
    for (const [k, , , get] of GROUPS) {
      const m = new Map();
      for (const p of P)
        if (hit(p, k))
          for (const x of get(p)) {
            if (!m.has(x)) m.set(x, new Set());
            m.get(x).add(mode === 'homes' ? p.h : p);
          }
      main.querySelectorAll(`.f[data-k=${k}]`).forEach((b) => {
        const n = m.get(b.dataset.x)?.size || 0,
          on = F[k].has(b.dataset.x);
        b.lastChild.textContent = n;
        b.setAttribute('aria-pressed', on);
        b.disabled = !n && !on;
      });
    }
    const on = GROUPS.flatMap(([k]) => [...F[k]].map((x) => [k, x]));
    $('.res').innerHTML =
      `<h1>${mode === 'homes' ? plural(list.length, 'Home') : plural(ps.length, 'Photo')}</h1>${on.map(([k, x]) => `<button class="chip" data-k="${k}" data-x="${esc(x)}" aria-label="Remove ${esc(VIEW[x] || x)}">${esc(VIEW[x] || x)}</button>`).join('')}${on.length ? '<button class="chip all" data-clear>Clear All</button>' : ''}`;
    const s = F.s.size === 1 && [...F.s][0],
      x = !s && F.r.size + F.e.size === 1 && [...F.r, ...F.e][0],
      ab = $('.about');
    w = !s && !x && F.w.size === 1 && [...F.w][0];
    ab.hidden = !(s || w || (x && PG[x]));
    if (s) {
      const { summary: t, book_quote: q, book_page: n } = ST[s];
      ab.innerHTML = `<p>${q ? `<q>${esc(q)}</q>` : esc(t)}</p>${n ? `<small><a href="#book-${n}">Read about this style on page ${n} of George Hopkins’ book</a></small>` : ''}`;
    } else if (w) ab.innerHTML = `<p>${SET[w]}</p>`;
    else if (x && PG[x])
      ab.innerHTML = `<p><a href="#book-${PG[x]}">Read George Hopkins on ${esc((ALL[x] || x).toLowerCase())}, page ${PG[x]} of the book</a></p>`;
    const cards = $('.cards'),
      ph = $('.photos');
    cards.hidden = mode !== 'homes';
    ph.hidden = mode !== 'photos';
    $('.none').hidden = ps.length > 0;
    if (mode === 'homes')
      cards.append(
        ...[...cards.children].sort(
          (a, b) => (list.indexOf(by[a.dataset.id]) + 1 || 99) - (list.indexOf(by[b.dataset.id]) + 1 || 99),
        ),
      );
    if (mode === 'homes')
      for (const a of cards.children) {
        const p = first.get(by[a.dataset.id]);
        a.hidden = !p;
        if (!p) continue;
        const i = $('i', a);
        i.hidden = !deep;
        if (deep) {
          i.style.cssText = bg(p.h, p.j);
          a.href = `#home-${p.h.id}--${p.j + 1}`;
        } else a.href = `#home-${p.h.id}`;
      }
    else ph.innerHTML = ps.map(tile).join('');
    marks();
    cards.style.display = cards.hidden ? 'none' : '';
    ph.style.display = ph.hidden ? 'none' : '';
  }

  // Links to pages of the book, such as "pages 13, 50 and 207"
  const pageLinks = (a) => {
    const l = [...a].sort((x, y) => x - y).map((n) => `<a href="#book-${n}">${n}</a>`);
    return l.length > 1 ? `pages ${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : `page ${l[0]}`;
  };
  // Shows d over the whole screen until ×, Escape or the back button. Returns the way to close it.
  const overlay = (d, label, closed) => {
    const rest = [...document.body.children];
    let done = 0;
    d.classList.add('full');
    d.tabIndex = -1;
    d.setAttribute('role', 'dialog');
    d.setAttribute('aria-modal', 'true');
    d.setAttribute('aria-label', label);
    const end = () => {
      if (done) return;
      done = 1;
      removeEventListener('popstate', end);
      removeEventListener('keydown', key);
      document.removeEventListener('fullscreenchange', change);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      d.remove();
      rest.forEach((x) => (x.inert = false));
      if (history.state?.full) history.back();
      closed();
    };
    const key = (e) => {
      if (e.key === 'Escape') end();
    };
    const change = () => {
      if (!document.fullscreenElement) end();
    };
    document.body.append(d);
    rest.forEach((x) => (x.inert = true));
    $('.x', d).onclick = end;
    d.focus();
    history.pushState({ full: 1 }, '');
    addEventListener('popstate', end);
    addEventListener('keydown', key);
    if (d.requestFullscreen)
      d.requestFullscreen()
        .then(() => (done ? document.exitFullscreen() : document.addEventListener('fullscreenchange', change)))
        .catch(() => {});
    return end;
  };
  let shownHome = '',
    seen = '';
  function home(id, at) {
    const h = by[id];
    if (!h) return location.replace('#portfolio');
    shownHome = id;
    if (!list.includes(h)) list = H;
    const n = list.indexOf(h),
      L = list.length,
      pv = list[(n - 1 + L) % L],
      nx = list[(n + 1) % L],
      N = h.p.length;
    const tags = new Map();
    h.p.forEach((p, j) =>
      [p[1] === 'Facade' ? 'Facade' : '', p[2], ...p[3]].filter(Boolean).forEach((x) => tags.has(x) || tags.set(x, j)),
    );
    const more = H.filter((x) => x.s === h.s && x !== h),
      near = h.s
        ? [...more, ...more]
            .slice(H.filter((x) => x.s === h.s).indexOf(h) % Math.max(1, more.length))
            .filter((x, i, a) => a.indexOf(x) === i)
            .slice(0, 5)
        : [];
    main.innerHTML = `<div class="wrap wide"><a class="back" href="#${from || 'portfolio'}"><span aria-hidden="true">←</span> ${from ? 'Personal Design File' : mode === 'photos' && list !== H && shown < P.length ? `Back to ${plural(shown, 'Photo')}` : L < H.length ? `Back to ${plural(L, 'Home')}` : 'Portfolio'}</a>
<div class="ttl top-ttl"><div><div class="tags">${h.s ? `<a class="sty" href="#style-${slug(h.s)}" title="See every home in this style">${esc(h.sub)}</a>` : '<span class="sty">Style to be confirmed</span>'}${h.w.map((x) => `<a class="sty" href="#setting-${slug(x)}" title="See every home ${x.toLowerCase()}">${x}</a>`).join('')}</div><h1>${esc(h.t)}</h1></div>${L > 1 ? `<nav class="flip" aria-label="Browse homes"><a href="#home-${pv.id}" data-id="${pv.id}" aria-label="Previous home, ${esc(pv.t)}" title="${esc(pv.t)}">←</a><span>${n + 1} of ${L}</span><a href="#home-${nx.id}" data-id="${nx.id}" aria-label="Next home, ${esc(nx.t)}" title="${esc(nx.t)}">→</a></nav>` : ''}</div>
<div class="view${N > 1 ? '' : ' one'}"><div class="pane"><div class="keep" style="--min:${Math.min(...h.p.map((p) => p[4] / 600)).toFixed(3)};--mh:${Math.max(...h.p.map((p) => p[5] || 600))}px"><div class="stage"><img alt="" id="big" draggable="false">${N > 1 ? '<button class="arr" id="prev" aria-label="Previous photo">‹</button><button class="arr" id="next" aria-label="Next photo">›</button>' : ''}</div><div class="under"><p class="cap" aria-live="polite"></p><p class="see"></p><span class="acts">${saveBtn(0)}<button id="full">Full Screen</button></span></div></div></div>
<div class="tiles">${N > 1 ? h.p.map((p, j) => `<button data-j="${j}" style="${bg(h, j)}" aria-label="Photo ${j + 1}, ${esc(lab({ v: p[1], r: p[2] }))}" title="${esc(lab({ v: p[1], r: p[2] }))}"></button>`).join('') : ''}</div></div>
${h.d ? `<section class="sec draw" id="drawing"><h2>From Drawing to Finished Home</h2><p>Move the line across the picture to compare the architect’s drawing with the completed home.${h.d[2] ? ` The drawing is from <a href="#book-${h.d[2]}">page ${h.d[2]} of George Hopkins’ book</a>.` : ''}</p>${compare(h)}</section>` : ''}
<div class="info${h.note ? '' : ' solo'}">${h.note ? `<section class="note"><h2>From the Architect</h2>${h.note.map((x) => `<p>${esc(x)}</p>`).join('')}${h.np.length ? `<p class="from">From ${pageLinks(h.np)} of George Hopkins’ book</p>` : '<img src="images/george-hopkins-signature.png" alt="Signed, George Hopkins" width="200">'}</section>` : ''}<section><h2>Find in This Home</h2><div class="jump">${[...tags].map(([x, j]) => `<button data-j="${j}">${esc(x)}</button>`).join('')}</div>${h.bp ? `<h2>See This Home in the Book</h2><div class="jump"><span>${h.bp.length > 1 ? 'Pages' : 'Page'}</span>${h.bp.map((n) => `<a href="#book-${n}" aria-label="Page ${n}">${n}</a>`).join('')}</div>` : ''}</section></div>
${near.length ? `<section class="sec"><h2>${h.s === 'Other' ? 'Also in Other' : `More ${esc(h.s)} Homes`}</h2><div class="cards near">${near.map(cardHTML).join('')}</div></section>` : ''}
${
  L > 1
    ? `<nav class="nb" aria-label="Previous and next home">${[
        [pv, 'Previous'],
        [nx, 'Next'],
      ]
        .map(
          ([x, w]) =>
            `<a href="#home-${x.id}" data-id="${x.id}"><img src="${cover(x)}" alt="" loading="lazy" width="600" height="450"><span><small>${w}</small><b>${esc(x.t)}</b></span></a>`,
        )
        .join('')}</nav>`
    : ''
}</div>`;
    const big = $('#big'),
      T = [...main.querySelectorAll('.tiles button')];
    let j = Math.min(N - 1, Math.max(0, at - 1)),
      fs = null;
    const keep = [];
    const got = new Set(),
      need = () => big.clientHeight * Math.min(devicePixelRatio || 1, 2) > 640;
    const paint = (p) => {
      const H = p[5] || 600,
        W = Math.round((p[4] * H) / 600);
      big.width = W;
      big.height = H;
      big.style.setProperty('--ar', p[4] / 600);
      big.style.setProperty('--w', W + 'px');
      if (got.has(p[0])) {
        big.src = large(p[0]);
        return;
      }
      big.src = src(p[0]);
      if (p[5] && need()) fetchLarge(p);
    };
    const fetchLarge = (p) => {
      if (!p[5] || got.has(p[0])) return;
      const m = new Image();
      m.onload = () => {
        got.add(p[0]);
        if (h.p[j] === p && big.isConnected) big.src = large(p[0]);
      };
      m.src = large(p[0]);
      keep.push(m);
    };
    const show = (x) => {
      j = (x + N) % N;
      const p = h.p[j];
      paint(p);
      if (fs) fs.show(p);
      big.alt = `${h.t}, ${lab({ v: p[1], r: p[2] })}`;
      $('.cap').textContent = `${j + 1} of ${N}: ${lab({ v: p[1], r: p[2] })}`;
      $('.see').innerHTML =
        [...new Set([p[1] === 'Facade' ? 'Facade' : '', p[2], ...p[3]])]
          .filter((x) => x && COUNT[x] > 1)
          .slice(0, 3)
          .map((x) => `<a href="#photos-${slug(x)}">All ${ALL[x] || x} <small>${COUNT[x]}</small></a>`)
          .join('') + (h.d ? '<button data-draw>See the Drawing</button>' : '');
      $('.acts .save').dataset.save = p[0];
      marks();
      T.forEach((t, i) => (i === j ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')));
      const b = $('.tiles'),
        t = T[j];
      if (t && b.scrollHeight > b.clientHeight) b.scrollTop = t.offsetTop - b.offsetTop - b.clientHeight / 2;
      [j + 1, j - 1, j + 2].forEach((q) => {
        const m = new Image();
        m.src = src(h.p[(q + 2 * N) % N][0]);
        keep.push(m);
      });
      if (need()) setTimeout(() => [1, -1].forEach((q) => fetchLarge(h.p[(j + q + N) % N])), 350);
    };
    // Tiles are about 160 px wide, so the photo gets the room, and smaller when a home has many photos.
    // They only grow past that, up to 190, when the photo is already as tall as the window allows.
    const TILE = 160,
      BIG = 190,
      GAP = 5,
      box = $('.tiles'),
      view = $('.view'),
      fit = () => {
        view.style.removeProperty('--col');
        box.style.removeProperty('--fit');
        if (N < 2 || innerWidth <= 900) return;
        const most = box.offsetWidth - 6,
          high = parseFloat(getComputedStyle(box).maxHeight) - 8,
          tall = (n, t) => Math.ceil(N / n) * (t * 0.75 + GAP) - GAP,
          size = (n, w) => (w - GAP * (n - 1)) / n;
        let n = 2;
        while (n < 14 && tall(n, TILE) > high) n++;
        const spare = view.clientWidth - 20 - high * 1.5,
          col = Math.min(most, Math.max(n * TILE + GAP * (n - 1), spare));
        for (n = 2; n < 14 && tall(n, size(n, col)) > high; n++);
        while (n < N && size(n, col) > BIG && size(n + 1, col) > 135) n++;
        view.style.setProperty('--col', Math.min(col, n * BIG + GAP * (n - 1)) + 'px');
        box.style.setProperty('--fit', n);
      };
    const ro = new ResizeObserver(fit);
    ro.observe(view);
    addEventListener('resize', fit);
    fit();
    // Full screen: only the photo, with arrow keys, swipes and Escape
    const openFull = () => {
      if (fs) return;
      const d = document.createElement('div');
      d.innerHTML = `<img alt="" draggable="false">${N > 1 ? '<button class="arr l" aria-label="Previous photo">‹</button><button class="arr r" aria-label="Next photo">›</button>' : ''}<button class="x" aria-label="Close full screen" title="Close">×</button><div class="bar"><span></span>${saveBtn(0)}</div>`;
      const im = $('img', d);
      fs = {
        show: (p) => {
          const H = p[5] || 600,
            W = (p[4] * H) / 600;
          im.style.setProperty('--ar', p[4] / 600);
          im.style.setProperty('--w', Math.round(W * (p[5] ? 1.35 : 1.6)) + 'px');
          im.alt = `${h.t}, ${lab({ v: p[1], r: p[2] })}`;
          im.src = got.has(p[0]) ? large(p[0]) : src(p[0]);
          if (p[5] && !got.has(p[0])) {
            const m = new Image();
            m.onload = () => {
              got.add(p[0]);
              if (fs && h.p[j] === p) im.src = large(p[0]);
            };
            m.src = large(p[0]);
          }
          $('.bar span', d).textContent = `${h.t}, ${j + 1} of ${N}`;
          $('.save', d).dataset.save = p[0];
          marks();
        },
      };
      if (N > 1) {
        $('.l', d).onclick = () => show(j - 1);
        $('.r', d).onclick = () => show(j + 1);
      }
      swipe(d);
      endFull = overlay(d, `${h.t}, full screen`, () => {
        fs = null;
        $('#full')?.focus({ preventScroll: true });
      });
      d.onclick = (e) => {
        if (e.target === d) endFull();
      };
      fs.show(h.p[j]);
    };
    let endFull = () => {};
    $('#full').onclick = openFull;
    big.onclick = () => {
      if (!moved) openFull();
    };
    let x0 = null,
      moved = 0;
    const swipe = (el) => {
      el.onpointerdown = (e) => {
        x0 = e.clientX;
        moved = 0;
      };
      el.onpointerup = (e) => {
        if (x0 !== null && Math.abs(e.clientX - x0) > 45) {
          moved = 1;
          show(j + (e.clientX < x0 ? 1 : -1));
        }
        x0 = null;
      };
    };
    show(j);
    $('.see').onclick = (e) => {
      if ('draw' in e.target.dataset) $('#drawing').scrollIntoView({ behavior: 'smooth' });
    };
    const top = () => {
      const y = $('.view').getBoundingClientRect().top;
      if (y < 0) scrollBy({ top: y - 12, behavior: 'smooth' });
    };
    main.querySelectorAll('[data-j]').forEach(
      (b) =>
        (b.onclick = () => {
          show(+b.dataset.j);
          top();
        }),
    );
    if (N > 1) {
      $('#prev').onclick = () => show(j - 1);
      $('#next').onclick = () => show(j + 1);
    }
    const key = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target.matches?.('input,textarea')) return;
      if (e.key === 'ArrowRight') {
        show(j + 1);
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft') {
        show(j - 1);
        e.preventDefault();
      }
    };
    addEventListener('keydown', key);
    swipe($('.stage'));
    const all = setTimeout(
      () =>
        h.p.forEach((p) => {
          const m = new Image();
          m.src = src(p[0]);
          keep.push(m);
        }),
      900,
    );
    stop = () => {
      removeEventListener('keydown', key);
      clearTimeout(all);
      ro.disconnect();
      removeEventListener('resize', fit);
      endFull();
    };
  }

  const PLAN = SITE.planning;
  function planning() {
    main.innerHTML = `<div class="wrap plan"><h1>${esc(PLAN.title)}</h1><p class="intro">${esc(PLAN.introduction)}</p><ol>${PLAN.steps
      .map((x, i) => {
        const h = by[x.home],
          p = h.p.find((q) => q[6] === x.photo);
        return `<li><a class="pic" href="#${p ? `home-${h.id}--${h.p.indexOf(p) + 1}` : `drawing-${h.id}`}"><img src="${p ? best(p) : pair(h, 'drawing')}" style="${p ? keep(p) : ''}" alt="" ${i ? 'loading="lazy"' : ''}><small>${p ? '' : 'Drawing of '}${esc(h.t)}</small></a><div><b>${i + 1}</b><h2>${esc(x.title)}</h2><p>${esc(x.text)}</p><blockquote>“${esc(x.quote)}”<cite><a href="#book-${x.book_page}">George Hopkins, page ${x.book_page} of the book</a></cite></blockquote></div></li>`;
      })
      .join(
        '',
      )}</ol></div><section class="band end"><div class="wrap"><h2>${esc(PLAN.ending.title)}</h2><p>${esc(PLAN.ending.text)}</p><p class="links"><a class="btn" href="#file">Open Personal Design File</a><a class="btn line" href="#portfolio">Browse the Homes</a></p></div></section>`;
  }
  function firm() {
    const st = Object.fromEntries(FIRM.find((f) => f.title === 'Statistics').list.map((x) => x.split(': ')));
    main.innerHTML = `<section class="say wrap"><p>“The mission of The Hopkins Company is to address each Client’s residential needs with the thoughtful insight of a trusted friend and the design capabilities of an accomplished expert. Every home that we create will be an individual architectural expression of our Clients’ aesthetic preferences. Client satisfaction will be the most important measure of our success as we strive to fulfill this mission.”</p><cite>George Hopkins, Jr.</cite></section>
<div class="stats"><div><b>1972</b>Founded</div><div><b>${st['Architectural Projects']}</b>Architectural Projects</div><div><b>${st['Feature Articles Published']}</b>Feature Articles Published</div><div><b>${st['States Where Homes Were Built']}</b>States Where Homes Were Built</div></div>
<div class="wrap" style="padding-block:20px 60px">${FIRM.map((f) => `<section class="row"><img src="images/${f.picture}" alt="" loading="lazy" width="500" height="370"><div><h2>${esc(f.title)}</h2>${(f.text || []).map((p) => `<p>${esc(p)}</p>`).join('')}${f.list ? `<ul>${f.list.map((l) => `<li>${esc(l)}</li>`).join('')}</ul>` : ''}</div></section>`).join('')}</div>`;
  }
  const tel = (o) => `<a class="big" href="tel:+1${o.phone.replace(/\D/g, '')}">${esc(o.phone)}</a>`,
    mailLink = `<a class="big" href="mailto:${esc(CONTACT.email)}">${esc(CONTACT.email)}</a>`,
    lines = (o) => o.address.map(esc).join('<br>');
  function contact() {
    const [a, ...more] = CONTACT.offices.map(
      (o) => `<section><h2>${esc(o.name)}</h2><p>${lines(o)}</p>${tel(o)}</section>`,
    );
    main.innerHTML = `<div class="wrap"><h1 style="text-align:center;padding-top:20px">Contact</h1><div class="con">${a}<a href="#book"><img src="images/book-cover.webp" alt="Look inside Creating Your Architectural Style" width="424" height="424"></a>${more.join('')}</div><p style="text-align:center;margin:-40px 0 60px">${mailLink}<br>Member, American Institute of Architects</p></div>`;
  }
  // Icons for the Follow links, from Simple Icons (public domain). A link with another name shows without one.
  const ICONS = {
    Instagram:
      'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077',
    Facebook:
      'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z',
    LinkedIn:
      'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z',
  };
  $('#foot').innerHTML =
    CONTACT.offices.map((o) => `<div><b>${esc(o.name)}</b>${lines(o)}<br>${tel(o)}</div>`).join('') +
    `<div><b>Write to Us</b>${mailLink}<br><a href="#planning">${esc(SITE.planning.title)}</a><br><a href="#file">Personal Design File</a></div><div><b>Follow</b>${CONTACT.follow.map((x) => `<a class="soc" href="${esc(x.link)}">${ICONS[x.name] ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[x.name]}"/></svg>` : ''}${esc(x.name)}</a>`).join('')}</div>`;
  // The book: spread n holds pages 2n-2 and 2n-1. Unfinished pages in the scan are left out.
  const TOC = [
    [
      'Planning Your Style',
      [
        ['Deciding to Build a New Home', 19],
        ['Making Design Decisions', 25],
        ['The Design Process', 33],
        ['Your Lifestyle and Home Layout', 37],
      ],
    ],
    [
      'Creating Your Architectural Style',
      [
        ['The Conceptual Design', 43],
        ['Selecting Your Architectural Style', 49],
        ['Relating the Style and Floor Plan', 57],
      ],
    ],
    [
      'Architectural Styles',
      [
        ['Overview', 67],
        ['Colonial Architecture', 73],
        ['French Colonial', 75],
        ['English Colonial', 76],
        ['Dutch Colonial', 77],
        ['Spanish Colonial', 78],
        ['Colonial Revival', 81],
        ['Georgian Architecture', 83],
        ['Regional Georgian Styles', 85],
        ['West Indies Style', 86],
        ['Federal Style', 89],
        ['Greek Revival', 90],
        ['Southern Plantations', 93],
        ['Italian Architecture', 97],
        ['Italian Renaissance Revival', 98],
        ['Italian Villa Style', 101],
        ['Italianate Architecture', 102],
        ['The Victorian Period', 105],
        ['French Architecture', 109],
        ['Second Empire', 110],
        ['French Normandy', 113],
        ['French Provincial', 114],
        ['Beaux Arts', 117],
        ['Neoclassical Architecture', 119],
        ['Mediterranean Style', 123],
        ['Contemporary Style', 125],
      ],
    ],
    [
      'Creating Rooms',
      [
        ['The Kitchen', 133],
        ['The Dining Room', 147],
        ['The Great Room', 157],
        ['The Master Bedroom Suite', 165],
        ['The Library, Study and Home Office', 177],
        ['Pavilions, Gazebos and Cabanas', 183],
        ['The Wine Cellar', 191],
      ],
    ],
    [
      'Design Elements',
      [
        ['Porches and Verandas', 199],
        ['Windows', 203],
        ['Doors', 207],
        ['Staircases', 211],
        ['Cabinetry and Millwork', 217],
        ['Fireplaces and Chimneys', 221],
        ['Porticos', 225],
        ['Ironwork', 229],
        ['Ceilings', 233],
        ['Roofs', 235],
        ['Dormer Windows', 239],
        ['Swimming Pools', 243],
        ['Fountains', 249],
        ['Walls, Fences and Gates', 251],
      ],
    ],
    [
      'The Design Team',
      [
        ['The Architect', 259],
        ['The Structural Engineer', 267],
        ['The Interior Designer', 271],
        ['The Landscape Architect', 283],
        ['The General Contractor', 289],
      ],
    ],
  ];
  // Each pair of pages comes in two sizes, and the browser picks the one its screen needs
  const pages = (n) => `pages-${String(2 * n - 2).padStart(3, '0')}-${String(2 * n - 1).padStart(3, '0')}.webp`;
  const spread = (img, n) => {
    const file = pages(n);
    img.sizes = 'min(88vw, 1150px)';
    img.srcset = `generated/small-book/${file} 1400w, book/${file} 2400w`;
  };
  const SP = Array.from({ length: 153 }, (_, i) => i + 1).filter((n) => ![3, 6, 150].includes(n));
  let reader = null; // the home a visitor came from, for the link back
  function book(pg) {
    main.innerHTML = `<div class="wrap book">${reader ? `<a class="back" href="#home-${reader.id}"><span aria-hidden="true">←</span> Back to ${esc(reader.t)}</a>` : ''}<div class="ttl" style="padding-top:12px"><h1>Creating Your Architectural Style</h1><span>George D. Hopkins, Jr., Ph.D., Architect</span><button class="btn" id="read">Enlarge to Read</button></div><div class="spread"><img id="sp" alt="" width="1600" height="796"><button class="arr" id="prev" aria-label="Previous pages">‹</button><button class="arr" id="next" aria-label="Next pages">›</button></div><p class="cap" style="padding-top:8px" aria-live="polite"></p><div class="toc">${TOC.map(([t, a]) => `<section><h3>${t}</h3>${a.map(([x, n]) => `<button data-pg="${n}">${x}</button>`).join('')}</section>`).join('')}</div></div>`;
    let i,
      zoom = null,
      endZoom = () => {},
      right = pg % 2; // the page a visitor came for: 1 is the right-hand one
    const to = (x) => {
      i = Math.max(0, Math.min(SP.length - 1, x));
      const n = SP[i];
      spread($('#sp'), n);
      $('#sp').alt = n === 1 ? 'Opening Page' : `Pages ${2 * n - 2} and ${2 * n - 1}`;
      $('.cap').textContent =
        n === 1 ? 'Opening Page' : n === 153 ? 'Acknowledgements' : `Pages ${2 * n - 2} and ${2 * n - 1}`;
      if (zoom) zoom();
      [1, -1, 2].forEach((d) => {
        if (SP[i + d]) spread(new Image(), SP[i + d]);
      });
    };
    const page = (n) => {
      right = n % 2;
      to(SP.indexOf(Math.floor(n / 2) + 1));
    };
    const turn = (d) => {
      right = 0;
      to(i + d);
    };
    // Full screen: first the whole spread, then close enough to read. Drag, swipe or scroll to move around.
    const openZoom = (at) => {
      if (zoom) return;
      const d = document.createElement('div');
      d.className = 'reading';
      d.innerHTML = `<div class="pan" tabindex="0"><img alt="" draggable="false"></div><div class="tools"><button data-by="-1" aria-label="Previous pages">‹</button><span aria-live="polite"></span><button data-by="1" aria-label="Next pages">›</button><button class="in"></button><button class="x" aria-label="Close full screen" title="Close">×</button></div>`;
      const pan = $('.pan', d),
        im = $('img', d),
        RATIO = 1600 / 796,
        // The middle of each of the book's four columns of text, across the spread
        COLS = [0.145, 0.352, 0.646, 0.854];
      let close = false,
        from = null,
        dragged = false;
      const whole = () => Math.min(pan.clientWidth, pan.clientHeight * RATIO);
      // At 2400 px the print is the size of ordinary text. On a phone, one column fills the screen.
      const near = () => Math.max(1.5 * whole(), Math.min(2400, (pan.clientWidth - 20) / 0.196));
      const size = (x, y) => {
        const w = close ? near() : whole();
        im.style.width = w + 'px';
        d.classList.toggle('close', close);
        $('.in', d).textContent = close ? 'Zoom Out' : 'Zoom In';
        if (!close) return;
        if (pan.clientWidth < 700) x = COLS.reduce((a, b) => (Math.abs(b - x) < Math.abs(a - x) ? b : a));
        pan.scrollTo(x * w - pan.clientWidth / 2, (y * w) / RATIO - pan.clientHeight / 2);
      };
      // Where a page starts: the first column, just above the heading
      const start = () => size(right ? COLS[2] : COLS[0], 0.08 + (pan.clientHeight * RATIO) / near() / 2);
      const spot = (e, el) => {
        const r = el.getBoundingClientRect();
        return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
      };
      zoom = () => {
        const n = SP[i],
          file = pages(n);
        im.alt = $('#sp').alt;
        im.src = `generated/small-book/${file}`;
        const m = new Image();
        m.onload = () => {
          if (SP[i] === n) im.src = m.src;
        };
        m.src = `book/${file}`;
        $('.tools span', d).textContent = $('.book .cap').textContent.replace(' and ', '–');
        $('[data-by="-1"]', d).disabled = i === 0;
        $('[data-by="1"]', d).disabled = i === SP.length - 1;
        start();
      };
      endZoom = overlay(d, 'The book, full screen', () => {
        zoom = null;
        removeEventListener('resize', fit);
        $('#read')?.focus({ preventScroll: true });
      });
      const fit = () => {
        const x = (pan.scrollLeft + pan.clientWidth / 2) / im.clientWidth,
          y = (pan.scrollTop + pan.clientHeight / 2) / im.clientHeight;
        size(x, y);
      };
      addEventListener('resize', fit);
      // On a phone the whole spread is no larger than it was on the page, so go straight to the text
      close = pan.clientWidth < 900;
      zoom();
      if (close && at) size(...at);
      pan.focus({ preventScroll: true });
      $('.in', d).onclick = () => {
        close = !close;
        start();
      };
      d.querySelectorAll('[data-by]').forEach((b) => (b.onclick = () => turn(+b.dataset.by)));
      // A mouse drags the page. Fingers scroll it, and swipe to turn when the whole spread shows.
      pan.onpointerdown = (e) => {
        dragged = false;
        from = [e.clientX, e.clientY, pan.scrollLeft, pan.scrollTop];
      };
      pan.onpointermove = (e) => {
        if (!from || e.pointerType !== 'mouse' || !e.buttons) return;
        const x = e.clientX - from[0],
          y = e.clientY - from[1];
        if (Math.abs(x) + Math.abs(y) > 5) dragged = true;
        if (dragged) pan.scrollTo(from[2] - x, from[3] - y);
      };
      pan.onpointerup = (e) => {
        if (from && !close && Math.abs(e.clientX - from[0]) > 45) {
          dragged = true;
          turn(e.clientX < from[0] ? 1 : -1);
        }
        from = null;
      };
      im.onclick = (e) => {
        if (dragged) return;
        const at = spot(e, im);
        close = !close;
        size(...at);
      };
      d.onkeydown = (e) => {
        if (close || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
        turn(e.key === 'ArrowRight' ? 1 : -1);
        e.preventDefault();
      };
    };
    $('#read').onclick = () => openZoom();
    $('#sp').onclick = (e) => {
      const r = e.target.getBoundingClientRect();
      openZoom([(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]);
    };
    pg ? page(pg) : to(0);
    $('#prev').onclick = () => turn(-1);
    $('#next').onclick = () => turn(1);
    main.querySelectorAll('[data-pg]').forEach(
      (b) =>
        (b.onclick = () => {
          page(+b.dataset.pg);
          $('.spread').scrollIntoView({ block: 'nearest' });
        }),
    );
    const key = (e) => {
      if (zoom) return;
      if (e.key === 'ArrowRight') turn(1);
      if (e.key === 'ArrowLeft') turn(-1);
    };
    addEventListener('keydown', key);
    stop = () => {
      removeEventListener('keydown', key);
      endZoom();
    };
  }

  const what = (p) =>
    p.e.includes('Staircases')
      ? 'Staircase'
      : p.r || ((p.v === 'Detail' || p.v === 'Other Exterior') && p.e[0]) || lab(p);
  function file(shared) {
    closeTip();
    const ids = shared ? [...new Set(shared.split('.').map(Number))].filter((k) => PK.has(k)) : [...saved],
      n = ids.length,
      link = location.href.split('#')[0] + '#file-' + ids.join('.');
    const quote =
      '<p class="lead">“It is never too soon to start a design file, even if you are just beginning to think about building a new home.” <a href="#book-33">George Hopkins, page 33 of the book</a></p>';
    if (!n) {
      main.innerHTML = `<div class="wrap filepage"><h1>Personal Design File</h1>${quote}<p>A private collection of the photographs that reflect your taste. Select “Save to Personal Design File” beneath any photograph, or the + on a smaller one. Your selections are kept here, ready to share with the firm along with your notes.</p><p class="links"><a class="btn" href="#photos-staircases">Staircases</a><a class="btn" href="#photos-kitchen">Kitchens</a><a class="btn" href="#photos-porches-and-verandas">Porches</a><a class="btn" href="#portfolio">All Homes</a></p><p class="after">To learn how a home is planned, see <a href="#planning">How a Home Comes Together</a>.</p></div>`;
      return;
    }
    main.innerHTML = `<div class="wrap wide filepage"><h1>${shared ? 'A Personal Design File' : 'Personal Design File'}</h1>${shared ? `<p class="lead">${plural(n, 'photo')} selected from this site.</p><p><button class="btn" id="take">Add These to My Personal Design File</button></p>` : quote}<div class="${shared ? '' : 'filecols'}"><div class="photos">${ids.map((k) => tile(PK.get(k))).join('')}</div>${shared ? '' : `<aside><h2>Share with the Firm</h2><label for="note">Notes for the Architect</label><textarea id="note" rows="5" placeholder="The proportions of a staircase, the natural light in a kitchen">${esc(note)}</textarea><a class="btn" id="send">Email My Design File to the Firm</a><button class="btn line" id="copy">Copy a Link to This File</button><p class="fine" aria-live="polite">This opens a message to the firm in your own email program, for you to review and send.</p></aside>`}</div></div>`;
    marks();
    if (shared) {
      $('#take').onclick = () => {
        ids.forEach((k) => saved.add(k));
        store('hopkins-file', [...saved].join('.'));
        location.hash = 'file';
      };
      return;
    }
    const mail = () => {
      const L = ids
        .map((k) => PK.get(k))
        .slice(0, 20)
        .map((p) => `- ${what(p)}, ${p.h.t}`);
      if (n > 20) L.push(`- and ${n - 20} more`);
      $('#send').href =
        `mailto:${CONTACT.email}?subject=` +
        encodeURIComponent('My Personal Design File') +
        '&body=' +
        encodeURIComponent(
          `Hello,\n\nI have selected the following photographs from your website:\n\n${L.join('\n')}\n${note.trim() ? `\nNotes for the architect:\n${note.trim()}\n` : ''}\nThe complete selection may be viewed here:\n${link}\n`,
        );
    };
    mail();
    $('#note').oninput = (e) => {
      note = e.target.value.slice(0, 1000);
      store('hopkins-note', note);
      mail();
    };
    $('#copy').onclick = async () => {
      let ok = 1;
      try {
        await navigator.clipboard.writeText(link);
      } catch {
        ok = 0;
      }
      $('.fine').textContent = ok
        ? 'The link has been copied. Anyone who opens it will see these photographs.'
        : `Copy this link: ${link}`;
    };
  }

  const clear = () => Object.values(F).forEach((s) => s.clear());
  const nav = () => {
    document
      .querySelectorAll('[data-nav]')
      .forEach((a) =>
        a.dataset.nav === (cur === 'home' ? 'portfolio' : cur)
          ? a.setAttribute('aria-current', 'page')
          : a.removeAttribute('aria-current'),
      );
    marks();
  };
  function route() {
    let r;
    try {
      r = decodeURIComponent(location.hash.slice(1));
    } catch {
      r = '';
    }
    if (r === 'main') return;
    r = r || 'start';
    if (cur === 'portfolio') scroll = scrollY;
    stop();
    stop = () => {};
    let back = 0,
      m;
    if (cur === 'home') seen = shownHome;
    if (cur === 'file') from = 'file';
    else if (cur !== 'home') from = '';
    if ((m = r.match(/^drawing-(.+)$/))) {
      home(m[1], 1);
      cur = 'home';
      scrollTo({ top: 0, behavior: 'instant' });
      const go = () => $('#drawing')?.scrollIntoView();
      go();
      setTimeout(go, 60);
      nav();
      return;
    }
    if ((m = r.match(/^home-(.+?)(?:--(\d+))?$/))) {
      home(m[1], +m[2] || 1);
      cur = 'home';
    } else if ((m = r.match(/^style-(.+)$/))) {
      clear();
      const k = OLD[m[1]] || m[1],
        s = NAMES.find((x) => slug(x) === k);
      if (s) F.s.add(s);
      mode = 'homes';
      portfolio();
      cur = 'portfolio';
    } else if ((m = r.match(/^setting-(.+)$/))) {
      clear();
      const s = Object.keys(SET).find((x) => slug(x) === m[1]);
      if (s) F.w.add(s);
      open.w = 1;
      mode = 'homes';
      portfolio();
      cur = 'portfolio';
    } else if ((m = r.match(/^file(?:-([\d.]+))?$/))) {
      file(m[1]);
      cur = 'file';
    } else if ((m = r.match(/^photos-(.+)$/))) {
      clear();
      mode = 'photos';
      for (const [k, , o] of GROUPS.slice(1)) {
        const x = o.find((y) => slug(y) === m[1]);
        if (x) {
          F[k].add(x);
          open[k] = 1;
        }
      }
      portfolio();
      cur = 'portfolio';
    } else if (r === 'portfolio') {
      back = cur === 'home';
      if (cur === 'start') {
        clear();
        mode = 'homes';
      }
      portfolio();
      cur = 'portfolio';
    } else if ((m = r.match(/^book(?:-(\d+))?$/))) {
      if (cur !== 'book') reader = cur === 'home' ? by[seen] : null;
      book(+m[1]);
      cur = 'book';
    } else if (r === 'planning') {
      planning();
      cur = 'planning';
    } else if (r === 'firm') {
      firm();
      cur = 'firm';
    } else if (r === 'contact') {
      contact();
      cur = 'contact';
    } else {
      start();
      cur = 'start';
    }
    nav();
    scrollTo({ top: back ? scroll : 0, behavior: 'instant' });
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button,a[data-skip]');
    if (!b) return;
    const d = b.dataset;
    if ('skip' in d) {
      e.preventDefault();
      main.focus();
      return;
    }
    if (d.save) {
      toggle(+d.save);
      if (cur === 'file' && location.hash === '#file') file();
      return;
    }
    if (d.mode) mode = d.mode;
    else if ('clear' in d) clear();
    else if (d.k) {
      F[d.k].has(d.x) ? F[d.k].delete(d.x) : F[d.k].add(d.x);
    } else return;
    paint();
    const y = $('.port').getBoundingClientRect().top;
    if (y < 0 && !$('.side').classList.contains('open')) scrollBy({ top: y, behavior: 'instant' });
  });
  // Fetch a home's thumbnails as soon as the pointer reaches its card, and the rest when idle
  const warm = (h) => {
    new Image().src = thumbs(h);
  };
  document.addEventListener('pointerover', (e) => {
    const a = e.target.closest?.('a[data-id]');
    if (a) {
      const h = by[a.dataset.id];
      warm(h);
      new Image().src = src(h.p[0][0]);
    }
  });
  addEventListener('load', () => {
    let i = 0;
    const next = () => {
      const h = H[i++];
      if (!h) return;
      const m = new Image();
      m.onload = m.onerror = next;
      m.src = thumbs(h);
    };
    setTimeout(() => {
      next();
      next();
      next();
    }, 1200);
  });
  addEventListener('hashchange', route);
  route();
}
