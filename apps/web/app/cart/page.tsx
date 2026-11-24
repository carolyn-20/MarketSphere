'use client';
import {useEffect,useState} from 'react';
import {api,money} from '../../lib/api';
export default function Cart(){const [cart,setCart]=useState<any>(null);const [error,setError]=useState('');const [message,setMessage]=useState('');
async function load(){try{const r=await api('/api/v1/cart');setCart(r.data)}catch(e:any){setError(e.message)}}
useEffect(()=>{load()},[]);
async function checkout(){try{const r=await api('/api/v1/checkout',{method:'POST',body:JSON.stringify({idempotencyKey:crypto.randomUUID()})});setMessage(`Order ${r.data.id} created. Payment remains pending in sandbox mode.`);setCart(null)}catch(e:any){setError(e.message)}}
return <main className="shell"><h1 style={{fontSize:34}}>Your cart</h1>{error&&<p className="notice error">{error}</p>}{message&&<p className="notice">{message}</p>}{cart?.items?.map((i:any)=><div className="panel row" key={i.id}><div><b>{i.sku.product.name}</b><div className="muted small">Quantity: {i.quantity}</div></div><b>{money(i.sku.product.priceCents*i.quantity)}</b></div>)}{cart?.items?.length?<button className="btn" onClick={checkout}>Place sandbox order</button>:<p className="muted">Your cart is empty, or sign in to view it.</p>}</main>}
