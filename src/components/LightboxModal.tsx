import { X } from 'lucide-react';

interface LightboxModalProps {
  image: { src: string; title: string; caption: string } | null;
  onClose: () => void;
}

export function LightboxModal({ image, onClose }: LightboxModalProps) {
  if (!image) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <button
        type="button"
        aria-label="Close image preview"
        className="absolute inset-0 bg-black/82"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-label={image.title}
        className="relative z-10 flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-[#1A1216] text-[#FAF5F3] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <h3 className="font-display text-2xl font-semibold">{image.title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="flex h-10 w-10 items-center justify-center rounded-full text-white/75 transition-colors hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-1 flex-col items-center justify-center overflow-auto bg-[#110C0E] p-4 sm:p-6">
          <img
            src={image.src}
            alt={image.title}
            referrerPolicy="no-referrer"
            className="max-h-[68vh] w-auto rounded-lg object-contain"
          />
          <p className="mt-4 max-w-2xl text-center text-sm leading-relaxed text-[#FAF5F3]/75">
            {image.caption}
          </p>
        </div>
      </div>
    </div>
  );
}
