# Local AI attribution history correction

The assessment requires exact AI co-author trailers, including two empty lines before the first trailer. A review identified missing ChatGPT credit for the initial scaffolding, 12 split blocks that hid a literal ChatGPT credit from Git's trailer parser, and incorrect blank-line formatting. The local rewrite adds the documented scaffolding credit and corrects the message formatting wherever needed.

The original backup bundle was verified in an empty repository and restored all 144 commits from 12 named refs. Its SHA-256 is `51e5a20e8a472b0f6c205d5ab6589b1bdb786323d198cbb31bba9346af6416e1`. The bundle and original refs are private recovery artifacts outside this checkout. The [full mapping](attribution-commit-map.csv) includes tree IDs, message changes and Git-parsed credits. Every mapped commit preserves its tree, author and committer metadata, and ordered parents. Verified three merge commits and all 144 reachable commits before and after the rewrite. The documentation update follows the rewritten tip as a new commit.

Of the 144 original commits, 39 messages were changed. The Issue #8 baseline's original literal attribution counts were 127 both, three Codex only, six ChatGPT only and six neither. Git originally parsed 115 both, 15 Codex only, six ChatGPT only and six neither. Across all 144 corrected historical commits, Git parses 127 with both tools, five with Codex only, seven with ChatGPT only and five with neither. The 12 split blocks and the 37 baseline messages with one blank line are recorded below. The original Issue #9 release commit `5d309c1924d2db2e681b2d9157ff43b2d18507b1` also had one blank line and was corrected.

The initial scaffolding commit `59f67af6f86c49524d28dc7146fd03c4f188b84d` now maps to `f235be3773780d4e805e23a7ff114ff62dee0111` with ChatGPT credited. The original Issue #1 verification and README disclose the assistance.

A signature on a commit whose signed bytes change cannot remain valid. The original bundle retains the original signed objects. This correction removed the stale signature from: `e0d7ee952e0ef1c4f4ed0ef369e710d3b5e43f1d`, `cb60f32c2a1d033a3602a0f79e340eae5473d612`. Any signature on an unchanged commit remains intact.

## Unresolved involvement

Varun reported being unsure about these five commits. No tool credit was inferred for them.

| Original | Corrected | Evidence and open question |
| --- | --- | --- |
| `94dd9c8e4e69c08805a9b70d49a116c86a29db69` | `94dd9c8e4e69c08805a9b70d49a116c86a29db69` | Initial repository and README. The README credits ChatGPT for initialization and planning generally. Earlier reviews and Varun could not confirm the involvement in this commit. |
| `e0d7ee952e0ef1c4f4ed0ef369e710d3b5e43f1d` | `1664dc8cdb5f30111eeafdbfe6e02d5fd38eb64f` | README AI usage edit. Its diff and signed author record establish the edit, without establishing tool involvement. |
| `cb60f32c2a1d033a3602a0f79e340eae5473d612` | `ccd52196a06eb7c34b54ea4037eb91496cddb212` | README CI verification update. Its diff links historical CI, without establishing tool involvement. |
| `cceb5efc3f1edb96cfa6a71f0601361d6488a7e8` | `fde31516efc0832d6ac8487e09f13b56bc58068a` | Early merge of main. AI assistance performing or resolving the merge is unverified. |
| `fd03a6d9650e5a42b9b038d6bb3f48664b865112` | `99e039bf802f6fbddf2b8237bcba3fac7d2d7811` | Issue #8 merge. AI attribution on the merged implementation does not establish AI assistance with the merge itself. |

## Split blocks

- `f605623853b2aca939bc49466bf5488c54bf0157` → `492e113dbb2b66f0b1b0be13475b24f54c0e2a79`
- `8ea309c886b3955332bd1ba10c53e39686c51bf8` → `11724a2067489c094587bd221a071849349012b4`
- `a1e857e5b932ee2c13efa2902042a88d60fcc1a5` → `5ad2d4840e3532b8dac5ca6985db91b3e9a96833`
- `e5893f6860af1a4975f17953b38f240c39be2382` → `8f9b8d272887c8952c12c11268505f1115575e2b`
- `2c26644117af5dcca5f270903a581e4de1c189de` → `90fb24ac1ddf5f601276c2a0e0e24e6d9b3756da`
- `389d0b3d687fbee1a9c41d3c3e4350d4e742ccdb` → `0b7db88d5c31eda19050bb40bbc35b7cf17a308c`
- `f34f68cced2483192ff62271b63ae7cf33a3edd8` → `f7ba98799ea05da6492e7ebeb3865a54dd9c0fe3`
- `ce2a9e44ea0b29638777492815e23392acc58076` → `7dadc7810a2b54a5c2f175a73bbd8e8fc650940e`
- `64e0023d8e28a75f09b360e37ce0132b0038bc19` → `f29feb7d6ab2b66c35230860cc55a2bc27b73f8f`
- `102740a4dc2fc604b32bfa0090ec83a29cae8ee1` → `479d8383c50a618b35bbbafc043edac1b9cda6fc`
- `7ea2ffd4e8d3791e177661e609e20b3a5fe9b84d` → `71258ad8b8ae039997a6047e1ffd9fadcf172a90`
- `96c0fa316eea62628471468074b8e1d6ce3fd7c0` → `9058071cbb43192be2f120d3010ffe1d58c449a2`

## Baseline commits with one blank line

