import { useEffect, useMemo, useRef, useState } from 'react';
import { AdminPanelView } from './components/AdminPanelView';
import { AuthScreen } from './components/AuthScreen';
import { Avatar } from './components/Avatar';
import { CallModal } from './components/CallModal';
import { CreatePostModal } from './components/CreatePostModal';
import { FeedView } from './components/FeedView';
import { FriendsView } from './components/FriendsView';
import { GroupsPagesView } from './components/GroupsPagesView';
import { HeaderNav } from './components/HeaderNav';
import {
  Bell,
  Bookmark,
  Home,
  MapPin,
  MessageCircle,
  Plus,
  Settings,
  Shield,
  UserIcon,
  UserPlus,
  Users,
  VerifiedCheck,
  X,
  GroupsPagesIcon,
} from './components/Icons';
import { LocationMapView } from './components/LocationMapView';
import { MessengerView } from './components/MessengerView';
import { NotificationsView } from './components/NotificationsView';
import { ProfileView } from './components/ProfileView';
import type { ProfileUpdatePatch } from './components/ProfileEditModal';
import { SavedView } from './components/SavedView';
import { SettingsView } from './components/SettingsView';
import type {
  AppData,
  AppNotification,
  CallType,
  CommunityKind,
  FollowSetting,
  Language,
  LocationData,
  RegistrationInput,
  TabId,
  User,
  UserPreferences,
} from './types/litesms';
import { t } from './utils/i18n';
import {
  addCommunityPost,
  addPost,
  addPostComment,
  addSavedLocation,
  addStory,
  attemptLogin,
  changeUserPassword,
  claimUserPassword,
  clearAllNotificationsForUser,
  clearSavedPosts,
  createCommunity,
  deleteCommunityById,
  deleteCommunityPostById,
  deleteNotificationById,
  deletePostById,
  deleteSavedLocationById,
  deleteStoryById,
  formatRelativeTime,
  getFriendsIds,
  getFriendshipState,
  getSavedPosts,
  getUnreadNotificationsCount,
  getUserPreferences,
  incrementPostShare,
  isFollowingUser,
  isPostSaved,
  isSuperAdmin,
  isUserBlocked,
  loadAppData,
  logCallEvent,
  markAllNotificationsRead,
  markConversationRead,
  markNotificationRead,
  markStoryViewed,
  playNotificationChime,
  pushNotification,
  reactToStory,
  registerNewUser,
  removeFriendOrRequest,
  respondFriendRequest,
  safeTriggerBrowserNotification,
  saveAppData,
  sendChatMessage,
  sendFriendRequest,
  sendLocationMessage,
  sendPhotoMessage,
  sendVoiceMessage,
  setFollowSetting,
  STORAGE_KEY,
  toggleBlockUser,
  toggleCommunityMembership,
  toggleCommunityPostLike,
  toggleFollowUser,
  togglePostLike,
  toggleSavePost,
  toggleUserBanned,
  toggleUserVerified,
  updateUserPreferences,
  updateUserProfile,
} from './utils/store';
import { createCallSignaling } from './utils/webrtc';

interface ActiveCallState {
  peer: User;
  type: CallType;
  mode: 'outgoing' | 'incoming';
  incomingCallId?: string;
  incomingOffer?: RTCSessionDescriptionInit;
}

