create table public.studio_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null check (char_length(slug) <= 100 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  locale text not null check (locale in ('en', 'id')),
  title text not null check (char_length(title) between 1 and 140),
  description text not null default '' check (char_length(description) <= 240),
  category text not null default '' check (char_length(category) <= 48),
  body text not null default '' check (char_length(body) <= 50000),
  cover_key text,
  cover_alt text not null default '' check (char_length(cover_alt) <= 180),
  updated_at timestamptz not null default now(),
  unique (locale, slug)
);

create function public.set_blog_post_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;

create trigger blog_post_updated_at before update on public.posts
for each row execute function public.set_blog_post_updated_at();

alter table public.studio_admins enable row level security;
alter table public.posts enable row level security;

revoke all on public.studio_admins, public.posts from public, anon, authenticated;
grant select on public.studio_admins to authenticated;
grant select, insert, update on public.posts to authenticated;

create policy "Studio admins can check their membership"
on public.studio_admins for select to authenticated
using (user_id = (select auth.uid()));

create policy "Studio admins can manage article drafts"
on public.posts for all to authenticated
using (exists (select 1 from public.studio_admins where user_id = (select auth.uid())))
with check (exists (select 1 from public.studio_admins where user_id = (select auth.uid())));
