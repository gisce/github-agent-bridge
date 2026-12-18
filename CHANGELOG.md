# CHANGELOG

<!-- version list -->

## v0.88.11 (2026-12-18)

### Bug Fixes

- Preserve feedback errors on SQLite I/O failure
  ([`9e6acf7`](https://github.com/gisce/github-agent-bridge/commit/9e6acf73886d82f1e61b61446249762cbdd57752))


## v0.88.10 (2026-12-18)

### Bug Fixes

- Preserve work intent when coalescing queue jobs
  ([`1c8715c`](https://github.com/gisce/github-agent-bridge/commit/1c8715cec5af2e8046beed44a48c9e3ae9091576))


## v0.88.9 (2026-12-11)

### Bug Fixes

- Keep dashboard job subjects readable alongside long links
  ([`f542544`](https://github.com/gisce/github-agent-bridge/commit/f542544d6dc9714cdc90c002e68c2de9db92f0d4))


## v0.88.8 (2026-12-09)

### Bug Fixes

- Persist feedback auto-approvals atomically
  ([`91a6f2f`](https://github.com/gisce/github-agent-bridge/commit/91a6f2ffd0646db27a89d6bacb7c27ba3e108c92))

- Preserve executor failures during concurrent shutdown
  ([`21c423f`](https://github.com/gisce/github-agent-bridge/commit/21c423fee926374d9f07e93788301bc679d1bb3f))

- Retry unexpected TLS EOF in the IMAP reader
  ([`076110e`](https://github.com/gisce/github-agent-bridge/commit/076110e7fa29c01b528d0c3a5ca45c95489af86d))

- Stop feedback learning when SQLite runs out of space
  ([`4c7ac65`](https://github.com/gisce/github-agent-bridge/commit/4c7ac65d1b80af891ad6cdde1741ebfbf0aa30e1))

- Supervise executor outbox publishers
  ([`61249cf`](https://github.com/gisce/github-agent-bridge/commit/61249cf0472895d6dc8c78442cff49127bc4b79b))


## v0.88.7 (2026-12-07)

### Bug Fixes

- Preserve structured webhook source context
  ([`c60291e`](https://github.com/gisce/github-agent-bridge/commit/c60291ef9b9287977c4559b47eef998ab8e9c4ac))


## v0.88.6 (2026-12-07)

### Bug Fixes

- Route intent classifier inference through the Gateway
  ([`3781c7e`](https://github.com/gisce/github-agent-bridge/commit/3781c7ea2068d75a51d49c97f4bbd7ad9f5f96d2))


## v0.88.5 (2026-11-27)

### Bug Fixes

- Alert before sqlite filesystem exhaustion
  ([`5f18035`](https://github.com/gisce/github-agent-bridge/commit/5f180354373ee7992732e4492040fae3b6701059))

- Isolate concurrent OAuth state
  ([`3a812ac`](https://github.com/gisce/github-agent-bridge/commit/3a812ac4cfa4ddb47d898925aff031e5a121b6cf))

- Keep monitor alert delivery best effort
  ([`0738468`](https://github.com/gisce/github-agent-bridge/commit/07384683cb0356ba1aaca06da4503d225cafe980))

- Preserve alerts when resend state cannot persist
  ([`76a0346`](https://github.com/gisce/github-agent-bridge/commit/76a0346039c100eb58682bc57cfbe58f88697b76))

- Preserve and throttle disk capacity alerts
  ([`2f88d4d`](https://github.com/gisce/github-agent-bridge/commit/2f88d4d81b3d5b4248c6eb01bb9fe14b550608ed))

- Preserve capacity alerts after database I/O failure
  ([`8961688`](https://github.com/gisce/github-agent-bridge/commit/8961688fbfcbc4be2411c2ec23b3984908e48069))

- Run disk probe before creating alert state
  ([`3be3277`](https://github.com/gisce/github-agent-bridge/commit/3be32774c11ed9159b46afb7c94e0de3b7e98016))

### Testing

- Assert concurrent OAuth callbacks succeed
  ([`2f24376`](https://github.com/gisce/github-agent-bridge/commit/2f2437673e121686882d276bd41a279dafac304f))

- Verify sqlite filesystem probe path
  ([`88a3ab5`](https://github.com/gisce/github-agent-bridge/commit/88a3ab5120fd017399b64f81e66d35150657b2f8))


## v0.88.4 (2026-11-27)

### Bug Fixes

- Release claim lock during contention backoff
  ([`e235e90`](https://github.com/gisce/github-agent-bridge/commit/e235e90b6f669ba0d5399035efb5b6026cbf2624))

- Retry contended executor claims
  ([`f6e326e`](https://github.com/gisce/github-agent-bridge/commit/f6e326ef378ccd69d2ca3b2722340ddfadf78740))

- Supervise fatal heartbeat storage errors
  ([`3eadccc`](https://github.com/gisce/github-agent-bridge/commit/3eadccc1cc79b30bc5db2a2dec1d39d58ce29dec))


## v0.88.3 (2026-11-11)

### Bug Fixes

- Reauthenticate expired dashboard sessions
  ([`00bd7c6`](https://github.com/gisce/github-agent-bridge/commit/00bd7c688b61ba599da5fd3b5b2a73f6c58a50b3))

- Serialize expired-session redirects
  ([`3693320`](https://github.com/gisce/github-agent-bridge/commit/3693320f46c02de3f01ac6446768b5faa0dac8c7))


## v0.88.2 (2026-11-08)

### Bug Fixes

- **security**: Harden dashboard and webhook boundaries
  ([`f02e243`](https://github.com/gisce/github-agent-bridge/commit/f02e243c7a1daa934e9f7af4b34f1cc1052fff02))


## v0.88.1 (2026-11-02)

### Bug Fixes

- Preserve deferred executor reload across noop
  ([#337](https://github.com/gisce/github-agent-bridge/pull/337),
  [`bb4a8eb`](https://github.com/gisce/github-agent-bridge/commit/bb4a8eb73b22b1c6662a6f421227dadd07fbaf89))

- Select owner secret for organization pings
  ([#338](https://github.com/gisce/github-agent-bridge/pull/338),
  [`7f5257d`](https://github.com/gisce/github-agent-bridge/commit/7f5257de45c8ea2699f0a5ad8e6e024b4e5fe282))


## v0.88.0 (2026-11-02)

### Bug Fixes

- Expose loaded service version in health checks
  ([`05eeb88`](https://github.com/gisce/github-agent-bridge/commit/05eeb8894de89464bc1213a403fed166a0fc03fe))

- Keep webhook runtime and monitor coherent
  ([`b84205b`](https://github.com/gisce/github-agent-bridge/commit/b84205b4e0b4d00a51ac976b8fc29915dc4a374a))

- Resolve monitor CLI beside its entrypoint
  ([`c414a23`](https://github.com/gisce/github-agent-bridge/commit/c414a23faa78ffe20b65c133004278fbd041261a))

- Scope webhook promotion to rollout cohort
  ([`f229f5d`](https://github.com/gisce/github-agent-bridge/commit/f229f5de2e6ff47cfb2015e336f66e03b56c1e3d))

- Use primary eligibility scope for promotion gate
  ([`c3cbda0`](https://github.com/gisce/github-agent-bridge/commit/c3cbda0a28c78c28f236c15723d5d001b83d488b))

### Features

- Re-review pull requests after new pushes
  ([`7f1dc6a`](https://github.com/gisce/github-agent-bridge/commit/7f1dc6a44f0ac76351def29d9dd3426456db7b7b))


## v0.87.3 (2026-10-30)

### Bug Fixes

- Preserve bot PR authorship over assignment
  ([`786ea11`](https://github.com/gisce/github-agent-bridge/commit/786ea11ca561ccd7ee2822fe9cd30401cc8c28b7))


## v0.87.2 (2026-10-30)

### Bug Fixes

- Bind webhook coverage to its delivery receipt
  ([`8e8b768`](https://github.com/gisce/github-agent-bridge/commit/8e8b768bd13053591856fab6ed624da96b453589))

- Scope webhook promotion gate to actionable events
  ([`cbe3fc6`](https://github.com/gisce/github-agent-bridge/commit/cbe3fc6912fbfc10f39a87e08a1dcecb6b1b35ac))


## v0.87.1 (2026-10-30)

### Bug Fixes

- Align pull request review intent across transports
  ([`6b62ff9`](https://github.com/gisce/github-agent-bridge/commit/6b62ff9799ce3317a58dce0652626baf34b9405d))


## v0.87.0 (2026-10-29)

### Bug Fixes

- Fail webhook audit closed on incomplete checks
  ([`7d532e3`](https://github.com/gisce/github-agent-bridge/commit/7d532e30b71f0acc6a60cdb59860e6d6c5e99ec4))

- Paginate webhook audit reads
  ([`274c552`](https://github.com/gisce/github-agent-bridge/commit/274c552f74f5ac66f30e41c78e06fa145f420569))

### Features

- Audit organization webhook health
  ([`89398bc`](https://github.com/gisce/github-agent-bridge/commit/89398bc075962000297d57900689bb39c30b21fe))


## v0.86.0 (2026-10-28)

### Bug Fixes

- Harden webhook promotion gate
  ([`29c84bc`](https://github.com/gisce/github-agent-bridge/commit/29c84bce96db0e9374e4d31e284bd1757c6186c7))

- Reject incomplete promotion decision traces
  ([`f7ead51`](https://github.com/gisce/github-agent-bridge/commit/f7ead5133d24b76594ff14108e5801d6c8e3c799))

### Chores

- **deps**: Bump @vitest/mocker and vitest in /dashboard
  ([`0b0dcab`](https://github.com/gisce/github-agent-bridge/commit/0b0dcab67cece4ca456cb71ced4ba0f2cab955cf))

- **deps**: Bump undici from 7.30.0 to 7.30.1 in /dashboard
  ([`71f8c48`](https://github.com/gisce/github-agent-bridge/commit/71f8c4854ff96de8dccaeb5aa6c4d880b0e22360))

### Features

- Add webhook promotion mismatch gate
  ([`3e98679`](https://github.com/gisce/github-agent-bridge/commit/3e9867938d596a6a71dd45cdf39bcd1c43f9b4a9))


## v0.85.0 (2026-10-24)

### Features

- Resize executor workers at runtime
  ([`a04d477`](https://github.com/gisce/github-agent-bridge/commit/a04d4776167c134534c973697947c1901017bf0a))


## v0.84.0 (2026-10-21)

### Bug Fixes

- Use immutable timeline occurrence ids
  ([`cda8d96`](https://github.com/gisce/github-agent-bridge/commit/cda8d96b7c18119a75beedc0891d269ee701f3dc))

### Features

- Resolve IMAP timeline event identities
  ([`ae56cf8`](https://github.com/gisce/github-agent-bridge/commit/ae56cf8791ac4da53177097d6de12758a434dcf3))


## v0.83.0 (2026-10-21)

### Bug Fixes

- Preserve repeated ingestion events
  ([`da01473`](https://github.com/gisce/github-agent-bridge/commit/da01473940e3dc0aaa415b2eca3ee98ebad488d1))

### Chores

- **deps-dev**: Bump vite from 6.4.3 to 6.4.5 in /dashboard
  ([`32e3c43`](https://github.com/gisce/github-agent-bridge/commit/32e3c43c83a6dda722bff1892abd72b53b526282))

### Features

- Add transport-neutral ingestion contract
  ([`498e820`](https://github.com/gisce/github-agent-bridge/commit/498e820833d72ecf1c56902b14cdfa2e034aa6e1))


## v0.82.3 (2026-10-21)

### Bug Fixes

- Archive IMAP lifecycle events
  ([`6c3153f`](https://github.com/gisce/github-agent-bridge/commit/6c3153fd7cdd0007be6e6a0c7f9baa9ff523e62f))


## v0.82.2 (2026-10-20)

### Bug Fixes

- Count uncorrelated IMAP work in coverage
  ([`8ba480c`](https://github.com/gisce/github-agent-bridge/commit/8ba480c8036bbd9482a843586b2137e272c8afd1))


## v0.82.1 (2026-10-19)

### Bug Fixes

- Compact repository runtime chart
  ([`c077043`](https://github.com/gisce/github-agent-bridge/commit/c0770438173dd2c1b60563b152a7bd12d00e2c40))

- Show single repository in Other tooltip
  ([`042476a`](https://github.com/gisce/github-agent-bridge/commit/042476a0a0b410ee9e59fbdb2453005d804e5681))


## v0.82.0 (2026-10-19)

### Features

- Chart runtime by repository
  ([`384e38e`](https://github.com/gisce/github-agent-bridge/commit/384e38ee25589f802cc8f258f58feec8450c2ceb))


## v0.81.0 (2026-10-16)

### Bug Fixes

- Restore dashboard percentile charts
  ([`add3568`](https://github.com/gisce/github-agent-bridge/commit/add35685c27510c4d058d79e6e2fd06edef1889a))

### Features

- Add runtime usage windows
  ([`349b16d`](https://github.com/gisce/github-agent-bridge/commit/349b16db0d4a14fa42bb2aa855da8564ad316d8f))


## v0.80.0 (2026-10-16)

### Bug Fixes

- Label dashboard runtime users
  ([`57985a4`](https://github.com/gisce/github-agent-bridge/commit/57985a47e8f8a0cfcf305e4c76a3abcbfdafdf26))

### Features

- Reshape dashboard runtime reporting
  ([`7788261`](https://github.com/gisce/github-agent-bridge/commit/77882617c67c8340eb966c0148fc9f29e67d98ed))

- Show avatars in runtime usage
  ([`cdea2f7`](https://github.com/gisce/github-agent-bridge/commit/cdea2f72c9d5057cf1a5ec8900b82265ec233a9c))


## v0.79.1 (2026-10-15)

### Bug Fixes

- Distinguish commit statuses by bridge instance
  ([`823537d`](https://github.com/gisce/github-agent-bridge/commit/823537ddbccb0328aa2d822dcd73d20b66e893ba))


## v0.79.0 (2026-10-13)

### Documentation

- Record bounded knowledge read model
  ([`d60ffb3`](https://github.com/gisce/github-agent-bridge/commit/d60ffb3229eb4a7d08bd9a098576d61855f81958))

### Features

- Add sustained SLO monitor alerts
  ([`39b85af`](https://github.com/gisce/github-agent-bridge/commit/39b85af4630cceda7e74677d2f9579e196e88966))

### Performance Improvements

- Bound knowledge dashboard reads
  ([`3a24281`](https://github.com/gisce/github-agent-bridge/commit/3a242812ff632ce2668a07e51d5257a29d7bdf7d))

- Optimize webhook dashboard queries
  ([`e7b9cb9`](https://github.com/gisce/github-agent-bridge/commit/e7b9cb9c0f9a90dcb4a53119db104c32d2f235a6))


## v0.78.1 (2026-10-13)

### Bug Fixes

- Recover partial releases
  ([`a071dc0`](https://github.com/gisce/github-agent-bridge/commit/a071dc0d1dc3cbd97c39b2ae4ec3bb9bfaaaf31e))


## v0.78.0 (2026-10-13)

### Bug Fixes

- Degrade SLO metrics for incompatible schemas
  ([`dddda51`](https://github.com/gisce/github-agent-bridge/commit/dddda519739d1347ee1a3614d982874c697334b5))

- Move SLO metrics to system page
  ([`f6dbcf6`](https://github.com/gisce/github-agent-bridge/commit/f6dbcf61c3cc878dcc8becb5f936e39d85f8cde8))

### Features

- Expose SLO metrics read model
  ([`960e833`](https://github.com/gisce/github-agent-bridge/commit/960e833df6d3a391cc70e68367460452fbc1f8ee))

- Visualize SLO metrics in dashboard
  ([`9da15eb`](https://github.com/gisce/github-agent-bridge/commit/9da15eb9f50ddc974746b03e61e12d8a81f68b0c))


## v0.77.1 (2026-10-13)

### Bug Fixes

- Propagate node path to intent classifier
  ([#301](https://github.com/gisce/github-agent-bridge/pull/301),
  [`d1f2fce`](https://github.com/gisce/github-agent-bridge/commit/d1f2fceaed37099af30465f43e86df78f37eae38))

### Documentation

- Document webhook ingestion paths
  ([`2c0351b`](https://github.com/gisce/github-agent-bridge/commit/2c0351bdd58a4cd9ee2cb41b485f1201fec8eab7))


## v0.77.0 (2026-10-09)

### Features

- Persist SLO instrumentation signals
  ([`1cb944c`](https://github.com/gisce/github-agent-bridge/commit/1cb944caddcc60f7b4b74d0a29d6136ad0350c47))


## v0.76.10 (2026-10-09)

### Bug Fixes

- Make webhook intent fallback conservative
  ([`f1b9139`](https://github.com/gisce/github-agent-bridge/commit/f1b913991ca65e53f5e93d9bbfa3179ec2dcf9f5))

- Parse raw model run outputs
  ([`f1a88cd`](https://github.com/gisce/github-agent-bridge/commit/f1a88cd6df10a6a96c8de1a820bde5113b97a986))

- Run intent classifier without coding tools
  ([`6f1f110`](https://github.com/gisce/github-agent-bridge/commit/6f1f1107e2dbd01cd8e70e4c56e6695462a75df0))

- Use tool-less intent classifier inference
  ([`915a6e9`](https://github.com/gisce/github-agent-bridge/commit/915a6e9a9ba0c07f2a06ad6eaed92a65028d38e8))

- Verify OpenClaw agent exec contract
  ([`5faf4f7`](https://github.com/gisce/github-agent-bridge/commit/5faf4f7da45c8260af8144cf557f986d03f62c04))


## v0.76.9 (2026-10-09)

### Bug Fixes

- Fail closed when autoupdate release diff is unavailable
  ([`54609b0`](https://github.com/gisce/github-agent-bridge/commit/54609b00dcf65711f69a8882cd3da7db38db54ab))


## v0.76.8 (2026-10-09)

### Performance Improvements

- Finish SQLite persistence hardening
  ([`67f1537`](https://github.com/gisce/github-agent-bridge/commit/67f1537c6bd83edacaa5600e14393b49e036d730))


## v0.76.7 (2026-10-08)

### Refactoring

- Enforce SQLite persistence boundaries
  ([`88dcc9e`](https://github.com/gisce/github-agent-bridge/commit/88dcc9e33d5cd8d65f872198589119fdcb3e52b7))


## v0.76.6 (2026-10-08)

### Bug Fixes

- Keep session stream alive during SQLite contention
  ([`e045cc4`](https://github.com/gisce/github-agent-bridge/commit/e045cc4686a9edbf18aefafc1f72f7b295b41ec5))


## v0.76.5 (2026-10-08)

### Bug Fixes

- Handle missing database during update planning
  ([`9841f33`](https://github.com/gisce/github-agent-bridge/commit/9841f33d8861b5689d9871b6738a3b69fed7821a))

- Require explicit SQLite migration preflight
  ([`8d2769b`](https://github.com/gisce/github-agent-bridge/commit/8d2769bf71981c0bba0ef9158f7932d2f4689b10))

- Retry transient SQLite reader contention
  ([`15780c5`](https://github.com/gisce/github-agent-bridge/commit/15780c5075a40920b6ac03bf75dcf6b1951636b4))

### Refactoring

- Add explicit dashboard read model
  ([`0eaae6c`](https://github.com/gisce/github-agent-bridge/commit/0eaae6cb15ce27104ec6183445324d2646e28d26))


## v0.76.4 (2026-10-08)

### Bug Fixes

- Bound stream drain after cli exit
  ([`2c090bb`](https://github.com/gisce/github-agent-bridge/commit/2c090bb889f70f2432e5e46c5bef72cde097188e))

- Retry contended session activity writes
  ([`7ed9ddb`](https://github.com/gisce/github-agent-bridge/commit/7ed9ddb4a419d3067def68a0d16e0dcf11fc91c5))


## v0.76.3 (2026-10-08)

### Bug Fixes

- Avoid duplicate acknowledgement finalization
  ([`51d02cd`](https://github.com/gisce/github-agent-bridge/commit/51d02cd06967b75275efe080e5af73eecc6aae96))


## v0.76.2 (2026-10-08)

### Bug Fixes

- Release refactor commits as patches
  ([`ff6bf83`](https://github.com/gisce/github-agent-bridge/commit/ff6bf83254267725d66a43a3903f4dc57c6fdff7))

### Refactoring

- Extract feedback repository
  ([`867acbe`](https://github.com/gisce/github-agent-bridge/commit/867acbe943ee105f3de8c69581933afdcf7ca251))

- Extract push and observability repositories
  ([`1ce260a`](https://github.com/gisce/github-agent-bridge/commit/1ce260aa61ddee2aa9901b893d515ab5eeaa19ff))

- Extract queue persistence repositories
  ([`e9eacb5`](https://github.com/gisce/github-agent-bridge/commit/e9eacb5dad39930adb6bd70feeeee0efbfad546a))

- Extract runtime repository
  ([`46a6b11`](https://github.com/gisce/github-agent-bridge/commit/46a6b115390202ffb6baa3b9c336cf3bb441740d))

- Extract webhook and MCP repositories
  ([`5cc28c1`](https://github.com/gisce/github-agent-bridge/commit/5cc28c11be925377cd570e34af4014f149da09e2))


## v0.76.1 (2026-10-07)

### Bug Fixes

- Allow quiet migration updates from dashboard
  ([#276](https://github.com/gisce/github-agent-bridge/pull/276),
  [`3e751de`](https://github.com/gisce/github-agent-bridge/commit/3e751de5de39881533b1ffe53d85eb6d7cb2be54))


## v0.76.0 (2026-10-07)


## v0.75.2 (2026-10-07)

### Bug Fixes

- Classify merged pull request notifications safely
  ([`8afa7c7`](https://github.com/gisce/github-agent-bridge/commit/8afa7c73142b9c66275a8bf740ebf9ea08d76fd2))

- Enforce actionable GitHub feedback
  ([`0c5f970`](https://github.com/gisce/github-agent-bridge/commit/0c5f970503556d4dcecce384f54cde27b0ac1fb5))

- Preserve actionable PR review semantics
  ([`b01e0a4`](https://github.com/gisce/github-agent-bridge/commit/b01e0a4ce7b361c4a5b6b37100e736213928b39c))

### Refactoring

- Extract acknowledgement and state repositories
  ([`244a224`](https://github.com/gisce/github-agent-bridge/commit/244a2244a216d6fc5b7f876ce2263552fd1a8a5f))


## v0.75.1 (2026-10-07)

### Bug Fixes

- Bound acknowledgement retries before GitHub effects
  ([`e5481dd`](https://github.com/gisce/github-agent-bridge/commit/e5481dd7e02a9379f14a4daf220b4076a89b1a93))

- Retry transient SQLite executor contention
  ([`170ccdf`](https://github.com/gisce/github-agent-bridge/commit/170ccdf0c0d30f40f68db57324d0f195fdc8c909))


## v0.75.0 (2026-10-07)

### Bug Fixes

- Allow updates with paused pending jobs
  ([`4fc3cdc`](https://github.com/gisce/github-agent-bridge/commit/4fc3cdc9be56e291428ddbda49b40c581447e221))

- Serialize concurrent SQLite migrations
  ([`e2cb119`](https://github.com/gisce/github-agent-bridge/commit/e2cb119f114b41d30634f5e94e2e5867cd29619d))

### Features

- Add SQLite persistence foundation
  ([`b09023a`](https://github.com/gisce/github-agent-bridge/commit/b09023abf8fceb2607f00b0a4515fcc8733ca5fe))


## v0.74.0 (2026-10-07)

### Features

- Add versioned SQLite migrations
  ([`4256c41`](https://github.com/gisce/github-agent-bridge/commit/4256c413ade386630a448c5484fb9dff109cbce8))


## v0.73.2 (2026-10-07)

### Bug Fixes

- Handle webhook assignment events
  ([`3315f6f`](https://github.com/gisce/github-agent-bridge/commit/3315f6f8b080384b6dc4b738d41eedc5f643c087))


## v0.73.1 (2026-10-07)

### Bug Fixes

- Back off repeated IMAP abort retries
  ([`1e09b20`](https://github.com/gisce/github-agent-bridge/commit/1e09b2085a3f2db801c3d807e1a5e139fe8ab568))


## v0.73.0 (2026-10-06)

### Bug Fixes

- Keep status pause inspection read-only
  ([`cdd3b64`](https://github.com/gisce/github-agent-bridge/commit/cdd3b6471e0acda8959c49666369969bfced29ee))

- Serialize executor pause with job claims
  ([`4ba0af6`](https://github.com/gisce/github-agent-bridge/commit/4ba0af6ebdbc0d5fa57011fbade43165e7393edf))

### Features

- Add executor pause mode
  ([`aba36b4`](https://github.com/gisce/github-agent-bridge/commit/aba36b41af088f7c36b11aa586149bc92ec6f677))

- Control executor pause from system dashboard
  ([`645f3ee`](https://github.com/gisce/github-agent-bridge/commit/645f3ee870fbaabe317a0d051c3673cc6bafe412))


## v0.72.0 (2026-10-06)

### Features

- Add executor worker heartbeats
  ([`b4079be`](https://github.com/gisce/github-agent-bridge/commit/b4079be29bded94fbd28518ad827137b4c0e4bd9))


## v0.71.8 (2026-10-06)

### Bug Fixes

- Ignore handled HTTP errors in Sentry
  ([`07434f8`](https://github.com/gisce/github-agent-bridge/commit/07434f87c5500cc17f1c0043d4b16fa0e9e3ee97))


## v0.71.7 (2026-10-06)

### Bug Fixes

- Avoid reporting disabled web push to Sentry
  ([`39dcdea`](https://github.com/gisce/github-agent-bridge/commit/39dcdea4e4bb7e2b1af2d8ec7fc3745702a2e805))


## v0.71.6 (2026-10-06)

### Bug Fixes

- Keep dashboard bundle stable during upgrades
  ([`19746cb`](https://github.com/gisce/github-agent-bridge/commit/19746cb50dc84fb139926b9ee00d36e344ca6628))


## v0.71.5 (2026-10-06)

### Bug Fixes

- Keep review requests read-only
  ([`9672b83`](https://github.com/gisce/github-agent-bridge/commit/9672b839a5bd3920c1d8c1adbe75177062a2acb4))


## v0.71.4 (2026-10-06)

### Bug Fixes

- Skip stale release workflow runs
  ([`d976323`](https://github.com/gisce/github-agent-bridge/commit/d9763238d425a3bf5b1c7da8f1e1584f0154927f))

### Documentation

- Explain stale release handling
  ([`4b9176b`](https://github.com/gisce/github-agent-bridge/commit/4b9176be6815978bc80960e3cdda4e0837dc670a))


## v0.71.3 (2026-10-06)

### Bug Fixes

- Prevent retry from bypassing denied policy decisions
  ([`25b9fd1`](https://github.com/gisce/github-agent-bridge/commit/25b9fd1c24c6a84bea061167c9f39d1a4508d1dd))

- **deps**: Bump source-map-js from 1.2.1 to 1.2.2 in /dashboard
  ([`ad1cec8`](https://github.com/gisce/github-agent-bridge/commit/ad1cec8d9ee5c501961cef3299605505564b209b))


## v0.71.2 (2026-10-06)

### Bug Fixes

- Classify repository webhook hooks correctly
  ([`a029d30`](https://github.com/gisce/github-agent-bridge/commit/a029d30efc85d849f2dfe0b8ee78418e56fd4516))

- **dashboard**: Complete Tailwind 4 migration
  ([`27116e7`](https://github.com/gisce/github-agent-bridge/commit/27116e70957ded07508ea8c4e298684a926bcc4b))

- **deps**: Bump postcss-selector-parser and tailwindcss in /dashboard
  ([`32dbdd1`](https://github.com/gisce/github-agent-bridge/commit/32dbdd18a4bbc3da8daff74d55ede5c6dcb20f90))


## v0.71.1 (2026-10-06)

### Bug Fixes

- **dashboard**: Show webhook dates in local time
  ([`5223f97`](https://github.com/gisce/github-agent-bridge/commit/5223f979b76ff1e192a23fe9376c570c3c43c715))


## v0.71.0 (2026-10-06)

### Features

- Trigger audited webhook pings
  ([`df47c43`](https://github.com/gisce/github-agent-bridge/commit/df47c43f92215b155ca700527d288f860ca15d8a))


## v0.70.0 (2026-10-06)

### Features

- Isolate socket-activated webhook ingress
  ([`4fcabed`](https://github.com/gisce/github-agent-bridge/commit/4fcabedbed4646cccae2d4839b2d0bd5a5f08976))


## v0.69.1 (2026-10-05)

### Bug Fixes

- Acknowledge queued jobs before dispatch
  ([`b233b04`](https://github.com/gisce/github-agent-bridge/commit/b233b049f4a75d0592ec58350634853ce39d02d6))


## v0.69.0 (2026-10-05)


## v0.68.1 (2026-10-05)

### Bug Fixes

- Harden webhook review request handling
  ([`abe67a3`](https://github.com/gisce/github-agent-bridge/commit/abe67a35ed2989bed8430599175c9e1dce036ba0))

- Support webhook review requests
  ([`4ac8bea`](https://github.com/gisce/github-agent-bridge/commit/4ac8bea7e8c2752bd8917df12866d2a75d39246e))


## v0.68.0 (2026-10-05)


## v0.67.2 (2026-10-05)

### Bug Fixes

- Guard webhook canary enqueue semantics
  ([`f6904d4`](https://github.com/gisce/github-agent-bridge/commit/f6904d4789c48b663054a55c5879f40c4133a420))

- Harden webhook canary rollout gates
  ([`3fae7bc`](https://github.com/gisce/github-agent-bridge/commit/3fae7bc0fd758c1552a983a3515e1476ffdd6e72))


## v0.67.1 (2026-10-05)

### Bug Fixes

- **dashboard**: Move update controls to system tab
  ([`1abc43f`](https://github.com/gisce/github-agent-bridge/commit/1abc43f5bf8d87bef12796e8760444fa388c2344))


## v0.67.0 (2026-10-05)

### Bug Fixes

- Classify failed webhook workflow runs
  ([`e715f26`](https://github.com/gisce/github-agent-bridge/commit/e715f2644834916749b546d6f0edd7ccf0166d59))

### Features

- Enable guarded webhook canary ingestion
  ([`095baaa`](https://github.com/gisce/github-agent-bridge/commit/095baaa5482fa73cfc4fb39052414fcdeb99478f))


## v0.66.0 (2026-10-05)

### Features

- **policy**: Publish and validate JSON schema
  ([`6bc2619`](https://github.com/gisce/github-agent-bridge/commit/6bc26191a239f0b904c8ca25172da4be0cf2c54f))


## v0.65.0 (2026-10-05)

### Features

- **queue**: Persist per-attempt job runs
  ([`57abdaa`](https://github.com/gisce/github-agent-bridge/commit/57abdaa173473652be4d837f78c0e76c2933a794))


## v0.64.0 (2026-10-03)

### Bug Fixes

- Report stable webhook inventory totals
  ([`524f0e3`](https://github.com/gisce/github-agent-bridge/commit/524f0e336b9072e90cc372133b1abf166fb165f8))

### Features

- Add webhook coverage gate observability
  ([`7d7386e`](https://github.com/gisce/github-agent-bridge/commit/7d7386e9d4648b644e83e06683805579bf3151d1))

### Refactoring

- Share lazy scroll tables across dashboard
  ([`f94a2d6`](https://github.com/gisce/github-agent-bridge/commit/f94a2d6a12f9c9271f0c8f3206ff228a1c8b0c70))


## v0.63.1 (2026-10-03)

### Bug Fixes

- Make webhook monitoring operational
  ([`85ade3d`](https://github.com/gisce/github-agent-bridge/commit/85ade3d4ebe26cc951f07ac6913c10a718d602ba))


## v0.63.0 (2026-10-02)

### Features

- **dashboard**: Add webhook monitoring views
  ([`0367a3f`](https://github.com/gisce/github-agent-bridge/commit/0367a3fa73a07ca863ae95f16b6879f71985a474))

- **webhooks**: Expose monitoring data
  ([`a4be314`](https://github.com/gisce/github-agent-bridge/commit/a4be314862b57ac815cf387b1eefe9424f5164bc))

### Performance Improvements

- **webhooks**: Split dashboard monitoring queries
  ([`d13698e`](https://github.com/gisce/github-agent-bridge/commit/d13698ead46a81f65832f486a6c1c58cd19d9ab9))


## v0.62.1 (2026-10-02)

### Bug Fixes

- Compose model route overrides
  ([`83b3a28`](https://github.com/gisce/github-agent-bridge/commit/83b3a2848a43275e2ebb1b2eee89e4809ff155e2))


## v0.62.0 (2026-10-02)

### Bug Fixes

- Harden webhook owner configuration
  ([`b0a528b`](https://github.com/gisce/github-agent-bridge/commit/b0a528bacfe49a3e8f9e76bbb0889d9287bf9431))

### Features

- Add shadow GitHub webhook ingestion
  ([`5b64134`](https://github.com/gisce/github-agent-bridge/commit/5b64134a18fb106163a1416aefadffb4ed08db1f))

- Monitor webhook shadow ingestion
  ([`4bc0b43`](https://github.com/gisce/github-agent-bridge/commit/4bc0b43008b230a521efe567217780a319836646))


## v0.61.0 (2026-10-02)

### Features

- Add transport-independent event ingestion
  ([`b8b48ad`](https://github.com/gisce/github-agent-bridge/commit/b8b48adffbc84cf42cc987e8709acac08f080ed8))


## v0.60.11 (2026-10-01)

### Bug Fixes

- **deps**: Update dashboard dependencies
  ([`c297216`](https://github.com/gisce/github-agent-bridge/commit/c29721682ed8d249d8421dca713baa5a4e08f667))

### Chores

- **deps**: Bump @vitest/mocker and vitest in /dashboard
  ([#206](https://github.com/gisce/github-agent-bridge/pull/206),
  [`6f4395f`](https://github.com/gisce/github-agent-bridge/commit/6f4395f63a8e3d575973780f1eb8bebc22d975a9))

- **deps-dev**: Bump @babel/core from 7.29.0 to 7.29.7 in /dashboard
  ([#223](https://github.com/gisce/github-agent-bridge/pull/223),
  [`7f2956b`](https://github.com/gisce/github-agent-bridge/commit/7f2956bce384a588165d66f2b6b726c858607300))

- **deps-dev**: Bump baseline-browser-mapping in /dashboard
  ([#207](https://github.com/gisce/github-agent-bridge/pull/207),
  [`d84e313`](https://github.com/gisce/github-agent-bridge/commit/d84e313721404e186720cb72da85123377c62f15))

- **deps-dev**: Bump browserslist from 4.28.2 to 4.29.0 in /dashboard
  ([#204](https://github.com/gisce/github-agent-bridge/pull/204),
  [`ab2a630`](https://github.com/gisce/github-agent-bridge/commit/ab2a6306137d29194b5be8a10b69bd9ffac90f4f))

- **deps-dev**: Bump postcss from 8.5.15 to 8.5.28 in /dashboard
  ([#221](https://github.com/gisce/github-agent-bridge/pull/221),
  [`ef2b735`](https://github.com/gisce/github-agent-bridge/commit/ef2b73556c352975f0f60a27ce19757969ed2f59))

- **deps-dev**: Bump postcss-selector-parser in /dashboard
  ([#208](https://github.com/gisce/github-agent-bridge/pull/208),
  [`7049c62`](https://github.com/gisce/github-agent-bridge/commit/7049c62211115dcb41819765c85ffb3c21729d7e))


## v0.60.10 (2026-10-01)

### Bug Fixes

- Handle addressed approved reviews
  ([`893c3d0`](https://github.com/gisce/github-agent-bridge/commit/893c3d05ca832526998352fc90485fd6099faa63))

### Chores

- **deps**: Bump undici from 7.25.0 to 7.30.0 in /dashboard
  ([#220](https://github.com/gisce/github-agent-bridge/pull/220),
  [`104c92c`](https://github.com/gisce/github-agent-bridge/commit/104c92cd76f02a7bfd654183572411aab256cb9c))


## v0.60.9 (2026-09-30)

### Bug Fixes

- Learn from archived pull request reviews
  ([`bdfcfe8`](https://github.com/gisce/github-agent-bridge/commit/bdfcfe87006e20d46163768c81bd7c45938fc0f8))


## v0.60.8 (2026-09-29)

### Bug Fixes

- Coalesce equivalent running notifications
  ([`13b955e`](https://github.com/gisce/github-agent-bridge/commit/13b955ead13a0fa9f12ba8e816b4e77744dde84a))

- Handle missing autoupdate executable
  ([`8f18603`](https://github.com/gisce/github-agent-bridge/commit/8f1860316adc03bd5f4fb8b753ddf37f6989c00e))


## v0.60.7 (2026-09-26)

### Bug Fixes

- Isolate intent classifier from gateway
  ([`05c0651`](https://github.com/gisce/github-agent-bridge/commit/05c0651f2ba7427048158aeb9e02df9cdf74310d))

### Documentation

- Require OpenClaw concurrency headroom
  ([`59cabb7`](https://github.com/gisce/github-agent-bridge/commit/59cabb790a9c423699c3810462ccba2562720c8b))


## v0.60.6 (2026-09-23)

### Bug Fixes

- Quarantine poison GitHub notifications
  ([`5539bac`](https://github.com/gisce/github-agent-bridge/commit/5539bac5a5603c89f08dedcc7a08e96ef12568d6))

- Retry transient enqueue storage failures
  ([`b129f29`](https://github.com/gisce/github-agent-bridge/commit/b129f29df04879a2b6182c22e54ef6253a930b24))

### Chores

- Migrate repository references to gisce
  ([#210](https://github.com/gisce/github-agent-bridge/pull/210),
  [`9baccbd`](https://github.com/gisce/github-agent-bridge/commit/9baccbdf8c3ffa8e4c8869163e9b26280bcb345b))

### Testing

- Cover quarantine schema upgrades
  ([`1ddaa48`](https://github.com/gisce/github-agent-bridge/commit/1ddaa4895cfe57ec190c9e67cd4b7f16c375cc29))


## v0.60.5 (2026-09-22)

### Performance Improvements

- Index dashboard job ordering
  ([`76b4243`](https://github.com/gisce/github-agent-bridge/commit/76b42434424c6fd1fbaecd1209c83c3198d3c7f5))


## v0.60.4 (2026-09-14)

### Bug Fixes

- Fail executor on worker thread crash
  ([`0428ec4`](https://github.com/pilipilisbot/github-agent-bridge/commit/0428ec4cc121362f22c16f6bc45891cd1e2d1668))


## v0.60.3 (2026-09-01)

### Bug Fixes

- Close context-managed sqlite connections
  ([`9acdf0c`](https://github.com/pilipilisbot/github-agent-bridge/commit/9acdf0cc50950cda51d8de71bc7fb58d30b8ace7))


## v0.60.2 (2026-09-01)

### Bug Fixes

- Mark cancelled jobs as done
  ([`971677d`](https://github.com/pilipilisbot/github-agent-bridge/commit/971677d29a808e31bcecd77c26c57b57fbbc01fa))


## v0.60.1 (2026-08-15)

### Bug Fixes

- Center MCP owner selectors
  ([`ef2db7f`](https://github.com/pilipilisbot/github-agent-bridge/commit/ef2db7f64f90fe0e5fbf3fb6287dde07f2286424))

- Improve MCP user selector
  ([`f1f1c68`](https://github.com/pilipilisbot/github-agent-bridge/commit/f1f1c6868f5136f04852357fdce80cad7673598a))

- Include all job actors in MCP users
  ([`8c84041`](https://github.com/pilipilisbot/github-agent-bridge/commit/8c84041f05e3a77da2895394c21a9eb8e35eb894))


## v0.60.0 (2026-08-07)

### Features

- Link mcp tokens to known users
  ([`3ddc958`](https://github.com/pilipilisbot/github-agent-bridge/commit/3ddc9580ecfe5b4120bb6b9979c7b804c9a07a5b))


## v0.59.0 (2026-08-05)

### Bug Fixes

- Create mcp token owner index after migration
  ([`ff4a3a6`](https://github.com/pilipilisbot/github-agent-bridge/commit/ff4a3a68ab8fc17b3f68877e739d4cb7aefb4ce6))

### Features

- Manage MCP tokens per user
  ([`7db9123`](https://github.com/pilipilisbot/github-agent-bridge/commit/7db9123843acce0ead3013f21357d4ba60dab36c))


## v0.58.4 (2026-08-04)

### Bug Fixes

- Retry transient IMAP aborts
  ([`73002af`](https://github.com/pilipilisbot/github-agent-bridge/commit/73002af92807b61a3b5966fa267cf4d68e3e45a6))


## v0.58.3 (2026-08-04)

### Bug Fixes

- Cancel journal read before closing stream
  ([`31f9761`](https://github.com/pilipilisbot/github-agent-bridge/commit/31f97611123b4ea05a0fc5d0d2c49c7583de4816))

- Handle missing gh executable
  ([`ecc87a0`](https://github.com/pilipilisbot/github-agent-bridge/commit/ecc87a0607f7e443d157fa847966f24cb570e885))

- Harden sqlite queue path handling
  ([#19](https://github.com/pilipilisbot/github-agent-bridge/pull/19),
  [`d812ffc`](https://github.com/pilipilisbot/github-agent-bridge/commit/d812ffcabb3ef54b30b26b221fac2e3bd10fc48b))

- Initialize sqlite after state directory recovery
  ([#19](https://github.com/pilipilisbot/github-agent-bridge/pull/19),
  [`d812ffc`](https://github.com/pilipilisbot/github-agent-bridge/commit/d812ffcabb3ef54b30b26b221fac2e3bd10fc48b))

- Recover when sqlite parent directory disappears
  ([#19](https://github.com/pilipilisbot/github-agent-bridge/pull/19),
  [`d812ffc`](https://github.com/pilipilisbot/github-agent-bridge/commit/d812ffcabb3ef54b30b26b221fac2e3bd10fc48b))

- Tolerate runtime errors in release check
  ([`6573d20`](https://github.com/pilipilisbot/github-agent-bridge/commit/6573d20b18eb3d255a300cce70defcfc89faad5c))

### Documentation

- Add nginx dashboard restart page
  ([`4e3e36e`](https://github.com/pilipilisbot/github-agent-bridge/commit/4e3e36e5fcc183cf972c33457c392bcde7ef5536))

- Animate dashboard restart page
  ([`9a37582`](https://github.com/pilipilisbot/github-agent-bridge/commit/9a37582acfe4a63bf0ad26e5f4a790bd61aec08b))


## v0.58.2 (2026-08-03)

### Bug Fixes

- Stop dashboard sse streams on shutdown
  ([`3b6dcc0`](https://github.com/pilipilisbot/github-agent-bridge/commit/3b6dcc048fe1d02efd489183038484b63e9597ac))


## v0.58.1 (2026-07-31)

### Bug Fixes

- Handle cancellation finish race
  ([`99e3de7`](https://github.com/pilipilisbot/github-agent-bridge/commit/99e3de7a073c8e168eeb280d7ed164aee69be4e2))


## v0.58.0 (2026-07-30)

### Features

- Allow cancelling running jobs
  ([`0fb09a5`](https://github.com/pilipilisbot/github-agent-bridge/commit/0fb09a50979b061fa3cff324b77d0bca97a41012))


## v0.57.4 (2026-07-29)

### Bug Fixes

- Reconcile interrupted executor jobs safely
  ([`65da3c5`](https://github.com/pilipilisbot/github-agent-bridge/commit/65da3c5c0bfbee07239d6ab9aba8b19ce1ed0b56))

- Supervise complete job process trees
  ([`ed565e1`](https://github.com/pilipilisbot/github-agent-bridge/commit/ed565e150947e6c81eb03fc2d479cad9006d1576))


## v0.57.3 (2026-07-28)

### Bug Fixes

- **dashboard**: Show active filters when collapsed
  ([`da8c1a1`](https://github.com/pilipilisbot/github-agent-bridge/commit/da8c1a1359048501c71fe1d15d32a15c26a31693))


## v0.57.2 (2026-07-28)

### Bug Fixes

- Harden sqlite queue path handling
  ([`b0a2283`](https://github.com/pilipilisbot/github-agent-bridge/commit/b0a22832453d01131d35b1aa101234d11b9cca9c))

- Initialize sqlite after state directory recovery
  ([`4a192e8`](https://github.com/pilipilisbot/github-agent-bridge/commit/4a192e8a8437989d56441f372203cc333928f90e))


## v0.57.1 (2026-07-28)

### Bug Fixes

- Resolve assignment events to their assigner
  ([`516a053`](https://github.com/pilipilisbot/github-agent-bridge/commit/516a0539f7017b0a00fa31e0b427b7c2cded6a68))

### Documentation

- Explain intent-specific worker pools
  ([`4475616`](https://github.com/pilipilisbot/github-agent-bridge/commit/447561689a2039e27470f3d1ba49ae37e901610c))


## v0.57.0 (2026-07-24)

### Bug Fixes

- Distinguish failed partial results from blocked jobs
  ([`cd3b640`](https://github.com/pilipilisbot/github-agent-bridge/commit/cd3b6409b32391ab2e9051b1c848ad781f790e93))

- Isolate rescued review sessions
  ([`c336d08`](https://github.com/pilipilisbot/github-agent-bridge/commit/c336d082391d2b46ff53b0b79315d83dfb86e7a5))

- Keep failed dispatches blocked after follow-up
  ([`62dc485`](https://github.com/pilipilisbot/github-agent-bridge/commit/62dc485e393bc2848ee0f5635e68c3e15207b602))

- Pin model routes to explicit providers
  ([`aaa2c70`](https://github.com/pilipilisbot/github-agent-bridge/commit/aaa2c70916edbd3e754e5b675eb068db9bff915b))

- Record rescued review session attempts
  ([`f883a34`](https://github.com/pilipilisbot/github-agent-bridge/commit/f883a34930c2b8e2bafe31013f847e38ff865e91))

### Features

- Add resilient cost-aware model routing
  ([`1adec2a`](https://github.com/pilipilisbot/github-agent-bridge/commit/1adec2a61be90189c9ce816163583ecfe7f8f192))

- Let feedback learning fail closed on model routing
  ([`d28ef61`](https://github.com/pilipilisbot/github-agent-bridge/commit/d28ef61755514007c3f070ae2db6ca34c454f3b5))


## v0.56.0 (2026-07-17)

### Features

- Let workers claim jobs by intent
  ([`af43bd4`](https://github.com/pilipilisbot/github-agent-bridge/commit/af43bd47f5546ba192b7576be68ea7be2e75e2a5))


## v0.55.0 (2026-07-16)

### Bug Fixes

- Let users view all knowledge
  ([`52f89f6`](https://github.com/pilipilisbot/github-agent-bridge/commit/52f89f66eecba9f6cee4b95848aa80f19fa2291d))

### Features

- Allow users to manage owned knowledge
  ([`caf69e2`](https://github.com/pilipilisbot/github-agent-bridge/commit/caf69e23f22ec92401fee688100e1b63a98f1a11))


## v0.54.0 (2026-07-14)

### Features

- Improve desktop jobs table layout
  ([`e8b5068`](https://github.com/pilipilisbot/github-agent-bridge/commit/e8b5068e45c3af84eaab906037421a8d7341cd5e))


## v0.53.0 (2026-07-13)

### Bug Fixes

- Keep runtime usage on jobs dashboard
  ([`fd3f3b7`](https://github.com/pilipilisbot/github-agent-bridge/commit/fd3f3b70268dbc810cc7147d029397d08067a06c))

- Place runtime usage below monitor alerts
  ([`4769158`](https://github.com/pilipilisbot/github-agent-bridge/commit/47691589343303b59fae96888ad1996cc052af31))

### Features

- Stack runtime usage by work mode
  ([`bb1d61b`](https://github.com/pilipilisbot/github-agent-bridge/commit/bb1d61bc537d179b9d4eac41e4f3de8fae9bba3e))


## v0.52.0 (2026-07-13)

### Features

- Add dashboard action mode icons
  ([`7ad465e`](https://github.com/pilipilisbot/github-agent-bridge/commit/7ad465e710f537f207f98e709b7034ca722444c6))


## v0.51.0 (2026-07-03)

### Bug Fixes

- Enforce PR action modes from intent
  ([`c52e43e`](https://github.com/pilipilisbot/github-agent-bridge/commit/c52e43ee87e9d72dc74b5b1b1156a0e97a677200))

### Features

- Show PR action mode decisions in dashboard
  ([`fa002b1`](https://github.com/pilipilisbot/github-agent-bridge/commit/fa002b1c7773e46064e23b1203527739e903e8d7))


## v0.50.0 (2026-06-26)


## v0.49.0 (2026-06-26)

### Chores

- Clarify web push notification icon
  ([`d3c4db1`](https://github.com/pilipilisbot/github-agent-bridge/commit/d3c4db1685dfb1b2666b018ae9d743e070aea9f9))

### Features

- Allow configured web push notification icon
  ([`907fc8c`](https://github.com/pilipilisbot/github-agent-bridge/commit/907fc8c9d04d04e924e401aae5fb596f407bfd95))

- Derive web push icon from GitHub App
  ([`0acca0a`](https://github.com/pilipilisbot/github-agent-bridge/commit/0acca0aeeb2f9ad56b828508436f555614274624))

- Enrich web push notifications
  ([`4d6a76c`](https://github.com/pilipilisbot/github-agent-bridge/commit/4d6a76cde5fa23930833c6926483166dbf776f7a))

- Notify users when bridge jobs complete
  ([`1a4e6af`](https://github.com/pilipilisbot/github-agent-bridge/commit/1a4e6aff4d7750454e7ed7621b6f1859e6a081ae))

- Send bridge completion web pushes
  ([`b999a49`](https://github.com/pilipilisbot/github-agent-bridge/commit/b999a49bb26020fe650573bd16fda44230d87fc1))


## v0.48.1 (2026-06-25)

### Bug Fixes

- Classify intents from semantic main request
  ([`c2da9f2`](https://github.com/pilipilisbot/github-agent-bridge/commit/c2da9f26db604d1f2c361eb02a86b39e14285111))


## v0.48.0 (2026-06-24)

### Bug Fixes

- Clarify public MCP dashboard URLs
  ([`17a51eb`](https://github.com/pilipilisbot/github-agent-bridge/commit/17a51eb1e30e89744f4ca3678172e02831fbbab8))

- Remove local MCP fallback guidance
  ([`590a448`](https://github.com/pilipilisbot/github-agent-bridge/commit/590a448924787c42de605ff67c97eda70e8ea7a8))

### Features

- Expose MCP over HTTP
  ([`fc19100`](https://github.com/pilipilisbot/github-agent-bridge/commit/fc191008035cf9ecfebe96a480a75e08a3a38deb))


## v0.47.0 (2026-06-23)

### Bug Fixes

- Share public MCP dashboard URL
  ([`d3467e4`](https://github.com/pilipilisbot/github-agent-bridge/commit/d3467e4c016f7d9a67ce4a54a9cd0ee38b7e3330))

- Use MCP stdio message framing
  ([`99af205`](https://github.com/pilipilisbot/github-agent-bridge/commit/99af2056a58499e61c76bb82d0b4049d6a23f3b9))

### Documentation

- Mention MCP in main README
  ([`01ba7ce`](https://github.com/pilipilisbot/github-agent-bridge/commit/01ba7ce3f49bc1386876fa03848a67ecc93675f8))

### Features

- Add dashboard MCP token panel
  ([`3e84f06`](https://github.com/pilipilisbot/github-agent-bridge/commit/3e84f063e67dc40d3393019a02c054f31edafb50))

- Add MCP setup guide
  ([`b56f38a`](https://github.com/pilipilisbot/github-agent-bridge/commit/b56f38a81d6fc3ea9cc056c340cd16deaf71d2c0))

- Add read-only MCP knowledge server
  ([`6aa21a6`](https://github.com/pilipilisbot/github-agent-bridge/commit/6aa21a6713a0ed870bd6365ae3a492dac8b56f35))


## v0.46.1 (2026-06-23)

### Bug Fixes

- Render intent classifier prompt safely
  ([`1169c98`](https://github.com/pilipilisbot/github-agent-bridge/commit/1169c988b8a6d13055f528e01502d4256ae52929))


## v0.46.0 (2026-06-22)

### Bug Fixes

- Classify all human GitHub comment intents
  ([`9ac800d`](https://github.com/pilipilisbot/github-agent-bridge/commit/9ac800d9cba9acd87bbabb1cfb2d542d2c57a005))

- Classify issue creation requests as work
  ([`9fa2a4e`](https://github.com/pilipilisbot/github-agent-bridge/commit/9fa2a4efc44ae5bfd2cc8b98f9449887b1ccfd27))

- Isolate intent classifier sessions
  ([`18ef1fb`](https://github.com/pilipilisbot/github-agent-bridge/commit/18ef1fbd7f8b81686240fae21e47d87cf420dd8a))

### Documentation

- Document intent classifier policy
  ([`829158e`](https://github.com/pilipilisbot/github-agent-bridge/commit/829158ed91839d2a891b17ec80c74fe58271fcd7))

### Features

- Add optional LLM intent classifier
  ([`6addd08`](https://github.com/pilipilisbot/github-agent-bridge/commit/6addd08c97a5bf7e1b0a294b15ada83d5af54843))


## v0.45.1 (2026-06-19)

### Bug Fixes

- Make rule scope edits explicit
  ([`902a5fe`](https://github.com/pilipilisbot/github-agent-bridge/commit/902a5fed097b3eba205b22d436f62af8f814dbdd))


## v0.45.0 (2026-06-18)

### Documentation

- Add bridge operations skill
  ([`d05b146`](https://github.com/pilipilisbot/github-agent-bridge/commit/d05b1460a146bf6d1b6863ef1caea5d7b0709167))

### Features

- Add dashboard rule scope editing
  ([#136](https://github.com/pilipilisbot/github-agent-bridge/pull/136),
  [`06325df`](https://github.com/pilipilisbot/github-agent-bridge/commit/06325df73c21e1d0073caae33685d2757663e099))


## v0.44.2 (2026-06-17)

### Bug Fixes

- Avoid ambiguous review comment fallback
  ([`0bcd1bc`](https://github.com/pilipilisbot/github-agent-bridge/commit/0bcd1bc4ac424f42b6d1924fd8db6d067334101c))

- Resolve feedback review comments
  ([`befc1a1`](https://github.com/pilipilisbot/github-agent-bridge/commit/befc1a11a4dd76a523f7cc2f5d249e5564ef1c64))


## v0.44.1 (2026-06-17)

### Bug Fixes

- Avoid treating merged comments as sync events
  ([`4f8b94f`](https://github.com/pilipilisbot/github-agent-bridge/commit/4f8b94fc60946c18fe5e47ec80d3f6ee8e567875))


## v0.44.0 (2026-06-17)

### Features

- Render repository rules for external agents
  ([`9905ad1`](https://github.com/pilipilisbot/github-agent-bridge/commit/9905ad12e0d1fed1d6b1de2d5152f84461e03593))


## v0.43.0 (2026-06-15)

### Features

- Finish safe autoupdate migrations
  ([`be6bb7c`](https://github.com/pilipilisbot/github-agent-bridge/commit/be6bb7c78cad17f194fb3cc6b7d808b8b32f17d2))


## v0.42.2 (2026-06-12)

### Bug Fixes

- Preserve jobs list state from detail
  ([`5e7b39f`](https://github.com/pilipilisbot/github-agent-bridge/commit/5e7b39f584650441ce24a567d60f0553336d2125))


## v0.42.1 (2026-06-11)

### Bug Fixes

- **dashboard**: Remove model route from jobs list
  ([`92c5ea4`](https://github.com/pilipilisbot/github-agent-bridge/commit/92c5ea496b50397b300b122c2013e3fc32dbb59f))


## v0.42.0 (2026-06-11)

### Features

- Show job model routes in dashboard
  ([`b1422a5`](https://github.com/pilipilisbot/github-agent-bridge/commit/b1422a5eb453050ccd2f66f4057d0324453696f9))


## v0.41.0 (2026-06-10)

### Bug Fixes

- Gate dashboard autoupdate completion
  ([`ec268fa`](https://github.com/pilipilisbot/github-agent-bridge/commit/ec268fa7bf779e07ff2e8f43baadee19b037cbcd))

### Features

- Add dashboard autoupdate actions
  ([`78fb299`](https://github.com/pilipilisbot/github-agent-bridge/commit/78fb299c0054a1187f484f6f4b0c3384e32bddb3))


## v0.40.1 (2026-06-10)

### Bug Fixes

- Accept review and duplicate-skip followups
  ([`919b007`](https://github.com/pilipilisbot/github-agent-bridge/commit/919b0077b3cec117899dbbda7133a1ac2064b7dd))


## v0.40.0 (2026-06-09)

### Features

- Complete pending autoupdate reloads
  ([`734738b`](https://github.com/pilipilisbot/github-agent-bridge/commit/734738b11101cbb824f95d4358b9498bd02d9c8a))

- Retry pending autoupdate reloads
  ([`579e6a2`](https://github.com/pilipilisbot/github-agent-bridge/commit/579e6a2294e7ac8f28d08fa57f2a0f58acfdf86e))


## v0.39.0 (2026-06-09)

### Features

- Add optional sentry integration
  ([`8ed6bf4`](https://github.com/pilipilisbot/github-agent-bridge/commit/8ed6bf402c407faeb323beffe6d8b79e8165ef83))

### Testing

- Isolate sentry env injection
  ([`36faa18`](https://github.com/pilipilisbot/github-agent-bridge/commit/36faa1841fe3b4c7caaeb74050c5d8e1c64d61bf))


## v0.38.0 (2026-06-09)

### Features

- Show feedback proposal provenance
  ([`96d34ea`](https://github.com/pilipilisbot/github-agent-bridge/commit/96d34ea72741fe4b255e19044ab237a95959f1e0))


## v0.37.2 (2026-06-09)

### Bug Fixes

- Make job detail header sticky
  ([`252220a`](https://github.com/pilipilisbot/github-agent-bridge/commit/252220a2fa01c4116ac47701eebc321bd06ee5a7))

- Make mobile job loading explicit
  ([`21cec7e`](https://github.com/pilipilisbot/github-agent-bridge/commit/21cec7e3a689f473a29c787a1746095495c1a9d2))

- Move job detail github links to top
  ([`7a17156`](https://github.com/pilipilisbot/github-agent-bridge/commit/7a171563b96b19083a79fadd5574fa2004acce94))

- Retry failed feedback classifications
  ([`6e78168`](https://github.com/pilipilisbot/github-agent-bridge/commit/6e781684935ec32b118d643f683c61e6641d7ddc))


## v0.37.1 (2026-06-08)

### Bug Fixes

- Harden OpenClaw dispatch session recovery
  ([`3924f2a`](https://github.com/pilipilisbot/github-agent-bridge/commit/3924f2aefb9ee309e3e3b6ea89f546ff7708e9b8))

- Keep OpenClaw session keys stable
  ([`313ee6f`](https://github.com/pilipilisbot/github-agent-bridge/commit/313ee6f8253565c77b3b304d779c83a9f00f7e57))


## v0.37.0 (2026-06-08)

### Features

- Lazy load dashboard jobs
  ([`63cf6d4`](https://github.com/pilipilisbot/github-agent-bridge/commit/63cf6d4c7b82707ecded2ed209907493fae65e89))


## v0.36.0 (2026-06-06)

### Features

- Inline systemd journal tails
  ([`e47517a`](https://github.com/pilipilisbot/github-agent-bridge/commit/e47517aa470b10c789f9ce37bc23330841a01698))


## v0.35.0 (2026-06-06)

### Features

- Show systemd units in system dashboard
  ([`bc7818e`](https://github.com/pilipilisbot/github-agent-bridge/commit/bc7818efc997747d7fd545690883ad95a1173451))

### Refactoring

- Compact systemd dashboard design
  ([`47bcb3c`](https://github.com/pilipilisbot/github-agent-bridge/commit/47bcb3c7952b3acb47c8bc74007a72f207a4084f))


## v0.34.0 (2026-06-06)

### Documentation

- Add model route job detail screenshot
  ([`4bfd5e9`](https://github.com/pilipilisbot/github-agent-bridge/commit/4bfd5e9efab07dab0cb0b6a4cce9acdd74b9615d))

- Mention model routes in readme
  ([`2c9f44a`](https://github.com/pilipilisbot/github-agent-bridge/commit/2c9f44acd06a02a5e2b454328fb855c9ad1bc2fc))

### Features

- Add action-aware model routing
  ([`fb2cc5d`](https://github.com/pilipilisbot/github-agent-bridge/commit/fb2cc5dedce2091bb4443d1f21b0da7eed248fd7))


## v0.33.0 (2026-06-06)

### Bug Fixes

- **queue**: Preserve finished time on dismiss
  ([`ea87f69`](https://github.com/pilipilisbot/github-agent-bridge/commit/ea87f6988f980eb91774c800469420867ceeb440))

### Features

- Apply safe autoupdate plans
  ([`e783cb1`](https://github.com/pilipilisbot/github-agent-bridge/commit/e783cb1974523375394b45b21a9962fee4db7900))


## v0.32.3 (2026-06-06)

### Bug Fixes

- **monitor**: Add stable alert codes
  ([`f536bd0`](https://github.com/pilipilisbot/github-agent-bridge/commit/f536bd017b36c68ad4a4a5ebfed7d9ba0a516302))

- **monitor**: Auto-unlock no-child running jobs
  ([`752fcf8`](https://github.com/pilipilisbot/github-agent-bridge/commit/752fcf86758f42949d6288df38b3ea75dbee3a1c))


## v0.32.2 (2026-06-05)

### Bug Fixes

- Accept duplicate sync-after-merge no-op followups
  ([`e9b18e5`](https://github.com/pilipilisbot/github-agent-bridge/commit/e9b18e5ea3891de619d436e2419986b221b51f82))

- **dashboard**: Restore runtime usage to jobs page
  ([`61b8580`](https://github.com/pilipilisbot/github-agent-bridge/commit/61b85802ca9c5c2726b2306402102e77895b0224))


## v0.32.1 (2026-06-05)

### Bug Fixes

- **dashboard**: Render release changelog markdown
  ([`fb9c7a2`](https://github.com/pilipilisbot/github-agent-bridge/commit/fb9c7a2211530420b5da05bd084d589cdf090cc5))


## v0.32.0 (2026-06-05)

### Features

- Isolate OpenClaw sessions per work key
  ([`6199188`](https://github.com/pilipilisbot/github-agent-bridge/commit/61991884c7e4f2dfb74f5c4aacc74232af348560))


## v0.31.0 (2026-06-05)

### Features

- **dashboard**: Add icons to section tabs
  ([`b607680`](https://github.com/pilipilisbot/github-agent-bridge/commit/b607680bee5a647671d513f09fde42938489128c))

- **dashboard**: Add system tab
  ([`686b377`](https://github.com/pilipilisbot/github-agent-bridge/commit/686b3779a5c7a046e3144e2ed209886357a616b7))


## v0.30.1 (2026-06-05)

### Bug Fixes

- Sort dashboard jobs by status priority
  ([`c9479fa`](https://github.com/pilipilisbot/github-agent-bridge/commit/c9479fa020e5b4b6ef57a93c383e814d0288df64))


## v0.30.0 (2026-06-04)

### Chores

- Refresh dashboard autoupdate bundle
  ([`247f705`](https://github.com/pilipilisbot/github-agent-bridge/commit/247f7054a6d97c7714d3c032412d18221e18ad36))

### Features

- Add safe autoupdate planning
  ([`18fa4fb`](https://github.com/pilipilisbot/github-agent-bridge/commit/18fa4fbf0c9cb9fca34ad35751b52c61375f95d8))

- Add systemd autoupdate service plan
  ([`220d8e2`](https://github.com/pilipilisbot/github-agent-bridge/commit/220d8e2ea00060001102102fc84dcb2ab7ee703e))

- Surface admin autoupdate notice
  ([`d6d8e33`](https://github.com/pilipilisbot/github-agent-bridge/commit/d6d8e33f44c0900c1970b59573bf8b1a3d835654))


## v0.29.0 (2026-06-04)

### Bug Fixes

- Sort feedback rules newest first
  ([`2720ceb`](https://github.com/pilipilisbot/github-agent-bridge/commit/2720ceb2e6d64f2b0980f5aa87d61bfc0b0f3828))

### Features

- Show pending knowledge badge
  ([`872da5b`](https://github.com/pilipilisbot/github-agent-bridge/commit/872da5bc6b29dec4cc04844a542575596eb9f769))


## v0.28.0 (2026-06-04)

### Bug Fixes

- Sample all stale executor children
  ([`0d035e3`](https://github.com/pilipilisbot/github-agent-bridge/commit/0d035e30324a1dd1d66dc355bc7bf54222500448))

### Features

- Add clear button for job filters
  ([`bcdb77c`](https://github.com/pilipilisbot/github-agent-bridge/commit/bcdb77ce32042a177d5e61be713c4054277dd2b7))


## v0.27.0 (2026-06-04)

### Features

- Show feedback rule source context
  ([`e6ab80c`](https://github.com/pilipilisbot/github-agent-bridge/commit/e6ab80c8d4e50dca5e8d7b770294b22c4badaa8a))

- Show feedback source context
  ([`dc9a6d1`](https://github.com/pilipilisbot/github-agent-bridge/commit/dc9a6d1ba14bd799e99628c3a383e6477b904575))


## v0.26.1 (2026-06-04)

### Bug Fixes

- Remove duplicate knowledge dashboard link
  ([`55544e8`](https://github.com/pilipilisbot/github-agent-bridge/commit/55544e8eec3fed0cba39852c2e15b5f244be8d58))


## v0.26.0 (2026-06-04)

### Documentation

- Add dismiss job dashboard screenshots
  ([`e673316`](https://github.com/pilipilisbot/github-agent-bridge/commit/e67331653089828eae3f106bd6cf27ee18306000))

### Features

- Dismiss blocked dashboard jobs
  ([`e3f82ce`](https://github.com/pilipilisbot/github-agent-bridge/commit/e3f82ce1f3e3f911ad31e19a7dfc94b766162b34))


## v0.25.0 (2026-06-04)

### Features

- Focus knowledge dashboard records
  ([`7b751d1`](https://github.com/pilipilisbot/github-agent-bridge/commit/7b751d1e97aa76cf87f9787426dbb3a610c1bfab))


## v0.24.1 (2026-06-04)

### Bug Fixes

- Let dashboard admins sign in
  ([`6d0890f`](https://github.com/pilipilisbot/github-agent-bridge/commit/6d0890f9ea0e8fe594b0c2d79ec76885e891c24a))


## v0.24.0 (2026-06-04)

### Features

- Add knowledge dashboard management
  ([`f975e91`](https://github.com/pilipilisbot/github-agent-bridge/commit/f975e91e37295928be03a6cf496301868c39dec3))


## v0.23.1 (2026-06-04)

### Bug Fixes

- Route feedback learner through policy agent
  ([`77e978f`](https://github.com/pilipilisbot/github-agent-bridge/commit/77e978f375521850c7246c43bc1f50fdf4c0403e))


## v0.23.0 (2026-06-04)

### Documentation

- Install feedback learning timer
  ([`4331293`](https://github.com/pilipilisbot/github-agent-bridge/commit/433129341072d52a186f59a6ce657b0b2b97fb33))

### Features

- Add dashboard list retry action
  ([`d499ec0`](https://github.com/pilipilisbot/github-agent-bridge/commit/d499ec0a3f99cb26ed9449dea1ce6bd707f03b61))

- Add guarded dashboard job retry
  ([`4d3276a`](https://github.com/pilipilisbot/github-agent-bridge/commit/4d3276adb6561c20b66cb81f3aa2cb4bbd8ea895))


## v0.22.0 (2026-06-03)

### Features

- Derive coauthor trailer from trigger actor
  ([`d20a36b`](https://github.com/pilipilisbot/github-agent-bridge/commit/d20a36ba0f9dc2484eb9fa3731bbb44d4ae56d25))


## v0.21.1 (2026-06-03)

### Bug Fixes

- Format runtime usage in hours
  ([`f2ba093`](https://github.com/pilipilisbot/github-agent-bridge/commit/f2ba0933d38c97d09b2ef5e42244fc5465992f58))


## v0.21.0 (2026-06-03)

### Bug Fixes

- Place runtime usage below alerts
  ([`f1d621f`](https://github.com/pilipilisbot/github-agent-bridge/commit/f1d621f9d736f0beb45caaf57e1a5c0413d5d950))

- Render runtime usage as bars
  ([`4ab0797`](https://github.com/pilipilisbot/github-agent-bridge/commit/4ab079738b19ef7a22c8458f4f61389f855354d3))

### Features

- Add runtime usage chart
  ([`1bee39a`](https://github.com/pilipilisbot/github-agent-bridge/commit/1bee39acb20606a1cade7044cffb4e4288583358))


## v0.20.2 (2026-05-31)

### Bug Fixes

- Keep job header above status badges
  ([`abcc79d`](https://github.com/pilipilisbot/github-agent-bridge/commit/abcc79df862a10d8da7fb67e9e3bc26d6048c102))


## v0.20.1 (2026-05-29)

### Bug Fixes

- Keep dashboard session stream live
  ([`d2e034c`](https://github.com/pilipilisbot/github-agent-bridge/commit/d2e034c4b1b915541ecc7ff46d234293ecadc7a8))


## v0.20.0 (2026-05-28)

### Features

- Allow dashboard access by github team
  ([`50d5d3d`](https://github.com/pilipilisbot/github-agent-bridge/commit/50d5d3d652052f9cbd5741d7cdc25c0787e4f182))


## v0.19.2 (2026-05-27)

### Bug Fixes

- Accept github app bot trigger actors
  ([`7478871`](https://github.com/pilipilisbot/github-agent-bridge/commit/747887182f28ba64dacd86523a178c4844d4a060))

- Route dashboard login and use configured gh
  ([`ba393ca`](https://github.com/pilipilisbot/github-agent-bridge/commit/ba393caad9d90ace3fee580ba97606cdbda138c2))

### Testing

- Cover github app bot actor normalization
  ([`9a45ea2`](https://github.com/pilipilisbot/github-agent-bridge/commit/9a45ea2834e4598c15d55213b0fca1f9ecde3e75))


## v0.19.1 (2026-05-26)

### Bug Fixes

- Preserve default bot login policy
  ([`80dfee9`](https://github.com/pilipilisbot/github-agent-bridge/commit/80dfee9481dc8cdc011bc144ee50552ea3e21e43))

- Support forwarded github notifications
  ([`70f8e13`](https://github.com/pilipilisbot/github-agent-bridge/commit/70f8e13c4c28af9d5e9b4db3ed3925315bc53f4a))

- Treat approved reviews as non-actionable
  ([`e26c41b`](https://github.com/pilipilisbot/github-agent-bridge/commit/e26c41b78a0e7f3d0a3452b8d7e91cc56ab81bb2))


## v0.19.0 (2026-05-26)

### Documentation

- Add mobile version screenshot
  ([`f5cae8d`](https://github.com/pilipilisbot/github-agent-bridge/commit/f5cae8dbce8f3e4d2542202390acf442f96680c1))

### Features

- Show bridge version in dashboard
  ([`c2711d6`](https://github.com/pilipilisbot/github-agent-bridge/commit/c2711d63d1bab18f4df7a90600841da5f24439fa))


## v0.18.7 (2026-05-25)

### Bug Fixes

- Prioritize pull comment URLs over action runs
  ([`1e64e78`](https://github.com/pilipilisbot/github-agent-bridge/commit/1e64e78c77632063cc77d857183a0573a63caf5a))


## v0.18.6 (2026-05-25)

### Bug Fixes

- Support configurable IMAP mailboxes
  ([`6a5201f`](https://github.com/pilipilisbot/github-agent-bridge/commit/6a5201f4bfceefbb5dbb33430a61b1c32c209f7b))

### Testing

- Add dashboard frontend tests
  ([`d6c80b4`](https://github.com/pilipilisbot/github-agent-bridge/commit/d6c80b4a158590430382fab90fd40669d63e6686))


## v0.18.5 (2026-05-25)

### Bug Fixes

- Prompt agents to read repo instructions
  ([`81e6076`](https://github.com/pilipilisbot/github-agent-bridge/commit/81e6076928d66cba1e91778f10c9c97f73c576ed))


## v0.18.4 (2026-05-25)

### Bug Fixes

- Prevent filter row overlap
  ([`3ab1f4c`](https://github.com/pilipilisbot/github-agent-bridge/commit/3ab1f4cc3ceb87e6ac5fbb071ff532e152debf08))


## v0.18.3 (2026-05-25)

### Bug Fixes

- Check latest release in monitor
  ([`3da0665`](https://github.com/pilipilisbot/github-agent-bridge/commit/3da0665ad6f1e9448c26e90b26c534982127e229))

- Prefer GitHub context actor on enqueue
  ([`3552f21`](https://github.com/pilipilisbot/github-agent-bridge/commit/3552f21d6cdbec6f3d75dfd12e1471a3182af17d))

- Resolve trigger actors during enqueue
  ([`be15b2b`](https://github.com/pilipilisbot/github-agent-bridge/commit/be15b2b8276b8cfed2ab1c07b4105257b26a4ed0))

### Documentation

- Add release alert screenshot
  ([`d1986e3`](https://github.com/pilipilisbot/github-agent-bridge/commit/d1986e3be920284b77c2c2e0d411dcfaf10ce191))


## v0.18.2 (2026-05-25)

### Bug Fixes

- Stack process and alert panels
  ([`5eb8830`](https://github.com/pilipilisbot/github-agent-bridge/commit/5eb883081da56a04269ffe4e29cbe897d25c39f6))


## v0.18.1 (2026-05-25)


## v0.18.0 (2026-05-25)

### Bug Fixes

- Scope watchdog stale unlocks
  ([`566ceea`](https://github.com/pilipilisbot/github-agent-bridge/commit/566ceea1c6497f7b3dc82488348ee7c5e057e10f))

### Features

- Filter jobs by actor
  ([`4335c58`](https://github.com/pilipilisbot/github-agent-bridge/commit/4335c58a9832cbc630b8f8f3bd7b3c6549b9d6a4))


## v0.17.0 (2026-05-25)

### Features

- Track semantic job progress
  ([`46efaf6`](https://github.com/pilipilisbot/github-agent-bridge/commit/46efaf60c74ae8ddbbc1e94912aacecf3f74d090))


## v0.16.0 (2026-05-24)

### Bug Fixes

- Show trigger actor avatars
  ([`c537c16`](https://github.com/pilipilisbot/github-agent-bridge/commit/c537c16f83b7866a1a561e4250c33fb5da3dbc3a))

### Features

- Track job trigger actors
  ([`7515992`](https://github.com/pilipilisbot/github-agent-bridge/commit/75159926eef4370e4aef61a415b3cf0ad4a6638a))


## v0.15.0 (2026-05-24)

### Features

- Persist monitor observability
  ([`bd8fdf9`](https://github.com/pilipilisbot/github-agent-bridge/commit/bd8fdf967e198f30ce0913610bf4e85cc8327dc1))


## v0.14.7 (2026-05-24)

### Bug Fixes

- Improve dashboard indicators
  ([`d8627c3`](https://github.com/pilipilisbot/github-agent-bridge/commit/d8627c3c002d3980c0ee75abb160e47409ac1eea))


## v0.14.6 (2026-05-24)

### Bug Fixes

- Compact mobile job detail indicators
  ([`0407024`](https://github.com/pilipilisbot/github-agent-bridge/commit/0407024e1ef2dcf78ae46bb4729f6adce9cf0a50))

- Make job detail page responsive
  ([`9ddae1e`](https://github.com/pilipilisbot/github-agent-bridge/commit/9ddae1e39e2ad21a653083dc78dee989c2991272))


## v0.14.5 (2026-05-24)


## v0.14.4 (2026-05-24)

### Bug Fixes

- Simplify mobile dashboard header
  ([`26540a3`](https://github.com/pilipilisbot/github-agent-bridge/commit/26540a3e1c7ba30d0ae4c4d4e04ba0e63e9e17a6))


## v0.14.3 (2026-05-23)

### Bug Fixes

- Improve mobile dashboard job list
  ([`310240e`](https://github.com/pilipilisbot/github-agent-bridge/commit/310240e13f0da6134250ad2dc8be4e162ee8f95c))

### Documentation

- Add PR 19 dashboard screenshots
  ([`dd0b2b9`](https://github.com/pilipilisbot/github-agent-bridge/commit/dd0b2b9feebea00a7748cac8f35da3532168941a))


## v0.14.2 (2026-05-23)

### Bug Fixes

- Group noisy dashboard logs
  ([`a933b96`](https://github.com/pilipilisbot/github-agent-bridge/commit/a933b966d53fb18b317ca5ccfa8424625ddc1dcf))


## v0.14.1 (2026-05-23)

### Bug Fixes

- Open jobs on dedicated dashboard page
  ([`5f67237`](https://github.com/pilipilisbot/github-agent-bridge/commit/5f672377fcda34ac37f63e53725f848aeee1c8d7))


## v0.14.0 (2026-05-23)

### Bug Fixes

- Avoid stale bot follow-up skips
  ([`7039522`](https://github.com/pilipilisbot/github-agent-bridge/commit/70395222ffb275720c025356a03680275e96fe97))

- Collapse dashboard session logs
  ([`904999e`](https://github.com/pilipilisbot/github-agent-bridge/commit/904999eb345ec0e13c8fd5ebd2fde4507de9217a))

- Compact dashboard session log items
  ([`f1016d9`](https://github.com/pilipilisbot/github-agent-bridge/commit/f1016d9e27a12d3d181dea4741c32c2113ce5717))

- Expose job transcripts and tighten duplicate skips
  ([`9b50ece`](https://github.com/pilipilisbot/github-agent-bridge/commit/9b50ecec08c5e46b3fbcdaf2e2e1ce41f0325f29))

- Focus dashboard job routes
  ([`e281e87`](https://github.com/pilipilisbot/github-agent-bridge/commit/e281e873ad6a04f762444ed83c8fb6ca15c8d9bf))

- Hide dashboard profile timezone
  ([`2c047ce`](https://github.com/pilipilisbot/github-agent-bridge/commit/2c047ce4bdecfdca746e8993ac53431a9c498184))

- Localize dashboard timestamps
  ([`d0dde6e`](https://github.com/pilipilisbot/github-agent-bridge/commit/d0dde6e950604891a5964796eec91dafe9d5ff30))

- Make dashboard realtime stream reliable
  ([`f3bad4b`](https://github.com/pilipilisbot/github-agent-bridge/commit/f3bad4bd2b8143a17cd857690e5500377ffdab1f))

- Serve dashboard job deep links
  ([`3591732`](https://github.com/pilipilisbot/github-agent-bridge/commit/35917325f4665ddfb8726d2a5e4aeab8f629ec1b))

- Stream live OpenClaw session output
  ([`caa4323`](https://github.com/pilipilisbot/github-agent-bridge/commit/caa4323d73a8aa7daf25d9e1911fc65d6d4ea0da))

- Stream live OpenClaw trajectory entries
  ([`0b0b4d2`](https://github.com/pilipilisbot/github-agent-bridge/commit/0b0b4d253d7480582ac8dbf226ea2883c252499b))

- Stream live transcript over SSE
  ([`9c47082`](https://github.com/pilipilisbot/github-agent-bridge/commit/9c47082804607fad239e507d1240f0b2642abdb6))

- Stream partial OpenClaw output live
  ([`d0487b2`](https://github.com/pilipilisbot/github-agent-bridge/commit/d0487b262cbc1d69e78437101960f35cc734bcd2))

### Documentation

- Align dashboard transcript metadata
  ([`1e49829`](https://github.com/pilipilisbot/github-agent-bridge/commit/1e498298d452a72eecdc95ab529ef2901581e417))

### Features

- Add shareable dashboard job routes
  ([`a43e29a`](https://github.com/pilipilisbot/github-agent-bridge/commit/a43e29afdb9148baee264ef5a8ff1e5a92ae53f9))

- Stream dashboard agent activity
  ([`45cc3fc`](https://github.com/pilipilisbot/github-agent-bridge/commit/45cc3fc566cc0a51722bafecd4a385a694c593a3))


## v0.13.1 (2026-05-23)

### Bug Fixes

- Support workflow run failure notifications
  ([`593ac72`](https://github.com/pilipilisbot/github-agent-bridge/commit/593ac72a9d5ba921fd32da49584d4269b299e487))


## v0.13.0 (2026-05-23)

### Bug Fixes

- Show dashboard identity and chart loading
  ([`06bfde9`](https://github.com/pilipilisbot/github-agent-bridge/commit/06bfde94bf352e89d398ebd48e09aa054ba6eaf7))

### Features

- Improve dashboard mobile usability
  ([`b46fe2a`](https://github.com/pilipilisbot/github-agent-bridge/commit/b46fe2aa6f81d97f51bbdb52bfb14591a628aab9))


## v0.12.0 (2026-05-23)

### Features

- Correlate dashboard jobs with OpenClaw sessions
  ([`5737678`](https://github.com/pilipilisbot/github-agent-bridge/commit/5737678452f7b0ecbc585fe7e444ced4848f62c2))


## v0.11.0 (2026-05-22)

### Features

- Expose dashboard process activity
  ([`82aded0`](https://github.com/pilipilisbot/github-agent-bridge/commit/82aded0b4e8708d03d82c8862af05ea1e424b425))


## v0.10.0 (2026-05-22)

### Bug Fixes

- Limit dashboard oauth scope
  ([`d033b87`](https://github.com/pilipilisbot/github-agent-bridge/commit/d033b879670e1edf5417e9159954c9115c83613b))

### Documentation

- Document dashboard GitHub OAuth setup
  ([`3250192`](https://github.com/pilipilisbot/github-agent-bridge/commit/3250192ae71e89d6abef78b436aba56fa929391c))

### Features

- Add React dashboard UI
  ([`1bb4f9d`](https://github.com/pilipilisbot/github-agent-bridge/commit/1bb4f9d4c27abf152874a4ca3c11a7582c213060))


## v0.9.0 (2026-05-21)

### Features

- Add read-only backend service
  ([`a890cee`](https://github.com/pilipilisbot/github-agent-bridge/commit/a890ceef2b4cdc2732594e0dcd8604ee7f710cbf))

- Rework dashboard backend m1
  ([`68623de`](https://github.com/pilipilisbot/github-agent-bridge/commit/68623de85c6e17ffba04cf472fbcd8a9816adec9))

### Refactoring

- Share dashboard data queries
  ([`f3a46c3`](https://github.com/pilipilisbot/github-agent-bridge/commit/f3a46c3354cb416cc4ad8ae051509b06d6f5da75))


## v0.8.10 (2026-05-20)

### Bug Fixes

- Detect stalled jobs with proc activity
  ([`a7605f1`](https://github.com/pilipilisbot/github-agent-bridge/commit/a7605f1270e908a854a2434e9642392503e974b1))


## v0.8.9 (2026-05-20)

### Bug Fixes

- Watchdog stale running jobs
  ([`520b375`](https://github.com/pilipilisbot/github-agent-bridge/commit/520b3759255e1dd9fa2e25b5705c089b26e77014))


## v0.8.8 (2026-05-20)

### Bug Fixes

- Include running process details in monitor
  ([`885e3f9`](https://github.com/pilipilisbot/github-agent-bridge/commit/885e3f9f02ea778b92a12da3f8899dd5cb30f903))


## v0.8.7 (2026-05-20)

### Bug Fixes

- Auto-retry missing follow-up jobs
  ([`7918d31`](https://github.com/pilipilisbot/github-agent-bridge/commit/7918d31c43699a2b1dd13ce68a0117875aede6c8))


## v0.8.6 (2026-05-20)

### Bug Fixes

- Detect PR review follow-up comments
  ([`2989fcb`](https://github.com/pilipilisbot/github-agent-bridge/commit/2989fcbcded03803cb3f55e76064ff5a3d0bfd21))


## v0.8.5 (2026-05-19)

### Bug Fixes

- Block jobs without visible GitHub follow-up
  ([`e0315dd`](https://github.com/pilipilisbot/github-agent-bridge/commit/e0315ddd12ce7caa7c1cfe15b082f255f81ae418))


## v0.8.4 (2026-05-19)

### Bug Fixes

- Remove obsolete monitor alert script
  ([`78c6c8c`](https://github.com/pilipilisbot/github-agent-bridge/commit/78c6c8ce764f38e843c0b586e5720ac75328ab43))


## v0.8.3 (2026-05-19)

### Bug Fixes

- Make monitor alert wrapper self-contained
  ([`be4ccf1`](https://github.com/pilipilisbot/github-agent-bridge/commit/be4ccf1b932a1131e47741f3a63b42b4ec8a4dc8))


## v0.8.2 (2026-05-19)

### Bug Fixes

- Replace monitor alert shell wrapper
  ([`3883d47`](https://github.com/pilipilisbot/github-agent-bridge/commit/3883d47a62b96c659af9192280b52c99c1e3b2b1))


## v0.8.1 (2026-05-19)

### Bug Fixes

- Add bridge monitor alert command
  ([`ab52e4b`](https://github.com/pilipilisbot/github-agent-bridge/commit/ab52e4b7e0dbfe70fd202dafd8e38f3928112f05))


## v0.8.0 (2026-05-19)

### Features

- Add autoskills project skills
  ([`9ac6068`](https://github.com/pilipilisbot/github-agent-bridge/commit/9ac6068c1fd4216a374059cb70d2212ff93d1e5e))


## v0.7.8 (2026-05-19)

### Bug Fixes

- Handle github bridge event gaps
  ([`4373801`](https://github.com/pilipilisbot/github-agent-bridge/commit/4373801db9646805ee0b4298f53a20a5037b1915))

### Chores

- Remove obsolete reader script
  ([`68423d2`](https://github.com/pilipilisbot/github-agent-bridge/commit/68423d29c64f284a0fa41049a981b5648fc8d442))


## v0.7.7 (2026-05-17)

### Bug Fixes

- Avoid duplicate dispatch on retry
  ([`f028db2`](https://github.com/pilipilisbot/github-agent-bridge/commit/f028db22ffe33b4fa124a0ea69006104b971b2e4))


## v0.7.6 (2026-05-17)

### Bug Fixes

- Do not coalesce into running jobs
  ([`421ee9f`](https://github.com/pilipilisbot/github-agent-bridge/commit/421ee9ff935aa63a34d1d49030dfc538d6ecdd18))


## v0.7.5 (2026-05-17)

### Bug Fixes

- React to coalesced github notifications
  ([`45ebe3c`](https://github.com/pilipilisbot/github-agent-bridge/commit/45ebe3cab131530de4334cf47e341bd75dad5a24))


## v0.7.4 (2026-05-17)

### Bug Fixes

- Reject task requests in feedback learning
  ([`c036ba9`](https://github.com/pilipilisbot/github-agent-bridge/commit/c036ba9725af78cec09d0e17d3cbf3525488f39d))


## v0.7.3 (2026-05-17)

### Bug Fixes

- Inline feedback rules in github task prompts
  ([`a9f7bde`](https://github.com/pilipilisbot/github-agent-bridge/commit/a9f7bdee47739b2a8e338e4415401c9f3c019982))

### Documentation

- Explain feedback learning model selection
  ([`112ade8`](https://github.com/pilipilisbot/github-agent-bridge/commit/112ade8e1ac171865b6b139e8a4c83dc664d9bf3))

- Include feedback learning model in policy example
  ([`a5e19a3`](https://github.com/pilipilisbot/github-agent-bridge/commit/a5e19a3a92183bb117e7e46ae0e376691013a24d))


## v0.7.2 (2026-05-16)

### Bug Fixes

- Make prompt rules overrideable
  ([`5c79175`](https://github.com/pilipilisbot/github-agent-bridge/commit/5c7917570b609d7ac573d40705669ececf5a0f5f))


## v0.7.1 (2026-05-16)

### Bug Fixes

- Move feedback classifier prompt to resource
  ([`b698888`](https://github.com/pilipilisbot/github-agent-bridge/commit/b698888dc02c6ad2015826dbf52fc48e69b51c46))


## v0.7.0 (2026-05-16)

### Features

- Add autonomous feedback learning pass
  ([`8669357`](https://github.com/pilipilisbot/github-agent-bridge/commit/866935700bb5d744d1979a117a8645908107b725))


## v0.6.4 (2026-05-16)

### Bug Fixes

- Remove heuristic feedback synthesis
  ([`bb924f2`](https://github.com/pilipilisbot/github-agent-bridge/commit/bb924f2df9079dfe17e9e1f09c6c1e95f59153f5))


## v0.6.3 (2026-05-16)

### Bug Fixes

- Make feedback learning policy-driven
  ([`c73091a`](https://github.com/pilipilisbot/github-agent-bridge/commit/c73091a247289d26cbe31f99c6a53ebd122e3b98))


## v0.6.2 (2026-05-16)

### Bug Fixes

- Store feedback learning in bridge database
  ([`e3f65aa`](https://github.com/pilipilisbot/github-agent-bridge/commit/e3f65aa30bc7b2e7ee794bc440233c1df6a6f921))


## v0.6.1 (2026-05-16)

### Bug Fixes

- Make feedback learner path configurable
  ([`a45d9d5`](https://github.com/pilipilisbot/github-agent-bridge/commit/a45d9d5e11edda90d354a01eb0e7841b6b95becb))


## v0.6.0 (2026-05-16)

### Bug Fixes

- Allow bot-authored PR review followups to work
  ([`74b764f`](https://github.com/pilipilisbot/github-agent-bridge/commit/74b764f7ca3368c0a4617bbc4213ec31f7470529))

### Features

- Capture feedback learning events
  ([`8dbd055`](https://github.com/pilipilisbot/github-agent-bridge/commit/8dbd0556425f419068c9e5b496fee757ddd8e99c))


## v0.5.8 (2026-05-14)

### Bug Fixes

- Install systemd reader wrapper
  ([`563fb34`](https://github.com/pilipilisbot/github-agent-bridge/commit/563fb341a9f03ea0740e880e780e7d576c932fa3))

### Documentation

- Add bridge installation guide
  ([`5fb3e8a`](https://github.com/pilipilisbot/github-agent-bridge/commit/5fb3e8a784e7557406ed327cc3c5b234c6134641))


## v0.5.7 (2026-05-13)

### Bug Fixes

- Harden github prompts against injection
  ([`f0f4bce`](https://github.com/pilipilisbot/github-agent-bridge/commit/f0f4bce2bfcee2ff3d3aeda9b66a8f1c527b8a96))


## v0.5.6 (2026-05-13)

### Bug Fixes

- Require new value before github comments
  ([`fa3010e`](https://github.com/pilipilisbot/github-agent-bridge/commit/fa3010eb778f861d6d8573f8f5a1e679aa582a08))


## v0.5.5 (2026-05-13)

### Bug Fixes

- Skip non-actionable copilot reviews
  ([`214fb40`](https://github.com/pilipilisbot/github-agent-bridge/commit/214fb40c582a6352fcb04e77aa4034138c2c2e9d))


## v0.5.4 (2026-05-13)

### Bug Fixes

- Skip comments not addressed to bot
  ([`3e18d92`](https://github.com/pilipilisbot/github-agent-bridge/commit/3e18d920306e67c1cdafd28c0a6bbf9475efa8ac))


## v0.5.3 (2026-05-13)

### Bug Fixes

- Upgrade assigned PR comments to work allowed
  ([`d64580a`](https://github.com/pilipilisbot/github-agent-bridge/commit/d64580aeea38a768612ee5cb9da3e639978fdca4))


## v0.5.2 (2026-05-13)

### Bug Fixes

- Allow assigned PR work to mutate
  ([`30265ed`](https://github.com/pilipilisbot/github-agent-bridge/commit/30265ed6c238dd000919160316926045a16be240))


## v0.5.1 (2026-05-13)

### Bug Fixes

- Keep PR review followups read-only
  ([`a41458b`](https://github.com/pilipilisbot/github-agent-bridge/commit/a41458bf4ce01d43307db5a79fd7cd2d12d0931b))


## v0.5.0 (2026-05-13)

### Features

- Submit formal reviews for review requests
  ([`5c98b3c`](https://github.com/pilipilisbot/github-agent-bridge/commit/5c98b3c9ae4e58bb82c786c1ef2042169103ef85))


## v0.4.0 (2026-05-12)

### Features

- Dispatch post-merge workspace cleanup
  ([`f630f25`](https://github.com/pilipilisbot/github-agent-bridge/commit/f630f250b122ed7ba168efbe4f19610acec49b9f))


## v0.3.0 (2026-05-12)

### Documentation

- Clarify role and intent interaction
  ([`517edbb`](https://github.com/pilipilisbot/github-agent-bridge/commit/517edbb14ea6beaa9332c697aaedf90146c19ace))

- Improve documentation design
  ([`a7464af`](https://github.com/pilipilisbot/github-agent-bridge/commit/a7464aff3a62d5e74cf72bdae8ee6f76702fd124))

### Features

- Support policy prompt overrides
  ([`a61b9d5`](https://github.com/pilipilisbot/github-agent-bridge/commit/a61b9d55bb6fa76c7fce3fa51793d72f355d272e))


## v0.2.0 (2026-05-12)

### Chores

- Configure semantic releases
  ([`74f950c`](https://github.com/pilipilisbot/github-agent-bridge/commit/74f950c7c6581906613ddfb5cb65603edc9529d7))

### Features

- Add repository roles to policy
  ([`f17e417`](https://github.com/pilipilisbot/github-agent-bridge/commit/f17e417c230b0eafb0d938f7bb88ec6d0bcebb56))


## v0.1.0 (2026-05-12)
