// ================= AVANT SHARED APP =================
const API = 'http://localhost:4000/api';

(function applyBrand(){
  const b = localStorage.getItem('avant_brand') || 'gold';
  document.body.setAttribute('data-brand', b);
})();

function initReveal(){
  const io = new IntersectionObserver(es=>es.forEach(e=>{
    if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target);}
  }),{threshold:.14});
  document.querySelectorAll('.reveal').forEach(el=>io.observe(el));
}

const Cart = {
  get(){ try{ return JSON.parse(localStorage.getItem('avant_cart')||'[]'); }catch{ return []; } },
  set(items){ localStorage.setItem('avant_cart', JSON.stringify(items)); updateCartCount(); },
  add(product){
    const items = Cart.get();
    const i = items.findIndex(x=>x.id===product.id);
    if(i>-1){ items[i].qty += 1; } else { items.push({...product, qty:1}); }
    Cart.set(items); showToast('Added to cart');
  },
  remove(id){ Cart.set(Cart.get().filter(x=>x.id!==id)); },
  updateQty(id, qty){
    const items = Cart.get().map(x=>x.id===id?{...x,qty:Math.max(1,qty)}:x);
    Cart.set(items);
  },
  clear(){ Cart.set([]); },
  count(){ return Cart.get().reduce((s,x)=>s+x.qty,0); },
  total(){ return Cart.get().reduce((s,x)=>s+ (x.price*x.qty),0); }
};
function updateCartCount(){
  document.querySelectorAll('.cart-btn .count').forEach(el=>{ el.textContent = Cart.count(); });
}
function showToast(msg){
  let t = document.querySelector('.toast');
  if(!t){ t=document.createElement('div'); t.className='toast'; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('show');
  clearTimeout(t._tm);
  t._tm = setTimeout(()=>t.classList.remove('show'),1800);
}
function money(n){ return '$'+(Number(n)||0).toFixed(2); }
function qs(name){ return new URLSearchParams(location.search).get(name); }
function escapeHTML(s){ return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }

async function fetchProducts(cat){
  try{
    const r = await fetch(`${API}/products?cat=${encodeURIComponent(cat)}`);
    if(r.ok){ return await r.json(); }
  }catch(e){}
  return localCatalogue(cat);
}
function localCatalogue(cat){
  const name = cat.charAt(0).toUpperCase()+cat.slice(1);
  const arr = [];
  for(let i=1;i<=50;i++){
    const price = +(20 + Math.random()*180).toFixed(2);
    arr.push({
      id:`${cat}-${i}`, cat,
      name:`${name} — Item ${i}`,
      desc:'Premium · Cinematic Edition',
      price, old:+ (price*1.35).toFixed(2),
      img:`https://picsum.photos/seed/${cat}${i}/600/600`,
      badge: i%7===0?'NEW':(i%11===0?'HOT':'')
    });
  }
  return arr;
}

document.addEventListener('DOMContentLoaded', ()=>{
  updateCartCount();
  initReveal();
});