import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useEffect, useCallback } from "react";
import { ChevronLeft } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { VideoCard } from "@/components/VideoCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  getVideoById,
  getVideos,
  getSignedVideoUrl,
  getThumbnailUrl,
  saveProgress,
  incrementViewCount,
  formatDuration,
} from "@/lib/streaming";

export const Route = createFileRoute("/_app/watch/$videoId")({
  component: WatchPage,
});

function WatchPage() {
  const { videoId } = Route.useParams();
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasSavedViewRef = useRef(false);

  const { data: video, isLoading: videoLoading } = useQuery({
    queryKey: ["video", videoId],
    queryFn: () => getVideoById(videoId),
    enabled: !!videoId,
  });

  const { data: signedUrl, isLoading: urlLoading } = useQuery({
    queryKey: ["signed-url", video?.video_path],
    queryFn: () => (video?.video_path ? getSignedVideoUrl(video.video_path) : null),
    enabled: !!video?.video_path,
    staleTime: 50 * 60 * 1000, // 50 minutes (signed URL valid for 1 hour)
  });

  const { data: allVideos = [] } = useQuery({
    queryKey: ["all-videos", userId],
    queryFn: () => getVideos(userId),
    enabled: !!userId,
  });

  const upNext = allVideos.filter((v) => v.id !== videoId).slice(0, 8);

  const saveMutation = useMutation({
    mutationFn: ({
      progress,
      duration,
    }: {
      progress: number;
      duration: number;
    }) => saveProgress(userId, videoId, progress, duration),
    onError: () => {
      // silently fail progress saves
    },
  });

  const saveCurrentProgress = useCallback(() => {
    if (!videoRef.current || !userId) return;
    const { currentTime, duration } = videoRef.current;
    if (duration > 0 && currentTime > 0) {
      saveMutation.mutate({ progress: currentTime, duration });
    }
  }, [userId, saveMutation]);

  // Auto-save progress every 5 seconds
  useEffect(() => {
    progressIntervalRef.current = setInterval(saveCurrentProgress, 5000);
    return () => {
      if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
      saveCurrentProgress(); // save on unmount
    };
  }, [saveCurrentProgress]);

  // Track view count once
  useEffect(() => {
    if (video && !hasSavedViewRef.current) {
      hasSavedViewRef.current = true;
      incrementViewCount(videoId).catch(() => {});
      queryClient.invalidateQueries({ queryKey: ["all-videos", userId] });
    }
  }, [video, videoId, userId, queryClient]);

  // Update video duration in DB after metadata loads
  const handleMetadataLoaded = useCallback(() => {
    if (!videoRef.current || !video) return;
    const duration = Math.floor(videoRef.current.duration);
    if (duration > 0 && (!video.duration || Math.abs(video.duration - duration) > 5)) {
      import("@/lib/streaming").then(({ updateVideoMetadata }) => {
        updateVideoMetadata(videoId, { duration }).catch(() => {});
      });
    }
  }, [video, videoId]);

  if (videoLoading || urlLoading) {
    return (
      <div className="min-h-screen bg-zinc-900 p-6">
        <Skeleton className="w-full aspect-video bg-zinc-800 rounded-xl mb-6" />
        <Skeleton className="h-8 w-1/2 bg-zinc-800 rounded mb-3" />
        <Skeleton className="h-4 w-1/3 bg-zinc-800 rounded" />
      </div>
    );
  }

  if (!video) {
    return (
      <div className="min-h-screen bg-zinc-900 flex items-center justify-center">
        <div className="text-center">
          <p className="text-zinc-400 text-lg mb-4">Video not found</p>
          <Button asChild className="bg-red-600 hover:bg-red-700 text-white">
            <Link to="/browse">Back to Browse</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-900">
      <div className="flex flex-col xl:flex-row gap-0 xl:gap-6 xl:p-6">
        {/* Main player column */}
        <div className="flex-1 min-w-0">
          {/* Back button */}
          <div className="px-4 pt-4 pb-2 xl:px-0 xl:pt-0">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate({ to: "/browse" })}
              className="text-zinc-400 hover:text-white hover:bg-zinc-800 -ml-2"
            >
              <ChevronLeft className="size-4 mr-1" />
              Back
            </Button>
          </div>

          {/* Video player */}
          <div className="w-full bg-black xl:rounded-xl overflow-hidden shadow-2xl">
            {signedUrl ? (
              <video
                ref={videoRef}
                src={signedUrl}
                controls
                className="w-full aspect-video"
                onLoadedMetadata={handleMetadataLoaded}
                onEnded={saveCurrentProgress}
              >
                Your browser does not support the video element.
              </video>
            ) : (
              <div className="w-full aspect-video flex items-center justify-center bg-zinc-950">
                <p className="text-zinc-500">Unable to load video</p>
              </div>
            )}
          </div>

          {/* Video info */}
          <div className="px-4 xl:px-0 py-5">
            <h1 className="text-2xl font-bold text-white mb-2">{video.title}</h1>
            <div className="flex flex-wrap items-center gap-3 text-sm text-zinc-400 mb-4">
              {video.genre && (
                <span className="bg-zinc-800 text-zinc-200 px-2.5 py-0.5 rounded text-xs font-medium uppercase tracking-wide">
                  {video.genre}
                </span>
              )}
              {video.year && <span>{video.year}</span>}
              {video.duration && (
                <>
                  <span className="text-zinc-600">•</span>
                  <span>{formatDuration(video.duration)}</span>
                </>
              )}
              {video.view_count > 0 && (
                <>
                  <span className="text-zinc-600">•</span>
                  <span>
                    {video.view_count} {video.view_count === 1 ? "view" : "views"}
                  </span>
                </>
              )}
            </div>
            {video.description && (
              <p className="text-zinc-300 text-sm leading-relaxed max-w-2xl">
                {video.description}
              </p>
            )}
          </div>
        </div>

        {/* Up Next sidebar */}
        {upNext.length > 0 && (
          <div className="xl:w-80 flex-none px-4 pb-6 xl:px-0 xl:pb-0">
            <h2 className="text-white font-semibold mb-4 xl:mt-0 mt-2">Up Next</h2>
            <div className="space-y-3">
              {upNext.map((v) => (
                <VideoCard
                  key={v.id}
                  video={v}
                  thumbnailUrl={
                    v.thumbnail_path ? getThumbnailUrl(v.thumbnail_path) : undefined
                  }
                  className="w-full"
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
