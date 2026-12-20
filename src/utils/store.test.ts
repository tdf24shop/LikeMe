import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addCommunityPost,
  addPost,
  addPostComment,
  addSavedLocation,
  addStory,
  attemptLogin,
  changeUserPassword,
  claimUserPassword,
  clearSavedPosts,
  computeAdminStats,
  createCommunity,
  createSeedData,
  deleteCommunityById,
  deleteCommunityPostById,
  deleteNotificationById,
  deletePostById,
  deleteSavedLocationById,
  deleteStoryById,
  filterPosts,
  formatCallDuration,
  getActiveStories,
  getConversationMessages,
  getFriendsIds,
  getFriendshipState,
  getSavedPosts,
  getUnreadNotificationsCount,
  getUserPreferences,
  incrementPostShare,
  isAdmin,
  isPostSaved,
  isSuperAdmin,
  isValidSafeAudioUrl,
  isValidSafeUrl,
  logCallEvent,
  markAllNotificationsRead,
  markNotificationRead,
  markStoryViewed,
  pushNotification,
  reactToStory,
  registerNewUser,
  removeFriendOrRequest,
  respondFriendRequest,
  sendChatMessage,
  sendFriendRequest,
  sendLocationMessage,
  toggleSavePost,
  sendPhotoMessage,
  sendVoiceMessage,
  toggleCommunityMembership,
  toggleCommunityPostLike,
  togglePostLike,
  toggleUserBanned,
  clearAllNotificationsForUser,
  formatRelativeTime,
  getMutualFriendsCount,
  getProfileCompleteness,
  isFollowingUser,
  isUserBlocked,
  toggleBlockUser,
  toggleFollowUser,
  toggleUserVerified,
  updateUserPreferences,
  updateUserProfile,
} from './store';

test('seed data contains only superadmin Zilani Ahamed with no preview accounts or plaintext password', () => {
  const data = createSeedData();
  assert.equal(data.users.length, 1);
  const zilani = data.users[0];
  assert.equal(zilani.username, 'Zilani Ahamed');
  assert.equal(zilani.role, 'superadmin');
  assert.equal(zilani.isVerified, true);
  assert.equal(zilani.passwordHash, null);
  assert.equal(isAdmin(zilani), true);
  assert.equal(data.messages.length, 0);
  assert.equal(data.friendRequests.length, 0);
  assert.equal(data.communities.length, 0);
  assert.equal(data.notifications.length, 0);
  assert.equal(data.savedLocations.length, 0);
});

test('first-run claim sets hashed password, authenticates, and password change validates current hash', () => {
  const initial = createSeedData();
  const firstAttempt = attemptLogin(initial, 'Zilani Ahamed', 'any');
  assert.equal(firstAttempt.ok, false);
  if (!firstAttempt.ok) assert.equal(firstAttempt.reason, 'needs_claim');

  const claimed = claimUserPassword(initial, 'u_zilani', 'StrongPass#1');
  assert.equal(attemptLogin(claimed, 'Zilani Ahamed', 'wrong').ok, false);
  assert.equal(attemptLogin(claimed, 'Zilani Ahamed', 'StrongPass#1').ok, true);

  const badChange = changeUserPassword(claimed, 'u_zilani', 'wrongOld', 'NewPass#2');
  assert.equal(badChange.ok, false);

  const okChange = changeUserPassword(claimed, 'u_zilani', 'StrongPass#1', 'NewPass#2');
  assert.equal(okChange.ok, true);
  if (okChange.ok) {
    assert.equal(attemptLogin(okChange.data, 'Zilani Ahamed', 'NewPass#2').ok, true);
  }
});

