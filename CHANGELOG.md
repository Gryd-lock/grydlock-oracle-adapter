# [2.1.0](https://github.com/Gryd-lock/grydlock-oracle-adapter/compare/v2.0.0...v2.1.0) (2026-12-29)


### Bug Fixes

* verify missing Soroban instances when RPC omits diagnostics ([ed04c32](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/ed04c327fc352b05cda73811fb2b27490f1041db))


### Features

* expand testnet registry to 73 records and verify admin and score provenance ([c233e76](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/c233e768feb5082cc70d4c52248f3f8bffcd2db6))

# [2.0.0](https://github.com/Gryd-lock/grydlock-oracle-adapter/compare/v1.3.0...v2.0.0) (2026-11-09)


* refactor!: remove unused rate-limit, typed-fallback and default oracles; mark the rest experimental ([53dbc0f](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/53dbc0f64cd4e5953e1d3004d7df0d833c949e31))


### Features

* **contract:** add reference Soroban risk-oracle contract and testnet deploy script ([3568216](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/356821608f286f5e3f0167845eb36c4be1fac19b))
* **soroban:** add live StellarRpcTransport and createSorobanOracle factory ([87ffa78](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/87ffa7830864d353f02745a9bfcbaa5834f2a3ed))


### BREAKING CHANGES

* withRateLimit, OracleRateLimitError, RateLimitOptions,
RateLimitDenialDetails, BroadcastChannelLike, BucketMap, joinBucketMaps,
typedFallbackOracle, AllDetailed, ElementIsDetailed and DefaultOracle are
no longer exported.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

# [1.3.0](https://github.com/Gryd-lock/grydlock-oracle-adapter/compare/v1.2.0...v1.3.0) (2026-08-30)


### Bug Fixes

* **ci:** bump release workflow to Node 24 ([039a0f0](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/039a0f0549d8a36c35cee3d88a83a1939f53f538))
* **docs:** document nested range/outcome fields for typedoc validation ([a1f67c1](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/a1f67c129d91ed5087f2bf2629a0db250e1c9060))
* resolve CI build and supply-chain failures ([b7b89ec](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/b7b89ec61b652efe4d5f213e3b9ab74c3f5f7938))
* resolve CI build and supply-chain failures ([15e2538](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/15e2538cf8fffac4bd3bd0718de43a371e831f5f))


### Features

