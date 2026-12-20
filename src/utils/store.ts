import type {
  AdminStats,
  AppData,
  AppNotification,
  CallType,
  Community,
  CommunityKind,
  FollowSetting,
  FriendRequest,
  GalleryItem,
  LocationData,
  Message,
  NotificationType,
  Post,
  RegistrationInput,
  SavedLocation,
  Story,
  TabId,
  User,
  UserPreferences,
} from '../types/litesms';

export const STORAGE_KEY = 'litesms_com_state_v4';

export const SUPER_ADMIN_USERNAME = 'Zilani Ahamed';

export const COMMUNITY_COLORS = [
  'linear-gradient(135deg, #1877F2 0%, #0B53B8 100%)',
  'linear-gradient(135deg, #2E9B4B 0%, #1F6F37 100%)',
  'linear-gradient(135deg, #0E7490 0%, #155E75 100%)',
  'linear-gradient(135deg, #6D28D9 0%, #4C1D95 100%)',
  'linear-gradient(135deg, #B45309 0%, #92400E 100%)',
  'linear-gradient(135deg, #BE123C 0%, #881337 100%)',
];

export const COMMUNITY_CATEGORIES = [
  'community',
  'tech',
  'news',
  'education',
  'business',
  'sports',
  'entertainment',
] as const;

const LEGACY_PREVIEW_USER_IDS = new Set(['u_nusrat', 'u_rafiq', 'u_tanvir']);

export const DEFAULT_USER_PREFERENCES: UserPreferences = {
  whoCanFriend: 'everyone',
  whoCanMessage: 'everyone',
  showOnlineStatus: true,
  profileDiscovery: true,
  notifyMessages: true,
  notifyFriends: true,
  notifyLikes: true,
  soundEnabled: true,
  twoFactorEnabled: false,
  dataSaver: false,
};

export const POST_GRADIENTS = [
  { id: 'none', label: 'Plain', value: '' },
  { id: 'blue', label: 'Blue', value: 'linear-gradient(135deg, #1877F2 0%, #0B53B8 100%)' },
  { id: 'green', label: 'Green', value: 'linear-gradient(135deg, #2E9B4B 0%, #1F6F37 100%)' },
  { id: 'sunset', label: 'Sunset', value: 'linear-gradient(135deg, #D97706 0%, #B45309 100%)' },
  { id: 'slate', label: 'Night', value: 'linear-gradient(135deg, #1F2937 0%, #0F172A 100%)' },
];

export const STORY_GRADIENTS = [
  'linear-gradient(135deg, #1877F2 0%, #0B53B8 100%)',
  'linear-gradient(135deg, #2E9B4B 0%, #0F5132 100%)',
  'linear-gradient(135deg, #D97706 0%, #9A3412 100%)',
  'linear-gradient(135deg, #7C3AED 0%, #4C1D95 100%)',
  'linear-gradient(135deg, #0F172A 0%, #1E293B 100%)',
];

export const GENERATED_ASSETS = {
  coverDhaka: '/src/assets/images/litesms_cover_dhaka_1797713506884.jpg',
  avatarZilani: '/src/assets/images/avatar_zilani_1797713506023.jpg',
};

const AVATAR_COLORS = ['#1877F2', '#2E7D32', '#0E7490', '#6D28D9', '#B45309', '#BE123C'];

export function getUserPreferences(user: User | null | undefined): UserPreferences {
  return {
    ...DEFAULT_USER_PREFERENCES,
    ...(user?.preferences || {}),
  };
}

export function createSeedData(): AppData {
  const now = Date.now();
  const users: User[] = [
    {
      id: 'u_zilani',
      firstName: 'Zilani',
      lastName: 'Ahamed',
      fullName: 'Zilani Ahamed',
      username: 'Zilani Ahamed',
      contact: 'zilani@litesms.com',
      // First-run claimable: no plaintext password stored in source code
      passwordHash: null,
      dob: '1992-05-14',
      gender: 'male',
      role: 'superadmin',
      isVerified: true,
      isBanned: false,
      avatarUrl: GENERATED_ASSETS.avatarZilani,
      coverUrl: GENERATED_ASSETS.coverDhaka,
      avatarColor: '#1877F2',
      bio: 'প্রতিষ্ঠাতা ও সুপার অ্যাডমিন — LikeMe.Com | সবার জন্য দ্রুত, হালকা ও নিরাপদ বাংলা সামাজিক নেটওয়ার্ক।',
      location: 'ঢাকা, বাংলাদেশ',
      hometown: 'ঢাকা, বাংলাদেশ',
      workplace: 'LikeMe.Com — Founder & Lead Admin',
      education: 'কম্পিউটার সায়েন্স ও প্রযুক্তি',
      relationshipStatus: 'single',
      website: 'https://likeme.com',
      languages: 'বাংলা, English',
      interests: ['প্রযুক্তি', 'ডিজাইন', 'কমিউনিটি', 'ফটোগ্রাফি'],
      joinedDate: 'জানুয়ারি ২০২৪',
      followersCount: 12450,
      followingCount: 184,
      followSetting: 'everyone',
      profileLocked: false,
      professionalMode: true,
      blockedUserIds: [],
      followingUserIds: [],
      preferences: { ...DEFAULT_USER_PREFERENCES },
    },
  ];

  const posts: Post[] = [
    {
      id: 'p_welcome',
      authorId: 'u_zilani',
      text: 'LikeMe.Com-এ সবাইকে স্বাগতম! এখন কম ডেটা খরচ করেই বাংলা ও ইংরেজি উভয় ভাষায় স্টোরি শেয়ার, প্রোফাইল পোস্ট, ভয়েস মেসেজ, ভয়েস ও ভিডিও কল এবং বন্ধুদের সাথে রিয়েল-টাইমে যুক্ত থাকুন।',
      imageUrl: GENERATED_ASSETS.coverDhaka,
      createdAt: new Date(now - 1000 * 60 * 30).toISOString(),
      likedBy: [],
      comments: [],
      sharesCount: 0,
    },
  ];

  const stories: Story[] = [
    {
      id: 'st_welcome',
      authorId: 'u_zilani',
      text: 'LikeMe.Com-এ সবাইকে স্বাগতম! আজকের মুহূর্তটি সবার সাথে শেয়ার করুন।',
      imageUrl: GENERATED_ASSETS.coverDhaka,
      bgGradient: STORY_GRADIENTS[0],
      createdAt: new Date(now - 1000 * 60 * 25).toISOString(),
      expiresAt: new Date(now + 1000 * 60 * 60 * 24).toISOString(),
      viewedBy: [],
      reactions: [],
    },
  ];

  return {
    users,
    posts,
    stories,
    messages: [],
    friendRequests: [],
    gallery: [],
    communities: [],
    notifications: [],
    savedLocations: [],
    language: 'bn',
    currentUserId: null,
  };
}

