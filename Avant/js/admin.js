let EDIT_ID = null;
let selectedFile = null;

async function adminLogin(){
  const username = document.getElementById('adminUser').value;
  const password = document.getElementById('adminPass').value;
  const r = await fetch(`${API}/admin/login`, {
    method:'POST', headers:{'Content-Type':'application/json'},
    body:JSON.stringify({username,password}), credentials:'include'
  });
  if(r.ok){
    document.getElementById('adminGate').style.display='none';
    document.getElementById('adminPanel').style.display='block';
    loadProducts();
    showToast('AVANT admin session active');
  } else showToast('Wrong credentials');
}

async function checkAuth(){
  try{
    const r = await fetch(`${API}/admin/check`, {credentials:'include'});
    const j = await r.json();
    if(j.isAdmin){
      document.getElementById('adminGate').style.display='none';
      document.getElementById('adminPanel').style.display='block';
      loadProducts();
    }
  }catch(e){}
}

async function loadProducts(){
  let list = [];
  try{
    const r = await fetch(`${API}/products`);
    if(r.ok) list = await r.json();
  }catch(e){}
  if(!list.length) list = localCatalogue('cloths').slice(0,10);
  document.getElementById('pCount').textContent = list.length;
  document.getElementById('adminProducts').innerHTML = list.map(p=>`
    <div class="adm-item">
      <img src="${p.img}" alt="">
      <div class="cat">${escapeHTML(p.cat||'')}</div>
      <h4>${escapeHTML(p.name)}</h4>
      <div class="pr">${money(p.price)}</div>
      <div class="acts">
        <button data-edit="${p.id}">Edit</button>
        <button class="del" data-del="${p.id}">Del</button>
      </div>
    </div>`).join('');

  document.querySelectorAll('[data-del]').forEach(b=>b.onclick = async ()=>{
    if(!confirm('Delete this product?')) return;
    try{ await fetch(`${API}/products/${b.dataset.del}`, {method:'DELETE', credentials:'include'}); }catch(e){}
    showToast('Deleted'); loadProducts();
  });
  document.querySelectorAll('[data-edit]').forEach(b=>b.onclick = async ()=>{
    try{
      const r = await fetch(`${API}/products/${b.dataset.edit}`);
      if(!r.ok) return;
      const p = await r.json();
      const f = document.getElementById('productForm');
      Object.keys(p).forEach(k=>{ if(f[k]!==undefined) f[k].value = p[k]??''; });
      EDIT_ID = p.id;
      window.scrollTo({top:200,behavior:'smooth'});
      showToast('Loaded for editing');
    }catch(e){ showToast('Backend offline'); }
  });
}

// Drag & drop uploader
function setupDropZone(){
  const dropZone = document.getElementById('dropZone');
  const fileInput = document.getElementById('fileInput');
  const previewBox = document.getElementById('previewBox');
  const previewImg = document.getElementById('previewImg');
  if(!dropZone) return;

  dropZone.onclick = ()=> fileInput.click();
  fileInput.onchange = (e)=>{ if(e.target.files[0]) handleFile(e.target.files[0]); };
  ['dragenter','dragover','dragleave','drop'].forEach(ev=>
    dropZone.addEventListener(ev, e=>{ e.preventDefault(); e.stopPropagation(); })
  );
  dropZone.addEventListener('dragenter', ()=> dropZone.classList.add('drag'));
  dropZone.addEventListener('dragleave', ()=> dropZone.classList.remove('drag'));
  dropZone.addEventListener('drop', (e)=>{
    dropZone.classList.remove('drag');
    const file = e.dataTransfer.files[0];
    if(file) handleFile(file);
  });

  function handleFile(file){
    if(!file.type.startsWith('image/')) return showToast('Only images allowed');
    if(file.size > 8*1024*1024) return showToast('Max 8MB');
    selectedFile = file;
    const reader = new FileReader();
    reader.onload = (e)=>{
      previewImg.src = e.target.result;
      previewBox.style.display = 'block';
      dropZone.style.display = 'none';
    };
    reader.readAsDataURL(file);
  }
  window.clearPreview = ()=>{
    selectedFile = null; previewImg.src=''; previewBox.style.display='none';
    dropZone.style.display='block'; fileInput.value='';
    document.querySelector('[name="img"]').value='';
  };
}

document.getElementById('productForm').onsubmit = async (e)=>{
  e.preventDefault();
  let imgUrl = document.querySelector('[name="img"]').value;

  if(selectedFile){
    const fd = new FormData(); fd.append('file', selectedFile);
    try{
      const r = await fetch(`${API}/upload`, {method:'POST', body:fd, credentials:'include'});
      const j = await r.json();
      imgUrl = j.url;
    }catch(err){ showToast('Upload failed'); return; }
  }

  const fd = new FormData(e.target);
  const body = Object.fromEntries(fd);
  body.img = imgUrl;
  if(!body.old) delete body.old;
  if(EDIT_ID) body.id = EDIT_ID;

  try{
    const url = EDIT_ID ? `${API}/products/${EDIT_ID}` : `${API}/products`;
    const method = EDIT_ID ? 'PUT' : 'POST';
    const r = await fetch(url, {method, headers:{'Content-Type':'application/json'}, body:JSON.stringify(body), credentials:'include'});
    if(!r.ok){ showToast('Save failed — login required?'); return; }
    showToast(EDIT_ID ? 'Updated' : 'Created');
    EDIT_ID = null;
    e.target.reset();
    if(window.clearPreview) window.clearPreview();
    loadProducts();
  }catch(err){ showToast('Save failed'); }
};

document.addEventListener('DOMContentLoaded', ()=>{
  checkAuth();
  setupDropZone();
  initReveal();
});