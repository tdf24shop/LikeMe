import type { CallType } from '../types/litesms';

export type SignalMessageType =
  | 'call-invite'
  | 'call-accept'
  | 'call-decline'
  | 'call-hangup'
  | 'rtc-offer'
  | 'rtc-answer'
  | 'rtc-ice';

export interface CallSignal {
  type: SignalMessageType;
  callId: string;
  fromUserId: string;
  toUserId: string;
  callType: CallType;
  sdp?: RTCSessionDescriptionInit;
  candidate?: RTCIceCandidateInit;
  ts: number;
}

const CHANNEL_NAME = 'litesms_rtc_signal_v1';
const STORAGE_SIGNAL_KEY = 'litesms_rtc_signal_event_v1';

/**
 * Cross-tab / same-origin WebRTC signaling bridge using BroadcastChannel
 * with a localStorage 'storage' event fallback.
 */
export function createCallSignaling() {
  const channel =
    typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null;
  const listeners = new Set<(sig: CallSignal) => void>();

  function emitLocal(signal: CallSignal) {
    listeners.forEach((cb) => cb(signal));
  }

  const onBroadcast = (event: MessageEvent<CallSignal>) => {
    if (event.data && event.data.callId && event.data.type) {
      emitLocal(event.data);
    }
  };

  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_SIGNAL_KEY || !event.newValue) return;
    try {
      const parsed = JSON.parse(event.newValue) as CallSignal;
      if (parsed && parsed.callId && parsed.type) {
        emitLocal(parsed);
      }
    } catch {
      // Ignore malformed storage signal
    }
  };

  if (channel) {
    channel.addEventListener('message', onBroadcast);
  }
  window.addEventListener('storage', onStorage);

  return {
    send(signal: Omit<CallSignal, 'ts'>) {
      const payload: CallSignal = { ...signal, ts: Date.now() };
      if (channel) {
        channel.postMessage(payload);
      }
      try {
        window.localStorage.setItem(STORAGE_SIGNAL_KEY, JSON.stringify(payload));
      } catch {
        // Ignore quota errors
      }
    },
    subscribe(cb: (sig: CallSignal) => void) {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
    destroy() {
      if (channel) {
        channel.removeEventListener('message', onBroadcast);
        channel.close();
      }
      window.removeEventListener('storage', onStorage);
      listeners.clear();
    },
  };
}

export function createPeerConnection(onIceCandidate: (c: RTCIceCandidate) => void) {
  const pc = new RTCPeerConnection({
    iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
  });
  pc.onicecandidate = (ev) => {
    if (ev.candidate) {
      onIceCandidate(ev.candidate);
    }
  };
  return pc;
}

export function generateCallId(): string {
  return `call_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}
