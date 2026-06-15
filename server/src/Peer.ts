import * as mediasoup from 'mediasoup';

export interface PeerInfo {
  id: string;
  displayName: string;
  isHost: boolean;
  audioEnabled: boolean;
  videoEnabled: boolean;
}

export class Peer {
  public id: string;
  public displayName: string;
  public isHost: boolean;
  public socketId: string;

  public transports: Map<string, mediasoup.types.WebRtcTransport> = new Map();
  public producers: Map<string, mediasoup.types.Producer> = new Map();
  public consumers: Map<string, mediasoup.types.Consumer> = new Map();

  public audioEnabled = true;
  public videoEnabled = true;

  constructor(id: string, socketId: string, displayName: string, isHost = false) {
    this.id = id;
    this.socketId = socketId;
    this.displayName = displayName;
    this.isHost = isHost;
  }

  addTransport(transport: mediasoup.types.WebRtcTransport) {
    this.transports.set(transport.id, transport);
  }

  getTransport(transportId: string): mediasoup.types.WebRtcTransport | undefined {
    return this.transports.get(transportId);
  }

  addProducer(producer: mediasoup.types.Producer) {
    this.producers.set(producer.id, producer);
  }

  getProducer(producerId: string): mediasoup.types.Producer | undefined {
    return this.producers.get(producerId);
  }

  addConsumer(consumer: mediasoup.types.Consumer) {
    this.consumers.set(consumer.id, consumer);
  }

  getInfo(): PeerInfo {
    return {
      id: this.id,
      displayName: this.displayName,
      isHost: this.isHost,
      audioEnabled: this.audioEnabled,
      videoEnabled: this.videoEnabled,
    };
  }

  close() {
    this.transports.forEach((transport) => transport.close());
    this.transports.clear();
    this.producers.clear();
    this.consumers.clear();
  }
}
