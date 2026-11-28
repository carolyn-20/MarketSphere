import 'dotenv/config';
import express, { Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import crypto from 'crypto';
import { z } from 'zod';
import { db } from './db';
import { auth, allow, AuthRequest, verifyPassword, signToken, hashPassword } from './security';

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.WEB_ORIGIN || 'http://localhost:3000' }));
app.use(express.json({ limit: '1mb' }));
app.use((req, res, next) => {
  const id = req.header('x-request-id') || crypto.randomUUID();
  res.setHeader('x-request-id', id);
  (req as any).requestId = id;
  next();
});
app.use(rateLimit({ windowMs: 60_000, limit: 120, standardHeaders: true, legacyHeaders: false }));
const fail = (res: Response, status: number, code: string, message: string) => res.status(status).json({ error: { code, message } });

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'marketsphere-api' }));
app.get('/ready', async (_req, res) => {
  try { await db.$queryRaw`SELECT 1`; res.json({ status: 'ready' }); }
  catch { fail(res, 503, 'NOT_READY', 'Database is unavailable'); }
});

app.post('/api/v1/auth/signup', async (req, res) => {
  const parsed = z.object({ name: z.string().trim().min(2).max(80), email: z.string().email().transform(v => v.toLowerCase().trim()), password: z.string().min(8).max(128) }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Name, valid email, and password (at least 8 characters) are required');
  const exists = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (exists) return fail(res, 409, 'EMAIL_EXISTS', 'An account with this email already exists');
  const passwordHash = await hashPassword(parsed.data.password);
  try {
    const user = await db.user.create({ data: { name: parsed.data.name, email: parsed.data.email, passwordHash }, select: { id: true, name: true, email: true, role: true } });
    const accessToken = signToken({ id: user.id, role: user.role });
    res.status(201).json({ accessToken, user });
  } catch { return fail(res, 409, 'EMAIL_EXISTS', 'An account with this email already exists'); }
});

app.post('/api/v1/auth/login', async (req, res) => {
  const parsed = z.object({ email: z.string().email().transform(v => v.toLowerCase().trim()), password: z.string().min(8) }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Valid email and password are required');
  const user = await db.user.findUnique({ where: { email: parsed.data.email }, include: { seller: true } });
  if (!user || !user.active || !(await verifyPassword(parsed.data.password, user.passwordHash))) return fail(res, 401, 'LOGIN_FAILED', 'Email or password is incorrect');
  res.json({ accessToken: signToken({ id: user.id, role: user.role, sellerId: user.seller?.id }), user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

app.post('/api/v1/sellers/apply', auth, async (req: AuthRequest, res) => {
  const parsed = z.object({ storeName: z.string().min(2).max(80) }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Store name is required');
  if (req.user!.role !== 'CUSTOMER') return fail(res, 409, 'ROLE_CONFLICT', 'Only customer accounts can apply in this demo');
  const existing = await db.seller.findUnique({ where: { userId: req.user!.id } });
  if (existing) return fail(res, 409, 'APPLICATION_EXISTS', 'A seller application already exists');
  const seller = await db.seller.create({ data: { userId: req.user!.id, storeName: parsed.data.storeName, status: 'PENDING' } });
  await db.auditEvent.create({ data: { actorId: req.user!.id, action: 'SELLER_APPLIED', entityType: 'Seller', entityId: seller.id } });
  res.status(201).json({ data: seller });
});
app.get('/api/v1/admin/sellers', auth, allow('ADMIN'), async (_req, res) => {
  res.json({ data: await db.seller.findMany({ include: { user: { select: { name: true, email: true } } }, orderBy: { createdAt: 'desc' } }) });
});
app.patch('/api/v1/admin/sellers/:id/status', auth, allow('ADMIN'), async (req: AuthRequest, res) => {
  const parsed = z.object({ status: z.enum(['APPROVED', 'REJECTED', 'SUSPENDED']) }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid seller status');
  const seller = await db.seller.update({ where: { id: req.params.id }, data: { status: parsed.data.status, ...(parsed.data.status === 'APPROVED' ? { user: { update: { role: 'SELLER' } } } : {}) } }).catch(() => null);
  if (!seller) return fail(res, 404, 'SELLER_NOT_FOUND', 'Seller not found');
  await db.auditEvent.create({ data: { actorId: req.user!.id, action: 'SELLER_STATUS_CHANGED', entityType: 'Seller', entityId: seller.id, metadata: { status: seller.status } } });
  res.json({ data: seller });
});

app.get('/api/v1/products', async (req, res) => {
  const q = String(req.query.q || '');
  const category = req.query.category ? String(req.query.category) : undefined;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const where: any = { active: true, seller: { status: 'APPROVED' }, ...(category ? { category } : {}),
    ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }] } : {}) };
  const [items, total] = await Promise.all([
    db.product.findMany({ where, include: { seller: { select: { storeName: true } }, skus: { include: { stocks: true } } }, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' } }),
    db.product.count({ where })
  ]);
  res.json({ data: items, meta: { page, limit, total } });
});
app.get('/api/v1/products/:id', async (req, res) => {
  const product = await db.product.findFirst({ where: { OR: [{ id: req.params.id }, { slug: req.params.id }], active: true }, include: { seller: { select: { storeName: true } }, skus: { include: { stocks: true } }, reviews: true } });
  if (!product) return fail(res, 404, 'NOT_FOUND', 'Product not found');
  res.json({ data: product });
});

app.get('/api/v1/cart', auth, async (req: AuthRequest, res) => {
  const cart = await db.cart.findUnique({ where: { userId: req.user!.id }, include: { items: { include: { sku: { include: { product: true, stocks: true } } } } } });
  res.json({ data: cart });
});
app.post('/api/v1/cart/items', auth, async (req: AuthRequest, res) => {
  const parsed = z.object({ skuId: z.string().min(1), quantity: z.number().int().min(1).max(20) }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'SKU and quantity (1–20) are required');
  const sku = await db.sKU.findUnique({ where: { id: parsed.data.skuId }, include: { product: true } });
  if (!sku || !sku.product.active) return fail(res, 404, 'SKU_NOT_FOUND', 'Available SKU not found');
  const cart = await db.cart.upsert({ where: { userId: req.user!.id }, update: {}, create: { userId: req.user!.id } });
  const item = await db.cartItem.upsert({ where: { cartId_skuId: { cartId: cart.id, skuId: sku.id } }, update: { quantity: { increment: parsed.data.quantity } }, create: { cartId: cart.id, skuId: sku.id, quantity: parsed.data.quantity } });
  res.status(201).json({ data: item });
});
app.delete('/api/v1/cart/items/:id', auth, async (req: AuthRequest, res) => {
  const cart = await db.cart.findUnique({ where: { userId: req.user!.id } });
  if (!cart) return fail(res, 404, 'CART_NOT_FOUND', 'Cart not found');
  const item = await db.cartItem.findFirst({ where: { id: req.params.id, cartId: cart.id } });
  if (!item) return fail(res, 404, 'ITEM_NOT_FOUND', 'Cart item not found');
  await db.cartItem.delete({ where: { id: item.id } });
  res.json({ data: { deleted: true } });
});

app.post('/api/v1/checkout', auth, async (req: AuthRequest, res) => {
  const parsed = z.object({ idempotencyKey: z.string().min(8), promotionCode: z.string().optional() }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'A valid idempotency key is required');
  const prior = await db.order.findUnique({ where: { idempotencyKey: parsed.data.idempotencyKey }, include: { items: true } });
  if (prior) return res.json({ data: prior, replayed: true });
  const cart = await db.cart.findUnique({ where: { userId: req.user!.id }, include: { items: { include: { sku: { include: { product: true, stocks: true } } } } } });
  if (!cart?.items.length) return fail(res, 400, 'EMPTY_CART', 'Your cart is empty');
  try {
    const order = await db.$transaction(async tx => {
      let subtotal = 0;
      for (const item of cart.items) {
        const stock = item.sku.stocks[0];
        if (!stock) throw new Error('STOCK_NOT_CONFIGURED');
        const changed = await tx.stock.updateMany({ where: { id: stock.id, onHand: { gte: item.quantity }, reserved: { lte: stock.onHand - item.quantity } }, data: { reserved: { increment: item.quantity } } });
        if (changed.count !== 1) throw new Error('OUT_OF_STOCK');
        subtotal += item.sku.product.priceCents * item.quantity;
      }
      let discount = 0;
      if (parsed.data.promotionCode) {
        const promo = await tx.promotion.findUnique({ where: { code: parsed.data.promotionCode } });
        if (!promo || !promo.active || (promo.expiresAt && promo.expiresAt < new Date()) || (promo.maxUses !== null && promo.usedCount >= promo.maxUses)) throw new Error('INVALID_PROMOTION');
        discount = Math.round(subtotal * promo.percentOff / 100);
        await tx.promotion.update({ where: { id: promo.id }, data: { usedCount: { increment: 1 } } });
      }
      const created = await tx.order.create({ data: {
        userId: req.user!.id, subtotalCents: subtotal, discountCents: discount, totalCents: subtotal - discount,
        idempotencyKey: parsed.data.idempotencyKey,
        items: { create: cart.items.map(i => ({ skuId: i.skuId, productName: i.sku.product.name, quantity: i.quantity, unitPriceCents: i.sku.product.priceCents })) }
      }, include: { items: true } });
      for (const item of cart.items) {
        const stock = item.sku.stocks[0];
        await tx.reservation.create({ data: { skuId: item.skuId, stockId: stock.id, quantity: item.quantity, orderId: created.id, expiresAt: new Date(Date.now() + 15 * 60_000) } });
      }
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      await tx.payment.create({ data: { orderId: created.id, amountCents: created.totalCents, status: 'PENDING' } });
      await tx.auditEvent.create({ data: { actorId: req.user!.id, action: 'ORDER_CREATED', entityType: 'Order', entityId: created.id } });
      return created;
    }, { isolationLevel: 'Serializable' });
    res.status(201).json({ data: order, paymentMode: 'SANDBOX', message: 'Order created; payment is pending in sandbox mode.' });
  } catch (e: any) {
    const code = e.message === 'OUT_OF_STOCK' ? 'OUT_OF_STOCK' : e.message === 'INVALID_PROMOTION' ? 'INVALID_PROMOTION' : 'CHECKOUT_CONFLICT';
    return fail(res, 409, code, code === 'OUT_OF_STOCK' ? 'Stock is no longer available' : code === 'INVALID_PROMOTION' ? 'Promotion is invalid or expired' : 'Checkout could not complete; inspect stock and retry with a new key');
  }
});

app.get('/api/v1/orders', auth, async (req: AuthRequest, res) => {
  const where: any = req.user!.role === 'ADMIN' || req.user!.role === 'SUPPORT' ? {} : { userId: req.user!.id };
  const orders = await db.order.findMany({ where, include: { items: true, payment: true, shipment: true }, orderBy: { createdAt: 'desc' } });
  res.json({ data: orders });
});
app.get('/api/v1/orders/:id', auth, async (req: AuthRequest, res) => {
  const order = await db.order.findUnique({ where: { id: req.params.id }, include: { items: true, payment: true, shipment: true } });
  if (!order) return fail(res, 404, 'ORDER_NOT_FOUND', 'Order not found');
  if (!['ADMIN', 'SUPPORT'].includes(req.user!.role) && order.userId !== req.user!.id) return fail(res, 403, 'ORDER_FORBIDDEN', 'You cannot view this order');
  res.json({ data: order });
});
app.post('/api/v1/orders/:id/returns', auth, async (req: AuthRequest, res) => {
  const parsed = z.object({ reason: z.string().min(5).max(500) }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Return reason must contain at least five characters');
  const order = await db.order.findUnique({ where: { id: req.params.id } });
  if (!order || (order.userId !== req.user!.id && !['ADMIN', 'SUPPORT'].includes(req.user!.role))) return fail(res, 404, 'ORDER_NOT_FOUND', 'Order not found');
  if (!['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'].includes(order.status)) return fail(res, 409, 'RETURN_NOT_ALLOWED', 'Order is not eligible for a return');
  const result = await db.returnRequest.create({ data: { orderId: order.id, userId: req.user!.id, reason: parsed.data.reason } });
  await db.order.update({ where: { id: order.id }, data: { status: 'RETURN_REQUESTED' } });
  res.status(201).json({ data: result });
});
app.get('/api/v1/returns', auth, allow('ADMIN', 'SUPPORT'), async (_req, res) => {
  res.json({ data: await db.returnRequest.findMany({ orderBy: { createdAt: 'desc' } }) });
});
app.patch('/api/v1/returns/:id/status', auth, allow('ADMIN', 'SUPPORT'), async (req, res) => {
  const parsed = z.object({ status: z.enum(['APPROVED', 'REJECTED', 'REFUNDED']) }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid return status');
  const item = await db.returnRequest.update({ where: { id: req.params.id }, data: { status: parsed.data.status } }).catch(() => null);
  if (!item) return fail(res, 404, 'RETURN_NOT_FOUND', 'Return request not found');
  if (parsed.data.status === 'REFUNDED') await db.order.update({ where: { id: item.orderId }, data: { status: 'REFUNDED' } });
  res.json({ data: item });
});

app.post('/api/v1/seller/products', auth, allow('SELLER'), async (req: AuthRequest, res) => {
  const parsed = z.object({ name: z.string().min(2), description: z.string().min(5), category: z.string().min(2), priceCents: z.number().int().positive(), sku: z.string().min(3), stock: z.number().int().min(0) }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid product details');
  const seller = await db.seller.findUnique({ where: { userId: req.user!.id } });
  if (!seller || seller.status !== 'APPROVED') return fail(res, 403, 'SELLER_NOT_APPROVED', 'Seller account is not approved');
  const warehouse = await db.warehouse.findFirst();
  if (!warehouse) return fail(res, 503, 'WAREHOUSE_MISSING', 'No warehouse is configured');
  const slug = parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + crypto.randomBytes(3).toString('hex');
  const product = await db.product.create({ data: {
    sellerId: seller.id, name: parsed.data.name, slug, description: parsed.data.description,
    category: parsed.data.category, priceCents: parsed.data.priceCents,
    skus: { create: { code: parsed.data.sku, variant: { type: 'standard' }, stocks: { create: { warehouseId: warehouse.id, onHand: parsed.data.stock } } } }
  }, include: { skus: { include: { stocks: true } } } });
  res.status(201).json({ data: product });
});
app.patch('/api/v1/seller/products/:id', auth, allow('SELLER', 'ADMIN'), async (req: AuthRequest, res) => {
  const product = await db.product.findUnique({ where: { id: req.params.id } });
  if (!product) return fail(res, 404, 'PRODUCT_NOT_FOUND', 'Product not found');
  if (req.user!.role === 'SELLER') {
    const seller = await db.seller.findUnique({ where: { userId: req.user!.id } });
    if (!seller || product.sellerId !== seller.id) return fail(res, 403, 'SELLER_OWNERSHIP', 'You cannot edit another seller product');
  }
  const parsed = z.object({ name: z.string().min(2).optional(), description: z.string().min(5).optional(), priceCents: z.number().int().positive().optional(), active: z.boolean().optional() }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Invalid product update');
  res.json({ data: await db.product.update({ where: { id: product.id }, data: parsed.data }) });
});
app.delete('/api/v1/seller/products/:id', auth, allow('SELLER', 'ADMIN'), async (req: AuthRequest, res) => {
  const product = await db.product.findUnique({ where: { id: req.params.id } });
  if (!product) return fail(res, 404, 'PRODUCT_NOT_FOUND', 'Product not found');
  if (req.user!.role === 'SELLER') {
    const seller = await db.seller.findUnique({ where: { userId: req.user!.id } });
    if (!seller || product.sellerId !== seller.id) return fail(res, 403, 'SELLER_OWNERSHIP', 'You cannot manage another seller product');
  }
  await db.product.update({ where: { id: product.id }, data: { active: false } });
  res.json({ data: { deleted: true } });
});
app.get('/api/v1/seller/products', auth, allow('SELLER'), async (req: AuthRequest, res) => {
  const seller = await db.seller.findUnique({ where: { userId: req.user!.id } });
  if (!seller) return fail(res, 404, 'SELLER_NOT_FOUND', 'Seller profile not found');
  res.json({ data: await db.product.findMany({ where: { sellerId: seller.id }, include: { skus: { include: { stocks: true } } } }) });
});

app.post('/api/v1/warehouse/stock-adjustments', auth, allow('WAREHOUSE', 'ADMIN'), async (req, res) => {
  const parsed = z.object({ stockId: z.string(), delta: z.number().int().refine(n => n !== 0), reason: z.string().min(3), idempotencyKey: z.string().min(8) }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Stock adjustment payload is invalid');
  try {
    const movement = await db.$transaction(async tx => {
      const prior = await tx.stockMovement.findUnique({ where: { idempotencyKey: parsed.data.idempotencyKey } });
      if (prior) return prior;
      const stock = await tx.stock.findUnique({ where: { id: parsed.data.stockId } });
      if (!stock || stock.onHand + parsed.data.delta < stock.reserved) throw new Error('INVALID_STOCK_CHANGE');
      const updated = await tx.stock.update({ where: { id: stock.id }, data: { onHand: { increment: parsed.data.delta } } });
      const row = await tx.stockMovement.create({ data: { stockId: stock.id, delta: parsed.data.delta, reason: parsed.data.reason, idempotencyKey: parsed.data.idempotencyKey } });
      return row;
    });
    res.status(201).json({ data: movement });
  } catch { return fail(res, 409, 'STOCK_ADJUSTMENT_CONFLICT', 'Stock adjustment would make available stock negative'); }
});

app.post('/api/v1/reviews', auth, async (req: AuthRequest, res) => {
  const parsed = z.object({ productId: z.string(), rating: z.number().int().min(1).max(5), comment: z.string().min(3).max(1000) }).safeParse(req.body);
  if (!parsed.success) return fail(res, 400, 'VALIDATION_ERROR', 'Review is invalid');
  const review = await db.review.upsert({
    where: { productId_userId: { productId: parsed.data.productId, userId: req.user!.id } },
    update: { rating: parsed.data.rating, comment: parsed.data.comment },
    create: { ...parsed.data, userId: req.user!.id }
  });
  res.status(201).json({ data: review });
});

app.get('/api/v1/admin/summary', auth, allow('ADMIN'), async (_req, res) => {
  const [orders, products, sellers, revenue, returns] = await Promise.all([
    db.order.count(), db.product.count(), db.seller.count(),
    db.order.aggregate({ where: { status: { in: ['PAID', 'PROCESSING', 'PARTIALLY_FULFILLED', 'SHIPPED', 'DELIVERED'] } }, _sum: { totalCents: true } }),
    db.returnRequest.count({ where: { status: 'REQUESTED' } })
  ]);
  res.json({ data: { orders, products, sellers, revenueCents: revenue._sum.totalCents || 0, pendingReturns: returns } });
});
app.get('/api/v1/admin/settlements', auth, allow('ADMIN'), async (_req, res) => {
  res.json({ data: await db.settlement.findMany({ include: { seller: true }, orderBy: { periodEnd: 'desc' } }) });
});

app.post('/api/v1/webhooks/:provider', async (req, res) => {
  const provider = req.params.provider;
  if (!['payment', 'shipping'].includes(provider)) return fail(res, 404, 'PROVIDER_NOT_FOUND', 'Unknown webhook provider');
  const secret = provider === 'payment' ? process.env.PAYMENT_WEBHOOK_SECRET : process.env.SHIPPING_WEBHOOK_SECRET;
  const signature = req.header('x-signature') || '';
  const raw = JSON.stringify(req.body);
  const expected = crypto.createHmac('sha256', secret || '').update(raw).digest('hex');
  const a = Buffer.from(signature), b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return fail(res, 401, 'BAD_SIGNATURE', 'Webhook signature is invalid');
  const eventId = String(req.body.eventId || '');
  if (!eventId) return fail(res, 400, 'EVENT_ID_REQUIRED', 'Event ID is required');
  const payloadHash = crypto.createHash('sha256').update(raw).digest('hex');
  try { await db.webhookEvent.create({ data: { id: eventId, provider, payloadHash } }); }
  catch { return res.json({ received: true, deduplicated: true }); }
  if (provider === 'payment' && req.body.orderId) {
    await db.$transaction(async tx => {
      const order = await tx.order.findUnique({ where: { id: String(req.body.orderId) } });
      if (!order || order.status !== 'PENDING') return;
      await tx.order.update({ where: { id: order.id }, data: { status: 'PAID' } });
      await tx.payment.update({ where: { orderId: order.id }, data: { status: 'SUCCEEDED', providerRef: String(req.body.paymentRef || eventId) } });
      await tx.reservation.updateMany({ where: { orderId: order.id, status: 'ACTIVE' }, data: { status: 'CONSUMED' } });
      const reservations = await tx.reservation.findMany({ where: { orderId: order.id } });
      for (const r of reservations) await tx.stock.update({ where: { id: r.stockId }, data: { onHand: { decrement: r.quantity }, reserved: { decrement: r.quantity } } });
    });
  }
  if (provider === 'shipping' && req.body.orderId) {
    await db.shipment.upsert({
      where: { orderId: String(req.body.orderId) },
      update: { status: String(req.body.status || 'IN_TRANSIT'), providerRef: String(req.body.trackingRef || eventId) },
      create: { orderId: String(req.body.orderId), status: String(req.body.status || 'IN_TRANSIT'), providerRef: String(req.body.trackingRef || eventId) }
    });
  }
  res.json({ received: true, deduplicated: false });
});

app.use((err: any, req: any, res: any, _next: any) => {
  const requestId = req.requestId || 'unknown';
  console.error(JSON.stringify({ level: 'error', requestId, message: err?.message || 'unknown error' }));
  res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Unexpected server error', requestId } });
});
const port = Number(process.env.PORT || process.env.API_PORT || 4000);
if (require.main === module) app.listen(port, () => console.log(`MarketSphere API listening on ${port}`));
export default app;
