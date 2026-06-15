import * as mediasoup from 'mediasoup';
import { Peer } from './Peer';

export interface ChatMessage {
  id: string;
  peerId: string;
  displayName: string;
  text: string;
  timestamp: number;
}

export class Room {
  public id: string;
  public router: mediasoup.types.Router;
  public peers: Map<string, Peer> = new Map();
  public chatHistory: ChatMessage[] = [];

  constructor(id: string, router: mediasoup.types.Router) {
    this.id = id;
    this.router = router;
  }

  addPeer(peer: Peer) {
    this.peers.set(peer.id, peer);
  }

  getPeer(peerId: string): Peer | undefined {
    return this.peers.get(peerId);
  }

  removePeer(peerId: string) {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.close();
      this.peers.delete(peerId);
    }
  }

  getPeersInfo() {
    return Array.from(this.peers.values()).map((peer) => peer.getInfo());
  }

  /** Returns producers from every peer except the given one (for a newly joined peer to consume) */
  getProducersExcept(peerId: string) {
    const result: { peerId: string; producerId: string; kind: mediasoup.types.MediaKind; appData: any }[] = [];
    this.peers.forEach((peer) => {
      if (peer.id === peerId) return;
      peer.producers.forEach((producer) => {
        result.push({ peerId: peer.id, producerId: producer.id, kind: producer.kind, appData: producer.appData });
      });
    });
    return result;
  }

  get isEmpty() {
    return this.peers.size === 0;
  }

  /** Promote the next-oldest remaining peer to host if no host remains */
  ensureHost() {
    const hasHost = Array.from(this.peers.values()).some((p) => p.isHost);
    if (!hasHost) {
      const next = this.peers.values().next().value as Peer | undefined;
      if (next) next.isHost = true;
    }
  }

  close() {
    this.peers.forEach((peer) => peer.close());
    this.peers.clear();
    this.router.close();
  }
}
