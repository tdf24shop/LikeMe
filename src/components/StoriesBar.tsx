import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { Language, Story, User } from '../types/litesms';
import { t } from '../utils/i18n';
import {
  STORY_GRADIENTS,
  canDeleteStory,
  formatRelativeTime,
  getActiveStories,
  isValidSafeUrl,
} from '../utils/store';
import { Avatar } from './Avatar';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Plus,
  Send,
  SlidersHorizontal,
  Trash2,
  Upload,
  VerifiedCheck,
  X,
} from './Icons';
import { FloatingEmojiLayer, useFloatingEmojis } from './FloatingEmojiLayer';
import { PhotoEditorModal } from './PhotoEditorModal';

interface StoriesBarProps {
  currentUser: User;
  users: User[];
  stories: Story[];
  language: Language;
  onCreateStory: (text: string, imageUrl?: string, bgGradient?: string) => void;
  onMarkViewed: (storyId: string) => void;
  onReactStory: (storyId: string, emoji: string) => void;
  onReplyStory: (authorId: string, storyText: string, replyText: string) => void;
  onDeleteStory: (storyId: string) => void;
  onNotify: (msg: string) => void;
}

const STORY_REACTIONS = ['❤️', '👍', '😂', '😮', '🔥'];
const STORY_DURATION_MS = 6000;

