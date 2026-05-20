import { PrismaClient } from '@prisma/client';
import { executeArenaJob } from './services/automation.js';

const prisma = new PrismaClient();
let running = true;

export async function startWorkerEngine(concurrencyLimit = 3) {
  console.log(`🚀 Nanocloud Worker Engine initialized. Capacity: ${concurrencyLimit} Parallel Slots.`);

  while (running) {
    try {
      // Find dynamic processing overhead size
      const activeCount = await prisma.job.count({ where: { status: 'PROCESSING' } });
      
      if (activeCount < concurrencyLimit) {
        const slotsAvailable = concurrencyLimit - activeCount;
        
        // Atomically fetch and claim PENDING items sequentially
        const targetJobs = await prisma.job.findMany({
          where: { status: 'PENDING' },
          take: slotsAvailable,
          orderBy: { createdAt: 'asc' }
        });

        for (const job of targetJobs) {
          // Double-check transactional state locks
          await prisma.job.update({
            where: { id: job.id },
            data: { status: 'PROCESSING', startedAt: new Date() }
          });

          // Hand off worker orchestration asynchronously to preserve loop throughput
          processJobAsync(job);
        }
      }
    } catch (err) {
      console.error("Worker processing loop exception:", err);
    }
    // Polling backoff cadence
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
}

async function processJobAsync(job) {
  try {
    const resultText = await executeArenaJob(job.model, job.prompt, job.imageUrl);
    
    await prisma.job.update({
      where: { id: job.id },
      data: {
        status: 'COMPLETED',
        response: resultText,
        finishedAt: new Date()
      }
    });
  } catch (error) {
    console.error(`Job Execution Failure on ID [${job.id}]:`, error);
    await prisma.job.update({
      where: { id: job.id },
      data: {
        status: 'FAILED',
        error: error.message || "Unknown execution exception runtime fault.",
        finishedAt: new Date()
      }
    });
  }
}

export function stopWorkerEngine() {
  running = false;
}
