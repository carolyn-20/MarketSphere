'use client';
import {useEffect} from 'react';
import {clearSession} from '../../lib/api';
export default function Logout(){useEffect(()=>{clearSession();window.location.replace('/')},[]);return <main className="shell"><p className="muted">Signing out…</p></main>}
