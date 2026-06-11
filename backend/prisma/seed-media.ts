import { LessonAssetStatus } from '@prisma/client';

const LOCAL_POSTERS = {
  foundation: '/demo/video-posters/foundation.svg',
  verify: '/demo/video-posters/verify.svg',
  explorer: '/demo/video-posters/explorer.svg',
  security: '/demo/video-posters/security.svg',
  audit: '/demo/video-posters/audit.svg',
  defi: '/demo/video-posters/defi.svg',
  operations: '/demo/video-posters/operations.svg',
} as const;

/** Stable media URLs for demo / seed (no Cloudinary upload required). */
export const SEED_VIDEOS = {
  blaze: {
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
    thumb: LOCAL_POSTERS.foundation,
    durationSeconds: 15,
    bytes: 2_500_000,
    format: 'mp4',
  },
  escapes: {
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
    thumb: LOCAL_POSTERS.verify,
    durationSeconds: 15,
    bytes: 2_800_000,
    format: 'mp4',
  },
  fun: {
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4',
    thumb: LOCAL_POSTERS.explorer,
    durationSeconds: 60,
    bytes: 5_600_000,
    format: 'mp4',
  },
  joyrides: {
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4',
    thumb: LOCAL_POSTERS.security,
    durationSeconds: 15,
    bytes: 3_100_000,
    format: 'mp4',
  },
  meltdowns: {
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerMeltdowns.mp4',
    thumb: LOCAL_POSTERS.audit,
    durationSeconds: 15,
    bytes: 2_900_000,
    format: 'mp4',
  },
  elephantsDream: {
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ElephantsDream.mp4',
    thumb: LOCAL_POSTERS.defi,
    durationSeconds: 634,
    bytes: 52_000_000,
    format: 'mp4',
  },
  sintel: {
    url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/Sintel.mp4',
    thumb: LOCAL_POSTERS.operations,
    durationSeconds: 887,
    bytes: 68_000_000,
    format: 'mp4',
  },
} as const;

export const SEED_COURSE_THUMBNAILS = {
  blockchain: '/demo/course-thumbnails/blockchain-foundation.svg',
  security: '/demo/course-thumbnails/smart-contract-security.svg',
  defi: '/demo/course-thumbnails/defi-risk-management.svg',
  enterprise: '/demo/course-thumbnails/enterprise-governance.svg',
  wallet: '/demo/course-thumbnails/wallet-operations.svg',
} as const;

export type SeedLessonMedia = {
  videoPublicId: string;
  videoUrl: string;
  thumbnailUrl: string;
  durationSeconds: number;
  format: string;
  bytes: number;
  assetStatus: LessonAssetStatus;
};

export function lessonMedia(
  courseSlug: string,
  orderIndex: number,
  video: (typeof SEED_VIDEOS)[keyof typeof SEED_VIDEOS],
): SeedLessonMedia {
  return {
    videoPublicId: `seed/${courseSlug}/lesson-${orderIndex}`,
    videoUrl: video.url,
    thumbnailUrl: video.thumb,
    durationSeconds: video.durationSeconds,
    format: video.format,
    bytes: video.bytes,
    assetStatus: LessonAssetStatus.READY,
  };
}
