import { Device, types as mediasoupTypes } from 'mediasoup-client';
import { getSocket, emitAsync } from './socket';
import { Emitter } from './Emitter';
import { ChatMessage, PeerInfo, ProducerSource, RemoteProducerInfo } from '../types';

export interface RemoteTrackEvent {
  peerId: string;
  consumerId: string;
  producerId: string;
  track: MediaStreamTrack;
  kind: 'audio' | 'video';
  source: ProducerSource;
}

export interface PeerStateChangedEvent {
  peerId: string;
  audioEnabled: boolean;
  videoEnabled: boolean;
}

/**
 * Wraps a mediasoup-client Device + Socket.IO signaling connection for a single room.
 * Emits events that the UI layer (React hook) subscribes to.
 */
export class RoomClient extends Emitter {
  private device: Device | null = null;
  private sendTransport: mediasoupTypes.Transport | null = null;
  private recvTransport: mediasoupTypes.Transport | null = null;

  private producers: Map<ProducerSource, mediasoupTypes.Producer> = new Map();
  private consumers: Map<string, mediasoupTypes.Consumer> = new Map();

  public peerId = '';
  public isHost = false;
  public roomId = '';

  async join(roomId: string, displayName: string): Promise<{ peers: PeerInfo[]; chatHistory: ChatMessage[] }> {
    this.roomId = roomId;
    const socket = getSocket();

    if (!socket.connected) {
      await new Promise<void>((resolve, reject) => {
        socket.once('connect', () => resolve());
        socket.once('connect_error', (err) => reject(err));
        socket.connect();
      });
    }

    this.registerSocketListeners();

    const res = await emitAsync<{
      peerId: string;
      isHost: boolean;
      rtpCapabilities: mediasoupTypes.RtpCapabilities;
      peers: PeerInfo[];
      producers: RemoteProducerInfo[];
      chatHistory: ChatMessage[];
    }>('join-room', { roomId, displayName });

    this.peerId = res.peerId;
    this.isHost = res.isHost;

    this.device = new Device();
    await this.device.load({ routerRtpCapabilities: res.rtpCapabilities });

    await this.createSendTransport();
    await this.createRecvTransport();

    // Consume any producers that already exist in the room
    for (const producer of res.producers) {
      await this.consumeRemoteProducer(producer);
    }

    return { peers: res.peers, chatHistory: res.chatHistory };
  }

  private async createSendTransport() {
    const params = await emitAsync('create-transport', { direction: 'send' });
    if (params.error) throw new Error(params.error);

    const transport = this.device!.createSendTransport({
      id: params.id,
      iceParameters: params.iceParameters,
      iceCandidates: params.iceCandidates,
      dtlsParameters: params.dtlsParameters,
    });

    transport.on('connect', async ({ dtlsParameters }, callback, errback) => {
      try {
        await emitAsync('connect-transport', { transportId: transport.id, dtlsParameters });
        callback();
      } catch (err: any) {
        errback(err);
      }
    });

    transport.on('produce', async ({ kind, rtpParameters, appData }, callback, errback) => {
      try {
        const { id } = await emitAsync('produce', {
          transportId: transport.id,
          kind,
          rtpParameters,
          appData,
        });
        callback({ id });
      } catch (err: any) {
        errback(err);
      }
    });

    transport.on('connectionstatechange', (state) => {
      if (state === 'failed' || state === 'disconnected') {
        this.emit('connection-issue', { transport: 'send', state });
      }
    });

    this.sendTransport = transport;
  }

  private async createRecvTransport() {
    const params = await emitAsync('create-transport', { direction: 'recv' });
    if (params.error) throw new Error(params.error);

    const transport = this.device!.createRecvTransport({
      id: params.id,
      iceParameters: params.iceParameters,
      iceCandidates: params.iceCandidates,
      dtlsParameters: params.dtlsParameters,
    });

    transport.on('connect', async ({ dtlsParameters }, callback, errback) => {
      try {
        await emitAsync('connect-transport', { transportId: transport.id, dtlsParameters });
        callback();
      } catch (err: any) {
        errback(err);
      }
    });

    transport.on('connectionstatechange', (state) => {
      if (state === 'failed' || state === 'disconnected') {
        this.emit('connection-issue', { transport: 'recv', state });
      }
    });

    this.recvTransport = transport;
  }

  /** Start sending the local webcam + microphone tracks */
  async produceWebcamMic(stream: MediaStream) {
    const videoTrack = stream.getVideoTracks()[0];
    const audioTrack = stream.getAudioTracks()[0];

    if (videoTrack) {
      const producer = await this.sendTransport!.produce({
        track: videoTrack,
        appData: { source: 'webcam' as ProducerSource },
      });
      this.producers.set('webcam', producer);
    }

    if (audioTrack) {
      const producer = await this.sendTransport!.produce({
        track: audioTrack,
        appData: { source: 'mic' as ProducerSource },
      });
      this.producers.set('mic', producer);
    }
  }

