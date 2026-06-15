import { io, Socket } from 'socket.io-client';

const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:4000';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(SERVER_URL, {
      transports: ['websocket'],
      autoConnect: false,
    });
  }
  return socket;
}

/** Promise-wrapped emit that resolves with the server's ack callback payload */
export function emitAsync<T = any>(event: string, payload: any = {}): Promise<T> {
  return new Promise((resolve, reject) => {
    getSocket().emit(event, payload, (response: any) => {
      if (response && response.error) {
        reject(new Error(response.error));
      } else {
        resolve(response as T);
      }
    });
  });
}
