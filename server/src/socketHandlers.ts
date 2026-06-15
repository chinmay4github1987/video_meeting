import { Server, Socket } from 'socket.io';
import * as mediasoup from 'mediasoup';
import { roomManager } from './RoomManager';
import { Peer } from './Peer';
import { Room, ChatMessage } from './Room';

interface JoinRoomPayload {
  roomId: string;
  displayName: string;
}

interface CreateTransportPayload {
  direction: 'send' | 'recv';
}

interface ConnectTransportPayload {
  transportId: string;
  dtlsParameters: mediasoup.types.DtlsParameters;
}

interface ProducePayload {
  transportId: string;
  kind: mediasoup.types.MediaKind;
  rtpParameters: mediasoup.types.RtpParameters;
  appData?: Record<string, unknown>;
}

interface ConsumePayload {
  producerId: string;
  rtpCapabilities: mediasoup.types.RtpCapabilities;
}

/** Tracks which room/peer a socket belongs to */
const socketContext = new Map<string, { roomId: string; peerId: string }>();

type AckCallback = (response: any) => void;

export function registerSocketHandlers(io: Server) {
  io.on('connection', (socket: Socket) => {
    console.log(`Socket connected: ${socket.id}`);

    socket.on('join-room', async (payload: JoinRoomPayload, callback: AckCallback) => {
      try {
        const { roomId, displayName } = payload;
        const room = await roomManager.getOrCreateRoom(roomId);

        const isHost = room.peers.size === 0;
        const peer = new Peer(socket.id, socket.id, displayName || 'Guest', isHost);
        room.addPeer(peer);
        socketContext.set(socket.id, { roomId, peerId: peer.id });
        socket.join(roomId);

        // Notify existing peers
        socket.to(roomId).emit('peer-joined', peer.getInfo());

        callback({
          peerId: peer.id,
          isHost,
          rtpCapabilities: room.router.rtpCapabilities,
          peers: room.getPeersInfo().filter((p) => p.id !== peer.id),
          producers: room.getProducersExcept(peer.id),
          chatHistory: room.chatHistory,
        });
      } catch (err: any) {
        console.error('join-room error:', err);
        callback({ error: err.message });
      }
    });

    socket.on('create-transport', async (payload: CreateTransportPayload, callback: AckCallback) => {
      try {
        const ctx = requireContext(socket.id);
        const room = requireRoom(ctx.roomId);
        const peer = requirePeer(room, ctx.peerId);

        const transport = await roomManager.createWebRtcTransport(room, { direction: payload.direction });
        peer.addTransport(transport);

        transport.on('dtlsstatechange', (state: mediasoup.types.DtlsState) => {
          if (state === 'closed' || state === 'failed') {
            transport.close();
          }
        });

        callback({
          id: transport.id,
          iceParameters: transport.iceParameters,
          iceCandidates: transport.iceCandidates,
          dtlsParameters: transport.dtlsParameters,
        });
      } catch (err: any) {
        console.error('create-transport error:', err);
        callback({ error: err.message });
      }
    });

    socket.on('connect-transport', async (payload: ConnectTransportPayload, callback: AckCallback) => {
      try {
        const ctx = requireContext(socket.id);
        const room = requireRoom(ctx.roomId);
        const peer = requirePeer(room, ctx.peerId);

        const transport = peer.getTransport(payload.transportId);
        if (!transport) throw new Error('Transport not found');

        await transport.connect({ dtlsParameters: payload.dtlsParameters });
        callback({ success: true });
      } catch (err: any) {
        console.error('connect-transport error:', err);
        callback({ error: err.message });
      }
    });

    socket.on('produce', async (payload: ProducePayload, callback: AckCallback) => {
      try {
        const ctx = requireContext(socket.id);
        const room = requireRoom(ctx.roomId);
        const peer = requirePeer(room, ctx.peerId);

        const transport = peer.getTransport(payload.transportId);
        if (!transport) throw new Error('Transport not found');

        const producer = await transport.produce({
          kind: payload.kind,
          rtpParameters: payload.rtpParameters,
          appData: payload.appData || {},
        });

        peer.addProducer(producer);

        producer.on('transportclose', () => {
          producer.close();
        });

        // Notify other peers in the room about the new producer
        socket.to(ctx.roomId).emit('new-producer', {
          peerId: peer.id,
          producerId: producer.id,
          kind: producer.kind,
          appData: producer.appData,
        });

        callback({ id: producer.id });
      } catch (err: any) {
        console.error('produce error:', err);
        callback({ error: err.message });
      }
    });

    socket.on('consume', async (payload: ConsumePayload, callback: AckCallback) => {
      try {
        const ctx = requireContext(socket.id);
        const room = requireRoom(ctx.roomId);
        const peer = requirePeer(room, ctx.peerId);

        const producer = findProducer(room, payload.producerId);
        if (!producer) throw new Error('Producer not found');

        if (!room.router.canConsume({ producerId: producer.id, rtpCapabilities: payload.rtpCapabilities })) {
          throw new Error('Cannot consume this producer');
        }

        // Find this peer's recv transport (last created recv transport)
        const recvTransport = Array.from(peer.transports.values()).find((t) => t.appData?.direction === 'recv');
        if (!recvTransport) throw new Error('Receive transport not found');

        const consumer = await recvTransport.consume({
          producerId: producer.id,
          rtpCapabilities: payload.rtpCapabilities,
          paused: true,
        });

        peer.addConsumer(consumer);

        consumer.on('transportclose', () => {
          consumer.close();
        });
        consumer.on('producerclose', () => {
          consumer.close();
          socket.emit('producer-closed', { producerId: producer.id });
        });

        callback({
          id: consumer.id,
          producerId: producer.id,
          kind: consumer.kind,
          rtpParameters: consumer.rtpParameters,
        });
      } catch (err: any) {
        console.error('consume error:', err);
        callback({ error: err.message });
      }
    });

    socket.on('resume-consumer', async (payload: { consumerId: string }, callback: AckCallback) => {
      try {
        const ctx = requireContext(socket.id);
        const room = requireRoom(ctx.roomId);
        const peer = requirePeer(room, ctx.peerId);

        const consumer = peer.consumers.get(payload.consumerId);
        if (!consumer) throw new Error('Consumer not found');

        await consumer.resume();
        callback({ success: true });
      } catch (err: any) {
        console.error('resume-consumer error:', err);
        callback({ error: err.message });
      }
    });

    // Mute/unmute or camera on/off (self-toggle)
    socket.on('set-media-state', (payload: { kind: 'audio' | 'video'; enabled: boolean }, callback: AckCallback) => {
      try {
        const ctx = requireContext(socket.id);
        const room = requireRoom(ctx.roomId);
        const peer = requirePeer(room, ctx.peerId);

        if (payload.kind === 'audio') peer.audioEnabled = payload.enabled;
        if (payload.kind === 'video') peer.videoEnabled = payload.enabled;

        socket.to(ctx.roomId).emit('peer-state-changed', {
          peerId: peer.id,
          audioEnabled: peer.audioEnabled,
          videoEnabled: peer.videoEnabled,
        });

        callback?.({ success: true });
      } catch (err: any) {
        console.error('set-media-state error:', err);
        callback?.({ error: err.message });
      }
    });

    // Close a producer (e.g. stop screen share, turn off camera)
    socket.on('close-producer', (payload: { producerId: string }, callback: AckCallback) => {
      try {
        const ctx = requireContext(socket.id);
        const room = requireRoom(ctx.roomId);
        const peer = requirePeer(room, ctx.peerId);

        const producer = peer.getProducer(payload.producerId);
        if (producer) {
          producer.close();
          peer.producers.delete(producer.id);
          socket.to(ctx.roomId).emit('producer-closed', { producerId: producer.id, peerId: peer.id });
        }

        callback?.({ success: true });
      } catch (err: any) {
        console.error('close-producer error:', err);
        callback?.({ error: err.message });
      }
    });

    // Chat
    socket.on('chat-message', (payload: { text: string }, callback: AckCallback) => {
      try {
        const ctx = requireContext(socket.id);
        const room = requireRoom(ctx.roomId);
        const peer = requirePeer(room, ctx.peerId);

        const message: ChatMessage = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          peerId: peer.id,
          displayName: peer.displayName,
          text: String(payload.text || '').slice(0, 2000),
          timestamp: Date.now(),
        };

        room.chatHistory.push(message);
        if (room.chatHistory.length > 200) room.chatHistory.shift();

        io.to(ctx.roomId).emit('chat-message', message);
        callback?.({ success: true });
      } catch (err: any) {
        console.error('chat-message error:', err);
        callback?.({ error: err.message });
      }
    });

    // Host control: mute another participant
    socket.on('host-mute-peer', (payload: { peerId: string }, callback: AckCallback) => {
      try {
        const ctx = requireContext(socket.id);
        const room = requireRoom(ctx.roomId);
        const host = requirePeer(room, ctx.peerId);
        if (!host.isHost) throw new Error('Only the host can mute participants');

        const target = requirePeer(room, payload.peerId);
        target.audioEnabled = false;

        // Pause any audio producers server-side
        target.producers.forEach((producer) => {
          if (producer.kind === 'audio') producer.pause();
        });

        io.to(target.socketId).emit('force-mute');
        io.to(ctx.roomId).emit('peer-state-changed', {
          peerId: target.id,
          audioEnabled: target.audioEnabled,
          videoEnabled: target.videoEnabled,
        });

        callback?.({ success: true });
      } catch (err: any) {
        console.error('host-mute-peer error:', err);
        callback?.({ error: err.message });
      }
    });

    // Host control: remove a participant from the room
    socket.on('host-remove-peer', (payload: { peerId: string }, callback: AckCallback) => {
      try {
        const ctx = requireContext(socket.id);
        const room = requireRoom(ctx.roomId);
        const host = requirePeer(room, ctx.peerId);
        if (!host.isHost) throw new Error('Only the host can remove participants');
        if (payload.peerId === host.id) throw new Error('Host cannot remove themselves');

        const target = requirePeer(room, payload.peerId);

        io.to(target.socketId).emit('removed-from-room');
        io.sockets.sockets.get(target.socketId)?.leave(room.id);

        room.removePeer(target.id);
        socketContext.delete(target.socketId);

        io.to(room.id).emit('peer-left', { peerId: target.id });

        callback?.({ success: true });
      } catch (err: any) {
        console.error('host-remove-peer error:', err);
        callback?.({ error: err.message });
      }
    });

    socket.on('leave-room', () => {
      leaveRoom(io, socket);
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
      leaveRoom(io, socket);
    });
  });
}

