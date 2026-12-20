import { useEffect, useRef, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  type MapMouseEvent,
} from '@vis.gl/react-google-maps';
import type { Language, LocationData, SavedLocation, User } from '../types/litesms';
import { t } from '../utils/i18n';
import { formatRelativeTime } from '../utils/store';
import { Avatar } from './Avatar';
import {
  Bookmark,
  Crosshair,
  ExternalLink,
  MapPin,
  Navigation,
  Send,
  Share2,
  Trash2,
} from './Icons';

interface LocationMapViewProps {
  currentUser: User;
  users: User[];
  savedLocations: SavedLocation[];
  language: Language;
  onSavePin: (loc: LocationData) => void;
  onDeletePin: (pinId: string) => void;
  onShareToMessenger: (peerId: string, loc: LocationData) => void;
  onShareToFeed: (loc: LocationData) => void;
  onNotify: (msg: string) => void;
}

const DEFAULT_CENTER = { lat: 23.8103, lng: 90.4125 };

export function LocationMapView({
  currentUser,
  users,
  savedLocations,
  language,
  onSavePin,
  onDeletePin,
  onShareToMessenger,
  onShareToFeed,
  onNotify,
}: LocationMapViewProps) {
  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';
  const [selectedLoc, setSelectedLoc] = useState<LocationData | null>(null);
  const [pinLabel, setPinLabel] = useState('');
  const [tracking, setTracking] = useState(false);
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [shareTargetId, setShareTargetId] = useState<string>('');
  const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER);
  const watchIdRef = useRef<number | null>(null);

  const peers = users.filter((u) => u.id !== currentUser.id && !u.isBanned);
  const myPins = savedLocations.filter((l) => l.ownerId === currentUser.id);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  function applyPosition(pos: GeolocationPosition) {
    const next: LocationData = {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      accuracy: Math.round(pos.coords.accuracy),
    };
    setSelectedLoc(next);
    setMapCenter({ lat: next.lat, lng: next.lng });
    setInfoOpen(true);
    setGeoError(null);
    setLocating(false);
  }

  function handleGeoError(err: GeolocationPositionError) {
    setLocating(false);
    setTracking(false);
    if (err.code === err.PERMISSION_DENIED) {
      setGeoError(t(language, 'errGeoDenied'));
    } else {
      setGeoError(t(language, 'errGeoUnavailable'));
    }
  }

  function handleLocateNow() {
    if (!navigator.geolocation) {
      setGeoError(t(language, 'errGeoUnavailable'));
      return;
    }
    setLocating(true);
    setGeoError(null);
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    navigator.geolocation.getCurrentPosition(applyPosition, handleGeoError, {
      enableHighAccuracy: true,
      timeout: 10000,
    });
    watchIdRef.current = navigator.geolocation.watchPosition(applyPosition, handleGeoError, {
      enableHighAccuracy: true,
      maximumAge: 10000,
    });
    setTracking(true);
  }

  function handleStopTracking() {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setTracking(false);
    setLocating(false);
  }

  function handleMapClick(event: MapMouseEvent) {
    const latLng = event.detail.latLng;
    if (!latLng) return;
    setSelectedLoc({ lat: latLng.lat, lng: latLng.lng });
    setInfoOpen(true);
    setGeoError(null);
  }

  function handleSaveCurrentPin() {
    if (!selectedLoc) return;
    onSavePin({
      ...selectedLoc,
      label: pinLabel.trim() || undefined,
    });
    setPinLabel('');
    onNotify(t(language, 'toastPinSaved'));
  }

  function handleSendMessenger() {
    if (!selectedLoc) return;
    const recipient = shareTargetId || peers[0]?.id;
    if (!recipient) return;
    onShareToMessenger(recipient, {
      ...selectedLoc,
      label: pinLabel.trim() || undefined,
    });
  }

  function handlePostFeed() {
    if (!selectedLoc) return;
    onShareToFeed({
      ...selectedLoc,
      label: pinLabel.trim() || undefined,
    });
    onNotify(t(language, 'toastPinSharedFeed'));
  }

  const activeCoords = selectedLoc || mapCenter;
  const gmapsExternalUrl = `https://www.google.com/maps/search/?api=1&query=${activeCoords.lat.toFixed(6)},${activeCoords.lng.toFixed(6)}`;

  return (
    <section className="ls-card ls-map-card" aria-label={t(language, 'mapTitle')}>
      <div className="ls-card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h2 className="ls-card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <MapPin size={19} style={{ color: 'var(--ls-blue)' }} />
            <span>{t(language, 'mapTitle')}</span>
          </h2>
          <p style={{ fontSize: 12.5, color: 'var(--ls-muted)', marginTop: 2 }}>
            {t(language, 'mapSubtitle')}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {!tracking ? (
            <button
              type="button"
              className="ls-btn ls-btn-blue ls-btn-sm"
              onClick={handleLocateNow}
              disabled={locating}
            >
              <Crosshair size={15} />
              <span>
                {locating ? t(language, 'locatingLabel') : t(language, 'locateDeviceBtn')}
              </span>
            </button>
          ) : (
            <button
              type="button"
              className="ls-btn ls-btn-red ls-btn-sm"
              onClick={handleStopTracking}
            >
              <Navigation size={15} />
              <span>{t(language, 'stopTrackingBtn')}</span>
            </button>
          )}
        </div>
      </div>

      {geoError && (
        <div className="ls-error-box" style={{ margin: '10px 14px 0' }}>
          {geoError}
        </div>
      )}

      <div className="ls-map-frame">
        {apiKey ? (
          <APIProvider apiKey={apiKey} libraries={['marker']} language={language}>
            <GoogleMap
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              defaultCenter={DEFAULT_CENTER}
              center={selectedLoc ? { lat: selectedLoc.lat, lng: selectedLoc.lng } : mapCenter}
              defaultZoom={12}
              gestureHandling="greedy"
              onClick={handleMapClick}
              style={{ width: '100%', height: '100%' }}
            >
              {selectedLoc && (
                <AdvancedMarker
                  position={{ lat: selectedLoc.lat, lng: selectedLoc.lng }}
                  title={pinLabel || 'Selected device pin'}
                  onClick={() => setInfoOpen(true)}
                >
                  <Pin background="#1877F2" glyphColor="#FFFFFF" borderColor="#0B53B8" />
                </AdvancedMarker>
              )}

              {selectedLoc && infoOpen && (
                <InfoWindow
                  position={{ lat: selectedLoc.lat, lng: selectedLoc.lng }}
                  onCloseClick={() => setInfoOpen(false)}
                >
                  <div style={{ color: '#1C1E21', fontFamily: 'Hind Siliguri, sans-serif', fontSize: 13 }}>
                    <strong>{pinLabel.trim() || `${selectedLoc.lat.toFixed(5)}, ${selectedLoc.lng.toFixed(5)}`}</strong>
                    {selectedLoc.accuracy !== undefined && (
                      <div style={{ color: '#65676B', marginTop: 2 }}>
                        {t(language, 'accuracyLabel')}: ±{selectedLoc.accuracy}m
                      </div>
                    )}
                    <a
                      href={gmapsExternalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{ color: '#1877F2', fontWeight: 600, display: 'inline-block', marginTop: 4 }}
                    >
                      {t(language, 'openInGoogleMaps')}
                    </a>
                  </div>
                </InfoWindow>
              )}

              {myPins.map((pin) => (
                <AdvancedMarker
                  key={pin.id}
                  position={{ lat: pin.lat, lng: pin.lng }}
                  title={pin.label}
                  onClick={() => {
                    setSelectedLoc({
                      lat: pin.lat,
                      lng: pin.lng,
                      label: pin.label,
                      accuracy: pin.accuracy,
                    });
                    setMapCenter({ lat: pin.lat, lng: pin.lng });
                    setInfoOpen(true);
                  }}
                >
                  <Pin background="#42B72A" glyphColor="#FFFFFF" borderColor="#2E7D32" />
                </AdvancedMarker>
              ))}
            </GoogleMap>
          </APIProvider>
        ) : (
          <div className="ls-empty" style={{ padding: 32 }}>
            Google Maps API key is not configured yet.
          </div>
        )}
      </div>

      <div className="ls-map-panel">
        <p style={{ fontSize: 12.5, color: 'var(--ls-muted)', marginBottom: 10 }}>
          {t(language, 'mapClickHint')}
        </p>

        <div className="ls-map-coords-row">
          <div className="ls-coord-chip tabular">
            <MapPin size={14} />
            <span>
              {activeCoords.lat.toFixed(5)}, {activeCoords.lng.toFixed(5)}
            </span>
            {selectedLoc?.accuracy !== undefined && (
              <span style={{ opacity: 0.72 }}>±{selectedLoc.accuracy}m</span>
            )}
          </div>
          <a
            href={gmapsExternalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="ls-btn ls-btn-light ls-btn-sm"
            style={{ textDecoration: 'none' }}
          >
            <ExternalLink size={14} />
            <span>{t(language, 'openInGoogleMaps')}</span>
          </a>
        </div>

        <div className="ls-map-actions-grid">
          <input
            type="text"
            className="ls-input"
            placeholder={t(language, 'pinLabelPlaceholder')}
            value={pinLabel}
            onChange={(e) => setPinLabel(e.target.value)}
          />
          <button
            type="button"
            className="ls-btn ls-btn-green ls-btn-sm"
            disabled={!selectedLoc}
            onClick={handleSaveCurrentPin}
          >
            <Bookmark size={14} />
            <span>{t(language, 'savePinBtn')}</span>
          </button>
          <button
            type="button"
            className="ls-btn ls-btn-light ls-btn-sm"
            disabled={!selectedLoc}
            onClick={handlePostFeed}
          >
            <Share2 size={14} />
            <span>{t(language, 'sharePinFeed')}</span>
          </button>
        </div>

        {peers.length > 0 && selectedLoc && (
          <div className="ls-map-share-row">
            <select
              className="ls-select"
              aria-label={t(language, 'selectContactShare')}
              value={shareTargetId || peers[0]?.id || ''}
              onChange={(e) => setShareTargetId(e.target.value)}
            >
              {peers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName}
                </option>
              ))}
            </select>
            <button
              type="button"
              className="ls-btn ls-btn-blue ls-btn-sm"
              onClick={handleSendMessenger}
            >
              <Send size={14} />
              <span>{t(language, 'sharePinMessenger')}</span>
            </button>
          </div>
        )}
      </div>

      <div className="ls-divider" />

      <div style={{ padding: '12px 14px' }}>
        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 10 }}>
          {t(language, 'savedPinsTitle')} ({myPins.length})
        </h3>
        {myPins.length === 0 ? (
          <div className="ls-empty" style={{ padding: '14px 8px' }}>
            {t(language, 'noSavedPins')}
          </div>
        ) : (
          <div className="ls-pin-list">
            {myPins.map((pin) => (
              <div key={pin.id} className="ls-pin-row">
                <button
                  type="button"
                  className="ls-pin-main"
                  onClick={() => {
                    setSelectedLoc({
                      lat: pin.lat,
                      lng: pin.lng,
                      label: pin.label,
                      accuracy: pin.accuracy,
                    });
                    setMapCenter({ lat: pin.lat, lng: pin.lng });
                    setInfoOpen(true);
                  }}
                >
                  <Avatar user={currentUser} size={32} />
                  <div style={{ minWidth: 0, textAlign: 'left' }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }} className="ls-truncate">
                      {pin.label}
                    </div>
                    <div className="ls-meta-line tabular">
                      <span>
                        {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTime(pin.createdAt, language)}</span>
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  className="ls-icon-circle"
                  style={{ width: 32, height: 32, color: 'var(--ls-red)' }}
                  aria-label="Delete pin"
                  onClick={() => onDeletePin(pin.id)}
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
