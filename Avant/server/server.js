require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const session = require('express-session');
const Stripe  = require('stripe');
const low     = require('lowdb');
const FileSync = require('lowdb/adapters/FileSync');

const stripe = Stripe(process.env.STRIPE_SECRET_KEY || '');

const DB_FILE = path.join(__dirname,'db.json');
if(!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify({products:[],orders:[]},null,2));
const db = low(new FileSync(DB_FILE));
db.defaults({products:[],orders:[]}).write();

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:8080', credentials: true }));
app.use(express.json({limit:'10mb'}));
app.use(session({
  secret: process.env.SESSION_SECRET || 'avant-dev-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 3600000
  }
}));

// Upload (memory so it works for both local disk & Supabase)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 8*1024*1024 } });

// Ensure local uploads dir for local-disk mode
const UP_DIR = path.join(__dirname,'uploads');
if(!fs.existsSync(UP_DIR)) fs.mkdirSync(UP_DIR);
app.use('/uploads', express.static(UP_DIR));

// ---------- Supabase (optional) ----------
let supabase = null;
if(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_KEY){
  const { createClient } = require('@supabase/supabase-js');
  supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
  console.log('✅ Supabase connected');
} else {
  console.log('ℹ️  Supabase not configured — using local db.json');
}

// ---------- AUTH ----------
const ADMIN_USER = process.env.ADMIN_USER || 'admin';
const ADMIN_PASS = process.env.ADMIN_PASS || 'AVANT2026';

function adminRequired(req,res,next){
  if(!req.session.isAdmin) return res.status(401).json({error:'Unauthorized'});
  next();
}

app.post('/api/admin/login', (req,res)=>{
  const { username, password } = req.body;
  if(username === ADMIN_USER && password === ADMIN_PASS){
    req.session.isAdmin = true;
    return res.json({ok:true});
  }
  res.status(401).json({error:'Invalid credentials'});
});
app.get('/api/admin/check', (req,res)=> res.json({isAdmin: !!req.session.isAdmin}));
app.post('/api/admin/logout', (req,res)=> req.session.destroy(()=>res.json({ok:true})));

// ---------- PRODUCTS ----------
app.get('/api/products', async (req,res)=>{
  if(supabase){
    let q = supabase.from('products').select('*');
    if(req.query.cat) q = q.eq('cat', req.query.cat);
    const { data, error } = await q.order('created_at',{ascending:false});
    if(error) return res.status(500).json({error});
    return res.json(data);
  }
  let list = db.get('products').value();
  if(req.query.cat) list = list.filter(p=>p.cat===req.query.cat);
  res.json(list);
});

app.get('/api/products/:id', async (req,res)=>{
  if(supabase){
    const { data, error } = await supabase.from('products').select('*').eq('id',req.params.id).maybeSingle();
    if(error || !data) return res.status(404).json({error:'Not found'});
    return res.json(data);
  }
  const p = db.get('products').find({id:req.params.id}).value();
  if(!p) return res.status(404).json({error:'Not found'});
  res.json(p);
});

app.post('/api/products', adminRequired, async (req,res)=>{
  const p = {
    id: req.body.id || ('p-'+Date.now()),
    cat: req.body.cat || 'cloths',
    name: req.body.name || 'Untitled',
    desc: req.body.desc || '',
    price: Number(req.body.price)||0,
    old_price: req.body.old?Number(req.body.old):null,
    img: req.body.img || '',
    video: req.body.video || '',
    badge: req.body.badge || ''
  };
  if(supabase){
    const { data, error } = await supabase.from('products').insert([p]).select();
    if(error) return res.status(500).json({error});
    return res.status(201).json(data[0]);
  }
  db.get('products').push({...p, old:p.old_price, createdAt:new Date().toISOString()}).write();
  res.status(201).json(p);
});

app.put('/api/products/:id', adminRequired, async (req,res)=>{
  const upd = {...req.body};
  if(upd.old) { upd.old_price = Number(upd.old); delete upd.old; }
  if(supabase){
    const { data, error } = await supabase.from('products').update(upd).eq('id',req.params.id).select();
    if(error) return res.status(500).json({error});
    return res.json(data[0]);
  }
  if(!db.get('products').find({id:req.params.id}).value()) return res.status(404).json({error:'Not found'});
  db.get('products').find({id:req.params.id}).assign(upd).write();
  res.json(db.get('products').find({id:req.params.id}).value());
});

app.delete('/api/products/:id', adminRequired, async (req,res)=>{
  if(supabase){
    const { error } = await supabase.from('products').delete().eq('id',req.params.id);
    if(error) return res.status(500).json({error});
    return res.json({ok:true});
  }
  db.get('products').remove({id:req.params.id}).write();
  res.json({ok:true});
});

// ---------- UPLOAD ----------
app.post('/api/upload', adminRequired, upload.single('file'), async (req,res)=>{
  if(!req.file) return res.status(400).json({error:'No file'});
  if(supabase){
    const filename = `${Date.now()}-${req.file.originalname.replace(/\s+/g,'_')}`;
    const { error } = await supabase.storage.from('product-images').upload(filename, req.file.buffer, { contentType: req.file.mimetype });
    if(error) return res.status(500).json({error});
    const { data: { publicUrl } } = supabase.storage.from('product-images').getPublicUrl(filename);
    return res.json({ url: publicUrl });
  }
  const filename = `${Date.now()}-${req.file.originalname.replace(/\s+/g,'_')}`;
  fs.writeFileSync(path.join(UP_DIR, filename), req.file.buffer);
  res.json({ url: `/uploads/${filename}` });
});

// ---------- STRIPE ----------
app.post('/api/create-checkout-session', async (req,res)=>{
  try{
    const { items } = req.body;
    if(!items?.length) return res.status(400).json({error:'No items'});
    const line_items = items.map(it=>({
      price_data: {
        currency:'usd',
        product_data:{ name: it.name, images: it.img?[it.img]:[] },
        unit_amount: Math.round(it.price*100)
      },
      quantity: it.qty
    }));
    const session = await stripe.checkout.sessions.create({
      payment_method_types:['card'],
      line_items,
      mode:'payment',
      success_url: `${process.env.CLIENT_URL}/checkout.html?success=true`,
      cancel_url:  `${process.env.CLIENT_URL}/cart.html?canceled=true`
    });
    res.json({ id: session.id, url: session.url });
  }catch(e){
    res.status(500).json({error:e.message});
  }
});

// ---------- ORDERS ----------
app.get('/api/orders', adminRequired, (req,res)=> res.json(db.get('orders').value()));
app.post('/api/orders', (req,res)=>{
  const o = {...req.body, id:'o-'+Date.now()};
  if(!supabase) db.get('orders').push(o).write();
  res.status(201).json(o);
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, ()=> console.log(`✅ AVANT API on http://localhost:${PORT}`));