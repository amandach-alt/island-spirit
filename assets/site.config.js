/* ─────────────────────────────────────────────
   島嶼之志｜購買與串接設定（只需要改這個檔案）
   ───────────────────────────────────────────── */
window.MREAR = {
  price: 980,          // 單價（NT$）。改價時 index.html 內的顯示文字也要一併更新
  maxQty: 10,          // 單次可選數量上限

  /* 0. 綠界線上結帳：填入 Cloudflare Worker 網址後啟用，優先於下方的購買連結與 Email 訂購。
     這裡只放網址，不可放 HashKey、HashIV、API_SECRET。
     apiTest 只在網址加上 ?test=1 時使用，不影響一般顧客。 */
  api: '',             // 正式，例：'https://island-pay.你的帳號.workers.dev'
  apiTest: 'https://island-pay-test.amandach.workers.dev', // 測試環境，不會實際扣款
  apiPreview: 'https://island-pay.amandach.workers.dev', // 正式環境，會實際扣款；只在網址加上 ?live=1 時使用。正式開放時把這個網址填到 api
  turnstileKey: '',    // 選填：Cloudflare Turnstile 的 Site Key（可公開）

  /* 1. 購買連結
     填入商品頁或結帳頁網址，全站「立即購買」就會直接前往。
     網址可帶 {qty}，會自動換成顧客選的數量。
     例：Shopify  'https://商店.myshopify.com/cart/商品規格ID:{qty}'
         一般商品頁 'https://你的商店網址/products/island'
     留空時，按鈕會開啟 Email 訂購視窗。 */
  checkoutUrl: '',

  /* 2. Email 訂購（checkoutUrl 留空時使用） */
  orderEmail: 'info@mrearmusic.com',

  /* 3. 其他銷售通路：顯示在購買按鈕下方
     例：{ name: 'Pinkoi', url: 'https://…' } */
  channels: [],

  /* 4. 付款、物流、退換貨說明：填入後才會顯示
     例：{ title: '付款方式', text: '信用卡、LINE Pay' } */
  info: [
    { title: '付款方式', text: '信用卡、Apple Pay、ATM 虛擬帳號、超商代碼，由綠界科技提供付款服務。' },
    { title: '運送說明', text: '售價已含運費，配送範圍為臺灣本島，寄送至您指定的 7-ELEVEN 門市取貨。付款完成後 10 天內出貨，到店後請憑證件取貨。離島請先來信 info@mrearmusic.com 洽詢，再行訂購。' },
    { title: '退換貨', text: '收到商品次日起 7 天內，可來信申請退貨，無須說明理由。我們會安排取回並負擔退貨運費，收到退回商品後 15 天內退款。請保留完整商品、配件與包裝。若收到瑕疵、破損或寄錯的商品，請附照片來信，我們會為您更換或退款。' },
    { title: '發票', text: '由本公司開立。需要統一編號時，請在訂購備註填寫公司名稱與統一編號。' },
    { title: '賣家資訊', text: '零加壹文創整合有限公司｜統一編號 24969866｜代表人 林振益｜桃園市中壢區龍川四街45號9樓｜電話 02-77094888｜訂單問題與申訴請來信 info@mrearmusic.com' }
  ],

  /* 5. 自訂購物車：若使用站內購物車或 SDK，在這裡接手。
     回傳 true 表示已處理，頁面不再跳轉。
     可使用頁面上預留的 #cart-mount 與 #payment-mount。 */
  onCheckout: null     // (order) => { cart.add(order.sku, order.qty); return true; }
};

/* 正式開放前的付款測試：一般顧客看不到；訂單結果頁需要查詢正式訂單，所以一律啟用 */
(C => {
  const live = new URLSearchParams(location.search).get('live') === '1' || /\/order(\.html)?$/.test(location.pathname);
  if (!C.api && live) C.api = C.apiPreview;
})(window.MREAR);
