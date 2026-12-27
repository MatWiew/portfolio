# mateuszwiewiora.pl

Bilingual (`PL` default / `EN`) multi-world interactive 3D engineering portfolio built with Next.js App Router, TypeScript, Tailwind CSS v4, Three.js WebGL/GLSL, Lenis, Motion, and Resend.

## Worlds & Routes

- **`/[locale]`** — Cockpit Hub with morphing 3D stage, 3 separated world portals with irregular hover pre-spills & WebGL flood transitions, CV experience & education timeline, credentials & languages, and contact form
- **`/[locale]/mechanical`** — Technical Editorial Brutalism (AGH B.Eng., interactive 3D Wind Tunnel preview, PLC automation, coursework pipeline)
- **`/[locale]/mechanical/naca-4412-airfoil-cfd`** — Inverted NACA 4412 2D CFD study (ANSYS Fluent 26.1.0, SST k-ω, live 3D Virtual Wind Tunnel with `V1–V4` presets and `Cp` shader, interactive SVG charts, convergence monitor curves, flow animation videos)
- **`/[locale]/it`** & **`/[locale]/it/[slug]`** — Interactive Retro Tech Brutalism (`MW-OS`) with interactive processor assembly (`ExplodedDevModule3D`), project dossiers, CV skills (`SYSTEM_INFO.SYS`), and verified IT credentials (`CERTYFIKATY_IT.SYS`)
- **`/[locale]/tutoring`** — Monochromatic tactile notebook dedicated to 100% online 1:1 math/CS tutoring with interactive 3D ink sketchpad (`TutorSketchpad3D`)
- **`/[locale]/privacy`** — Bilingual GDPR privacy policy (no analytics, no tracking cookies)

## Local Development

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env.local` and set `RESEND_API_KEY` to enable the `/api/contact` mailer locally.

## Production checks

Run `npm run lint`, `npm run typecheck` and `npm run build`. The default production build uses Webpack. The optional Turbopack build is available with `npm run build:turbo`.

Install the Chromium test browser with `npx playwright install chromium` and run `npm run test:e2e`. Playwright starts the production build on localhost. To use an installed Edge browser in PowerShell, set `$env:PLAYWRIGHT_CHANNEL='msedge'`. The tests simulate successful mail delivery. They do not prove inbox delivery. Use only a local or dedicated test server for the suite.

## Adding Content

All portfolio data lives in `src/content/`:

- **New IT project:** add an entry to `src/content/itProjects.ts` (static detail route is generated automatically).
- **New Mechanical / AGH project:** add an entry to `mechUpcoming` in `src/content/mechProjects.ts`.
- **New certificate:** add an entry to `src/content/certificates.ts`.
- **Timeline / skills:** edit `src/content/timeline.ts` and `src/content/skills.ts`.
- **Airfoil convergence data:** regenerated via `node scripts/extract-convergence.mjs` from ANSYS Fluent `.out` monitor files.

## Deployment (Vercel)

1. Push the repository to GitHub and import it in Vercel.
2. Add environment variables from `.env.example`:
   - Vercel Marketplace supplies `KV_REST_API_URL` and `KV_REST_API_TOKEN` when you connect Upstash for Redis. For direct configuration use `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` instead. The direct pair takes precedence. Write and EVAL access are required.
   - `CONTACT_RATE_LIMIT_SECRET` (generate a random secret of at least 32 characters and keep it server-side)
   - `RESEND_API_KEY` (required for sending contact form emails)
   - `CONTACT_TO` (optional, defaults to `kontakt@mateuszwiewiora.pl`)
   - `CONTACT_FROM` (optional, must use a verified Resend domain)
3. Enable Vercel system environment variables so the application can identify Vercel and use its trusted client IP header. Outside Vercel, set `CONTACT_TRUSTED_IP_HEADER` only if a trusted proxy overwrites the header. Unidentified clients share a single limit.
4. Configure the variables **before deployment**. Production returns 503 and offers a direct email link if mail or the rate limiter is unavailable. The limit is five valid submissions per ten-minute window per pseudonymous IP key. The local development fallback uses one in-memory counter when Redis is unconfigured.
5. Deploy. Redirects (`/` → `/pl`, `/polityka-prywatnosci` → `/pl/privacy`), `sitemap.xml`, `robots.txt`, and dynamic Open Graph images are generated automatically.

6. Verify the public response headers (including HSTS provided by Vercel), send one authorized test message and confirm receipt and Reply-To in the destination inbox. The static Next.js bootstrap uses inline scripts, so the CSP permits inline scripts while restricting external sources and blocking inline event handlers.
