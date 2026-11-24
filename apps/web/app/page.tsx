'use client';
import { useEffect, useState } from 'react';
import { API, money } from '../lib/api';
import { ProductArtwork } from '../components/product-artwork';

type Product = { id: string; name: string; slug: string; description: string; category: string; priceCents: number; skus: { id: string; stocks: { onHand: number; reserved: number }[] }[]; seller: { storeName: string } };
export default function Home() {
  const [items,setItems]=useState<Product[]>([]); const [q,setQ]=useState(''); const [category,setCategory]=useState(''); const [error,setError]=useState(''); const [loading,setLoading]=useState(true);
  async function load() {
    setLoading(true); setError('');
    try { const p=new URLSearchParams(); if(q)p.set('q',q); if(category)p.set('category',category);
      const r=await fetch(`${API}/api/v1/products?${p}`).then(x=>x.json()); if(!r.data)throw new Error(r.error?.message||'Could not load products'); setItems(r.data);
    } catch(e:any){setError(e.message)} finally{setLoading(false)}
  }
  useEffect(()=>{load()},[]);
  return <main className="shell">
    <section className="hero"><div className="eyebrow">A marketplace built for many sellers</div><h1>Good finds.<br/>Independent stores.</h1><p className="muted">Discover thoughtfully selected products from independent sellers.</p></section>
    <div className="toolbar"><input className="field" placeholder="Search products…" value={q} onChange={e=>setQ(e.target.value)} onKeyDown={e=>e.key==='Enter'&&load()}/><select className="field" value={category} onChange={e=>{setCategory(e.target.value);setTimeout(load,0)}}><option value="">All categories</option><option>Electronics</option><option>Accessories</option><option>Home</option><option>Stationery</option></select><button className="btn" onClick={load}>Search</button></div>
    {error&&<div className="notice error">{error} — start the API with Docker Compose.</div>}
    {loading?<p className="muted">Loading catalog…</p>:<div className="grid">{items.map(p=><article className="product" key={p.id}><ProductArtwork name={p.name} category={p.category}/><div className="eyebrow">{p.category}</div><h3>{p.name}</h3><p className="muted small">{p.description}</p><div className="row"><span className="price">{money(p.priceCents)}</span><span className="small muted">{p.seller?.storeName}</span></div><a className="btn" href={`/products/${p.slug}`}>View product</a></article>)}</div>}
    <section className="panel"><h2>Shop with confidence</h2><p className="muted">Orders are reserved against warehouse stock, payment is sandbox-only, and your order history stays attached to your account.</p></section>
  </main>;
}
