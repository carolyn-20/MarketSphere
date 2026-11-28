import './globals.css';
import type { Metadata } from 'next';
export const metadata: Metadata = { title: 'MarketSphere | Marketplace', description: 'Multi-vendor commerce demo' };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body><header className="topbar"><a className="brand" href="/">Market<span>Sphere</span></a><nav><a href="/">Discover</a><a href="/cart">Cart</a><a href="/orders">Orders</a><a href="/seller">Seller</a><a href="/admin">Admin</a><a href="/login">Sign in</a><a href="/signup">Sign up</a><a href="/logout">Sign out</a></nav></header>{children}<footer className="shell footer">MarketSphere educational demo · Sandbox payments · Synthetic data only</footer></body></html>;
}
