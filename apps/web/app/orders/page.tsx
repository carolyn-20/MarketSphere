'use client';
import {useEffect,useState} from 'react';
import {api,money} from '../../lib/api';
export default function Orders(){const [orders,setOrders]=useState<any[]>([]);const [error,setError]=useState('');
useEffect(()=>{api('/api/v1/orders').then(r=>setOrders(r.data)).catch(e=>setError(e.message))},[]);
return <main className="shell"><h1 style={{fontSize:34}}>Your orders</h1>{error&&<p className="notice error">{error}</p>}{orders.map(o=><article className="panel" key={o.id}><div className="row"><b>Order {o.id.slice(0,10)}</b><span className="eyebrow">{o.status}</span></div><p className="muted small">{new Date(o.createdAt).toLocaleString()}</p>{o.items.map((i:any)=><p key={i.id}>{i.productName} × {i.quantity}</p>)}<b>{money(o.totalCents)}</b></article>)}{!orders.length&&!error&&<p className="muted">No orders yet.</p>}</main>}
