import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, ZoomIn, ZoomOut, RotateCcw, Check, Move } from 'lucide-react';

interface AvatarCropModalProps {
  imageSrc: string;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
}

const CROP_VIEW_SIZE = 260;
const OUTPUT_SIZE = 320;

export const AvatarCropModal: React.FC<AvatarCropModalProps> = ({
  imageSrc,
  onCancel,
  onConfirm,
}) => {
  const [imgDimensions, setImgDimensions] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ pointerX: number; pointerY: number; ox: number; oy: number } | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const img = new Image();
    img.onload = () => {
      setImgDimensions({ w: img.naturalWidth, h: img.naturalHeight });
      imgRef.current = img;
      setZoom(1);
      setOffset({ x: 0, y: 0 });
    };
    img.src = imageSrc;
  }, [imageSrc]);

  // Compute rendered image dimensions so the image always covers the square crop box
  const getRenderMetrics = (z: number) => {
    if (!imgDimensions) return { drawW: CROP_VIEW_SIZE, drawH: CROP_VIEW_SIZE, maxX: 0, maxY: 0 };
    const baseScale = Math.max(CROP_VIEW_SIZE / imgDimensions.w, CROP_VIEW_SIZE / imgDimensions.h);
    const drawW = imgDimensions.w * baseScale * z;
    const drawH = imgDimensions.h * baseScale * z;
    const maxX = Math.max(0, (drawW - CROP_VIEW_SIZE) / 2);
    const maxY = Math.max(0, (drawH - CROP_VIEW_SIZE) / 2);
    return { drawW, drawH, maxX, maxY };
  };

  const clampOffset = (x: number, y: number, z: number) => {
    const { maxX, maxY } = getRenderMetrics(z);
    return {
      x: Math.max(-maxX, Math.min(maxX, x)),
      y: Math.max(-maxY, Math.min(maxY, y)),
    };
  };

  const handleZoomChange = (nextZoom: number) => {
    const clampedZ = Math.max(1, Math.min(3, nextZoom));
    setZoom(clampedZ);
    setOffset((prev) => clampOffset(prev.x, prev.y, clampedZ));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      pointerX: e.clientX,
      pointerY: e.clientY,
      ox: offset.x,
      oy: offset.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.pointerX;
    const dy = e.clientY - dragStartRef.current.pointerY;
    setOffset(clampOffset(dragStartRef.current.ox + dx, dragStartRef.current.oy + dy, zoom));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartRef.current) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleApplyCrop = () => {
    const img = imgRef.current;
    if (!img || !imgDimensions) return;

    const { drawW, drawH } = getRenderMetrics(zoom);
    const canvas = document.createElement('canvas');
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Map viewport coordinates onto output square canvas
    const scaleToOut = OUTPUT_SIZE / CROP_VIEW_SIZE;
    const topLeftX = (CROP_VIEW_SIZE - drawW) / 2 + offset.x;
    const topLeftY = (CROP_VIEW_SIZE - drawH) / 2 + offset.y;

    ctx.fillStyle = '#0B1C30';
    ctx.fillRect(0, 0, OUTPUT_SIZE, OUTPUT_SIZE);
    ctx.drawImage(
      img,
      topLeftX * scaleToOut,
      topLeftY * scaleToOut,
      drawW * scaleToOut,
      drawH * scaleToOut
    );

    canvas.toBlob(
      (blob) => {
        if (!blob) return;
        const mime = blob.type || 'image/webp';
        const ext = mime === 'image/png' ? 'png' : mime === 'image/jpeg' ? 'jpg' : 'webp';
        const croppedFile = new File([blob], `avatar-cropped.${ext}`, { type: mime });
        onConfirm(croppedFile);
      },
      'image/webp',
      0.9
    );
  };

  const { drawW, drawH } = getRenderMetrics(zoom);

  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-[#031427]/85 backdrop-blur-sm">
      <div className="relative w-full max-w-sm rounded-xl bg-white dark:bg-[#0B1C30] p-5 shadow-2xl border border-[#E1BFBB] dark:border-[#26364A]">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel crop"
          className="absolute top-3.5 right-3.5 rounded-lg p-1.5 text-slate-400 hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="text-center mb-4">
          <h3 className="font-headline text-lg font-bold text-[#0B1C30] dark:text-[#D3E4FE]">
            Adjust Profile Photo
          </h3>
          <p className="text-xs text-[#59413E] dark:text-[#E1BFBB]/75 mt-0.5 flex items-center justify-center gap-1">
            <Move className="h-3.5 w-3.5" />
            <span>Drag image to center your face in the square</span>
          </p>
        </div>

        {/* Square Crop Stage */}
        <div className="flex justify-center mb-4">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            style={{ width: CROP_VIEW_SIZE, height: CROP_VIEW_SIZE, touchAction: 'none' }}
            className={`relative overflow-hidden rounded-xl border-2 border-[#006399] dark:border-[#94CCFF] bg-[#031427] select-none ${
              isDragging ? 'cursor-grabbing' : 'cursor-grab'
            }`}
          >
            {imgDimensions && (
              <img
                src={imageSrc}
                alt="Crop preview"
                draggable={false}
                style={{
                  width: drawW,
                  height: drawH,
                  left: (CROP_VIEW_SIZE - drawW) / 2 + offset.x,
                  top: (CROP_VIEW_SIZE - drawH) / 2 + offset.y,
                }}
                className="pointer-events-none absolute max-w-none"
              />
            )}

            {/* Square Rule-of-Thirds + Subtle Face Circle Guide */}
            <div className="pointer-events-none absolute inset-0 border border-white/30">
              <div className="absolute inset-y-0 left-1/3 w-px bg-white/25" />
              <div className="absolute inset-y-0 left-2/3 w-px bg-white/25" />
              <div className="absolute inset-x-0 top-1/3 h-px bg-white/25" />
              <div className="absolute inset-x-0 top-2/3 h-px bg-white/25" />
              <div className="absolute inset-2 rounded-full border border-dashed border-white/50" />
            </div>
          </div>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-2.5 mb-5 px-1">
          <button
            type="button"
            onClick={() => handleZoomChange(zoom - 0.15)}
            aria-label="Zoom out"
            className="p-1.5 rounded-lg border border-[#E1BFBB] dark:border-[#26364A] text-[#59413E] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <input
            type="range"
            min={1}
            max={3}
            step={0.05}
            value={zoom}
            onChange={(e) => handleZoomChange(Number(e.target.value))}
            className="flex-1 accent-[#760009] dark:accent-[#FFB4AC]"
          />
          <button
            type="button"
            onClick={() => handleZoomChange(zoom + 0.15)}
            aria-label="Zoom in"
            className="p-1.5 rounded-lg border border-[#E1BFBB] dark:border-[#26364A] text-[#59413E] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
            title="Reset crop"
            aria-label="Reset crop"
            className="p-1.5 rounded-lg border border-[#E1BFBB] dark:border-[#26364A] text-[#59413E] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E1BFBB]/50 dark:border-[#26364A]">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#E1BFBB] dark:border-[#26364A] px-4 py-2 text-xs font-semibold text-[#0B1C30] dark:text-[#D3E4FE] hover:bg-[#EFF4FF] dark:hover:bg-[#1B2B3F]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleApplyCrop}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#760009] hover:bg-[#991B1B] px-5 py-2 text-xs font-semibold text-white shadow-sm"
          >
            <Check className="h-4 w-4" />
            <span>Crop &amp; Use Photo</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