test('registration, posts, friends, messenger, and voice/video call event logging work end-to-end', () => {
  let data = createSeedData();
  const reg = registerNewUser(data, {
    firstName: 'Karim',
    lastName: 'Khan',
    contact: '01711111111',
    password: 'password123',
    dob: '2000-01-01',
    gender: 'male',
  });
  assert.equal(reg.ok, true);
  if (!reg.ok) return;
  data = reg.data;
  const karim = reg.user;
  const zilani = data.users.find((u) => u.id === 'u_zilani')!;

  // Admin exclusivity check
  assert.equal(isSuperAdmin(zilani), true);
  assert.equal(isSuperAdmin(karim), false);
  assert.equal(isSuperAdmin({ ...karim, role: 'admin' }), false);

  // Post workflow
  const initialPosts = data.posts.length;
  data = addPost(data, karim.id, 'Hello LiteSms from profile!');
  assert.equal(data.posts.length, initialPosts + 1);
  const newPost = data.posts[0];
  data = togglePostLike(data, newPost.id, zilani.id);
  data = addPostComment(data, newPost.id, zilani.id, 'Welcome!');
  data = incrementPostShare(data, newPost.id);
  assert.equal(data.posts[0].likedBy.length, 1);
  assert.equal(data.posts[0].comments.length, 1);
  assert.equal(data.posts[0].sharesCount, 1);
  assert.ok(filterPosts(data.posts, data.users, 'profile').length >= 1);

  // Zilani can verify, ban, and delete any post
  data = toggleUserVerified(data, karim.id, zilani);
  assert.equal(data.users.find((u) => u.id === karim.id)!.isVerified, true);
  assert.equal(deletePostById(data, newPost.id, karim).posts.length, initialPosts);
  data = addPost(data, karim.id, 'Second post');
  data = toggleUserBanned(data, karim.id, zilani);
  assert.equal(attemptLogin(data, karim.contact, 'password123').ok, false);

  // Friends workflow
  data = sendFriendRequest(data, karim.id, zilani.id);
  assert.equal(getFriendshipState(data.friendRequests, zilani.id, karim.id), 'incoming');
  data = respondFriendRequest(data, zilani.id, karim.id, 'accept');
  assert.equal(getFriendsIds(data.friendRequests, zilani.id).length, 1);
  data = removeFriendOrRequest(data, zilani.id, karim.id);
  assert.equal(getFriendshipState(data.friendRequests, zilani.id, karim.id), 'none');

  // Messenger & Call log
  data = sendChatMessage(data, zilani.id, karim.id, 'Hi Karim!');
  data = logCallEvent(data, zilani.id, karim.id, 'video', 75);
  const thread = getConversationMessages(data.messages, zilani.id, karim.id);
  assert.equal(thread.length, 2);
  assert.equal(thread[1].kind, 'call');
  assert.equal(thread[1].callType, 'video');
  assert.equal(formatCallDuration(75), '01:15');

  // Preferences
  data = updateUserPreferences(data, zilani.id, { twoFactorEnabled: true, dataSaver: true });
  const prefs = getUserPreferences(data.users.find((u) => u.id === zilani.id));
  assert.equal(prefs.twoFactorEnabled, true);
  assert.equal(prefs.dataSaver, true);

  const stats = computeAdminStats(data);
  assert.equal(stats.totalUsers, 2);
  assert.equal(stats.bannedUsers, 1);
});

