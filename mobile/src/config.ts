/**
 * Reached via `adb reverse tcp:4000 tcp:4000`, which tunnels the signaling
 * websocket over USB regardless of network topology. Note that mediasoup's
 * WebRTC media transports use UDP, which `adb reverse` cannot forward, so
 * actual audio/video RTP requires the device and server to share a LAN.
 */
export const SERVER_URL = 'http://localhost:4000';