/**
 * Deterministic salted hash suitable for browser localStorage auth
 * without storing plaintext passwords.
 */
export function hashPasswordSync(password: string, salt = 'litesms-local-salt'): string {
  const input = `${salt}:${password}`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `ls_${(h2 >>> 0).toString(16).padStart(8, '0')}${(h1 >>> 0).toString(16).padStart(8, '0')}`;
}

export function isValidSafeUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/src/assets/')) return true;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidSafeAudioUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  if (
    /^data:audio\/(webm|ogg|opus|mp4|x-m4a|m4a|mpeg|mp3|wav|x-wav|aac|3gpp|flac)(;\s*[^;,]+)*;base64,[a-z0-9+/=\s]+$/i.test(
      trimmed,
    )
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSuperAdmin(user: User | null | undefined): boolean {
  return Boolean(
    user &&
      user.role === 'superadmin' &&
      user.username.trim().toLowerCase() === SUPER_ADMIN_USERNAME.toLowerCase(),
  );
}

export function isAdmin(user: User | null | undefined): boolean {
  return isSuperAdmin(user);
}

export function canDeletePost(actor: User | null | undefined, post: Post): boolean {
  if (!actor) return false;
  return isSuperAdmin(actor) || post.authorId === actor.id;
}

export function canDeleteStory(actor: User | null | undefined, story: Story): boolean {
  if (!actor) return false;
  return isSuperAdmin(actor) || story.authorId === actor.id;
}

export function findUserByIdentifier(users: User[], identifier: string): User | undefined {
  const needle = identifier.trim().toLowerCase();
  if (!needle) return undefined;
  return users.find(
    (u) =>
      u.username.toLowerCase() === needle ||
      u.fullName.toLowerCase() === needle ||
      u.contact.toLowerCase() === needle,
  );
}

