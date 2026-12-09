# SwiftUI view review for VS Code

Open a Swift file and run **SwiftUI Review: Review SwiftUI views in this file** from the command palette, the editor context menu or the Explorer view. Review a view or modifier directly from the editor, including unsaved changes.

| Area | What the review looks for |
| --- | --- |
| State and composition | Ownership of local and injected state, observation scope, bindings, view identity and stable identifiers in changing collections |
| Navigation and lifecycle | Route and sheet ownership, task cancellation, actor isolation and unexpected repeated work |
| Performance and animation | Expensive work inside `body`, unnecessary invalidations, eager collections and broad animation scope. Performance hypotheses include an interaction and a measurement to check in Instruments. |
| Adaptive layout | Fixed frames or stack constraints that can clip content on a narrow phone, in a short landscape window, in Split View or at accessibility Dynamic Type sizes |
| Spacing and contrast | Comparable padding, stack spacing, list insets and explicit sRGB colors. The extension calculates contrast locally. Unresolved assets, materials and dynamic colors are flagged for verification. |
| Accessibility and Swift idioms | VoiceOver, Reduce Motion, long translations, right-to-left layouts, and API availability relative to the project’s supported systems |

Expand a category and select a card’s line number to highlight the affected Swift code. **Apply suggested fix** requests an undoable change limited to a concrete finding’s range. A card marked ≈ suggests profiling in Instruments. A question mark explains missing context, including details that live in another source file or asset catalog.

The review criteria draw on Paul Hudson’s guidance on resizable layouts, navigation and accessibility, and Antoine van der Lee’s guidance on state ownership, identity and performance. [Paul Hudson’s SwiftUI Pro skill](https://github.com/twostraws/SwiftUI-Agent-Skill) · [Antoine van der Lee’s SwiftUI Expert skill](https://github.com/AvdLee/SwiftUI-Agent-Skill)

## Installation and development

1. Install VS Code 1.85 or newer on the desktop and use a trusted workspace. Install and sign in to Codex CLI or Claude Code on the machine hosting the workspace.
2. From this repository, run `npm run package` (Python 3 required). In VS Code, choose **Extensions: Install from VSIX…** and select the generated `swiftui-codex-0.3.0.vsix`.
3. If VS Code cannot find Codex, set `swiftUiCodex.executable` to its absolute path. On Windows, point it to `codex.exe` if your launcher is a batch file.

Press **F5** in this repository to start an Extension Development Host. Run `npm test` with Node.js 18 or newer to execute the test suite.

## Review session

The interface and review answers are in English. **Ask a question** opens a chat with the selected provider about the selected finding and keeps follow-up questions in context until you close the chat tab. The last report for each file stays in memory across tab closures and window reloads. Quitting VS Code clears the reports.

Use **Select review provider** in the view toolbar or command palette to choose **Codex** (default) or **Claude Code** for this extension. You can also change `swiftUiCodex.provider` in Settings. Set `swiftUiCodex.claudeExecutable` if Claude Code is outside PATH. Start `claude` in a terminal and use `/login` if prompted.

The selected CLI receives the review source. Requests run in a temporary directory with structured output. Codex uses a read-only sandbox and Claude Code runs with built-in tools, hooks and session persistence disabled. The extension applies proposed edits through VS Code. Existing reports retain their original provider and model when the selection changes. The model line displays the identifier or identifiers reported by the CLI. If the CLI omits the model, the panel says so. Each new chat uses the selected provider throughout its conversation. [Claude Code CLI reference](https://code.claude.com/docs/en/cli-reference)
