# Read the reference registry

Use Node 24 from the repository root. Both examples send the entered identifier to Stellar testnet RPC. Scores are synthetic. Nothing is signed.

```sh
npm ci
npm run build
node examples/node-read-score.mjs GD7XPB2A7CG5Z4ICV24B3LXCRHAEJRFEK4OEW3ZIOQAPJOHAXBB7QHGE
node examples/node-read-score.mjs GBRPYHIL2CI3FNQ4BXLFMNDLFJUNPU2HY3ZMFSHONUCEOASW7QC7OX2H
```

Expect score 92 with ledger metadata, then UNRECOGNIZED_DESTINATION and exit status 1. Never substitute zero for an unknown target.

```sh
npx esbuild examples/browser/main.mjs --bundle --minify --outfile=examples/browser/bundle.js
python3 -m http.server 8090 --bind 127.0.0.1 --directory examples/browser
```

Open http://127.0.0.1:8090 and click Read from testnet. The minified example is approximately 323 KiB before compression. It uses the SDK's browser entry point. The generated file stays outside the package.

After building, run `node scripts/verify-registry.mjs` to verify the on-chain administrator and every score against the deployment manifest. This performs read-only requests in groups of four.