export function registerNewUser(
  data: AppData,
  input: RegistrationInput,
):
  | { ok: true; data: AppData; user: User }
  | { ok: false; errorKey: 'errRequiredFields' | 'errContactExists' | 'errPasswordShort' } {
  const firstName = input.firstName.trim();
  const lastName = input.lastName.trim();
  const contact = input.contact.trim();
  const password = input.password;
  const dob = input.dob.trim();

  if (!firstName || !lastName || !contact || !password || !dob) {
    return { ok: false, errorKey: 'errRequiredFields' };
  }
  if (password.length < 6) {
    return { ok: false, errorKey: 'errPasswordShort' };
  }
  if (findUserByIdentifier(data.users, contact)) {
    return { ok: false, errorKey: 'errContactExists' };
  }

  const id = `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const fullName = `${firstName} ${lastName}`.trim();
  const baseUsername = `${firstName}.${lastName}`.toLowerCase().replace(/\s+/g, '');
  const nowDate = new Date();
  const joinedLabel = `${nowDate.toLocaleString('en-US', { month: 'short' })} ${nowDate.getFullYear()}`;
  const color = AVATAR_COLORS[data.users.length % AVATAR_COLORS.length];

  const user: User = {
    id,
    firstName,
    lastName,
    fullName,
    username: baseUsername || id,
    contact,
    passwordHash: hashPasswordSync(password, id),
    dob,
    gender: input.gender,
    role: 'user',
    isVerified: false,
    isBanned: false,
    avatarColor: color,
    bio: data.language === 'bn' ? 'LikeMe.Com এর নতুন সদস্য।' : 'New member on LikeMe.Com.',
    location: data.language === 'bn' ? 'বাংলাদেশ' : 'Bangladesh',
    joinedDate: joinedLabel,
    followersCount: 1,
    followingCount: 1,
    followSetting: 'everyone',
    profileLocked: false,
    professionalMode: false,
    blockedUserIds: [],
    followingUserIds: [],
    preferences: { ...DEFAULT_USER_PREFERENCES },
  };

  return {
    ok: true,
    user,
    data: {
      ...data,
      users: [...data.users, user],
      currentUserId: user.id,
    },
  };
}

export function attemptLogin(
  data: AppData,
  identifier: string,
  password: string,
):
  | { ok: true; user: User }
  | { ok: false; reason: 'empty' | 'invalid' | 'banned' | 'needs_claim'; user?: User } {
  if (!identifier.trim()) {
    return { ok: false, reason: 'empty' };
  }
  const user = findUserByIdentifier(data.users, identifier);
  if (!user) {
    return { ok: false, reason: 'invalid' };
  }
  if (user.isBanned) {
    return { ok: false, reason: 'banned', user };
  }
  if (user.passwordHash === null) {
    return { ok: false, reason: 'needs_claim', user };
  }
  if (!password) {
    return { ok: false, reason: 'empty' };
  }
  const expected = hashPasswordSync(password, user.id);
  if (expected !== user.passwordHash) {
    return { ok: false, reason: 'invalid' };
  }
  return { ok: true, user };
}

export function claimUserPassword(data: AppData, userId: string, password: string): AppData {
  const passwordHash = hashPasswordSync(password, userId);
  return {
    ...data,
    users: data.users.map((u) => (u.id === userId ? { ...u, passwordHash } : u)),
    currentUserId: userId,
  };
}

export function changeUserPassword(
  data: AppData,
  userId: string,
  currentPassword: string,
  newPassword: string,
): { ok: true; data: AppData } | { ok: false; errorKey: 'errWrongCurrentPassword' | 'errPasswordShort' } {
  const target = data.users.find((u) => u.id === userId);
  if (!target) {
    return { ok: false, errorKey: 'errWrongCurrentPassword' };
  }
  if (newPassword.length < 6) {
    return { ok: false, errorKey: 'errPasswordShort' };
  }
  if (target.passwordHash !== null) {
    const checkHash = hashPasswordSync(currentPassword, userId);
    if (checkHash !== target.passwordHash) {
      return { ok: false, errorKey: 'errWrongCurrentPassword' };
    }
  }
  const passwordHash = hashPasswordSync(newPassword, userId);
  return {
    ok: true,
    data: {
      ...data,
      users: data.users.map((u) => (u.id === userId ? { ...u, passwordHash } : u)),
    },
  };
}

// ---------- Posts ----------
export function addPost(
  data: AppData,
  authorId: string,
  text: string,
  imageUrl?: string,
  bgGradient?: string,
  location?: LocationData,
): AppData {
  const cleanImage = imageUrl?.trim() || undefined;
  const newPost: Post = {
    id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    authorId,
    text: text.trim(),
    imageUrl: cleanImage,
    bgGradient: cleanImage ? undefined : bgGradient || undefined,
    location,
    createdAt: new Date().toISOString(),
    likedBy: [],
    comments: [],
    sharesCount: 0,
  };
  return {
    ...data,
    posts: [newPost, ...data.posts],
  };
}

export function togglePostLike(data: AppData, postId: string, userId: string): AppData {
  return {
    ...data,
    posts: data.posts.map((post) => {
      if (post.id !== postId) return post;
      const hasLiked = post.likedBy.includes(userId);
      return {
        ...post,
        likedBy: hasLiked
          ? post.likedBy.filter((id) => id !== userId)
          : [...post.likedBy, userId],
      };
    }),
  };
}

export function addPostComment(data: AppData, postId: string, authorId: string, text: string): AppData {
  const clean = text.trim();
  if (!clean) return data;
  return {
    ...data,
    posts: data.posts.map((post) => {
      if (post.id !== postId) return post;
      return {
        ...post,
        comments: [
          ...post.comments,
          {
            id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            authorId,
            text: clean,
            createdAt: new Date().toISOString(),
          },
        ],
      };
    }),
  };
}

export function incrementPostShare(data: AppData, postId: string): AppData {
  return {
    ...data,
    posts: data.posts.map((post) =>
      post.id === postId ? { ...post, sharesCount: post.sharesCount + 1 } : post,
    ),
  };
}

export function deletePostById(data: AppData, postId: string, actor: User): AppData {
  const target = data.posts.find((p) => p.id === postId);
  if (!target || !canDeletePost(actor, target)) return data;
  return {
    ...data,
    posts: data.posts.filter((p) => p.id !== postId),
    users: data.users.map((u) =>
      u.savedPostIds?.includes(postId)
        ? { ...u, savedPostIds: u.savedPostIds.filter((id) => id !== postId) }
        : u,
    ),
  };
}

// ---------- Bookmarks / Saved Posts Pure Logic ----------
export function isPostSaved(user: User, postId: string): boolean {
  return Array.isArray(user.savedPostIds) && user.savedPostIds.includes(postId);
}

export function toggleSavePost(data: AppData, userId: string, postId: string): AppData {
  if (!data.posts.some((p) => p.id === postId)) return data;
  return {
    ...data,
    users: data.users.map((u) => {
      if (u.id !== userId) return u;
      const current = Array.isArray(u.savedPostIds) ? u.savedPostIds : [];
      const exists = current.includes(postId);
      return {
        ...u,
        savedPostIds: exists ? current.filter((id) => id !== postId) : [postId, ...current],
      };
    }),
  };
}

export function clearSavedPosts(data: AppData, userId: string): AppData {
  return {
    ...data,
    users: data.users.map((u) => (u.id === userId ? { ...u, savedPostIds: [] } : u)),
  };
}

export function getSavedPosts(data: AppData, user: User): Post[] {
  const savedIds = Array.isArray(user.savedPostIds) ? user.savedPostIds : [];
  if (savedIds.length === 0) return [];
  const postMap = new Map(data.posts.map((p) => [p.id, p]));
  const result: Post[] = [];
  for (const id of savedIds) {
    const post = postMap.get(id);
    if (post) result.push(post);
  }
  return result;
}

// ---------- Stories Pure Logic ----------
export function getActiveStories(stories: Story[], nowMs = Date.now()): Story[] {
  return stories.filter((s) => new Date(s.expiresAt).getTime() > nowMs);
}

export function addStory(
  data: AppData,
  authorId: string,
  text: string,
  imageUrl?: string,
  bgGradient = STORY_GRADIENTS[0],
): AppData {
  const cleanText = text.trim();
  const cleanImage = imageUrl?.trim() && isValidSafeUrl(imageUrl) ? imageUrl.trim() : undefined;
  if (!cleanText && !cleanImage) return data;
  const now = Date.now();
  const story: Story = {
    id: `st_${now}_${Math.random().toString(36).slice(2, 6)}`,
    authorId,
    text: cleanText,
    imageUrl: cleanImage,
    bgGradient: bgGradient || STORY_GRADIENTS[0],
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 1000 * 60 * 60 * 24).toISOString(),
    viewedBy: [authorId],
    reactions: [],
  };
  return {
    ...data,
    stories: [story, ...data.stories],
  };
}

export function markStoryViewed(data: AppData, storyId: string, userId: string): AppData {
  return {
    ...data,
    stories: data.stories.map((s) => {
      if (s.id !== storyId || s.viewedBy.includes(userId)) return s;
      return { ...s, viewedBy: [...s.viewedBy, userId] };
    }),
  };
}

export function reactToStory(data: AppData, storyId: string, userId: string, emoji: string): AppData {
  return {
    ...data,
    stories: data.stories.map((s) => {
      if (s.id !== storyId) return s;
      const others = s.reactions.filter((r) => r.userId !== userId);
      return { ...s, reactions: [...others, { userId, emoji }] };
    }),
  };
}

export function deleteStoryById(data: AppData, storyId: string, actor: User): AppData {
  const target = data.stories.find((s) => s.id === storyId);
  if (!target || !canDeleteStory(actor, target)) return data;
  return {
    ...data,
    stories: data.stories.filter((s) => s.id !== storyId),
  };
}

// ---------- Friends Pure Logic ----------
export function getFriendshipState(
  requests: FriendRequest[],
  currentUserId: string,
  otherUserId: string,
): 'none' | 'friends' | 'outgoing' | 'incoming' {
  const match = requests.find(
    (r) =>
      (r.fromUserId === currentUserId && r.toUserId === otherUserId) ||
      (r.fromUserId === otherUserId && r.toUserId === currentUserId),
  );
  if (!match || match.status === 'declined') return 'none';
  if (match.status === 'accepted') return 'friends';
  return match.fromUserId === currentUserId ? 'outgoing' : 'incoming';
}

export function getFriendsIds(requests: FriendRequest[], userId: string): string[] {
  return requests
    .filter((r) => r.status === 'accepted' && (r.fromUserId === userId || r.toUserId === userId))
    .map((r) => (r.fromUserId === userId ? r.toUserId : r.fromUserId));
}

export function sendFriendRequest(data: AppData, fromUserId: string, toUserId: string): AppData {
  if (fromUserId === toUserId) return data;
  const current = getFriendshipState(data.friendRequests, fromUserId, toUserId);
  if (current !== 'none') return data;
  const cleaned = data.friendRequests.filter(
    (r) =>
      !(
        (r.fromUserId === fromUserId && r.toUserId === toUserId) ||
        (r.fromUserId === toUserId && r.toUserId === fromUserId)
      ),
  );
  const req: FriendRequest = {
    id: `fr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    fromUserId,
    toUserId,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };
  return { ...data, friendRequests: [req, ...cleaned] };
}

