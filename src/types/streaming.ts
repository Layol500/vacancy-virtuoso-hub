export interface Video {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  video_path: string;
  thumbnail_path: string | null;
  duration: number | null;
  genre: string | null;
  year: number | null;
  is_featured: boolean;
  view_count: number;
  created_at: string;
  updated_at: string;
}

export interface WatchHistory {
  id: string;
  user_id: string;
  video_id: string;
  progress: number;
  completed: boolean;
  watched_at: string;
}

export type VideoWithProgress = Video & { progress?: number; completed?: boolean };

export const GENRES = [
  "Action",
  "Comedy",
  "Drama",
  "Thriller",
  "Horror",
  "Sci-Fi",
  "Documentary",
  "Animation",
  "Romance",
  "Other",
] as const;

export type Genre = (typeof GENRES)[number];
