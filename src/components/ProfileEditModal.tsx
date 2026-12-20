import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import type { FollowSetting, Gender, Language, RelationshipStatus, User } from '../types/litesms';
import { t } from '../utils/i18n';
import { isSuperAdmin, isValidSafeUrl } from '../utils/store';
import { Avatar } from './Avatar';
import { Camera, Plus, SlidersHorizontal, Trash2, X } from './Icons';
import { PhotoEditorModal } from './PhotoEditorModal';

type EditTab = 'basic' | 'work' | 'details' | 'photos';

export type ProfileUpdatePatch = Partial<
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
>;

interface ProfileEditModalProps {
  user: User;
  language: Language;
  initialTab?: EditTab;
  onSave: (patch: ProfileUpdatePatch) => void;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export function ProfileEditModal({
  user,
  language,
  initialTab = 'basic',
  onSave,
  onClose,
  onNotify,
}: ProfileEditModalProps) {
  const [tab, setTab] = useState<EditTab>(initialTab);
  const [fullName, setFullName] = useState(user.fullName);
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio);
  const [location, setLocation] = useState(user.location);
  const [hometown, setHometown] = useState(user.hometown || '');
  const [workplace, setWorkplace] = useState(user.workplace || '');
  const [education, setEducation] = useState(user.education || '');
  const [relationshipStatus, setRelationshipStatus] = useState<RelationshipStatus>(
    user.relationshipStatus || '',
  );
  const [website, setWebsite] = useState(user.website || '');
  const [languages, setLanguages] = useState(user.languages || '');
  const [dob, setDob] = useState(user.dob || '');
  const [gender, setGender] = useState<Gender>(user.gender);
  const [interests, setInterests] = useState<string[]>(user.interests || []);
  const [interestDraft, setInterestDraft] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(user.avatarUrl || '');
  const [coverUrl, setCoverUrl] = useState(user.coverUrl || '');
  const [followSetting, setFollowSetting] = useState<FollowSetting>(user.followSetting);
  const [profileLocked, setProfileLocked] = useState(user.profileLocked);
  const [professionalMode, setProfessionalMode] = useState(user.professionalMode);
  const [error, setError] = useState('');

  const [editorTarget, setEditorTarget] = useState<'avatar' | 'cover' | null>(null);
  const [editorSource, setEditorSource] = useState<string | null>(null);
  const avatarRef = useRef<HTMLInputElement | null>(null);
  const coverRef = useRef<HTMLInputElement | null>(null);