export function respondFriendRequest(
  data: AppData,
  actorId: string,
  otherUserId: string,
  decision: 'accept' | 'decline',
): AppData {
  return {
    ...data,
    friendRequests: data.friendRequests.map((r) => {
      if (r.fromUserId === otherUserId && r.toUserId === actorId && r.status === 'pending') {
        return { ...r, status: decision === 'accept' ? 'accepted' : 'declined' };
      }
      return r;
    }),
  };
}

export function removeFriendOrRequest(
  data: AppData,
  userA: string,
  userB: string,
): AppData {
  return {
    ...data,
    friendRequests: data.friendRequests.filter(
      (r) =>
        !(
          (r.fromUserId === userA && r.toUserId === userB) ||
          (r.fromUserId === userB && r.toUserId === userA)
        ),
    ),
  };
}

export function getMutualFriendsCount(
  requests: FriendRequest[],
  userA: string,
  userB: string,
): number {
  const setA = new Set(getFriendsIds(requests, userA));
  const friendsB = getFriendsIds(requests, userB);
  let count = 0;
  for (const id of friendsB) {
    if (id !== userA && id !== userB && setA.has(id)) {
      count += 1;
    }
  }
  return count;
}

export function isUserBlocked(actor: User | null | undefined, targetId: string): boolean {
  if (!actor || !actor.blockedUserIds) return false;
  return actor.blockedUserIds.includes(targetId);
}

export function isFollowingUser(actor: User | null | undefined, targetId: string): boolean {
  if (!actor || !actor.followingUserIds) return false;
  return actor.followingUserIds.includes(targetId);
}

export function toggleFollowUser(data: AppData, actorId: string, targetId: string): AppData {
  if (actorId === targetId) return data;
  const actor = data.users.find((u) => u.id === actorId);
  if (!actor) return data;
  const currentlyFollowing = isFollowingUser(actor, targetId);
  return {
    ...data,
    users: data.users.map((u) => {
      if (u.id === actorId) {
        const list = u.followingUserIds || [];
        return {
          ...u,
          followingUserIds: currentlyFollowing
            ? list.filter((id) => id !== targetId)
            : [...list, targetId],
          followingCount: Math.max(0, u.followingCount + (currentlyFollowing ? -1 : 1)),
        };
      }
      if (u.id === targetId) {
        return {
          ...u,
          followersCount: Math.max(0, u.followersCount + (currentlyFollowing ? -1 : 1)),
        };
      }
      return u;
    }),
  };
}

