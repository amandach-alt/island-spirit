/* ─────────────────────────────────────────────
   島嶼之志｜購買與串接設定（只需要改這個檔案）
   ───────────────────────────────────────────── */
window.MREAR = {
  price: 980,          // 單價（NT$）。改價時 index.html 內的顯示文字也要一併更新
  maxQty: 10,          // 單次可選數量上限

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
  info: [],

  /* 5. 自訂購物車：若使用站內購物車或 SDK，在這裡接手。
     回傳 true 表示已處理，頁面不再跳轉。
     可使用頁面上預留的 #cart-mount 與 #payment-mount。 */
  onCheckout: null     // (order) => { cart.add(order.sku, order.qty); return true; }
};
