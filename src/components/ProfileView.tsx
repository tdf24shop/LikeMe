import { useRef, useState, type ChangeEvent, type FormEvent, type MouseEvent } from 'react';
import type { FriendRequest, Language, Post, RelationshipStatus, TabId, User } from '../types/litesms';
import { t } from '../utils/i18n';
import {
  formatRelativeTime,
  GENERATED_ASSETS,
  getFriendshipState,
  getMutualFriendsCount,
  getProfileCompleteness,
  isFollowingUser,
  isSuperAdmin,
  isUserBlocked,
  isValidSafeUrl,
} from '../utils/store';
import { Avatar } from './Avatar';
import {
  ArrowLeft,
  Award,
  Ban,
  Bell,
  Briefcase,
  Calendar,
  Camera,
  Copy,
  Eye,
  EyeOff,
  Globe,
  GraduationCap,
  Heart,
  Home,
  ImageIcon,
  Info,
  Languages,
  Link2,
  Lock,
  MapPin,
  Menu,
  MessageCircle,
  MessageSquare,
  Pencil,
  Plus,
  Send,
  Settings,
  Share2,
  Shield,
  SlidersHorizontal,
  Sparkles,
  ThumbsUp,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  UsersRound,
  VerifiedCheck,
} from './Icons';
import { FloatingEmojiLayer, useFloatingEmojis } from './FloatingEmojiLayer';
import { PhotoEditorModal } from './PhotoEditorModal';
import { ProfileEditModal, type ProfileUpdatePatch } from './ProfileEditModal';

interface ProfileViewProps {
  currentUser: User;
  profileUser: User;
  users: User[];
  posts: Post[];
  friendRequests: FriendRequest[];
  friendsCount: number;
  unreadNotificationsCount?: number;
  unreadMessagesCount?: number;
  communitiesCount?: number;
  storiesCount?: number;
  language: Language;
  nowMs?: number;
  onUpdateProfile: (patch: ProfileUpdatePatch) => void;
  onOpenCreatePost: () => void;
  onQuickPublishPost: (text: string) => void;
  onLikePost: (postId: string) => void;
  onCommentPost: (postId: string, text: string) => void;
  onSharePost: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onSendFriendRequest: (userId: string) => void;
  onAcceptFriend: (userId: string) => void;
  onRemoveFriend: (userId: string) => void;
  onToggleFollow: (userId: string) => void;
  onToggleBlock: (userId: string) => void;
  onOpenMessage: (userId: string) => void;
  onCopyProfileLink: (user: User) => void;
  onNavigateTab?: (tab: TabId) => void;
  onBackToMyProfile?: () => void;
  onNotify: (msg: string) => void;
}

function getRelationshipLabel(status: RelationshipStatus | undefined, lang: Language): string {
  switch (status) {
    case 'single':
      return t(lang, 'relSingle');
    case 'in_relationship':
      return t(lang, 'relInRelationship');
    case 'engaged':
      return t(lang, 'relEngaged');
    case 'married':
      return t(lang, 'relMarried');
    case 'complicated':
      return t(lang, 'relComplicated');
    default:
      return '';
  }
}

