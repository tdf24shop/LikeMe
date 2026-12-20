import { useState, type FormEvent, type MouseEvent } from 'react';
import type { Language, Post, Story, User } from '../types/litesms';
import { t } from '../utils/i18n';
import { canDeletePost, filterPosts, formatRelativeTime, isPostSaved } from '../utils/store';
import { Avatar } from './Avatar';
import {
  Bookmark,
  ImageIcon,
  MessageSquare,
  Search,
  Send,
  Share2,
  Sparkles,
  ThumbsUp,
  Trash2,
  VerifiedCheck,
} from './Icons';
import { FloatingEmojiLayer, useFloatingEmojis } from './FloatingEmojiLayer';
import { StoriesBar } from './StoriesBar';

interface FeedViewProps {
  currentUser: User;
  users: User[];
  posts: Post[];
  stories: Story[];
  language: Language;
  onOpenCreatePost: () => void;
  onLike: (postId: string) => void;
  onComment: (postId: string, text: string) => void;
  onShare: (postId: string) => void;
  onToggleSave: (postId: string) => void;
  onDelete: (postId: string) => void;
  onCreateStory: (text: string, imageUrl?: string, bgGradient?: string) => void;
  onMarkStoryViewed: (storyId: string) => void;
  onReactStory: (storyId: string, emoji: string) => void;
  onReplyStory: (authorId: string, storyText: string, replyText: string) => void;
  onDeleteStory: (storyId: string) => void;
  onNotify: (msg: string) => void;
}

export function FeedView({
  currentUser,
  users,
  posts,
  stories,
  language,
  onOpenCreatePost,
  onLike,
  onComment,
  onShare,
  onToggleSave,
  onDelete,
  onCreateStory,
  onMarkStoryViewed,
  onReactStory,
  onReplyStory,
  onDeleteStory,
  onNotify,
}: FeedViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});
  const [poppedPostId, setPoppedPostId] = useState<string | null>(null);
  const { items: floatingEmojis, spawnBurst, removeItem } = useFloatingEmojis();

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

  const userMap = new Map(users.map((u) => [u.id, u]));
  const visiblePosts = filterPosts(posts, users, searchQuery);

  function handleCommentSubmit(e: FormEvent, postId: string) {
    e.preventDefault();
    const draft = (commentDrafts[postId] || '').trim();
    if (!draft) return;
    onComment(postId, draft);
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    setOpenComments((prev) => ({ ...prev, [postId]: true }));
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {/* Stories Bar */}
      <StoriesBar
        currentUser={currentUser}
        users={users}
        stories={stories}
        language={language}
        onCreateStory={onCreateStory}
        onMarkViewed={onMarkStoryViewed}
        onReactStory={onReactStory}
        onReplyStory={onReplyStory}
        onDeleteStory={onDeleteStory}
        onNotify={onNotify}
      />

      {/* Status Composer */}
      <section className="ls-card ls-composer" aria-label={t(language, 'postModalTitle')}>
        <div className="ls-composer-row">
          <Avatar user={currentUser} size={40} />
          <button
            type="button"
            className="ls-composer-trigger"
            onClick={onOpenCreatePost}
          >
            {t(language, 'composerPlaceholder')}
          </button>
        </div>
        <div className="ls-composer-quick">
          <button type="button" className="ls-quick-btn" onClick={onOpenCreatePost}>
            <ImageIcon size={16} color="#42B72A" />
            <span>{language === 'bn' ? 'ছবি ও পোস্ট' : 'Photo & Post'}</span>
          </button>
          <button type="button" className="ls-quick-btn" onClick={onOpenCreatePost}>
            <Sparkles size={16} color="#1877F2" />
            <span>{language === 'bn' ? 'রঙিন স্ট্যাটাস' : 'Color Status'}</span>
          </button>
        </div>
      </section>

      {/* Search */}
      <div className="ls-search-wrap">
        <Search size={16} className="ls-search-icon" />
        <label htmlFor="feed-search" className="sr-only">
          {t(language, 'searchPostsPlaceholder')}
        </label>
        <input
          id="feed-search"
          type="search"
          className="ls-search-input"
          placeholder={t(language, 'searchPostsPlaceholder')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Feed Cards */}
      {visiblePosts.length === 0 ? (
        <div className="ls-card ls-empty">{t(language, 'noPosts')}</div>
      ) : (
        visiblePosts.map((post) => {
          const author = userMap.get(post.authorId) || currentUser;
          const isLiked = post.likedBy.includes(currentUser.id);
          const isSaved = isPostSaved(currentUser, post.id);
          const commentsOpen = Boolean(openComments[post.id]);
          const allowDelete = canDeletePost(currentUser, post);

          return (
            <article key={post.id} className="ls-card ls-post">
              <div className="ls-post-head">
                <div className="ls-post-author">
                  <Avatar user={author} size={42} />
                  <div style={{ minWidth: 0 }}>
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
                </div>

                {allowDelete && (
                  <button
                    type="button"
                    className="ls-post-del-btn"
                    aria-label={t(language, 'deletePost')}
                    title={t(language, 'deletePost')}
                    onClick={() => onDelete(post.id)}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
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
                  className={`ls-action-btn ${isSaved ? 'saved' : ''}`}
                  aria-pressed={isSaved}
                  onClick={() => onToggleSave(post.id)}
                >
                  <Bookmark
                    size={16}
                    strokeWidth={isSaved ? 2.3 : 2}
                    fill={isSaved ? 'currentColor' : 'none'}
                  />
                  <span>{isSaved ? t(language, 'savedPostBtn') : t(language, 'savePostBtn')}</span>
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
                    <label htmlFor={`comment-${post.id}`} className="sr-only">
                      {t(language, 'writeComment')}
                    </label>
                    <input
                      id={`comment-${post.id}`}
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
    </div>
  );
}
