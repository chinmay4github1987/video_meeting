import * as os from 'os';
import * as mediasoup from 'mediasoup';

export const PORT = parseInt(process.env.PORT || '4000', 10);
export const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

const RTC_MIN_PORT = parseInt(process.env.RTC_MIN_PORT || '40000', 10);
const RTC_MAX_PORT = parseInt(process.env.RTC_MAX_PORT || '40100', 10);
const ANNOUNCED_IP = process.env.ANNOUNCED_IP || '127.0.0.1';

export const mediasoupConfig = {
  numWorkers: Math.max(1, os.cpus().length - 1) || 1,

  worker: {
    rtcMinPort: RTC_MIN_PORT,
    rtcMaxPort: RTC_MAX_PORT,
    logLevel: 'warn' as mediasoup.types.WorkerLogLevel,
    logTags: ['info', 'ice', 'dtls', 'rtp', 'srtp', 'rtcp'] as mediasoup.types.WorkerLogTag[],
  },

  router: {
    mediaCodecs: [
      {
        kind: 'audio',
        mimeType: 'audio/opus',
        clockRate: 48000,
        channels: 2,
      },
      {
        kind: 'video',
        mimeType: 'video/VP8',
        clockRate: 90000,
        parameters: {
          'x-google-start-bitrate': 1000,
        },
      },
      {
        kind: 'video',
        mimeType: 'video/H264',
        clockRate: 90000,
        parameters: {
          'packetization-mode': 1,
          'profile-level-id': '42e01f',
          'level-asymmetry-allowed': 1,
          'x-google-start-bitrate': 1000,
        },
      },
    ] as mediasoup.types.RtpCodecCapability[],
  },

  webRtcTransport: {
    listenIps: [
      {
        ip: '0.0.0.0',
        announcedIp: ANNOUNCED_IP,
      },
    ],
    initialAvailableOutgoingBitrate: 800000,
    maxIncomingBitrate: 1500000,
    enableUdp: true,
    enableTcp: true,
    preferUdp: true,
  },
};
