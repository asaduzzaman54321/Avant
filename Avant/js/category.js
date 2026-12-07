const NAMES = {
  cloths:'Cloths Items', electronics:'Electronics & Gadgets', homeappliance:'Home Appliance',
  circuit:'Circuit Board', mobilelaptop:'Mobile & Laptop', beauty:'Beauty & Fashion',
  toys:'Toys', ornaments:'Ornaments', food:'Food & Beverage'
};
const cat = qs('cat') || '';
let ALL = [];

document.addEventListener('DOMContentLoaded', async ()=>{
  const title = cat ? NAMES[cat] : 'All Products';
  document.getElementById('catTitle').textContent = title;
  document.title = `AVANT — ${title}`;
  if(cat) document.getElementById('catFilter').value = cat;

  if(cat){ ALL = await fetchProducts(cat); }
  else{
    const keys = Object.keys(NAMES);
    const chunks = await Promise.all(keys.map(k=>fetchProducts(k)));
    ALL = chunks.flat();
  }
  render();
  initReveal();
});

function applyFilters(){
  const q = document.getElementById('q').value.trim().toLowerCase();
  const cf = document.getElementById('catFilter').value;
  const pf = document.getElementById('priceFilter').value;
  const sort = document.getElementById('sort').value;
  let list = ALL.slice();
  if(cf) list = list.filter(p=>p.cat===cf);
  if(q)  list = list.filter(p=>(p.name+' '+(p.desc||'')).toLowerCase().includes(q));
  if(pf){ const [min,max] = pf.split('-').map(Number); list = list.filter(p=>p.price>=min && p.price<=max); }
  switch(sort){
    case 'price-asc': list.sort((a,b)=>a.price-b.price); break;
    case 'price-desc':list.sort((a,b)=>b.price-a.price); break;
    case 'name-asc':  list.sort((a,b)=>a.name.localeCompare(b.name)); break;
    case 'name-desc': list.sort((a,b)=>b.name.localeCompare(a.name)); break;
  }
  return list;
}

function render(){
  const list = applyFilters();
  document.getElementById('resultCount').textContent = `${list.length} product${list.length!==1?'s':''}`;
  const grid = document.getElementById('productGrid');
  if(!list.length){ grid.innerHTML = `<div class="empty" style="grid-column:1/-1">NO PRODUCTS MATCH YOUR FILTERS</div>`; return; }
  grid.innerHTML = list.map(p=>`
    <div class="product reveal" onclick="location.href='product.html?id=${encodeURIComponent(p.id)}'">
      <div class="thumb">
        ${p.badge?`<span class="badge">${p.badge}</span>`:''}
        <img src="${p.img}" alt="${escapeHTML(p.name)}" loading="lazy">
      </div>
      <div class="info">
        <h4>${escapeHTML(p.name)}</h4>
        <p>${escapeHTML(p.desc||'Premium · Cinematic Edition')}</p>
        <div class="price">${money(p.price)}${p.old?`<small>${money(p.old)}</small>`:''}</div>
      </div>
      <button class="add" onclick="event.stopPropagation();Cart.add(${JSON.stringify(p).replace(/"/g,'&quot;')})">Add to Cart</button>
    </div>
  `).join('');
  initReveal();
}

['q','catFilter','priceFilter','sort'].forEach(id=>{
  document.addEventListener('input', e=>{ if(e.target.id===id) render(); });
});