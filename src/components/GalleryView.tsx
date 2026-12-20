import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { GalleryItem, Language, User } from '../types/litesms';
import { t } from '../utils/i18n';
import { formatRelativeTime, isSuperAdmin, isValidSafeUrl } from '../utils/store';
import { Avatar } from './Avatar';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  SlidersHorizontal,
  Trash2,
  Upload,
  VerifiedCheck,
  X,
} from './Icons';
import { PhotoEditorModal } from './PhotoEditorModal';

interface GalleryViewProps {
  currentUser: User;
  users: User[];
  gallery: GalleryItem[];
  language: Language;
  onAddPhoto: (imageUrl: string, caption: string) => void;
  onDeletePhoto: (itemId: string) => void;
  onNotify: (msg: string) => void;
}

export function GalleryView({
  currentUser,
  users,
  gallery,
  language,
  onAddPhoto,
  onDeletePhoto,
  onNotify,
}: GalleryViewProps) {
  const [filter, setFilter] = useState<'all' | 'mine'>('all');
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [draftUrl, setDraftUrl] = useState('');
  const [draftCaption, setDraftCaption] = useState('');
  const [error, setError] = useState('');
  const [editorSource, setEditorSource] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const userMap = new Map(users.map((u) => [u.id, u]));
  const items = filter === 'mine' ? gallery.filter((g) => g.ownerId === currentUser.id) : gallery;
  const activeItem = lightboxIdx !== null ? items[lightboxIdx] || null : null;
  const activeOwner = activeItem ? userMap.get(activeItem.ownerId) : null;

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError(t(language, 'errImageTooLarge'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result && isValidSafeUrl(result)) {
        setDraftUrl(result);
        setError('');
        setShowAddModal(true);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!draftUrl.trim() || !isValidSafeUrl(draftUrl)) {
      setError(t(language, 'errInvalidUrl'));
      return;
    }
    onAddPhoto(draftUrl, draftCaption);
    setDraftUrl('');
    setDraftCaption('');
    setShowAddModal(false);
  }

  function handlePrev() {
    if (lightboxIdx === null || items.length === 0) return;
    setLightboxIdx((lightboxIdx - 1 + items.length) % items.length);
  }

  function handleNext() {
    if (lightboxIdx === null || items.length === 0) return;
    setLightboxIdx((lightboxIdx + 1) % items.length);
  }

  return (
    <section className="ls-card" style={{ overflow: 'hidden' }} aria-label={t(language, 'galleryTitle')}>
      <div className="ls-card-header">
        <div>
          <h2 className="ls-card-title">{t(language, 'galleryTitle')}</h2>
          <div className="ls-meta-line tabular">
            <span>{items.length}{language === 'bn' ? 'টি ছবি' : ' photos'}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          <button
            type="button"
            className="ls-btn ls-btn-blue ls-btn-sm"
            onClick={() => {
              setError('');
              setShowAddModal(true);
            }}
          >
            <Upload size={14} />
            <span>{t(language, 'addToGallery')}</span>
          </button>
        </div>
      </div>

      <div className="ls-segmented" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'all'}
          className={`ls-seg-btn ${filter === 'all' ? 'active' : ''}`}
          onClick={() => {
            setFilter('all');
            setLightboxIdx(null);
          }}
        >
          {t(language, 'galleryAll')}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === 'mine'}
          className={`ls-seg-btn ${filter === 'mine' ? 'active' : ''}`}
          onClick={() => {
            setFilter('mine');
            setLightboxIdx(null);
          }}
        >
          {t(language, 'galleryMine')}
        </button>
      </div>

      {items.length === 0 ? (
        <div className="ls-empty">{t(language, 'galleryEmpty')}</div>
      ) : (
        <div className="ls-gallery-grid">
          {items.map((item, idx) => {
            const owner = userMap.get(item.ownerId);
            return (
              <button
                key={item.id}
                type="button"
                className="ls-gallery-tile"
                onClick={() => setLightboxIdx(idx)}
                aria-label={item.caption}
              >
                <img
                  src={item.imageUrl}
                  alt={item.caption}
                  referrerPolicy="no-referrer"
                />
                <div className="ls-gallery-overlay">
                  <span className="ls-truncate">{item.caption}</span>
                  {owner && (
                    <span style={{ fontSize: 11, opacity: 0.85 }}>{owner.fullName}</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Add Photo Modal */}
      {showAddModal && (
        <div
          className="ls-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowAddModal(false);
          }}
        >
          <div className="ls-modal">
            <div className="ls-modal-header">
              <h2 className="ls-modal-title">{t(language, 'addToGallery')}</h2>
              <button
                type="button"
                className="ls-icon-circle"
                aria-label={t(language, 'cancel')}
                onClick={() => setShowAddModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="ls-modal-body">
              {error && <div className="ls-alert-error">{error}</div>}
              <form onSubmit={handleSubmit}>
                <div className="ls-field">
                  <button
                    type="button"
                    className="ls-btn ls-btn-light ls-btn-full"
                    onClick={() => fileRef.current?.click()}
                  >
                    <Upload size={16} />
                    <span>{t(language, 'uploadPhoto')}</span>
                  </button>
                </div>

                <div className="ls-field">
                  <label htmlFor="gal-url" className="ls-label">
                    {t(language, 'photoUrlPlaceholder')}
                  </label>
                  <input
                    id="gal-url"
                    type="text"
                    className="ls-input"
                    placeholder="https://..."
                    value={draftUrl}
                    onChange={(e) => setDraftUrl(e.target.value)}
                  />
                </div>

                {draftUrl && isValidSafeUrl(draftUrl) && (
                  <div className="ls-field">
                    <div className="ls-preview-box">
                      <img src={draftUrl} alt="Preview" referrerPolicy="no-referrer" />
                    </div>
                    <button
                      type="button"
                      className="ls-btn ls-btn-outline ls-btn-sm ls-btn-full"
                      style={{ marginTop: 8 }}
                      onClick={() => setEditorSource(draftUrl)}
                    >
                      <SlidersHorizontal size={14} />
                      <span>{t(language, 'editPhotoBtn')} ({t(language, 'autoAdjust')})</span>
                    </button>
                  </div>
                )}

                <div className="ls-field">
                  <label htmlFor="gal-caption" className="ls-label">
                    {t(language, 'captionPlaceholder')}
                  </label>
                  <input
                    id="gal-caption"
                    type="text"
                    className="ls-input"
                    placeholder={t(language, 'captionPlaceholder')}
                    value={draftCaption}
                    onChange={(e) => setDraftCaption(e.target.value)}
                  />
                </div>

                <button type="submit" className="ls-btn ls-btn-blue ls-btn-full">
                  {t(language, 'addToGallery')}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal */}
      {activeItem && lightboxIdx !== null && (
        <div
          className="ls-lightbox-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLightboxIdx(null);
          }}
        >
          <div className="ls-lightbox-card">
            <div className="ls-lightbox-top">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                {activeOwner && <Avatar user={activeOwner} size={36} />}
                <div style={{ minWidth: 0 }}>
                  <div style={{ color: '#fff', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span className="ls-truncate">{activeOwner?.fullName || 'LiteSms'}</span>
                    {activeOwner?.isVerified && <VerifiedCheck size={13} />}
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.75)', fontSize: 12 }}>
                    {formatRelativeTime(activeItem.createdAt, language)}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <a
                  href={activeItem.imageUrl}
                  download={`litesms-${activeItem.id}.jpg`}
                  className="ls-icon-circle"
                  style={{ background: 'rgba(255,255,255,0.16)', color: '#fff', textDecoration: 'none' }}
                  aria-label={t(language, 'downloadPhoto')}
                  onClick={() => onNotify(t(language, 'toastDownloaded'))}
                >
                  <Download size={17} />
                </a>
                {(isSuperAdmin(currentUser) || activeItem.ownerId === currentUser.id) && (
                  <button
                    type="button"
                    className="ls-icon-circle"
                    style={{ background: 'rgba(228,30,63,0.85)', color: '#fff' }}
                    aria-label={t(language, 'deletePost')}
                    onClick={() => {
                      onDeletePhoto(activeItem.id);
                      setLightboxIdx(null);
                    }}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
                <button
                  type="button"
                  className="ls-icon-circle"
                  style={{ background: 'rgba(255,255,255,0.16)', color: '#fff' }}
                  aria-label={t(language, 'cancel')}
                  onClick={() => setLightboxIdx(null)}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <div className="ls-lightbox-stage">
              {items.length > 1 && (
                <button
                  type="button"
                  className="ls-lightbox-nav prev"
                  aria-label="Previous photo"
                  onClick={handlePrev}
                >
                  <ChevronLeft size={24} />
                </button>
              )}
              <img src={activeItem.imageUrl} alt={activeItem.caption} referrerPolicy="no-referrer" />
              {items.length > 1 && (
                <button
                  type="button"
                  className="ls-lightbox-nav next"
                  aria-label="Next photo"
                  onClick={handleNext}
                >
                  <ChevronRight size={24} />
                </button>
              )}
            </div>

            <div className="ls-lightbox-caption">
              <span>{activeItem.caption}</span>
              <span className="tabular" style={{ opacity: 0.72, fontSize: 12 }}>
                {lightboxIdx + 1} / {items.length}
              </span>
            </div>
          </div>
        </div>
      )}

      {editorSource && (
        <PhotoEditorModal
          sourceUrl={editorSource}
          language={language}
          onCancel={() => setEditorSource(null)}
          onAutoAdjustNotify={() => onNotify(t(language, 'toastPhotoAdjusted'))}
          onApply={(editedUrl) => {
            setDraftUrl(editedUrl);
            setEditorSource(null);
          }}
        />
      )}
    </section>
  );
}