  const protectedAdmin = isSuperAdmin(user);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape' && !editorSource) {
        onClose();
      }
    }
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [editorSource, onClose]);

  function handlePickPhoto(target: 'avatar' | 'cover', e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError(t(language, 'errImageTooLarge'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      if (result && isValidSafeUrl(result)) {
        setEditorTarget(target);
        setEditorSource(result);
        setError('');
      }
    };
    reader.readAsDataURL(file);
  }

  function handleAddInterest() {
    const clean = interestDraft.trim();
    if (!clean) return;
    if (interests.length >= 12) return;
    if (!interests.some((item) => item.toLowerCase() === clean.toLowerCase())) {
      setInterests((prev) => [...prev, clean]);
    }
    setInterestDraft('');
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!fullName.trim()) {
      setError(t(language, 'errRequiredFields'));
      setTab('basic');
      return;
    }
    const trimmedWeb = website.trim();
    if (trimmedWeb) {
      const candidate = /^https?:\/\//i.test(trimmedWeb) ? trimmedWeb : `https://${trimmedWeb}`;
      if (!isValidSafeUrl(candidate)) {
        setError(t(language, 'errInvalidUrl'));
        setTab('details');
        return;
      }
    }

    onSave({
      fullName: fullName.trim(),
      username: protectedAdmin ? user.username : username.trim() || user.username,
      bio: bio.trim(),
      location: location.trim() || user.location,
      hometown: hometown.trim(),
      workplace: workplace.trim(),
      education: education.trim(),
      relationshipStatus,
      website: trimmedWeb
        ? /^https?:\/\//i.test(trimmedWeb)
          ? trimmedWeb
          : `https://${trimmedWeb}`
        : '',
      languages: languages.trim(),
      interests,
      dob: dob.trim(),
      gender,
      avatarUrl: avatarUrl || undefined,
      coverUrl: coverUrl || undefined,
      followSetting,
      profileLocked,
      professionalMode,
    });
    onClose();
  }

  return (
    <>
      <div
        className="ls-modal-backdrop"
        role="dialog"
        aria-modal="true"
        aria-labelledby="adv-edit-profile-title"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div className="ls-modal ls-modal-wide">
          <div className="ls-modal-header">
            <h2 id="adv-edit-profile-title" className="ls-modal-title">
              {t(language, 'editProfileTitle')}
            </h2>
            <button
              type="button"
              className="ls-icon-circle"
              aria-label={t(language, 'cancel')}
              onClick={onClose}
            >
              <X size={18} />
            </button>
          </div>

          <div className="ls-segmented ls-edit-tabs" role="tablist">
            {(
              [
                ['basic', 'editTabBasic'],
                ['work', 'editTabWork'],
                ['details', 'editTabDetails'],
                ['photos', 'editTabPhotos'],
              ] as const
            ).map(([key, labelKey]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                className={`ls-seg-btn ${tab === key ? 'active' : ''}`}
                onClick={() => setTab(key)}
              >
                {t(language, labelKey)}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="ls-modal-body">
            {error && (
              <div className="ls-alert-error" role="alert">
                {error}
              </div>
            )}

            {tab === 'basic' && (
              <div className="ls-edit-section">
                <div className="ls-grid-2 ls-field">
                  <div>
                    <label htmlFor="ep-fullname" className="ls-label">
                      {t(language, 'nameLabel')}
                    </label>
                    <input
                      id="ep-fullname"
                      type="text"
                      className="ls-input"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="ep-username" className="ls-label">
                      Username / Handle
                    </label>
                    <input
                      id="ep-username"
                      type="text"
                      className="ls-input"
                      value={username}
                      disabled={protectedAdmin}
                      onChange={(e) => setUsername(e.target.value)}
                    />
                  </div>
                </div>

                <div className="ls-field">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label htmlFor="ep-bio" className="ls-label">
                      {t(language, 'bioLabel')}
                    </label>
                    <span className="tabular" style={{ fontSize: 11, color: 'var(--ls-muted)' }}>
                      {bio.length}/280
                    </span>
                  </div>
                  <textarea
                    id="ep-bio"
                    className="ls-textarea"
                    rows={3}
                    maxLength={280}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                  />
                </div>

                <div className="ls-grid-2 ls-field">
                  <div>
                    <label htmlFor="ep-dob" className="ls-label">
                      {t(language, 'dobLabel')}
                    </label>
                    <input
                      id="ep-dob"
                      type="date"
                      className="ls-input"
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="ep-gender" className="ls-label">
                      {t(language, 'genderLabel')}
                    </label>
                    <select
                      id="ep-gender"
                      className="ls-select"
                      value={gender}
                      onChange={(e) => setGender(e.target.value as Gender)}
                    >
                      <option value="male">{t(language, 'male')}</option>
                      <option value="female">{t(language, 'female')}</option>
                      <option value="other">{t(language, 'other')}</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {tab === 'work' && (
              <div className="ls-edit-section">
                <div className="ls-field">
                  <label htmlFor="ep-work" className="ls-label">
                    {t(language, 'aboutWorkplace')}
                  </label>
                  <input
                    id="ep-work"
                    type="text"
                    className="ls-input"
                    placeholder={language === 'bn' ? 'যেমন: LikeMe.Com — Founder' : 'e.g. LikeMe.Com — Designer'}
                    value={workplace}
                    onChange={(e) => setWorkplace(e.target.value)}
                  />
                </div>

                <div className="ls-field">
                  <label htmlFor="ep-edu" className="ls-label">
                    {t(language, 'aboutEducation')}
                  </label>
                  <input
                    id="ep-edu"
                    type="text"
                    className="ls-input"
                    placeholder={language === 'bn' ? 'স্কুল, কলেজ বা বিশ্ববিদ্যালয়' : 'School, college, or university'}
                    value={education}
                    onChange={(e) => setEducation(e.target.value)}
                  />
                </div>

                <div className="ls-grid-2 ls-field">
                  <div>
                    <label htmlFor="ep-loc" className="ls-label">
                      {t(language, 'aboutCurrentCity')}
                    </label>
                    <input
                      id="ep-loc"
                      type="text"
                      className="ls-input"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="ep-home" className="ls-label">
                      {t(language, 'aboutHometown')}
                    </label>
                    <input
                      id="ep-home"
                      type="text"
                      className="ls-input"
                      value={hometown}
                      onChange={(e) => setHometown(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {tab === 'details' && (
              <div className="ls-edit-section">
                <div className="ls-grid-2 ls-field">
                  <div>
                    <label htmlFor="ep-rel" className="ls-label">
                      {t(language, 'aboutRelationship')}
                    </label>
                    <select
                      id="ep-rel"
                      className="ls-select"
                      value={relationshipStatus}
                      onChange={(e) => setRelationshipStatus(e.target.value as RelationshipStatus)}
                    >
                      <option value="">—</option>
                      <option value="single">{t(language, 'relSingle')}</option>
                      <option value="in_relationship">{t(language, 'relInRelationship')}</option>
                      <option value="engaged">{t(language, 'relEngaged')}</option>
                      <option value="married">{t(language, 'relMarried')}</option>
                      <option value="complicated">{t(language, 'relComplicated')}</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="ep-lang" className="ls-label">
                      {t(language, 'aboutLanguages')}
                    </label>
                    <input
                      id="ep-lang"
                      type="text"
                      className="ls-input"
                      placeholder="বাংলা, English"
                      value={languages}
                      onChange={(e) => setLanguages(e.target.value)}
                    />
                  </div>
                </div>

                <div className="ls-field">
                  <label htmlFor="ep-web" className="ls-label">
                    {t(language, 'aboutWebsite')}
                  </label>
                  <input
                    id="ep-web"
                    type="text"
                    className="ls-input"
                    placeholder="https://likeme.com"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                <div className="ls-field">
                  <label htmlFor="ep-interest" className="ls-label">
                    {t(language, 'aboutInterests')} ({interests.length}/12)
                  </label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      id="ep-interest"
                      type="text"
                      className="ls-input"
                      placeholder={t(language, 'aboutAddInterest')}
                      value={interestDraft}
                      onChange={(e) => setInterestDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddInterest();
                        }
                      }}
                    />
                    <button
                      type="button"
                      className="ls-btn ls-btn-light ls-btn-sm"
                      onClick={handleAddInterest}
                    >
                      <Plus size={15} />
                      <span>{language === 'bn' ? 'যোগ' : 'Add'}</span>
                    </button>
                  </div>
                  {interests.length > 0 && (
                    <div className="ls-interest-chips" style={{ marginTop: 10 }}>
                      {interests.map((item) => (
                        <span key={item} className="ls-interest-chip editable">
                          <span>{item}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${item}`}
                            onClick={() =>
                              setInterests((prev) => prev.filter((x) => x !== item))
                            }
                          >
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'photos' && (
              <div className="ls-edit-section">
                <input
                  ref={avatarRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => handlePickPhoto('avatar', e)}
                />
                <input
                  ref={coverRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => handlePickPhoto('cover', e)}
                />

                <div className="ls-edit-photo-row">
                  <Avatar user={{ ...user, avatarUrl: avatarUrl || undefined }} size={64} />
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="ls-btn ls-btn-light ls-btn-sm"
                      onClick={() => avatarRef.current?.click()}
                    >
                      <Camera size={14} />
                      <span>{t(language, 'changeAvatar')}</span>
                    </button>
                    {avatarUrl && (
                      <>
                        <button
                          type="button"
                          className="ls-btn ls-btn-outline ls-btn-sm"
                          onClick={() => {
                            setEditorTarget('avatar');
                            setEditorSource(avatarUrl);
                          }}
                        >
                          <SlidersHorizontal size={14} />
                          <span>{t(language, 'autoAdjust')}</span>
                        </button>
                        <button
                          type="button"
                          className="ls-btn ls-btn-light ls-btn-sm"
                          onClick={() => setAvatarUrl('')}
                        >
                          <Trash2 size={14} />
                          <span>{t(language, 'removePhoto')}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="ls-divider" style={{ margin: '12px 0' }} />

                <div className="ls-field">
                  <span className="ls-label">{t(language, 'changeCover')}</span>
                  {coverUrl && (
                    <div className="ls-preview-box" style={{ maxHeight: 140, marginBottom: 8 }}>
                      <img src={coverUrl} alt="Cover preview" />
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="ls-btn ls-btn-light ls-btn-sm"
                      onClick={() => coverRef.current?.click()}
                    >
                      <Camera size={14} />
                      <span>{t(language, 'uploadPhoto')}</span>
                    </button>
                    {coverUrl && (
                      <>
                        <button
                          type="button"
                          className="ls-btn ls-btn-outline ls-btn-sm"
                          onClick={() => {
                            setEditorTarget('cover');
                            setEditorSource(coverUrl);
                          }}
                        >
                          <SlidersHorizontal size={14} />
                          <span>{t(language, 'autoAdjust')}</span>
                        </button>
                        <button
                          type="button"
                          className="ls-btn ls-btn-light ls-btn-sm"
                          onClick={() => setCoverUrl('')}
                        >
                          <Trash2 size={14} />
                          <span>{t(language, 'removePhoto')}</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="ls-divider" style={{ margin: '12px 0' }} />

                <div className="ls-setting-row" style={{ padding: '8px 0', borderBottom: '1px solid var(--ls-divider)' }}>
                  <div className="ls-setting-info">
                    <div className="ls-setting-title">{t(language, 'followSettings')}</div>
                  </div>
                  <select
                    className="ls-select"
                    style={{ width: 'auto', minWidth: 140, padding: '6px 10px', fontSize: 13 }}
                    value={followSetting}
                    onChange={(e) => setFollowSetting(e.target.value as FollowSetting)}
                  >
                    <option value="everyone">{t(language, 'followEveryone')}</option>
                    <option value="friends">{t(language, 'followFriends')}</option>
                    <option value="nobody">{t(language, 'followNobody')}</option>
                  </select>
                </div>

                <div className="ls-setting-row" style={{ padding: '10px 0', borderBottom: '1px solid var(--ls-divider)' }}>
                  <div className="ls-setting-info">
                    <div className="ls-setting-title">{t(language, 'lockProfile')}</div>
                    <div className="ls-setting-desc">{t(language, 'lockProfileDesc')}</div>
                  </div>
                  <label className="ls-switch">
                    <input
                      type="checkbox"
                      checked={profileLocked}
                      onChange={() => setProfileLocked((p) => !p)}
                    />
                    <span className="ls-slider" />
                  </label>
                </div>

                <div className="ls-setting-row" style={{ padding: '10px 0 2px' }}>
                  <div className="ls-setting-info">
                    <div className="ls-setting-title">{t(language, 'professionalMode')}</div>
                    <div className="ls-setting-desc">{t(language, 'professionalModeDesc')}</div>
                  </div>
                  <label className="ls-switch">
                    <input
                      type="checkbox"
                      checked={professionalMode}
                      onChange={() => setProfessionalMode((p) => !p)}
                    />
                    <span className="ls-slider" />
                  </label>
                </div>
              </div>
            )}

            <div className="ls-grid-2" style={{ marginTop: 16 }}>
              <button type="button" className="ls-btn ls-btn-light" onClick={onClose}>
                {t(language, 'cancel')}
              </button>
              <button type="submit" className="ls-btn ls-btn-blue">
                {t(language, 'saveProfile')}
              </button>
            </div>
          </form>
        </div>
      </div>

      {editorTarget && editorSource && (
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
            if (editorTarget === 'avatar') setAvatarUrl(editedUrl);
            else setCoverUrl(editedUrl);
            setEditorTarget(null);
            setEditorSource(null);
          }}
        />
      )}
    </>
  );
}
