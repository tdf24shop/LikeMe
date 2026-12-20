import { useMemo, useState, type FormEvent, type MouseEvent } from 'react';
import type { Language, Post, User } from '../types/litesms';
import { t } from '../utils/i18n';
import { formatRelativeTime, getSavedPosts } from '../utils/store';
import { Avatar } from './Avatar';
import { FloatingEmojiLayer, useFloatingEmojis } from './FloatingEmojiLayer';
import {
  Bookmark,
  MessageSquare,
  Search,
  Send,
  Share2,
  ThumbsUp,
  Trash2,
  VerifiedCheck,
} from './Icons';

interface SavedViewProps {
  currentUser: User;
  users: User[];
  posts: Post[];
  language: Language;
  onLike: (postId: string) => void;
  onComment: (postId: string, text: string) => void;
  onShare: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onClearAllSaved: () => void;
  onBrowseFeed: () => void;
  onViewProfile: (userId: string) => void;
}

type SavedFilter = 'all' | 'photos' | 'text';

export function SavedView({
  currentUser,
  users,
  posts,
  language,
  onLike,
  onComment,
  onShare,
  onToggleSave,
  onClearAllSaved,
  onBrowseFeed,
  onViewProfile,
}: SavedViewProps) {
  const [filter, setFilter] = useState<SavedFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [poppedPostId, setPoppedPostId] = useState<string | null>(null);
  const { items: floatingEmojis, spawnBurst, removeItem } = useFloatingEmojis();

  const userMap = useMemo(() => new Map(users.map((u) => [u.id, u])), [users]);
  const allSavedPosts = useMemo(
    () =>
      getSavedPosts(
        {
          users,
          posts,
          stories: [],
          messages: [],
          friendRequests: [],
          gallery: [],
          communities: [],
          notifications: [],
          savedLocations: [],
          language,
          currentUserId: currentUser.id,
        },
        currentUser,
      ),
    [users, posts, currentUser, language],
  );

  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allSavedPosts.filter((post) => {
      if (filter === 'photos' && !post.imageUrl) return false;
      if (filter === 'text' && post.imageUrl) return false;
      if (!q) return true;
      const author = userMap.get(post.authorId);
      return (
        post.text.toLowerCase().includes(q) ||
        Boolean(author?.fullName.toLowerCase().includes(q)) ||
        Boolean(author?.username.toLowerCase().includes(q))
      );
    });
  }, [allSavedPosts, filter, searchQuery, userMap]);

  function handleLikeClick(ev: MouseEvent<HTMLButtonElement>, postId: string, alreadyLiked: boolean) {
    if (!alreadyLiked) {
      const rect = ev.currentTarget.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top;
      spawnBurst('👍', x, y, 4);
      spawnBurst('❤️', x + 12, y - 6, 3);
      setPoppedPostId(postId);
      window.setTimeout(() => {
        setPoppedPostId((cur) => (cur === postId ? null : cur));
      }, 420);
    }
    onLike(postId);
  }

  function handleCommentSubmit(e: FormEvent, postId: string) {
    e.preventDefault();
    const draft = (commentDrafts[postId] || '').trim();
    if (!draft) return;
    onComment(postId, draft);
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    setOpenComments((prev) => ({ ...prev, [postId]: true }));
  }

  return (
    <section className="ls-saved-view" aria-label={t(language, 'savedItemsTitle')}>
      <div className="ls-card ls-saved-header-card">
        <div className="ls-card-header" style={{ alignItems: 'flex-start', gap: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span className="ls-saved-header-icon" aria-hidden="true">
              <Bookmark size={20} fill="currentColor" />
            </span>
            <div>
              <h2 className="ls-card-title">{t(language, 'savedItemsTitle')}</h2>
              <p className="ls-saved-sub">{t(language, 'savedItemsSubtitle')}</p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            <span className="ls-tbl-badge muted tabular">{allSavedPosts.length}</span>
            {allSavedPosts.length > 0 && (
              <button
                type="button"
                className="ls-btn ls-btn-light ls-btn-sm"
                onClick={onClearAllSaved}
              >
                <Trash2 size={13} />
                <span>{t(language, 'clearAllSavedBtn')}</span>
              </button>
            )}
          </div>
        </div>

        {allSavedPosts.length > 0 && (
          <div className="ls-saved-controls">
            <div className="ls-search-wrap" style={{ margin: 0 }}>
              <Search size={15} className="ls-search-icon" />
              <label htmlFor="saved-search" className="sr-only">
                {t(language, 'savedSearchPlaceholder')}
              </label>
              <input
                id="saved-search"
                type="search"
                className="ls-search-input"
                placeholder={t(language, 'savedSearchPlaceholder')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="ls-saved-filters" role="tablist" aria-label="Filter saved posts">
              {(
                [
                  ['all', 'savedFilterAll'],
                  ['photos', 'savedFilterPhotos'],
                  ['text', 'savedFilterText'],
                ] as const
              ).map(([key, labelKey]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={filter === key}
                  className={`ls-btn ls-btn-sm ${filter === key ? 'ls-btn-blue' : 'ls-btn-light'}`}
                  onClick={() => setFilter(key)}
                >
                  {t(language, labelKey)}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {allSavedPosts.length === 0 ? (
        <div className="ls-card ls-saved-empty">
          <div className="ls-saved-empty-icon" aria-hidden="true">
            <Bookmark size={28} />
          </div>
          <h3>{t(language, 'noSavedPosts')}</h3>
          <p>{t(language, 'noSavedPostsDesc')}</p>
          <button type="button" className="ls-btn ls-btn-blue" onClick={onBrowseFeed}>
            {t(language, 'browseFeedBtn')}
          </button>
        </div>
      ) : visiblePosts.length === 0 ? (
        <div className="ls-card ls-empty">{t(language, 'searchNoResults')}</div>
      ) : (
        visiblePosts.map((post) => {
          const author = userMap.get(post.authorId) || currentUser;
          const isLiked = post.likedBy.includes(currentUser.id);
          const commentsOpen = Boolean(openComments[post.id]);

          return (
            <article key={post.id} className="ls-card ls-post">
              <div className="ls-post-head">
                <button
                  type="button"
                  className="ls-post-author ls-saved-author-btn"
                  onClick={() => onViewProfile(author.id)}
                >
                  <Avatar user={author} size={42} />
                  <div style={{ minWidth: 0, textAlign: 'left' }}>
                    <div className="ls-post-name">
                      <span>{author.fullName}</span>
                      {author.isVerified && <VerifiedCheck size={14} />}
                    </div>
                    <div className="ls-meta-line">
                      <span>{formatRelativeTime(post.createdAt, language)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{author.location}</span>
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  className="ls-post-del-btn ls-saved-remove-btn"
                  aria-label={t(language, 'savedPostBtn')}
                  title={t(language, 'toastUnsaved')}
                  onClick={() => onToggleSave(post.id)}
                >
                  <Bookmark size={16} fill="currentColor" />
                </button>
              </div>

              {post.bgGradient && !post.imageUrl ? (
                <div className="ls-post-gradient" style={{ background: post.bgGradient }}>
                  {post.text}
                </div>
              ) : (
                <>
                  {post.text && <p className="ls-post-text">{post.text}</p>}
                  {post.imageUrl && !brokenImages[post.id] && (
                    <div className="ls-post-media">
                      <img
                        src={post.imageUrl}
                        alt={post.text.slice(0, 60) || author.fullName}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [post.id]: true }))
                        }
                      />
                    </div>
                  )}
                </>
              )}

              <div className="ls-post-stats tabular">
                <span>
                  {post.likedBy.length} {t(language, 'like')}
                </span>
                <span>
                  {post.comments.length}
                  {language === 'bn' ? '' : ' '}
                  {t(language, 'commentsCount')} · {post.sharesCount}
                  {language === 'bn' ? '' : ' '}
                  {t(language, 'sharesCount')}
                </span>
              </div>

              <div className="ls-post-actions ls-post-actions-4">
                <button
                  type="button"
                  className={`ls-action-btn ${isLiked ? 'liked' : ''} ${poppedPostId === post.id ? 'ls-pop-bounce' : ''}`}
                  aria-pressed={isLiked}
                  onClick={(ev) => handleLikeClick(ev, post.id, isLiked)}
                >
                  <ThumbsUp size={16} strokeWidth={isLiked ? 2.5 : 2} />
                  <span>{isLiked ? t(language, 'liked') : t(language, 'like')}</span>
                </button>

                <button
                  type="button"
                  className="ls-action-btn"
                  aria-expanded={commentsOpen}
                  onClick={() =>
                    setOpenComments((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                  }
                >
                  <MessageSquare size={16} />
                  <span>{t(language, 'comment')}</span>
                </button>

                <button
                  type="button"
                  className="ls-action-btn"
                  onClick={() => onShare(post.id)}
                >
                  <Share2 size={16} />
                  <span>{t(language, 'share')}</span>
                </button>

                <button
                  type="button"
                  className="ls-action-btn saved"
                  aria-pressed={true}
                  onClick={() => onToggleSave(post.id)}
                >
                  <Bookmark size={16} fill="currentColor" strokeWidth={2.2} />
                  <span>{t(language, 'savedPostBtn')}</span>
                </button>
              </div>

              {commentsOpen && (
                <div className="ls-comments">
                  {post.comments.map((comment) => {
                    const cAuthor = userMap.get(comment.authorId) || currentUser;
                    return (
                      <div key={comment.id} className="ls-comment-item">
                        <Avatar user={cAuthor} size={30} />
                        <div className="ls-comment-bubble">
                          <div className="ls-comment-author">
                            <span>{cAuthor.fullName}</span>
                            {cAuthor.isVerified && <VerifiedCheck size={12} />}
                          </div>
                          <div className="ls-comment-text">{comment.text}</div>
                        </div>
                      </div>
                    );
                  })}

                  <form
                    className="ls-comment-form"
                    onSubmit={(e) => handleCommentSubmit(e, post.id)}
                  >
                    <Avatar user={currentUser} size={30} />
                    <label htmlFor={`saved-comment-${post.id}`} className="sr-only">
                      {t(language, 'writeComment')}
                    </label>
                    <input
                      id={`saved-comment-${post.id}`}
                      type="text"
                      className="ls-input"
                      placeholder={t(language, 'writeComment')}
                      value={commentDrafts[post.id] || ''}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                      }
                    />
                    <button
                      type="submit"
                      className="ls-icon-circle"
                      style={{ background: 'var(--ls-blue)', color: '#fff', flexShrink: 0 }}
                      aria-label={t(language, 'send')}
                    >
                      <Send size={15} />
                    </button>
                  </form>
                </div>
              )}
            </article>
          );
        })
      )}
      <FloatingEmojiLayer items={floatingEmojis} onDone={removeItem} />
    </section>
  );
}