export default function App() {
  const [data, setData] = useState<AppData>(() => loadAppData());
  const [activeTab, setActiveTab] = useState<TabId>('feed');
  const [chatPeerId, setChatPeerId] = useState<string | null>(null);
  const [viewedProfileUserId, setViewedProfileUserId] = useState<string | null>(null);
  const [showCreatePost, setShowCreatePost] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState(false);
  const [activeCall, setActiveCall] = useState<ActiveCallState | null>(null);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const toastTimer = useRef<number | null>(null);
  const prevUnreadNotifRef = useRef<number>(0);

  const signaling = useMemo(() => createCallSignaling(), []);
  useEffect(() => {
    return () => {
      signaling.destroy();
    };
  }, [signaling]);

  const lang: Language = data.language;
  const currentUser = data.users.find((u) => u.id === data.currentUserId) || null;
  const adminAccess = isSuperAdmin(currentUser);

  // Live ticking clock so relative timestamps stay accurate in real time
  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 10000);
    return () => window.clearInterval(timer);
  }, []);

  // Persist changes and warn cleanly if browser storage fills up
  useEffect(() => {
    const ok = saveAppData(data);
    if (!ok) {
      notify(t(data.language, 'errStorageFull'));
    }
  }, [data]);

  // Real-time cross-tab synchronization for messages, notifications, posts & friend requests
  useEffect(() => {
    function onStorage(ev: StorageEvent) {
      if (ev.key !== STORAGE_KEY || !ev.newValue) return;
      const synced = loadAppData();
      setData((prev) => ({
        ...synced,
        currentUserId: prev.currentUserId,
        language: prev.language,
      }));
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  // Trigger safe chime + browser desktop notification only when a NEW unread notification arrives after mount
  const notifInitializedRef = useRef(false);
  useEffect(() => {
    if (!currentUser) {
      prevUnreadNotifRef.current = 0;
      notifInitializedRef.current = false;
      return;
    }
    const mineUnread = data.notifications.filter((n) => n.recipientId === currentUser.id && !n.read);
    if (!notifInitializedRef.current) {
      prevUnreadNotifRef.current = mineUnread.length;
      notifInitializedRef.current = true;
      return;
    }
    if (mineUnread.length > prevUnreadNotifRef.current && mineUnread.length > 0) {
      const latest = mineUnread[0];
      const actor = data.users.find((u) => u.id === latest.actorId);
      const prefs = getUserPreferences(currentUser);
      playNotificationChime(prefs.soundEnabled);
      if (actor) {
        safeTriggerBrowserNotification(
          'LikeMe.Com',
          `${actor.fullName} ${latest.text}`,
          prefs.notifyLikes || prefs.notifyMessages || prefs.notifyFriends,
        );
      }
    }
    prevUnreadNotifRef.current = mineUnread.length;
  }, [data.notifications, data.users, currentUser]);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    if (activeTab === 'admin' && !adminAccess) {
      setActiveTab('feed');
    }
  }, [activeTab, adminAccess]);

  // Listen for Google Maps Demo Key quota/auth failure event (Case A)
  useEffect(() => {
    const onQuotaExceeded = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Listen for incoming cross-tab WebRTC call invitations
  useEffect(() => {
    if (!currentUser) return;
    const unsub = signaling.subscribe((sig) => {
      if (sig.type !== 'call-invite' || sig.toUserId !== currentUser.id) return;
      const caller = data.users.find((u) => u.id === sig.fromUserId && !u.isBanned);
      if (!caller) return;
      setActiveCall((prev) =>
        prev
          ? prev
          : {
              peer: caller,
              type: sig.callType,
              mode: 'incoming',
              incomingCallId: sig.callId,
              incomingOffer: sig.sdp,
            },
      );
    });
    return () => unsub();
  }, [signaling, currentUser, data.users]);

  function notify(message: string) {
    setToast(message);
    if (toastTimer.current) {
      window.clearTimeout(toastTimer.current);
    }
    toastTimer.current = window.setTimeout(() => setToast(null), 2600);
  }

  function handleChangeLanguage(nextLang: Language) {
    setData((prev) => ({ ...prev, language: nextLang }));
  }

  function handleLogin(identifier: string, password: string) {
    const result = attemptLogin(data, identifier, password);
    if (result.ok) {
      setData((prev) => ({ ...prev, currentUserId: result.user.id }));
      setActiveTab('feed');
      return { ok: true };
    }
    if (result.reason === 'needs_claim' && result.user) {
      return { ok: false, needsClaimUser: result.user };
    }
    if (result.reason === 'banned') {
      return { ok: false, errorText: t(lang, 'errAccountBanned') };
    }
    if (result.reason === 'empty') {
      return { ok: false, errorText: t(lang, 'errRequiredFields') };
    }
    return { ok: false, errorText: t(lang, 'errInvalidLogin') };
  }

  function handleClaimPassword(userId: string, password: string) {
    setData((prev) => claimUserPassword(prev, userId, password));
    setActiveTab('feed');
  }

  function handleRegister(input: RegistrationInput) {
    const res = registerNewUser(data, input);
    if (!res.ok) {
      return { ok: false, errorText: t(lang, res.errorKey) };
    }
    setData(res.data);
    setActiveTab('feed');
    return { ok: true };
  }

  function handleLogout() {
    setActiveCall(null);
    setData((prev) => ({ ...prev, currentUserId: null }));
    setActiveTab('feed');
    setChatPeerId(null);
    setViewedProfileUserId(null);
  }

  function handlePublishPost(
    text: string,
    imageUrl?: string,
    bgGradient?: string,
    location?: LocationData,
  ) {
    if (!currentUser) return;
    setData((prev) => addPost(prev, currentUser.id, text, imageUrl, bgGradient, location));
    if (activeTab !== 'profile') {
      setActiveTab('feed');
    }
    notify(t(lang, 'toastPostPublished'));
  }

  function handleToggleSavePost(postId: string) {
    if (!currentUser) return;
    const wasSaved = isPostSaved(currentUser, postId);
    setData((prev) => toggleSavePost(prev, currentUser.id, postId));
    notify(t(lang, wasSaved ? 'toastUnsaved' : 'toastSaved'));
  }

  function handleClearSavedPosts() {
    if (!currentUser) return;
    setData((prev) => clearSavedPosts(prev, currentUser.id));
    notify(t(lang, 'toastSavedCleared'));
  }

  function handleLike(postId: string) {
    if (!currentUser) return;
    setData((prev) => {
      const target = prev.posts.find((p) => p.id === postId);
      const alreadyLiked = target?.likedBy.includes(currentUser.id);
      let next = togglePostLike(prev, postId, currentUser.id);
      if (target && !alreadyLiked) {
        next = pushNotification(next, {
          recipientId: target.authorId,
          actorId: currentUser.id,
          type: 'like',
          text: prev.language === 'bn' ? 'আপনার পোস্টে লাইক দিয়েছেন।' : 'liked your post.',
          targetTab: 'feed',
          targetId: postId,
        });
      }
      return next;
    });
  }

  function handleComment(postId: string, text: string) {
    if (!currentUser) return;
    setData((prev) => {
      const target = prev.posts.find((p) => p.id === postId);
      let next = addPostComment(prev, postId, currentUser.id, text);
      if (target) {
        next = pushNotification(next, {
          recipientId: target.authorId,
          actorId: currentUser.id,
          type: 'comment',
          text: prev.language === 'bn' ? 'আপনার পোস্টে মন্তব্য করেছেন।' : 'commented on your post.',
          targetTab: 'feed',
          targetId: postId,
        });
      }
      return next;
    });
  }

  function handleShare(postId: string) {
    if (!currentUser) return;
    setData((prev) => {
      const target = prev.posts.find((p) => p.id === postId);
      let next = incrementPostShare(prev, postId);
      if (target) {
        next = pushNotification(next, {
          recipientId: target.authorId,
          actorId: currentUser.id,
          type: 'share',
          text: prev.language === 'bn' ? 'আপনার পোস্ট শেয়ার করেছেন।' : 'shared your post.',
          targetTab: 'feed',
          targetId: postId,
        });
      }
      return next;
    });
    notify(t(lang, 'toastShared'));
  }

  function handleDeletePost(postId: string) {
    if (!currentUser) return;
    setData((prev) => deletePostById(prev, postId, currentUser));
    notify(t(lang, 'toastPostDeleted'));
  }

  // Stories handlers
  function handleCreateStory(text: string, imageUrl?: string, bgGradient?: string) {
    if (!currentUser) return;
    setData((prev) => addStory(prev, currentUser.id, text, imageUrl, bgGradient));
    notify(t(lang, 'toastStoryPublished'));
  }

  function handleMarkStoryViewed(storyId: string) {
    if (!currentUser) return;
    setData((prev) => markStoryViewed(prev, storyId, currentUser.id));
  }

  function handleReactStory(storyId: string, emoji: string) {
    if (!currentUser) return;
    setData((prev) => {
      const target = prev.stories.find((s) => s.id === storyId);
      let next = reactToStory(prev, storyId, currentUser.id, emoji);
      if (target) {
        next = pushNotification(next, {
          recipientId: target.authorId,
          actorId: currentUser.id,
          type: 'story_react',
          text:
            prev.language === 'bn'
              ? `আপনার স্টোরিতে ${emoji} রিয়্যাক্ট দিয়েছেন।`
              : `reacted ${emoji} to your story.`,
          targetTab: 'feed',
          targetId: storyId,
        });
      }
      return next;
    });
  }

  function handleReplyStory(authorId: string, storyText: string, replyText: string) {
    if (!currentUser) return;
    const prefix = storyText.trim() ? `[Story: "${storyText.slice(0, 32)}"] ` : '[Story] ';
    setData((prev) => {
      let next = sendChatMessage(prev, currentUser.id, authorId, `${prefix}${replyText.trim()}`);
      next = pushNotification(next, {
        recipientId: authorId,
        actorId: currentUser.id,
        type: 'message',
        text:
          prev.language === 'bn'
            ? 'আপনার স্টোরিতে উত্তর পাঠিয়েছেন।'
            : 'replied to your story.',
        targetTab: 'messenger',
      });
      return next;
    });
    notify(t(lang, 'toastStoryReplied'));
  }

  function handleDeleteStory(storyId: string) {
    if (!currentUser) return;
    setData((prev) => deleteStoryById(prev, storyId, currentUser));
    notify(t(lang, 'toastStoryDeleted'));
  }

  // Friends handlers
  function handleSendFriendRequest(targetId: string) {
    if (!currentUser) return;
    const target = data.users.find((u) => u.id === targetId);
    if (target && getUserPreferences(target).whoCanFriend === 'nobody') {
      notify(t(lang, 'errFriendRestricted'));
      return;
    }
    setData((prev) => {
      let next = sendFriendRequest(prev, currentUser.id, targetId);
      next = pushNotification(next, {
        recipientId: targetId,
        actorId: currentUser.id,
        type: 'friend_request',
        text:
          prev.language === 'bn'
            ? 'আপনাকে বন্ধুত্বের অনুরোধ পাঠিয়েছেন।'
            : 'sent you a friend request.',
        targetTab: 'friends',
      });
      return next;
    });
    notify(t(lang, 'toastFriendSent'));
  }

  function handleAcceptFriend(fromId: string) {
    if (!currentUser) return;
    setData((prev) => {
      let next = respondFriendRequest(prev, currentUser.id, fromId, 'accept');
      next = pushNotification(next, {
        recipientId: fromId,
        actorId: currentUser.id,
        type: 'friend_accept',
        text:
          prev.language === 'bn'
            ? 'আপনার বন্ধুত্বের অনুরোধ গ্রহণ করেছেন।'
            : 'accepted your friend request.',
        targetTab: 'friends',
      });
      return next;
    });
    notify(t(lang, 'toastFriendAccepted'));
  }

  function handleDeclineFriend(fromId: string) {
    if (!currentUser) return;
    setData((prev) => respondFriendRequest(prev, currentUser.id, fromId, 'decline'));
  }

  function handleRemoveFriend(otherId: string) {
    if (!currentUser) return;
    setData((prev) => removeFriendOrRequest(prev, currentUser.id, otherId));
    notify(t(lang, 'toastFriendRemoved'));
  }

  function handleToggleFollow(targetId: string) {
    if (!currentUser) return;
    const wasFollowing = isFollowingUser(currentUser, targetId);
    setData((prev) => toggleFollowUser(prev, currentUser.id, targetId));
    notify(wasFollowing ? t(lang, 'toastUnfollowed') : t(lang, 'toastFollowed'));
  }

  function handleToggleBlock(targetId: string) {
    if (!currentUser) return;
    const wasBlocked = isUserBlocked(currentUser, targetId);
    setData((prev) => toggleBlockUser(prev, currentUser.id, targetId));
    notify(wasBlocked ? t(lang, 'toastUnblocked') : t(lang, 'toastBlocked'));
  }

  function handleViewProfile(userId: string) {
    setViewedProfileUserId(userId === currentUser?.id ? null : userId);
    setActiveTab('profile');
  }

  // Groups & Pages handlers
  function handleCreateCommunity(input: {
    kind: CommunityKind;
    name: string;
    category: string;
    description: string;
    coverColor: string;
  }) {
    if (!currentUser) return;
    setData((prev) => createCommunity(prev, currentUser.id, input));
    notify(t(lang, 'toastCommunityCreated'));
  }

  function handleToggleJoinCommunity(communityId: string) {
    if (!currentUser) return;
    setData((prev) => {
      const target = prev.communities.find((c) => c.id === communityId);
      const joining = target ? !target.memberIds.includes(currentUser.id) : false;
      let next = toggleCommunityMembership(prev, communityId, currentUser.id);
      if (target && joining) {
        next = pushNotification(next, {
          recipientId: target.ownerId,
          actorId: currentUser.id,
          type: 'group_join',
          text:
            prev.language === 'bn'
              ? `"${target.name}"-এ যুক্ত হয়েছেন।`
              : `joined "${target.name}".`,
          targetTab: 'groups',
          targetId: communityId,
        });
      }
      return next;
    });
  }

  function handleAddCommunityPost(communityId: string, text: string) {
    if (!currentUser) return;
    setData((prev) => {
      const target = prev.communities.find((c) => c.id === communityId);
      let next = addCommunityPost(prev, communityId, currentUser.id, text);
      if (target) {
        next = pushNotification(next, {
          recipientId: target.ownerId,
          actorId: currentUser.id,
          type: 'group_post',
          text:
            prev.language === 'bn'
              ? `"${target.name}"-এ নতুন পোস্ট করেছেন।`
              : `posted in "${target.name}".`,
          targetTab: 'groups',
          targetId: communityId,
        });
      }
      return next;
    });
  }

  function handleToggleCommunityPostLike(communityId: string, postId: string) {
    if (!currentUser) return;
    setData((prev) => toggleCommunityPostLike(prev, communityId, postId, currentUser.id));
  }

  function handleDeleteCommunity(communityId: string) {
    if (!currentUser) return;
    setData((prev) => deleteCommunityById(prev, communityId, currentUser));
    notify(t(lang, 'toastCommunityDeleted'));
  }

  function handleDeleteCommunityPost(communityId: string, postId: string) {
    if (!currentUser) return;
    setData((prev) => deleteCommunityPostById(prev, communityId, postId, currentUser));
    notify(t(lang, 'toastPostDeleted'));
  }

  // Messenger & Real Call handlers
  function handleOpenMessage(peerId: string) {
    if (!currentUser) return;
    setChatPeerId(peerId);
    setData((prev) => markConversationRead(prev, currentUser.id, peerId));
    setActiveTab('messenger');
  }

  function handleSendMessage(peerId: string, text: string) {
    if (!currentUser) return;
    setData((prev) => {
      let next = sendChatMessage(prev, currentUser.id, peerId, text);
      next = pushNotification(next, {
        recipientId: peerId,
        actorId: currentUser.id,
        type: 'message',
        text: prev.language === 'bn' ? 'আপনাকে একটি মেসেজ পাঠিয়েছেন।' : 'sent you a message.',
        targetTab: 'messenger',
      });
      return next;
    });
  }

  function handleSendVoice(peerId: string, audioUrl: string, durationSec: number) {
    if (!currentUser) return;
    setData((prev) => {
      let next = sendVoiceMessage(prev, currentUser.id, peerId, audioUrl, durationSec);
      next = pushNotification(next, {
        recipientId: peerId,
        actorId: currentUser.id,
        type: 'message',
        text: prev.language === 'bn' ? 'আপনাকে একটি ভয়েস মেসেজ পাঠিয়েছেন।' : 'sent you a voice message.',
        targetTab: 'messenger',
      });
      return next;
    });
  }

  function handleSendPhoto(peerId: string, imageUrl: string, caption: string) {
    if (!currentUser) return;
    setData((prev) => {
      let next = sendPhotoMessage(prev, currentUser.id, peerId, imageUrl, caption);
      next = pushNotification(next, {
        recipientId: peerId,
        actorId: currentUser.id,
        type: 'message',
        text: prev.language === 'bn' ? 'আপনাকে একটি ছবি পাঠিয়েছেন।' : 'sent you a photo.',
        targetTab: 'messenger',
      });
      return next;
    });
  }

  function handleSendLocation(peerId: string, loc: LocationData) {
    if (!currentUser) return;
    setData((prev) => {
      let next = sendLocationMessage(prev, currentUser.id, peerId, loc);
      next = pushNotification(next, {
        recipientId: peerId,
        actorId: currentUser.id,
        type: 'message',
        text: prev.language === 'bn' ? 'আপনার সাথে অবস্থান শেয়ার করেছেন।' : 'shared a location with you.',
        targetTab: 'messenger',
      });
      return next;
    });
  }

  function handleLogCall(peerId: string, callType: CallType, durationSec: number) {
    if (!currentUser) return;
    setData((prev) => {
      let next = logCallEvent(prev, currentUser.id, peerId, callType, durationSec);
      next = pushNotification(next, {
        recipientId: peerId,
        actorId: currentUser.id,
        type: 'call',
        text:
          prev.language === 'bn'
            ? callType === 'video'
              ? 'ভিডিও কল করেছেন।'
              : 'ভয়েস কল করেছেন।'
            : callType === 'video'
              ? 'called you on video.'
              : 'called you.',
        targetTab: 'messenger',
      });
      return next;
    });
    notify(t(lang, 'toastCallEnded'));
  }

  function handleOpenThread(peerId: string) {
    if (!currentUser) return;
    setData((prev) => markConversationRead(prev, currentUser.id, peerId));
  }

  // Notifications handlers
  function handleMarkNotifRead(notifId: string) {
    if (!currentUser) return;
    setData((prev) => markNotificationRead(prev, notifId, currentUser.id));
  }

  function handleMarkAllNotifsRead() {
    if (!currentUser) return;
    setData((prev) => markAllNotificationsRead(prev, currentUser.id));
    notify(t(lang, 'toastAllRead'));
  }

  function handleDeleteNotif(notifId: string) {
    if (!currentUser) return;
    setData((prev) => deleteNotificationById(prev, notifId, currentUser.id));
  }

  function handleClearAllNotifs() {
    if (!currentUser) return;
    setData((prev) => clearAllNotificationsForUser(prev, currentUser.id));
    notify(t(lang, 'toastNotifsCleared'));
  }

  function handleOpenNotification(notif: AppNotification) {
    if (notif.targetTab === 'messenger' && notif.actorId) {
      handleOpenMessage(notif.actorId);
      return;
    }
    setActiveTab(notif.targetTab);
  }

  // Location Map handlers
  function handleSavePin(loc: LocationData) {
    if (!currentUser) return;
    setData((prev) => addSavedLocation(prev, currentUser.id, loc));
  }

  function handleDeletePin(pinId: string) {
    if (!currentUser) return;
    setData((prev) => deleteSavedLocationById(prev, pinId, currentUser));
  }

  function handleSharePinToMessenger(peerId: string, loc: LocationData) {
    handleSendLocation(peerId, loc);
    setChatPeerId(peerId);
    setActiveTab('messenger');
    notify(t(lang, 'toastLocationSent'));
  }

  function handleSharePinToFeed(loc: LocationData) {
    const coord = `${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)}`;
    const link = `https://www.google.com/maps/search/?api=1&query=${loc.lat.toFixed(6)},${loc.lng.toFixed(6)}`;
    const text = loc.label
      ? `📍 ${loc.label} (${coord})\n${link}`
      : `📍 ${coord}\n${link}`;
    handlePublishPost(text, undefined, undefined, loc);
  }

  // Profile & Settings handlers
  function handleUpdateProfile(patch: ProfileUpdatePatch) {
    if (!currentUser) return;
    setData((prev) => updateUserProfile(prev, currentUser.id, patch));
    notify(t(lang, 'toastProfileUpdated'));
  }

  function handleFollowSetting(setting: FollowSetting) {
    if (!currentUser) return;
    setData((prev) => setFollowSetting(prev, currentUser.id, setting));
  }

  function handleUpdatePreferences(patch: Partial<UserPreferences>) {
    if (!currentUser) return;
    setData((prev) => updateUserPreferences(prev, currentUser.id, patch));
  }

  function handleChangePassword(currentPassword: string, newPassword: string) {
    if (!currentUser) return { ok: false, errorText: t(lang, 'errWrongCurrentPassword') };
    const res = changeUserPassword(data, currentUser.id, currentPassword, newPassword);
    if (!res.ok) {
      return { ok: false, errorText: t(lang, res.errorKey) };
    }
    setData(res.data);
    notify(t(lang, 'toastPasswordUpdated'));
    return { ok: true };
  }

  function handleDownloadMyData() {
    if (!currentUser) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      profile: {
        ...currentUser,
        passwordHash: undefined,
      },
      posts: data.posts.filter((p) => p.authorId === currentUser.id),
      stories: data.stories.filter((s) => s.authorId === currentUser.id),
      communities: data.communities.filter((c) => c.ownerId === currentUser.id),
      savedLocations: data.savedLocations.filter((l) => l.ownerId === currentUser.id),
      friendsCount: getFriendsIds(data.friendRequests, currentUser.id).length,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `likeme-com-backup-${currentUser.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify(t(lang, 'toastDataExported'));
  }

  // Admin handlers (Zilani Ahamed only)
  function handleToggleVerify(userId: string) {
    if (!currentUser || !adminAccess) return;
    const target = data.users.find((u) => u.id === userId);
    setData((prev) => toggleUserVerified(prev, userId, currentUser));
    if (target) {
      notify(target.isVerified ? t(lang, 'toastVerifiedOff') : t(lang, 'toastVerifiedOn'));
    }
  }

  function handleToggleBan(userId: string) {
    if (!currentUser || !adminAccess) return;
    const target = data.users.find((u) => u.id === userId);
    if (!target || isSuperAdmin(target)) return;
    setData((prev) => toggleUserBanned(prev, userId, currentUser));
    notify(target.isBanned ? t(lang, 'toastUnbanned') : t(lang, 'toastBanned'));
  }

  function handleCopyProfileLink(targetUser?: User) {
    const user = targetUser || currentUser;
    if (!user) return;
    const slug = user.username.toLowerCase().replace(/\s+/g, '.');
    const link = `${window.location.origin}/?user=${encodeURIComponent(slug)}`;
    navigator.clipboard?.writeText(link).catch(() => {
      // Clipboard API may be restricted in sandboxed frames
    });
    notify(t(lang, 'toastLinkCopied'));
  }

  const unreadCount = currentUser
    ? data.messages.filter((m) => m.receiverId === currentUser.id && !m.read).length
    : 0;

  const unreadNotificationsCount = currentUser
    ? getUnreadNotificationsCount(data.notifications, currentUser.id)
    : 0;

  const pendingFriendsCount = currentUser
    ? data.friendRequests.filter((r) => r.toUserId === currentUser.id && r.status === 'pending')
        .length
    : 0;

  const otherActiveUsers = currentUser
    ? data.users.filter((u) => u.id !== currentUser.id && !u.isBanned)
    : [];

  const rightSuggestions = currentUser
    ? otherActiveUsers.filter(
        (u) => getFriendshipState(data.friendRequests, currentUser.id, u.id) === 'none',
      )
    : [];

  const myFriendsCount = currentUser
    ? getFriendsIds(data.friendRequests, currentUser.id).length
    : 0;

  const myPostsCount = currentUser
    ? data.posts.filter((p) => p.authorId === currentUser.id).length
    : 0;
  const savedPostsCount = currentUser ? getSavedPosts(data, currentUser).length : 0;

  const recentNotifications = currentUser
    ? data.notifications
        .filter((n) => n.recipientId === currentUser.id && data.users.some((u) => u.id === n.actorId))
        .slice(0, 3)
    : [];

  const quotaBanner = mapsQuotaExceeded ? (
    <div className="ls-quota-banner" role="alert">
      <span>{t(lang, 'quotaBannerText')}</span>{' '}
      <a
        href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
        target="_blank"
        rel="noopener noreferrer"
      >
        {t(lang, 'quotaBannerLink')}
      </a>
      <button
        type="button"
        className="ls-quota-close"
        aria-label="Dismiss"
        onClick={() => setMapsQuotaExceeded(false)}
      >
        <X size={14} />
      </button>
    </div>
  ) : null;

  if (!currentUser) {
    return (
      <div className="ls-page">
        {quotaBanner}
        <AuthScreen
          language={lang}
          onChangeLanguage={handleChangeLanguage}
          onLogin={handleLogin}
          onClaimPassword={handleClaimPassword}
          onRegister={handleRegister}
        />
        {toast && (
          <div className="ls-toast" role="status" aria-live="polite">
            {toast}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="ls-app-root">
      {quotaBanner}
      <HeaderNav
        currentUser={currentUser}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenCreatePost={() => setShowCreatePost(true)}
        onViewProfile={handleViewProfile}
        users={data.users}
        posts={data.posts}
        communities={data.communities}
        isAdminUser={adminAccess}
        unreadCount={unreadCount}
        unreadNotificationsCount={unreadNotificationsCount}
        pendingFriendsCount={pendingFriendsCount}
        myPostsCount={myPostsCount}
        myFriendsCount={myFriendsCount}
        storiesCount={data.stories.length}
        savedPostsCount={savedPostsCount}
        language={lang}
        onToggleLanguage={() => handleChangeLanguage(lang === 'bn' ? 'en' : 'bn')}
      />

      <div className="ls-layout-grid">
        {/* Desktop Left Navigation Rail */}
        <aside className="ls-rail ls-rail-left" aria-label={t(lang, 'quickLinksTitle')}>
          <div className="ls-rail-card ls-rail-user-card">
            <button
              type="button"
              className="ls-rail-profile"
              onClick={() => {
                setViewedProfileUserId(null);
                setActiveTab('profile');
              }}
            >
              <Avatar user={currentUser} size={42} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="ls-post-name" style={{ fontSize: 14 }}>
                  <span className="ls-truncate">{currentUser.fullName}</span>
                  {currentUser.isVerified && <VerifiedCheck size={13} />}
                </div>
                <div className="ls-rail-handle ls-truncate">
                  @{currentUser.username.toLowerCase().replace(/\s+/g, '.')}
                </div>
              </div>
            </button>

            <div className="ls-rail-stats tabular" aria-label={t(lang, 'statsLabel')}>
              <button
                type="button"
                className="ls-rail-stat-item"
                onClick={() => {
                  setViewedProfileUserId(null);
                  setActiveTab('profile');
                }}
              >
                <strong>{myPostsCount}</strong>
                <span>{t(lang, 'postsLabel')}</span>
              </button>
              <button
                type="button"
                className="ls-rail-stat-item"
                onClick={() => setActiveTab('friends')}
              >
                <strong>{myFriendsCount}</strong>
                <span>{t(lang, 'friendsLabel')}</span>
              </button>
              <button
                type="button"
                className="ls-rail-stat-item"
                onClick={() => {
                  setViewedProfileUserId(null);
                  setActiveTab('profile');
                }}
              >
                <strong>{currentUser.followersCount}</strong>
                <span>{t(lang, 'followers')}</span>
              </button>
            </div>

            <button
              type="button"
              className="ls-btn ls-btn-blue ls-rail-cta"
              onClick={() => setShowCreatePost(true)}
            >
              <Plus size={16} strokeWidth={2.5} />
              <span>{t(lang, 'postModalTitle')}</span>
            </button>
          </div>

          <div className="ls-rail-card">
            <h3 className="ls-rail-heading">{t(lang, 'quickLinksTitle')}</h3>
            <button
              type="button"
              className={`ls-rail-link ${activeTab === 'feed' ? 'active' : ''}`}
              onClick={() => setActiveTab('feed')}
            >
              <Home size={18} />
              <span>{t(lang, 'tabFeed')}</span>
            </button>
            <button
              type="button"
              className={`ls-rail-link ${activeTab === 'friends' ? 'active' : ''}`}
              onClick={() => setActiveTab('friends')}
            >
              <Users size={18} />
              <span>{t(lang, 'tabFriends')}</span>
              {pendingFriendsCount > 0 && (
                <span className="ls-rail-count tabular">{pendingFriendsCount}</span>
              )}
            </button>
            <button
              type="button"
              className={`ls-rail-link ${activeTab === 'messenger' ? 'active' : ''}`}
              onClick={() => setActiveTab('messenger')}
            >
              <MessageCircle size={18} />
              <span>{t(lang, 'tabMessenger')}</span>
              {unreadCount > 0 && <span className="ls-rail-count tabular">{unreadCount}</span>}
            </button>
            <button
              type="button"
              className={`ls-rail-link ${activeTab === 'notifications' ? 'active' : ''}`}
              onClick={() => setActiveTab('notifications')}
            >
              <Bell size={18} />
              <span>{t(lang, 'tabNotifications')}</span>
              {unreadNotificationsCount > 0 && (
                <span className="ls-rail-count tabular">{unreadNotificationsCount}</span>
              )}
            </button>
            <button
              type="button"
              className={`ls-rail-link ${activeTab === 'groups' ? 'active' : ''}`}
              onClick={() => setActiveTab('groups')}
            >
              <GroupsPagesIcon size={19} strokeWidth={activeTab === 'groups' ? 2.2 : 1.95} active={activeTab === 'groups'} />
              <span>{t(lang, 'tabGroups')}</span>
            </button>
            <button
              type="button"
              className={`ls-rail-link ${activeTab === 'saved' ? 'active' : ''}`}
              onClick={() => setActiveTab('saved')}
            >
              <Bookmark size={18} fill={activeTab === 'saved' ? 'currentColor' : 'none'} />
              <span>{t(lang, 'tabSaved')}</span>
              {savedPostsCount > 0 && (
                <span className="ls-rail-count tabular">{savedPostsCount}</span>
              )}
            </button>
            <button
              type="button"
              className={`ls-rail-link ${activeTab === 'map' ? 'active' : ''}`}
              onClick={() => setActiveTab('map')}
            >
              <MapPin size={18} />
              <span>{t(lang, 'tabMap')}</span>
            </button>
            <button
              type="button"
              className={`ls-rail-link ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => {
                setViewedProfileUserId(null);
                setActiveTab('profile');
              }}
            >
              <UserIcon size={18} />
              <span>{t(lang, 'tabProfile')}</span>
            </button>
            <button
              type="button"
              className={`ls-rail-link ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => setActiveTab('settings')}
            >
              <Settings size={18} />
              <span>{t(lang, 'tabSettings')}</span>
            </button>
            {adminAccess && (
              <button
                type="button"
                className={`ls-rail-link admin ${activeTab === 'admin' ? 'active' : ''}`}
                onClick={() => setActiveTab('admin')}
              >
                <Shield size={18} />
                <span>{t(lang, 'adminBadgeBtn')}</span>
              </button>
            )}
          </div>

          <div className="ls-rail-hint">{t(lang, 'shortcutHint')}</div>
        </aside>

        {/* Main Center Column */}
        <main className="ls-main-column">
          {activeTab === 'feed' && (
            <FeedView
              currentUser={currentUser}
              users={data.users}
              posts={data.posts}
              stories={data.stories}
              language={lang}
              onOpenCreatePost={() => setShowCreatePost(true)}
              onLike={handleLike}
              onComment={handleComment}
              onShare={handleShare}
              onToggleSave={handleToggleSavePost}
              onDelete={handleDeletePost}
              onCreateStory={handleCreateStory}
              onMarkStoryViewed={handleMarkStoryViewed}
              onReactStory={handleReactStory}
              onReplyStory={handleReplyStory}
              onDeleteStory={handleDeleteStory}
              onNotify={notify}
            />
          )}

          {activeTab === 'saved' && (
            <SavedView
              currentUser={currentUser}
              users={data.users}
              posts={data.posts}
              language={lang}
              onLike={handleLike}
              onComment={handleComment}
              onShare={handleShare}
              onToggleSave={handleToggleSavePost}
              onClearAllSaved={handleClearSavedPosts}
              onBrowseFeed={() => setActiveTab('feed')}
              onViewProfile={handleViewProfile}
            />
          )}

          {activeTab === 'friends' && (
            <FriendsView
              currentUser={currentUser}
              users={data.users}
              friendRequests={data.friendRequests}
              language={lang}
              nowMs={nowMs}
              onSendRequest={handleSendFriendRequest}
              onAcceptRequest={handleAcceptFriend}
              onDeclineRequest={handleDeclineFriend}
              onRemoveFriend={handleRemoveFriend}
              onToggleFollow={handleToggleFollow}
              onToggleBlock={handleToggleBlock}
              onViewProfile={handleViewProfile}
              onOpenMessage={handleOpenMessage}
            />
          )}

          {activeTab === 'groups' && (
            <GroupsPagesView
              currentUser={currentUser}
              users={data.users}
              communities={data.communities}
              language={lang}
              onCreateCommunity={handleCreateCommunity}
              onToggleJoin={handleToggleJoinCommunity}
              onAddPost={handleAddCommunityPost}
              onToggleLikePost={handleToggleCommunityPostLike}
              onDeleteCommunity={handleDeleteCommunity}
              onDeletePost={handleDeleteCommunityPost}
            />
          )}

          {activeTab === 'notifications' && (
            <NotificationsView
              currentUser={currentUser}
              users={data.users}
              notifications={data.notifications}
              language={lang}
              nowMs={nowMs}
              onMarkRead={handleMarkNotifRead}
              onMarkAllRead={handleMarkAllNotifsRead}
              onClearAll={handleClearAllNotifs}
              onDelete={handleDeleteNotif}
              onOpenNotification={handleOpenNotification}
              onNotify={notify}
            />
          )}

          {activeTab === 'messenger' && (
            <MessengerView
              currentUser={currentUser}
              users={data.users}
              messages={data.messages}
              language={lang}
              nowMs={nowMs}
              initialPeerId={chatPeerId}
              signaling={signaling}
              onSendMessage={handleSendMessage}
              onSendVoice={handleSendVoice}
              onSendPhoto={handleSendPhoto}
              onSendLocation={handleSendLocation}
              onLogCall={handleLogCall}
              onOpenThread={handleOpenThread}
              onViewProfile={handleViewProfile}
              onStartCall={(peer, type) => setActiveCall({ peer, type, mode: 'outgoing' })}
              onNotify={notify}
            />
          )}

          {activeTab === 'map' && (
            <LocationMapView
              currentUser={currentUser}
              users={data.users}
              savedLocations={data.savedLocations}
              language={lang}
              onSavePin={handleSavePin}
              onDeletePin={handleDeletePin}
              onShareToMessenger={handleSharePinToMessenger}
              onShareToFeed={handleSharePinToFeed}
              onNotify={notify}
            />
          )}

          {activeTab === 'profile' && (() => {
            const targetUser =
              (viewedProfileUserId && data.users.find((u) => u.id === viewedProfileUserId)) ||
              currentUser;
            const targetFriendsCount = getFriendsIds(data.friendRequests, targetUser.id).length;
            return (
              <ProfileView
                currentUser={currentUser}
                profileUser={targetUser}
                users={data.users}
                posts={data.posts}
                friendRequests={data.friendRequests}
                friendsCount={targetFriendsCount}
                unreadNotificationsCount={unreadNotificationsCount}
                language={lang}
                nowMs={nowMs}
                onUpdateProfile={handleUpdateProfile}
                onOpenCreatePost={() => setShowCreatePost(true)}
                onQuickPublishPost={(text) => handlePublishPost(text)}
                onLikePost={handleLike}
                onCommentPost={handleComment}
                onSharePost={handleShare}
                onToggleSavePost={handleToggleSavePost}
                onDeletePost={handleDeletePost}
                onSendFriendRequest={handleSendFriendRequest}
                onAcceptFriend={handleAcceptFriend}
                onRemoveFriend={handleRemoveFriend}
                onToggleFollow={handleToggleFollow}
                onToggleBlock={handleToggleBlock}
                onOpenMessage={handleOpenMessage}
                onCopyProfileLink={handleCopyProfileLink}
                onNavigateTab={setActiveTab}
                onBackToMyProfile={() => setViewedProfileUserId(null)}
                onNotify={notify}
              />
            );
          })()}

          {activeTab === 'settings' && (
            <SettingsView
              currentUser={currentUser}
              language={lang}
              onChangeLanguage={handleChangeLanguage}
              onFollowSettingChange={handleFollowSetting}
              onUpdatePreferences={handleUpdatePreferences}
              onChangePassword={handleChangePassword}
              onToggleLock={() =>
                setData((prev) =>
                  updateUserProfile(prev, currentUser.id, {
                    profileLocked: !currentUser.profileLocked,
                  }),
                )
              }
              onToggleProfessional={() =>
                setData((prev) =>
                  updateUserProfile(prev, currentUser.id, {
                    professionalMode: !currentUser.professionalMode,
                  }),
                )
              }
              onCopyProfileLink={handleCopyProfileLink}
              onDownloadMyData={handleDownloadMyData}
              onLogout={handleLogout}
              onNotify={notify}
            />
          )}

          {activeTab === 'admin' && adminAccess && (
            <AdminPanelView
              currentUser={currentUser}
              users={data.users}
              posts={data.posts}
              language={lang}
              onToggleVerify={handleToggleVerify}
              onToggleBan={handleToggleBan}
              onDeletePost={handleDeletePost}
              onNotify={notify}
            />
          )}
        </main>

        {/* Desktop Right Notifications, Contacts, Friend Suggestions & Communities Rail */}
        <aside className="ls-rail ls-rail-right" aria-label={t(lang, 'contactsTitle')}>
          {/* Recent Notifications Live Preview */}
          <div className="ls-rail-card">
            <div className="ls-rail-card-head">
              <h3 className="ls-rail-heading" style={{ padding: 0 }}>
                {t(lang, 'recentNotifications')}
              </h3>
              <button
                type="button"
                className="ls-text-link-btn"
                onClick={() => setActiveTab('notifications')}
              >
                {t(lang, 'seeAll')}
              </button>
            </div>
            {recentNotifications.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--ls-muted)', padding: '6px 4px 4px' }}>
                {t(lang, 'allCaughtUp')}
              </div>
            ) : (
              recentNotifications.map((notif) => {
                const actor = data.users.find((u) => u.id === notif.actorId);
                if (!actor) return null;
                return (
                  <button
                    key={notif.id}
                    type="button"
                    className={`ls-rail-notif ${!notif.read ? 'unread' : ''}`}
                    onClick={() => {
                      handleMarkNotifRead(notif.id);
                      handleOpenNotification(notif);
                    }}
                  >
                    <Avatar user={actor} size={32} />
                    <div style={{ minWidth: 0, textAlign: 'left', flex: 1 }}>
                      <div className="ls-rail-notif-text">
                        <strong>{actor.fullName}</strong> {notif.text}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--ls-muted)' }}>
                        {formatRelativeTime(notif.createdAt, lang, nowMs)}
                      </div>
                    </div>
                    {!notif.read && <span className="ls-rail-dot" aria-hidden="true" />}
                  </button>
                );
              })
            )}
          </div>

          <div className="ls-rail-card">
            <div className="ls-rail-card-head">
              <h3 className="ls-rail-heading" style={{ padding: 0 }}>
                {t(lang, 'contactsTitle')}
              </h3>
              <span className="ls-rail-online-tag">{t(lang, 'onlineNow')}</span>
            </div>
            {otherActiveUsers.length === 0 ? (
              <div style={{ fontSize: 12, color: 'var(--ls-muted)', padding: '4px 4px 6px' }}>
                {t(lang, 'noOtherMembers')}
              </div>
            ) : (
              otherActiveUsers.map((user) => (
                <button
                  key={user.id}
                  type="button"
                  className="ls-rail-contact"
                  onClick={() => handleOpenMessage(user.id)}
                >
                  <Avatar user={user} size={34} />
                  <div style={{ minWidth: 0, textAlign: 'left' }}>
                    <div className="ls-post-name" style={{ fontSize: 13 }}>
                      <span className="ls-truncate">{user.fullName}</span>
                      {user.isVerified && <VerifiedCheck size={12} />}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--ls-muted)' }}>{user.location}</div>
                  </div>
                </button>
              ))
            )}
          </div>

          {rightSuggestions.length > 0 && (
            <div className="ls-rail-card">
              <h3 className="ls-rail-heading">{t(lang, 'friendsSubSuggest')}</h3>
              {rightSuggestions.slice(0, 3).map((user) => (
                <div key={user.id} className="ls-rail-suggest">
                  <button
                    type="button"
                    className="ls-friend-top-btn"
                    onClick={() => handleViewProfile(user.id)}
                  >
                    <Avatar user={user} size={36} />
                    <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                      <div className="ls-post-name" style={{ fontSize: 13 }}>
                        <span className="ls-truncate">{user.fullName}</span>
                        {user.isVerified && <VerifiedCheck size={12} />}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--ls-muted)' }}>{user.location}</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="ls-icon-circle"
                    style={{ width: 32, height: 32, background: 'var(--ls-blue-soft)', color: 'var(--ls-blue)' }}
                    aria-label={t(lang, 'addFriend')}
                    title={t(lang, 'addFriend')}
                    onClick={() => handleSendFriendRequest(user.id)}
                  >
                    <UserPlus size={15} />
                  </button>
                </div>
              ))}
            </div>
          )}

          {data.communities.length > 0 && (
            <div className="ls-rail-card">
              <div className="ls-rail-card-head">
                <h3 className="ls-rail-heading" style={{ padding: 0 }}>
                  {t(lang, 'communitiesSpotlight')}
                </h3>
                <button
                  type="button"
                  className="ls-text-link-btn"
                  onClick={() => setActiveTab('groups')}
                >
                  {t(lang, 'seeAll')}
                </button>
              </div>
              {data.communities.slice(0, 3).map((comm) => (
                <button
                  key={comm.id}
                  type="button"
                  className="ls-rail-contact"
                  onClick={() => setActiveTab('groups')}
                >
                  <span
                    className="ls-plus-icon-box"
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 9,
                      background: comm.coverColor || '#1877F2',
                      color: '#fff',
                    }}
                  >
                    <GroupsPagesIcon size={16} strokeWidth={2} />
                  </span>
                  <div style={{ minWidth: 0, textAlign: 'left' }}>
                    <div className="ls-truncate" style={{ fontSize: 13, fontWeight: 700, color: 'var(--ls-ink)' }}>
                      {comm.name}
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--ls-muted)' }}>
                      {comm.memberIds.length} · {comm.category}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>

      {showCreatePost && (
        <CreatePostModal
          currentUser={currentUser}
          language={lang}
          onClose={() => setShowCreatePost(false)}
          onPublish={handlePublishPost}
          onNotify={notify}
        />
      )}

      {activeCall && (
        <CallModal
          currentUser={currentUser}
          peer={activeCall.peer}
          callType={activeCall.type}
          mode={activeCall.mode}
          incomingCallId={activeCall.incomingCallId}
          incomingOffer={activeCall.incomingOffer}
          signaling={signaling}
          language={lang}
          onEnd={(dur) => {
            handleLogCall(activeCall.peer.id, activeCall.type, dur);
            setActiveCall(null);
          }}
        />
      )}

      {toast && (
        <div className="ls-toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