export function toggleBlockUser(data: AppData, actorId: string, targetId: string): AppData {
  if (actorId === targetId) return data;
  const actor = data.users.find((u) => u.id === actorId);
  const target = data.users.find((u) => u.id === targetId);
  if (!actor || !target || isSuperAdmin(target)) return data;
  const alreadyBlocked = isUserBlocked(actor, targetId);
  let nextRequests = data.friendRequests;
  if (!alreadyBlocked) {
    nextRequests = data.friendRequests.filter(
      (r) =>
        !(
          (r.fromUserId === actorId && r.toUserId === targetId) ||
          (r.fromUserId === targetId && r.toUserId === actorId)
        ),
    );
  }
  return {
    ...data,
    friendRequests: nextRequests,
    users: data.users.map((u) => {
      if (u.id !== actorId) return u;
      const list = u.blockedUserIds || [];
      return {
        ...u,
        blockedUserIds: alreadyBlocked
          ? list.filter((id) => id !== targetId)
          : [...list, targetId],
      };
    }),
  };
}

// ---------- Gallery Pure Logic (kept for backwards helper safety) ----------
export function addGalleryPhoto(
  data: AppData,
  ownerId: string,
  imageUrl: string,
  caption: string,
): AppData {
  if (!imageUrl.trim() || !isValidSafeUrl(imageUrl)) return data;
  const item: GalleryItem = {
    id: `g_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ownerId,
    imageUrl: imageUrl.trim(),
    caption: caption.trim() || 'LiteSms Photo',
    createdAt: new Date().toISOString(),
  };
  return { ...data, gallery: [item, ...data.gallery] };
}

export function deleteGalleryPhoto(data: AppData, itemId: string, actor: User): AppData {
  const target = data.gallery.find((g) => g.id === itemId);
  if (!target) return data;
  if (!isSuperAdmin(actor) && target.ownerId !== actor.id) return data;
  return { ...data, gallery: data.gallery.filter((g) => g.id !== itemId) };
}

// ---------- Messenger & Calls ----------
export function sendChatMessage(
  data: AppData,
  senderId: string,
  receiverId: string,
  text: string,
): AppData {
  const clean = text.trim();
  if (!clean) return data;
  const message: Message = {
    id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    senderId,
    receiverId,
    text: clean,
    kind: 'text',
    createdAt: new Date().toISOString(),
    read: false,
  };
  return {
    ...data,
    messages: [...data.messages, message],
  };
}

export function logCallEvent(
  data: AppData,
  callerId: string,
  peerId: string,
  callType: CallType,
  durationSec: number,
): AppData {
  const label =
    data.language === 'bn'
      ? callType === 'video'
        ? 'ভিডিও কল'
        : 'ভয়েস কল'
      : callType === 'video'
        ? 'Video call'
        : 'Voice call';
  const message: Message = {
    id: `m_call_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    senderId: callerId,
    receiverId: peerId,
    text: `${label} · ${formatCallDuration(durationSec)}`,
    kind: 'call',
    callType,
    callDurationSec: Math.max(0, Math.floor(durationSec)),
    createdAt: new Date().toISOString(),
    read: true,
  };
  return {
    ...data,
    messages: [...data.messages, message],
  };
}

export function sendVoiceMessage(
  data: AppData,
  senderId: string,
  receiverId: string,
  audioDataUrl: string,
  durationSec: number,
): AppData {
  if (!isValidSafeAudioUrl(audioDataUrl)) return data;
  const safeDur = Math.max(1, Math.floor(durationSec));
  const label = data.language === 'bn' ? 'ভয়েস মেসেজ' : 'Voice message';
  const message: Message = {
    id: `m_voice_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    senderId,
    receiverId,
    text: `${label} · ${formatCallDuration(safeDur)}`,
    kind: 'voice',
    mediaUrl: audioDataUrl.trim(),
    audioDurationSec: safeDur,
    createdAt: new Date().toISOString(),
    read: false,
  };
  return { ...data, messages: [...data.messages, message] };
}

export function sendPhotoMessage(
  data: AppData,
  senderId: string,
  receiverId: string,
  imageUrl: string,
  caption = '',
): AppData {
  const clean = imageUrl.trim();
  if (!clean || !isValidSafeUrl(clean)) return data;
  const defaultLabel = data.language === 'bn' ? 'ছবি পাঠানো হয়েছে' : 'Sent a photo';
  const message: Message = {
    id: `m_photo_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    senderId,
    receiverId,
    text: caption.trim() || defaultLabel,
    kind: 'photo',
    mediaUrl: clean,
    createdAt: new Date().toISOString(),
    read: false,
  };
  return { ...data, messages: [...data.messages, message] };
}

