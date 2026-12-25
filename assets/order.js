/* 島嶼之志｜訂單結果頁：狀態一律向後端查詢 */
(async () => {
  const C = window.MREAR || {}, q = new URLSearchParams(location.search), test = q.get('test') === '1';
  const api = ((test ? C.apiTest : C.api) || '').replace(/\/+$/, ''), $ = s => document.querySelector(s);
  const nt = n => 'NT$' + Number(n).toLocaleString('en-US'), wait = ms => new Promise(r => setTimeout(r, ms));
  $('#test').hidden = !test;
  const say = (t, l) => { if ($('#title').textContent !== t) $('#title').textContent = t; $('#lead').textContent = l; };
  const show = o => {
    const code = o.status === '待付款' && o.payCode, atm = o.payment === 'ATM', rows = [['訂單編號', o.orderNo], ['商品', `${o.product} × ${o.qty}`], ['總計', nt(o.total)], ['付款方式', o.method]];
    if (code) { if (atm) { const [b, a] = o.payCode.split('-'); rows.push(['銀行代碼', b, 1], ['轉帳帳號', a, 1]); } else rows.push(['繳費代碼', o.payCode, 1]); rows.push(['繳費期限', o.payExpire]); }
    $('#info').replaceChildren(...rows.flatMap(([k, v, c]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = k; d.textContent = v; if (c) d.className = 'is-code'; return [t, d]; }));
    $('#info').hidden = false;
    if (o.status === '已付款') say('付款成功', '謝謝您的訂購。商品會寄到您指定的 7-ELEVEN 門市，到店後請憑證件取貨。');
    else if (o.status === '付款失敗') say('付款沒有完成', '這筆訂單沒有扣款成功。您可以重新訂購，或改用其他付款方式。');
    else if (o.status === '已取消') say('訂單已取消', '這筆訂單已超過付款期限。需要的話，歡迎重新訂購。');
    else if (o.status === '已退款') say('訂單已退款', '退款入帳時間依發卡銀行或金融機構作業為準。');
    else if (code) say('訂單已成立，等待付款', atm ? '請在期限前轉帳到下方帳號，金額須與總計相同。' : '請在期限前到超商的多媒體機輸入代碼，列印繳費單後到櫃檯付款。');
    else say('正在確認付款結果', '付款結果通常會在一分鐘內更新。如果已經付款，請不要重複付款。');
    return !(o.status === '待付款' && !code);
  };
  if (!api || !q.get('o')) return say('找不到這筆訂單', '請確認網址是否完整，或來信 info@mrearmusic.com。');
  for (let i = 0; i < 20; i++) {
    try {
      const o = await (await fetch(`${api}/order?o=${encodeURIComponent(q.get('o'))}&t=${encodeURIComponent(q.get('t') || '')}`)).json();
      if (o.code === 'NOT_FOUND') return say('找不到這筆訂單', '請確認網址是否完整，或來信 info@mrearmusic.com。');
      if (o.ok && show(o)) return;
    } catch { /* 下一輪再試 */ }
    await wait(i < 5 ? 2500 : 6000);
  }
  if ($('#info').hidden) say('暫時查不到訂單', '請稍後重新整理。如果已經付款，請不要重複付款，並來信 info@mrearmusic.com。');
  else say('尚未收到付款結果', '如果已經付款，請稍後重新整理，不要重複付款。如果剛才離開了付款頁，可以重新訂購。');
})();
