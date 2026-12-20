import { useState, type FormEvent } from 'react';
import type {
  FollowSetting,
  Language,
  PrivacyAudience,
  User,
  UserPreferences,
} from '../types/litesms';
import { t } from '../utils/i18n';
import { getUserPreferences } from '../utils/store';
import {
  Bell,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
  VerifiedCheck,
  Wifi,
  X,
} from './Icons';
import { AppsGeyserExportModal } from './AppsGeyserExportModal';

interface SettingsViewProps {
  currentUser: User;
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onFollowSettingChange: (setting: FollowSetting) => void;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onChangePassword: (
    currentPassword: string,
    newPassword: string,
  ) => { ok: boolean; errorText?: string };
  onToggleLock: () => void;
  onToggleProfessional: () => void;
  onCopyProfileLink: () => void;
  onDownloadMyData: () => void;
  onLogout: () => void;
  onNotify: (text: string) => void;
}

export function SettingsView({
  currentUser,
  language,
  onChangeLanguage,
  onFollowSettingChange,
  onUpdatePreferences,
  onChangePassword,
  onToggleLock,
  onToggleProfessional,
  onCopyProfileLink,
  onDownloadMyData,
  onLogout,
  onNotify,
}: SettingsViewProps) {
  const prefs = getUserPreferences(currentUser);
  const [showPwModal, setShowPwModal] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [pwError, setPwError] = useState('');

  function handlePwSubmit(e: FormEvent) {
    e.preventDefault();
    setPwError('');
    if (newPw.length < 6) {
      setPwError(t(language, 'errPasswordShort'));
      return;
    }
    if (newPw !== confirmPw) {
      setPwError(t(language, 'errPasswordMismatch'));
      return;
    }
    const res = onChangePassword(currentPw, newPw);
    if (!res.ok) {
      setPwError(res.errorText || t(language, 'errWrongCurrentPassword'));
      return;
    }
    setCurrentPw('');
    setNewPw('');
    setConfirmPw('');
    setShowPwModal(false);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Core Profile Settings */}
      <section className="ls-card">
        <div className="ls-card-header">
          <h2 className="ls-card-title">{t(language, 'settingsTitle')}</h2>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <label htmlFor="follow-select" className="ls-setting-title">
              {t(language, 'followSettings')}
            </label>
          </div>
          <select
            id="follow-select"
            className="ls-select"
            style={{ width: 'auto', minWidth: 150, padding: '7px 10px', fontSize: 13 }}
            value={currentUser.followSetting}
            onChange={(e) => onFollowSettingChange(e.target.value as FollowSetting)}
          >
            <option value="everyone">{t(language, 'followEveryone')}</option>
            <option value="friends">{t(language, 'followFriends')}</option>
            <option value="nobody">{t(language, 'followNobody')}</option>
          </select>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'verifiedStatus')}</div>
            <div className="ls-setting-desc" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              {currentUser.isVerified && <VerifiedCheck size={14} />}
              <span>
                {currentUser.isVerified
                  ? t(language, 'verifiedYes')
                  : t(language, 'verifiedNo')}
              </span>
            </div>
          </div>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'lockProfile')}</div>
            <div className="ls-setting-desc">{t(language, 'lockProfileDesc')}</div>
          </div>
          <label className="ls-switch">
            <input
              type="checkbox"
              checked={currentUser.profileLocked}
              onChange={onToggleLock}
              aria-label={t(language, 'lockProfile')}
            />
            <span className="ls-slider" />
          </label>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'professionalMode')}</div>
            <div className="ls-setting-desc">{t(language, 'professionalModeDesc')}</div>
          </div>
          <label className="ls-switch">
            <input
              type="checkbox"
              checked={currentUser.professionalMode}
              onChange={onToggleProfessional}
              aria-label={t(language, 'professionalMode')}
            />
            <span className="ls-slider" />
          </label>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'languageLabel')}</div>
          </div>
          <div className="ls-lang-switch">
            <button
              type="button"
              className={`ls-lang-btn ${language === 'bn' ? 'active' : ''}`}
              onClick={() => onChangeLanguage('bn')}
            >
              বাংলা
            </button>
            <button
              type="button"
              className={`ls-lang-btn ${language === 'en' ? 'active' : ''}`}
              onClick={() => onChangeLanguage('en')}
            >
              English
            </button>
          </div>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'copyProfileLink')}</div>
            <div className="ls-setting-desc">
              likeme.com/@{currentUser.username.toLowerCase().replace(/\s+/g, '.')}
            </div>
          </div>
          <button
            type="button"
            className="ls-btn ls-btn-light ls-btn-sm"
            onClick={onCopyProfileLink}
          >
            <Copy size={15} />
            <span>{language === 'bn' ? 'কপি' : 'Copy'}</span>
          </button>
        </div>
      </section>

      {/* Privacy & Discovery */}
      <section className="ls-card">
        <div className="ls-card-header">
          <h3 className="ls-settings-sec-title">
            <Lock size={16} />
            <span>{t(language, 'settingsSecPrivacy')}</span>
          </h3>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <label htmlFor="who-friend-select" className="ls-setting-title">
              {t(language, 'whoCanFriend')}
            </label>
          </div>
          <select
            id="who-friend-select"
            className="ls-select"
            style={{ width: 'auto', minWidth: 140, padding: '7px 10px', fontSize: 13 }}
            value={prefs.whoCanFriend}
            onChange={(e) =>
              onUpdatePreferences({ whoCanFriend: e.target.value as PrivacyAudience })
            }
          >
            <option value="everyone">{t(language, 'audienceEveryone')}</option>
            <option value="friends">{t(language, 'followFriends')}</option>
            <option value="nobody">{t(language, 'followNobody')}</option>
          </select>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <label htmlFor="who-msg-select" className="ls-setting-title">
              {t(language, 'whoCanMessage')}
            </label>
          </div>
          <select
            id="who-msg-select"
            className="ls-select"
            style={{ width: 'auto', minWidth: 140, padding: '7px 10px', fontSize: 13 }}
            value={prefs.whoCanMessage}
            onChange={(e) =>
              onUpdatePreferences({ whoCanMessage: e.target.value as PrivacyAudience })
            }
          >
            <option value="everyone">{t(language, 'audienceEveryone')}</option>
            <option value="friends">{t(language, 'followFriends')}</option>
            <option value="nobody">{t(language, 'followNobody')}</option>
          </select>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'showOnlineStatus')}</div>
            <div className="ls-setting-desc">{t(language, 'showOnlineStatusDesc')}</div>
          </div>
          <label className="ls-switch">
            <input
              type="checkbox"
              checked={prefs.showOnlineStatus}
              onChange={() => onUpdatePreferences({ showOnlineStatus: !prefs.showOnlineStatus })}
              aria-label={t(language, 'showOnlineStatus')}
            />
            <span className="ls-slider" />
          </label>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'profileDiscovery')}</div>
            <div className="ls-setting-desc">{t(language, 'profileDiscoveryDesc')}</div>
          </div>
          <label className="ls-switch">
            <input
              type="checkbox"
              checked={prefs.profileDiscovery}
              onChange={() => onUpdatePreferences({ profileDiscovery: !prefs.profileDiscovery })}
              aria-label={t(language, 'profileDiscovery')}
            />
            <span className="ls-slider" />
          </label>
        </div>
      </section>

      {/* Notifications & Sound */}
      <section className="ls-card">
        <div className="ls-card-header">
          <h3 className="ls-settings-sec-title">
            <Bell size={16} />
            <span>{t(language, 'settingsSecNotify')}</span>
          </h3>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'notifyMessages')}</div>
          </div>
          <label className="ls-switch">
            <input
              type="checkbox"
              checked={prefs.notifyMessages}
              onChange={() => onUpdatePreferences({ notifyMessages: !prefs.notifyMessages })}
              aria-label={t(language, 'notifyMessages')}
            />
            <span className="ls-slider" />
          </label>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'notifyFriends')}</div>
          </div>
          <label className="ls-switch">
            <input
              type="checkbox"
              checked={prefs.notifyFriends}
              onChange={() => onUpdatePreferences({ notifyFriends: !prefs.notifyFriends })}
              aria-label={t(language, 'notifyFriends')}
            />
            <span className="ls-slider" />
          </label>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'notifyLikes')}</div>
          </div>
          <label className="ls-switch">
            <input
              type="checkbox"
              checked={prefs.notifyLikes}
              onChange={() => onUpdatePreferences({ notifyLikes: !prefs.notifyLikes })}
              aria-label={t(language, 'notifyLikes')}
            />
            <span className="ls-slider" />
          </label>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'soundEnabled')}</div>
          </div>
          <label className="ls-switch">
            <input
              type="checkbox"
              checked={prefs.soundEnabled}
              onChange={() => onUpdatePreferences({ soundEnabled: !prefs.soundEnabled })}
              aria-label={t(language, 'soundEnabled')}
            />
            <span className="ls-slider" />
          </label>
        </div>
      </section>

      {/* Security & Account */}
      <section className="ls-card">
        <div className="ls-card-header">
          <h3 className="ls-settings-sec-title">
            <ShieldCheck size={16} />
            <span>{t(language, 'settingsSecSecurity')}</span>
          </h3>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'changePassword')}</div>
            <div className="ls-setting-desc">••••••</div>
          </div>
          <button
            type="button"
            className="ls-btn ls-btn-light ls-btn-sm"
            onClick={() => {
              setPwError('');
              setShowPwModal(true);
            }}
          >
            <KeyRound size={14} />
            <span>{language === 'bn' ? 'পরিবর্তন' : 'Update'}</span>
          </button>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'twoFactorLabel')}</div>
            <div className="ls-setting-desc">{t(language, 'twoFactorDesc')}</div>
          </div>
          <label className="ls-switch">
            <input
              type="checkbox"
              checked={prefs.twoFactorEnabled}
              onChange={() => onUpdatePreferences({ twoFactorEnabled: !prefs.twoFactorEnabled })}
              aria-label={t(language, 'twoFactorLabel')}
            />
            <span className="ls-slider" />
          </label>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'activeSessionLabel')}</div>
            <div className="ls-setting-desc">{t(language, 'activeSessionDesc')}</div>
          </div>
          <span className="ls-status-chip-green">
            {t(language, 'statusActive')}
          </span>
        </div>
      </section>

      {/* Performance & Data */}
      <section className="ls-card">
        <div className="ls-card-header">
          <h3 className="ls-settings-sec-title">
            <Wifi size={16} />
            <span>{t(language, 'settingsSecData')}</span>
          </h3>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'dataSaverLabel')}</div>
            <div className="ls-setting-desc">{t(language, 'dataSaverDesc')}</div>
          </div>
          <label className="ls-switch">
            <input
              type="checkbox"
              checked={prefs.dataSaver}
              onChange={() => onUpdatePreferences({ dataSaver: !prefs.dataSaver })}
              aria-label={t(language, 'dataSaverLabel')}
            />
            <span className="ls-slider" />
          </label>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">{t(language, 'downloadMyData')}</div>
            <div className="ls-setting-desc">{t(language, 'downloadMyDataDesc')}</div>
          </div>
          <button
            type="button"
            className="ls-btn ls-btn-outline ls-btn-sm"
            onClick={onDownloadMyData}
          >
            <Download size={14} />
            <span>JSON</span>
          </button>
        </div>

        <div className="ls-setting-row">
          <div className="ls-setting-info">
            <div className="ls-setting-title">
              {language === 'bn'
                ? 'AppsGeyser APK ও একক HTML কোড'
                : 'AppsGeyser APK & Single-File HTML'}
            </div>
            <div className="ls-setting-desc">
              {language === 'bn'
                ? 'সম্পূর্ণ কোড প্রিভিউ দেখুন, কপি করুন বা likeme-appsgeyser.html ডাউনলোড করুন।'
                : 'Preview all code, copy it, or download likeme-appsgeyser.html for APK builds.'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="ls-btn ls-btn-blue ls-btn-sm"
              onClick={() => setShowExportModal(true)}
            >
              <ExternalLink size={14} />
              <span>{language === 'bn' ? 'কোড প্রিভিউ' : 'Preview Code'}</span>
            </button>
            <a
              href="/likeme-appsgeyser.html"
              download="likeme-appsgeyser.html"
              className="ls-btn ls-btn-outline ls-btn-sm"
              style={{ textDecoration: 'none' }}
              onClick={() => onNotify(t(language, 'toastDownloaded'))}
            >
              <Download size={14} />
              <span>HTML</span>
            </a>
          </div>
        </div>
      </section>

      <button
        type="button"
        className="ls-btn ls-btn-red ls-btn-full"
        onClick={onLogout}
      >
        <LogOut size={17} />
        <span>{t(language, 'logout')}</span>
      </button>

      {/* Change Password Modal */}
      {showPwModal && (
        <div
          className="ls-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="change-pw-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowPwModal(false);
          }}
        >
          <div className="ls-modal">
            <div className="ls-modal-header">
              <h2 id="change-pw-title" className="ls-modal-title">
                {t(language, 'changePassword')}
              </h2>
              <button
                type="button"
                className="ls-icon-circle"
                aria-label={t(language, 'cancel')}
                onClick={() => setShowPwModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="ls-modal-body">
              {pwError && (
                <div className="ls-alert-error" role="alert">
                  {pwError}
                </div>
              )}
              <form onSubmit={handlePwSubmit}>
                <div className="ls-field">
                  <label htmlFor="cur-pw" className="ls-label">
                    {t(language, 'currentPassword')}
                  </label>
                  <input
                    id="cur-pw"
                    type="password"
                    className="ls-input"
                    value={currentPw}
                    onChange={(e) => setCurrentPw(e.target.value)}
                  />
                </div>
                <div className="ls-field">
                  <label htmlFor="new-pw" className="ls-label">
                    {t(language, 'newPassword')}
                  </label>
                  <input
                    id="new-pw"
                    type="password"
                    className="ls-input"
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                  />
                </div>
                <div className="ls-field">
                  <label htmlFor="confirm-pw" className="ls-label">
                    {t(language, 'confirmPassword')}
                  </label>
                  <input
                    id="confirm-pw"
                    type="password"
                    className="ls-input"
                    value={confirmPw}
                    onChange={(e) => setConfirmPw(e.target.value)}
                  />
                </div>
                <button type="submit" className="ls-btn ls-btn-blue ls-btn-full">
                  {t(language, 'updatePasswordBtn')}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {showExportModal && (
        <AppsGeyserExportModal
          language={language}
          onClose={() => setShowExportModal(false)}
          onNotify={onNotify}
        />
      )}
    </div>
  );
}