function leaveRoom(io: Server, socket: Socket) {
  const ctx = socketContext.get(socket.id);
  if (!ctx) return;

  const room = roomManager.getRoom(ctx.roomId);
  if (room) {
    room.removePeer(ctx.peerId);
    room.ensureHost();

    socket.to(ctx.roomId).emit('peer-left', { peerId: ctx.peerId });

    // If a new host was promoted, tell the room
    const newHost = Array.from(room.peers.values()).find((p) => p.isHost);
    if (newHost) {
      io.to(ctx.roomId).emit('host-changed', { peerId: newHost.id });
    }

    roomManager.removeRoomIfEmpty(ctx.roomId);
  }

  socketContext.delete(socket.id);
}

function requireContext(socketId: string) {
  const ctx = socketContext.get(socketId);
  if (!ctx) throw new Error('Not joined to any room');
  return ctx;
}

function requireRoom(roomId: string): Room {
  const room = roomManager.getRoom(roomId);
  if (!room) throw new Error('Room not found');
  return room;
}

function requirePeer(room: Room, peerId: string): Peer {
  const peer = room.getPeer(peerId);
  if (!peer) throw new Error('Peer not found');
  return peer;
}

function findProducer(room: Room, producerId: string): mediasoup.types.Producer | undefined {
  for (const peer of room.peers.values()) {
    const producer = peer.getProducer(producerId);
    if (producer) return producer;
  }
  return undefined;
}
