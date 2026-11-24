import { PrismaClient, Role, SellerStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
const db = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('MarketSphere123!', 10);
  const accounts = [
    { email: 'admin@marketsphere.local', name: 'Marketplace Admin', role: Role.ADMIN },
    { email: 'seller@marketsphere.local', name: 'Demo Seller', role: Role.SELLER },
    { email: 'warehouse@marketsphere.local', name: 'Warehouse Operator', role: Role.WAREHOUSE },
    { email: 'support@marketsphere.local', name: 'Support Agent', role: Role.SUPPORT },
    { email: 'customer@marketsphere.local', name: 'Demo Customer', role: Role.CUSTOMER }
  ];
  const users: Record<string, any> = {};
  for (const a of accounts) {
    users[a.role] = await db.user.upsert({
      where: { email: a.email }, update: {},
      create: { ...a, passwordHash }
    });
  }
  const seller = await db.seller.upsert({
    where: { userId: users.SELLER.id }, update: { status: SellerStatus.APPROVED },
    create: { userId: users.SELLER.id, storeName: 'Northstar Goods', status: SellerStatus.APPROVED }
  });
  const warehouse = await db.warehouse.upsert({
    where: { id: 'demo-warehouse' }, update: {},
    create: { id: 'demo-warehouse', name: 'Central Demo Warehouse', location: 'Local demo' }
  });
  const products = [
    { name: 'Studio Headphones', slug: 'studio-headphones', category: 'Electronics', priceCents: 7999, description: 'Comfortable over-ear headphones for everyday listening.', code: 'NS-HEAD-01', stock: 12 },
    { name: 'Canvas Everyday Tote', slug: 'canvas-everyday-tote', category: 'Accessories', priceCents: 2499, description: 'Durable canvas tote with a clean minimalist profile.', code: 'NS-TOTE-01', stock: 18 },
    { name: 'Desk Light Mini', slug: 'desk-light-mini', category: 'Home', priceCents: 4299, description: 'Compact adjustable desk light for focused work.', code: 'NS-LIGHT-01', stock: 7 },
    { name: 'Linen Notebook', slug: 'linen-notebook', category: 'Stationery', priceCents: 1299, description: 'A simple notebook for notes, plans and ideas.', code: 'NS-NOTE-01', stock: 25 }
  ];
  for (const p of products) {
    const product = await db.product.upsert({
      where: { slug: p.slug }, update: {},
      create: { sellerId: seller.id, name: p.name, slug: p.slug, category: p.category, priceCents: p.priceCents, description: p.description }
    });
    const sku = await db.sKU.upsert({
      where: { code: p.code }, update: {},
      create: { productId: product.id, code: p.code, variant: { size: 'Standard', color: 'Default' } }
    });
    await db.stock.upsert({
      where: { skuId_warehouseId: { skuId: sku.id, warehouseId: warehouse.id } },
      update: {}, create: { skuId: sku.id, warehouseId: warehouse.id, onHand: p.stock }
    });
  }
  await db.cart.upsert({ where: { userId: users.CUSTOMER.id }, update: {}, create: { userId: users.CUSTOMER.id } });
  await db.promotion.upsert({
    where: { code: 'WELCOME10' }, update: {},
    create: { code: 'WELCOME10', percentOff: 10, active: true, maxUses: 100 }
  });
  console.log('MarketSphere seed complete.');
}
main().catch(e => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