test('stories support creation, viewing, reactions, safe URL check, and owner/Zilani deletion', () => {
  let data = createSeedData();
  const reg = registerNewUser(data, {
    firstName: 'Maya',
    lastName: 'Roy',
    contact: '01822222222',
    password: 'password123',
    dob: '1998-04-04',
    gender: 'female',
  });
  assert.equal(reg.ok, true);
  if (!reg.ok) return;
  data = reg.data;
  const maya = reg.user;
  const zilani = data.users.find((u) => u.id === 'u_zilani')!;

  const initialCount = getActiveStories(data.stories).length;
  data = addStory(data, maya.id, 'Evening sky!', 'https://example.com/sky.jpg');
  assert.equal(getActiveStories(data.stories).length, initialCount + 1);
  const story = data.stories[0];

  data = markStoryViewed(data, story.id, zilani.id);
  assert.ok(data.stories[0].viewedBy.includes(zilani.id));

  data = reactToStory(data, story.id, zilani.id, '❤️');
  assert.equal(data.stories[0].reactions[0].emoji, '❤️');

  // Maya cannot delete Zilani's welcome story, but Zilani can delete Maya's story
  const welcomeId = data.stories.find((s) => s.authorId === 'u_zilani')!.id;
  assert.equal(deleteStoryById(data, welcomeId, maya).stories.length, initialCount + 1);
  assert.equal(deleteStoryById(data, story.id, zilani).stories.length, initialCount);

  assert.equal(isValidSafeUrl('javascript:alert(1)'), false);
  assert.equal(isValidSafeUrl('data:image/jpeg;base64,AAAA'), true);
});

test('groups, pages, notifications, voice/photo/location messages, and saved locations work cleanly', () => {
  let data = createSeedData();
  const reg = registerNewUser(data, {
    firstName: 'Sadia',
    lastName: 'Islam',
    contact: '01933333333',
    password: 'password123',
    dob: '1999-09-09',
    gender: 'female',
  });
  assert.equal(reg.ok, true);
  if (!reg.ok) return;
  data = reg.data;
  const sadia = reg.user;
  const zilani = data.users.find((u) => u.id === 'u_zilani')!;

  // Groups & Pages
  data = createCommunity(data, zilani.id, {
    kind: 'group',
    name: 'Dhaka Tech',
    category: 'tech',
    description: 'Discuss software and mobile.',
  });
  data = createCommunity(data, sadia.id, {
    kind: 'page',
    name: 'Sadia Studio',
    category: 'business',
    description: 'Creative updates.',
  });
  assert.equal(data.communities.length, 2);
  const grp = data.communities.find((c) => c.kind === 'group')!;
  const pg = data.communities.find((c) => c.kind === 'page')!;

  data = toggleCommunityMembership(data, grp.id, sadia.id);
  assert.equal(data.communities.find((c) => c.id === grp.id)!.memberIds.length, 2);

  data = addCommunityPost(data, grp.id, sadia.id, 'First group post');
  const gp = data.communities.find((c) => c.id === grp.id)!.posts[0];
  data = toggleCommunityPostLike(data, grp.id, gp.id, zilani.id);
  assert.equal(data.communities.find((c) => c.id === grp.id)!.posts[0].likedBy.length, 1);

  // Sadia cannot delete Zilani's group, Zilani can delete Sadia's page & any post
  assert.equal(deleteCommunityById(data, grp.id, sadia).communities.length, 2);
  data = deleteCommunityPostById(data, grp.id, gp.id, zilani);
  assert.equal(data.communities.find((c) => c.id === grp.id)!.posts.length, 0);
  data = deleteCommunityById(data, pg.id, zilani);
  assert.equal(data.communities.length, 1);

  // Notifications
  data = pushNotification(data, {
    recipientId: zilani.id,
    actorId: sadia.id,
    type: 'like',
    text: 'liked your post.',
    targetTab: 'feed',
  });
  // Self-notifications are skipped
  data = pushNotification(data, {
    recipientId: zilani.id,
    actorId: zilani.id,
    type: 'like',
    text: 'self',
    targetTab: 'feed',
  });
  assert.equal(getUnreadNotificationsCount(data.notifications, zilani.id), 1);
  const nId = data.notifications[0].id;
  data = markNotificationRead(data, nId, zilani.id);
  assert.equal(getUnreadNotificationsCount(data.notifications, zilani.id), 0);
  data = pushNotification(data, {
    recipientId: zilani.id,
    actorId: sadia.id,
    type: 'message',
    text: 'sent a message',
    targetTab: 'messenger',
  });
  data = markAllNotificationsRead(data, zilani.id);
  assert.equal(getUnreadNotificationsCount(data.notifications, zilani.id), 0);
  data = deleteNotificationById(data, nId, zilani.id);
  assert.equal(data.notifications.length, 1);

  // Voice, Photo, Location messages & audio validation
  assert.equal(isValidSafeAudioUrl('data:audio/webm;codecs=opus;base64,GkXf'), true);
  assert.equal(isValidSafeAudioUrl('javascript:alert(1)'), false);
  data = sendVoiceMessage(data, sadia.id, zilani.id, 'data:audio/webm;base64,GkXf', 8);
  data = sendPhotoMessage(data, sadia.id, zilani.id, 'https://example.com/p.jpg', 'Nice');
  data = sendLocationMessage(data, sadia.id, zilani.id, { lat: 23.8103, lng: 90.4125, label: 'Dhaka' });
  const richThread = getConversationMessages(data.messages, sadia.id, zilani.id);
  assert.equal(richThread.length, 3);
  assert.equal(richThread[0].kind, 'voice');
  assert.equal(richThread[1].kind, 'photo');
  assert.equal(richThread[2].kind, 'location');

  // Saved Locations CRUD
  data = addSavedLocation(data, zilani.id, { lat: 23.8103, lng: 90.4125, label: 'HQ' });
  assert.equal(data.savedLocations.length, 1);
  const pinId = data.savedLocations[0].id;
  assert.equal(deleteSavedLocationById(data, pinId, sadia).savedLocations.length, 1);
  assert.equal(deleteSavedLocationById(data, pinId, zilani).savedLocations.length, 0);
});

