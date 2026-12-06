# Aurum Stake

Aurum Stake is a liquid-staking interface for the **Hoodi Ethereum testnet**. Users can deposit AUR into an ERC-4626 vault to receive transferable stAUR shares, then redeem shares for the vault's underlying assets. The app reads vault balances and previews from the deployed contracts; it does not simulate staking activity.

> **Testnet only:** The deployed contracts and faucet are for Hoodi testing. Do not send mainnet assets or treat test tokens as having monetary value.

## Pages

- `/` — project overview and links to the app
- `/dashboard` — connect a wallet, inspect balances and vault data, stake AUR, redeem stAUR, and access role-gated admin actions
- `/faucet` — check on-chain eligibility and claim 5 AUR when eligible
- `/standards` — overview of the contract interfaces and access controls
- `/explorer` — contract addresses with Hoodi explorer links

## Hoodi contracts

| Contract | Address |
| --- | --- |
| AurumToken (AUR) | `0x59A14683ce4eA7D83B92930C0cF35A65373846Dd` |
| AurumVault (stAUR) | `0x4Fb9adF32ebAB3E8e04cAd5d617C60bc9CADb1Ab` |
| AurumFaucet | `0xD26CCA1981416860848109e852D4E509dfA5a825` |

Network: Hoodi, chain ID `560048`. Contract addresses and explorer configuration are maintained in [`src/lib/contracts.ts`](src/lib/contracts.ts).

## Run locally

Requirements: Node.js 22.12 or later and npm.

```sh
npm install
npm run dev
```

The wallet connection uses Wagmi and RainbowKit. Add Hoodi to your wallet and use Hoodi test AUR to try the contract flows.

## Configuration

Set `VITE_SITE_URL` to the canonical production origin to enable canonical links and Open Graph URLs on every page:

```sh
VITE_SITE_URL=https://example.com
```

Leave it unset for local development. No canonical domain is assumed by the application.

## Deploy to Vercel

Use the **Other** framework preset, with `npm run build` as the build command. The production build uses Nitro's Vercel preset and creates the Vercel Build Output API in `.vercel/output`; leave the output directory unset so Vercel can detect it.

## Checks

```sh
npm test
npm run lint
npm run build
```

The project uses React, TanStack Start, Wagmi, RainbowKit, Viem, and Tailwind CSS.
