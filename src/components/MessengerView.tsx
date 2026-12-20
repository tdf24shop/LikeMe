import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { CallType, Language, LocationData, Message, User } from '../types/litesms';
import { t } from '../utils/i18n';
import {
  formatCallDuration,
  formatRelativeTime,
  getConversationMessages,
  getUserPreferences,
  isValidSafeAudioUrl,
  isValidSafeUrl,
} from '../utils/store';
import { Avatar } from './Avatar';
import { CallModal, type CallSignalingBridge } from './CallModal';
import { PhotoEditorModal } from './PhotoEditorModal';
import {
  ArrowLeft,
  CheckCheck,
  ExternalLink,
  ImageIcon,
  MapPin,
  Mic,
  Phone,
  Search,
  Send,
  Square,
  VerifiedCheck,
  Video,
  Wand2,
  X,
} from './Icons';

interface MessengerViewProps {
  currentUser: User;
  users: User[];
  messages: Message[];
  language: Language;
  nowMs?: number;
  initialPeerId?: string | null;
  signaling: CallSignalingBridge;
  onSendMessage: (peerId: string, text: string) => void;
  onSendVoice: (peerId: string, audioUrl: string, durationSec: number) => void;
  onSendPhoto: (peerId: string, imageUrl: string, caption: string) => void;
  onSendLocation: (peerId: string, loc: LocationData) => void;
  onLogCall: (peerId: string, callType: CallType, durationSec: number) => void;
  onOpenThread: (peerId: string) => void;
  onViewProfile?: (userId: string) => void;
  onStartCall?: (peer: User, callType: CallType) => void;
  onNotify: (msg: string) => void;
}

const QUICK_EMOJIS = ['👋', '😊', '👍', '❤️', '🙏', '🔥'];
const MAX_MEDIA_BYTES = 2 * 1024 * 1024;
const AUDIO_MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/ogg;codecs=opus',
  'audio/mp4',
  'audio/aac',
];

function pickSupportedAudioMime(): string {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') {
    return '';
  }
  for (const mime of AUDIO_MIME_CANDIDATES) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    } catch {
      // Skip unsupported probe
    }
  }
  return '';
}

