'use client';

import { useState } from 'react';
import toast from 'react-hot-toast';
import { mediaApi, uploadVideoToCloudinary, type CloudinaryUploadResult } from '@/lib/api/media';

interface VideoUploaderProps {
  publicIdHint?: string;
  onUploaded: (result: CloudinaryUploadResult) => void;
}

export function VideoUploader({ publicIdHint, onUploaded }: VideoUploaderProps) {
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleFile(file: File) {
    setBusy(true);
    setProgress(0);
    try {
      const signed = await mediaApi.signVideoUpload(publicIdHint);
      const result = await uploadVideoToCloudinary(file, signed, setProgress);
      onUploaded(result);
      toast.success('Tải video thành công');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Tải video thất bại');
    } finally {
      setBusy(false);
      setProgress(null);
    }
  }

  return (
    <div className="space-y-2">
      <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center hover:border-brand-400 hover:bg-brand-50/50">
        <span className="text-sm font-medium text-slate-700">Chọn file video để tải lên</span>
        <span className="mt-1 text-xs text-slate-500">
          Tải trực tiếp lên Cloudinary qua chữ ký từ backend
        </span>
        <input
          type="file"
          accept="video/*"
          className="hidden"
          disabled={busy}
          data-testid="video-upload-input"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleFile(f);
          }}
        />
      </label>
      {progress !== null && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full bg-brand-500 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
      {progress !== null && (
        <p className="text-xs text-slate-500">Đang tải lên… {progress}%</p>
      )}
    </div>
  );
}
