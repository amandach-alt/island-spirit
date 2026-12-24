/* 島嶼之志｜綠界線上結帳（前端）
   只負責收資料與轉到綠界。金額、檢查碼、付款狀態都由後端決定。 */
(() => {
  const C = window.MREAR || {}, test = new URLSearchParams(location.search).get('test') === '1';
  const api = ((test ? C.apiTest : C.api) || '').replace(/\/+$/, '');
  if (!api) return;                                   // 未設定時維持原本的購買方式
  const $ = s => document.querySelector(s), nt = n => 'NT$' + Number(n).toLocaleString('en-US');
  const dlg = $('#pay'), form = $('#payForm'), go = $('#payGo'), box = $('#payMethods'), errBox = $('#payErr');
  const HINT = { ApplePay: '需使用 Apple 裝置', ATM: '取得帳號後轉帳', CVS: '取得代碼後到超商繳費' };
  let qty = 1, quote = null, busy = false, id = '', botId = null;
  const newId = () => id = crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  const say = (m, field) => {
    errBox.hidden = !m; errBox.textContent = m || '';
    form.querySelectorAll('[aria-invalid]').forEach(i => i.removeAttribute('aria-invalid'));
    const f = field && form.elements[field];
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
    const s = sum(), picked = (box.querySelector('input:checked') || {}).value;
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
    const miss = [['name', '請填寫收件人姓名'], ['phone', '請填寫聯絡電話'], ['email', '請填寫 Email'], ['address', '請填寫收件地址']].find(([k]) => !d[k].trim());
    if (miss) return say(miss[1], miss[0]);
    say(''); busy = true; go.disabled = true; go.textContent = '正在建立訂單…';
    try {
      const r = await call('/checkout', { ...d, qty, expectedTotal: sum().total, requestId: id, turnstile: botId !== null ? window.turnstile.getResponse(botId) : '' });
      const f = document.createElement('form'); f.method = 'POST'; f.action = r.action; f.hidden = true;
      Object.entries(r.fields).forEach(([k, v]) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.append(i); });
      document.body.append(f); f.submit();
    } catch (x) {
      busy = false; go.textContent = '前往綠界付款'; draw(); say(x.message, x.field);
      if (botId !== null) window.turnstile.reset(botId);
      if (x.code === 'DUPLICATE') newId();
      if (['PRICE_CHANGED', 'STOCK', 'QTY', 'OFF'].includes(x.code)) { newId(); quote = await call('/quote').catch(() => quote); draw(); say(x.message); }
    }
  });
  /* 從綠界按上一頁回來時恢復按鈕；再送出算新的一筆 */
  addEventListener('pageshow', e => { if (e.persisted) { busy = false; newId(); go.textContent = '前往綠界付款'; if (quote) draw(); } });
})();
