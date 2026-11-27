'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, RefreshCw, X, CheckCircle2, SwitchCamera, ImagePlus, Loader2 } from 'lucide-react';
import { saveMedia, useMedia } from '@/lib/mediaStore';

type Facing = 'user' | 'environment';

interface PhotoCaptureProps {
  /** e.g. "Selfie with parcel" */
  title: string;
  hint: string;
  facing: Facing;
  /** id prefix, e.g. `${shipmentId}:pickup:selfie` */
  idPrefix: string;
  /** watermark lines */
  stamp: { trackingNumber: string; stage: string; driverName: string };
  value?: string;
  onCaptured: (photoId: string) => void;
  testId?: string;
}

const MAX_SIDE = 960;

/** Draw an image/video frame to a canvas, scaled down, with a proof watermark. */
function renderProof(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  stamp: PhotoCaptureProps['stamp'],
  title: string
): string {
  const scale = Math.min(1, MAX_SIDE / Math.max(srcW, srcH));
  const w = Math.round(srcW * scale);
  const h = Math.round(srcH * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(source, 0, 0, w, h);

  // Proof stamp band
  const band = Math.max(46, Math.round(h * 0.11));
  ctx.fillStyle = 'rgba(16,31,54,0.78)';
  ctx.fillRect(0, h - band, w, band);
  ctx.fillStyle = '#F28C28';
  ctx.fillRect(0, h - band, 6, band);
  const fs = Math.max(12, Math.round(band * 0.3));
  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${fs}px system-ui, -apple-system, Segoe UI, sans-serif`;
  ctx.textBaseline = 'top';
  ctx.fillText(`${stamp.trackingNumber} • ${stamp.stage.toUpperCase()} – ${title.toUpperCase()}`, 14, h - band + band * 0.14, w - 24);
  ctx.font = `600 ${Math.round(fs * 0.85)}px system-ui, -apple-system, Segoe UI, sans-serif`;
  const when = new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  ctx.fillText(`${when} • ${stamp.driverName}`, 14, h - band + band * 0.56, w - 24);
  return canvas.toDataURL('image/jpeg', 0.72);
}

export function PhotoCapture({ title, hint, facing, idPrefix, stamp, value, onCaptured, testId }: PhotoCaptureProps) {
  const [open, setOpen] = useState(false);
  const { media } = useMedia(value);

  return (
    <div
      className={`rounded-xl border-2 p-2.5 transition ${value ? 'border-emerald-300 bg-emerald-50/60' : 'border-dashed border-slate-300 bg-slate-50'}`}
      data-photo-slot={testId}
      data-captured={value ? 'yes' : 'no'}
    >
      <div className="flex items-center justify-between gap-2 mb-2">
        <p className="text-[11px] font-extrabold text-navy flex items-center gap-1.5">
          {value ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <Camera className="w-3.5 h-3.5 text-brand-orange" />}
          {title} *
        </p>
        <span className="text-[9px] font-bold uppercase text-slate-400">{facing === 'user' ? 'Front cam' : 'Back cam'}</span>
      </div>

      {value && media ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={media.dataUrl} alt={title} className="w-full aspect-[4/3] object-cover rounded-lg bg-slate-200" />
      ) : (
        <div className="w-full aspect-[4/3] rounded-lg bg-white border border-slate-200 flex flex-col items-center justify-center text-center px-3">
          <Camera className="w-7 h-7 text-slate-300" />
          <p className="text-[10px] text-slate-500 mt-1 leading-snug">{hint}</p>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen(true)}
        data-testid={testId ? `${testId}-btn` : undefined}
        className={`mt-2 w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold transition ${
          value ? 'bg-white border border-slate-200 text-navy hover:border-brand-orange' : 'bg-navy text-white hover:bg-navy-700'
        }`}
      >
        {value ? <RefreshCw className="w-3.5 h-3.5" /> : <Camera className="w-3.5 h-3.5" />}
        {value ? 'Retake' : facing === 'user' ? 'Take Selfie' : 'Take Photo'}
      </button>

      {open && (
        <CameraModal
          title={title}
          hint={hint}
          facing={facing}
          stamp={stamp}
          onClose={() => setOpen(false)}
          onDone={async (dataUrl) => {
            const id = `${idPrefix}:${Date.now()}`;
            await saveMedia(id, dataUrl, title);
            onCaptured(id);
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}

function CameraModal({
  title,
  hint,
  facing: initialFacing,
  stamp,
  onClose,
  onDone,
}: {
  title: string;
  hint: string;
  facing: Facing;
  stamp: PhotoCaptureProps['stamp'];
  onClose: () => void;
  onDone: (dataUrl: string) => Promise<void>;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [facing, setFacing] = useState<Facing>(initialFacing);
  const [status, setStatus] = useState<'starting' | 'live' | 'unavailable'>('starting');
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }, []);

  // Start the camera
  useEffect(() => {
    let cancelled = false;
    (async () => {
      stop();
      setStatus('starting');
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('unavailable');
        setError(
          window.isSecureContext
            ? 'Live camera is not supported in this browser.'
            : 'Live camera needs a secure (https) connection. Use the phone camera button below.'
        );
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facing }, width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => undefined);
        }
        setStatus('live');
        setError('');
      } catch (e) {
        if (cancelled) return;
        const name = (e as DOMException)?.name;
        setStatus('unavailable');
        setError(
          name === 'NotAllowedError'
            ? 'Camera permission was denied. Allow camera access for this site, or use the phone camera button below.'
            : 'No camera could be started. Use the phone camera button below.'
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [facing, stop]);

  useEffect(() => stop, [stop]);

  // Lock page scroll while open
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  const capture = () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    setPreview(renderProof(v, v.videoWidth, v.videoHeight, stamp, title));
  };

  const onFile = (file?: File) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setPreview(renderProof(img, img.naturalWidth, img.naturalHeight, stamp, title));
      URL.revokeObjectURL(url);
    };
    img.onerror = () => {
      setError('That file could not be read as an image.');
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  const confirm = async () => {
    if (!preview) return;
    setSaving(true);
    try {
      await onDone(preview);
      stop();
    } catch {
      setError('Could not save the photo on this device. Please try again.');
      setSaving(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-black/90 flex flex-col" role="dialog" aria-label={title} data-testid="camera-modal">
      <div className="flex items-center justify-between px-4 py-3 text-white">
        <div>
          <p className="text-sm font-extrabold">{title}</p>
          <p className="text-[11px] text-slate-300">{hint}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            stop();
            onClose();
          }}
          className="p-2 rounded-full bg-white/10 hover:bg-white/20"
          aria-label="Close camera"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 flex items-center justify-center px-3 min-h-0">
        {preview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={preview} alt="Captured preview" className="max-h-full max-w-full rounded-xl object-contain" />
        ) : status === 'unavailable' ? (
          <div className="max-w-sm text-center text-white space-y-3">
            <Camera className="w-12 h-12 mx-auto text-brand-orange" />
            <p className="text-sm">{error}</p>
          </div>
        ) : (
          <div className="relative max-h-full max-w-full">
            <video
              ref={videoRef}
              playsInline
              muted
              className={`max-h-[70vh] max-w-full rounded-xl bg-black ${facing === 'user' ? '-scale-x-100' : ''}`}
            />
            {status === 'starting' && (
              <div className="absolute inset-0 flex items-center justify-center text-white text-xs gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Starting camera…
              </div>
            )}
          </div>
        )}
      </div>

      {error && status === 'live' && <p className="text-center text-xs text-rose-300 px-4">{error}</p>}

      <div className="px-4 py-5 flex items-center justify-center gap-3">
        {preview ? (
          <>
            <button
              type="button"
              onClick={() => setPreview(null)}
              className="px-5 py-3 rounded-xl bg-white/10 text-white text-sm font-bold hover:bg-white/20"
            >
              Retake
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={saving}
              data-testid="camera-use-photo"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-emerald-500 text-white text-sm font-extrabold hover:bg-emerald-600 disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />} Use Photo
            </button>
          </>
        ) : (
          <>
            {status === 'live' && (
              <>
                <button
                  type="button"
                  onClick={() => setFacing((f) => (f === 'user' ? 'environment' : 'user'))}
                  className="p-3 rounded-full bg-white/10 text-white hover:bg-white/20"
                  aria-label="Switch camera"
                >
                  <SwitchCamera className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={capture}
                  data-testid="camera-shutter"
                  className="w-16 h-16 rounded-full bg-white border-4 border-brand-orange shadow-lg active:scale-95 transition"
                  aria-label="Capture photo"
                />
              </>
            )}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className={`inline-flex items-center gap-1.5 rounded-xl text-white text-xs font-bold ${
                status === 'live' ? 'p-3 bg-white/10 hover:bg-white/20' : 'px-5 py-3 bg-brand-orange hover:bg-brand-orange-hover'
              }`}
              aria-label="Use phone camera app"
            >
              <ImagePlus className="w-5 h-5" />
              {status !== 'live' && 'Open Phone Camera'}
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture={facing}
              className="hidden"
              onChange={(e) => {
                onFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
