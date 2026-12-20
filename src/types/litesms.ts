export type Language = 'bn' | 'en';

export type UserRole = 'superadmin' | 'admin' | 'user';

export type Gender = 'male' | 'female' | 'other';

export type RelationshipStatus =
  | ''
  | 'single'
  | 'in_relationship'
  | 'engaged'
  | 'married'
  | 'complicated';

export type TabId =
  | 'feed'
  | 'friends'
  | 'groups'
  | 'saved'
  | 'notifications'
  | 'messenger'
  | 'map'
  | 'profile'
  | 'settings'
  | 'admin';

export type FollowSetting = 'everyone' | 'friends' | 'nobody';

export type PrivacyAudience = 'everyone' | 'friends' | 'nobody';

export type FriendRequestStatus = 'pending' | 'accepted' | 'declined';

export type CallType = 'voice' | 'video';

export type MessageKind = 'text' | 'call' | 'voice' | 'photo' | 'location';

export type CommunityKind = 'group' | 'page';

export type NotificationType =
  | 'like'
  | 'comment'
  | 'share'
  | 'friend_request'
  | 'friend_accept'
  | 'message'
  | 'call'
  | 'story_react'
  | 'group_post'
  | 'group_join';

export interface LocationData {
  lat: number;
  lng: number;
  label?: string;
  accuracy?: number;
}

export interface SavedLocation {
  id: string;
  ownerId: string;
  lat: number;
  lng: number;
  accuracy?: number;
  label: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  text: string;
  imageUrl?: string;
  createdAt: string;
  likedBy: string[];
}

export interface Community {
  id: string;
  kind: CommunityKind;
  name: string;
  category: string;
  description: string;
  coverColor: string;
  coverUrl?: string;
  ownerId: string;
  memberIds: string[];
  posts: CommunityPost[];
  createdAt: string;
}

export interface AppNotification {
  id: string;
  recipientId: string;
  actorId: string;
  type: NotificationType;
  text: string;
  targetTab: TabId;
  targetId?: string;
  read: boolean;
  createdAt: string;
}

export interface FriendRequest {
  id: string;
  fromUserId: string;
  toUserId: string;
  status: FriendRequestStatus;
  createdAt: string;
}

export interface GalleryItem {
  id: string;
  ownerId: string;
  imageUrl: string;
  caption: string;
  createdAt: string;
}

export interface StoryReaction {
  userId: string;
  emoji: string;
}

export interface Story {
  id: string;
  authorId: string;
  text: string;
  imageUrl?: string;
  bgGradient: string;
  createdAt: string;
  expiresAt: string;
  viewedBy: string[];
  reactions: StoryReaction[];
}

export interface UserPreferences {
  whoCanFriend: PrivacyAudience;
  whoCanMessage: PrivacyAudience;
  showOnlineStatus: boolean;
  profileDiscovery: boolean;
  notifyMessages: boolean;
  notifyFriends: boolean;
  notifyLikes: boolean;
  soundEnabled: boolean;
  twoFactorEnabled: boolean;
  dataSaver: boolean;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  fullName: string;
  username: string;
  contact: string; // mobile or email
  passwordHash: string | null; // null indicates first-run claimable account
  dob: string;
  gender: Gender;
  role: UserRole;
  isVerified: boolean;
  isBanned: boolean;
  avatarUrl?: string;
  coverUrl?: string;
  avatarColor: string;
  bio: string;
  location: string;
  hometown?: string;
  workplace?: string;
  education?: string;
  relationshipStatus?: RelationshipStatus;
  website?: string;
  languages?: string;
  interests?: string[];
  joinedDate: string;
  followersCount: number;
  followingCount: number;
  followSetting: FollowSetting;
  profileLocked: boolean;
  professionalMode: boolean;
  blockedUserIds?: string[];
  followingUserIds?: string[];
  savedPostIds?: string[];
  preferences?: UserPreferences;
}

export interface Comment {
  id: string;
  authorId: string;
  text: string;
  createdAt: string;
}

export interface Post {
  id: string;
  authorId: string;
  text: string;
  imageUrl?: string;
  bgGradient?: string;
  location?: LocationData;
  createdAt: string;
  likedBy: string[];
  comments: Comment[];
  sharesCount: number;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  text: string;
  kind?: MessageKind;
  callType?: CallType;
  callDurationSec?: number;
  mediaUrl?: string;
  audioDurationSec?: number;
  location?: LocationData;
  createdAt: string;
  read: boolean;
}

export interface AppData {
  users: User[];
  posts: Post[];
  stories: Story[];
  messages: Message[];
  friendRequests: FriendRequest[];
  gallery: GalleryItem[];
  communities: Community[];
  notifications: AppNotification[];
  savedLocations: SavedLocation[];
  language: Language;
  currentUserId: string | null;
}

export interface AdminStats {
  totalUsers: number;
  verifiedUsers: number;
  adminUsers: number;
  bannedUsers: number;
  totalPosts: number;
  totalMessages: number;
  totalCommunities: number;
}

export interface RegistrationInput {
  firstName: string;
  lastName: string;
  contact: string;
  password: string;
  dob: string;
  gender: Gender;
}