export function sendLocationMessage(
  data: AppData,
  senderId: string,
  receiverId: string,
  location: LocationData,
): AppData {
  if (!Number.isFinite(location.lat) || !Number.isFinite(location.lng)) return data;
  const coordText = `${location.lat.toFixed(5)}, ${location.lng.toFixed(5)}`;
  const prefix = data.language === 'bn' ? 'অবস্থান শেয়ার করা হয়েছে' : 'Shared location';
  const message: Message = {
    id: `m_loc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    senderId,
    receiverId,
    text: location.label?.trim() ? `${location.label.trim()} (${coordText})` : `${prefix} (${coordText})`,
    kind: 'location',
    location: {
      lat: location.lat,
      lng: location.lng,
      label: location.label?.trim() || undefined,
      accuracy: location.accuracy,
    },
    createdAt: new Date().toISOString(),
    read: false,
  };
  return { ...data, messages: [...data.messages, message] };
}

export function formatCallDuration(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

// ---------- Groups & Pages Pure Logic ----------
export function createCommunity(
  data: AppData,
  ownerId: string,
  input: {
    kind: CommunityKind;
    name: string;
    category: string;
    description: string;
    coverColor?: string;
    coverUrl?: string;
  },
): AppData {
  const cleanName = input.name.trim();
  if (!cleanName) return data;
  const cleanCover = input.coverUrl?.trim() && isValidSafeUrl(input.coverUrl) ? input.coverUrl.trim() : undefined;
  const community: Community = {
    id: `${input.kind === 'group' ? 'grp' : 'pg'}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: input.kind,
    name: cleanName,
    category: input.category.trim() || 'community',
    description: input.description.trim(),
    coverColor: input.coverColor || COMMUNITY_COLORS[data.communities.length % COMMUNITY_COLORS.length],
    coverUrl: cleanCover,
    ownerId,
    memberIds: [ownerId],
    posts: [],
    createdAt: new Date().toISOString(),
  };
  return { ...data, communities: [community, ...data.communities] };
}

export function toggleCommunityMembership(
  data: AppData,
  communityId: string,
  userId: string,
): AppData {
  return {
    ...data,
    communities: data.communities.map((c) => {
      if (c.id !== communityId) return c;
      const isMember = c.memberIds.includes(userId);
      if (isMember && c.ownerId === userId) return c;
      return {
        ...c,
        memberIds: isMember ? c.memberIds.filter((id) => id !== userId) : [...c.memberIds, userId],
      };
    }),
  };
}

export function addCommunityPost(
  data: AppData,
  communityId: string,
  authorId: string,
  text: string,
  imageUrl?: string,
): AppData {
  const cleanText = text.trim();
  const cleanImage = imageUrl?.trim() && isValidSafeUrl(imageUrl) ? imageUrl.trim() : undefined;
  if (!cleanText && !cleanImage) return data;
  return {
    ...data,
    communities: data.communities.map((c) => {
      if (c.id !== communityId) return c;
      return {
        ...c,
        posts: [
          {
            id: `cp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            authorId,
            text: cleanText,
            imageUrl: cleanImage,
            createdAt: new Date().toISOString(),
            likedBy: [],
          },
          ...c.posts,
        ],
      };
    }),
  };
}

export function toggleCommunityPostLike(
  data: AppData,
  communityId: string,
  postId: string,
  userId: string,
): AppData {
  return {
    ...data,
    communities: data.communities.map((c) => {
      if (c.id !== communityId) return c;
      return {
        ...c,
        posts: c.posts.map((p) => {
          if (p.id !== postId) return p;
          const liked = p.likedBy.includes(userId);
          return {
            ...p,
            likedBy: liked ? p.likedBy.filter((id) => id !== userId) : [...p.likedBy, userId],
          };
        }),
      };
    }),
  };
}

export function deleteCommunityById(data: AppData, communityId: string, actor: User): AppData {
  const target = data.communities.find((c) => c.id === communityId);
  if (!target) return data;
  if (!isSuperAdmin(actor) && target.ownerId !== actor.id) return data;
  return { ...data, communities: data.communities.filter((c) => c.id !== communityId) };
}

export function deleteCommunityPostById(
  data: AppData,
  communityId: string,
  postId: string,
  actor: User,
): AppData {
  const target = data.communities.find((c) => c.id === communityId);
  if (!target) return data;
  const post = target.posts.find((p) => p.id === postId);
  if (!post) return data;
  if (!isSuperAdmin(actor) && target.ownerId !== actor.id && post.authorId !== actor.id) {
    return data;
  }
  return {
    ...data,
    communities: data.communities.map((c) =>
      c.id === communityId ? { ...c, posts: c.posts.filter((p) => p.id !== postId) } : c,
    ),
  };
}

// ---------- Notifications Pure Logic ----------
export function pushNotification(
  data: AppData,
  input: {
    recipientId: string;
    actorId: string;
    type: NotificationType;
    text: string;
    targetTab: TabId;
    targetId?: string;
  },
): AppData {
  if (!input.recipientId || input.recipientId === input.actorId) return data;
  const recipient = data.users.find((u) => u.id === input.recipientId);
  if (!recipient) return data;
  if (isUserBlocked(recipient, input.actorId)) return data;
  const prefs = getUserPreferences(recipient);
  if ((input.type === 'message' || input.type === 'call') && !prefs.notifyMessages) return data;
  if (
    (input.type === 'friend_request' || input.type === 'friend_accept') &&
    !prefs.notifyFriends
  ) {
    return data;
  }
  if (
    (input.type === 'like' ||
      input.type === 'comment' ||
      input.type === 'share' ||
      input.type === 'story_react') &&
    !prefs.notifyLikes
  ) {
    return data;
  }
  const notif: AppNotification = {
    id: `n_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    recipientId: input.recipientId,
    actorId: input.actorId,
    type: input.type,
    text: input.text,
    targetTab: input.targetTab,
    targetId: input.targetId,
    read: false,
    createdAt: new Date().toISOString(),
  };
  return {
    ...data,
    notifications: [notif, ...data.notifications].slice(0, 120),
  };
}

export function clearAllNotificationsForUser(data: AppData, userId: string): AppData {
  return {
    ...data,
    notifications: data.notifications.filter((n) => n.recipientId !== userId),
  };
}

export function playNotificationChime(enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.19);
    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 260);
  } catch {
    // Ignore autoplay or restricted audio context errors
  }
}

export function safeTriggerBrowserNotification(
  title: string,
  body: string,
  enabled: boolean,
): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    if (typeof Notification === 'undefined') return;
    if (Notification.permission !== 'granted') return;
    new Notification(title, { body, silent: true });
  } catch {
    // Ignore restricted iframe notification constructor errors
  }
}

