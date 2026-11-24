import 'dotenv/config';
import { Worker, Queue } from 'bullmq';
import IORedis from 'ioredis';
import { db } from './db';

const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', { maxRetriesPerRequest: null });
const queue = new Queue('marketplace-jobs', { connection });
const worker = new Worker('marketplace-jobs', async job => {
  if (job.name !== 'expire-reservations') return;
  const expired = await db.reservation.findMany({ where: { status: 'ACTIVE', expiresAt: { lt: new Date() } }, take: 100 });
  for (const r of expired) {
    await db.$transaction(async tx => {
      const changed = await tx.reservation.updateMany({ where: { id: r.id, status: 'ACTIVE' }, data: { status: 'EXPIRED' } });
      if (changed.count === 1) await tx.stock.update({ where: { id: r.stockId }, data: { reserved: { decrement: r.quantity } } });
    });
  }
  return { expiredCount: expired.length };
}, { connection, concurrency: 5 });
worker.on('failed', (job, err) => console.error(JSON.stringify({ event: 'job_failed', jobId: job?.id, error: err.message })));

async function schedule() {
  await queue.add('expire-reservations', {}, { repeat: { every: 60_000 }, jobId: 'expire-reservations-repeat' });
  console.log('Reservation expiry schedule installed.');
}
schedule().catch(err => console.error('Unable to schedule expiry job', err));
