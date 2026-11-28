export const API = process.env.NEXT_PUBLIC_API_URL || '';
export function token() { if (typeof window === 'undefined') return ''; return localStorage.getItem('ms_token') || ''; }
export function currentUser(){ if(typeof window==='undefined')return null;try{return JSON.parse(localStorage.getItem('ms_user')||'null')}catch{return null}}
export function saveSession(payload:any){if(typeof window==='undefined')return;localStorage.setItem('ms_token',payload.accessToken);localStorage.setItem('ms_user',JSON.stringify(payload.user));}
export function clearSession(){if(typeof window==='undefined')return;localStorage.removeItem('ms_token');localStorage.removeItem('ms_user');}
export async function api(path: string, init: RequestInit = {}) {
  if(!API) throw new Error('Backend is not configured. API URL is missing.');
  const headers = new Headers(init.headers); if(init.body)headers.set('Content-Type','application/json');
  const access = token(); if (access) headers.set('Authorization', `Bearer ${access}`);
  const response = await fetch(`${API}${path}`, { ...init, headers, cache: 'no-store' });
  const responseBody = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(responseBody?.error?.message || `Request failed (${response.status})`);
  return responseBody;
}
export const money = (cents: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(cents / 100);
