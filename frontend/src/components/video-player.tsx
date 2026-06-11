'use client';

interface VideoPlayerProps {
  src: string | null | undefined;
  poster?: string | null;
  onComplete?: () => void;
}

export function VideoPlayer({ src, poster, onComplete }: VideoPlayerProps) {
  if (!src) {
    return (
      <div className="aspect-video w-full rounded-xl bg-slate-100 flex items-center justify-center text-slate-500">
        Chưa có video
      </div>
    );
  }
  return (
    <video
      key={src}
      data-testid="video-player"
      src={src}
      poster={poster ?? undefined}
      controls
      className="aspect-video w-full rounded-xl bg-black"
      onEnded={onComplete}
    />
  );
}
