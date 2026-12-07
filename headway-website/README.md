# Headway Institute Website (App Workspace)

Refer to the root [README.md](../README.md) for complete setup, Firebase configuration, and Vercel deployment instructions.

## Commands
- `npm run dev` — Start local Vite dev server
- `npm run lint` — Run oxlint checks
- `npm run build` — Run TypeScript type check (`tsc -b`) and production Vite build
- `npm run preview` — Preview production build locally

## Changes in this revision

- Admin "Settings" (phones, email, address, hours, banner, social links) now drive the public navbar, footer, home, admissions, contact and social icons via `src/hooks/useBrand.ts`; `constants.ts` is the fallback.
- Images converted to WebP (about 18 MB down to about 2.4 MB); originals kept in `source-images/` (not deployed, git-ignored).
- Added `storage.rules` (public read, signed-in image uploads under 5 MB). Deploy it with the Firebase CLI or paste it in the console.
- Proper favicon/Apple icon/Open Graph image; sitemap now lists all 25 course pages.
- Social links cleaned of tracking parameters.
