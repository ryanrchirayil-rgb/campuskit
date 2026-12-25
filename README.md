# CampusKit

CampusKit is a student organisation website with a public information area and a private student dashboard.

## Public website

- `/` — Homepage
- `/about` — About CampusKit
- `/contact` — Contact and feedback
- `/privacy` — Privacy policy
- `/terms` — Terms of use
- `/guides` — Student resource centre
- `/guides/attendance` — Attendance tracking guide
- `/guides/timetable` — Timetable organisation guide
- `/guides/cgpa` — SGPA and CGPA guide

## Student application

- `/app` — Sign in, create an account, or open the student dashboard.
- The application route is marked `noindex` and excluded from the sitemap.

## Local setup

1. Install Node.js (current LTS recommended).
2. Copy `.env.example` to `.env`.
3. Set the Supabase project URL and publishable/anon key in `.env`.
4. Set `VITE_CONTACT_EMAIL` to an email address monitored by the site operator.
5. Install dependencies with `npm install`.
6. Run `npm run dev`.

Required environment variables:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`
- `VITE_CONTACT_EMAIL`

Do not commit `.env` or service-role keys. The browser application must use only the Supabase publishable/anon key, with appropriate Row Level Security policies configured in Supabase.

In the Supabase Authentication URL configuration, add the deployed application callback URL (`https://campuskit-opal.vercel.app/app`) to the allowed redirect URLs. Add the corresponding local development callback URL when testing locally.

## Build and deployment

- `npm run build` creates the production site in `dist/`.
- `npm run preview` previews the production build.
- The included `vercel.json` rewrites clean public routes to the Vite entry point.
- `public/robots.txt` and `public/sitemap.xml` are included for search indexing.

If the production domain changes from `https://campuskit-opal.vercel.app`, update the canonical URL in `src/PublicSite.jsx` and the sitemap URL in `public/robots.txt` and `public/sitemap.xml`.

## Advertising readiness

No AdSense script or ad unit is enabled in this project. Keep advertising disabled until the site has been reviewed and approved. Do not place ads on the sign-in screen, dashboard, attendance/timetable/CGPA tools, loading states, error states, or other screens without substantial publisher content.

Before requesting an AdSense review:
- Configure and test the contact email.
- Confirm the privacy policy accurately reflects all services, cookies, analytics and advertising actually enabled.
- Test every public route and all footer/navigation links.
- Check that the sitemap and robots file are reachable on the production domain.
- Confirm that public guide pages render meaningful content and are not empty.
- Review the site on mobile and desktop.
