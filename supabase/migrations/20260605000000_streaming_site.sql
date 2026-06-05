-- Videos table
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  video_path text not null,
  thumbnail_path text,
  duration integer, -- seconds
  genre text,
  year integer,
  is_featured boolean default false,
  view_count integer default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.videos enable row level security;
create policy "Users manage own videos" on public.videos for all using (auth.uid() = user_id);

-- Watch history
create table if not exists public.watch_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  video_id uuid not null references public.videos(id) on delete cascade,
  progress integer default 0, -- seconds watched
  completed boolean default false,
  watched_at timestamptz default now(),
  unique(user_id, video_id)
);

alter table public.watch_history enable row level security;
create policy "Users manage own history" on public.watch_history for all using (auth.uid() = user_id);

-- Storage bucket for videos
insert into storage.buckets (id, name, public) values ('videos', 'videos', false) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('thumbnails', 'thumbnails', true) on conflict do nothing;

-- Storage policies
create policy "Users upload own videos" on storage.objects for insert with check (
  bucket_id = 'videos' and auth.uid()::text = (storage.foldername(name))[1]
);
create policy "Users read own videos" on storage.objects for select using (
  bucket_id = 'videos' and auth.uid()::text = (storage.foldername(name))[1]
);
create policy "Users delete own videos" on storage.objects for delete using (
  bucket_id = 'videos' and auth.uid()::text = (storage.foldername(name))[1]
);
create policy "Anyone reads thumbnails" on storage.objects for select using (bucket_id = 'thumbnails');
create policy "Users upload thumbnails" on storage.objects for insert with check (
  bucket_id = 'thumbnails' and auth.uid()::text = (storage.foldername(name))[1]
);
create policy "Users delete thumbnails" on storage.objects for delete using (
  bucket_id = 'thumbnails' and auth.uid()::text = (storage.foldername(name))[1]
);

-- Trigger for updated_at
create or replace function public.update_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger videos_updated_at before update on public.videos
  for each row execute function public.update_updated_at();
