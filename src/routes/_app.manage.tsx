import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Pencil, Trash2, Check, X, Star, StarOff } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getVideos,
  getThumbnailUrl,
  deleteVideo,
  updateVideoMetadata,
  formatDuration,
  getTitleGradient,
} from "@/lib/streaming";
import { GENRES } from "@/types/streaming";
import type { Video } from "@/types/streaming";

export const Route = createFileRoute("/_app/manage")({
  component: ManagePage,
});

interface EditState {
  title: string;
  description: string;
  genre: string;
  year: string;
  is_featured: boolean;
}

function ManagePage() {
  const { user } = useAuth();
  const userId = user?.id ?? "";
  const queryClient = useQueryClient();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editState, setEditState] = useState<EditState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Video | null>(null);

  const { data: videos = [], isLoading } = useQuery({
    queryKey: ["all-videos", userId],
    queryFn: () => getVideos(userId),
    enabled: !!userId,
  });

  const deleteMutation = useMutation({
    mutationFn: (video: Video) =>
      deleteVideo(video.id, video.video_path, video.thumbnail_path),
    onSuccess: () => {
      toast.success("Video deleted");
      queryClient.invalidateQueries({ queryKey: ["all-videos", userId] });
      queryClient.invalidateQueries({ queryKey: ["featured-video", userId] });
      queryClient.invalidateQueries({ queryKey: ["recent-videos", userId] });
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<Video>;
    }) => updateVideoMetadata(id, updates),
    onSuccess: () => {
      toast.success("Video updated");
      queryClient.invalidateQueries({ queryKey: ["all-videos", userId] });
      queryClient.invalidateQueries({ queryKey: ["featured-video", userId] });
      setEditingId(null);
      setEditState(null);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  function startEdit(video: Video) {
    setEditingId(video.id);
    setEditState({
      title: video.title,
      description: video.description ?? "",
      genre: video.genre ?? "",
      year: video.year?.toString() ?? "",
      is_featured: video.is_featured,
    });
  }

  function cancelEdit() {
    setEditingId(null);
    setEditState(null);
  }

  function saveEdit(video: Video) {
    if (!editState) return;
    updateMutation.mutate({
      id: video.id,
      updates: {
        title: editState.title.trim() || video.title,
        description: editState.description.trim() || null,
        genre: editState.genre || null,
        year: editState.year ? parseInt(editState.year, 10) : null,
        is_featured: editState.is_featured,
      },
    });
  }

  return (
    <div className="min-h-screen bg-zinc-900 px-4 md:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-1">Manage Library</h1>
        <p className="text-zinc-400">
          {videos.length} {videos.length === 1 ? "video" : "videos"} in your collection
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full bg-zinc-800 rounded-xl" />
          ))}
        </div>
      ) : videos.length === 0 ? (
        <div className="text-center py-24">
          <p className="text-zinc-500 text-lg">No videos yet. Upload your first video!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {videos.map((video) => {
            const isEditing = editingId === video.id;
            const thumbUrl = video.thumbnail_path
              ? getThumbnailUrl(video.thumbnail_path)
              : null;
            const gradient = getTitleGradient(video.title);

            return (
              <div
                key={video.id}
                className={`rounded-xl border transition-colors ${
                  isEditing
                    ? "border-red-600/50 bg-zinc-800"
                    : "border-zinc-800 bg-zinc-800/50 hover:bg-zinc-800"
                }`}
              >
                {!isEditing ? (
                  /* View mode */
                  <div className="flex items-center gap-4 p-3">
                    {/* Thumbnail */}
                    <div className="flex-none w-20 h-12 rounded overflow-hidden">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={video.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div
                          className={`w-full h-full bg-gradient-to-br ${gradient} flex items-center justify-center`}
                        >
                          <span className="text-white/40 text-xs font-bold uppercase">
                            {video.title.slice(0, 2)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="text-white font-medium text-sm truncate">
                          {video.title}
                        </h3>
                        {video.is_featured && (
                          <Star className="size-3.5 text-yellow-400 fill-yellow-400 flex-none" />
                        )}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                        {video.genre && (
                          <span className="text-zinc-500 text-xs">{video.genre}</span>
                        )}
                        {video.year && (
                          <span className="text-zinc-600 text-xs">{video.year}</span>
                        )}
                        {video.duration && (
                          <span className="text-zinc-600 text-xs">
                            {formatDuration(video.duration)}
                          </span>
                        )}
                        <span className="text-zinc-600 text-xs">
                          {video.view_count} views
                        </span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 flex-none">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => startEdit(video)}
                        className="text-zinc-400 hover:text-white hover:bg-zinc-700 h-8 w-8 p-0"
                      >
                        <Pencil className="size-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(video)}
                        className="text-zinc-400 hover:text-red-400 hover:bg-zinc-700 h-8 w-8 p-0"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                ) : (
                  /* Edit mode */
                  <div className="p-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className="text-zinc-400 text-xs font-medium mb-1 block">
                          Title
                        </label>
                        <Input
                          value={editState?.title ?? ""}
                          onChange={(e) =>
                            setEditState((s) => s && { ...s, title: e.target.value })
                          }
                          className="bg-zinc-700 border-zinc-600 text-white focus-visible:ring-red-600"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="text-zinc-400 text-xs font-medium mb-1 block">
                          Description
                        </label>
                        <Textarea
                          value={editState?.description ?? ""}
                          onChange={(e) =>
                            setEditState((s) => s && { ...s, description: e.target.value })
                          }
                          rows={2}
                          className="bg-zinc-700 border-zinc-600 text-white focus-visible:ring-red-600 resize-none"
                        />
                      </div>

                      <div>
                        <label className="text-zinc-400 text-xs font-medium mb-1 block">
                          Genre
                        </label>
                        <Select
                          value={editState?.genre ?? ""}
                          onValueChange={(v) =>
                            setEditState((s) => s && { ...s, genre: v })
                          }
                        >
                          <SelectTrigger className="bg-zinc-700 border-zinc-600 text-white">
                            <SelectValue placeholder="Select genre" />
                          </SelectTrigger>
                          <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
                            <SelectItem
                              value=""
                              className="focus:bg-zinc-700 focus:text-white"
                            >
                              None
                            </SelectItem>
                            {GENRES.map((g) => (
                              <SelectItem
                                key={g}
                                value={g}
                                className="focus:bg-zinc-700 focus:text-white"
                              >
                                {g}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <label className="text-zinc-400 text-xs font-medium mb-1 block">
                          Year
                        </label>
                        <Input
                          type="number"
                          value={editState?.year ?? ""}
                          onChange={(e) =>
                            setEditState((s) => s && { ...s, year: e.target.value })
                          }
                          placeholder="e.g. 2024"
                          min={1888}
                          max={new Date().getFullYear() + 5}
                          className="bg-zinc-700 border-zinc-600 text-white focus-visible:ring-red-600"
                        />
                      </div>
                    </div>

                    {/* Featured toggle */}
                    <button
                      type="button"
                      onClick={() =>
                        setEditState((s) =>
                          s ? { ...s, is_featured: !s.is_featured } : s,
                        )
                      }
                      className={`flex items-center gap-2 text-sm font-medium px-3 py-2 rounded-lg transition-colors ${
                        editState?.is_featured
                          ? "bg-yellow-400/20 text-yellow-400"
                          : "bg-zinc-700 text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {editState?.is_featured ? (
                        <Star className="size-4 fill-yellow-400" />
                      ) : (
                        <StarOff className="size-4" />
                      )}
                      {editState?.is_featured ? "Featured" : "Set as Featured"}
                    </button>

                    {/* Save/Cancel */}
                    <div className="flex items-center gap-2 pt-1">
                      <Button
                        size="sm"
                        onClick={() => saveEdit(video)}
                        disabled={updateMutation.isPending}
                        className="bg-red-600 hover:bg-red-700 text-white"
                      >
                        <Check className="size-4 mr-1.5" />
                        Save
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={cancelEdit}
                        className="text-zinc-400 hover:text-white hover:bg-zinc-700"
                      >
                        <X className="size-4 mr-1.5" />
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Delete confirm dialog */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <AlertDialogContent className="bg-zinc-900 border-zinc-800 text-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Video</AlertDialogTitle>
            <AlertDialogDescription className="text-zinc-400">
              Are you sure you want to delete{" "}
              <span className="text-white font-medium">"{deleteTarget?.title}"</span>? This
              action cannot be undone and will permanently remove the video and its files.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-zinc-700 bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteTarget) {
                  deleteMutation.mutate(deleteTarget);
                  setDeleteTarget(null);
                }
              }}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