export function markNotificationRead(data: AppData, notifId: string, userId: string): AppData {
  return {
    ...data,
    notifications: data.notifications.map((n) =>
      n.id === notifId && n.recipientId === userId ? { ...n, read: true } : n,
    ),
  };
}

export function markAllNotificationsRead(data: AppData, userId: string): AppData {
  return {
    ...data,
    notifications: data.notifications.map((n) =>
      n.recipientId === userId ? { ...n, read: true } : n,
    ),
  };
}

export function deleteNotificationById(data: AppData, notifId: string, userId: string): AppData {
  return {
    ...data,
    notifications: data.notifications.filter((n) => !(n.id === notifId && n.recipientId === userId)),
  };
}

export function getUnreadNotificationsCount(notifications: AppNotification[], userId: string): number {
  return notifications.filter((n) => n.recipientId === userId && !n.read).length;
}

// ---------- Saved Locations Pure Logic ----------
export function addSavedLocation(
  data: AppData,
  ownerId: string,
  loc: LocationData,
): AppData {
  if (!Number.isFinite(loc.lat) || !Number.isFinite(loc.lng)) return data;
  const item: SavedLocation = {
    id: `loc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    ownerId,
    lat: loc.lat,
    lng: loc.lng,
    accuracy: loc.accuracy,
    label: loc.label?.trim() || `${loc.lat.toFixed(4)}, ${loc.lng.toFixed(4)}`,
    createdAt: new Date().toISOString(),
  };
  return { ...data, savedLocations: [item, ...data.savedLocations] };
}

export function deleteSavedLocationById(data: AppData, locId: string, actor: User): AppData {
  const target = data.savedLocations.find((l) => l.id === locId);
  if (!target) return data;
  if (!isSuperAdmin(actor) && target.ownerId !== actor.id) return data;
  return { ...data, savedLocations: data.savedLocations.filter((l) => l.id !== locId) };
}

export function markConversationRead(data: AppData, currentUserId: string, peerId: string): AppData {
  return {
    ...data,
    messages: data.messages.map((m) =>
      m.senderId === peerId && m.receiverId === currentUserId ? { ...m, read: true } : m,
    ),
  };
}

export function getConversationMessages(
  messages: Message[],
  userA: string,
  userB: string,
): Message[] {
  return messages.filter(
    (m) =>
      (m.senderId === userA && m.receiverId === userB) ||
      (m.senderId === userB && m.receiverId === userA),
  );
}

// ---------- Profile, Preferences & Admin ----------
export function updateUserProfile(
  data: AppData,
  userId: string,
  patch: Partial<
    Pick<
      User,
      | 'fullName'
      | 'username'
      | 'bio'
      | 'location'
      | 'hometown'
      | 'workplace'
      | 'education'
      | 'relationshipStatus'
      | 'website'
      | 'languages'
      | 'interests'
      | 'dob'
      | 'gender'
      | 'avatarUrl'
      | 'coverUrl'
      | 'followSetting'
      | 'profileLocked'
      | 'professionalMode'
    >
  >,
): AppData {
  return {
    ...data,
    users: data.users.map((u) => {
      if (u.id !== userId) return u;
      // Super admin username identity stays protected
      const safeUsername =
        isSuperAdmin(u) ? u.username : patch.username !== undefined ? patch.username : u.username;
      return { ...u, ...patch, username: safeUsername };
    }),
  };
}

export function getProfileCompleteness(user: User): { percent: number; completed: number; total: number } {
  const checks = [
    Boolean(user.avatarUrl),
    Boolean(user.coverUrl),
    Boolean(user.bio?.trim()),
    Boolean(user.location?.trim()),
    Boolean(user.hometown?.trim()),
    Boolean(user.workplace?.trim()),
    Boolean(user.education?.trim()),
    Boolean(user.relationshipStatus),
    Boolean(user.website?.trim()),
    Boolean(user.languages?.trim()),
    Boolean(user.interests && user.interests.length > 0),
    Boolean(user.dob?.trim()),
  ];
  const completed = checks.filter(Boolean).length;
  const total = checks.length;
  return { percent: Math.round((completed / total) * 100), completed, total };
}

export function updateUserPreferences(
  data: AppData,
  userId: string,
  patch: Partial<UserPreferences>,
): AppData {
  return {
    ...data,
    users: data.users.map((u) =>
      u.id === userId
        ? {
            ...u,
            preferences: {
              ...getUserPreferences(u),
              ...patch,
            },
          }
        : u,
    ),
  };
}

export function toggleUserVerified(data: AppData, targetUserId: string, actor: User): AppData {
  if (!isSuperAdmin(actor)) return data;
  return {
    ...data,
    users: data.users.map((u) => (u.id === targetUserId ? { ...u, isVerified: !u.isVerified } : u)),
  };
}

export function toggleUserBanned(data: AppData, targetUserId: string, actor: User): AppData {
  if (!isSuperAdmin(actor)) return data;
  return {
    ...data,
    users: data.users.map((u) => {
      if (u.id !== targetUserId || isSuperAdmin(u)) return u;
      return { ...u, isBanned: !u.isBanned };
    }),
  };
}

export function setFollowSetting(
  data: AppData,
  userId: string,
  followSetting: FollowSetting,
): AppData {
  return updateUserProfile(data, userId, { followSetting });
}

export function computeAdminStats(data: AppData): AdminStats {
  return {
    totalUsers: data.users.length,
    verifiedUsers: data.users.filter((u) => u.isVerified).length,
    adminUsers: data.users.filter((u) => isSuperAdmin(u)).length,
    bannedUsers: data.users.filter((u) => u.isBanned).length,
    totalPosts: data.posts.length,
    totalMessages: data.messages.length,
    totalCommunities: data.communities.length,
  };
}

export function filterPosts(posts: Post[], users: User[], query: string): Post[] {
  const q = query.trim().toLowerCase();
  if (!q) return posts;
  const userMap = new Map(users.map((u) => [u.id, u]));
  return posts.filter((post) => {
    const author = userMap.get(post.authorId);
    return (
      post.text.toLowerCase().includes(q) ||
      (author && author.fullName.toLowerCase().includes(q)) ||
      (author && author.username.toLowerCase().includes(q))
    );
  });
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'L';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatRelativeTime(
  isoDate: string,
  lang: 'bn' | 'en',
  nowMs = Date.now(),
): string {
  const parsed = new Date(isoDate).getTime();
  if (!Number.isFinite(parsed)) return lang === 'bn' ? 'এইমাত্র' : 'Just now';
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 10) return lang === 'bn' ? 'এইমাত্র' : 'Just now';
  if (diffSec < 60) return lang === 'bn' ? `${diffSec} সেকেন্ড আগে` : `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return lang === 'bn' ? `${diffMin} মিনিট আগে` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return lang === 'bn' ? `${diffHr} ঘণ্টা আগে` : `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 30) return lang === 'bn' ? `${diffDays} দিন আগে` : `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  return lang === 'bn' ? `${diffMonths} মাস আগে` : `${diffMonths}mo ago`;
}

export function loadAppData(): AppData {
  const seed = createSeedData();
  try {
    const raw =
      window.localStorage.getItem(STORAGE_KEY) ||
      window.localStorage.getItem('litesms_com_state_v3') ||
      window.localStorage.getItem('litesms_com_state_v2') ||
      window.localStorage.getItem('litesms_com_state_v1');
    if (!raw) return seed;
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!Array.isArray(parsed.users) || !Array.isArray(parsed.posts)) {
      return seed;
    }
    const cleanUsers = parsed.users
      .filter((u) => !LEGACY_PREVIEW_USER_IDS.has(u.id))
      .map((u) => {
        const normalizedRole =
          u.username.trim().toLowerCase() === SUPER_ADMIN_USERNAME.toLowerCase() && u.id === 'u_zilani'
            ? ('superadmin' as const)
            : ('user' as const);
        return {
          ...u,
          role: normalizedRole,
          bio:
            typeof u.bio === 'string'
              ? u.bio.replace(/LiteSms\.Com/g, 'LikeMe.Com').replace(/\bLike Me\b/g, 'LikeMe.Com')
              : u.bio,
          blockedUserIds: Array.isArray(u.blockedUserIds) ? u.blockedUserIds : [],
          followingUserIds: Array.isArray(u.followingUserIds) ? u.followingUserIds : [],
          interests: Array.isArray(u.interests) ? u.interests : [],
          preferences: { ...DEFAULT_USER_PREFERENCES, ...(u.preferences || {}) },
        };
      });
    const validUsers = cleanUsers.length > 0 ? cleanUsers : seed.users;
    const validIds = new Set(validUsers.map((u) => u.id));
    const currentUserId =
      parsed.currentUserId && validIds.has(parsed.currentUserId) ? parsed.currentUserId : null;

    return {
      users: validUsers,
      posts: parsed.posts
        .filter((p) => validIds.has(p.authorId))
        .map((p) => ({
          ...p,
          text:
            typeof p.text === 'string'
              ? p.text.replace(/LiteSms\.Com/g, 'LikeMe.Com').replace(/\bLike Me\b/g, 'LikeMe.Com')
              : p.text,
        })),
      stories: Array.isArray(parsed.stories)
        ? parsed.stories
            .filter((s) => validIds.has(s.authorId))
            .map((s) => ({
              ...s,
              text:
                typeof s.text === 'string'
                  ? s.text.replace(/LiteSms\.Com/g, 'LikeMe.Com').replace(/\bLike Me\b/g, 'LikeMe.Com')
                  : s.text,
            }))
        : seed.stories,
      messages: Array.isArray(parsed.messages)
        ? parsed.messages.filter((m) => validIds.has(m.senderId) && validIds.has(m.receiverId))
        : [],
      friendRequests: Array.isArray(parsed.friendRequests)
        ? parsed.friendRequests.filter((r) => validIds.has(r.fromUserId) && validIds.has(r.toUserId))
        : [],
      gallery: Array.isArray(parsed.gallery)
        ? parsed.gallery.filter((g) => validIds.has(g.ownerId))
        : [],
      communities: Array.isArray(parsed.communities)
        ? parsed.communities.filter((c) => validIds.has(c.ownerId))
        : [],
      notifications: Array.isArray(parsed.notifications)
        ? parsed.notifications.filter(
            (n) => validIds.has(n.recipientId) && validIds.has(n.actorId),
          )
        : [],
      savedLocations: Array.isArray(parsed.savedLocations)
        ? parsed.savedLocations.filter((l) => validIds.has(l.ownerId))
        : [],
      language: parsed.language === 'en' ? 'en' : 'bn',
      currentUserId,
    };
  } catch {
    return seed;
  }
}

export function saveAppData(data: AppData): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
