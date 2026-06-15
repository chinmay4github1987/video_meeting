import * as mediasoup from 'mediasoup';
import { mediasoupConfig } from './config';

const workers: mediasoup.types.Worker[] = [];
let nextWorkerIndex = 0;

export async function createWorkers(): Promise<void> {
  for (let i = 0; i < mediasoupConfig.numWorkers; i++) {
    const worker = await mediasoup.createWorker({
      rtcMinPort: mediasoupConfig.worker.rtcMinPort,
      rtcMaxPort: mediasoupConfig.worker.rtcMaxPort,
      logLevel: mediasoupConfig.worker.logLevel,
      logTags: mediasoupConfig.worker.logTags,
    });

    worker.on('died', () => {
      console.error(`mediasoup worker ${worker.pid} died, exiting in 2 seconds...`);
      setTimeout(() => process.exit(1), 2000);
    });

    workers.push(worker);
  }

  console.log(`Created ${workers.length} mediasoup worker(s)`);
}

/** Round-robin select a worker to spread routers across CPU cores */
export function getNextWorker(): mediasoup.types.Worker {
  const worker = workers[nextWorkerIndex];
  nextWorkerIndex = (nextWorkerIndex + 1) % workers.length;
  return worker;
}

export async function createRouter(): Promise<mediasoup.types.Router> {
  const worker = getNextWorker();
  return worker.createRouter({ mediaCodecs: mediasoupConfig.router.mediaCodecs });
}
