import { supabase } from "@/integrations/supabase/client";
import type { Video, VideoWithProgress } from "@/types/streaming";

export async function getSignedVideoUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from("videos")
    .createSignedUrl(path, 3600); // 1 hour
  if (error) throw error;
  return data.signedUrl;
}

export function getThumbnailUrl(path: string): string {
  const { data } = supabase.storage.from("thumbnails").getPublicUrl(path);
  return data.publicUrl;
}

export async function getVideos(userId: string): Promise<Video[]> {
  const { data, error } = await supabase
    .from("videos")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Video[];
}

export async function getFeaturedVideo(userId: string): Promise<Video | null> {
  // First try explicitly featured
  const { data: featured } = await supabase
    .from("videos")
    .select("*")
    .eq("user_id", userId)
    .eq("is_featured", true)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (featured) return featured as Video;

  // Fall back to most recent
  const { data: recent } = await supabase
    .from("videos")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return (recent as Video) ?? null;
}

export async function getVideosByGenre(userId: string, genre: string): Promise<Video[]> {
  const { data, error } = await supabase
    .from("videos")
    .select("*")
    .eq("user_id", userId)
    .eq("genre", genre)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return (data ?? []) as Video[];
}

export async function getRecentVideos(userId: string, limit = 10): Promise<Video[]> {
  const { data, error } = await supabase
    .from("videos")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  if (error) throw error;
  return (data ?? []) as Video[];
}

export async function getContinueWatching(
  userId: string,
): Promise<(VideoWithProgress & { progress: number })[]> {
  const { data, error } = await supabase
    .from("watch_history")
    .select("progress, completed, video_id, videos(*)")
    .eq("user_id", userId)
    .eq("completed", false)
    .gt("progress", 0)
    .order("watched_at", { ascending: false })
    .limit(10);

  if (error) throw error;

  return (data ?? [])
    .filter((row) => row.videos)
    .map((row) => ({
      ...(row.videos as unknown as Video),
      progress: row.progress,
      completed: row.completed,
    }));
}

export async function saveProgress(
  userId: string,
  videoId: string,
  progress: number,
  duration: number,
): Promise<void> {
  const completed = duration > 0 && progress / duration >= 0.9;
  const { error } = await supabase.from("watch_history").upsert(
    {
      user_id: userId,
      video_id: videoId,
      progress: Math.floor(progress),
      completed,
      watched_at: new Date().toISOString(),
    },
    { onConflict: "user_id,video_id" },
  );
  if (error) throw error;
}

export async function incrementViewCount(videoId: string): Promise<void> {
  await supabase.rpc("increment_view_count" as any, { video_id: videoId }).then(() => {
    // Fallback: manual increment if RPC doesn't exist
  });

  // Direct update as fallback
  const { data: current } = await supabase
    .from("videos")
    .select("view_count")
    .eq("id", videoId)
    .single();

  if (current) {
    await supabase
      .from("videos")
      .update({ view_count: (current.view_count ?? 0) + 1 })
      .eq("id", videoId);
  }
}

export async function deleteVideo(
  videoId: string,
  videoPath: string,
  thumbnailPath?: string | null,
): Promise<void> {
  // Delete from storage first
  await supabase.storage.from("videos").remove([videoPath]);

  if (thumbnailPath) {
    await supabase.storage.from("thumbnails").remove([thumbnailPath]);
  }

  // Delete from database
  const { error } = await supabase.from("videos").delete().eq("id", videoId);
  if (error) throw error;
}

export async function updateVideoMetadata(
  videoId: string,
  updates: Partial<Pick<Video, "title" | "description" | "genre" | "year" | "is_featured" | "duration">>,
): Promise<void> {
  const { error } = await supabase.from("videos").update(updates).eq("id", videoId);
  if (error) throw error;
}

export async function getVideoById(videoId: string): Promise<Video | null> {
  const { data, error } = await supabase
    .from("videos")
    .select("*")
    .eq("id", videoId)
    .maybeSingle();
  if (error) throw error;
  return (data as Video) ?? null;
}

export function formatDuration(seconds: number | null | undefined): string {
  if (!seconds) return "";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

// Generate a deterministic gradient color based on title string
export function getTitleGradient(title: string): string {
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = title.charCodeAt(i) + ((hash << 5) - hash);
  }
  const gradients = [
    "from-red-900 to-orange-800",
    "from-blue-900 to-purple-800",
    "from-green-900 to-teal-800",
    "from-purple-900 to-pink-800",
    "from-yellow-900 to-red-800",
    "from-indigo-900 to-blue-800",
    "from-pink-900 to-rose-800",
    "from-teal-900 to-cyan-800",
  ];
  return gradients[Math.abs(hash) % gradients.length];
}
