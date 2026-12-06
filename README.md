# Real Scale Solar System

Interactive 3D solar system simulation with true-to-scale visualization, two simulation modes (speed/date), and scientific data fallback from local dataset + remote API proxy.

## Features

- Solar-system overview and close-up views share one scale for distances and body radii
- Speed Mode and Date Mode (toggleable)
- Logarithmic speed slider from 1× to 10,000,000×, with a simulated-date readout that explains the stop at the end of the accurate range (2300)
- Pause (Space) and run time backwards; the clock stops at either end of the accurate range (1700–2300)
- Distance between any two bodies (Sun, planets, the Moon, Galilean moons) at the simulated time, in km, AU and light time
- Copy link: a URL that reopens the current date, focused body, speed and direction
- Fly-to navigation and follow mode for the Sun and each planet, with zoom that scales to the focused body
- Date transition animation with easing + cancel support
- Historical events panel with search/filter/date jump
- Heliocentric positions from Astronomy Engine and elliptical orbit paths fitted at the simulation date
- Asteroid belt regions (main + Kuiper) toggle
- The Moon and Jupiter's four Galilean moons at true size and position (Astronomy Engine), with names and orbit lines when following their planet
- Planet textures and rings at true size, in the scene and the info panel; only the Sun has a glow
- API fallback model:
  - First try internal API route (`/api/planets/[name]`)
  - If API fails, use local static data
- Caching:
  - Client cache for merged API results (`localStorage`)

## Tech Stack

- React 19
- TypeScript 5
- Vinext + Vite 8
- `@react-three/fiber` + `three` + `@react-three/drei`
- Tailwind CSS 4
- `astronomy-engine`
- Vitest + Testing Library
- Wrangler (Cloudflare deployment workflow)

## Project Structure

- `src/app/` App entry + API route
- `src/components/` shared UI and scene primitives
- `src/features/` feature-first modules:
  - `solar-system`
    - `application/` orchestration + state composition
    - `ui/` scene content + overlays
  - `date-mode`
  - `planet-catalog`
  - `simulation-control`
  - `planet-rendering`
  - `historical-events`
  - `planet-modal`
  - `belt-regions`
  - `moons`
  - `distance`
- `src/lib/` library modules (planet texture config/loaders)
- `src/shared/ui/` shared UI helpers (for example `cn`)
- `src/utils/` shared domain/math/formatting/validation helpers
- `src/data/` remaining static data modules
- `__tests__/` unit and integration tests

## Run Locally

### Prerequisites

- Node.js 22.12+ on the 22.x line, or Node.js 24+. CI and Docker use Node.js 24 LTS.
- pnpm 10+

### Install

```bash
pnpm install
```

### Optional API key

```bash
cp .env.local.example .env.local
```

Set `SOLAR_SYSTEM_API_KEY` in `.env.local` if you want authenticated upstream requests.  
Without it, the app still works via fallback local data.

### Start dev server

```bash
pnpm dev
```

## Scripts

- `pnpm dev` - run dev server
- `pnpm build` - production build for Cloudflare Workers
- `pnpm build:node` - production build for Node.js and Docker
- `pnpm start` - start the Node.js production server after `pnpm build:node`
- `pnpm run deploy` - build and deploy to Cloudflare Workers with Wrangler
- `pnpm lint` - ESLint
- `pnpm test` - Vitest run once
- `pnpm test:watch` - Vitest watch
- `pnpm test:ui` - Vitest UI

## API Behavior

Internal route: `GET /api/planets/[name]`

- Runtime: Edge
- Upstream: `https://api.le-systeme-solaire.net/rest/bodies/{planet}`
- Timeout: 10 seconds
- Accepted planets: `mercury`, `venus`, `earth`, `mars`, `jupiter`, `saturn`, `uranus`, `neptune`
- Invalid planet names return HTTP `400`

## Notes and Limits

- Date input is parsed in local time to avoid UTC off-by-one day issues.
- Date Mode uses the selected local date and Speed Mode advances a shared simulation clock. Both render geometric positions in the J2000 ecliptic frame. The orbit lines show approximate paths based on the position and velocity at their reference date.
- Solar day and sidereal rotation are displayed separately. Ring bands use physical radii with representative widths and visual opacity.
- TypeScript build errors are not ignored during build, so type regressions fail fast in CI/deploy.

## Testing and Quality

Run full checks:

```bash
pnpm lint && pnpm test
```

Security audit:

```bash
pnpm audit --prod
```

## License

MIT. See [LICENSE](LICENSE).
