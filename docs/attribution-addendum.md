# Historical AI attribution addendum

This forward record preserves the published history and documents discrepancies from the assessment's co-author rules. Incubyte has yet to confirm whether it accepts a forward addendum.

At the Issue #8 merge baseline, 142 commits were inspected. Literal credit lines give 127 with both tools, three with Codex only, six with ChatGPT only and six with neither. Git's trailer parser gives 115 with both tools, 15 with Codex only, six with ChatGPT only and six with neither. Compare raw messages with `git log --format=%B` and parsed trailers with `git log --format='%(trailers:key=Co-authored-by,valueonly)'`. A literal credit establishes recorded credit. Complete conversations are needed to verify additional involvement.

- Missing ChatGPT credit at `59f67af6f86c49524d28dc7146fd03c4f188b84d`. The [README disclosure](../README.md#my-ai-usage) establishes ChatGPT's initial scaffolding assistance.
- AI involvement remains unverified for `94dd9c8e4e69c08805a9b70d49a116c86a29db69`, `e0d7ee952e0ef1c4f4ed0ef369e710d3b5e43f1d`, `cb60f32c2a1d033a3602a0f79e340eae5473d612`, and merges `cceb5efc3f1edb96cfa6a71f0601361d6488a7e8` and `fd03a6d9650e5a42b9b038d6bb3f48664b865112`. The merge at `2a36f3a` has both credits.
- Baseline formatting counted 99 messages with two blank lines before the first credit and 37 with one. Issue #9's original candidate `5d309c1924d2db2e681b2d9157ff43b2d18507b1` also has one blank line and credits Codex. New commits use exactly two empty lines before the first trailer and contiguous trailer lines.

## Split blocks

Each raw message below credits ChatGPT and Codex. The blank line between credits leaves Codex as the only Git-parsed co-author. The commit messages and the [booking verification record](issue-6-verification.md) document the two contributors' credited work.

- `f605623853b2aca939bc49466bf5488c54bf0157`
- `8ea309c886b3955332bd1ba10c53e39686c51bf8`
- `a1e857e5b932ee2c13efa2902042a88d60fcc1a5`
- `e5893f6860af1a4975f17953b38f240c39be2382`
- `2c26644117af5dcca5f270903a581e4de1c189de`
- `389d0b3d687fbee1a9c41d3c3e4350d4e742ccdb`
- `f34f68cced2483192ff62271b63ae7cf33a3edd8`
- `ce2a9e44ea0b29638777492815e23392acc58076`
- `64e0023d8e28a75f09b360e37ce0132b0038bc19`
- `102740a4dc2fc604b32bfa0090ec83a29cae8ee1`
- `7ea2ffd4e8d3791e177661e609e20b3a5fe9b84d`
- `96c0fa316eea62628471468074b8e1d6ce3fd7c0`

## Baseline commits with one blank line

- `71919c16b30d959247d0c236eaddfc492abafd6f`
- `7c4f4ccf4db974206829d448203ba8df6ec0720d`
- `77c7779424dcc5e496ff5231de499d64abc5b23a`
- `ead3438282b3f6953500c745f4a0efa883050492`
- `88822b590c6eecb891aa72d33837b6a84dc52bd7`
- `2215e0ff70935a98ed44273a9e15247f5434e34a`
- `0d1a4e61d9c29224057dd4bac6afd9de9eabb274`
- `3f5592dd9b689a06e737b39980f4116fa62e35d3`
- `90d99a3ba78541fee5f2fd056b1a39101dcf344e`
- `6bd11207ea84c00f68bcdee8524f73cdbfcdbf6a`
- `9d66a5ddf5cdebc83ea3d2b8678ff353f350e0f3`
- `e96eec00c6e468700c5013a3692fd9e47b3f21e3`
- `8143864f4b20e98984168f0d2521b029ee6d2366`
- `08ccc61b758829c0465e4fb45867d8ab79192dc4`
- `688e7c5f12f6a7c1799d48bb76ec419dd9864469`
- `8a8189cbbf6de4ad4ca1b3f109efe6f9c2a48eaa`
- `3509b49b683d7ddfca17388c8d63910819959e94`
- `0ac4e60206d44d0a38238c43556a6ad99079f29e`
- `2422a5ab364e30e6d1787ce47ae26d5ee4f517e8`
- `da08a1c9bfbbdeb4fad01e3d09654fdaf036fd73`
- `8be6964a098885af7ed28c6e2edc67e129db8963`
- `f605623853b2aca939bc49466bf5488c54bf0157`
- `8ea309c886b3955332bd1ba10c53e39686c51bf8`
- `a1e857e5b932ee2c13efa2902042a88d60fcc1a5`
- `e5893f6860af1a4975f17953b38f240c39be2382`
- `2c26644117af5dcca5f270903a581e4de1c189de`
- `389d0b3d687fbee1a9c41d3c3e4350d4e742ccdb`
- `f34f68cced2483192ff62271b63ae7cf33a3edd8`
- `ce2a9e44ea0b29638777492815e23392acc58076`
- `64e0023d8e28a75f09b360e37ce0132b0038bc19`
- `102740a4dc2fc604b32bfa0090ec83a29cae8ee1`
- `7ea2ffd4e8d3791e177661e609e20b3a5fe9b84d`
- `96c0fa316eea62628471468074b8e1d6ce3fd7c0`
- `320d6ee49c2580c34e91f1ad563db09387b610ba`
- `5499d5738da0913ad47b2a576d0fd9f9910adf5f`
- `12387ca4038dd0473d8447dac84e13ac2c844adb`
- `85de5b7286cf2d049819cadded76c205f4146f41`

## Clarification for Incubyte

> Would you accept a forward attribution addendum that lists the affected commit hashes, correct AI credits, and supporting evidence, while preserving the published history?
