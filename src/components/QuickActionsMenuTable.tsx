import type { Language, TabId, User } from '../types/litesms';
import { t } from '../utils/i18n';
import {
  Bell,
  Bookmark,
  Globe,
  GroupsPagesIcon,
  Home,
  MapPin,
  Menu,
  MessageCircle,
  Plus,
  Settings,
  Shield,
  UserPlus,
} from './Icons';

interface QuickActionsMenuTableProps {
  currentUser: User;
  activeTab: TabId;
  language: Language;
  isAdminUser: boolean;
  postsCount: number;
  storiesCount: number;
  friendsCount: number;
  unreadNotificationsCount: number;
  unreadMessagesCount: number;
  communitiesCount: number;
  savedPostsCount?: number;
  completenessPercent: number;
  onSelectTab: (tab: TabId) => void;
  onOpenCreatePost: () => void;
  onToggleLanguage: () => void;
}

export function QuickActionsMenuTable({
  currentUser,
  activeTab,
  language,
  isAdminUser,
  postsCount,
  storiesCount,
  friendsCount,
  unreadNotificationsCount,
  unreadMessagesCount,
  communitiesCount,
  savedPostsCount = 0,
  completenessPercent,
  onSelectTab,
  onOpenCreatePost,
  onToggleLanguage,
}: QuickActionsMenuTableProps) {
  return (
    <div className="ls-menu-table-wrap" aria-label={t(language, 'profileQuickTableTitle')}>
      <div className="ls-menu-table-head">
        <div className="ls-about-title-wrap">
          <Menu size={16} color="#1877F2" />
          <strong>{t(language, 'profileQuickTableTitle')}</strong>
        </div>
        <span className="ls-completeness-pct tabular">{completenessPercent}%</span>
      </div>

      <div className="ls-table-scroll">
        <table className="ls-profile-table ls-menu-compact-table">
          <thead>
            <tr>
              <th>{t(language, 'tableColFeature')}</th>
              <th>{t(language, 'tableColStatus')}</th>
              <th style={{ textAlign: 'right' }}>{t(language, 'tableColAction')}</th>
            </tr>
          </thead>
          <tbody>
            <tr className={activeTab === 'notifications' ? 'ls-tbl-row-active' : ''}>
              <td>
                <span className="ls-tbl-feature">
                  <span className="ls-plus-icon-box amber" style={{ width: 28, height: 28, borderRadius: 8 }}>
                    <Bell size={14} />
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
                  onClick={() => onSelectTab('notifications')}
                >
                  {t(language, 'openBtn')}
                </button>
              </td>
            </tr>

            <tr>
              <td>
                <span className="ls-tbl-feature">
                  <span className="ls-plus-icon-box blue" style={{ width: 28, height: 28, borderRadius: 8 }}>
                    <Plus size={14} />
                  </span>
                  <span>{t(language, 'postModalTitle')}</span>
                </span>
              </td>
              <td>
                <span className="ls-tbl-badge muted tabular">
                  {postsCount} {t(language, 'postsLabel')}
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

            <tr className={activeTab === 'feed' ? 'ls-tbl-row-active' : ''}>
              <td>
                <span className="ls-tbl-feature">
                  <span className="ls-plus-icon-box blue" style={{ width: 28, height: 28, borderRadius: 8 }}>
                    <Home size={14} />
                  </span>
                  <span>
                    {t(language, 'storiesTitle')} & {t(language, 'tabFeed')}
                  </span>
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
                  onClick={() => onSelectTab('feed')}
                >
                  {t(language, 'openBtn')}
                </button>
              </td>
            </tr>

            <tr className={activeTab === 'friends' ? 'ls-tbl-row-active' : ''}>
              <td>
                <span className="ls-tbl-feature">
                  <span className="ls-plus-icon-box green" style={{ width: 28, height: 28, borderRadius: 8 }}>
                    <UserPlus size={14} />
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
                  onClick={() => onSelectTab('friends')}
                >
                  {t(language, 'openBtn')}
                </button>
              </td>
            </tr>

            <tr className={activeTab === 'messenger' ? 'ls-tbl-row-active' : ''}>
              <td>
                <span className="ls-tbl-feature">
                  <span className="ls-plus-icon-box blue" style={{ width: 28, height: 28, borderRadius: 8 }}>
                    <MessageCircle size={14} />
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
                  onClick={() => onSelectTab('messenger')}
                >
                  {t(language, 'openBtn')}
                </button>
              </td>
            </tr>

            <tr className={activeTab === 'groups' ? 'ls-tbl-row-active' : ''}>
              <td>
                <span className="ls-tbl-feature">
                  <span className="ls-plus-icon-box green" style={{ width: 28, height: 28, borderRadius: 8 }}>
                    <GroupsPagesIcon size={15} strokeWidth={2} active={activeTab === 'groups'} />
                  </span>
                  <span>{t(language, 'tabGroups')}</span>
                </span>
              </td>
              <td>
                <span className="ls-tbl-badge muted tabular">
                  {communitiesCount} {t(language, 'tabGroups')}
                </span>
              </td>
              <td style={{ textAlign: 'right' }}>
                <button
                  type="button"
                  className="ls-btn ls-btn-light ls-btn-sm"
                  onClick={() => onSelectTab('groups')}
                >
                  {t(language, 'openBtn')}
                </button>
              </td>
            </tr>

            <tr className={activeTab === 'saved' ? 'ls-tbl-row-active' : ''}>
              <td>
                <span className="ls-tbl-feature">
                  <span className="ls-plus-icon-box blue" style={{ width: 28, height: 28, borderRadius: 8 }}>
                    <Bookmark size={14} fill={savedPostsCount > 0 ? 'currentColor' : 'none'} />
                  </span>
                  <span>{t(language, 'tabSaved')}</span>
                </span>
              </td>
              <td>
                <span className={`ls-tbl-badge tabular ${savedPostsCount > 0 ? 'green' : 'muted'}`}>
                  {savedPostsCount} {t(language, 'postsLabel')}
                </span>
              </td>
              <td style={{ textAlign: 'right' }}>
                <button
                  type="button"
                  className="ls-btn ls-btn-light ls-btn-sm"
                  onClick={() => onSelectTab('saved')}
                >
                  {t(language, 'openBtn')}
                </button>
              </td>
            </tr>

            <tr className={activeTab === 'map' ? 'ls-tbl-row-active' : ''}>
              <td>
                <span className="ls-tbl-feature">
                  <span className="ls-plus-icon-box teal" style={{ width: 28, height: 28, borderRadius: 8 }}>
                    <MapPin size={14} />
                  </span>
                  <span>{t(language, 'tabMap')}</span>
                </span>
              </td>
              <td>
                <span className="ls-tbl-badge muted">{currentUser.location}</span>
              </td>
              <td style={{ textAlign: 'right' }}>
                <button
                  type="button"
                  className="ls-btn ls-btn-light ls-btn-sm"
                  onClick={() => onSelectTab('map')}
                >
                  {t(language, 'openBtn')}
                </button>
              </td>
            </tr>

            <tr className={activeTab === 'settings' ? 'ls-tbl-row-active' : ''}>
              <td>
                <span className="ls-tbl-feature">
                  <span className="ls-plus-icon-box slate" style={{ width: 28, height: 28, borderRadius: 8 }}>
                    <Settings size={14} />
                  </span>
                  <span>{t(language, 'tabSettings')}</span>
                </span>
              </td>
              <td>
                <span className="ls-tbl-badge green">
                  {currentUser.profileLocked ? t(language, 'lockedNotice') : 'Public'}
                </span>
              </td>
              <td style={{ textAlign: 'right' }}>
                <button
                  type="button"
                  className="ls-btn ls-btn-light ls-btn-sm"
                  onClick={() => onSelectTab('settings')}
                >
                  {t(language, 'openBtn')}
                </button>
              </td>
            </tr>

            <tr>
              <td>
                <span className="ls-tbl-feature">
                  <span className="ls-plus-icon-box slate" style={{ width: 28, height: 28, borderRadius: 8 }}>
                    <Globe size={14} />
                  </span>
                  <span>{t(language, 'languageLabel')}</span>
                </span>
              </td>
              <td>
                <span className="ls-tbl-badge muted">{language === 'bn' ? 'বাংলা' : 'English'}</span>
              </td>
              <td style={{ textAlign: 'right' }}>
                <button
                  type="button"
                  className="ls-btn ls-btn-light ls-btn-sm"
                  onClick={onToggleLanguage}
                >
                  {language === 'bn' ? 'EN' : 'বাংলা'}
                </button>
              </td>
            </tr>

            {isAdminUser && (
              <tr className={activeTab === 'admin' ? 'ls-tbl-row-active' : ''}>
                <td>
                  <span className="ls-tbl-feature">
                    <span className="ls-plus-icon-box red" style={{ width: 28, height: 28, borderRadius: 8 }}>
                      <Shield size={14} />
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
                    onClick={() => onSelectTab('admin')}
                  >
                    {t(language, 'openBtn')}
                  </button>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
