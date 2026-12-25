(() => {
  const C = Object.assign({ price: 980, maxQty: 10, checkoutUrl: '', orderEmail: '', channels: [], info: [] }, window.MREAR);
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const nt = n => 'NT$' + n.toLocaleString('en-US');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.documentElement.classList.add('js');

  /* 導覽列 */
  const nav = $('#nav'), toggle = $('#menuToggle');
  const setMenu = open => {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.firstElementChild.textContent = open ? '關閉' : '選單';
    document.body.classList.toggle('locked', open);
  };
  toggle.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
  $$('#menu a').forEach(a => a.addEventListener('click', () => setMenu(false)));
  addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); } });
  matchMedia('(min-width: 900px)').addEventListener('change', () => setMenu(false));

  /* 手機購買列：離開首屏後出現，進入購買區後收起 */
  const bar = $('#bar'), seen = { top: true, buy: false, end: false };
  const io = new IntersectionObserver(es => {
    es.forEach(e => seen[e.target.id] = e.isIntersecting);
    nav.classList.toggle('is-solid', !seen.top);
    const show = !seen.top && !seen.buy && !seen.end;
    bar.classList.toggle('is-on', show); bar.inert = !show; bar.setAttribute('aria-hidden', !show);
  }, { rootMargin: '-72px 0px 0px 0px' });
  ['#top', '#buy', '#end'].forEach(s => io.observe($(s)));

  /* 進場 */
  const rv = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('is-in'); rv.unobserve(e.target); } }), { threshold: .12 });
  $$('[data-reveal],[data-draw]').forEach(el => rv.observe(el));

  /* 商品圖切換 */
  $$('.buy__thumbs button').forEach(b => b.addEventListener('click', () => {
    /* 電腦版換橫式照片，手機版換直式照片 */
    const m = $('#buyMain'), { h, v, alt } = b.dataset, set = (k, ws) => ws.map(w => `assets/img/photo-${k}-${w}.webp ${w}w`).join(', ');
    $('#buyMainV').srcset = set(v + '-v', [600, 1086]);
    m.srcset = set(h + '-h', [800, 1200, 1536]); m.src = `assets/img/photo-${h}-h-1200.webp`; m.alt = alt;
    $$('.buy__thumbs button').forEach(o => o.setAttribute('aria-pressed', o === b));
  }));

  /* 數量與購買 */
  let qty = 1;
  const dlg = $('#order');
  const link = () => C.checkoutUrl ? C.checkoutUrl.replace('{qty}', qty) : mail();
  const mail = () => `mailto:${C.orderEmail}?subject=${encodeURIComponent('訂購「島嶼之志」')}&body=${encodeURIComponent(
    `您好，我想訂購「島嶼之志」。\n\n數量：${qty} 支\n小計：${nt(qty * C.price)}\n\n取件人：\n手機：\n7-ELEVEN 取貨門市（縣市、門市名稱或店號）：\n`)}`;
  const sync = () => {
    $('#qty').textContent = $('#oQty').textContent = qty;
    $('#sum').textContent = $('#oSum').textContent = nt(qty * C.price);
    $('#qtyDown').disabled = qty <= 1; $('#qtyUp').disabled = qty >= C.maxQty;
    $('#oMail').href = mail();
    $$('[data-buy]').forEach(a => a.href = link());
  };
  $('#qtyDown').addEventListener('click', () => { qty = Math.max(1, qty - 1); sync(); });
  $('#qtyUp').addEventListener('click', () => { qty = Math.min(C.maxQty, qty + 1); sync(); });
  $$('[data-buy]').forEach(a => a.addEventListener('click', e => {
    const order = { sku: 'island-spirit', name: '島嶼之志', qty, price: C.price, total: qty * C.price };
    /* 分析工具可監聽：addEventListener('mrear:checkout', e => …e.detail) */
    dispatchEvent(new CustomEvent('mrear:checkout', { detail: order }));
    if (typeof C.onCheckout === 'function' && C.onCheckout(order) === true) { e.preventDefault(); return; }
    if (!C.checkoutUrl) { e.preventDefault(); dlg.showModal(); }
  }));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  $('#oCopy').textContent = '複製信箱 ' + C.orderEmail;
  $('#oCopy').addEventListener('click', async e => {
    try { await navigator.clipboard.writeText(C.orderEmail); e.target.textContent = '已複製 ' + C.orderEmail; }
    catch { e.target.textContent = '請手動複製 ' + C.orderEmail; }
  });
  sync();

  /* 選填內容 */
  if (C.channels.length) {
    const ul = $('#channels'); ul.hidden = false;
    C.channels.forEach(c => { const li = document.createElement('li'), a = document.createElement('a'); a.href = c.url; a.textContent = `在 ${c.name} 購買`; a.rel = 'noopener'; li.append(a); ul.append(li); });
  }
  /* 購買須知視窗 */
  if (C.info.length) {
    const open = $('#guideOpen'), guide = $('#guide'), dl = $('#guideInfo');
    C.info.forEach(i => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = i.title; d.textContent = i.text; d.innerHTML = d.innerHTML.replace(/7-ELEVEN/g, '<span>$&</span>'); dl.append(t, d); });
    open.hidden = false;
    open.addEventListener('click', () => guide.showModal());
    guide.addEventListener('click', e => { if (e.target === guide) guide.close(); });
  }
})();
