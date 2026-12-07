function renderCart(){
  const layout = document.getElementById('cartLayout');
  const items = Cart.get();
  if(!items.length){
    layout.innerHTML = `<div class="empty-cart">YOUR CART IS EMPTY — <a href="index.html#categories">START SHOPPING</a></div>`;
    return;
  }
  const subtotal = Cart.total();
  const shipping = subtotal>100?0:9.99;
  const tax = +(subtotal*0.08).toFixed(2);
  const total = +(subtotal+shipping+tax).toFixed(2);

  layout.innerHTML = `
    <div class="cart-items">
      ${items.map(x=>`
        <div class="cart-row">
          <img src="${x.img}" alt="">
          <div>
            <h4>${escapeHTML(x.name)}</h4>
            <div class="cat">${escapeHTML(x.cat||'avant')}</div>
            <div class="pr">${money(x.price)}</div>
            <div class="qty">
              <button data-id="${x.id}" data-act="dec">−</button>
              <span>${x.qty}</span>
              <button data-id="${x.id}" data-act="inc">+</button>
            </div>
            <button class="rm" data-id="${x.id}" data-act="rm">Remove</button>
          </div>
          <div style="text-align:right"><div class="pr">${money(x.price*x.qty)}</div></div>
        </div>`).join('')}
    </div>
    <aside class="summary">
      <h3>Order Summary</h3>
      <div class="line"><span>Subtotal</span><b>${money(subtotal)}</b></div>
      <div class="line"><span>Shipping</span><b>${shipping===0?'FREE':money(shipping)}</b></div>
      <div class="line"><span>Tax (8%)</span><b>${money(tax)}</b></div>
      <div class="total"><span>TOTAL</span><span>${money(total)}</span></div>
      <a href="checkout.html" class="btn btn-solid">Checkout →</a>
      <button class="btn" style="width:100%;margin-top:10px" onclick="if(confirm('Clear cart?')){Cart.clear();renderCart();}">Clear Cart</button>
    </aside>`;

  layout.querySelectorAll('button[data-act]').forEach(b=>{
    b.onclick = ()=>{
      const id = b.dataset.id, act = b.dataset.act;
      const cur = Cart.get().find(x=>x.id===id);
      if(!cur) return;
      if(act==='inc') Cart.updateQty(id, cur.qty+1);
      if(act==='dec') Cart.updateQty(id, cur.qty-1);
      if(act==='rm'){ Cart.remove(id); showToast('Removed'); }
      renderCart(); updateCartCount();
    };
  });
}
document.addEventListener('DOMContentLoaded', renderCart);