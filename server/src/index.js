import Fastify from 'fastify';
import cors from '@fastify/cors';
import { PrismaClient } from '@prisma/client';
import { startWorkerEngine } from './queue.js';
import { scrapeArenaModels } from './services/automation.js';

const fastify = Fastify({ logger: true });
const prisma = new PrismaClient();

fastify.register(cors, { origin: '*' });

// Global Middleware: Token API Auth Validator
async function authenticateApiKey(request, reply) {
  const authHeader = request.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return reply.code(401).send({ error: 'Unauthorized. Valid API token signature required.' });
  }
  const keyStr = authHeader.split(' ')[1];
  const apiKeyDoc = await prisma.apiKey.findUnique({
    where: { key: keyStr },
    include: { user: true }
  });
  if (!apiKeyDoc || (apiKeyDoc.expiresAt && apiKeyDoc.expiresAt < new Date())) {
    return reply.code(401).send({ error: 'Invalid or expired credentials context.' });
  }
  request.user = apiKeyDoc.user;
}

// Route: Handle System Direct Playground Prompt Queues
fastify.post('/api/v1/jobs', async (request, reply) => {
  await authenticateApiKey(request, reply);
  const { model, prompt, imageUrl } = request.body;

  if (!model || !prompt) {
    return reply.code(400).send({ error: 'Missing required configuration keys: [model, prompt]' });
  }

  // Deduct credit usage tracking checks
  if (request.user.credits <= 0) {
    return reply.code(402).send({ error: 'Insufficient Nanocloud computing balance. Please upgrade tier.' });
  }

  const newJob = await prisma.job.create({
    data: {
      userId: request.user.id,
      model,
      prompt,
      imageUrl,
      status: 'PENDING'
    }
  });

  await prisma.user.update({
    where: { id: request.user.id },
    data: { credits: { decrement: 1 } }
  });

  return reply.code(202).send({ jobId: newJob.id, status: newJob.status });
});

// Route: Get Status updates
fastify.get('/api/v1/jobs/:id', async (request, reply) => {
  await authenticateApiKey(request, reply);
  const { id } = request.params;
  const job = await prisma.job.findFirst({
    where: { id, userId: request.user.id }
  });
  if (!job) return reply.code(404).send({ error: 'Target job instance context omitted or missing.' });
  return job;
});

// Route: Live Catalog Scraper Endpoint
fastify.get('/api/v1/models', async (request, reply) => {
  try {
    const models = await scrapeArenaModels();
    return { models };
  } catch (error) {
    return reply.code(500).send({ error: 'Failed to poll active remote upstream components.' });
  }
});

// Initialization
const start = async () => {
  try {
    await fastify.listen({ port: process.env.PORT || 8080, host: '0.0.0.0' });
    startWorkerEngine(parseInt(process.env.CONCURRENCY_LIMIT || '4'));
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};
start();
