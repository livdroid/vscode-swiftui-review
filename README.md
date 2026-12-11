<p align="center">
  <img src="icon.png" alt="" width="80" height="80">
</p>

# SwiftUI Review

Review a Swift file for view composition, state ownership, identity, layout and accessibility. The review also examines Dynamic Type, spacing, color contrast and work that could be profiled in Instruments.

**[Download the latest VSIX](https://github.com/livdroid/vscode-swiftui-review/releases/latest/download/swiftui-codex.vsix)**

## Quick start

1. For GitHub Copilot, use VS Code 1.90+ with Copilot enabled and sign in to GitHub. For Codex or Claude Code, use VS Code 1.85+ and sign in to the corresponding CLI on the machine hosting the workspace.
2. Download the VSIX above. In VS Code, run **Extensions: Install from VSIX…** and select the downloaded file.
3. Open a trusted workspace. In the review view, use **Select review provider** to choose Codex, Claude Code or GitHub Copilot.

Open a Swift file and run **Review SwiftUI views in this file**. Click a finding to highlight its lines, **Ask a question** to discuss it or **Apply suggested fix** to edit the passage. The selected provider receives the current buffer, including unsaved edits. A successful edit marks its card **✓ Fix applied** and keeps the review open. Run a fresh review to reassess the code. Reports stay in memory until you quit VS Code.

Use **Select review model** in the review view toolbar to choose a model for the current provider. Codex and Claude also accept an exact model ID. Copilot lists models available to your VS Code account. Each provider remembers its selection for reviews, fixes and chat. Choose **Provider default** to reset a CLI or Copilot selection. The report displays the model used when the provider reports it.

Choose **Switch provider** inside an open chat or **Select review provider** in the review view. The next request uses the new provider. In a chat, it receives the finding and conversation so far. A reply already in progress finishes with its original provider unless you choose **Cancel reply**.

## Example review

Open [ReadingSettings.swift](examples/ReadingSettings.swift), a deliberately flawed 100-line view. In a SwiftUI app, present `ReadingSettings()`, expand a bookmark and add another one.

**A bookmark changes identity every time its ID is read.** The computed `id` returns a new `UUID()` on each access. SwiftUI can recreate rows and lose their expanded state. Store the ID once per bookmark.

![View identity finding linking the bookmark model to its use in ForEach.](docs/screenshots/identity.png)

<details>
<summary>A fixed row exceeds the proposed width</summary>

The summary row requests a 440-point frame inside a padded container. On a narrow window the row can extend beyond the visible content.

![Small-screen finding highlighting the fixed-width frame.](docs/screenshots/compact.png)

</details>

<details>
<summary>A small label has insufficient contrast</summary>

The Library label uses explicit gray sRGB text on white. The calculated ratio is 2.84:1 for 12-point text.

![The color contrast card shows the measured ratio and the affected SwiftUI label.](docs/screenshots/contrast.png)

</details>

## Token usage

Across three initial Codex reviews of the same 100-line example file, the mean was **16,275 tokens per review**. The CLI reported an average of 15,082 input tokens (including 8,363 cached) and 1,193 output tokens. These measurements cover the initial review only. Model, cache reuse and findings affect usage. Usage with Claude Code and GitHub Copilot has not been measured.

## Sources

- Paul Hudson’s SwiftUI Pro skill informed the checks for adaptive layouts, navigation and accessibility, including VoiceOver. [SwiftUI Pro](https://github.com/twostraws/swiftui-agent-skill)
- Antoine van der Lee’s SwiftUI Expert skill informed the checks for state ownership, stable list identity and view update performance. [SwiftUI Expert](https://github.com/AvdLee/SwiftUI-Agent-Skill)

## Development

To build the VSIX from source, run `npm run package` (Python 3 required). Press **F5** to launch the extension in a development window. Run `npm test` with Node.js 18+ to run its tests.

Every push to the `release` branch runs the tests and publishes the same VSIX to GitHub Releases and the VS Code Marketplace. The package uses the major and minor version from `package.json` and the workflow run number as its patch version. Marketplace Trusted Publishing authorizes `release.yml` for this repository under the `livdroid` publisher.
