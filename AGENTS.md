# Project notes

- The application uses live Hoodi contract reads and writes. Keep the chain ID and deployed addresses centralized in `src/lib/contracts.ts`.
- TanStack Start file routes are in `src/routes`; `src/routeTree.gen.ts` is generated and must not be edited by hand.
- Wallet reads and transactions use Wagmi and Viem. Surface wallet, network, RPC, and transaction failures to the user.
- The PWA manifest and service worker live in `public/`; keep their descriptions and cached resources aligned with the live app.
