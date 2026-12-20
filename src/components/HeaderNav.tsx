import { useEffect, useMemo, useRef, useState } from 'react';
import type { Community, Language, Post, TabId, User } from '../types/litesms';
import { t } from '../utils/i18n';
import { Avatar } from './Avatar';
import {
  Bell,
  Globe,
  Home,
  MapPin,
  Menu,
  MessageCircle,
  Plus,
  Search,
  Settings,
  Shield,
  SquarePlus,
  UserIcon,
  Users,
  UsersRound,
  VerifiedCheck,
  X,
} from './Icons';

interface HeaderNavProps {
  currentUser: User;
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenCreatePost: () => void;
  onViewProfile?: (userId: string) => void;
  users?: User[];
  posts?: Post[];
  communities?: Community[];
  isAdminUser: boolean;
  unreadCount: number;
  unreadNotificationsCount: number;
  pendingFriendsCount: number;
  language: Language;
  onToggleLanguage: () => void;
}

export function HeaderNav({
  currentUser,
  activeTab,
  onSelectTab,
  onOpenCreatePost,
  onViewProfile,
  users = [],
  posts = [],
  communities = [],
  isAdminUser,
  unreadCount,
  unreadNotificationsCount,
  pendingFriendsCount,
  language,
  onToggleLanguage,
}: HeaderNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);

  const menuWrapRef = useRef<HTMLDivElement | null>(null);
  const mobileMenuBtnRef = useRef<HTMLButtonElement | null>(null);
  const searchWrapRef = useRef<HTMLDivElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement | null>(null);

  const isMenuTabActive =
    activeTab === 'groups' || activeTab === 'map' || activeTab === 'settings';

  useEffect(() => {
    function onDocClick(ev: MouseEvent) {
      const target = ev.target as Node;
      if (
        menuWrapRef.current &&
        !menuWrapRef.current.contains(target) &&
        !(mobileMenuBtnRef.current && mobileMenuBtnRef.current.contains(target))
      ) {
        setMenuOpen(false);
      }
      if (searchWrapRef.current && !searchWrapRef.current.contains(target)) {
        setSearchFocused(false);
      }
    }
    function onKeyDown(ev: KeyboardEvent) {
      if (ev.key === 'Escape') {
        setMenuOpen(false);
        setSearchFocused(false);
        setMobileSearchOpen(false);
        searchInputRef.current?.blur();
      }
      if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'k') {
        ev.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      }
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  useEffect(() => {
    if (mobileSearchOpen) {
      window.setTimeout(() => mobileSearchInputRef.current?.focus(), 40);
    }
  }, [mobileSearchOpen]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!normalizedQuery) {
      return { people: [] as User[], posts: [] as Post[], communities: [] as Community[] };
    }
    const people = users
      .filter(
        (u) =>
          !u.isBanned &&
          (u.fullName.toLowerCase().includes(normalizedQuery) ||
            u.username.toLowerCase().includes(normalizedQuery) ||
            u.location.toLowerCase().includes(normalizedQuery)),
      )
      .slice(0, 4);

    const matchedPosts = posts
      .filter((p) => p.text.toLowerCase().includes(normalizedQuery))
      .slice(0, 3);

    const matchedCommunities = communities
      .filter(
        (c) =>
          c.name.toLowerCase().includes(normalizedQuery) ||
          c.category.toLowerCase().includes(normalizedQuery) ||
          c.description.toLowerCase().includes(normalizedQuery),
      )
      .slice(0, 3);

    return { people, posts: matchedPosts, communities: matchedCommunities };
  }, [normalizedQuery, users, posts, communities]);

  const hasAnyResults =
    searchResults.people.length > 0 ||
    searchResults.posts.length > 0 ||
    searchResults.communities.length > 0;

  function handlePickTab(tab: TabId) {
    setMenuOpen(false);
    setSearchFocused(false);
    setMobileSearchOpen(false);
    onSelectTab(tab);
  }

  function handlePickCreatePost() {
    setMenuOpen(false);
    onOpenCreatePost();
  }

  function handlePickPerson(userId: string) {
    setSearchFocused(false);
    setMobileSearchOpen(false);
    setSearchQuery('');
    if (onViewProfile) {
      onViewProfile(userId);
    } else {
      onSelectTab('friends');
    }
  }

  function renderSearchDropdown() {
    if (normalizedQuery.length === 0) return null;
    return (
      <div className="ls-search-popover" role="listbox" aria-label="Search results">
        {!hasAnyResults ? (
          <div className="ls-search-empty">{t(language, 'searchNoResults')}</div>
        ) : (
          <>
            {searchResults.people.length > 0 && (
              <div className="ls-search-group">
                <div className="ls-search-group-title">
                  {t(language, 'searchResultsPeople')}
                </div>
                {searchResults.people.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    className="ls-search-item"
                    onClick={() => handlePickPerson(u.id)}
                  >
                    <Avatar user={u} size={32} />
                    <span className="ls-search-item-meta">
                      <strong className="ls-post-name" style={{ fontSize: 13 }}>
                        <span className="ls-truncate">{u.fullName}</span>
                        {u.isVerified && <VerifiedCheck size={12} />}
                      </strong>
                      <small>{u.location}</small>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {searchResults.communities.length > 0 && (
              <div className="ls-search-group">
                <div className="ls-search-group-title">
                  {t(language, 'searchResultsCommunities')}
                </div>
                {searchResults.communities.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="ls-search-item"
                    onClick={() => {
                      setSearchQuery('');
                      handlePickTab('groups');
                    }}
                  >
                    <span
                      className="ls-plus-icon-box green"
                      style={{ width: 32, height: 32, borderRadius: 8 }}
                    >
                      <UsersRound size={15} />
                    </span>
                    <span className="ls-search-item-meta">
                      <strong className="ls-truncate" style={{ fontSize: 13 }}>
                        {c.name}
                      </strong>
                      <small>{c.category}</small>
                    </span>
                  </button>
                ))}
              </div>
            )}

            {searchResults.posts.length > 0 && (
              <div className="ls-search-group">
                <div className="ls-search-group-title">
                  {t(language, 'searchResultsPosts')}
                </div>
                {searchResults.posts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="ls-search-item"
                    onClick={() => {
                      setSearchQuery('');
                      handlePickTab('feed');
                    }}
                  >
                    <span
                      className="ls-plus-icon-box blue"
                      style={{ width: 32, height: 32, borderRadius: 8 }}
                    >
                      <Search size={14} />
                    </span>
                    <span className="ls-search-item-meta">
                      <strong className="ls-truncate" style={{ fontSize: 13 }}>
                        {p.text}
                      </strong>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    );
  }

  function renderMenuPopover(mobileAligned = false) {
    return (
      <div
        className={`ls-plus-menu ${mobileAligned ? 'mobile-left' : ''}`}
        role="menu"
        aria-label={t(language, 'menuTitle')}
      >
        <div className="ls-plus-menu-title">{t(language, 'menuTitle')}</div>

        <button
          type="button"
          role="menuitem"
          className="ls-plus-item"
          onClick={handlePickCreatePost}
        >
          <span className="ls-plus-icon-box blue">
            <Plus size={17} strokeWidth={2.4} />
          </span>
          <span className="ls-plus-text">
            <strong>{t(language, 'postModalTitle')}</strong>
            <small>{t(language, 'plusCreatePostDesc')}</small>
          </span>
        </button>

        <div className="ls-plus-sep" />

        <button
          type="button"
          role="menuitem"
          className={`ls-plus-item ${activeTab === 'groups' ? 'active' : ''}`}
          onClick={() => handlePickTab('groups')}
        >
          <span className="ls-plus-icon-box green">
            <UsersRound size={17} />
          </span>
          <span className="ls-plus-text">
            <strong>{t(language, 'tabGroups')}</strong>
            <small>{t(language, 'plusGroupsDesc')}</small>
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          className={`ls-plus-item ${activeTab === 'map' ? 'active' : ''}`}
          onClick={() => handlePickTab('map')}
        >
          <span className="ls-plus-icon-box teal">
            <MapPin size={17} />
          </span>
          <span className="ls-plus-text">
            <strong>{t(language, 'tabMap')}</strong>
            <small>{t(language, 'plusMapDesc')}</small>
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          className={`ls-plus-item ${activeTab === 'notifications' ? 'active' : ''}`}
          onClick={() => handlePickTab('notifications')}
        >
          <span className="ls-plus-icon-box amber">
            <Bell size={17} />
          </span>
          <span className="ls-plus-text">
            <strong>
              {t(language, 'tabNotifications')}
              {unreadNotificationsCount > 0 ? ` (${unreadNotificationsCount})` : ''}
            </strong>
            <small>
              {unreadNotificationsCount > 0
                ? `${unreadNotificationsCount} ${t(language, 'unreadLabel')}`
                : t(language, 'allCaughtUp')}
            </small>
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          className={`ls-plus-item ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => handlePickTab('settings')}
        >
          <span className="ls-plus-icon-box slate">
            <Settings size={17} />
          </span>
          <span className="ls-plus-text">
            <strong>{t(language, 'tabSettings')}</strong>
            <small>{t(language, 'plusSettingsDesc')}</small>
          </span>
        </button>

        <button
          type="button"
          role="menuitem"
          className="ls-plus-item"
          onClick={() => {
            onToggleLanguage();
            setMenuOpen(false);
          }}
        >
          <span className="ls-plus-icon-box slate">
            <Globe size={17} />
          </span>
          <span className="ls-plus-text">
            <strong>{t(language, 'languageLabel')}</strong>
            <small>{language === 'bn' ? 'Switch to English' : 'বাংলায় পরিবর্তন করুন'}</small>
          </span>
        </button>

        {isAdminUser && (
          <>
            <div className="ls-plus-sep" />
            <button
              type="button"
              role="menuitem"
              className={`ls-plus-item ${activeTab === 'admin' ? 'active' : ''}`}
              onClick={() => handlePickTab('admin')}
            >
              <span className="ls-plus-icon-box red">
                <Shield size={17} />
              </span>
              <span className="ls-plus-text">
                <strong>{t(language, 'adminBadgeBtn')}</strong>
                <small>Super Admin Panel</small>
              </span>
            </button>
          </>
        )}
      </div>
    );
  }

  return (
    <header className="ls-header">
      <div className="ls-topbar">
        <div className="ls-topbar-left">
          {/* Mobile left hamburger menu button (matches reference Image 1) */}
          <button
            ref={mobileMenuBtnRef}
            type="button"
            className={`ls-fb-icon-btn ls-mobile-menu-btn ${menuOpen || isMenuTabActive ? 'active' : ''}`}
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            aria-label={t(language, 'menuTitle')}
            title={t(language, 'menuTitle')}
          >
            {menuOpen ? <X size={22} strokeWidth={2.3} /> : <Menu size={23} strokeWidth={2.3} />}
          </button>

          <button
            type="button"
            className="ls-brand-inline"
            onClick={() => handlePickTab('feed')}
            aria-label="LikeMe.Com"
          >
            <span className="ls-logo-badge-sm" aria-hidden="true">
              LM
            </span>
            <span className="ls-brand-text">LikeMe.Com</span>
          </button>

          {/* Desktop Global Search Bar (Ctrl+K) */}
          <div className="ls-header-search-wrap" ref={searchWrapRef}>
            <Search size={15} className="ls-header-search-icon" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="search"
              className="ls-header-search-input"
              placeholder={t(language, 'searchAllPlaceholder')}
              aria-label={t(language, 'searchAllPlaceholder')}
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSearchFocused(true);
              }}
            />
            {searchQuery ? (
              <button
                type="button"
                className="ls-header-search-clear"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
              >
                <X size={13} />
              </button>
            ) : (
              <kbd className="ls-header-kbd" aria-hidden="true">
                Ctrl K
              </kbd>
            )}
            {searchFocused && renderSearchDropdown()}
          </div>
        </div>

        {/* Desktop center core navigation */}
        <nav className="ls-desktop-nav" aria-label="Primary navigation">
          <button
            type="button"
            className={`ls-desk-tab ${activeTab === 'feed' ? 'active' : ''}`}
            onClick={() => onSelectTab('feed')}
            title={t(language, 'tabFeed')}
          >
            <Home size={19} strokeWidth={activeTab === 'feed' ? 2.4 : 2} />
            <span>{t(language, 'tabFeed')}</span>
          </button>
          <button
            type="button"
            className={`ls-desk-tab ${activeTab === 'friends' ? 'active' : ''}`}
            onClick={() => onSelectTab('friends')}
            title={t(language, 'tabFriends')}
          >
            <Users size={19} strokeWidth={activeTab === 'friends' ? 2.4 : 2} />
            <span>{t(language, 'tabFriends')}</span>
            {pendingFriendsCount > 0 && (
              <span className="ls-nav-pill tabular">{pendingFriendsCount}</span>
            )}
          </button>
          <button
            type="button"
            className={`ls-desk-tab ${activeTab === 'messenger' ? 'active' : ''}`}
            onClick={() => onSelectTab('messenger')}
            title={t(language, 'tabMessenger')}
          >
            <MessageCircle size={19} strokeWidth={activeTab === 'messenger' ? 2.4 : 2} />
            <span>{t(language, 'tabMessenger')}</span>
            {unreadCount > 0 && (
              <span className="ls-nav-pill tabular">{unreadCount}</span>
            )}
          </button>
          <button
            type="button"
            className={`ls-desk-tab ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => onSelectTab('profile')}
            title={t(language, 'tabProfile')}
          >
            <UserIcon size={19} strokeWidth={activeTab === 'profile' ? 2.4 : 2} />
            <span>{t(language, 'tabProfile')}</span>
          </button>
        </nav>

        <div className="ls-topbar-actions">
          {/* Mobile Action Trio matching reference Image 1: [+] [Search] [Messenger] */}
          <button
            type="button"
            className="ls-fb-icon-btn ls-mobile-only-btn"
            onClick={handlePickCreatePost}
            aria-label={t(language, 'postModalTitle')}
            title={t(language, 'postModalTitle')}
          >
            <SquarePlus size={22} strokeWidth={2.15} />
          </button>
          <button
            type="button"
            className={`ls-fb-icon-btn ls-mobile-only-btn ${mobileSearchOpen ? 'active' : ''}`}
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label={t(language, 'searchAllPlaceholder')}
            title={t(language, 'searchAllPlaceholder')}
          >
            <Search size={21} strokeWidth={2.25} />
          </button>
          <button
            type="button"
            className={`ls-fb-icon-btn ls-bell-btn ls-mobile-only-btn ${activeTab === 'messenger' ? 'active' : ''}`}
            onClick={() => handlePickTab('messenger')}
            aria-label={t(language, 'tabMessenger')}
            title={t(language, 'tabMessenger')}
          >
            <MessageCircle
              size={22}
              strokeWidth={2.2}
              fill={activeTab === 'messenger' ? 'currentColor' : 'none'}
            />
            {unreadCount > 0 && (
              <span className="ls-bell-badge tabular">{unreadCount}</span>
            )}
          </button>

          {/* Desktop Right Controls */}
          <button
            type="button"
            className="ls-lang-compact ls-desk-only-btn"
            onClick={onToggleLanguage}
            aria-label={t(language, 'languageLabel')}
          >
            {language === 'bn' ? 'EN' : 'বাংলা'}
          </button>

          <button
            type="button"
            className="ls-icon-circle ls-desk-only-btn"
            onClick={handlePickCreatePost}
            aria-label={t(language, 'postModalTitle')}
            title={t(language, 'postModalTitle')}
          >
            <SquarePlus size={19} strokeWidth={2.2} />
          </button>

          <button
            type="button"
            className={`ls-icon-circle ls-bell-btn ls-desk-only-btn ${activeTab === 'notifications' ? 'active' : ''}`}
            onClick={() => handlePickTab('notifications')}
            aria-label={t(language, 'tabNotifications')}
            title={t(language, 'tabNotifications')}
          >
            <Bell size={18} strokeWidth={2.2} />
            {unreadNotificationsCount > 0 && (
              <span className="ls-bell-badge tabular">{unreadNotificationsCount}</span>
            )}
          </button>

          <div className="ls-plus-wrap ls-menu-popover-host" ref={menuWrapRef}>
            <button
              type="button"
              className={`ls-icon-circle ls-plus-trigger ls-desk-only-btn ${menuOpen || isMenuTabActive ? 'active' : ''}`}
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-expanded={menuOpen}
              aria-haspopup="menu"
              aria-label={t(language, 'menuTitle')}
              title={t(language, 'menuTitle')}
            >
              {menuOpen ? (
                <X size={19} strokeWidth={2.4} />
              ) : (
                <Menu size={20} strokeWidth={2.3} />
              )}
            </button>

            {menuOpen && renderMenuPopover(false)}
          </div>

          {isAdminUser && (
            <button
              type="button"
              className="ls-admin-header-btn ls-desk-only-btn"
              onClick={() => handlePickTab('admin')}
            >
              <Shield size={13} strokeWidth={2.3} />
              <span>{t(language, 'adminBadgeBtn')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile expandable search bar */}
      {mobileSearchOpen && (
        <div className="ls-mobile-search-bar">
          <div className="ls-mobile-search-inner">
            <Search size={16} className="ls-header-search-icon" aria-hidden="true" />
            <input
              ref={mobileSearchInputRef}
              type="search"
              className="ls-header-search-input"
              placeholder={t(language, 'searchAllPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              type="button"
              className="ls-header-search-clear"
              aria-label="Close search"
              onClick={() => {
                setMobileSearchOpen(false);
                setSearchQuery('');
              }}
            >
              <X size={13} />
            </button>
          </div>
          {renderSearchDropdown()}
        </div>
      )}

      {/* Mobile / Tablet 5-Icon Bar matching reference Image 1: Home | Groups | Friends | Notifications | Avatar Profile */}
      <nav className="ls-mobile-icon-bar" aria-label="Mobile navigation">
        <button
          type="button"
          className={`ls-mob-icon-tab ${activeTab === 'feed' ? 'active' : ''}`}
          onClick={() => onSelectTab('feed')}
          aria-label={t(language, 'tabFeed')}
          aria-current={activeTab === 'feed' ? 'page' : undefined}
        >
          <span className="ls-mob-icon-wrap">
            <Home
              size={24}
              strokeWidth={activeTab === 'feed' ? 2.5 : 2}
              fill={activeTab === 'feed' ? 'currentColor' : 'none'}
            />
          </span>
        </button>

        <button
          type="button"
          className={`ls-mob-icon-tab ${activeTab === 'groups' ? 'active' : ''}`}
          onClick={() => onSelectTab('groups')}
          aria-label={t(language, 'tabGroups')}
          aria-current={activeTab === 'groups' ? 'page' : undefined}
        >
          <span className="ls-mob-icon-wrap">
            <UsersRound size={24} strokeWidth={activeTab === 'groups' ? 2.4 : 2} />
            {communities.length > 0 && (
              <span className="ls-mob-red-badge tabular">{communities.length}</span>
            )}
          </span>
        </button>

        <button
          type="button"
          className={`ls-mob-icon-tab ${activeTab === 'friends' ? 'active' : ''}`}
          onClick={() => onSelectTab('friends')}
          aria-label={t(language, 'tabFriends')}
          aria-current={activeTab === 'friends' ? 'page' : undefined}
        >
          <span className="ls-mob-icon-wrap">
            <Users size={24} strokeWidth={activeTab === 'friends' ? 2.4 : 2} />
            {pendingFriendsCount > 0 && (
              <span className="ls-mob-red-badge tabular">{pendingFriendsCount}</span>
            )}
          </span>
        </button>

        <button
          type="button"
          className={`ls-mob-icon-tab ${activeTab === 'notifications' ? 'active' : ''}`}
          onClick={() => onSelectTab('notifications')}
          aria-label={t(language, 'tabNotifications')}
          aria-current={activeTab === 'notifications' ? 'page' : undefined}
        >
          <span className="ls-mob-icon-wrap">
            <Bell
              size={24}
              strokeWidth={activeTab === 'notifications' ? 2.4 : 2}
              fill={activeTab === 'notifications' ? 'currentColor' : 'none'}
            />
            {unreadNotificationsCount > 0 && (
              <span className="ls-mob-red-badge tabular">{unreadNotificationsCount}</span>
            )}
          </span>
        </button>

        <button
          type="button"
          className={`ls-mob-icon-tab ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => onSelectTab('profile')}
          aria-label={t(language, 'tabProfile')}
          aria-current={activeTab === 'profile' ? 'page' : undefined}
        >
          <span className={`ls-mob-avatar-ring ${activeTab === 'profile' ? 'active' : ''}`}>
            <Avatar user={currentUser} size={28} />
          </span>
        </button>
      </nav>
    </header>
  );
}
