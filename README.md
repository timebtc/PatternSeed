<h1 align="center">PatternSeed</h1>
<p align="center"><strong>The key to your wallet — in your memory.</strong></p>
<p align="center">
  <a href="https://github.com/timebtc/PatternSeed/raw/refs/heads/main/PatternSeed.html"><strong>Download HTML</strong></a> &nbsp; · &nbsp;
  <a href="https://timebtc.github.io/PatternSeed/PatternSeed.html">Try PatternSeed</a> &nbsp; · &nbsp;
  <a href="README.ru.md">Русский</a>
</p>

![PatternSeed grid with a blue key drawn on a 64 by 32 coordinate grid. The example uses 23 cells.](assets/cover-en.png)

PatternSeed turns a **master password**, a set of cells and a phrase length into an English BIP39 seed phrase. Repeating those inputs in a compatible copy of the app reproduces the same words. Everything runs in one HTML file, even when the device is offline.

[Quick start](#quick-start) · [Recovery](#recovery) · [Security](#security) · [File integrity](#file-integrity) · [Build and test](#build-and-test) · [Changes](CHANGELOG.md)

> [!IMPORTANT]
> Use only public test data in the online demo. The key on the cover is a public example. Never use it to protect funds. There has been no independent security audit of this build.

## Quick start

1. Download [PatternSeed.html](https://github.com/timebtc/PatternSeed/raw/refs/heads/main/PatternSeed.html), [verify the file](#file-integrity) and open it locally in a browser with JavaScript, Web Workers and WebAssembly. No installation or server is required.
2. Enter a master password and choose a phrase length. Selecting a cell starts the word map calculation. You can draw while it runs.
3. Draw on the grid, or open **Generate pattern**, choose a width and height, and press **Generate**. Generating again replaces the current selection.
4. Words stay hidden until you choose **Show words**. The app computes the final word automatically. **Download grid · PNG** becomes available once the map and pattern are complete.
5. Check recovery in a fresh session before relying on the result. **Reset** clears the pattern. **Clear session** also clears the master password and resets the phrase length to 12 words.

| Phrase length | Cells to select | Final word |
| --- | --- | --- |
| 12 words | 11 | Calculated |
| 18 words | 17 | Calculated |
| 24 words | 23 | Calculated |

The grid has **64 columns and 32 rows**. Darker lines mark blocks of 8 × 4 cells. The three red frames are visual guides. Drag from an empty cell to draw or from a selected cell to erase. On touch screens, switch between the pencil and the hand to draw or pan. Use the arrow keys and Enter or Space for keyboard input.

## Recovery

Keep the exact master password, **absolute positions** of all selected cells, phrase length and a verified copy of the HTML. A shape shifted by one cell can produce a different phrase. The app reads rows from top to bottom and cells from left to right, regardless of the order of your clicks.

Open a fresh copy, select the same length and reproduce the marked cells. The PNG is a visual reference for manual entry. It reveals the pattern, so keep it separate from the master password. **Generate** creates a fresh selection each time. It cannot retrieve your earlier drawing.

A valid BIP39 checksum does not confirm that you recovered the intended wallet. Verify the result against a previously known receiving address in a trusted, compatible wallet. A wallet's optional BIP39 passphrase and derivation settings are separate from the PatternSeed master password.

### The seed phrase trilemma

A recovery plan has to preserve your own access, protect the information from others and let a trusted person recover it if needed. You can store the pattern and master password separately. Keep clear instructions for locating each part, the phrase length and the compatible app. Test the plan before you need it.

## Algorithm

The master password determines the arrangement of 2,048 English BIP39 words. Selected cells provide all but the final word. The app completes the data with zero bits, derives the BIP39 checksum and checks the resulting phrase.

| Step | Implementation |
| --- | --- |
| Input | Unicode NFKD, then UTF-8. Case and leading or trailing spaces matter. |
| Word map key | Argon2id 1.3, 128 MiB, 15 passes, parallelism 1, 32-byte output |
| Map | SHA-256 counter stream and Fisher–Yates shuffle with rejection sampling |
| Optional random pattern | Web Crypto `getRandomValues` with distinct cells |
| Phrase | English BIP39, 12, 18 or 24 words |

The app includes an English **Technical details** section with the salt, exact bit layout and a public example. See the [format specification in Russian](docs/specification.md) and [test vectors for all three lengths](tests/generation.test.mjs).

## Security

- Choose an independently generated, unpredictable master password and pattern. The warnings for short or predictable inputs cannot measure the security of your choices. The word count alone says nothing about how unpredictable the inputs were.
- The downloaded app performs calculations on the device. It does not send the inputs to a server or write them to browser storage. A compromised device or browser extension can still read them.
- Clipboard history, screenshots, downloads and cloud sync may retain copies. Hiding words on screen and clearing the session cannot remove those copies or guarantee complete memory erasure.
- Keep an independently tested recovery plan. Do not rely on memory alone.

[Security notes and manual checks in Russian](docs/security.md) · [Report a security issue privately](SECURITY.md)

## File integrity

Compare the result with a trusted SHA-256 for the same version. The [change log](CHANGELOG.md) records the HTML digest. The [manifest](SHA256SUMS) covers the project files. A checksum distributed alongside a file cannot prove authorship.

| System | Check a downloaded HTML file |
| --- | --- |
| macOS | `shasum -a 256 PatternSeed.html` |
| Linux | `sha256sum PatternSeed.html` |
| Windows PowerShell | `Get-FileHash .\PatternSeed.html -Algorithm SHA256` |

In a complete checkout, use `shasum -a 256 -c SHA256SUMS` on macOS or `sha256sum -c SHA256SUMS` on Linux.

## Build and test

Only developers need Node.js. The version used for verification is in [.nvmrc](.nvmrc). No npm package installation is needed. From the project root, check the supplied files **before** rebuilding.

```sh
npm run verify
npm run build
npm test
```

`npm run check` compares both HTML files with a fresh in-memory build and validates the manifest. `npm run verify` runs this check followed by the tests. `npm run build` writes identical bytes to [PatternSeed.html](PatternSeed.html) for the existing public URLs and [dist/PatternSeed.html](dist/PatternSeed.html) for distribution. After reviewing intentional changes, run `npm run checksums` and repeat `npm run verify`. Never regenerate checksums to silence an unexplained mismatch.

| Directory | Contents |
| --- | --- |
| [src/crypto](src/crypto/) | Word list, key derivation, bundled libraries and WebAssembly |
| [src/generator](src/generator/) | Word permutation and optional random selection |
| [src/interface](src/interface/) | Grid, controls, translations, clipboard and PNG export |
| [src/recovery](src/recovery/) | Map state, cell order and phrase validation |
| [scripts](scripts/) · [tests](tests/) | Reproducible build, integrity checks and regression tests |

### Dependencies

The bundled libraries are `hash-wasm` 4.12.0, `@scure/bip39` 2.0.1, `@scure/base` 2.0.0 and `@noble/hashes` 2.0.1. The build reuses the [bundled components](src/crypto/vendor/) after checking their [pinned hashes](src/crypto/vendor.lock.json). It does not recompile the upstream libraries from source.

## FAQ

**Can I use it if the website disappears?** Yes. Save the verified HTML file and its checksum offline. The file contains the word list and all the code it needs.

**Does switching languages affect recovery?** No. **RU / EN** changes the interface and documentation. The words stay in English.

**Can I recover a lost master password through the project?** No. The app has no accounts, server-side copies or reset service.

## Feedback

For ordinary bugs and suggestions, [open an issue](https://github.com/timebtc/PatternSeed/issues) using public test data only. For confidential reports, follow [SECURITY.md](SECURITY.md).

## License

The original code and documentation are dedicated to the public domain under [CC0 1.0 Universal](LICENSE) to the extent permitted by law. [Third-party notices](src/crypto/vendor/NOTICES.txt) remain in effect.

**Idea and concept — [timebtc](https://github.com/timebtc).**
