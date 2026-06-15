# VideoChat

An open-source, Zoom-like video conferencing app built with:

- **[mediasoup](https://mediasoup.org/)** — SFU (Selective Forwarding Unit) media server, scales to many participants per room
- **Node.js + Express + Socket.IO** — signaling server
- **React + TypeScript + Vite** — frontend
- **mediasoup-client** — WebRTC client integration

## Features

- Create or join meeting rooms via a shareable link/code
- Multi-participant video grid
- Microphone mute/unmute and camera on/off
- Screen sharing (featured in its own tile)
- Text chat with history
- Participant list with host controls (mute participant, remove participant)
- Automatic host hand-off if the host leaves

## Project structure

```
videochat/
  server/   # mediasoup SFU + Socket.IO signaling server (TypeScript)
  client/   # React + Vite frontend
  mobile/   # React Native (Android) client
```

## Prerequisites

- Node.js 18+ (Node 20 recommended)
- A modern browser (Chrome/Edge/Firefox) with camera/microphone access

## Setup

### 1. Install dependencies

From the repo root:

```bash
npm install
```

This installs dependencies for both `server` and `client` workspaces.

### 2. Configure environment variables

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

- `server/.env` — set `ANNOUNCED_IP` to your machine's LAN/public IP if testing from another device. For local-only testing, `127.0.0.1` works.
- `client/.env` — set `VITE_SERVER_URL` to the signaling server URL (default `http://localhost:4000`).

### 3. Run in development

In two terminals:

```bash
npm run dev:server   # starts the signaling/mediasoup server on port 4000
npm run dev:client   # starts the Vite dev server on port 5173
```

Open `http://localhost:5173`, enter your name, and create a meeting. Open the same URL (or the meeting link) in another tab/browser/device to join as a second participant.

### Testing with multiple participants on the same machine

Two browser tabs on `http://localhost:5173` work fine for testing the SFU and signaling logic.

### Testing across devices on your LAN

1. Find your machine's LAN IP (e.g. `192.168.1.50`).
2. Set `ANNOUNCED_IP=192.168.1.50` in `server/.env`.
3. Set `VITE_SERVER_URL=http://192.168.1.50:4000` in `client/.env` and `CLIENT_ORIGIN=http://192.168.1.50:5173` in `server/.env`.
4. Restart both dev servers, then open `http://192.168.1.50:5173` from other devices on the same network.

> Browsers require HTTPS to access the camera/microphone on non-`localhost` origins. For LAN testing over plain HTTP, Chrome allows camera/mic access on private IPs if you enable `chrome://flags/#unsafely-treat-insecure-origin-as-secure` for that origin, or you can put a reverse proxy with TLS in front.

## Production build

```bash
npm run build:server
npm run build:client
```

- `server/dist` — compiled Node server (`npm run start --workspace=server`)
- `client/dist` — static frontend assets to serve via any static host/CDN

For production deployments, set `ANNOUNCED_IP` to your server's public IP (or use a TURN/STUN setup behind NAT), and open the configured `RTC_MIN_PORT`–`RTC_MAX_PORT` UDP/TCP range on your firewall.

## Mobile (React Native, Android)

The `mobile/` app is a Bare React Native CLI client that talks to the same signaling server and implements the core call features (join/create room, video grid, mic/camera toggle, text chat, participant list with host controls). Screen sharing is not implemented on mobile.

### Setup

```bash
cd mobile
npm install
```

### Configure the signaling server URL

Edit `mobile/src/config.ts`:

```ts
export const SERVER_URL = 'http://localhost:4000';
```

- **Running on an emulator or via USB with `adb reverse tcp:4000 tcp:4000`**: `http://localhost:4000` works, since adb tunnels the websocket over USB regardless of network topology.
- **Running on a device over Wi-Fi on the same LAN as the server**: use the server machine's LAN IP, e.g. `http://192.168.1.50:4000`, and also set `CLIENT_ORIGIN`/`ANNOUNCED_IP` on the server accordingly (see LAN testing section above).

> Note: `adb reverse` only tunnels TCP, so the signaling websocket works, but mediasoup's WebRTC media transports use UDP and require the device and server to be reachable over a real LAN for audio/video to actually flow.

### Run on Android

```bash
# Terminal 1 - Metro bundler
npx react-native start

# Terminal 2 - build & install on a connected device/emulator
npx react-native run-android
```

## Running with Docker

Each of `server/` and `client/` has a `Dockerfile`, and a root `docker-compose.yml` runs both together:

```bash
docker compose up --build
```

- `server` is exposed on `http://localhost:4000` (plus the mediasoup RTC port range `40000-40100` UDP/TCP).
- `client` (built and served via nginx) is exposed on `http://localhost:5173`.

For LAN/production use, set `ANNOUNCED_IP` (server) and `VITE_SERVER_URL`/`CLIENT_ORIGIN` (client/server) in `docker-compose.yml` to your host's reachable IP, as described in the LAN testing section above.

## How it works

1. The client requests camera/mic access and connects to the signaling server via Socket.IO.
2. On `join-room`, the server creates (or reuses) a mediasoup `Router` for that room and returns its RTP capabilities.
3. The client creates a `Device`, then a send transport (to publish its mic/camera/screen) and a receive transport (to consume other participants' media).
4. Each new producer (audio/video/screen) is broadcast to other room members via `new-producer`, who then `consume` it through their receive transport.
5. Chat messages, mute state, and host controls (mute/remove participant) are relayed over the same Socket.IO connection.
