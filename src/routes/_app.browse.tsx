import { createFileRoute } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, SlidersHorizontal } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { VideoCard } from "@/components/VideoCard";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getVideos, getThumbnailUrl } from "@/lib/streaming";
import { GENRES } from "@/types/streaming";
import type { Video } from "@/types/streaming";

export const Route = createFileRoute("/_app/browse")({
  component: Browse,
});

type SortOption = "recent" | "title" | "year" | "duration";

function Browse() {
  const { user } = useAuth();
  const userId = user?.id ?? "";

  const [search, setSearch] = useState("");
  const [genreFilter, setGenreFilter] = useState<string>("all");
  const [sort, setSort] = useState<SortOption>("recent");

  const { data: videos = [], isLoading } = useQuery({
    queryKey: ["all-videos", userId],
    queryFn: () => getVideos(userId),
    enabled: !!userId,
  });

  const filtered = useMemo(() => {
    let result = [...videos];

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((v) => v.title.toLowerCase().includes(q));
    }

    if (genreFilter !== "all") {
      result = result.filter((v) => v.genre === genreFilter);
    }

    result.sort((a, b) => {
      if (sort === "recent") {
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      }
      if (sort === "title") {
        return a.title.localeCompare(b.title);
      }
      if (sort === "year") {
        return (b.year ?? 0) - (a.year ?? 0);
      }
      if (sort === "duration") {
        return (b.duration ?? 0) - (a.duration ?? 0);
      }
      return 0;
    });

    return result;
  }, [videos, search, genreFilter, sort]);

  return (
    <div className="min-h-screen bg-zinc-900 px-4 md:px-8 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-1">Browse Library</h1>
        <p className="text-zinc-400">
          {videos.length} {videos.length === 1 ? "video" : "videos"} in your collection
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-8">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-zinc-500" />
          <Input
            placeholder="Search videos..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-zinc-800 border-zinc-700 text-white placeholder:text-zinc-500 focus-visible:ring-red-600"
          />
        </div>

        {/* Genre filter */}
        <Select value={genreFilter} onValueChange={setGenreFilter}>
          <SelectTrigger className="w-full sm:w-44 bg-zinc-800 border-zinc-700 text-white">
            <SlidersHorizontal className="size-4 mr-2 text-zinc-500" />
            <SelectValue placeholder="Genre" />
          </SelectTrigger>
          <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
            <SelectItem value="all" className="focus:bg-zinc-700 focus:text-white">
              All Genres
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

        {/* Sort */}
        <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
          <SelectTrigger className="w-full sm:w-44 bg-zinc-800 border-zinc-700 text-white">
            <SelectValue placeholder="Sort" />
          </SelectTrigger>
          <SelectContent className="bg-zinc-800 border-zinc-700 text-white">
            <SelectItem value="recent" className="focus:bg-zinc-700 focus:text-white">
              Recently Added
            </SelectItem>
            <SelectItem value="title" className="focus:bg-zinc-700 focus:text-white">
              Title A–Z
            </SelectItem>
            <SelectItem value="year" className="focus:bg-zinc-700 focus:text-white">
              Year
            </SelectItem>
            <SelectItem value="duration" className="focus:bg-zinc-700 focus:text-white">
              Duration
            </SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Genre chips */}
      <div className="flex gap-2 flex-wrap mb-8">
        <GenreChip label="All" value="all" current={genreFilter} onClick={setGenreFilter} />
        {GENRES.map((g) => (
          <GenreChip key={g} label={g} value={g} current={genreFilter} onClick={setGenreFilter} />
        ))}
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i}>
              <Skeleton className="aspect-video w-full bg-zinc-800 rounded-lg mb-2" />
              <Skeleton className="h-4 w-3/4 bg-zinc-800 rounded" />
              <Skeleton className="h-3 w-1/2 bg-zinc-800 rounded mt-1" />
            </div>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-24">
          <p className="text-zinc-500 text-lg">
            {search || genreFilter !== "all"
              ? "No videos match your filters."
              : "No videos yet. Upload your first video!"}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-4">
          {filtered.map((video) => (
            <VideoCard
              key={video.id}
              video={video}
              thumbnailUrl={
                video.thumbnail_path ? getThumbnailUrl(video.thumbnail_path) : undefined
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

function GenreChip({
  label,
  value,
  current,
  onClick,
}: {
  label: string;
  value: string;
  current: string;
  onClick: (v: string) => void;
}) {
  const active = current === value;
  return (
    <button
      onClick={() => onClick(value)}
      className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
        active
          ? "bg-red-600 text-white"
          : "bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white"
      }`}
    >
      {label}
    </button>
  );
}
