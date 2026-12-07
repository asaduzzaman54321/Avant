function renderCheckout(){
  const root = document.getElementById('checkoutRoot');
  const items = Cart.get();
  if(!items.length){
    root.innerHTML = `<div class="empty-cart" style="max-width:700px;margin:40px auto">YOUR CART IS EMPTY — <a href="index.html#categories">START SHOPPING</a></div>`;
    return;
  }
  const subtotal = Cart.total();
  const shipping = subtotal>100?0:9.99;
  const tax = +(subtotal*0.08).toFixed(2);
  const total = +(subtotal+shipping+tax).toFixed(2);

  root.innerHTML = `
    <form class="checkout" id="checkoutForm">
      <div class="form-panel">
        <h3>Contact</h3>
        <div class="field"><label>Email</label><input type="email" name="email" required></div>
        <div class="field"><label>Phone</label><input type="tel" name="phone" required></div>
        <h3>Shipping Address</h3>
        <div class="row2">
          <div class="field"><label>First Name</label><input name="first" required></div>
          <div class="field"><label>Last Name</label><input name="last" required></div>
        </div>
        <div class="field"><label>Street Address</label><input name="address" required></div>
        <div class="row2">
          <div class="field"><label>City</label><input name="city" required></div>
          <div class="field"><label>ZIP / Postal</label><input name="zip" required></div>
        </div>
        <div class="field"><label>Country</label>
          <select name="country" required>
            <option>United States</option><option>United Kingdom</option><option>Canada</option>
            <option>Australia</option><option>Germany</option><option>India</option><option>Other</option>
          </select>
        </div>
      </div>
      <aside class="summary">
        <h3>Order Summary</h3>
        ${items.map(x=>`<div class="line"><span>${escapeHTML(x.name)} ×${x.qty}</span><b>${money(x.price*x.qty)}</b></div>`).join('')}
        <div class="line" style="border-top:1px solid var(--line);padding-top:12px;margin-top:12px"><span>Subtotal</span><b>${money(subtotal)}</b></div>
        <div class="line"><span>Shipping</span><b>${shipping===0?'FREE':money(shipping)}</b></div>
        <div class="line"><span>Tax (8%)</span><b>${money(tax)}</b></div>
        <div class="total"><span>TOTAL</span><span>${money(total)}</span></div>
        <button type="submit" class="btn btn-solid" style="width:100%;margin-top:20px">Pay with Stripe →</button>
        <p style="color:var(--muted);font-size:11px;letter-spacing:1px;margin-top:14px;text-align:center">🔒 Secure payment via Stripe</p>
      </aside>
    </form>`;

  document.getElementById('checkoutForm').onsubmit = async (e)=>{
    e.preventDefault();
    const items = Cart.get().map(x=>({name:x.name, price:x.price, qty:x.qty, img:x.img}));
    try{
      const res = await fetch(`${API}/create-checkout-session`, {
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({items})
      });
      const data = await res.json();
      if(data.url) window.location.href = data.url;
      else showToast('Payment setup failed');
    }catch(err){ showToast('Server error — check backend'); }
  };
}
document.addEventListener('DOMContentLoaded', ()=>{
  renderCheckout();
  if(qs('success')==='true'){
    Cart.clear();
    document.getElementById('checkoutRoot').innerHTML = `
      <div class="success" style="max-width:700px;margin:60px auto;padding:40px;text-align:center;background:var(--panel);border:1px solid var(--accent);border-radius:2px">
        <h2 style="font-family:'Bebas Neue';letter-spacing:4px;font-size:42px;color:var(--accent-soft)">PAYMENT SUCCESSFUL</h2>
        <p style="color:var(--muted);margin-top:14px">Thank you for your order at AVANT.</p>
        <a href="index.html" class="btn" style="margin-top:26px">Back to Home</a>
      </div>`;
  }
});