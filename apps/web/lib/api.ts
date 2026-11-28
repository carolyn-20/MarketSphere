export const API = process.env.NEXT_PUBLIC_API_URL || '';
export function token() { if (typeof window === 'undefined') return ''; return localStorage.getItem('ms_token') || ''; }
export const demoProducts = [
  { id:'demo-1', name:'Studio Headphones', slug:'studio-headphones', description:'Comfortable over-ear headphones for everyday listening.', category:'Electronics', priceCents:7999, skus:[{id:'demo-sku-1',code:'NS-HEAD-01',stocks:[{onHand:12,reserved:0}]}], seller:{storeName:'Northstar Goods'} },
  { id:'demo-2', name:'Canvas Everyday Tote', slug:'canvas-everyday-tote', description:'Durable canvas tote with a clean minimalist profile.', category:'Accessories', priceCents:2499, skus:[{id:'demo-sku-2',code:'NS-TOTE-01',stocks:[{onHand:18,reserved:0}]}], seller:{storeName:'Northstar Goods'} },
  { id:'demo-3', name:'Desk Light Mini', slug:'desk-light-mini', description:'Compact adjustable desk light for focused work.', category:'Home', priceCents:4299, skus:[{id:'demo-sku-3',code:'NS-LIGHT-01',stocks:[{onHand:7,reserved:0}]}], seller:{storeName:'Northstar Goods'} },
  { id:'demo-4', name:'Linen Notebook', slug:'linen-notebook', description:'A simple notebook for notes, plans and ideas.', category:'Stationery', priceCents:1299, skus:[{id:'demo-sku-4',code:'NS-NOTE-01',stocks:[{onHand:25,reserved:0}]}], seller:{storeName:'Northstar Goods'} }
];
function demoMode(){return typeof window!=='undefined' && localStorage.getItem('ms_demo')==='1';}
function demoCart(){try{return JSON.parse(localStorage.getItem('ms_demo_cart')||'[]')}catch{return []}}
function saveCart(items:any[]){localStorage.setItem('ms_demo_cart',JSON.stringify(items))}
export async function api(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers); headers.set('Content-Type', 'application/json');
  const access = token(); if (access) headers.set('Authorization', `Bearer ${access}`);
  if(demoMode()){
    const method=(init.method||'GET').toUpperCase(); const body=init.body?JSON.parse(String(init.body)): {};
    if(path==='/api/v1/cart' && method==='GET'){const items=demoCart();return {data:{items, totalCents:items.reduce((s:number,i:any)=>s+i.sku.product.priceCents*i.quantity,0)}}}
    if(path==='/api/v1/cart/items' && method==='POST'){const product=demoProducts.find(p=>p.skus[0].id===body.skuId);if(!product)throw new Error('Product not found');const items=demoCart();const found=items.find((i:any)=>i.sku.id===product.skus[0].id);if(found)found.quantity+=body.quantity||1;else items.push({id:product.id,sku:{...product.skus[0],product},quantity:body.quantity||1});saveCart(items);return {data:{added:true}}}
    if(path==='/api/v1/checkout' && method==='POST'){const items=demoCart();if(!items.length)throw new Error('Your cart is empty');const order={id:'DEMO-'+Date.now(),status:'PENDING',items:items.map((i:any)=>({productName:i.sku.product.name,quantity:i.quantity,unitPriceCents:i.sku.product.priceCents})),totalCents:items.reduce((s:number,i:any)=>s+i.sku.product.priceCents*i.quantity,0)};localStorage.setItem('ms_demo_orders',JSON.stringify([order,...JSON.parse(localStorage.getItem('ms_demo_orders')||'[]')]));saveCart([]);return {data:order,paymentMode:'DEMO'}}
    if(path==='/api/v1/orders' && method==='GET')return {data:JSON.parse(localStorage.getItem('ms_demo_orders')||'[]')};
    return {data:[]};
  }
  const response = await fetch(`${API}${path}`, { ...init, headers, cache: 'no-store' });
  const responseBody = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(responseBody?.error?.message || `Request failed (${response.status})`);
  return responseBody;
}
export const money = (cents: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(cents / 100);
