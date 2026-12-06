import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Image as ImageIcon,
  Loader2,
  RotateCcw,
  Send,
  SwitchCamera,
  X,
} from 'lucide-react';
import type { AttachmentPayload } from '../types/novyx';
import { processCanvasCapture, processImageFile } from '../lib/imageTools';

interface CameraModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAttachPhoto: (attachment: AttachmentPayload) => void;
  onAskWithPhoto: (attachment: AttachmentPayload, question: string) => void;
  onOpenGallery: () => void;
}

export function CameraModal({
  isOpen,
  onClose,
  onAttachPhoto,
  onAskWithPhoto,
  onOpenGallery,
}: CameraModalProps) {
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [streamReady, setStreamReady] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [captured, setCaptured] = useState<AttachmentPayload | null>(null);
  const [question, setQuestion] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCaptureRef = useRef<HTMLInputElement | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setStreamReady(false);
  }, []);

  useEffect(() => {
    if (!isOpen || captured) {
      stopCameraStream();
      return;
    }

    let cancelled = false;
    setCameraError(null);
    setStreamReady(false);

    const startCamera = async () => {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('Live camera preview is unavailable in this browser. You can still take a photo or choose from your gallery.');
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
          setStreamReady(true);
        }
      } catch {
        if (!cancelled) {
          setCameraError('Camera access was blocked or no camera was detected. Use Device Camera or Photo Gallery below.');
        }
      }
    };

    void startCamera();

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [isOpen, facingMode, captured, stopCameraStream]);

  useEffect(() => {
    if (!isOpen) {
      setCaptured(null);
      setQuestion('');
      setCameraError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCaptureFrame = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight || isProcessing) return;

    setIsProcessing(true);
    try {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (facingMode === 'user') {
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const attachment = await processCanvasCapture(canvas);
      setCaptured(attachment);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleNativeFile = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setIsProcessing(true);
    try {
      const attachment = await processImageFile(files[0]);
      setCaptured(attachment);
      setCameraError(null);
    } catch (err) {
      setCameraError(err instanceof Error ? err.message : 'Unable to load captured photo.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0E0E10] text-white h-[100dvh]">
      <input
        ref={nativeCaptureRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={(e) => {
          void handleNativeFile(e.target.files);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Top Bar */}
      <header className="flex items-center justify-between px-4 sm:px-6 h-14 shrink-0 bg-black/40 backdrop-blur-sm border-b border-white/10">
        <div className="flex items-center gap-2.5">
          <Camera className="w-5 h-5 text-[#2DD4BF]" />
          <span className="text-sm sm:text-base font-semibold">
            {captured ? 'Review Photo' : 'NOVYX Camera'}
          </span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close camera"
          className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-xl text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </header>

      {/* Main Viewfinder or Captured Photo */}
      <div className="flex-1 relative flex items-center justify-center overflow-hidden p-3 sm:p-6">
        {captured ? (
          <div className="w-full max-w-[760px] h-full flex flex-col items-center justify-center gap-4">
            <div className="relative flex-1 min-h-0 w-full flex items-center justify-center rounded-3xl overflow-hidden bg-black border border-white/10">
              <img
                src={captured.previewUrl}
                alt="Captured preview"
                className="max-w-full max-h-full object-contain"
              />
            </div>

            {/* Optional quick question right in camera review */}
            <div className="w-full flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <input
                type="text"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && question.trim()) {
                    e.preventDefault();
                    onAskWithPhoto(captured, question.trim());
                    onClose();
                  }
                }}
                placeholder="Ask anything about this photo (or tap Attach to type/speak later)..."
                className="flex-1 min-h-[46px] px-4 rounded-2xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-white/50 focus:outline-none focus:border-[#2DD4BF]"
              />
            </div>
          </div>
        ) : cameraError ? (
          <div className="max-w-md w-full rounded-3xl bg-[#131B1F] border border-white/10 p-6 text-center space-y-4">
            <div className="w-14 h-14 rounded-2xl bg-[#133A38] text-[#2DD4BF] flex items-center justify-center mx-auto">
              <Camera className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-base font-semibold">Camera Access Needed</h3>
              <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">
                {cameraError}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => nativeCaptureRef.current?.click()}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-[#2DD4BF] text-[#042F2E] text-xs font-semibold hover:bg-[#5EEAD4] transition-colors cursor-pointer"
              >
                <Camera className="w-4 h-4" />
                <span>Device Camera</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGallery();
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-white/10 text-white text-xs font-semibold hover:bg-white/15 transition-colors cursor-pointer"
              >
                <ImageIcon className="w-4 h-4" />
                <span>Photo Gallery</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="relative w-full max-w-[820px] h-full flex items-center justify-center rounded-3xl overflow-hidden bg-black border border-white/10">
            {!streamReady && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-xs text-white/70">
                <Loader2 className="w-7 h-7 animate-spin text-[#2DD4BF]" />
                <span>Starting camera...</span>
              </div>
            )}
            <video
              ref={videoRef}
              playsInline
              autoPlay
              muted
              className={`w-full h-full object-contain ${facingMode === 'user' ? 'scale-x-[-1]' : ''}`}
            />
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <footer className="px-4 sm:px-6 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] bg-black/50 backdrop-blur-sm border-t border-white/10 shrink-0">
        {captured ? (
          <div className="max-w-[760px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => {
                setCaptured(null);
                setQuestion('');
              }}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl bg-white/10 hover:bg-white/15 text-sm font-medium text-white transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retake</span>
            </button>

            <div className="flex items-center gap-2.5 ml-auto">
              <button
                type="button"
                onClick={() => {
                  onAttachPhoto(captured);
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-xl border border-white/25 hover:bg-white/10 text-sm font-medium text-white transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
                <span>Attach</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onAskWithPhoto(
                    captured,
                    question.trim() || 'Look at this photo and explain or help me with whatever is in it.'
                  );
                  onClose();
                }}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-[#2DD4BF] hover:bg-[#5EEAD4] text-[#042F2E] text-sm font-semibold transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Ask NOVYX</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="max-w-[540px] mx-auto flex items-center justify-around gap-4">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenGallery();
              }}
              title="Pick from Photo Gallery"
              aria-label="Pick from Photo Gallery"
              className="inline-flex flex-col items-center justify-center gap-1 min-w-[56px] min-h-[56px] rounded-2xl text-white/85 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ImageIcon className="w-5 h-5" />
              <span className="text-[11px]">Gallery</span>
            </button>

            <button
              type="button"
              onClick={() => void handleCaptureFrame()}
              disabled={!streamReady || isProcessing}
              aria-label="Take photo"
              className="inline-flex items-center justify-center w-18 h-18 rounded-full border-4 border-white bg-white/15 hover:bg-white/25 disabled:opacity-40 transition-all cursor-pointer p-1.5"
            >
              <span className="w-full h-full rounded-full bg-white block" />
            </button>

            <button
              type="button"
              onClick={() =>
                setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'))
              }
              title="Switch front or back camera"
              aria-label="Switch camera"
              className="inline-flex flex-col items-center justify-center gap-1 min-w-[56px] min-h-[56px] rounded-2xl text-white/85 hover:bg-white/10 transition-colors cursor-pointer"
            >
              <SwitchCamera className="w-5 h-5" />
              <span className="text-[11px]">Flip</span>
            </button>
          </div>
        )}
      </footer>
    </div>
  );
}
