import * as mediasoup from 'mediasoup';
import { Room } from './Room';
import { createRouter } from './mediasoupWorkers';
import { mediasoupConfig } from './config';

class RoomManager {
  private rooms: Map<string, Room> = new Map();

  async getOrCreateRoom(roomId: string): Promise<Room> {
    let room = this.rooms.get(roomId);
    if (!room) {
      const router = await createRouter();
      room = new Room(roomId, router);
      this.rooms.set(roomId, room);
      console.log(`Room created: ${roomId}`);
    }
    return room;
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  removeRoomIfEmpty(roomId: string) {
    const room = this.rooms.get(roomId);
    if (room && room.isEmpty) {
      room.close();
      this.rooms.delete(roomId);
      console.log(`Room closed (empty): ${roomId}`);
    }
  }

  async createWebRtcTransport(room: Room, appData: Record<string, unknown> = {}): Promise<mediasoup.types.WebRtcTransport> {
    const transport = await room.router.createWebRtcTransport({
      listenIps: mediasoupConfig.webRtcTransport.listenIps,
      enableUdp: mediasoupConfig.webRtcTransport.enableUdp,
      enableTcp: mediasoupConfig.webRtcTransport.enableTcp,
      preferUdp: mediasoupConfig.webRtcTransport.preferUdp,
      initialAvailableOutgoingBitrate: mediasoupConfig.webRtcTransport.initialAvailableOutgoingBitrate,
      appData,
    });

    if (mediasoupConfig.webRtcTransport.maxIncomingBitrate) {
      try {
        await transport.setMaxIncomingBitrate(mediasoupConfig.webRtcTransport.maxIncomingBitrate);
      } catch {
        // ignore if not supported
      }
    }

    return transport;
  }
}

export const roomManager = new RoomManager();