- `71919c16b30d959247d0c236eaddfc492abafd6f` → `7b7414c7b9c53774e21bd524d9c35f765845c2bd`
- `7c4f4ccf4db974206829d448203ba8df6ec0720d` → `3cb5469817f5123faa9f30226aa7342c26df5be7`
- `77c7779424dcc5e496ff5231de499d64abc5b23a` → `42f062e1844f90be081baf6ad811e14f1446bbd8`
- `ead3438282b3f6953500c745f4a0efa883050492` → `36f09d38e1eb0976c8213b5fa765f52912f8a40c`
- `88822b590c6eecb891aa72d33837b6a84dc52bd7` → `d28a75538ea3b64fb2b58a6d12da9a7977cf34ec`
- `2215e0ff70935a98ed44273a9e15247f5434e34a` → `3568748cc7e83b9093cfc3a78cb40b89fdb9f080`
- `0d1a4e61d9c29224057dd4bac6afd9de9eabb274` → `a2b953de7dadb3adeceecce0b67dcd9830c519a8`
- `3f5592dd9b689a06e737b39980f4116fa62e35d3` → `2466fca3dd53cc644441b3574dcd50046184e70a`
- `90d99a3ba78541fee5f2fd056b1a39101dcf344e` → `65eab5a8a058f6cb4298362bf990493d2366b983`
- `6bd11207ea84c00f68bcdee8524f73cdbfcdbf6a` → `d58d92326aded4f972791cdb3554d2979e91506f`
- `9d66a5ddf5cdebc83ea3d2b8678ff353f350e0f3` → `509092310fd739241c029bdf0e0f9949ee540651`
- `e96eec00c6e468700c5013a3692fd9e47b3f21e3` → `1c999eef05f7294165c9fbb2e755a9a734838e0e`
- `8143864f4b20e98984168f0d2521b029ee6d2366` → `2df688329a586a30d96cc6ed80a7f7e9e15eca2d`
- `08ccc61b758829c0465e4fb45867d8ab79192dc4` → `75f9cfca2351253896e361957bb677d3b1e87850`
- `688e7c5f12f6a7c1799d48bb76ec419dd9864469` → `72c8875cc3b9d281c54f604a840b110c5fe1154f`
- `8a8189cbbf6de4ad4ca1b3f109efe6f9c2a48eaa` → `b6ae40619fc46057f40fbd4de3dc9c78f33a95c2`
- `3509b49b683d7ddfca17388c8d63910819959e94` → `b1c21e331204bca604c232297060e41a932e289b`
- `0ac4e60206d44d0a38238c43556a6ad99079f29e` → `18b352f56c7ef7a354ad78ef74d61c7fe53019b3`
- `2422a5ab364e30e6d1787ce47ae26d5ee4f517e8` → `ee85162b4446ab712d88238a3ccf4e6976428a16`
- `da08a1c9bfbbdeb4fad01e3d09654fdaf036fd73` → `2dee3ea31552fe32405a693f04e9e7055196fcb7`
- `8be6964a098885af7ed28c6e2edc67e129db8963` → `4a39a9284cb57bc14ee49bebf65ff0a076189a6e`
- `f605623853b2aca939bc49466bf5488c54bf0157` → `492e113dbb2b66f0b1b0be13475b24f54c0e2a79`
- `8ea309c886b3955332bd1ba10c53e39686c51bf8` → `11724a2067489c094587bd221a071849349012b4`
- `a1e857e5b932ee2c13efa2902042a88d60fcc1a5` → `5ad2d4840e3532b8dac5ca6985db91b3e9a96833`
- `e5893f6860af1a4975f17953b38f240c39be2382` → `8f9b8d272887c8952c12c11268505f1115575e2b`
- `2c26644117af5dcca5f270903a581e4de1c189de` → `90fb24ac1ddf5f601276c2a0e0e24e6d9b3756da`
- `389d0b3d687fbee1a9c41d3c3e4350d4e742ccdb` → `0b7db88d5c31eda19050bb40bbc35b7cf17a308c`
- `f34f68cced2483192ff62271b63ae7cf33a3edd8` → `f7ba98799ea05da6492e7ebeb3865a54dd9c0fe3`
- `ce2a9e44ea0b29638777492815e23392acc58076` → `7dadc7810a2b54a5c2f175a73bbd8e8fc650940e`
- `64e0023d8e28a75f09b360e37ce0132b0038bc19` → `f29feb7d6ab2b66c35230860cc55a2bc27b73f8f`
- `102740a4dc2fc604b32bfa0090ec83a29cae8ee1` → `479d8383c50a618b35bbbafc043edac1b9cda6fc`
- `7ea2ffd4e8d3791e177661e609e20b3a5fe9b84d` → `71258ad8b8ae039997a6047e1ffd9fadcf172a90`
- `96c0fa316eea62628471468074b8e1d6ce3fd7c0` → `9058071cbb43192be2f120d3010ffe1d58c449a2`
- `320d6ee49c2580c34e91f1ad563db09387b610ba` → `4f0cbe18ab775188f9a2f057c0f7b78f98776bb0`
- `5499d5738da0913ad47b2a576d0fd9f9910adf5f` → `3302d359801b6d8b1c2f71732afbf2614c3a2cca`
- `12387ca4038dd0473d8447dac84e13ac2c844adb` → `48879b6fb43026121640358abf88f3c46ab9140b`
- `85de5b7286cf2d049819cadded76c205f4146f41` → `ca37300d633e1b50d08deecef9ae7332e17cd75a`

The [publication and recovery guide](history-publication.md) identifies the required safeguards. The historical CI links in the [verification record](final-verification.md) still point to the original runs.
