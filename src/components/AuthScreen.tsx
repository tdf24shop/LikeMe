import { useState, type FormEvent } from 'react';
import type { Gender, Language, RegistrationInput, User } from '../types/litesms';
import { t } from '../utils/i18n';
import { Eye, EyeOff, X } from './Icons';

interface AuthScreenProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  onLogin: (identifier: string, password: string) => {
    ok: boolean;
    errorText?: string;
    needsClaimUser?: User;
  };
  onClaimPassword: (userId: string, password: string) => void;
  onRegister: (input: RegistrationInput) => { ok: boolean; errorText?: string };
}

export function AuthScreen({
  language,
  onChangeLanguage,
  onLogin,
  onClaimPassword,
  onRegister,
}: AuthScreenProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [showRegister, setShowRegister] = useState(false);
  const [regFirst, setRegFirst] = useState('');
  const [regLast, setRegLast] = useState('');
  const [regContact, setRegContact] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regDob, setRegDob] = useState('');
  const [regGender, setRegGender] = useState<Gender>('male');
  const [regError, setRegError] = useState('');

  const [claimUser, setClaimUser] = useState<User | null>(null);
  const [claimPassword, setClaimPasswordValue] = useState('');
  const [claimConfirm, setClaimConfirm] = useState('');
  const [claimError, setClaimError] = useState('');

  function handleLoginSubmit(e: FormEvent) {
    e.preventDefault();
    setLoginError('');
    const result = onLogin(identifier, password);
    if (!result.ok) {
      if (result.needsClaimUser) {
        setClaimUser(result.needsClaimUser);
        setClaimPasswordValue('');
        setClaimConfirm('');
        setClaimError('');
        return;
      }
      setLoginError(result.errorText || t(language, 'errInvalidLogin'));
    }
  }

  function handleRegisterSubmit(e: FormEvent) {
    e.preventDefault();
    setRegError('');
    const res = onRegister({
      firstName: regFirst,
      lastName: regLast,
      contact: regContact,
      password: regPassword,
      dob: regDob,
      gender: regGender,
    });
    if (!res.ok) {
      setRegError(res.errorText || t(language, 'errRequiredFields'));
      return;
    }
    setShowRegister(false);
  }

  function handleClaimSubmit(e: FormEvent) {
    e.preventDefault();
    setClaimError('');
    if (!claimUser) return;
    if (claimPassword.length < 6) {
      setClaimError(t(language, 'errPasswordShort'));
      return;
    }
    if (claimPassword !== claimConfirm) {
      setClaimError(t(language, 'errPasswordMismatch'));
      return;
    }
    onClaimPassword(claimUser.id, claimPassword);
    setClaimUser(null);
  }

  return (
    <div className="ls-auth-full">
      <div className="ls-auth-lang-bar">
        <div className="ls-lang-switch" role="group" aria-label={t(language, 'languageLabel')}>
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

      <div className="ls-auth-container ls-auth-minimal">
        <div className="ls-auth-brand">
          <div className="ls-logo-inline" style={{ justifyContent: 'center' }}>
            <span className="ls-logo-badge" aria-hidden="true">
              LM
            </span>
            <h1 className="ls-auth-title">LikeMe.Com</h1>
          </div>
          <p className="ls-auth-tagline">{t(language, 'tagline')}</p>
        </div>

        <div className="ls-auth-form-panel">
          {loginError && (
            <div className="ls-alert-error" role="alert">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} noValidate>
            <div className="ls-field">
              <label htmlFor="login-id" className="sr-only">
                {t(language, 'usernamePlaceholder')}
              </label>
              <input
                id="login-id"
                type="text"
                className="ls-input ls-auth-input"
                placeholder={t(language, 'usernamePlaceholder')}
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                autoComplete="username"
              />
            </div>

            <div className="ls-field">
              <label htmlFor="login-pw" className="sr-only">
                {t(language, 'passwordPlaceholder')}
              </label>
              <div className="ls-password-wrap">
                <input
                  id="login-pw"
                  type={showPassword ? 'text' : 'password'}
                  className="ls-input ls-auth-input"
                  placeholder={t(language, 'passwordPlaceholder')}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="ls-eye-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <button type="submit" className="ls-btn ls-btn-blue ls-btn-full ls-auth-submit">
              {t(language, 'loginButton')}
            </button>
          </form>

          <div className="ls-or-divider" aria-hidden="true">
            <span>{language === 'bn' ? 'অথবা' : 'or'}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button
              type="button"
              className="ls-btn ls-btn-green ls-auth-create-btn"
              onClick={() => {
                setRegError('');
                setShowRegister(true);
              }}
            >
              {t(language, 'createNewAccount')}
            </button>
          </div>
        </div>
      </div>

      <p className="ls-auth-footer">
        LikeMe.Com © {new Date().getFullYear()} · {language === 'bn' ? 'বাংলা ও ইংরেজি' : 'Bangla & English'}
      </p>

      {/* Registration Modal */}
      {showRegister && (
        <div
          className="ls-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="register-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowRegister(false);
          }}
        >
          <div className="ls-modal">
            <div className="ls-modal-header">
              <div>
                <h2 id="register-modal-title" className="ls-modal-title">
                  {t(language, 'registerTitle')}
                </h2>
                <p style={{ fontSize: 13, color: 'var(--ls-muted)' }}>
                  {t(language, 'registerSubtitle')}
                </p>
              </div>
              <button
                type="button"
                className="ls-icon-circle"
                aria-label={t(language, 'cancel')}
                onClick={() => setShowRegister(false)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="ls-modal-body">
              {regError && (
                <div className="ls-alert-error" role="alert">
                  {regError}
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} noValidate>
                <div className="ls-grid-2 ls-field">
                  <div>
                    <label htmlFor="reg-first" className="ls-label">
                      {t(language, 'firstName')}
                    </label>
                    <input
                      id="reg-first"
                      type="text"
                      className="ls-input"
                      placeholder={t(language, 'firstName')}
                      value={regFirst}
                      onChange={(e) => setRegFirst(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="reg-last" className="ls-label">
                      {t(language, 'lastName')}
                    </label>
                    <input
                      id="reg-last"
                      type="text"
                      className="ls-input"
                      placeholder={t(language, 'lastName')}
                      value={regLast}
                      onChange={(e) => setRegLast(e.target.value)}
                    />
                  </div>
                </div>

                <div className="ls-field">
                  <label htmlFor="reg-contact" className="ls-label">
                    {t(language, 'contactLabel')}
                  </label>
                  <input
                    id="reg-contact"
                    type="text"
                    className="ls-input"
                    placeholder="017XXXXXXXX / email@example.com"
                    value={regContact}
                    onChange={(e) => setRegContact(e.target.value)}
                  />
                </div>

                <div className="ls-field">
                  <label htmlFor="reg-password" className="ls-label">
                    {t(language, 'passwordLabel')}
                  </label>
                  <input
                    id="reg-password"
                    type="password"
                    className="ls-input"
                    placeholder="••••••"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                  />
                </div>

                <div className="ls-field">
                  <label htmlFor="reg-dob" className="ls-label">
                    {t(language, 'dobLabel')}
                  </label>
                  <input
                    id="reg-dob"
                    type="date"
                    className="ls-input"
                    value={regDob}
                    onChange={(e) => setRegDob(e.target.value)}
                  />
                </div>

                <div className="ls-field">
                  <span className="ls-label">{t(language, 'genderLabel')}</span>
                  <div className="ls-gender-grid">
                    {(['male', 'female', 'other'] as Gender[]).map((g) => (
                      <label key={g} className="ls-gender-opt">
                        <span>{t(language, g)}</span>
                        <input
                          type="radio"
                          name="reg-gender"
                          checked={regGender === g}
                          onChange={() => setRegGender(g)}
                        />
                      </label>
                    ))}
                  </div>
                </div>

                <button type="submit" className="ls-btn ls-btn-green ls-btn-full">
                  {t(language, 'signupSubmit')}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* First-run Admin / Seed Password Claim Modal */}
      {claimUser && (
        <div
          className="ls-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="claim-modal-title"
        >
          <div className="ls-modal">
            <div className="ls-modal-header">
              <h2 id="claim-modal-title" className="ls-modal-title">
                {t(language, 'claimAdminTitle')}
              </h2>
              <button
                type="button"
                className="ls-icon-circle"
                aria-label={t(language, 'cancel')}
                onClick={() => setClaimUser(null)}
              >
                <X size={18} />
              </button>
            </div>
            <div className="ls-modal-body">
              <p style={{ fontSize: 13, color: 'var(--ls-muted)', marginBottom: 12 }}>
                {t(language, 'claimAdminDesc')}
              </p>
              {claimError && (
                <div className="ls-alert-error" role="alert">
                  {claimError}
                </div>
              )}
              <form onSubmit={handleClaimSubmit}>
                <div className="ls-field">
                  <label htmlFor="claim-pw" className="ls-label">
                    {t(language, 'passwordLabel')}
                  </label>
                  <input
                    id="claim-pw"
                    type="password"
                    className="ls-input"
                    value={claimPassword}
                    onChange={(e) => setClaimPasswordValue(e.target.value)}
                  />
                </div>
                <div className="ls-field">
                  <label htmlFor="claim-confirm" className="ls-label">
                    {t(language, 'confirmPassword')}
                  </label>
                  <input
                    id="claim-confirm"
                    type="password"
                    className="ls-input"
                    value={claimConfirm}
                    onChange={(e) => setClaimConfirm(e.target.value)}
                  />
                </div>
                <div className="ls-grid-2">
                  <button
                    type="button"
                    className="ls-btn ls-btn-light"
                    onClick={() => setClaimUser(null)}
                  >
                    {t(language, 'cancel')}
                  </button>
                  <button type="submit" className="ls-btn ls-btn-blue">
                    {t(language, 'claimAdminBtn')}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
