import { PrismaClient, Role, SellerStatus } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
const db = new PrismaClient();

async function main() {
  const warehouse = await db.warehouse.upsert({
    where: { id: 'demo-warehouse' }, update: {},
    create: { id: 'demo-warehouse', name: 'Central Warehouse', location: 'Singapore' }
  });

  // Create the initial admin only when deployment secrets are explicitly configured.
  const adminEmail = process.env.MARKETPLACE_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.MARKETPLACE_ADMIN_PASSWORD;
  if (adminEmail && adminPassword && adminPassword.length >= 12) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await db.user.upsert({
      where: { email: adminEmail }, update: {},
      create: { email: adminEmail, name: 'Marketplace Admin', role: Role.ADMIN, passwordHash }
    });
  }

  // Private catalog seed account has a random, never-displayed password.
  const catalogEmail = 'catalog@marketsphere.local';
  const catalogHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 12);
  const catalogUser = await db.user.upsert({
    where: { email: catalogEmail }, update: {},
    create: { email: catalogEmail, name: 'Catalog Store', role: Role.SELLER, passwordHash: catalogHash }
  });
  const seller = await db.seller.upsert({
    where: { userId: catalogUser.id }, update: { status: SellerStatus.APPROVED },
    create: { userId: catalogUser.id, storeName: 'Northstar Goods', status: SellerStatus.APPROVED }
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
  await db.promotion.upsert({
    where: { code: 'WELCOME10' }, update: {},
    create: { code: 'WELCOME10', percentOff: 10, active: true, maxUses: 100 }
  });
  console.log('MarketSphere seed complete.');
}
main().catch(e => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
