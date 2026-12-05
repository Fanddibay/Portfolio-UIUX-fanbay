create table public.published_posts (
  like public.posts including constraints,
  primary key (id),
  unique (locale, slug),
  published_at timestamptz not null default now()
);
create index published_posts_cover on public.published_posts(cover_key) where cover_key is not null;
alter table public.published_posts enable row level security;
revoke all on public.published_posts from public, anon, authenticated;
grant select on public.published_posts to anon, authenticated;
grant insert, update, delete on public.published_posts to authenticated;
create policy "Published articles are readable" on public.published_posts
for select to anon, authenticated using (true);
create policy "Studio admins manage publications" on public.published_posts
for all to authenticated
using (exists (select 1 from public.studio_admins where user_id = (select auth.uid())))
with check (exists (select 1 from public.studio_admins where user_id = (select auth.uid())));

-- Lock the requested draft revision so overlapping edits cannot publish a different version.
create function public.publish_studio_post(post_id uuid, revision timestamptz)
returns void language plpgsql security invoker set search_path = '' as $$
declare
  draft public.posts;
begin
  select * into strict draft from public.posts where id = post_id and updated_at = revision for update;
  insert into public.published_posts (id, slug, locale, title, description, category, body, cover_key, cover_alt, updated_at)
  values (draft.id, draft.slug, draft.locale, draft.title, draft.description, draft.category, draft.body, draft.cover_key, draft.cover_alt, draft.updated_at)
  on conflict (id) do update set
    slug = excluded.slug, locale = excluded.locale, title = excluded.title, description = excluded.description,
    category = excluded.category, body = excluded.body, cover_key = excluded.cover_key,
    cover_alt = excluded.cover_alt, updated_at = excluded.updated_at;
end;
$$;
revoke all on function public.publish_studio_post(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.publish_studio_post(uuid, timestamptz) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('blog-covers', 'blog-covers', false, 2097152, array['image/jpeg','image/png','image/webp']);
create policy "Read covers of published posts" on storage.objects
for select to anon, authenticated using (
  bucket_id = 'blog-covers' and exists (select 1 from public.published_posts where cover_key = storage.objects.name)
);
create policy "Studio admins can upload covers" on storage.objects
for insert to authenticated with check (
  bucket_id = 'blog-covers' and exists (select 1 from public.studio_admins where user_id = (select auth.uid()))
);