* automate testkit fixture synchronization ([480691f](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/480691fcc880806357a09543fc8b8f5ba1926b3b))
* **risk-decision:** add evidence-bearing decision contract and fail-closed numeric adapter ([df9b1d6](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/df9b1d63759d010c5138f96177cab1f0fdd7238e)), closes [#110](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/110)
* **soroban:** scaffold finality-aware SorobanOracle protocol ([95c0551](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/95c0551e13afe8155d50a03172e379a08849c5da))

# [1.2.0](https://github.com/Gryd-lock/grydlock-oracle-adapter/compare/v1.1.0...v1.2.0) (2026-08-22)


### Bug Fixes

* avoid a duplicate real call when a non-cancellable inner's request outlives full cancellation ([780d978](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/780d978face028b53aa5b4577445eb88652f8a3f))
* correct the HALF_OPEN probe mock in its own cancellation test ([9ba66e3](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/9ba66e3eac739f09b24c51904f4df65fe1191204))
* declare timer as const in getScoreCancellable to satisfy prefer-const ([23b3125](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/23b31257de34910e9e822fe63ef12dc57ed04d37))
* drop type-only AllDetailed from smoke-test runtime export check ([6826c5d](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/6826c5d55a511a8f53b73d03ec3c1029f0b052a6))
* drop unused process global from build.mjs's eslint directive ([ea26ef7](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/ea26ef79f0de43ebc15b92f688fe1961f8618f35))
* export OracleCancelledError from the barrel alongside the rest of the error taxonomy ([ab864b8](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/ab864b8c580a53f7f4af3ae123ee5e39997dfa10))
* make withTimeout's own output cancellable so composition propagates through it ([c440a8d](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/c440a8dcf468560679862986bf49d7d91fd72272))
* race the OPEN-state fallback path against the cancellation signal ([2dbe022](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/2dbe022521178e44aead547d7b1e676db59df5d5))
* reconcile smoke-test's expected exports with the merged public-api-surface barrel ([9174ea3](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/9174ea3775212e8b241f7a6691b1bc1eb5ccb808))
* settle withTimeout's promise before abort so timeout wins the race ([8476fab](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/8476fabd43dbe70aa9db8c4fd82c2b03d5d9f024))
* write dist package.json type markers, avoid DEP0190, parallelize builds ([96e8b24](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/96e8b248b90972b25c0fcfd116caa07d3d408114))


### Features

* add cancellable coalescing with abort-only-when-all-callers-cancel ([1d5887d](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/1d5887d11292a4bd07027525cd3a81d43e00cb55))
* add cancellation support to CircuitBreakerOracle, preserving HALF_OPEN single-flight ([a126113](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/a126113f8d387ea5e1861834009b69c0f13839e1))
* add cancellation support to FallbackOracle's tier chain ([ff199b0](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/ff199b021aa2a0400cfbbaffd007a624d27c3e50))
* add optional cancellation contract and wire it into withTimeout ([9dc3d61](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/9dc3d61f7aef94f83eea023b1356e8cc1ce4302b))

# [1.1.0](https://github.com/Gryd-lock/grydlock-oracle-adapter/compare/v1.0.2...v1.1.0) (2026-08-20)


### Features

* **api:** align public exports with documented package API ([ecc66de](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/ecc66de8580e3633b3c09545390083653c4a2758))

## [1.0.2](https://github.com/Gryd-lock/grydlock-oracle-adapter/compare/v1.0.1...v1.0.2) (2026-08-20)


### Bug Fixes

* make the stale-heap-node test actually exercise the version check ([abbeba1](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/abbeba159864c659dcaf74a20aa77a739b849110))
* use deterministic clock in maxEntries eviction test ([f5418a0](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/f5418a061adfdc2af47e6a4ba089462f8ae3a599))

## [1.0.1](https://github.com/Gryd-lock/grydlock-oracle-adapter/compare/v1.0.0...v1.0.1) (2026-08-11)

### Bug Fixes

- **circuit-breaker:** remove unreachable half-open branch ([855fd4b](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/855fd4b396ff3270ca1ed6356490191ac91f5d5a))
- **deps:** resolve npm audit advisories ([7702dd3](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/7702dd331ad9a86788fbf23b7eeaf78f99b263ad))
- **fixtures:** preserve generated text formatting ([99ed829](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/99ed8294e0ade76ac0fee73ad13b52f4a2c9583b))
- **rate-limit:** preserve zero-count bucket joins ([c36920e](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/c36920e9c50232971dbac8337b8bd9ae6cda8b22))

# 1.0.0 (2026-07-30)

### Bug Fixes

- **benchmark:** generate valid strkeys and repair the lookup measurement ([5022aa9](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/5022aa904a5f214206431624dfd3724428df8b42))
- **ci:** add permissions block + safe format check ([3c00fd8](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/3c00fd8924debf62dc724dceca70cf984881fa35))
- **CircuitBreakerOracle:** eliminate HALF_OPEN thundering herd; prove with a PCT fuzzer ([679b16c](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/679b16c9cc5040fdd1cc47afc5b9d0ce840788fb))
- **ci:** repair package-lock.json drift and clear pre-existing lint/docs gates ([723d3b3](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/723d3b3f35673357871f900c363063a0a7354578)), closes [hi#severity](https://github.com/hi/issues/severity)
- **ci:** restrict trigger to pull_request only ([1642a66](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/1642a66d7e8cdaa466c3373ae494465b903564a6))
- **ci:** trigger workflow on feature branches (gf-**) ([d092c52](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/d092c521f66f4aca9cc5d05f50538d637c11fda3))
- **CoalescingOracle:** stop leaking an unhandled rejection on failure ([f8290eb](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/f8290eb9d95e62e233376924564b4ea9f4d6f9ec))
- **coalescing:** stop detached promise chains raising unhandled rejections ([269dc41](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/269dc41cb78fe5bff458ae50dfad3de980b906b7))
- **concurrency:** eliminate HALF_OPEN thundering herd and unhandled-rejection leak ([eca9efe](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/eca9efe9b30b07fab7e8de7479a0177f48df03e4))
- **license-check:** fix a quoting bug that flagged every license as unknown ([09fe4ad](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/09fe4ad9d3f13af68e4619df5f2716fbb774b83a))
- **lint:** replace `any` with `unknown` and declare the URL global ([be229d2](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/be229d2684dcb3261595340d1ac49a2affc816bd))
- **logger:** import noopLogger instead of the non-existent NoopLogger ([b5741f6](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/b5741f60487fe841ca917db779775fe08cbed61e))
- **size:** repair StubOracle-only tree-shaking leak and a broken benchmark path ([a66a37e](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/a66a37e7a910e27deb30faa99a40f70c409a4b33)), closes [#76](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/76)
- **supply-chain:** override axios to resolve the high-severity advisory ([6b9ee62](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/6b9ee62861533abc095e459dfc8c52f8365c3c62)), closes [hi#severity](https://github.com/hi/issues/severity) [hi#severity](https://github.com/hi/issues/severity)
- **sync:** scope tiers.ts parsing to the TIERS array, not the whole file ([ebfcf61](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/ebfcf6126770b10da2b3e932eab5d4da264bc466)), closes [#69](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/69)

### Features

- add barrel export in src/index.ts ([b2d2d5a](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/b2d2d5aa696c8bbc4004473f694a68af41b8f2bf))
- add bundle-size budget and tree-shaking check for extension consumption ([9af862b](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/9af862b0429a0715e50b4f6a3731702d1e0c78e0)), closes [#39](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/39)
- add composable middleware pipeline for oracle cross-cutting concerns ([0a15177](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/0a151772290dcb5c92e010a808e5531f043e795a)), closes [6-#10](https://github.com/6-/issues/10) [#27](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/27) [#41](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/41) [#6](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/6) [#7](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/7) [#9](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/9) [#46](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/46)
- add hardcoded score map to StubOracle ([d90092e](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/d90092e6b3258802927bcf421064eb17ca13e33a))
- add score provenance audit trail via ProvenanceOracle decorator ([d6a4061](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/d6a4061193c3b814c99deaf24f830a931cf7ef9f)), closes [#9](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/9) [#47](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/47) [#48](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/48)
- add shared oracle error taxonomy ([40bf2ac](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/40bf2ac904fc00e3200f035d231c3e6715fd8d4c))
- add TypeDoc API reference published to GitHub Pages ([afe6fa6](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/afe6fa6a8deef31fd4c276501dec2ecc1c1f88fa))
- **aggregation:** add Byzantine-fault-tolerant RiskOracleAggregator ([32835ab](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/32835abdc72ddfe27233de0736cfe25d693d8a8f))
- automate cross-repo shared-contract drift verification ([c478452](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/c47845294782be0b31b72e6819899a2fa7515124)), closes [#45](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/45)
- back StubOracle with vendored grydlock-testkit fixtures ([2136c4c](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/2136c4cc00b4f2edeaff028f6ea9d3ab90a0cee6))
- **batch:** add BatchRiskOracle with deadline-feasible, priority-aware scheduling ([830f71b](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/830f71b17e0300a69225a9baa0e0f3b60542a121)), closes [#72](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/72)
- **cache:** cost-aware, confidence-weighted cache with SWR (closes [#70](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/70)) ([47be392](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/47be3929b34eec9e57bd145a7da711154d1437fd))
- define RiskOracle interface ([152301d](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/152301d52d8bb5da768e9144e29dbcd65666fa72))
- **FallbackOracle:** route tiers with a non-stationary discounted-UCB bandit ([0480b01](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/0480b013871bfca137c8be145074c42fd86e860e)), closes [#71](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/71)
- **fixtures:** replace materialize-then-validate with incremental streaming parser ([9c52057](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/9c5205783f7c9698ad334ec5a9a77d7d19bedc1f))
- implement circuit breaker around SorobanOracle closes [#8](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/8) ([e78a789](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/e78a789bb7dd697870de672c2c9da1c1d3d6445e))
- implement fallback oracle chain ([4d855c8](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/4d855c8246f641e2e12af43c891220fe02480f6b))
- name and document StubOracle default score fallback ([086f9c4](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/086f9c49580f5dff2b4a3753dde8d4e5a62fb73e))
- **OracleMiddleware:** statically type DetailedRiskOracle through compose and oracle arrays ([3128a2f](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/3128a2f0a903256e8059d51ceb60430057b5c926))
- scaffold StubOracle class ([02dd49d](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/02dd49d6736d012ea6edb7eac5636d1afadaefbf))
- **supply-chain:** add SBOM and license/vulnerability gating ([e399dd3](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/e399dd342c727ad22498b0903043454f8eb53edc)), closes [#13](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/13)
- validate Stellar destinations before oracle lookup ([890bccc](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/890bccc182c77ef9dd401e98d544c232e661f9f7))
- validate vendored testkit fixture shapes at module load ([7b64cf7](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/7b64cf75e119a3bde942f839e725db09f2446430)), closes [#19](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/19)
- **validation:** add spec-compliant strkey codec and destination validator ([e2aea99](https://github.com/Gryd-lock/grydlock-oracle-adapter/commit/e2aea998ac841b3b717e92587ef674f450c7bd66))
