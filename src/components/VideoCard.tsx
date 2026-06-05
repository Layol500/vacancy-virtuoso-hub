import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDuration, getTitleGradient } from "@/lib/streaming";
import type { Video } from "@/types/streaming";

interface VideoCardProps {
  video: Video;
  thumbnailUrl?: string;
  /** Progress as a percentage 0-100 */
  progress?: number;
  className?: string;
}

export function VideoCard({ video, thumbnailUrl, progress, className }: VideoCardProps) {
  const gradient = getTitleGradient(video.title);

  return (
    <Link
      to="/watch/$videoId"
      params={{ videoId: video.id }}
      className={cn(
        "group block rounded-lg overflow-hidden bg-zinc-900 hover:bg-zinc-800 transition-all duration-200 hover:scale-105 hover:shadow-2xl hover:shadow-black/50 relative cursor-pointer",
        className,
      )}
    >
      {/* Thumbnail */}
      <div className="relative aspect-video overflow-hidden">
        {thumbnailUrl ? (
          <img
            src={thumbnailUrl}
            alt={video.title}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            loading="lazy"
          />
        ) : (
          <div
            className={cn(
              "w-full h-full bg-gradient-to-br flex items-center justify-center",
              gradient,
            )}
          >
            <span className="text-white/40 text-4xl font-bold uppercase">
              {video.title.slice(0, 2)}
            </span>
          </div>
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
          <div className="bg-white rounded-full p-3 shadow-lg transform scale-90 group-hover:scale-100 transition-transform duration-200">
            <Play className="size-6 text-zinc-900 fill-zinc-900 ml-0.5" />
          </div>
        </div>

        {/* Progress bar */}
        {progress !== undefined && progress > 0 && (
          <div className="absolute bottom-0 inset-x-0 h-1 bg-zinc-700">
            <div
              className="h-full bg-red-600 transition-all"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
        )}

        {/* Genre badge */}
        {video.genre && (
          <div className="absolute top-2 left-2">
            <span className="bg-black/70 text-white text-[10px] font-medium px-2 py-0.5 rounded uppercase tracking-wide">
              {video.genre}
            </span>
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <h3 className="text-white font-medium text-sm leading-tight line-clamp-1 group-hover:text-red-400 transition-colors">
          {video.title}
        </h3>
        <div className="flex items-center gap-2 mt-1">
          {video.year && (
            <span className="text-zinc-400 text-xs">{video.year}</span>
          )}
          {video.duration && (
            <span className="text-zinc-500 text-xs">{formatDuration(video.duration)}</span>
          )}
        </div>
        {video.description && (
          <p className="text-zinc-400 text-xs mt-1.5 line-clamp-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
            {video.description}
          </p>
        )}
      </div>
    </Link>
  );
}
