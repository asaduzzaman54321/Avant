let CURRENT = null, QTY = 1;
const id = qs('id') || '';
const catFromId = id.split('-')[0] || 'cloths';

document.addEventListener('DOMContentLoaded', async ()=>{
  let p = null;
  try{
    const r = await fetch(`${API}/products/${encodeURIComponent(id)}`);
    if(r.ok) p = await r.json();
  }catch(e){}
  if(!p){
    const list = localCatalogue(catFromId);
    p = list.find(x=>x.id===id) || list[0];
  }
  CURRENT = p;
  document.title = `AVANT — ${p.name}`;
  const gallery = [p.img];
  for(let i=1;i<=4;i++) gallery.push(`https://picsum.photos/seed/${p.id}g${i}/900/900`);
  if(Array.isArray(p.gallery) && p.gallery.length) gallery.splice(0, gallery.length, ...p.gallery);

  document.getElementById('pdp').innerHTML = `
    <div class="gallery">
      <div class="main-img"><img id="mainImg" src="${gallery[0]}" alt="${escapeHTML(p.name)}"></div>
      <div class="thumbs">
        ${gallery.map((g,i)=>`<img src="${g}" data-i="${i}" class="${i===0?'active':''}" alt="view ${i+1}">`).join('')}
      </div>
      <div class="pdp-video">
        <video controls poster="${gallery[0]}">
          <source src="${p.video || 'https://cdn.coverr.co/videos/coverr-a-fashion-shoot-1573/1080p.mp4'}" type="video/mp4">
        </video>
      </div>
    </div>
    <div class="info">
      <div class="kicker">${escapeHTML(p.cat||'AVANT')}</div>
      <h1>${escapeHTML(p.name)}</h1>
      <div class="desc">${escapeHTML(p.desc||'A cinematic edition product.')}</div>
      <div class="price">${money(p.price)}${p.old?`<small>${money(p.old)}</small>`:''}</div>
      <div class="qty"><button id="minus">−</button><span id="qty">1</span><button id="plus">+</button></div>
      <div class="actions">
        <button class="btn btn-solid" id="addBtn">Add to Cart</button>
        <button class="btn" id="buyBtn">Buy Now</button>
      </div>
      <div class="meta">
        <div><b>SKU:</b> ${escapeHTML(p.id)}</div>
        <div><b>Category:</b> ${escapeHTML(p.cat||'—')}</div>
        <div><b>Shipping:</b> Free · 3–5 days</div>
        <div><b>Returns:</b> 30-day cinematic guarantee</div>
      </div>
    </div>`;

  document.querySelectorAll('.thumbs img').forEach(t=>{
    t.onclick = ()=>{
      document.getElementById('mainImg').src = t.src;
      document.querySelectorAll('.thumbs img').forEach(x=>x.classList.remove('active'));
      t.classList.add('active');
    };
  });
  document.getElementById('minus').onclick = ()=>{ QTY=Math.max(1,QTY-1); document.getElementById('qty').textContent=QTY; };
  document.getElementById('plus').onclick  = ()=>{ QTY++; document.getElementById('qty').textContent=QTY; };
  document.getElementById('addBtn').onclick = ()=>{ for(let i=0;i<QTY;i++) Cart.add({id:p.id,name:p.name,price:p.price,img:gallery[0],cat:p.cat}); };
  document.getElementById('buyBtn').onclick = ()=>{ Cart.add({id:p.id,name:p.name,price:p.price,img:gallery[0],cat:p.cat}); location.href='checkout.html'; };
  initReveal();
});