  /** Start sharing the screen; resolves with the local screen stream for preview */
  async startScreenShare(): Promise<MediaStream> {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
    const track = stream.getVideoTracks()[0];

    const producer = await this.sendTransport!.produce({
      track,
      appData: { source: 'screen' as ProducerSource },
    });
    this.producers.set('screen', producer);

    // Stop sharing if the user uses the browser's built-in "Stop sharing" control
    track.addEventListener('ended', () => {
      this.stopScreenShare();
    });

    return stream;
  }

  async stopScreenShare() {
    const producer = this.producers.get('screen');
    if (!producer) return;

    await emitAsync('close-producer', { producerId: producer.id });
    producer.close();
    this.producers.delete('screen');
  }

  async setAudioEnabled(enabled: boolean, track?: MediaStreamTrack) {
    const producer = this.producers.get('mic');
    if (producer) {
      if (enabled) await producer.resume();
      else await producer.pause();
      if (track) producer.track!.enabled = enabled;
    }
    await emitAsync('set-media-state', { kind: 'audio', enabled });
  }

  async setVideoEnabled(enabled: boolean) {
    const producer = this.producers.get('webcam');
    if (producer) {
      if (enabled) await producer.resume();
      else await producer.pause();
      if (producer.track) producer.track.enabled = enabled;
    }
    await emitAsync('set-media-state', { kind: 'video', enabled });
  }

  async sendChatMessage(text: string) {
    await emitAsync('chat-message', { text });
  }

  async muteParticipant(peerId: string) {
    await emitAsync('host-mute-peer', { peerId });
  }

  async removeParticipant(peerId: string) {
    await emitAsync('host-remove-peer', { peerId });
  }

  private async consumeRemoteProducer(info: RemoteProducerInfo) {
    if (!this.device || !this.recvTransport) return;

    const data = await emitAsync('consume', {
      producerId: info.producerId,
      rtpCapabilities: this.device.rtpCapabilities,
    });
    if (data.error) {
      console.error('consume error:', data.error);
      return;
    }

    const source: ProducerSource = (info.appData?.source as ProducerSource) || 'webcam';

    const consumer = await this.recvTransport.consume({
      id: data.id,
      producerId: data.producerId,
      kind: data.kind,
      rtpParameters: data.rtpParameters,
      appData: { peerId: info.peerId, source },
    });

    this.consumers.set(consumer.id, consumer);
    await emitAsync('resume-consumer', { consumerId: consumer.id });

    this.emit('remote-track', {
      peerId: info.peerId,
      consumerId: consumer.id,
      producerId: info.producerId,
      track: consumer.track,
      kind: consumer.kind,
      source,
    } as RemoteTrackEvent);

    consumer.on('transportclose', () => {
      this.consumers.delete(consumer.id);
    });
  }

  private registerSocketListeners() {
    const socket = getSocket();

    socket.on('peer-joined', (peer: PeerInfo) => this.emit('peer-joined', peer));

    socket.on('peer-left', ({ peerId }: { peerId: string }) => this.emit('peer-left', peerId));

    socket.on('peer-state-changed', (data: PeerStateChangedEvent) => this.emit('peer-state-changed', data));

    socket.on('host-changed', ({ peerId }: { peerId: string }) => {
      if (peerId === this.peerId) this.isHost = true;
      this.emit('host-changed', peerId);
    });

    socket.on('chat-message', (message: ChatMessage) => this.emit('chat-message', message));

    socket.on('new-producer', (info: RemoteProducerInfo) => {
      this.consumeRemoteProducer(info);
    });

    socket.on('producer-closed', ({ producerId }: { producerId: string }) => {
      // find and close matching consumer
      for (const [id, consumer] of this.consumers) {
        if (consumer.producerId === producerId) {
          consumer.close();
          this.consumers.delete(id);
          this.emit('remote-track-removed', {
            producerId,
            consumerId: id,
            peerId: consumer.appData.peerId,
            source: consumer.appData.source,
            track: consumer.track,
          });
          break;
        }
      }
    });

    socket.on('force-mute', () => {
      this.setAudioEnabled(false);
      this.emit('force-mute');
    });

    socket.on('removed-from-room', () => {
      this.emit('removed');
      this.leave();
    });

    socket.on('disconnect', () => {
      this.emit('disconnected');
    });
  }

  leave() {
    const socket = getSocket();
    if (socket.connected) {
      socket.emit('leave-room');
    }

    this.producers.forEach((producer) => producer.close());
    this.producers.clear();

    this.consumers.forEach((consumer) => consumer.close());
    this.consumers.clear();

    this.sendTransport?.close();
    this.recvTransport?.close();
    this.sendTransport = null;
    this.recvTransport = null;

    socket.removeAllListeners();
    socket.disconnect();

    this.removeAllListeners();
  }
}
