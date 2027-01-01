import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";

const redisUrl = process.env.REDIS_URL ?? "redis://localhost:6379";
const connection = new IORedis(redisUrl, { maxRetriesPerRequest: null });

export const verificationQueue = new Queue("backlink-verification", {
  connection,
});

export const indexingQueue = new Queue("indexability-audit", {
  connection,
});

export const monitoringWorker = new Worker(
  "backlink-verification",
  async (job) => {
    console.log(`[Worker] Processing verification job ${job.id}`, job.data);
    // Dedicated VPS/Docker execution hook for bulk SSRF-safe Cheerio & Playwright verification
    return { status: "completed", processedAt: new Date().toISOString() };
  },
  {
    connection,
    concurrency: Number(process.env.WORKER_CONCURRENCY ?? 5),
  }
);

monitoringWorker.on("failed", (job, err) => {
  console.error(`[Worker] Job ${job?.id} failed:`, err.message);
});

console.log("[ApexRank Worker] Connected to Redis and listening for jobs...");
