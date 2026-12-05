# Studio blog

Cloudflare Pages serves the site. Supabase Free handles authentication, article drafts, published revisions, and cover storage.

Apply the SQL files in `supabase/migrations` in order. Disable public sign-ups and grant the confirmed owner's Auth UUID membership in `studio_admins`. Row-level security restricts draft access and publication changes to Studio admins. Public queries read only `published_posts`. A cover in the private `blog-covers` bucket becomes readable when a published revision references it.

The production build uses the project's public Supabase URL and publishable key in `.env.production`. Use `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to override them for local or isolated preview deployments. Never configure a secret or service-role key in either setting.

Build with `npm run pages:build`. Open `/id/studio/blog` to manage articles. Saving a draft leaves its public revision intact. Publishing updates the public blog immediately, and withdrawing a post removes it from the index, article URL and sitemap. Public blog requests require an available Supabase project.
