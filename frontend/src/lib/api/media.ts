import { api } from './client';
import type { SignedUploadParams } from '@/types/api';

export interface CloudinaryUploadResult {
  public_id: string;
  secure_url: string;
  duration?: number;
  format?: string;
  bytes?: number;
  width?: number;
  height?: number;
  thumbnail_url?: string;
}

export const mediaApi = {
  signVideoUpload(publicIdHint?: string) {
    return api.post<SignedUploadParams>('/media/videos/sign-upload', { publicIdHint });
  },
};

/**
 * Uploads a video file directly to Cloudinary using a server-issued signature.
 * Reports progress through the optional callback (0-100).
 */
export async function uploadVideoToCloudinary(
  file: File,
  signed: SignedUploadParams,
  onProgress?: (pct: number) => void,
): Promise<CloudinaryUploadResult> {
  const url = `https://api.cloudinary.com/v1_1/${signed.cloudName}/${signed.resourceType}/upload`;
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', signed.apiKey);
  form.append('timestamp', String(signed.timestamp));
  form.append('signature', signed.signature);
  form.append('folder', signed.folder);
  form.append('public_id', signed.publicId);
  if (signed.uploadPreset) form.append('upload_preset', signed.uploadPreset);

  return new Promise<CloudinaryUploadResult>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.upload.addEventListener('progress', (e) => {
      if (onProgress && e.lengthComputable) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    });
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status >= 200 && xhr.status < 300) resolve(data);
        else reject(new Error(data?.error?.message ?? 'Tải lên Cloudinary thất bại'));
      } catch (e) {
        reject(e);
      }
    };
    xhr.onerror = () => reject(new Error('Lỗi mạng trong quá trình tải lên'));
    xhr.send(form);
  });
}
