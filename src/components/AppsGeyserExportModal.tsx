import { useEffect, useState } from 'react';
import type { Language } from '../types/litesms';
import { Check, Copy, Download, ExternalLink, Globe, X } from './Icons';

interface AppsGeyserExportModalProps {
  language: Language;
  onClose: () => void;
  onNotify: (text: string) => void;
}

const LIVE_SHARED_URL =
  'https://ais-pre-i7yxmiyu7glopijavbh5g4-464073144186.europe-west2.run.app';
const HTML_EXPORT_PATH = '/likeme-appsgeyser.html';

export function AppsGeyserExportModal({
  language,
  onClose,
  onNotify,
}: AppsGeyserExportModalProps) {
  const isBn = language === 'bn';
  const [htmlCode, setHtmlCode] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [showFullCode, setShowFullCode] = useState(false);
  const [copiedMode, setCopiedMode] = useState<'none' | 'url' | 'html'>('none');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    fetch(HTML_EXPORT_PATH, { cache: 'no-store' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => {
        if (!active) return;
        setHtmlCode(text);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(String(err?.message || err));
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const lineCount = htmlCode ? htmlCode.split('\n').length : 0;
  const sizeKb = htmlCode ? (new Blob([htmlCode]).size / 1024).toFixed(1) : '0.0';
  const previewCode = showFullCode
    ? htmlCode
    : htmlCode.length > 6500
      ? `${htmlCode.slice(0, 6500)}\n\n... (${sizeKb} KB total — click "${
          isBn ? 'সব কোড দেখুন' : 'Show All Code'
        }" to display full file) ...`
      : htmlCode;

  async function copyText(text: string, mode: 'url' | 'html') {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(mode);
      onNotify(
        mode === 'url'
          ? isBn
            ? 'লাইভ URL কপি হয়েছে!'
            : 'Live URL copied!'
          : isBn
            ? 'সম্পূর্ণ HTML কোড কপি হয়েছে!'
            : 'Full HTML code copied!',
      );
      window.setTimeout(() => setCopiedMode('none'), 2200);
    } catch {
      onNotify(isBn ? 'কপি করা যায়নি, অনুগ্রহ করে ডাউনলোড করুন।' : 'Could not copy — please download the file.');
    }
  }

  return (
    <div
      className="ls-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="appsgeyser-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ls-modal ls-export-modal">
        <div className="ls-modal-header">
          <div>
            <h2 id="appsgeyser-modal-title" className="ls-modal-title">
              {isBn ? 'AppsGeyser APK ও HTML কোড এক্সপোর্ট' : 'AppsGeyser APK & HTML Code Export'}
            </h2>
            <p className="ls-export-sub">
              {isBn
                ? 'সব HTML, CSS ও JS এক ফাইলে তৈরি — AppsGeyser.com দিয়ে সরাসরি APK বানান।'
                : 'Complete HTML, CSS & JS bundled into one self-contained file for AppsGeyser.com.'}
            </p>
          </div>
          <button
            type="button"
            className="ls-icon-circle"
            aria-label={isBn ? 'বন্ধ করুন' : 'Close'}
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>

        <div className="ls-modal-body ls-export-body">
          {/* Option 1: Best for AppsGeyser (Website -> APK) */}
          <div className="ls-export-box highlight">
            <div className="ls-export-box-head">
              <div className="ls-export-badge blue">
                <Globe size={15} />
                <span>{isBn ? 'পদ্ধতি ১ (সবচেয়ে সহজ ও সেরা): Website → APK' : 'Method 1 (Recommended): Website → APK'}</span>
              </div>
            </div>
            <p className="ls-export-desc">
              {isBn
                ? 'AppsGeyser.com এ "Website" অপশন বেছে নিয়ে নিচের লিংকটি বসান — ভয়েস মেসেজ, লাইভ ম্যাপ, ক্যামেরা ও সব আপডেট সাথে সাথে কাজ করবে।'
                : 'Choose "Website" on AppsGeyser.com and paste this URL. Camera, voice notes, Live Map, and future updates work automatically.'}
            </p>
            <div className="ls-export-url-row">
              <code className="ls-export-url-code">{LIVE_SHARED_URL}</code>
              <button
                type="button"
                className="ls-btn ls-btn-blue ls-btn-sm"
                onClick={() => copyText(LIVE_SHARED_URL, 'url')}
              >
                {copiedMode === 'url' ? <Check size={14} /> : <Copy size={14} />}
                <span>{copiedMode === 'url' ? (isBn ? 'কপি হয়েছে' : 'Copied') : isBn ? 'URL কপি' : 'Copy URL'}</span>
              </button>
            </div>
          </div>

          {/* Option 2: Single-File HTML Code Preview & Download */}
          <div className="ls-export-box">
            <div className="ls-export-box-head">
              <strong>
                {isBn
                  ? 'পদ্ধতি ২: সম্পূর্ণ Single-File HTML কোড (likeme-appsgeyser.html)'
                  : 'Method 2: Complete Single-File HTML (likeme-appsgeyser.html)'}
              </strong>
              {!loading && !loadError && (
                <span className="ls-tbl-badge muted tabular">
                  {sizeKb} KB · {lineCount} {isBn ? 'লাইন' : 'lines'}
                </span>
              )}
            </div>

            <div className="ls-export-actions">
              <button
                type="button"
                className="ls-btn ls-btn-blue ls-btn-sm"
                disabled={loading || !htmlCode}
                onClick={() => copyText(htmlCode, 'html')}
              >
                {copiedMode === 'html' ? <Check size={14} /> : <Copy size={14} />}
                <span>
                  {copiedMode === 'html'
                    ? isBn
                      ? 'সব কপি হয়েছে'
                      : 'All Copied'
                    : isBn
                      ? 'সব HTML কোড কপি'
                      : 'Copy All HTML'}
                </span>
              </button>

              <a
                href={HTML_EXPORT_PATH}
                download="likeme-appsgeyser.html"
                className="ls-btn ls-btn-outline ls-btn-sm"
                style={{ textDecoration: 'none' }}
                onClick={() =>
                  onNotify(isBn ? 'likeme-appsgeyser.html ডাউনলোড হচ্ছে...' : 'Downloading likeme-appsgeyser.html...')
                }
              >
                <Download size={14} />
                <span>{isBn ? 'HTML ফাইল ডাউনলোড' : 'Download HTML'}</span>
              </a>

              <a
                href={HTML_EXPORT_PATH}
                target="_blank"
                rel="noopener noreferrer"
                className="ls-btn ls-btn-light ls-btn-sm"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={14} />
                <span>{isBn ? 'লাইভ প্রিভিউ' : 'Open Preview'}</span>
              </a>

              {htmlCode.length > 6500 && (
                <button
                  type="button"
                  className="ls-btn ls-btn-light ls-btn-sm"
                  onClick={() => setShowFullCode((prev) => !prev)}
                >
                  <span>
                    {showFullCode
                      ? isBn
                        ? 'সংক্ষিপ্ত ভিউ'
                        : 'Compact View'
                      : isBn
                        ? 'সব কোড দেখুন'
                        : 'Show All Code'}
                  </span>
                </button>
              )}
            </div>

            {loading ? (
              <div className="ls-export-loading">
                {isBn ? 'সম্পূর্ণ HTML কোড লোড হচ্ছে...' : 'Loading complete HTML bundle...'}
              </div>
            ) : loadError ? (
              <div className="ls-alert-error" role="alert">
                {isBn ? `কোড লোড করা যায়নি: ${loadError}` : `Failed to load HTML bundle: ${loadError}`}
              </div>
            ) : (
              <pre className="ls-code-preview" tabIndex={0} aria-label="Full HTML code preview">
                <code>{previewCode}</code>
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
