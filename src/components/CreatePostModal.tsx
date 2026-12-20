import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Language, User } from '../types/litesms';
import { t } from '../utils/i18n';
import { isValidSafeUrl, POST_GRADIENTS } from '../utils/store';
import { Avatar } from './Avatar';
import { SlidersHorizontal, Upload, VerifiedCheck, X } from './Icons';
import { PhotoEditorModal } from './PhotoEditorModal';

interface CreatePostModalProps {
  currentUser: User;
  language: Language;
  onClose: () => void;
  onPublish: (text: string, imageUrl?: string, bgGradient?: string) => void;
  onNotify?: (msg: string) => void;
}

export function CreatePostModal({
  currentUser,
  language,
  onClose,
  onPublish,
  onNotify,
}: CreatePostModalProps) {
  const [text, setText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [bgGradient, setBgGradient] = useState('');
  const [error, setError] = useState('');
  const [editorSource, setEditorSource] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !editorSource) {
        onClose();
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [editorSource, onClose]);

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
        setImageUrl(result);
        setBgGradient('');
        setError('');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!text.trim() && !imageUrl.trim()) {
      setError(t(language, 'errEmptyPost'));
      return;
    }
    if (imageUrl.trim() && !isValidSafeUrl(imageUrl)) {
      setError(t(language, 'errInvalidUrl'));
      return;
    }
    onPublish(text, imageUrl.trim() || undefined, imageUrl.trim() ? undefined : bgGradient);
    onClose();
  }

  return (
    <>
      <div
        className="ls-modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-post-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="ls-modal">
          <div className="ls-modal-header">
            <h2 id="create-post-title" className="ls-modal-title">
              {t(language, 'postModalTitle')}
            </h2>
            <button
              type="button"
              className="ls-icon-circle"
              aria-label={t(language, 'cancel')}
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>

          <div className="ls-modal-body">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
              <Avatar user={currentUser} size={42} />
              <div>
                <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span>{currentUser.fullName}</span>
                  {currentUser.isVerified && <VerifiedCheck size={14} />}
                </div>
                <div style={{ fontSize: 12, color: 'var(--ls-muted)' }}>
                  {language === 'bn' ? 'পাবলিক পোস্ট' : 'Public post'}
                </div>
              </div>
            </div>

            {error && (
              <div className="ls-alert-error" role="alert">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="ls-field">
                <label htmlFor="post-text-input" className="sr-only">
                  {t(language, 'composerPlaceholder')}
                </label>
                <textarea
                  id="post-text-input"
                  className="ls-textarea"
                  rows={4}
                  placeholder={t(language, 'composerPlaceholder')}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="ls-field">
                <span className="ls-label">{t(language, 'bgStyleLabel')}</span>
                <div className="ls-swatch-row">
                  {POST_GRADIENTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`ls-swatch ${bgGradient === item.value ? 'active' : ''}`}
                      style={{ background: item.value || '#FFFFFF' }}
                      aria-label={item.label}
                      onClick={() => setBgGradient(item.value)}
                    />
                  ))}
                </div>
              </div>

              <div className="ls-field">
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                />
                <div className="ls-grid-2" style={{ marginBottom: 8 }}>
                  <button
                    type="button"
                    className="ls-btn ls-btn-light ls-btn-sm"
                    onClick={() => fileRef.current?.click()}
                  >
                    <Upload size={14} />
                    <span>{t(language, 'uploadPhoto')}</span>
                  </button>
                  {imageUrl && isValidSafeUrl(imageUrl) && (
                    <button
                      type="button"
                      className="ls-btn ls-btn-outline ls-btn-sm"
                      onClick={() => setEditorSource(imageUrl)}
                    >
                      <SlidersHorizontal size={14} />
                      <span>{t(language, 'autoAdjust')}</span>
                    </button>
                  )}
                </div>
                <label htmlFor="post-img-input" className="ls-label">
                  {t(language, 'photoUrlPlaceholder')}
                </label>
                <input
                  id="post-img-input"
                  type="text"
                  className="ls-input"
                  placeholder="https://..."
                  value={imageUrl.startsWith('data:') ? '' : imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                />
              </div>

              {imageUrl && isValidSafeUrl(imageUrl) && (
                <div className="ls-preview-box" style={{ marginBottom: 12 }}>
                  <img src={imageUrl} alt="Post preview" referrerPolicy="no-referrer" />
                </div>
              )}

              <button type="submit" className="ls-btn ls-btn-blue ls-btn-full">
                {t(language, 'postButton')}
              </button>
            </form>
          </div>
        </div>
      </div>

      {editorSource && (
        <PhotoEditorModal
          sourceUrl={editorSource}
          language={language}
          onCancel={() => setEditorSource(null)}
          onAutoAdjustNotify={() => onNotify?.(t(language, 'toastPhotoAdjusted'))}
          onApply={(editedUrl) => {
            setImageUrl(editedUrl);
            setEditorSource(null);
          }}
        />
      )}
    </>
  );
}
