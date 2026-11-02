import { Worker, Queue } from 'bullmq';
import Redis from 'ioredis';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
const connection = new Redis(redisUrl, { maxRetriesPerRequest: null });

console.log('Starting Matjary Background Worker (BullMQ)...');

export const notificationQueue = new Queue('notifications', { connection });

// Worker for processing outgoing notifications (WhatsApp, SMS, Email)
const notificationWorker = new Worker(
  'notifications',
  async (job) => {
    console.log(`[Worker] Processing notification job ${job.id}: ${job.name}`, job.data);
    // Real provider calls (Paymob, Bosta, Meta WhatsApp) will be executed here in Phase 1
    return { success: true, processedAt: new Date().toISOString() };
  },
  { connection },
);

notificationWorker.on('completed', (job) => {
  console.log(`[Worker] Job ${job.id} completed successfully`);
});

notificationWorker.on('failed', (job, err) => {
  console.error(`[Worker] Job ${job?.id} failed with error:`, err);
});

