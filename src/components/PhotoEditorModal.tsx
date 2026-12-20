import { useEffect, useRef, useState } from 'react';
import type { Language } from '../types/litesms';
import { t } from '../utils/i18n';
import { FlipHorizontal, RotateCcw, RotateCw, Wand2, X } from './Icons';

interface PhotoEditorModalProps {
  sourceUrl: string;
  language: Language;
  aspect?: 'square' | 'wide' | 'free';
  onCancel: () => void;
  onApply: (editedDataUrl: string) => void;
  onAutoAdjustNotify?: () => void;
}

interface EditorState {
  brightness: number;
  contrast: number;
  saturation: number;
  warmth: number;
  zoom: number;
  rotation: number;
  flipX: boolean;
}

const DEFAULT_EDIT: EditorState = {
  brightness: 100,
  contrast: 100,
  saturation: 100,
  warmth: 0,
  zoom: 1,
  rotation: 0,
  flipX: false,
};

export function PhotoEditorModal({
  sourceUrl,
  language,
  aspect = 'free',
  onCancel,
  onApply,
  onAutoAdjustNotify,
}: PhotoEditorModalProps) {
  const [edit, setEdit] = useState<EditorState>(DEFAULT_EDIT);
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    setLoadFailed(false);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => setLoadedImg(img);
    img.onerror = () => setLoadFailed(true);
    img.src = sourceUrl;
  }, [sourceUrl]);

  useEffect(() => {
    if (!loadedImg || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let targetW = 640;
    let targetH = 420;
    if (aspect === 'square') {
      targetW = 480;
      targetH = 480;
    } else if (aspect === 'wide') {
      targetW = 720;
      targetH = 300;
    } else {
      const ratio = loadedImg.naturalWidth / Math.max(1, loadedImg.naturalHeight);
      targetW = 680;
      targetH = Math.min(520, Math.max(280, Math.round(targetW / Math.max(0.7, ratio))));
    }

    canvas.width = targetW;
    canvas.height = targetH;

    ctx.clearRect(0, 0, targetW, targetH);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, targetW, targetH);

    ctx.save();
    ctx.translate(targetW / 2, targetH / 2);
    ctx.rotate((edit.rotation * Math.PI) / 180);
    ctx.scale(edit.flipX ? -edit.zoom : edit.zoom, edit.zoom);

    const warmthFilter = edit.warmth > 0 ? `sepia(${edit.warmth * 0.4}%)` : '';
    ctx.filter = `brightness(${edit.brightness}%) contrast(${edit.contrast}%) saturate(${edit.saturation}%) ${warmthFilter}`.trim();

    const rotated = edit.rotation % 180 !== 0;
    const srcW = rotated ? loadedImg.naturalHeight : loadedImg.naturalWidth;
    const srcH = rotated ? loadedImg.naturalWidth : loadedImg.naturalHeight;
    const coverScale = Math.max(targetW / srcW, targetH / srcH);
    const drawW = loadedImg.naturalWidth * coverScale;
    const drawH = loadedImg.naturalHeight * coverScale;

    ctx.drawImage(loadedImg, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }, [loadedImg, edit, aspect]);

  function handleAutoAdjust() {
    if (!loadedImg) {
      setEdit({ ...DEFAULT_EDIT, brightness: 108, contrast: 112, saturation: 116, warmth: 12 });
      onAutoAdjustNotify?.();
      return;
    }
    try {
      const sampleCanvas = document.createElement('canvas');
      sampleCanvas.width = 48;
      sampleCanvas.height = 48;
      const sctx = sampleCanvas.getContext('2d');
      if (sctx) {
        sctx.drawImage(loadedImg, 0, 0, 48, 48);
        const { data } = sctx.getImageData(0, 0, 48, 48);
        let sum = 0;
        for (let i = 0; i < data.length; i += 4) {
          sum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
        }
        const avgLuma = sum / (data.length / 4);
        const brightnessBoost = avgLuma < 115 ? Math.min(130, Math.round(100 + (125 - avgLuma) * 0.45)) : avgLuma > 165 ? 94 : 106;
        setEdit((prev) => ({
          ...prev,
          brightness: brightnessBoost,
          contrast: 114,
          saturation: 116,
          warmth: 10,
        }));
      }
    } catch {
      // Cross-origin fallback preset
      setEdit((prev) => ({
        ...prev,
        brightness: 108,
        contrast: 112,
        saturation: 115,
        warmth: 10,
      }));
    }
    onAutoAdjustNotify?.();
  }

  function handleApply() {
    if (!canvasRef.current || loadFailed) {
      onApply(sourceUrl);
      return;
    }
    try {
      const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.86);
      onApply(dataUrl);
    } catch {
      onApply(sourceUrl);
    }
  }

  return (
    <div
      className="ls-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="photo-editor-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="ls-modal ls-modal-wide">
        <div className="ls-modal-header">
          <h2 id="photo-editor-title" className="ls-modal-title">
            {t(language, 'editorTitle')}
          </h2>
          <button
            type="button"
            className="ls-icon-circle"
            aria-label={t(language, 'cancel')}
            onClick={onCancel}
          >
            <X size={18} />
          </button>
        </div>

        <div className="ls-modal-body">
          <div className="ls-editor-preview">
            {loadFailed ? (
              <div className="ls-empty" style={{ color: '#fff' }}>
                {t(language, 'errInvalidUrl')}
              </div>
            ) : (
              <canvas ref={canvasRef} className="ls-editor-canvas" />
            )}
          </div>

          <div className="ls-editor-toolbar">
            <button
              type="button"
              className="ls-btn ls-btn-blue ls-btn-sm"
              onClick={handleAutoAdjust}
            >
              <Wand2 size={15} />
              <span>{t(language, 'autoAdjust')}</span>
            </button>
            <button
              type="button"
              className="ls-btn ls-btn-light ls-btn-sm"
              onClick={() => setEdit((prev) => ({ ...prev, rotation: (prev.rotation + 90) % 360 }))}
            >
              <RotateCw size={15} />
              <span>{t(language, 'rotate')}</span>
            </button>
            <button
              type="button"
              className="ls-btn ls-btn-light ls-btn-sm"
              onClick={() => setEdit((prev) => ({ ...prev, flipX: !prev.flipX }))}
            >
              <FlipHorizontal size={15} />
              <span>{t(language, 'flip')}</span>
            </button>
            <button
              type="button"
              className="ls-btn ls-btn-outline ls-btn-sm"
              onClick={() => setEdit(DEFAULT_EDIT)}
            >
              <RotateCcw size={15} />
              <span>{t(language, 'resetEdit')}</span>
            </button>
          </div>

          <div className="ls-editor-sliders">
            <label className="ls-slider-row">
              <span>{t(language, 'brightness')}</span>
              <input
                type="range"
                min={60}
                max={150}
                value={edit.brightness}
                onChange={(e) => setEdit((prev) => ({ ...prev, brightness: Number(e.target.value) }))}
              />
              <span className="tabular ls-slider-val">{edit.brightness}%</span>
            </label>

            <label className="ls-slider-row">
              <span>{t(language, 'contrast')}</span>
              <input
                type="range"
                min={60}
                max={160}
                value={edit.contrast}
                onChange={(e) => setEdit((prev) => ({ ...prev, contrast: Number(e.target.value) }))}
              />
              <span className="tabular ls-slider-val">{edit.contrast}%</span>
            </label>

            <label className="ls-slider-row">
              <span>{t(language, 'saturation')}</span>
              <input
                type="range"
                min={0}
                max={180}
                value={edit.saturation}
                onChange={(e) => setEdit((prev) => ({ ...prev, saturation: Number(e.target.value) }))}
              />
              <span className="tabular ls-slider-val">{edit.saturation}%</span>
            </label>

            <label className="ls-slider-row">
              <span>{t(language, 'warmth')}</span>
              <input
                type="range"
                min={0}
                max={80}
                value={edit.warmth}
                onChange={(e) => setEdit((prev) => ({ ...prev, warmth: Number(e.target.value) }))}
              />
              <span className="tabular ls-slider-val">{edit.warmth}%</span>
            </label>

            <label className="ls-slider-row">
              <span>{t(language, 'zoom')}</span>
              <input
                type="range"
                min={100}
                max={180}
                value={Math.round(edit.zoom * 100)}
                onChange={(e) => setEdit((prev) => ({ ...prev, zoom: Number(e.target.value) / 100 }))}
              />
              <span className="tabular ls-slider-val">{Math.round(edit.zoom * 100)}%</span>
            </label>
          </div>

          <div className="ls-grid-2" style={{ marginTop: 14 }}>
            <button type="button" className="ls-btn ls-btn-light" onClick={onCancel}>
              {t(language, 'cancel')}
            </button>
            <button type="button" className="ls-btn ls-btn-blue" onClick={handleApply}>
              {t(language, 'applyEdit')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
