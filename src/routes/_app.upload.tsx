import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState, useRef, useCallback } from "react";
import { Upload as UploadIcon, Film, ImageIcon, X, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { GENRES } from "@/types/streaming";

export const Route = createFileRoute("/_app/upload")({
  component: UploadPage,
});

function UploadPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [genre, setGenre] = useState("");
  const [year, setYear] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbFile, setThumbFile] = useState<File | null>(null);

  const [videoDragging, setVideoDragging] = useState(false);
  const [thumbDragging, setThumbDragging] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);

  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbInputRef = useRef<HTMLInputElement>(null);

  const handleVideoDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setVideoDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && /\.(mp4|mkv|webm|mov)$/i.test(file.name)) {
      setVideoFile(file);
    } else {
      toast.error("Please drop a valid video file (.mp4, .mkv, .webm, .mov)");
    }
  }, []);

  const handleThumbDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setThumbDragging(false);
    const file = e.dataTransfer.files[0];
    if (file && /\.(jpg|jpeg|png|webp)$/i.test(file.name)) {
      setThumbFile(file);
    } else {
      toast.error("Please drop a valid image file (.jpg, .png, .webp)");
    }
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!user) {
      toast.error("Not authenticated");
      return;
    }
    if (!title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (!videoFile) {
      toast.error("Please select a video file");
      return;
    }

    setUploading(true);
    setProgress(0);

    try {
      const userId = user.id;
      const ts = Date.now();
      const safeName = videoFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const videoPath = `${userId}/${ts}_${safeName}`;

      // Upload video (this can be large, so we simulate progress)
      setProgress(10);
      const { data: videoData, error: videoError } = await supabase.storage
        .from("videos")
        .upload(videoPath, videoFile, { contentType: videoFile.type });

      if (videoError) throw videoError;
      setProgress(60);

      // Upload thumbnail if provided
      let thumbnailPath: string | null = null;
      if (thumbFile) {
        const safeThumbName = thumbFile.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const thumbPath = `${userId}/${ts}_${safeThumbName}`;
        const { data: thumbData, error: thumbError } = await supabase.storage
          .from("thumbnails")
          .upload(thumbPath, thumbFile, { contentType: thumbFile.type });
        if (thumbError) throw thumbError;
        thumbnailPath = thumbData.path;
      }
      setProgress(80);

      // Insert into videos table
      const { error: dbError } = await supabase.from("videos").insert({
        user_id: userId,
        title: title.trim(),
        description: description.trim() || null,
        genre: genre || null,
        year: year ? parseInt(year, 10) : null,
        is_featured: isFeatured,
        video_path: videoData.path,
        thumbnail_path: thumbnailPath,
      });

      if (dbError) throw dbError;
      setProgress(100);
      setDone(true);
      toast.success("Video uploaded successfully!");

      setTimeout(() => {
        navigate({ to: "/browse" });
      }, 1500);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Upload failed";
      toast.error(message);
      setUploading(false);
      setProgress(0);
    }
  }

  if (done) {
    return (
      <div className="min-h-screen bg-zinc-900 flex items-center justify-center">
        <div className="text-center">
          <CheckCircle2 className="size-16 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Upload Complete!</h2>
          <p className="text-zinc-400">Redirecting to your library...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-zinc-900 px-4 md:px-8 py-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-2">Upload Video</h1>
        <p className="text-zinc-400 mb-8">Add a new video to your streaming library</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Video drop zone */}
          <div className="space-y-2">
            <Label className="text-zinc-200 font-medium">Video File *</Label>
            <div
              className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-colors cursor-pointer ${
                videoDragging
                  ? "border-red-500 bg-red-500/10"
                  : videoFile
                    ? "border-green-600 bg-green-900/10"
                    : "border-zinc-700 hover:border-zinc-600 bg-zinc-800/50"
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setVideoDragging(true);
              }}
              onDragLeave={() => setVideoDragging(false)}
              onDrop={handleVideoDrop}
              onClick={() => videoInputRef.current?.click()}
            >
              <input
                ref={videoInputRef}
                type="file"
                accept=".mp4,.mkv,.webm,.mov,video/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setVideoFile(f);
                }}
              />
              {videoFile ? (
                <div className="flex items-center justify-center gap-3">
                  <Film className="size-6 text-green-500" />
                  <div className="text-left">
                    <p className="text-white font-medium text-sm">{videoFile.name}</p>
                    <p className="text-zinc-400 text-xs">
                      {(videoFile.size / 1024 / 1024).toFixed(1)} MB
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setVideoFile(null);
                    }}
                    className="ml-auto text-zinc-500 hover:text-red-400 transition-colors"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <>
                  <UploadIcon className="size-10 text-zinc-500 mx-auto mb-3" />
                  <p className="text-zinc-300 font-medium mb-1">
                    Drag & drop or click to select
                  </p>
                  <p className="text-zinc-500 text-sm">MP4, MKV, WebM, MOV supported</p>
                </>
              )}
            </div>
          </div>

          {/* Thumbnail drop zone */}
          <div className="space-y-2">
            <Label className="text-zinc-200 font-medium">
              Thumbnail <span className="text-zinc-500 font-normal">(optional)</span>
            </Label>
            <div
              className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-colors cursor-pointer ${
                thumbDragging
                  ? "border-red-500 bg-red-500/10"
                  : thumbFile
                    ? "border-green-600 bg-green-900/10"
                    : "border-zinc-700 hover:border-zinc-600 bg-zinc-800/50"
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setThumbDragging(true);
              }}
              onDragLeave={() => setThumbDragging(false)}
              onDrop={handleThumbDrop}
              onClick={() => thumbInputRef.current?.click()}
            >
              <input
                ref={thumbInputRef}
                type="file"
                accept=".jpg,.jpeg,.png,.webp,image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setThumbFile(f);
                }}
              />
              {thumbFile ? (
                <div className="flex items-center justify-center gap-3">
                  <ImageIcon className="size-6 text-green-500" />
                  <div className="text-left">
                    <p className="text-white font-medium text-sm">{thumbFile.name}</p>
                    <p className="text-zinc-400 text-xs">
                      {(thumbFile.size / 1024).toFixed(0)} KB
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setThumbFile(null);
                    }}
                    className="ml-auto text-zinc-500 hover:text-red-400 transition-colors"
                  >
                    <X className="size-4" />
                  </button>
                </div>
              ) : (
                <>
                  <ImageIcon className="size-8 text-zinc-500 mx-auto mb-2" />
                  <p className="text-zinc-300 text-sm font-medium mb-1">
                    Drag & drop or click to select thumbnail
                  </p>
                  <p className="text-zinc-500 text-xs">JPG, PNG, WebP</p>
                </>
              )}
            </div>
          </div>

          {/* Title */}
          <div className="space-y-2">
            <Label htmlFor="title" className="text-zinc-200 font-medium">
              Title *
            </Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter video title"
              required
              className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-500 focus-visible:ring-red-600"
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description" className="text-zinc-200 font-medium">
              Description <span className="text-zinc-500 font-normal">(optional)</span>
            </Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of the video..."
              rows={3}
              className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-500 focus-visible:ring-red-600 resize-none"
            />
          </div>

          {/* Genre + Year row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-zinc-200 font-medium">Genre</Label>
              <Select value={genre} onValueChange={setGenre}>
                <SelectTrigger className="bg-zinc-800 border-zinc-700 text-white">
                  <SelectValue placeholder="Select genre" />
                </SelectTrigger>
                <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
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

            <div className="space-y-2">
              <Label htmlFor="year" className="text-zinc-200 font-medium">
                Year
              </Label>
              <Input
                id="year"
                type="number"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder={new Date().getFullYear().toString()}
                min={1888}
                max={new Date().getFullYear() + 5}
                className="bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-500 focus-visible:ring-red-600"
              />
            </div>
          </div>

          {/* Featured checkbox */}
          <div className="flex items-center gap-3 bg-zinc-800 rounded-lg p-4">
            <Checkbox
              id="featured"
              checked={isFeatured}
              onCheckedChange={(checked) => setIsFeatured(!!checked)}
              className="border-zinc-600 data-[state=checked]:bg-red-600 data-[state=checked]:border-red-600"
            />
            <div>
              <Label
                htmlFor="featured"
                className="text-zinc-200 font-medium cursor-pointer"
              >
                Feature this video
              </Label>
              <p className="text-zinc-500 text-xs mt-0.5">
                Show this video as the hero banner on the home screen
              </p>
            </div>
          </div>

          {/* Upload progress */}
          {uploading && (
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-zinc-400">Uploading...</span>
                <span className="text-zinc-400">{progress}%</span>
              </div>
              <Progress value={progress} className="h-2 bg-zinc-800 [&>div]:bg-red-600" />
            </div>
          )}

          {/* Submit */}
          <Button
            type="submit"
            disabled={uploading || !videoFile || !title.trim()}
            className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-6 text-base disabled:opacity-50"
          >
            {uploading ? (
              <span className="flex items-center gap-2">
                <span className="size-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Uploading... {progress}%
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <UploadIcon className="size-5" />
                Upload Video
              </span>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
