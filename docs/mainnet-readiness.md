# Mainnet deployment decision

**Do not deploy the reference registry to mainnet.** Its scores come from synthetic fixtures. The extension's optional StellarExpert lookup is independent of this contract. No external audit or independent approval has been recorded.

| Gate and tracking issue | Responsible role | Status and evidence needed |
| --- | --- | --- |
| [Contract review](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/123) | Security lead | Open. Publish an external audit, remediation commits and retest. |
| [Administration](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/120) | Contract maintainer | Open. Replace single-admin writes with independently held keys and rehearse recovery. |
| [Upgrade policy](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/129) | Contract maintainer | Open. Document immutable addresses, migration policy and interface compatibility tests. |
| [Archival](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/127) | Operations | Open. Monitor instance and entry TTL, rehearse restore and page an operator before expiry. |
| [Score provenance](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/121) | Data steward | Open. Require time-stamped independent reports, expiry and a reproducible [evaluation](https://github.com/Gryd-lock/grydlock-research). |
| [Client resilience](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/125) | SDK maintainer | Open. Validate network and finality on each endpoint, test failover, throttling and [cancellation](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/126). |
| [Incident response](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/128) | Operations | Partial. Nightly tests track failures. Add event alerts, supervised key rotation and incident exercises. |
| [Disputes and communication](https://github.com/Gryd-lock/grydlock-oracle-adapter/issues/123) | Project maintainer | Open. Establish a private reporting channel, independent appeal reviewer and public correction log before launch. |

For suspected incorrect data, suspend the affected source, preserve timestamps and public transaction references, and request independent review. Never request wallet credentials. Publish the correction, invalidate stale results and verify the corrected response before restoring service. For a nightly failure, inspect network identity, instance presence and ledger age before considering redeployment. Require a second maintainer to review these gates and record the decision on the tracking issue.
