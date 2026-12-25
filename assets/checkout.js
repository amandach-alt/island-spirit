/* 島嶼之志｜綠界線上結帳（前端）
   只負責收資料與轉到綠界。金額、檢查碼、付款狀態都由後端決定。 */
(() => {
  const C = window.MREAR || {}, test = new URLSearchParams(location.search).get('test') === '1';
  const api = ((test ? C.apiTest : C.api) || '').replace(/\/+$/, '');
  if (!api) return;                                   // 未設定時維持原本的購買方式
  const $ = s => document.querySelector(s), nt = n => 'NT$' + Number(n).toLocaleString('en-US');
  const dlg = $('#pay'), form = $('#payForm'), go = $('#payGo'), box = $('#payMethods'), errBox = $('#payErr');
  const HINT = { ApplePay: '需使用 Apple 裝置', ATM: '取得帳號後轉帳', CVS: '取得代碼後到超商繳費' };
  let qty = 1, quote = null, busy = false, id = '', botId = null, pay = '';
  /* 選門市要離開本頁：先把已填的內容暫存在這個分頁，回來再填回去 */
  const KEY = 'mrear-draft', store = $('#storeGo');
  const setStore = v => {
    form.elements.address.value = v; $('#storeInfo').textContent = v; $('#storeInfo').hidden = !v;
    store.textContent = v ? '更換門市' : '選擇 7-ELEVEN 門市';
  };
  const drop = () => { try { sessionStorage.removeItem(KEY); } catch { /* 無法使用暫存 */ } };
  store.addEventListener('click', () => {
    try { sessionStorage.setItem(KEY, JSON.stringify({ ...Object.fromEntries(new FormData(form)), qty })); } catch { /* 無法暫存時仍可選門市 */ }
    location.href = api + '/store' + (new URLSearchParams(location.search).get('live') === '1' ? '?live=1' : '');
  });
  const newId = () => id = crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  const say = (m, field) => {
    errBox.hidden = !m; errBox.textContent = m || '';
    form.querySelectorAll('[aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
    store.removeAttribute('aria-invalid');
    const f = field === 'address' ? store : field && form.elements[field];
    if (f && f.setAttribute) { f.setAttribute('aria-invalid', 'true'); f.focus(); }
  };
  const call = async (path, body) => {
    let r, j;
    try { r = await fetch(api + path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}); j = await r.json(); }
    catch { throw new Error('目前無法連線，請檢查網路後再試'); }
    if (!j.ok) throw Object.assign(new Error(j.message || '發生錯誤，請稍後再試'), j);
    return j;
  };
  const sum = () => { const sub = quote.price * qty, ship = quote.freeOver && sub >= quote.freeOver ? 0 : quote.shippingFee; return { sub, ship, total: sub + ship }; };
  const draw = () => {
    $('#payQty').textContent = qty;
    if (!quote) { ['#paySub', '#payShip', '#payTotal'].forEach(s => $(s).textContent = '…'); go.disabled = true; return; }
    const s = sum(), picked = (box.querySelector('input:checked') || {}).value || pay;
    $('#paySub').textContent = nt(s.sub); $('#payShip').textContent = s.ship ? nt(s.ship) : quote.shippingFee ? '免運' : '已含在售價內'; $('#payTotal').textContent = nt(s.total);
    box.querySelectorAll('label').forEach(l => l.remove());
    quote.methods.forEach(m => {
      const l = document.createElement('label'), i = document.createElement('input'), t = document.createElement('small'), off = s.total > m.max || s.total < m.min;
      i.type = 'radio'; i.name = 'payment'; i.value = m.id; i.disabled = off; i.checked = m.id === picked && !off;
      l.classList.toggle('is-off', off); t.textContent = off ? `單筆上限 ${nt(m.max)}` : HINT[m.id] || '';
      l.append(i, m.label, t); box.append(l);
    });
    if (!box.querySelector('input:checked')) { const f = box.querySelector('input:enabled'); if (f) f.checked = true; }
    go.disabled = busy || !quote.onSale || qty > quote.maxQty;
    if (!quote.onSale) say('目前暫停販售'); else if (qty > quote.maxQty) say(`目前每筆最多可購買 ${quote.maxQty} 支，請關閉視窗調整數量`);
  };
  const loadQuote = async () => { try { quote = await call('/quote'); draw(); } catch (e) { say(e.message); } };
  const bot = () => {
    if (!C.turnstileKey || botId !== null) return;
    const s = document.createElement('script'); s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'; s.async = true;
    s.onload = () => botId = window.turnstile.render('#payBot', { sitekey: C.turnstileKey }); document.head.append(s);
  };
  C.onCheckout = order => {
    qty = order.qty; newId(); quote = null; say(''); $('#payTest').hidden = !test; draw(); dlg.showModal(); loadQuote(); bot(); return true;
  };
  form.addEventListener('input', newId);              // 內容改過就是新的一筆；沒改過重送不會重複建單
  dlg.addEventListener('click', e => { if (e.target === dlg && !busy) dlg.close(); });
  form.addEventListener('submit', async e => {
    e.preventDefault(); if (busy || !quote) return;
    const d = Object.fromEntries(new FormData(form));
    const miss = [['name', '請填寫取件人姓名'], ['phone', '請填寫手機號碼'], ['email', '請填寫 Email'], ['address', '請選擇取貨門市']].find(([k]) => !d[k].trim());
    if (miss) return say(miss[1], miss[0]);
    if (!/^09\d{8}$/.test(d.phone.replace(/[\s\-()]/g, ''))) return say('請填寫 09 開頭的手機號碼，取貨通知會傳到這支手機', 'phone');
    say(''); busy = true; go.disabled = true; go.textContent = '正在建立訂單…';
    try {
      const r = await call('/checkout', { ...d, qty, expectedTotal: sum().total, requestId: id, turnstile: botId !== null ? window.turnstile.getResponse(botId) : '' });
      const f = document.createElement('form'); f.method = 'POST'; f.action = r.action; f.hidden = true;
      Object.entries(r.fields).forEach(([k, v]) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.append(i); });
      drop(); document.body.append(f); f.submit();
    } catch (x) {
      busy = false; go.textContent = '前往綠界付款'; draw(); say(x.message, x.field);
      if (botId !== null) window.turnstile.reset(botId);
      if (x.code === 'DUPLICATE') newId();
      if (['PRICE_CHANGED', 'STOCK', 'QTY', 'OFF'].includes(x.code)) { newId(); quote = await call('/quote').catch(() => quote); draw(); say(x.message); }
    }
  });
  /* 從門市地圖回來：填回資料並重新打開訂購視窗 */
  addEventListener('DOMContentLoaded', () => {
    const h = new URLSearchParams(location.hash.slice(1)); if (!h.has('store')) return;
    history.replaceState(null, '', location.pathname + location.search);
    let d = {}; try { d = JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { /* 沒有暫存 */ } drop();
    for (let i = 1; i < Math.min(+d.qty || 1, C.maxQty); i++) $('#qtyUp').click();
    C.onCheckout({ qty: Math.max(1, +d.qty || 1) });
    ['name', 'phone', 'email', 'note'].forEach(k => { if (typeof d[k] === 'string') form.elements[k].value = d[k]; });
    pay = d.payment || '';
    const id = h.get('store'), name = (h.get('name') || '').trim(), addr = (h.get('addr') || '').trim(), off = h.get('out') === '1';
    if (/^\d{6}$/.test(id) && name && addr && !off) setStore(`7-ELEVEN ${name.replace(/門市$/, '')}門市（${id}）${addr}`);
    else { setStore(typeof d.address === 'string' ? d.address : ''); say(off ? '目前僅配送臺灣本島。離島門市請先來信 info@mrearmusic.com 洽詢。' : '沒有取得門市資料，請再選一次。', 'address'); }
  });
  /* 從綠界按上一頁回來時恢復按鈕；再送出算新的一筆 */
  addEventListener('pageshow', e => { if (e.persisted) { busy = false; newId(); go.textContent = '前往綠界付款'; if (quote) draw(); } });
})();
