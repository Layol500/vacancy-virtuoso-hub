import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Play, Upload, ChevronRight } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { VideoCard } from "@/components/VideoCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  getFeaturedVideo,
  getContinueWatching,
  getRecentVideos,
  getVideosByGenre,
  getThumbnailUrl,
  formatDuration,
  getSignedVideoUrl,
} from "@/lib/streaming";
import { GENRES } from "@/types/streaming";
import type { Video, VideoWithProgress } from "@/types/streaming";

export const Route = createFileRoute("/_app/")({
  component: Home,
});

function Home() {
  const { user } = useAuth();
  const userId = user?.id ?? "";

  const { data: featured, isLoading: featuredLoading } = useQuery({
    queryKey: ["featured-video", userId],
    queryFn: () => getFeaturedVideo(userId),
    enabled: !!userId,
  });

  const { data: continueWatching = [] } = useQuery({
    queryKey: ["continue-watching", userId],
    queryFn: () => getContinueWatching(userId),
    enabled: !!userId,
  });

  const { data: recentVideos = [], isLoading: recentLoading } = useQuery({
    queryKey: ["recent-videos", userId],
    queryFn: () => getRecentVideos(userId, 10),
    enabled: !!userId,
  });

  // Fetch signed URL for featured video thumbnail
  const { data: featuredThumbUrl } = useQuery({
    queryKey: ["featured-thumb", featured?.thumbnail_path],
    queryFn: () =>
      featured?.thumbnail_path ? getThumbnailUrl(featured.thumbnail_path) : null,
    enabled: !!featured?.thumbnail_path,
  });

  // Fetch signed URL for featured video itself (for preview)
  const { data: featuredVideoUrl } = useQuery({
    queryKey: ["featured-video-url", featured?.video_path],
    queryFn: () =>
      featured?.video_path ? getSignedVideoUrl(featured.video_path) : null,
    enabled: !!featured?.video_path,
  });

  // Fetch genre rows only for genres that have content
  const genreQueries = useQuery({
    queryKey: ["genre-rows", userId],
    queryFn: async () => {
      const results = await Promise.all(
        GENRES.map(async (genre) => {
          const videos = await getVideosByGenre(userId, genre);
          return { genre, videos };
        }),
      );
      return results.filter((r) => r.videos.length > 0);
    },
    enabled: !!userId,
  });

  const isEmpty =
    !featuredLoading &&
    !recentLoading &&
    !featured &&
    recentVideos.length === 0 &&
    continueWatching.length === 0;

  return (
    <div className="min-h-screen bg-zinc-900">
      {/* Hero Banner */}
      {featuredLoading ? (
        <Skeleton className="w-full h-[60vh] rounded-none bg-zinc-800" />
      ) : featured ? (
        <HeroBanner
          video={featured}
          thumbnailUrl={featuredThumbUrl ?? undefined}
          videoUrl={featuredVideoUrl ?? undefined}
        />
      ) : null}

      {/* Content rows */}
      <div className="px-4 md:px-8 pb-8 space-y-10 mt-8">
        {isEmpty && (
          <div className="flex flex-col items-center justify-center py-24 text-center">
            <div className="bg-zinc-800 rounded-full p-6 mb-4">
              <Play className="size-10 text-zinc-500" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">Your library is empty</h2>
            <p className="text-zinc-400 mb-6 max-w-sm">
              Upload your first video to get started. Your personal streaming site awaits.
            </p>
            <Button asChild className="bg-red-600 hover:bg-red-700 text-white">
              <Link to="/upload">
                <Upload className="size-4 mr-2" />
                Upload a Video
              </Link>
            </Button>
          </div>
        )}

        {continueWatching.length > 0 && (
          <VideoRow
            title="Continue Watching"
            videos={continueWatching}
            withProgress
          />
        )}

        {recentVideos.length > 0 && (
          <VideoRow title="Recently Added" videos={recentVideos} />
        )}

        {genreQueries.data?.map(({ genre, videos }) => (
          <VideoRow key={genre} title={genre} videos={videos} />
        ))}
      </div>
    </div>
  );
}

function HeroBanner({
  video,
  thumbnailUrl,
  videoUrl,
}: {
  video: Video;
  thumbnailUrl?: string;
  videoUrl?: string;
}) {
  return (
    <div className="relative w-full h-[55vh] min-h-[380px] overflow-hidden">
      {/* Background */}
      {thumbnailUrl ? (
        <img
          src={thumbnailUrl}
          alt={video.title}
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-zinc-800 to-zinc-950" />
      )}

      {/* Gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-zinc-900 via-zinc-900/40 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-r from-zinc-900/80 via-zinc-900/20 to-transparent" />

      {/* Content */}
      <div className="absolute bottom-0 left-0 right-0 p-6 md:p-10 pb-10 md:pb-14 max-w-2xl">
        {video.genre && (
          <span className="inline-block bg-red-600 text-white text-xs font-semibold uppercase tracking-wider px-2.5 py-1 rounded mb-3">
            {video.genre}
          </span>
        )}
        <h2 className="text-3xl md:text-5xl font-bold text-white mb-3 leading-tight">
          {video.title}
        </h2>
        <div className="flex items-center gap-3 text-zinc-300 text-sm mb-4">
          {video.year && <span>{video.year}</span>}
          {video.duration && (
            <>
              <span className="text-zinc-600">•</span>
              <span>{formatDuration(video.duration)}</span>
            </>
          )}
        </div>
        {video.description && (
          <p className="text-zinc-300 text-sm md:text-base line-clamp-3 mb-6 max-w-lg">
            {video.description}
          </p>
        )}
        <div className="flex items-center gap-3">
          <Button
            asChild
            size="lg"
            className="bg-white text-zinc-900 hover:bg-zinc-100 font-semibold px-8"
          >
            <Link to="/watch/$videoId" params={{ videoId: video.id }}>
              <Play className="size-5 mr-2 fill-zinc-900" />
              Play
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="border-zinc-500 text-white bg-zinc-900/50 hover:bg-zinc-800 hover:border-zinc-400"
          >
            <Link to="/browse">Browse All</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function VideoRow({
  title,
  videos,
  withProgress = false,
}: {
  title: string;
  videos: (Video | VideoWithProgress)[];
  withProgress?: boolean;
}) {
  // Get thumbnail URLs for videos that have them
  const thumbUrls = Object.fromEntries(
    videos
      .filter((v) => v.thumbnail_path)
      .map((v) => [v.id, getThumbnailUrl(v.thumbnail_path!)]),
  );

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        <Link
          to="/browse"
          className="flex items-center gap-1 text-sm text-zinc-400 hover:text-white transition-colors"
        >
          See all <ChevronRight className="size-4" />
        </Link>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-none -mx-1 px-1">
        {videos.map((video) => {
          const vwp = video as VideoWithProgress;
          const progressPct =
            withProgress && vwp.progress !== undefined && video.duration
              ? Math.round((vwp.progress / video.duration) * 100)
              : undefined;
          return (
            <div key={video.id} className="flex-none w-48 md:w-56">
              <VideoCard
                video={video}
                thumbnailUrl={thumbUrls[video.id]}
                progress={progressPct}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
