import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { randomBytes } from 'crypto';

export interface SignedUploadParams {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  publicId: string;
  signature: string;
  resourceType: 'video';
  uploadPreset?: string;
}

@Injectable()
export class MediaService implements OnModuleInit {
  constructor(private readonly config: ConfigService) {}

  onModuleInit(): void {
    cloudinary.config({
      cloud_name: this.config.get<string>('media.cloudName'),
      api_key: this.config.get<string>('media.apiKey'),
      api_secret: this.config.get<string>('media.apiSecret'),
      secure: true,
    });
  }

  /**
   * Generates parameters that the frontend needs to upload directly
   * to Cloudinary using a signed (server-side) signature.
   * The backend never sees the video bytes.
   */
  signVideoUpload(publicIdHint?: string): SignedUploadParams {
    const cloudName = this.config.getOrThrow<string>('media.cloudName');
    const apiKey = this.config.getOrThrow<string>('media.apiKey');
    const apiSecret = this.config.getOrThrow<string>('media.apiSecret');
    const folder = this.config.getOrThrow<string>('media.folder');
    const uploadPreset = this.config.get<string>('media.uploadPreset') || undefined;

    const timestamp = Math.floor(Date.now() / 1000);
    const publicId = this.buildPublicId(publicIdHint);

    const paramsToSign: Record<string, string | number> = {
      folder,
      public_id: publicId,
      timestamp,
    };
    if (uploadPreset) {
      paramsToSign.upload_preset = uploadPreset;
    }

    const signature = cloudinary.utils.api_sign_request(paramsToSign, apiSecret);

    return {
      cloudName,
      apiKey,
      timestamp,
      folder,
      publicId,
      signature,
      resourceType: 'video',
      uploadPreset,
    };
  }

  private buildPublicId(hint?: string): string {
    const slug = (hint ?? 'lesson').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 60) || 'lesson';
    return `${slug}-${Date.now()}-${randomBytes(3).toString('hex')}`;
  }
}
