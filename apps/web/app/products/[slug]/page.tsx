'use client';
import { useEffect,useState } from 'react';
import { API,api,money,demoProducts } from '../../../lib/api';
import { ProductArtwork } from '../../../components/product-artwork';
export default function ProductPage({params}:{params:{slug:string}}){const [p,setP]=useState<any>(null);const [error,setError]=useState('');const [message,setMessage]=useState('');
useEffect(()=>{fetch(`${API}/api/v1/products/${params.slug}`).then(r=>r.json()).then(r=>r.data?setP(r.data):setP(demoProducts.find(x=>x.slug===params.slug)||null)).catch(()=>setP(demoProducts.find(x=>x.slug===params.slug)||null))},[params.slug]);
async function add(){try{if(!localStorage.getItem('ms_demo')){setMessage('Sign in to add items.');return;}const sku=p.skus?.[0];if(!sku)throw new Error('No SKU available');await api('/api/v1/cart/items',{method:'POST',body:JSON.stringify({skuId:sku.id,quantity:1})});setMessage('Added to your cart.')}catch(e:any){setMessage(e.message)}}
if(!p)return <main className="shell"><p className="notice">{error||'Product not found.'}</p><a href="/">Back to catalog</a></main>;
return <main className="shell"><div className="panel"><ProductArtwork name={p.name} category={p.category} className="product-artwork-large"/><div className="eyebrow">{p.category}</div><h1>{p.name}</h1><p className="muted">{p.description}</p><div className="price">{money(p.priceCents)}</div><p className="small muted">Sold by {p.seller?.storeName}</p><button className="btn" onClick={add}>Add to cart</button>{message&&<p className="notice">{message} <a href="/cart">View cart →</a></p>}</div></main>}
