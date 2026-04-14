import PQueue from 'p-queue';

export const aiQueue = new PQueue({
  concurrency: 2,
  interval: 1000,
  intervalCap: 4
});

export const enqueueAiJob = (job) => aiQueue.add(job);