export function ProfileView({
  currentUser,
  profileUser,
  users,
  posts,
  friendRequests,
  friendsCount,
  unreadNotificationsCount = 0,
  unreadMessagesCount = 0,
  communitiesCount = 0,
  storiesCount = 0,
  language,
  nowMs,
  onUpdateProfile,
  onOpenCreatePost,
  onQuickPublishPost,
  onLikePost,
  onCommentPost,
  onSharePost,
  onDeletePost,
  onSendFriendRequest,
  onAcceptFriend,
  onRemoveFriend,
  onToggleFollow,
  onToggleBlock,
  onOpenMessage,
  onCopyProfileLink,
  onNavigateTab,
  onBackToMyProfile,
  onNotify,
}: ProfileViewProps) {
  const isSelf = profileUser.id === currentUser.id;
  const [publicPreview, setPublicPreview] = useState(false);
  const [subTab, setSubTab] = useState<'posts' | 'about'>('posts');
  const [showEditModal, setShowEditModal] = useState(false);
  const [editInitialTab, setEditInitialTab] = useState<'basic' | 'work' | 'details' | 'photos'>('basic');
  const [coverFailed, setCoverFailed] = useState(false);

  const [quickPostText, setQuickPostText] = useState('');
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});

  const [editorTarget, setEditorTarget] = useState<'avatar' | 'cover' | null>(null);
  const [editorSource, setEditorSource] = useState<string | null>(null);
  const [poppedPostId, setPoppedPostId] = useState<string | null>(null);
  const avatarFileRef = useRef<HTMLInputElement | null>(null);
  const coverFileRef = useRef<HTMLInputElement | null>(null);
  const { items: floatingEmojis, spawnBurst, removeItem } = useFloatingEmojis();

  function handleLikeClick(ev: MouseEvent<HTMLButtonElement>, postId: string, alreadyLiked: boolean) {
    if (!alreadyLiked) {
      const rect = ev.currentTarget.getBoundingClientRect();
      spawnBurst('👍', rect.left + rect.width / 2, rect.top, 4);
      spawnBurst('❤️', rect.left + rect.width / 2 + 10, rect.top - 4, 3);
      setPoppedPostId(postId);
      window.setTimeout(() => setPoppedPostId((cur) => (cur === postId ? null : cur)), 420);
    }
    onLikePost(postId);
  }

  const isPublicMode = !isSelf || publicPreview;
  const userMap = new Map(users.map((u) => [u.id, u]));
  const profilePosts = posts.filter((p) => p.authorId === profileUser.id);
  const coverSrc = profileUser.coverUrl || GENERATED_ASSETS.coverDhaka;
  const completeness = getProfileCompleteness(profileUser);
  const relLabel = getRelationshipLabel(profileUser.relationshipStatus, language);
  const slug = profileUser.username.toLowerCase().replace(/\s+/g, '.');

  const friendship = isSelf
    ? 'none'
    : getFriendshipState(friendRequests, currentUser.id, profileUser.id);
  const mutualCount = isSelf
    ? 0
    : getMutualFriendsCount(friendRequests, currentUser.id, profileUser.id);
  const following = isSelf ? false : isFollowingUser(currentUser, profileUser.id);
  const blocked = isSelf ? false : isUserBlocked(currentUser, profileUser.id);
  const canDeleteAny = isSuperAdmin(currentUser);
  const showLockedWall = profileUser.profileLocked && isPublicMode && !isSelf && friendship !== 'friends';

  function openEdit(targetTab: 'basic' | 'work' | 'details' | 'photos') {
    setEditInitialTab(targetTab);
    setShowEditModal(true);
  }

  function openPhotoPicker(target: 'avatar' | 'cover', file: File | undefined) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onNotify(t(language, 'errImageTooLarge'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result && isValidSafeUrl(result)) {
        setEditorTarget(target);
        setEditorSource(result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleAvatarInput(e: ChangeEvent<HTMLInputElement>) {
    openPhotoPicker('avatar', e.target.files?.[0]);
    e.target.value = '';
  }

  function handleCoverInput(e: ChangeEvent<HTMLInputElement>) {
    openPhotoPicker('cover', e.target.files?.[0]);
    e.target.value = '';
  }

  function handleQuickPostSubmit(e: FormEvent) {
    e.preventDefault();
    const text = quickPostText.trim();
    if (!text) {
      onNotify(t(language, 'errEmptyPost'));
      return;
    }
    onQuickPublishPost(text);
    setQuickPostText('');
  }

  function handleCommentSubmit(e: FormEvent, postId: string) {
    e.preventDefault();
    const draft = (commentDrafts[postId] || '').trim();
    if (!draft) return;
    onCommentPost(postId, draft);
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
    setOpenComments((prev) => ({ ...prev, [postId]: true }));
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {!isSelf && onBackToMyProfile && (
        <button
          type="button"
          className="ls-btn ls-btn-light ls-btn-sm"
          style={{ alignSelf: 'flex-start' }}
          onClick={onBackToMyProfile}
        >
          <ArrowLeft size={15} />
          <span>{t(language, 'backToMyProfile')}</span>
        </button>
      )}

      {isSelf && publicPreview && (
        <div className="ls-public-banner" role="status">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Eye size={16} />
            <span>{t(language, 'publicViewBanner')}</span>
          </div>
          <button
            type="button"
            className="ls-btn ls-btn-light ls-btn-sm"
            onClick={() => setPublicPreview(false)}
          >
            <EyeOff size={14} />
            <span>{t(language, 'exitPublicView')}</span>
          </button>
        </div>
      )}

      {isSelf && !publicPreview && (
        <>
          <input
            ref={avatarFileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            style={{ display: 'none' }}
            onChange={handleAvatarInput}
          />
          <input
            ref={coverFileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            style={{ display: 'none' }}
            onChange={handleCoverInput}
          />
        </>
      )}

      <section className="ls-card ls-profile-card">
        <div className="ls-cover">
          {!coverFailed && (
            <img
              src={coverSrc}
              alt={`${profileUser.fullName} cover`}
              referrerPolicy="no-referrer"
              onError={() => setCoverFailed(true)}
            />
          )}
          <div className="ls-cover-scrim" aria-hidden="true" />
          {!isPublicMode && (
            <div className="ls-cover-actions">
              <button
                type="button"
                className="ls-cover-btn"
                onClick={() => coverFileRef.current?.click()}
              >
                <Camera size={14} />
                <span>{t(language, 'changeCover')}</span>
              </button>
              <button
                type="button"
                className="ls-cover-btn"
                onClick={() => {
                  setEditorTarget('cover');
                  setEditorSource(coverSrc);
                }}
              >
                <SlidersHorizontal size={14} />
                <span>{t(language, 'autoAdjust')}</span>
              </button>
            </div>
          )}
        </div>

        <div className="ls-profile-body">
          <div className="ls-profile-avatar-row">
            <div className="ls-profile-avatar-frame" style={{ position: 'relative' }}>
              <Avatar user={profileUser} size={92} />
              {!isPublicMode && (
                <button
                  type="button"
                  className="ls-avatar-edit-btn"
                  aria-label={t(language, 'changeAvatar')}
                  title={t(language, 'changeAvatar')}
                  onClick={() => avatarFileRef.current?.click()}
                >
                  <Camera size={14} />
                </button>
              )}
            </div>

            <div className="ls-profile-header-actions">
              {!isPublicMode ? (
                <>
                  <button
                    type="button"
                    className="ls-btn ls-btn-blue ls-btn-sm"
                    onClick={() => openEdit('basic')}
                  >
                    <Pencil size={14} />
                    <span>{t(language, 'editProfile')}</span>
                  </button>
                  <button
                    type="button"
                    className="ls-btn ls-btn-light ls-btn-sm"
                    onClick={() => setPublicPreview(true)}
                  >
                    <Eye size={14} />
                    <span>{t(language, 'viewPublicProfile')}</span>
                  </button>
                  {onNavigateTab && (
                    <button
                      type="button"
                      className="ls-icon-circle ls-bell-btn"
                      style={{ width: 34, height: 34 }}
                      aria-label={t(language, 'tabNotifications')}
                      title={t(language, 'tabNotifications')}
                      onClick={() => onNavigateTab('notifications')}
                    >
                      <Bell size={16} />
                      {unreadNotificationsCount > 0 && (
                        <span className="ls-bell-badge tabular">{unreadNotificationsCount}</span>
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    className="ls-icon-circle"
                    style={{ width: 34, height: 34 }}
                    aria-label={t(language, 'menuTitle')}
                    title={t(language, 'menuTitle')}
                    onClick={() => {
                      const el = document.getElementById('profile-quick-table');
                      if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                      } else if (onNavigateTab) {
                        onNavigateTab('settings');
                      }
                    }}
                  >
                    <Menu size={17} />
                  </button>
                </>
              ) : isSelf ? (
                <>
                  <button
                    type="button"
                    className="ls-btn ls-btn-light ls-btn-sm"
                    onClick={() => onCopyProfileLink(profileUser)}
                  >
                    <Copy size={14} />
                    <span>{language === 'bn' ? 'লিংক কপি' : 'Copy link'}</span>
                  </button>
                  <button
                    type="button"
                    className="ls-btn ls-btn-blue ls-btn-sm"
                    onClick={() => setPublicPreview(false)}
                  >
                    <EyeOff size={14} />
                    <span>{t(language, 'exitPublicView')}</span>
                  </button>
                </>
              ) : (
                <>
                  {friendship === 'none' && !blocked && (
                    <button
                      type="button"
                      className="ls-btn ls-btn-blue ls-btn-sm"
                      onClick={() => onSendFriendRequest(profileUser.id)}
                    >
                      <UserPlus size={14} />
                      <span>{t(language, 'addFriend')}</span>
                    </button>
                  )}
                  {friendship === 'incoming' && (
                    <button
                      type="button"
                      className="ls-btn ls-btn-blue ls-btn-sm"
                      onClick={() => onAcceptFriend(profileUser.id)}
                    >
                      <UserCheck size={14} />
                      <span>{t(language, 'acceptRequest')}</span>
                    </button>
                  )}
                  {friendship === 'outgoing' && (
                    <button
                      type="button"
                      className="ls-btn ls-btn-light ls-btn-sm"
                      onClick={() => onRemoveFriend(profileUser.id)}
                    >
                      <UserMinus size={14} />
                      <span>{t(language, 'cancelRequest')}</span>
                    </button>
                  )}
                  {friendship === 'friends' && (
                    <button
                      type="button"
                      className="ls-btn ls-btn-light ls-btn-sm"
                      onClick={() => onRemoveFriend(profileUser.id)}
                    >
                      <UserMinus size={14} />
                      <span>{t(language, 'unfriend')}</span>
                    </button>
                  )}
                  {!blocked && (
                    <>
                      <button
                        type="button"
                        className={`ls-btn ls-btn-sm ${following ? 'ls-btn-light' : 'ls-btn-outline'}`}
                        onClick={() => onToggleFollow(profileUser.id)}
                      >
                        <span>{following ? t(language, 'followingBtn') : t(language, 'followBtn')}</span>
                      </button>
                      <button
                        type="button"
                        className="ls-btn ls-btn-light ls-btn-sm"
                        onClick={() => onOpenMessage(profileUser.id)}
                      >
                        <MessageCircle size={14} />
                        <span>{t(language, 'messageBtn')}</span>
                      </button>
                    </>
                  )}
                  {!isSuperAdmin(profileUser) && (
                    <button
                      type="button"
                      className="ls-btn ls-btn-outline ls-btn-sm"
                      onClick={() => onToggleBlock(profileUser.id)}
                    >
                      <Ban size={14} />
                      <span>{blocked ? t(language, 'unblockBtn') : t(language, 'blockBtn')}</span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>

          <h2 className="ls-profile-name">
            <span>{profileUser.fullName}</span>
            {profileUser.isVerified && <VerifiedCheck size={18} />}
          </h2>

          <div className="ls-meta-line" style={{ marginTop: 2, flexWrap: 'wrap' }}>
            <span>likeme.com/@{slug}</span>
            {profileUser.professionalMode && (
              <>
                <span aria-hidden="true">·</span>
                <span style={{ color: 'var(--ls-blue)', fontWeight: 600 }}>
                  {t(language, 'proModeBadge')}
                </span>
              </>
            )}
            {!isSelf && mutualCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  {mutualCount} {t(language, 'mutualFriendsCount')}
                </span>
              </>
            )}
          </div>

          {profileUser.bio && <p className="ls-profile-bio">{profileUser.bio}</p>}

          <div className="ls-profile-details">
            {profileUser.workplace && (
              <div className="ls-profile-detail-row">
                <Briefcase size={15} />
                <span>{profileUser.workplace}</span>
              </div>
            )}
            {profileUser.education && (
              <div className="ls-profile-detail-row">
                <GraduationCap size={15} />
                <span>{profileUser.education}</span>
              </div>
            )}
            <div className="ls-profile-detail-row">
              <MapPin size={15} />
              <span>{profileUser.location}</span>
            </div>
            <div className="ls-profile-detail-row">
              <Calendar size={15} />
              <span>
                {t(language, 'joinedLabel')}: {profileUser.joinedDate}
              </span>
            </div>
            {profileUser.profileLocked && (
              <div className="ls-profile-detail-row" style={{ color: 'var(--ls-blue)', fontWeight: 600 }}>
                <Lock size={15} />
                <span>{t(language, 'lockedNotice')}</span>
              </div>
            )}
          </div>

          <div className="ls-profile-stats tabular" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            <div>
              <div className="ls-profile-stat-val">
                {profileUser.followersCount.toLocaleString()}
              </div>
              <div className="ls-profile-stat-label">{t(language, 'followers')}</div>
            </div>
            <div>
              <div className="ls-profile-stat-val">{friendsCount}</div>
              <div className="ls-profile-stat-label">{t(language, 'friendsLabel')}</div>
            </div>
            <div>
              <div className="ls-profile-stat-val">
                {profileUser.followingCount.toLocaleString()}
              </div>
              <div className="ls-profile-stat-label">{t(language, 'following')}</div>
            </div>
            <div>
              <div className="ls-profile-stat-val">{profilePosts.length}</div>
              <div className="ls-profile-stat-label">{t(language, 'postsLabel')}</div>
            </div>
          </div>

          {/* Profile Sub-navigation: Posts | About */}
          <div className="ls-segmented ls-profile-subtabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'posts'}
              className={`ls-seg-btn ${subTab === 'posts' ? 'active' : ''}`}
              onClick={() => setSubTab('posts')}
            >
              {t(language, 'profileTabPosts')} ({profilePosts.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'about'}
              className={`ls-seg-btn ${subTab === 'about' ? 'active' : ''}`}
              onClick={() => setSubTab('about')}
            >
              {t(language, 'profileTabAbout')}
            </button>
          </div>
        </div>
      </section>

      {/* ==================== PROFILE QUICK ACTIONS & MENU TABLE ==================== */}
      {!isPublicMode && onNavigateTab && (
        <section
          id="profile-quick-table"
          className="ls-card ls-profile-table-card"
          aria-label={t(language, 'profileQuickTableTitle')}
        >
          <div className="ls-about-head" style={{ padding: '12px 14px 8px' }}>
            <div className="ls-about-title-wrap">
              <Menu size={17} color="#1877F2" />
              <h3>{t(language, 'profileQuickTableTitle')}</h3>
            </div>
            <span className="ls-completeness-pct tabular">{completeness.percent}%</span>
          </div>
          <div className="ls-table-scroll">
            <table className="ls-profile-table">
              <thead>
                <tr>
                  <th>{t(language, 'tableColFeature')}</th>
                  <th>{t(language, 'tableColStatus')}</th>
                  <th style={{ textAlign: 'right' }}>{t(language, 'tableColAction')}</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>
                    <span className="ls-tbl-feature">
                      <span className="ls-plus-icon-box amber" style={{ width: 30, height: 30, borderRadius: 8 }}>
                        <Bell size={15} />
                      </span>
                      <span>{t(language, 'tabNotifications')}</span>
                    </span>
                  </td>
                  <td>
                    {unreadNotificationsCount > 0 ? (
                      <span className="ls-tbl-badge red tabular">
                        {unreadNotificationsCount} {t(language, 'unreadLabel')}
                      </span>
                    ) : (
                      <span className="ls-tbl-badge green">{t(language, 'allCaughtUp')}</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="ls-btn ls-btn-light ls-btn-sm"
                      onClick={() => onNavigateTab('notifications')}
                    >
                      {t(language, 'openBtn')}
                    </button>
                  </td>
                </tr>
                <tr>
                  <td>
                    <span className="ls-tbl-feature">
                      <span className="ls-plus-icon-box blue" style={{ width: 30, height: 30, borderRadius: 8 }}>
                        <Plus size={15} />
                      </span>
                      <span>{t(language, 'postModalTitle')}</span>
                    </span>
                  </td>
                  <td>
                    <span className="ls-tbl-badge muted tabular">
                      {profilePosts.length} {t(language, 'postsLabel')}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="ls-btn ls-btn-blue ls-btn-sm"
                      onClick={onOpenCreatePost}
                    >
                      {t(language, 'openBtn')}
                    </button>
                  </td>
                </tr>
                <tr>
                  <td>
                    <span className="ls-tbl-feature">
                      <span className="ls-plus-icon-box blue" style={{ width: 30, height: 30, borderRadius: 8 }}>
                        <Home size={15} />
                      </span>
                      <span>{t(language, 'storiesTitle')} & {t(language, 'tabFeed')}</span>
                    </span>
                  </td>
                  <td>
                    <span className="ls-tbl-badge muted tabular">
                      {storiesCount} {t(language, 'storiesTitle')}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="ls-btn ls-btn-light ls-btn-sm"
                      onClick={() => onNavigateTab('feed')}
                    >
                      {t(language, 'openBtn')}
                    </button>
                  </td>
                </tr>
                <tr>
                  <td>
                    <span className="ls-tbl-feature">
                      <span className="ls-plus-icon-box green" style={{ width: 30, height: 30, borderRadius: 8 }}>
                        <UserPlus size={15} />
                      </span>
                      <span>{t(language, 'tabFriends')}</span>
                    </span>
                  </td>
                  <td>
                    <span className="ls-tbl-badge muted tabular">
                      {friendsCount} {t(language, 'friendsLabel')}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="ls-btn ls-btn-light ls-btn-sm"
                      onClick={() => onNavigateTab('friends')}
                    >
                      {t(language, 'openBtn')}
                    </button>
                  </td>
                </tr>
                <tr>
                  <td>
                    <span className="ls-tbl-feature">
                      <span className="ls-plus-icon-box blue" style={{ width: 30, height: 30, borderRadius: 8 }}>
                        <MessageCircle size={15} />
                      </span>
                      <span>{t(language, 'tabMessenger')}</span>
                    </span>
                  </td>
                  <td>
                    {unreadMessagesCount > 0 ? (
                      <span className="ls-tbl-badge red tabular">
                        {unreadMessagesCount} {t(language, 'unreadLabel')}
                      </span>
                    ) : (
                      <span className="ls-tbl-badge green">{t(language, 'allCaughtUp')}</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="ls-btn ls-btn-light ls-btn-sm"
                      onClick={() => onNavigateTab('messenger')}
                    >
                      {t(language, 'openBtn')}
                    </button>
                  </td>
                </tr>
                <tr>
                  <td>
                    <span className="ls-tbl-feature">
                      <span className="ls-plus-icon-box green" style={{ width: 30, height: 30, borderRadius: 8 }}>
                        <UsersRound size={15} />
                      </span>
                      <span>{t(language, 'tabGroups')}</span>
                    </span>
                  </td>
                  <td>
                    <span className="ls-tbl-badge muted tabular">
                      {communitiesCount > 0 ? `${communitiesCount} ${t(language, 'tabGroups')}` : t(language, 'plusGroupsDesc')}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="ls-btn ls-btn-light ls-btn-sm"
                      onClick={() => onNavigateTab('groups')}
                    >
                      {t(language, 'openBtn')}
                    </button>
                  </td>
                </tr>
                <tr>
                  <td>
                    <span className="ls-tbl-feature">
                      <span className="ls-plus-icon-box teal" style={{ width: 30, height: 30, borderRadius: 8 }}>
                        <MapPin size={15} />
                      </span>
                      <span>{t(language, 'tabMap')}</span>
                    </span>
                  </td>
                  <td>
                    <span className="ls-tbl-badge muted">{profileUser.location}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="ls-btn ls-btn-light ls-btn-sm"
                      onClick={() => onNavigateTab('map')}
                    >
                      {t(language, 'openBtn')}
                    </button>
                  </td>
                </tr>
                <tr>
                  <td>
                    <span className="ls-tbl-feature">
                      <span className="ls-plus-icon-box slate" style={{ width: 30, height: 30, borderRadius: 8 }}>
                        <Settings size={15} />
                      </span>
                      <span>{t(language, 'tabSettings')}</span>
                    </span>
                  </td>
                  <td>
                    <span className="ls-tbl-badge green">
                      {profileUser.profileLocked ? t(language, 'lockedNotice') : 'Public'}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      type="button"
                      className="ls-btn ls-btn-light ls-btn-sm"
                      onClick={() => onNavigateTab('settings')}
                    >
                      {t(language, 'openBtn')}
                    </button>
                  </td>
                </tr>
                {canDeleteAny && (
                  <tr>
                    <td>
                      <span className="ls-tbl-feature">
                        <span className="ls-plus-icon-box red" style={{ width: 30, height: 30, borderRadius: 8 }}>
                          <Shield size={15} />
                        </span>
                        <span>{t(language, 'adminBadgeBtn')}</span>
                      </span>
                    </td>
                    <td>
                      <span className="ls-tbl-badge red">Super Admin</span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="ls-btn ls-btn-red ls-btn-sm"
                        onClick={() => onNavigateTab('admin')}
                      >
                        {t(language, 'openBtn')}
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* ==================== ABOUT TAB (UPGRADED) ==================== */}
      {subTab === 'about' && (
        <div className="ls-about-grid">
          {!isPublicMode && (
            <section className="ls-card ls-about-card">
              <div className="ls-about-head">
                <div className="ls-about-title-wrap">
                  <Award size={17} color="#1877F2" />
                  <h3>{t(language, 'aboutCompleteness')}</h3>
                </div>
                <span className="ls-completeness-pct tabular">{completeness.percent}%</span>
              </div>
              <div className="ls-progress-track" aria-label={t(language, 'aboutCompleteness')}>
                <div
                  className="ls-progress-fill"
                  style={{ width: `${completeness.percent}%` }}
                />
              </div>
              <div className="ls-meta-line" style={{ marginTop: 8 }}>
                {completeness.completed} / {completeness.total}{' '}
                {language === 'bn' ? 'টি তথ্য সম্পূর্ণ' : 'sections completed'}
              </div>
            </section>
          )}

          <section className="ls-card ls-about-card">
            <div className="ls-about-head">
              <div className="ls-about-title-wrap">
                <Info size={17} color="#1877F2" />
                <h3>{t(language, 'aboutOverview')}</h3>
              </div>
              {!isPublicMode && (
                <button
                  type="button"
                  className="ls-btn ls-btn-light ls-btn-sm"
                  onClick={() => openEdit('basic')}
                >
                  <Pencil size={13} />
                  <span>{language === 'bn' ? 'সম্পাদনা' : 'Edit'}</span>
                </button>
              )}
            </div>
            <div className="ls-about-list">
              <div className="ls-about-item">
                <span className="ls-about-icon"><Globe size={16} /></span>
                <div>
                  <div className="ls-about-label">LikeMe.Com Handle</div>
                  <div className="ls-about-value">likeme.com/@{slug}</div>
                </div>
              </div>
              <div className="ls-about-item">
                <span className="ls-about-icon"><Calendar size={16} /></span>
                <div>
                  <div className="ls-about-label">{t(language, 'joinedLabel')}</div>
                  <div className="ls-about-value">{profileUser.joinedDate}</div>
                </div>
              </div>
              {profileUser.isVerified && (
                <div className="ls-about-item">
                  <span className="ls-about-icon"><VerifiedCheck size={16} /></span>
                  <div>
                    <div className="ls-about-label">{t(language, 'verifiedStatus')}</div>
                    <div className="ls-about-value">{t(language, 'verifiedYes')}</div>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="ls-card ls-about-card">
            <div className="ls-about-head">
              <div className="ls-about-title-wrap">
                <Briefcase size={17} color="#0E7490" />
                <h3>{t(language, 'aboutWorkEdu')}</h3>
              </div>
              {!isPublicMode && (
                <button
                  type="button"
                  className="ls-btn ls-btn-light ls-btn-sm"
                  onClick={() => openEdit('work')}
                >
                  <Pencil size={13} />
                  <span>{language === 'bn' ? 'সম্পাদনা' : 'Edit'}</span>
                </button>
              )}
            </div>
            <div className="ls-about-list">
              <div className="ls-about-item">
                <span className="ls-about-icon"><Briefcase size={16} /></span>
                <div>
                  <div className="ls-about-label">{t(language, 'aboutWorkplace')}</div>
                  <div className={`ls-about-value ${!profileUser.workplace ? 'muted' : ''}`}>
                    {profileUser.workplace || t(language, 'aboutEmptyField')}
                  </div>
                </div>
              </div>
              <div className="ls-about-item">
                <span className="ls-about-icon"><GraduationCap size={16} /></span>
                <div>
                  <div className="ls-about-label">{t(language, 'aboutEducation')}</div>
                  <div className={`ls-about-value ${!profileUser.education ? 'muted' : ''}`}>
                    {profileUser.education || t(language, 'aboutEmptyField')}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="ls-card ls-about-card">
            <div className="ls-about-head">
              <div className="ls-about-title-wrap">
                <Home size={17} color="#2E7D32" />
                <h3>{t(language, 'aboutPlaces')}</h3>
              </div>
              {!isPublicMode && (
                <button
                  type="button"
                  className="ls-btn ls-btn-light ls-btn-sm"
                  onClick={() => openEdit('work')}
                >
                  <Pencil size={13} />
                  <span>{language === 'bn' ? 'সম্পাদনা' : 'Edit'}</span>
                </button>
              )}
            </div>
            <div className="ls-about-list">
              <div className="ls-about-item">
                <span className="ls-about-icon"><MapPin size={16} /></span>
                <div>
                  <div className="ls-about-label">{t(language, 'aboutCurrentCity')}</div>
                  <div className="ls-about-value">{profileUser.location}</div>
                </div>
              </div>
              <div className="ls-about-item">
                <span className="ls-about-icon"><Home size={16} /></span>
                <div>
                  <div className="ls-about-label">{t(language, 'aboutHometown')}</div>
                  <div className={`ls-about-value ${!profileUser.hometown ? 'muted' : ''}`}>
                    {profileUser.hometown || t(language, 'aboutEmptyField')}
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="ls-card ls-about-card">
            <div className="ls-about-head">
              <div className="ls-about-title-wrap">
                <Heart size={17} color="#BE123C" />
                <h3>{t(language, 'aboutPersonal')}</h3>
              </div>
              {!isPublicMode && (
                <button
                  type="button"
                  className="ls-btn ls-btn-light ls-btn-sm"
                  onClick={() => openEdit('details')}
                >
                  <Pencil size={13} />
                  <span>{language === 'bn' ? 'সম্পাদনা' : 'Edit'}</span>
                </button>
              )}
            </div>
            <div className="ls-about-list">
              {!showLockedWall && (
                <div className="ls-about-item">
                  <span className="ls-about-icon"><Heart size={16} /></span>
                  <div>
                    <div className="ls-about-label">{t(language, 'aboutRelationship')}</div>
                    <div className={`ls-about-value ${!relLabel ? 'muted' : ''}`}>
                      {relLabel || t(language, 'aboutEmptyField')}
                    </div>
                  </div>
                </div>
              )}
              <div className="ls-about-item">
                <span className="ls-about-icon"><Languages size={16} /></span>
                <div>
                  <div className="ls-about-label">{t(language, 'aboutLanguages')}</div>
                  <div className={`ls-about-value ${!profileUser.languages ? 'muted' : ''}`}>
                    {profileUser.languages || t(language, 'aboutEmptyField')}
                  </div>
                </div>
              </div>
              <div className="ls-about-item">
                <span className="ls-about-icon"><Link2 size={16} /></span>
                <div>
                  <div className="ls-about-label">{t(language, 'aboutWebsite')}</div>
                  {profileUser.website && isValidSafeUrl(profileUser.website) ? (
                    <a
                      href={profileUser.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ls-about-link"
                    >
                      {profileUser.website}
                    </a>
                  ) : (
                    <div className="ls-about-value muted">{t(language, 'aboutEmptyField')}</div>
                  )}
                </div>
              </div>
              {!isPublicMode && profileUser.dob && (
                <div className="ls-about-item">
                  <span className="ls-about-icon"><Calendar size={16} /></span>
                  <div>
                    <div className="ls-about-label">{t(language, 'dobLabel')}</div>
                    <div className="ls-about-value">{profileUser.dob}</div>
                  </div>
                </div>
              )}
            </div>
          </section>

          <section className="ls-card ls-about-card">
            <div className="ls-about-head">
              <div className="ls-about-title-wrap">
                <Sparkles size={17} color="#D97706" />
                <h3>{t(language, 'aboutInterests')}</h3>
              </div>
              {!isPublicMode && (
                <button
                  type="button"
                  className="ls-btn ls-btn-light ls-btn-sm"
                  onClick={() => openEdit('details')}
                >
                  <Pencil size={13} />
                  <span>{language === 'bn' ? 'যোগ করুন' : 'Manage'}</span>
                </button>
              )}
            </div>
            {profileUser.interests && profileUser.interests.length > 0 ? (
              <div className="ls-interest-chips">
                {profileUser.interests.map((item) => (
                  <span key={item} className="ls-interest-chip">
                    {item}
                  </span>
                ))}
              </div>
            ) : (
              <div className="ls-meta-line">{t(language, 'aboutEmptyField')}</div>
            )}
          </section>

          {/* Structured Account Overview Table */}
          <section className="ls-card ls-about-card ls-about-table-span">
            <div className="ls-about-head">
              <div className="ls-about-title-wrap">
                <Info size={17} color="#1877F2" />
                <h3>{t(language, 'profileInfoTableTitle')}</h3>
              </div>
              {!isPublicMode && (
                <button
                  type="button"
                  className="ls-btn ls-btn-light ls-btn-sm"
                  onClick={() => openEdit('basic')}
                >
                  <Pencil size={13} />
                  <span>{language === 'bn' ? 'সম্পাদনা' : 'Edit'}</span>
                </button>
              )}
            </div>
            <div className="ls-table-scroll">
              <table className="ls-profile-table">
                <tbody>
                  <tr>
                    <td className="ls-tbl-key">LikeMe.Com Handle</td>
                    <td>likeme.com/@{slug}</td>
                  </tr>
                  <tr>
                    <td className="ls-tbl-key">{t(language, 'aboutWorkplace')}</td>
                    <td>{profileUser.workplace || t(language, 'aboutEmptyField')}</td>
                  </tr>
                  <tr>
                    <td className="ls-tbl-key">{t(language, 'aboutEducation')}</td>
                    <td>{profileUser.education || t(language, 'aboutEmptyField')}</td>
                  </tr>
                  <tr>
                    <td className="ls-tbl-key">{t(language, 'aboutCurrentCity')}</td>
                    <td>{profileUser.location}</td>
                  </tr>
                  <tr>
                    <td className="ls-tbl-key">{t(language, 'aboutHometown')}</td>
                    <td>{profileUser.hometown || t(language, 'aboutEmptyField')}</td>
                  </tr>
                  <tr>
                    <td className="ls-tbl-key">{t(language, 'aboutLanguages')}</td>
                    <td>{profileUser.languages || t(language, 'aboutEmptyField')}</td>
                  </tr>
                  <tr>
                    <td className="ls-tbl-key">{t(language, 'joinedLabel')}</td>
                    <td>{profileUser.joinedDate}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ==================== POSTS TAB ==================== */}
      {subTab === 'posts' && (
        <>
          {showLockedWall && (
            <section className="ls-card ls-empty" style={{ padding: '28px 18px' }}>
              <Lock size={28} color="#1877F2" style={{ marginBottom: 8 }} />
              <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--ls-ink)' }}>
                {t(language, 'lockedNotice')}
              </div>
              <p style={{ fontSize: 13, color: 'var(--ls-muted)', marginTop: 4 }}>
                {t(language, 'publicProfileLockedDesc')}
              </p>
            </section>
          )}

          {!isPublicMode && (
            <section className="ls-card ls-composer" aria-label={t(language, 'postModalTitle')}>
              <form className="ls-composer-row" onSubmit={handleQuickPostSubmit}>
                <Avatar user={currentUser} size={40} />
                <label htmlFor="profile-quick-post" className="sr-only">
                  {t(language, 'composerPlaceholder')}
                </label>
                <input
                  id="profile-quick-post"
                  type="text"
                  className="ls-input"
                  style={{ borderRadius: 22, background: 'var(--ls-bg)', minHeight: 42 }}
                  placeholder={t(language, 'composerPlaceholder')}
                  value={quickPostText}
                  onChange={(e) => setQuickPostText(e.target.value)}
                />
                <button
                  type="submit"
                  className="ls-btn ls-btn-blue ls-btn-sm"
                  style={{ flexShrink: 0 }}
                >
                  {t(language, 'postButton')}
                </button>
              </form>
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
          )}

          {!showLockedWall && (
            <>
              <div className="ls-section-bar">
                <h3 className="ls-card-title">
                  {isSelf ? t(language, 'myPosts') : `${profileUser.fullName} — ${t(language, 'profileTabPosts')}`}
                </h3>
                <span className="tabular" style={{ fontSize: 12, color: 'var(--ls-muted)' }}>
                  {profilePosts.length}
                </span>
              </div>

              {profilePosts.length === 0 ? (
                <div className="ls-card ls-empty">{t(language, 'noPosts')}</div>
              ) : (
                profilePosts.map((post) => {
                  const isLiked = post.likedBy.includes(currentUser.id);
                  const commentsOpen = Boolean(openComments[post.id]);
                  const showDelete = !publicPreview && (isSelf || canDeleteAny);
                  return (
                    <article key={post.id} className="ls-card ls-post">
                      <div className="ls-post-head">
                        <div className="ls-post-author">
                          <Avatar user={profileUser} size={40} />
                          <div style={{ minWidth: 0 }}>
                            <div className="ls-post-name">
                              <span>{profileUser.fullName}</span>
                              {profileUser.isVerified && <VerifiedCheck size={14} />}
                            </div>
                            <div className="ls-meta-line">
                              <span>{formatRelativeTime(post.createdAt, language, nowMs)}</span>
                              <span aria-hidden="true">·</span>
                              <span>{profileUser.location}</span>
                            </div>
                          </div>
                        </div>
                        {showDelete && (
                          <button
                            type="button"
                            className="ls-post-del-btn"
                            aria-label={t(language, 'deletePost')}
                            onClick={() => onDeletePost(post.id)}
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
                          {post.imageUrl && (
                            <div className="ls-post-media">
                              <img src={post.imageUrl} alt={post.text.slice(0, 60)} referrerPolicy="no-referrer" />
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

                      <div className="ls-post-actions">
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
                          onClick={() => onSharePost(post.id)}
                        >
                          <Share2 size={16} />
                          <span>{t(language, 'share')}</span>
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
                            <input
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
            </>
          )}
        </>
      )}

      {showEditModal && isSelf && (
        <ProfileEditModal
          user={currentUser}
          language={language}
          initialTab={editInitialTab}
          onSave={onUpdateProfile}
          onClose={() => setShowEditModal(false)}
          onNotify={onNotify}
        />
      )}

      {editorTarget && editorSource && isSelf && (
        <PhotoEditorModal
          sourceUrl={editorSource}
          aspect={editorTarget === 'avatar' ? 'square' : 'wide'}
          language={language}
          onCancel={() => {
            setEditorTarget(null);
            setEditorSource(null);
          }}
          onAutoAdjustNotify={() => onNotify(t(language, 'toastPhotoAdjusted'))}
          onApply={(editedUrl) => {
            if (editorTarget === 'avatar') {
              onUpdateProfile({ avatarUrl: editedUrl });
            } else {
              onUpdateProfile({ coverUrl: editedUrl });
              setCoverFailed(false);
            }
            setEditorTarget(null);
            setEditorSource(null);
          }}
        />
      )}
      <FloatingEmojiLayer items={floatingEmojis} onDone={removeItem} />
    </div>
  );
}