test('LikeMe.Com profile completeness, live time, mutual friends, follow/block, notification filtering, and audio codecs', () => {
  let data = createSeedData();
  const r1 = registerNewUser(data, {
    firstName: 'A',
    lastName: 'One',
    contact: '01600000001',
    password: 'password123',
    dob: '1995-01-01',
    gender: 'male',
  });
  assert.equal(r1.ok, true);
  if (!r1.ok) return;
  data = r1.data;
  const u1 = r1.user;

  const r2 = registerNewUser(data, {
    firstName: 'B',
    lastName: 'Two',
    contact: '01600000002',
    password: 'password123',
    dob: '1996-02-02',
    gender: 'female',
  });
  assert.equal(r2.ok, true);
  if (!r2.ok) return;
  data = r2.data;
  const u2 = r2.user;

  // Zilani is mutual friend between u1 and u2
  data = sendFriendRequest(data, u1.id, 'u_zilani');
  data = respondFriendRequest(data, 'u_zilani', u1.id, 'accept');
  data = sendFriendRequest(data, u2.id, 'u_zilani');
  data = respondFriendRequest(data, 'u_zilani', u2.id, 'accept');
  assert.equal(getMutualFriendsCount(data.friendRequests, u1.id, u2.id), 1);

  // Follow/Unfollow
  data = toggleFollowUser(data, u1.id, u2.id);
  assert.equal(isFollowingUser(data.users.find((u) => u.id === u1.id), u2.id), true);
  data = toggleFollowUser(data, u1.id, u2.id);
  assert.equal(isFollowingUser(data.users.find((u) => u.id === u1.id), u2.id), false);

  // Block user removes friendship & suppresses notifications
  data = toggleBlockUser(data, u1.id, u2.id);
  assert.equal(isUserBlocked(data.users.find((u) => u.id === u1.id), u2.id), true);
  data = pushNotification(data, {
    recipientId: u1.id,
    actorId: u2.id,
    type: 'message',
    text: 'blocked msg',
    targetTab: 'messenger',
  });
  assert.equal(getUnreadNotificationsCount(data.notifications, u1.id), 0);
  data = toggleBlockUser(data, u1.id, u2.id);
  assert.equal(isUserBlocked(data.users.find((u) => u.id === u1.id), u2.id), false);

  // Notification preference respected & clearAll works
  data = updateUserPreferences(data, u1.id, { notifyLikes: false });
  data = pushNotification(data, {
    recipientId: u1.id,
    actorId: u2.id,
    type: 'like',
    text: 'should skip',
    targetTab: 'feed',
  });
  assert.equal(getUnreadNotificationsCount(data.notifications, u1.id), 0);
  data = pushNotification(data, {
    recipientId: u1.id,
    actorId: u2.id,
    type: 'message',
    text: 'allowed msg',
    targetTab: 'messenger',
  });
  assert.equal(getUnreadNotificationsCount(data.notifications, u1.id), 1);
  data = clearAllNotificationsForUser(data, u1.id);
  assert.equal(getUnreadNotificationsCount(data.notifications, u1.id), 0);

  // Profile completeness & extended About update
  data = updateUserProfile(data, u1.id, {
    workplace: 'LikeMe.Com Studio',
    education: 'BUET',
    hometown: 'Sylhet',
    relationshipStatus: 'single',
    interests: ['Coding', 'Music'],
  });
  const updatedU1 = data.users.find((u) => u.id === u1.id)!;
  assert.ok(getProfileCompleteness(updatedU1).percent >= 60);

  // Live relative time precision
  const baseNow = Date.now();
  assert.equal(formatRelativeTime(new Date(baseNow - 4000).toISOString(), 'en', baseNow), 'Just now');
  assert.equal(formatRelativeTime(new Date(baseNow - 22000).toISOString(), 'en', baseNow), '22s ago');
  assert.equal(formatRelativeTime(new Date(baseNow - 22000).toISOString(), 'bn', baseNow), '22 সেকেন্ড আগে');

  // Expanded safe audio URLs
  assert.equal(isValidSafeAudioUrl('data:audio/mp4;base64,AAAA'), true);
  assert.equal(isValidSafeAudioUrl('data:audio/x-m4a;base64,AAAA'), true);
  assert.equal(isValidSafeAudioUrl('data:audio/webm;codecs=opus;base64,GkXf'), true);
  assert.equal(isValidSafeAudioUrl('data:text/html;base64,AAAA'), false);
});