export function MessengerView({
  currentUser,
  users,
  messages,
  language,
  nowMs,
  initialPeerId,
  signaling,
  onSendMessage,
  onSendVoice,
  onSendPhoto,
  onSendLocation,
  onLogCall,
  onOpenThread,
  onViewProfile,
  onStartCall,
  onNotify,
}: MessengerViewProps) {
  const [selectedPeerId, setSelectedPeerId] = useState<string | null>(initialPeerId || null);
  const [draft, setDraft] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [chatFilter, setChatFilter] = useState<'all' | 'unread'>('all');
  const [localActiveCall, setLocalActiveCall] = useState<{ peer: User; type: CallType } | null>(null);

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recSec, setRecSec] = useState(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const recChunksRef = useRef<Blob[]>([]);
  const recStreamRef = useRef<MediaStream | null>(null);
  const recTimerRef = useRef<number | null>(null);
  const recSecRef = useRef(0);
  const recTargetPeerRef = useRef<string | null>(null);
  const recCancelledRef = useRef(false);
  const recStartMsRef = useRef(0);
  const audioFileInputRef = useRef<HTMLInputElement | null>(null);

  // Photo composer & lightbox state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingPhotoUrl, setPendingPhotoUrl] = useState<string | null>(null);
  const [pendingCaption, setPendingCaption] = useState('');
  const [editingPhoto, setEditingPhoto] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Location sharing loading
  const [sendingLoc, setSendingLoc] = useState(false);

  useEffect(() => {
    if (initialPeerId) {
      setSelectedPeerId(initialPeerId);
    }
  }, [initialPeerId]);

  useEffect(() => {
    recSecRef.current = recSec;
  }, [recSec]);

  useEffect(() => {
    return () => {
      recCancelledRef.current = true;
      if (recTimerRef.current) window.clearInterval(recTimerRef.current);
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        try {
          recorderRef.current.stop();
        } catch {
          // Ignore teardown error
        }
      }
      recStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    };
  }, []);

  const peers = users.filter((u) => u.id !== currentUser.id && !u.isBanned);
  const selectedPeer = peers.find((u) => u.id === selectedPeerId) || null;

  function openPeer(peerId: string) {
    setSelectedPeerId(peerId);
    onOpenThread(peerId);
  }

  function triggerCall(peer: User, type: CallType) {
    if (onStartCall) {
      onStartCall(peer, type);
    } else {
      setLocalActiveCall({ peer, type });
    }
  }

  function handleSend(e: FormEvent) {
    e.preventDefault();
    if (!selectedPeer || !draft.trim()) return;
    onSendMessage(selectedPeer.id, draft);
    setDraft('');
  }

  function handleCallEnd(durationSec: number) {
    if (localActiveCall) {
      onLogCall(localActiveCall.peer.id, localActiveCall.type, durationSec);
    }
    setLocalActiveCall(null);
  }

  function cleanupRecordingStream() {
    if (recTimerRef.current) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    recStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    recStreamRef.current = null;
    recorderRef.current = null;
  }

  async function handleStartRecording() {
    if (!selectedPeer || recording) return;
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      onNotify(t(language, 'errVoiceUnsupported'));
      audioFileInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recStreamRef.current = stream;
      recChunksRef.current = [];
      recCancelledRef.current = false;
      recTargetPeerRef.current = selectedPeer.id;
      recStartMsRef.current = Date.now();

      const preferredMime = pickSupportedAudioMime();
      let recorder: MediaRecorder;
      try {
        recorder = preferredMime
          ? new MediaRecorder(stream, { mimeType: preferredMime, audioBitsPerSecond: 32000 })
          : new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      } catch {
        recorder = new MediaRecorder(stream);
      }
      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recChunksRef.current.push(ev.data);
        }
      };

      recorder.onerror = () => {
        cleanupRecordingStream();
        setRecording(false);
        onNotify(t(language, 'errVoiceUnsupported'));
      };

      recorder.onstop = () => {
        const targetPeerId = recTargetPeerRef.current;
        const wasCancelled = recCancelledRef.current;
        const elapsedSec = Math.max(1, Math.round((Date.now() - recStartMsRef.current) / 1000));
        const recordedMime = (recorder.mimeType || preferredMime || 'audio/webm').split(';')[0];
        const chunks = [...recChunksRef.current];
        recChunksRef.current = [];
        cleanupRecordingStream();

        if (wasCancelled || !targetPeerId) return;

        const blob = new Blob(chunks, { type: recordedMime });
        if (blob.size === 0) {
          onNotify(t(language, 'errVoiceEmpty'));
          return;
        }
        if (blob.size > MAX_MEDIA_BYTES) {
          onNotify(t(language, 'errMediaTooLarge'));
          return;
        }
        const reader = new FileReader();
        reader.onerror = () => {
          onNotify(t(language, 'errVoiceUnsupported'));
        };
        reader.onload = () => {
          const dataUrl = String(reader.result || '');
          if (isValidSafeAudioUrl(dataUrl)) {
            onSendVoice(targetPeerId, dataUrl, Math.max(elapsedSec, recSecRef.current));
            onNotify(t(language, 'toastVoiceSent'));
          } else {
            onNotify(t(language, 'errVoiceUnsupported'));
          }
        };
        reader.readAsDataURL(blob);
      };

      recorder.start(250);
      setRecSec(0);
      setRecording(true);
      recTimerRef.current = window.setInterval(() => {
        setRecSec((prev) => prev + 1);
      }, 1000);
    } catch {
      cleanupRecordingStream();
      setRecording(false);
      onNotify(t(language, 'errMicDenied'));
    }
  }

  function handleStopRecording() {
    if (recTimerRef.current) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }
    setRecording(false);
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        if (typeof rec.requestData === 'function') {
          rec.requestData();
        }
      } catch {
        // Some browsers throw if requestData is called right before stop
      }
      rec.stop();
    } else {
      cleanupRecordingStream();
    }
  }

  function handleCancelRecording() {
    recCancelledRef.current = true;
    recChunksRef.current = [];
    setRecording(false);
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      try {
        rec.stop();
      } catch {
        cleanupRecordingStream();
      }
    } else {
      cleanupRecordingStream();
    }
  }

  function handlePickAudioFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedPeer) return;
    if (file.size > MAX_MEDIA_BYTES) {
      onNotify(t(language, 'errMediaTooLarge'));
      return;
    }
    const targetPeerId = selectedPeer.id;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      if (!isValidSafeAudioUrl(dataUrl)) {
        onNotify(t(language, 'errVoiceUnsupported'));
        return;
      }
      const probe = new Audio();
      probe.preload = 'metadata';
      probe.onloadedmetadata = () => {
        const dur = Number.isFinite(probe.duration) ? Math.max(1, Math.round(probe.duration)) : 1;
        onSendVoice(targetPeerId, dataUrl, dur);
        onNotify(t(language, 'toastVoiceSent'));
      };
      probe.onerror = () => {
        onSendVoice(targetPeerId, dataUrl, 1);
        onNotify(t(language, 'toastVoiceSent'));
      };
      probe.src = dataUrl;
    };
    reader.readAsDataURL(file);
  }

  function handlePickPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_MEDIA_BYTES) {
      onNotify(t(language, 'errMediaTooLarge'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      if (isValidSafeUrl(result)) {
        setPendingPhotoUrl(result);
        setPendingCaption('');
      }
    };
    reader.readAsDataURL(file);
  }

  function handleConfirmPhotoSend() {
    if (!selectedPeer || !pendingPhotoUrl) return;
    onSendPhoto(selectedPeer.id, pendingPhotoUrl, pendingCaption);
    setPendingPhotoUrl(null);
    setPendingCaption('');
    onNotify(t(language, 'toastPhotoSent'));
  }

  function handleSendCurrentLocation() {
    if (!selectedPeer || sendingLoc) return;
    if (!navigator.geolocation) {
      onNotify(t(language, 'errGeoUnavailable'));
      return;
    }
    setSendingLoc(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSendingLoc(false);
        onSendLocation(selectedPeer.id, {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: Math.round(pos.coords.accuracy),
        });
        onNotify(t(language, 'toastLocationSent'));
      },
      (err) => {
        setSendingLoc(false);
        onNotify(
          err.code === err.PERMISSION_DENIED
            ? t(language, 'errGeoDenied')
            : t(language, 'errGeoUnavailable'),
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  if (selectedPeer) {
    const thread = getConversationMessages(messages, currentUser.id, selectedPeer.id);
    const peerOnline = getUserPreferences(selectedPeer).showOnlineStatus;
    return (
      <section className="ls-card ls-chat-wrap" aria-label={selectedPeer.fullName}>
        <div className="ls-card-header ls-chat-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <button
              type="button"
              className="ls-icon-circle"
              aria-label={t(language, 'backToInbox')}
              onClick={() => setSelectedPeerId(null)}
            >
              <ArrowLeft size={18} />
            </button>
            <button
              type="button"
              className="ls-chat-peer-btn"
              onClick={() => onViewProfile?.(selectedPeer.id)}
              style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, border: 'none', background: 'transparent', padding: 0, cursor: onViewProfile ? 'pointer' : 'default', textAlign: 'left' }}
            >
              <div style={{ position: 'relative', flexShrink: 0 }}>
                <Avatar user={selectedPeer} size={38} />
                {peerOnline && <span className="ls-online-dot" aria-hidden="true" />}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', gap: 4 }}>
                  <span className="ls-truncate">{selectedPeer.fullName}</span>
                  {selectedPeer.isVerified && <VerifiedCheck size={14} />}
                </div>
                <div style={{ fontSize: 12, color: peerOnline ? '#2E7D32' : 'var(--ls-muted)', fontWeight: peerOnline ? 600 : 400 }}>
                  {peerOnline ? t(language, 'onlineNow') : selectedPeer.location}
                </div>
              </div>
            </button>
          </div>

          {/* Voice & Video Call Triggers */}
          <div className="ls-chat-call-btns">
            <button
              type="button"
              className="ls-icon-circle ls-call-trigger"
              aria-label={t(language, 'voiceCall')}
              title={t(language, 'voiceCall')}
              onClick={() => triggerCall(selectedPeer, 'voice')}
            >
              <Phone size={17} />
            </button>
            <button
              type="button"
              className="ls-icon-circle ls-call-trigger"
              aria-label={t(language, 'videoCall')}
              title={t(language, 'videoCall')}
              onClick={() => triggerCall(selectedPeer, 'video')}
            >
              <Video size={18} />
            </button>
          </div>
        </div>

        <div className="ls-chat-messages">
          {thread.length === 0 ? (
            <div className="ls-empty">{t(language, 'noMessagesYet')}</div>
          ) : (
            thread.map((msg) => {
              const isMe = msg.senderId === currentUser.id;
              if (msg.kind === 'call') {
                return (
                  <div key={msg.id} className={`ls-call-log ${isMe ? 'me' : 'them'}`}>
                    {msg.callType === 'video' ? <Video size={15} /> : <Phone size={15} />}
                    <span>{msg.text}</span>
                    <span style={{ opacity: 0.72, fontSize: 11 }}>
                      · {formatRelativeTime(msg.createdAt, language, nowMs)}
                    </span>
                  </div>
                );
              }

              if (msg.kind === 'voice' && msg.mediaUrl && isValidSafeAudioUrl(msg.mediaUrl)) {
                return (
                  <div key={msg.id} className={`ls-bubble ls-bubble-media ${isMe ? 'me' : 'them'}`}>
                    <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <Mic size={13} />
                      <span>{msg.text}</span>
                    </div>
                    <audio
                      controls
                      preload="metadata"
                      src={msg.mediaUrl}
                      className="ls-audio-player"
                      onError={() => onNotify(t(language, 'audioPlaybackError'))}
                    />
                    <span className="ls-bubble-time">
                      {formatRelativeTime(msg.createdAt, language, nowMs)}
                      {isMe && <CheckCheck size={12} style={{ marginLeft: 4, verticalAlign: 'middle' }} />}
                    </span>
                  </div>
                );
              }

              if (msg.kind === 'photo' && msg.mediaUrl && isValidSafeUrl(msg.mediaUrl)) {
                return (
                  <div key={msg.id} className={`ls-bubble ls-bubble-media ${isMe ? 'me' : 'them'}`}>
                    <button
                      type="button"
                      className="ls-chat-photo-btn"
                      onClick={() => setLightboxUrl(msg.mediaUrl!)}
                      aria-label="Open photo"
                    >
                      <img src={msg.mediaUrl} alt={msg.text} className="ls-chat-photo" />
                    </button>
                    {msg.text && <div style={{ marginTop: 4 }}>{msg.text}</div>}
                    <span className="ls-bubble-time">
                      {formatRelativeTime(msg.createdAt, language, nowMs)}
                      {isMe && <CheckCheck size={12} style={{ marginLeft: 4, verticalAlign: 'middle' }} />}
                    </span>
                  </div>
                );
              }

              if (msg.kind === 'location' && msg.location) {
                const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${msg.location.lat.toFixed(6)},${msg.location.lng.toFixed(6)}`;
                return (
                  <div key={msg.id} className={`ls-bubble ls-bubble-location ${isMe ? 'me' : 'them'}`}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, marginBottom: 3 }}>
                      <MapPin size={15} />
                      <span>{msg.location.label || (language === 'bn' ? 'শেয়ার করা লোকেশন' : 'Shared Location')}</span>
                    </div>
                    <div className="tabular" style={{ fontSize: 12, opacity: 0.9 }}>
                      {msg.location.lat.toFixed(5)}, {msg.location.lng.toFixed(5)}
                    </div>
                    <a
                      href={mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ls-loc-link"
                    >
                      <ExternalLink size={12} />
                      <span>{t(language, 'openInGoogleMaps')}</span>
                    </a>
                    <span className="ls-bubble-time">
                      {formatRelativeTime(msg.createdAt, language, nowMs)}
                      {isMe && <CheckCheck size={12} style={{ marginLeft: 4, verticalAlign: 'middle' }} />}
                    </span>
                  </div>
                );
              }

              return (
                <div key={msg.id} className={`ls-bubble ${isMe ? 'me' : 'them'}`}>
                  <span>{msg.text}</span>
                  <span className="ls-bubble-time">
                    {formatRelativeTime(msg.createdAt, language, nowMs)}
                    {isMe && <CheckCheck size={12} style={{ marginLeft: 4, verticalAlign: 'middle' }} />}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Pending Photo Preview Bar */}
        {pendingPhotoUrl && (
          <div className="ls-chat-photo-preview">
            <img src={pendingPhotoUrl} alt="Preview" className="ls-chat-photo-thumb" />
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <input
                type="text"
                className="ls-input"
                placeholder={t(language, 'photoCaptionPlaceholder')}
                value={pendingCaption}
                onChange={(e) => setPendingCaption(e.target.value)}
              />
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="ls-btn ls-btn-light ls-btn-sm"
                  onClick={() => setEditingPhoto(true)}
                >
                  <Wand2 size={14} />
                  <span>{t(language, 'editPhotoBtn')}</span>
                </button>
                <button
                  type="button"
                  className="ls-btn ls-btn-blue ls-btn-sm"
                  onClick={handleConfirmPhotoSend}
                >
                  <Send size={14} />
                  <span>{t(language, 'send')}</span>
                </button>
                <button
                  type="button"
                  className="ls-icon-circle"
                  style={{ width: 32, height: 32 }}
                  aria-label={t(language, 'cancel')}
                  onClick={() => setPendingPhotoUrl(null)}
                >
                  <X size={15} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Quick Emoji Bar + Audio File Fallback */}
        <div className="ls-emoji-bar" aria-label="Quick reactions">
          {QUICK_EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              className="ls-emoji-btn"
              onClick={() => onSendMessage(selectedPeer.id, em)}
              aria-label={`Send ${em}`}
            >
              {em}
            </button>
          ))}
          <button
            type="button"
            className="ls-btn ls-btn-light ls-btn-sm"
            style={{ marginLeft: 'auto', fontSize: 12, padding: '4px 10px', flexShrink: 0 }}
            onClick={() => audioFileInputRef.current?.click()}
            title={t(language, 'uploadAudioBtn')}
          >
            <Mic size={13} />
            <span>{t(language, 'uploadAudioBtn')}</span>
          </button>
        </div>

        {recording ? (
          <div className="ls-rec-bar">
            <span className="ls-rec-dot" aria-hidden="true" />
            <span style={{ fontWeight: 700, fontSize: 13 }}>
              {t(language, 'recordingLabel')}
            </span>
            <span className="tabular" style={{ fontSize: 13, marginLeft: 'auto' }}>
              {formatCallDuration(recSec)}
            </span>
            <button
              type="button"
              className="ls-btn ls-btn-light ls-btn-sm"
              onClick={handleCancelRecording}
            >
              <X size={13} />
              <span>{t(language, 'cancel')}</span>
            </button>
            <button
              type="button"
              className="ls-btn ls-btn-red ls-btn-sm"
              onClick={handleStopRecording}
            >
              <Square size={13} />
              <span>{t(language, 'stopAndSend')}</span>
            </button>
          </div>
        ) : (
          <form className="ls-chat-form" onSubmit={handleSend}>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={handlePickPhoto}
            />
            <input
              ref={audioFileInputRef}
              type="file"
              accept="audio/*"
              className="sr-only"
              onChange={handlePickAudioFile}
            />
            <button
              type="button"
              className="ls-icon-circle"
              aria-label={t(language, 'sendPhotoBtn')}
              title={t(language, 'sendPhotoBtn')}
              onClick={() => fileInputRef.current?.click()}
            >
              <ImageIcon size={18} />
            </button>
            <button
              type="button"
              className="ls-icon-circle"
              aria-label={t(language, 'sendLocationBtn')}
              title={t(language, 'sendLocationBtn')}
              disabled={sendingLoc}
              onClick={handleSendCurrentLocation}
            >
              <MapPin size={18} />
            </button>
            <button
              type="button"
              className="ls-icon-circle"
              aria-label={t(language, 'voiceMessageBtn')}
              title={t(language, 'voiceMessageBtn')}
              onClick={handleStartRecording}
            >
              <Mic size={18} />
            </button>
            <label htmlFor="chat-input" className="sr-only">
              {t(language, 'typeMessage')}
            </label>
            <input
              id="chat-input"
              type="text"
              className="ls-input"
              placeholder={t(language, 'typeMessage')}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
            <button
              type="submit"
              className="ls-btn ls-btn-blue"
              style={{ width: 42, height: 42, padding: 0, borderRadius: '50%', flexShrink: 0 }}
              aria-label={t(language, 'send')}
            >
              <Send size={17} />
            </button>
          </form>
        )}

        {editingPhoto && pendingPhotoUrl && (
          <PhotoEditorModal
            sourceUrl={pendingPhotoUrl}
            language={language}
            aspect="free"
            onCancel={() => setEditingPhoto(false)}
            onAutoAdjustNotify={() => onNotify(t(language, 'toastPhotoAdjusted'))}
            onApply={(editedDataUrl) => {
              setPendingPhotoUrl(editedDataUrl);
              setEditingPhoto(false);
              onNotify(t(language, 'toastPhotoAdjusted'));
            }}
          />
        )}

        {lightboxUrl && (
          <div
            className="ls-modal-backdrop"
            role="dialog"
            aria-modal="true"
            onClick={() => setLightboxUrl(null)}
          >
            <div className="ls-lightbox" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="ls-icon-circle ls-lightbox-close"
                aria-label="Close"
                onClick={() => setLightboxUrl(null)}
              >
                <X size={18} />
              </button>
              <img src={lightboxUrl} alt="Messenger photo" />
            </div>
          </div>
        )}

        {localActiveCall && (
          <CallModal
            currentUser={currentUser}
            peer={localActiveCall.peer}
            callType={localActiveCall.type}
            mode="outgoing"
            signaling={signaling}
            language={language}
            onEnd={handleCallEnd}
          />
        )}
      </section>
    );
  }

  const q = searchQuery.trim().toLowerCase();
  const visiblePeers = peers.filter((peer) => {
    const matchesSearch =
      !q ||
      peer.fullName.toLowerCase().includes(q) ||
      peer.location.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (chatFilter === 'unread') {
      const thread = getConversationMessages(messages, currentUser.id, peer.id);
      return thread.some((m) => m.senderId === peer.id && !m.read);
    }
    return true;
  });

  return (
    <section className="ls-card" aria-label={t(language, 'messengerTitle')}>
      <div className="ls-card-header">
        <h2 className="ls-card-title">{t(language, 'messengerTitle')}</h2>
        <span style={{ fontSize: 12, color: 'var(--ls-muted)' }}>
          {peers.length} {t(language, 'activeMembers')}
        </span>
      </div>

      {peers.length > 0 && (
        <>
          <div style={{ padding: '10px 14px 0' }}>
            <div className="ls-search-wrap">
              <Search size={16} className="ls-search-icon" />
              <label htmlFor="chat-search" className="sr-only">
                {t(language, 'searchChatsPlaceholder')}
              </label>
              <input
                id="chat-search"
                type="search"
                className="ls-search-input"
                style={{ background: 'var(--ls-bg)' }}
                placeholder={t(language, 'searchChatsPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          <div className="ls-segmented" role="tablist" style={{ marginTop: 10 }}>
            <button
              type="button"
              role="tab"
              aria-selected={chatFilter === 'all'}
              className={`ls-seg-btn ${chatFilter === 'all' ? 'active' : ''}`}
              onClick={() => setChatFilter('all')}
            >
              {t(language, 'filterAllChats')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={chatFilter === 'unread'}
              className={`ls-seg-btn ${chatFilter === 'unread' ? 'active' : ''}`}
              onClick={() => setChatFilter('unread')}
            >
              {t(language, 'filterUnreadChats')}
            </button>
          </div>
        </>
      )}

      <div>
        {visiblePeers.length === 0 ? (
          <div className="ls-empty">{t(language, 'noOtherMembers')}</div>
        ) : (
          visiblePeers.map((peer) => {
            const thread = getConversationMessages(messages, currentUser.id, peer.id);
            const last = thread[thread.length - 1];
            const unread = thread.filter((m) => m.senderId === peer.id && !m.read).length;
            const online = getUserPreferences(peer).showOnlineStatus;

            return (
              <div key={peer.id} className="ls-inbox-row">
                <button
                  type="button"
                  className="ls-inbox-item"
                  onClick={() => openPeer(peer.id)}
                >
                  <div style={{ position: 'relative', flexShrink: 0 }}>
                    <Avatar user={peer} size={46} />
                    {online && <span className="ls-online-dot" aria-hidden="true" />}
                  </div>
                  <div className="ls-inbox-body">
                    <div className="ls-inbox-name">
                      <span className="ls-truncate">{peer.fullName}</span>
                      {peer.isVerified && <VerifiedCheck size={14} />}
                    </div>
                    <div className={`ls-inbox-preview ${unread > 0 ? 'unread' : ''}`}>
                      {last
                        ? last.text
                        : `${peer.location} · ${t(language, 'noMessagesYet')}`}
                    </div>
                  </div>
                  {unread > 0 && (
                    <span className="ls-unread-pill tabular">{unread}</span>
                  )}
                </button>
                <div className="ls-inbox-quick-calls">
                  <button
                    type="button"
                    className="ls-icon-circle ls-call-trigger-sm"
                    aria-label={`${t(language, 'voiceCall')} ${peer.fullName}`}
                    onClick={() => {
                      openPeer(peer.id);
                      triggerCall(peer, 'voice');
                    }}
                  >
                    <Phone size={15} />
                  </button>
                  <button
                    type="button"
                    className="ls-icon-circle ls-call-trigger-sm"
                    aria-label={`${t(language, 'videoCall')} ${peer.fullName}`}
                    onClick={() => {
                      openPeer(peer.id);
                      triggerCall(peer, 'video');
                    }}
                  >
                    <Video size={15} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {localActiveCall && (
        <CallModal
          currentUser={currentUser}
          peer={localActiveCall.peer}
          callType={localActiveCall.type}
          mode="outgoing"
          signaling={signaling}
          language={language}
          onEnd={handleCallEnd}
        />
      )}
    </section>
  );
}
