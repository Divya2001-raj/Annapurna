import { useRef } from 'react';
import { Camera, CheckCircle2, Trash2, Upload, Film } from 'lucide-react';
import type { ProofMedia } from '../types/annapurna';

interface ProofUploadSlotProps {
  title: string;
  subtitle: string;
  proof: ProofMedia | null;
  demoImageUrl?: string;
  onUpload: (media: ProofMedia) => void;
  onToggleVerify: () => void;
  onRemove: () => void;
}

export function ProofUploadSlot({
  title,
  subtitle,
  proof,
  demoImageUrl,
  onUpload,
  onToggleVerify,
  onRemove,
}: ProofUploadSlotProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isVideo = file.type.startsWith('video/');
    const reader = new FileReader();
    reader.onload = () => {
      const resultUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!resultUrl) return;
      onUpload({
        file_name: file.name,
        media_type: isVideo ? 'video' : 'image',
        preview_url: resultUrl,
        uploaded_at: new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
        verified: false,
        source: 'upload',
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleLoadDemo = () => {
    if (!demoImageUrl) return;
    onUpload({
      file_name: title.toLowerCase().includes('chef')
        ? 'sample_packing_proof.jpg'
        : 'sample_rider_handoff.jpg',
      media_type: 'image',
      preview_url: demoImageUrl,
      uploaded_at: new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      verified: true,
      source: 'demo',
    });
  };

  return (
    <div className="flex flex-col rounded-2xl border border-[#E6DFD4] bg-[#FAF8F4] p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4 className="font-sans text-sm font-semibold text-[#1F1D1A]">{title}</h4>
          <p className="mt-0.5 text-xs text-[#726A60]">{subtitle}</p>
        </div>
        {proof && (
          <span
            className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap ${
              proof.verified ? 'text-[#1F5136]' : 'text-[#8F5B09]'
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            {proof.verified ? 'Verified' : 'Pending check'}
          </span>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*,video/*"
        onChange={handleFileChange}
        className="sr-only"
      />

      {proof ? (
        <div className="mt-3 space-y-2.5">
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl border border-[#E6DFD4] bg-[#EAE3D9]">
            {proof.media_type === 'video' ? (
              <video
                src={proof.preview_url}
                controls
                className="h-full w-full object-cover"
              />
            ) : (
              <img
                src={proof.preview_url}
                alt={title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#565048]">
            <span className="inline-flex min-w-0 items-center gap-1.5 truncate">
              {proof.media_type === 'video' ? (
                <Film className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Camera className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="truncate">{proof.file_name}</span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0 tabular-nums">{proof.uploaded_at}</span>
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleVerify}
                className="min-h-[36px] whitespace-nowrap rounded-lg border border-[#D4C8B8] bg-white px-2.5 text-xs font-medium text-[#1F1D1A] transition-colors hover:bg-[#F3EFE8]"
              >
                {proof.verified ? 'Mark pending' : 'Verify proof'}
              </button>
              <button
                type="button"
                onClick={onRemove}
                aria-label={`Remove ${title}`}
                className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-[#E6DFD4] bg-white text-[#726A60] transition-colors hover:text-[#822727]"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="flex min-h-[88px] w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#CFC4B4] bg-white px-4 py-4 text-center transition-colors hover:border-[#B84A27] hover:bg-[#FDFBF8]"
          >
            <Upload className="h-5 w-5 text-[#B84A27]" />
            <span className="text-xs font-medium text-[#1F1D1A]">Upload photo or video</span>
            <span className="text-[11px] text-[#726A60]">Stored locally for live prototype demo</span>
          </button>

          {demoImageUrl && (
            <button
              type="button"
              onClick={handleLoadDemo}
              className="min-h-[38px] self-start rounded-lg px-2.5 text-xs font-medium text-[#B84A27] underline decoration-[#B84A27]/35 underline-offset-4 transition-colors hover:text-[#9A3B1D]"
            >
              Load sample demo proof
            </button>
          )}
        </div>
      )}
    </div>
  );
}