test('bookmarks support saving, unsaving, ordering, clearing, and cleanup on post delete', () => {
  let data = createSeedData();
  const zilani = data.users.find((u) => u.id === 'u_zilani')!;
  const initialPostId = data.posts[0].id;

  data = addPost(data, zilani.id, 'Second post to save');
  const secondPostId = data.posts[0].id;

  assert.equal(isPostSaved(zilani, initialPostId), false);
  data = toggleSavePost(data, zilani.id, initialPostId);
  data = toggleSavePost(data, zilani.id, secondPostId);

  let updatedUser = data.users.find((u) => u.id === zilani.id)!;
  assert.equal(isPostSaved(updatedUser, initialPostId), true);
  assert.equal(isPostSaved(updatedUser, secondPostId), true);
  // Most recently saved comes first
  assert.deepEqual(
    getSavedPosts(data, updatedUser).map((p) => p.id),
    [secondPostId, initialPostId],
  );

  // Deleting a saved post cleans it from savedPostIds
  data = deletePostById(data, secondPostId, updatedUser);
  updatedUser = data.users.find((u) => u.id === zilani.id)!;
  assert.equal(isPostSaved(updatedUser, secondPostId), false);
  assert.deepEqual(
    getSavedPosts(data, updatedUser).map((p) => p.id),
    [initialPostId],
  );

  // Toggling again removes it; clearSavedPosts empties all
  data = toggleSavePost(data, zilani.id, initialPostId);
  updatedUser = data.users.find((u) => u.id === zilani.id)!;
  assert.equal(getSavedPosts(data, updatedUser).length, 0);

  data = toggleSavePost(data, zilani.id, initialPostId);
  data = clearSavedPosts(data, zilani.id);
  updatedUser = data.users.find((u) => u.id === zilani.id)!;
  assert.equal(getSavedPosts(data, updatedUser).length, 0);
});


