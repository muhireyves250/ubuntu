# UbuntuMed web

The web app for UbuntuMed, an antenatal-care platform used in Rwandan health
facilities. Nurses, laboratory nurses, gynecologists, hospital administrators,
community health workers and pharmacists each get their own dashboard.

Built with Next.js 16 (App Router), React 19, Tailwind CSS v4 and TanStack
Query. It needs the UbuntuMed API running.

## Quick start

```bash
pnpm install
echo "NEXT_PUBLIC_API_URL=<address of the running API, ending in /api>" > .env.local
pnpm dev
```

Then open the address `pnpm dev` prints. The API must run on a different port from this app (the API's default port is also 3000). Use pnpm, not npm, yarn or bun.

## Checks

```bash
pnpm test    # Vitest, Testing Library and MSW
pnpm lint    # ESLint
pnpm build   # production build
```

## Documentation

- **User manual:** `user-manual/`, written for nurses, CHWs, facility managers
  and partners and published through GitBook (`.gitbook.yaml`). A test
  (`src/lib/user-manual.test.ts`) keeps it complete and free of private details.
  Run `pnpm manual:screenshots` to retake its screenshots against a running app.
- **Developer docs:** they live in the private API repository (`Antenatal-api`);
  run `pnpm docs` there.