export function StoriesBar({
  currentUser,
  users,
  stories,
  language,
  onCreateStory,
  onMarkViewed,
  onReactStory,
  onReplyStory,
  onDeleteStory,
  onNotify,
}: StoriesBarProps) {
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [replyDraft, setReplyDraft] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [storyText, setStoryText] = useState('');
  const [storyImage, setStoryImage] = useState('');
  const [storyGradient, setStoryGradient] = useState(STORY_GRADIENTS[0]);
  const [createError, setCreateError] = useState('');
  const [editorSource, setEditorSource] = useState<string | null>(null);
  const [poppedEmoji, setPoppedEmoji] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const viewerCardRef = useRef<HTMLDivElement | null>(null);
  const { items: storyFloats, spawnBurst: spawnStoryFloat, removeItem: removeStoryFloat } =
    useFloatingEmojis();

  function handleStoryReact(emoji: string, targetBtn: HTMLButtonElement) {
    if (viewerCardRef.current) {
      const cardRect = viewerCardRef.current.getBoundingClientRect();
      const btnRect = targetBtn.getBoundingClientRect();
      const x = btnRect.left - cardRect.left + btnRect.width / 2;
      const y = btnRect.top - cardRect.top;
      spawnStoryFloat(emoji, x, y, 7);
    }
    setPoppedEmoji(emoji);
    window.setTimeout(() => {
      setPoppedEmoji((cur) => (cur === emoji ? null : cur));
    }, 380);
    if (viewingStory) {
      onReactStory(viewingStory.id, emoji);
    }
  }

  const userMap = new Map(users.map((u) => [u.id, u]));
  const activeStories = getActiveStories(stories);
  const viewingStory = viewerIndex !== null ? activeStories[viewerIndex] || null : null;
  const viewingAuthor = viewingStory ? userMap.get(viewingStory.authorId) || currentUser : null;

  useEffect(() => {
    if (viewerIndex === null || !viewingStory) return;
    onMarkViewed(viewingStory.id);
    setProgress(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewerIndex, viewingStory?.id]);

  useEffect(() => {
    if (viewerIndex === null || !viewingStory || paused) return;
    const stepMs = 100;
    const increment = (stepMs / STORY_DURATION_MS) * 100;
    const timer = window.setInterval(() => {
      setProgress((prev) => {
        const next = prev + increment;
        if (next >= 100) {
          if (viewerIndex + 1 < activeStories.length) {
            setViewerIndex(viewerIndex + 1);
          } else {
            setViewerIndex(null);
          }
          return 0;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [viewerIndex, viewingStory, paused, activeStories.length]);

  function handleFilePick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setCreateError(t(language, 'errImageTooLarge'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result && isValidSafeUrl(result)) {
        setStoryImage(result);
        setCreateError('');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    setCreateError('');
    if (!storyText.trim() && !storyImage.trim()) {
      setCreateError(t(language, 'errEmptyStory'));
      return;
    }
    if (storyImage.trim() && !isValidSafeUrl(storyImage)) {
      setCreateError(t(language, 'errInvalidUrl'));
      return;
    }
    onCreateStory(storyText, storyImage || undefined, storyGradient);
    setStoryText('');
    setStoryImage('');
    setStoryGradient(STORY_GRADIENTS[0]);
    setShowCreate(false);
  }

  function handleReplySubmit(e: FormEvent) {
    e.preventDefault();
    if (!viewingStory || !replyDraft.trim()) return;
    onReplyStory(viewingStory.authorId, viewingStory.text, replyDraft);
    setReplyDraft('');
  }

  return (
    <section className="ls-card ls-stories-card" aria-label={t(language, 'storiesTitle')}>
      <div className="ls-stories-track">
        {/* Create Story Tile */}
        <button
          type="button"
          className="ls-story-tile ls-story-create"
          onClick={() => {
            setCreateError('');
            setShowCreate(true);
          }}
        >
          <div className="ls-story-create-bg">
            {currentUser.avatarUrl ? (
              <img src={currentUser.avatarUrl} alt={currentUser.fullName} referrerPolicy="no-referrer" />
            ) : (
              <div style={{ width: '100%', height: '100%', background: currentUser.avatarColor }} />
            )}
          </div>
          <div className="ls-story-create-bottom">
            <span className="ls-story-plus" aria-hidden="true">
              <Plus size={18} strokeWidth={2.6} />
            </span>
            <span className="ls-story-create-label">{t(language, 'createStory')}</span>
          </div>
        </button>

        {/* Active Stories */}
        {activeStories.map((story, idx) => {
          const author = userMap.get(story.authorId) || currentUser;
          const isViewed = story.viewedBy.includes(currentUser.id);
          return (
            <button
              key={story.id}
              type="button"
              className="ls-story-tile"
              onClick={() => {
                setPaused(false);
                setReplyDraft('');
                setViewerIndex(idx);
              }}
              aria-label={`${author.fullName} story`}
            >
              <div
                className="ls-story-bg"
                style={{ background: story.imageUrl ? '#0F172A' : story.bgGradient }}
              >
                {story.imageUrl ? (
                  <img src={story.imageUrl} alt={story.text || author.fullName} referrerPolicy="no-referrer" />
                ) : (
                  <span className="ls-story-text-preview">{story.text}</span>
                )}
                <div className="ls-story-scrim" aria-hidden="true" />
              </div>

              <div className={`ls-story-ring ${isViewed ? 'seen' : ''}`}>
                <Avatar user={author} size={32} />
              </div>

              <div className="ls-story-author-name ls-truncate">
                {author.id === currentUser.id ? t(language, 'yourStory') : author.firstName}
              </div>
            </button>
          );
        })}
      </div>

      {/* Create Story Modal */}
      {showCreate && (
        <div
          className="ls-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-story-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCreate(false);
          }}
        >
          <div className="ls-modal">
            <div className="ls-modal-header">
              <div>
                <h2 id="create-story-title" className="ls-modal-title">
                  {t(language, 'createStory')}
                </h2>
                <p style={{ fontSize: 12, color: 'var(--ls-muted)' }}>{t(language, 'storyExpires')}</p>
              </div>
              <button
                type="button"
                className="ls-icon-circle"
                aria-label={t(language, 'cancel')}
                onClick={() => setShowCreate(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="ls-modal-body">
              {createError && <div className="ls-alert-error">{createError}</div>}

              {/* Live preview */}
              <div
                className="ls-story-modal-preview"
                style={{ background: storyImage ? '#0F172A' : storyGradient }}
              >
                {storyImage && (
                  <img src={storyImage} alt="Story preview" referrerPolicy="no-referrer" />
                )}
                <div className="ls-story-preview-caption">
                  {storyText.trim() || t(language, 'storyPlaceholder')}
                </div>
              </div>

              <form onSubmit={handleCreateSubmit}>
                <div className="ls-field">
                  <label htmlFor="story-text" className="sr-only">
                    {t(language, 'storyPlaceholder')}
                  </label>
                  <textarea
                    id="story-text"
                    rows={2}
                    className="ls-textarea"
                    placeholder={t(language, 'storyPlaceholder')}
                    value={storyText}
                    onChange={(e) => setStoryText(e.target.value)}
                  />
                </div>

                <div className="ls-field">
                  <span className="ls-label">{t(language, 'bgStyleLabel')}</span>
                  <div className="ls-swatch-row">
                    {STORY_GRADIENTS.map((grad) => (
                      <button
                        key={grad}
                        type="button"
                        aria-label="Story gradient"
                        className={`ls-swatch ${storyGradient === grad ? 'active' : ''}`}
                        style={{ background: grad }}
                        onClick={() => setStoryGradient(grad)}
                      />
                    ))}
                  </div>
                </div>

                <input
                  ref={fileRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  style={{ display: 'none' }}
                  onChange={handleFilePick}
                />

                <div className="ls-field" style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="ls-btn ls-btn-light ls-btn-sm"
                    style={{ flex: 1 }}
                    onClick={() => fileRef.current?.click()}
                  >
                    <Upload size={14} />
                    <span>{t(language, 'uploadPhoto')}</span>
                  </button>
                  {storyImage && isValidSafeUrl(storyImage) && (
                    <button
                      type="button"
                      className="ls-btn ls-btn-outline ls-btn-sm"
                      onClick={() => setEditorSource(storyImage)}
                    >
                      <SlidersHorizontal size={14} />
                      <span>{t(language, 'autoAdjust')}</span>
                    </button>
                  )}
                </div>

                <div className="ls-field">
                  <input
                    type="text"
                    className="ls-input"
                    placeholder={t(language, 'photoUrlPlaceholder')}
                    value={storyImage}
                    onChange={(e) => setStoryImage(e.target.value)}
                  />
                </div>

                <button type="submit" className="ls-btn ls-btn-blue ls-btn-full">
                  {t(language, 'publishStory')}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Story Viewer */}
      {viewingStory && viewingAuthor && viewerIndex !== null && (
        <div
          className="ls-story-viewer-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewerIndex(null);
          }}
        >
          <div className="ls-story-viewer-card" ref={viewerCardRef}>
            <FloatingEmojiLayer items={storyFloats} onDone={removeStoryFloat} contained />
            {/* Progress segments */}
            <div className="ls-story-progress-row">
              {activeStories.map((s, idx) => (
                <div key={s.id} className="ls-story-progress-track">
                  <div
                    className="ls-story-progress-fill"
                    style={{
                      width:
                        idx < viewerIndex
                          ? '100%'
                          : idx === viewerIndex
                            ? `${Math.min(100, progress)}%`
                            : '0%',
                    }}
                  />
                </div>
              ))}
            </div>

            {/* Header */}
            <div className="ls-story-viewer-head">
              <div style={{ display: 'flex', alignItems: 'center', gap: 9, minWidth: 0 }}>
                <Avatar user={viewingAuthor} size={36} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ color: '#fff', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <span className="ls-truncate">{viewingAuthor.fullName}</span>
                    {viewingAuthor.isVerified && <VerifiedCheck size={13} />}
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.78)', fontSize: 12 }}>
                    {formatRelativeTime(viewingStory.createdAt, language)}
                    {paused ? ` · ${t(language, 'storyPaused')}` : ''}
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <button
                  type="button"
                  className="ls-story-icon-btn"
                  aria-label={paused ? 'Play story' : 'Pause story'}
                  onClick={() => setPaused((p) => !p)}
                >
                  {paused ? <Play size={16} /> : <Pause size={16} />}
                </button>
                {canDeleteStory(currentUser, viewingStory) && (
                  <button
                    type="button"
                    className="ls-story-icon-btn danger"
                    aria-label={t(language, 'deleteStory')}
                    onClick={() => {
                      onDeleteStory(viewingStory.id);
                      setViewerIndex(null);
                    }}
                  >
                    <Trash2 size={15} />
                  </button>
                )}
                <button
                  type="button"
                  className="ls-story-icon-btn"
                  aria-label={t(language, 'cancel')}
                  onClick={() => setViewerIndex(null)}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {/* Main stage */}
            <div
              className="ls-story-viewer-stage"
              style={{ background: viewingStory.imageUrl ? '#000' : viewingStory.bgGradient }}
            >
              {activeStories.length > 1 && (
                <button
                  type="button"
                  className="ls-lightbox-nav prev"
                  aria-label="Previous story"
                  onClick={() =>
                    setViewerIndex((viewerIndex - 1 + activeStories.length) % activeStories.length)
                  }
                >
                  <ChevronLeft size={22} />
                </button>
              )}

              {viewingStory.imageUrl ? (
                <>
                  <img
                    src={viewingStory.imageUrl}
                    alt={viewingStory.text || viewingAuthor.fullName}
                    referrerPolicy="no-referrer"
                  />
                  {viewingStory.text && (
                    <div className="ls-story-caption-float">{viewingStory.text}</div>
                  )}
                </>
              ) : (
                <div className="ls-story-text-stage">{viewingStory.text}</div>
              )}

              {activeStories.length > 1 && (
                <button
                  type="button"
                  className="ls-lightbox-nav next"
                  aria-label="Next story"
                  onClick={() => setViewerIndex((viewerIndex + 1) % activeStories.length)}
                >
                  <ChevronRight size={22} />
                </button>
              )}
            </div>

            {/* Reaction bar & Reply */}
            <div className="ls-story-viewer-footer">
              <div className="ls-story-reactions">
                {STORY_REACTIONS.map((emoji) => {
                  const mine = viewingStory.reactions.some(
                    (r) => r.userId === currentUser.id && r.emoji === emoji,
                  );
                  return (
                    <button
                      key={emoji}
                      type="button"
                      className={`ls-story-react-btn ${mine ? 'active' : ''} ${poppedEmoji === emoji ? 'ls-pop-bounce' : ''}`}
                      onClick={(ev) => handleStoryReact(emoji, ev.currentTarget)}
                      aria-label={`React ${emoji}`}
                    >
                      {emoji}
                    </button>
                  );
                })}
                {viewingStory.reactions.length > 0 && (
                  <span className="ls-story-react-count tabular">
                    {viewingStory.reactions.length}
                  </span>
                )}
              </div>

              {viewingAuthor.id !== currentUser.id && (
                <form className="ls-story-reply-form" onSubmit={handleReplySubmit}>
                  <input
                    type="text"
                    placeholder={t(language, 'storyReplyPlaceholder')}
                    value={replyDraft}
                    onChange={(e) => setReplyDraft(e.target.value)}
                  />
                  <button type="submit" aria-label={t(language, 'send')}>
                    <Send size={15} />
                  </button>
                </form>
              )}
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
            setStoryImage(editedUrl);
            setEditorSource(null);
          }}
        />
      )}
    </section>
  );
}
