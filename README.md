# SwiftUI view review for VS Code

Open a Swift file and run **SwiftUI avec Codex: Analyser les vues SwiftUI du fichier** from the command palette, the editor context menu or the Explorer view. Review a view or modifier directly from the editor, including unsaved changes.

| Area | What the review looks for |
| --- | --- |
| State and composition | Ownership of local and injected state, observation scope, bindings, view identity and stable identifiers in changing collections |
| Navigation and lifecycle | Route and sheet ownership, task cancellation, actor isolation and unexpected repeated work |
| Performance and animation | Expensive work inside `body`, unnecessary invalidations, eager collections and broad animation scope. Performance hypotheses include an interaction and a measurement to check in Instruments. |
| Adaptive layout | Fixed frames or stack constraints that can clip content on a narrow phone, in a short landscape window, in Split View or at accessibility Dynamic Type sizes |
| Spacing and contrast | Comparable padding, stack spacing, list insets and explicit sRGB colors. The extension calculates contrast locally. Unresolved assets, materials and dynamic colors are flagged for verification. |
| Accessibility and Swift idioms | VoiceOver, Reduce Motion, long translations, right-to-left layouts, and API availability relative to the project’s supported systems |

Expand a category and select a card’s line number to highlight the affected Swift code. **Appliquer avec Codex** requests an undoable change limited to a concrete finding’s range. A card marked ≈ suggests profiling in Instruments. A question mark explains missing context, including details that live in another source file or asset catalog.

The review criteria draw on Paul Hudson’s guidance on resizable layouts, navigation and accessibility, and Antoine van der Lee’s guidance on state ownership, identity and performance. [Paul Hudson’s SwiftUI Pro skill](https://github.com/twostraws/SwiftUI-Agent-Skill) · [Antoine van der Lee’s SwiftUI Expert skill](https://github.com/AvdLee/SwiftUI-Agent-Skill)

## Installation and development

1. Install VS Code 1.85 or newer on the desktop and use a trusted workspace. Install Codex CLI on the machine hosting the workspace, then authenticate with `codex login`.
2. From this repository, run `npm run package` (Python 3 required). In VS Code, choose **Extensions: Install from VSIX…** and select the generated `swiftui-codex-0.1.0.vsix`.
3. If VS Code cannot find Codex, set `swiftUiCodex.executable` to its absolute path. On Windows, point it to `codex.exe` if your launcher is a batch file.

Press **F5** in this repository to start an Extension Development Host. Run `npm test` with Node.js 18 or newer to execute the test suite.

## Review session

The interface and review answers are in French. **Poser une question** opens a chat about the selected finding and keeps follow-up questions in context until you close the chat tab. The last report for each file stays in memory across tab closures and window reloads. Quitting VS Code clears the reports.

Codex CLI receives the source being reviewed and uses your signed-in account. The extension requests structured output in an ephemeral, read-only CLI session. It sets neither a model nor a reasoning effort and invokes the CLI with `--ignore-user-config`. The CLI version determines its defaults.
