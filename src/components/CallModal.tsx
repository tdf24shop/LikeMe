import { useEffect, useRef, useState } from 'react';
import type { CallType, Language, User } from '../types/litesms';
import { t } from '../utils/i18n';
import { formatCallDuration } from '../utils/store';
import {
  createPeerConnection,
  generateCallId,
  type CallSignal,
} from '../utils/webrtc';
import { Avatar } from './Avatar';
import {
  Mic,
  MicOff,
  Phone,
  PhoneOff,
  VerifiedCheck,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from './Icons';

export interface CallSignalingBridge {
  send: (signal: Omit<CallSignal, 'ts'>) => void;
  subscribe: (cb: (sig: CallSignal) => void) => () => void;
}

interface CallModalProps {
  currentUser: User;
  peer: User;
  callType: CallType;
  mode: 'outgoing' | 'incoming';
  incomingCallId?: string;
  incomingOffer?: RTCSessionDescriptionInit;
  signaling: CallSignalingBridge;
  language: Language;
  onEnd: (durationSec: number) => void;
}

type CallPhase = 'ringing' | 'connecting' | 'connected_live' | 'solo_preview';

export function CallModal({
  currentUser,
  peer,
  callType,
  mode,
  incomingCallId,
  incomingOffer,
  signaling,
  language,
  onEnd,
}: CallModalProps) {
  const callIdRef = useRef<string>(incomingCallId || generateCallId());
  const [phase, setPhase] = useState<CallPhase>(mode === 'incoming' ? 'ringing' : 'ringing');
  const [acceptedIncoming, setAcceptedIncoming] = useState(mode === 'outgoing');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speaker, setSpeaker] = useState(true);
  const [cameraOn, setCameraOn] = useState(callType === 'video');
  const [hasLocalVideo, setHasLocalVideo] = useState(false);
  const [hasRemoteStream, setHasRemoteStream] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteVideoRef = useRef<HTMLVideoElement | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const elapsedRef = useRef(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    elapsedRef.current = elapsedSec;
  }, [elapsedSec]);

  function cleanupMediaAndPeer() {
    if (pcRef.current) {
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((tr) => tr.stop());
      localStreamRef.current = null;
    }
  }

  function finishCall(sendHangup = true) {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (sendHangup) {
      signaling.send({
        type: 'call-hangup',
        callId: callIdRef.current,
        fromUserId: currentUser.id,
        toUserId: peer.id,
        callType,
      });
    }
    cleanupMediaAndPeer();
    onEnd(elapsedRef.current);
  }

  async function acquireLocalMedia(): Promise<MediaStream | null> {
    if (!navigator.mediaDevices?.getUserMedia) return null;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === 'video',
      });
      localStreamRef.current = stream;
      if (callType === 'video' && stream.getVideoTracks().length > 0) {
        setHasLocalVideo(true);
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      }
      return stream;
    } catch {
      return null;
    }
  }

  function buildPeerConnection(stream: MediaStream | null): RTCPeerConnection {
    const pc = createPeerConnection((candidate) => {
      signaling.send({
        type: 'rtc-ice',
        callId: callIdRef.current,
        fromUserId: currentUser.id,
        toUserId: peer.id,
        callType,
        candidate: candidate.toJSON(),
      });
    });

    if (stream) {
      stream.getTracks().forEach((track) => {
        pc.addTrack(track, stream);
      });
    }

    pc.ontrack = (ev) => {
      const remoteStream = ev.streams[0];
      if (!remoteStream) return;
      setHasRemoteStream(true);
      setPhase('connected_live');
      if (remoteVideoRef.current && callType === 'video') {
        remoteVideoRef.current.srcObject = remoteStream;
      }
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = remoteStream;
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected') {
        setPhase('connected_live');
      } else if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        if (!finishedRef.current && phase === 'connected_live') {
          finishCall(false);
        }
      }
    };

    pcRef.current = pc;
    return pc;
  }

  // Subscribe to signaling events for this call
  useEffect(() => {
    const unsub = signaling.subscribe(async (sig) => {
      if (sig.callId !== callIdRef.current || sig.fromUserId === currentUser.id) return;

      if (sig.type === 'call-decline' || sig.type === 'call-hangup') {
        finishCall(false);
        return;
      }

      if (sig.type === 'call-accept' && mode === 'outgoing') {
        setPhase('connecting');
      }

      if (sig.type === 'rtc-answer' && sig.sdp && pcRef.current) {
        try {
          await pcRef.current.setRemoteDescription(new RTCSessionDescription(sig.sdp));
          setPhase('connected_live');
        } catch {
          // Ignore stale SDP answer
        }
      }

      if (sig.type === 'rtc-ice' && sig.candidate && pcRef.current) {
        try {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(sig.candidate));
        } catch {
          // Ignore ICE errors
        }
      }
    });

    return () => {
      unsub();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser.id, peer.id, mode]);

  // Outgoing call setup
  useEffect(() => {
    if (mode !== 'outgoing') return;
    let cancelled = false;

    const startOutgoing = async () => {
      const stream = await acquireLocalMedia();
      if (cancelled) {
        stream?.getTracks().forEach((tr) => tr.stop());
        return;
      }
      const pc = buildPeerConnection(stream);
      try {
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        signaling.send({
          type: 'call-invite',
          callId: callIdRef.current,
          fromUserId: currentUser.id,
          toUserId: peer.id,
          callType,
          sdp: offer,
        });
      } catch {
        // Peer connection unavailable; continue in solo preview
      }
    };

    startOutgoing();

    // If no second tab answers within 2.5s, transition to solo preview timer cleanly
    const soloTimer = window.setTimeout(() => {
      setPhase((prev) => (prev === 'ringing' ? 'solo_preview' : prev));
    }, 2500);

    return () => {
      cancelled = true;
      window.clearTimeout(soloTimer);
      cleanupMediaAndPeer();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Timer when connected or in local preview
  useEffect(() => {
    if (phase !== 'connected_live' && phase !== 'solo_preview') return;
    const interval = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [phase]);

  // Mute / camera toggle sync to tracks
  useEffect(() => {
    localStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !muted;
    });
  }, [muted]);

  useEffect(() => {
    localStreamRef.current?.getVideoTracks().forEach((track) => {
      track.enabled = cameraOn;
    });
  }, [cameraOn]);

  useEffect(() => {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = !speaker;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.muted = !speaker;
    }
  }, [speaker]);

  async function handleAnswerIncoming() {
    setAcceptedIncoming(true);
    setPhase('connecting');
    const stream = await acquireLocalMedia();
    const pc = buildPeerConnection(stream);

    signaling.send({
      type: 'call-accept',
      callId: callIdRef.current,
      fromUserId: currentUser.id,
      toUserId: peer.id,
      callType,
    });

    if (incomingOffer) {
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(incomingOffer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        signaling.send({
          type: 'rtc-answer',
          callId: callIdRef.current,
          fromUserId: currentUser.id,
          toUserId: peer.id,
          callType,
          sdp: answer,
        });
        setPhase('connected_live');
      } catch {
        setPhase('solo_preview');
      }
    } else {
      setPhase('solo_preview');
    }
  }

  function handleDeclineIncoming() {
    signaling.send({
      type: 'call-decline',
      callId: callIdRef.current,
      fromUserId: currentUser.id,
      toUserId: peer.id,
      callType,
    });
    cleanupMediaAndPeer();
    onEnd(0);
  }

  const statusText =
    phase === 'ringing'
      ? mode === 'incoming' && !acceptedIncoming
        ? t(language, 'incomingCallTitle')
        : t(language, 'ringingPeer')
      : phase === 'connecting'
        ? t(language, 'callPeerWaiting')
        : phase === 'connected_live'
          ? `${t(language, 'callLiveConnected')} · ${formatCallDuration(elapsedSec)}`
          : `${t(language, 'callSoloMode')} · ${formatCallDuration(elapsedSec)}`;

  return (
    <div className="ls-call-backdrop" role="dialog" aria-modal="true" aria-label={peer.fullName}>
      <div className={`ls-call-card ${callType === 'video' ? 'video' : ''}`}>
        <div className="ls-call-badge">
          {callType === 'video' ? t(language, 'videoCall') : t(language, 'voiceCall')}
        </div>

        <audio ref={remoteAudioRef} autoPlay playsInline />

        <div className="ls-call-stage">
          {callType === 'video' && hasRemoteStream && (
            <video
              ref={remoteVideoRef}
              autoPlay
              playsInline
              className="ls-call-remote-video"
            />
          )}

          {!hasRemoteStream && (
            <div className={`ls-call-avatar-ring ${phase === 'ringing' ? 'pulse' : ''}`}>
              <Avatar user={peer} size={96} />
            </div>
          )}

          <h2 className="ls-call-name">
            <span>{peer.fullName}</span>
            {peer.isVerified && <VerifiedCheck size={17} />}
          </h2>
          <p className="ls-call-status tabular">{statusText}</p>

          {callType === 'video' && hasLocalVideo && cameraOn && (
            <div className="ls-call-self-pip">
              <video ref={localVideoRef} autoPlay muted playsInline />
            </div>
          )}
        </div>

        {mode === 'incoming' && !acceptedIncoming ? (
          <div className="ls-call-controls">
            <button
              type="button"
              className="ls-call-ctrl accept"
              onClick={handleAnswerIncoming}
            >
              <Phone size={20} />
              <span>{t(language, 'answerCall')}</span>
            </button>
            <button
              type="button"
              className="ls-call-ctrl end"
              onClick={handleDeclineIncoming}
            >
              <PhoneOff size={20} />
              <span>{t(language, 'declineCall')}</span>
            </button>
          </div>
        ) : (
          <div className="ls-call-controls">
            <button
              type="button"
              className={`ls-call-ctrl ${muted ? 'off' : ''}`}
              aria-label={muted ? t(language, 'unmuteMic') : t(language, 'muteMic')}
              onClick={() => setMuted((m) => !m)}
            >
              {muted ? <MicOff size={20} /> : <Mic size={20} />}
              <span>{muted ? t(language, 'unmuteMic') : t(language, 'muteMic')}</span>
            </button>

            <button
              type="button"
              className={`ls-call-ctrl ${!speaker ? 'off' : ''}`}
              aria-label={t(language, 'speakerOn')}
              onClick={() => setSpeaker((s) => !s)}
            >
              {speaker ? <Volume2 size={20} /> : <VolumeX size={20} />}
              <span>{t(language, 'speakerOn')}</span>
            </button>

            {callType === 'video' && (
              <button
                type="button"
                className={`ls-call-ctrl ${!cameraOn ? 'off' : ''}`}
                aria-label={cameraOn ? t(language, 'cameraOff') : t(language, 'cameraOn')}
                onClick={() => setCameraOn((c) => !c)}
              >
                {cameraOn ? <Video size={20} /> : <VideoOff size={20} />}
                <span>{cameraOn ? t(language, 'cameraOn') : t(language, 'cameraOff')}</span>
              </button>
            )}

            <button
              type="button"
              className="ls-call-ctrl end"
              aria-label={t(language, 'endCall')}
              onClick={() => finishCall(true)}
            >
              <PhoneOff size={20} />
              <span>{t(language, 'endCall')}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
