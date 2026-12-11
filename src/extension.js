const { prepareReviewEdit } = require('./review-edit')
const { configuredProvider, registerProviderPicker } = require('./provider')
const vscode = require('vscode')
const { createChats } = require('./chat')
const { sessionCache } = require('./session')
const path = require('node:path')
const { createHash, randomUUID } = require('node:crypto')
const { renderPanel } = require('./panel')
const { principles } = require('./analysis')
const { analyze, correct } = require('./codex')

function fingerprint(text) {
  return createHash('sha256').update(text, 'utf16le').digest('hex')
}

function activate(context) {
  const { window, workspace, commands } = vscode
  context.subscriptions.push(registerProviderPicker(vscode, 'swiftUiCodex'))
  const openChat = createChats(vscode, context, 'swiftUiCodex')
  const cache = sessionCache(context)
  function cacheWarning(error) {
    window.showWarningMessage('Session cache unavailable. ' + error.message)
  }
  const states = new Map()
  const sessionReports = new Map()
  const restoring = new WeakSet()
  let view
  let lastRender
  const highlight = window.createTextEditorDecorationType({
    isWholeLine: true,
    backgroundColor: new vscode.ThemeColor('editor.findMatchHighlightBackground'),
    overviewRulerColor: new vscode.ThemeColor('editorError.foreground'),
    overviewRulerLane: vscode.OverviewRulerLane.Right
  })

  function activeDocument() {
    return window.activeTextEditor?.document
  }

  const provider = {
    resolveWebviewView(resolved) {
      view = resolved
      lastRender = undefined
      view.webview.options = { enableScripts: true, localResourceRoots: [] }
      const listener = view.webview.onDidReceiveMessage(message => {
        if (message?.action === 'selectModel') return commands.executeCommand('swiftUiCodex.selectModel')
        if (message?.action === 'chat') return actOnPassage(message)
        if (message?.action === 'analyze') return run()
        if (message?.action === 'reveal' || message?.action === 'apply') return actOnPassage(message)
      })
      view.onDidDispose(() => {
        listener.dispose()
        if (view === resolved) view = undefined
      })
      refresh()
    }
  }

  function stateFor(doc) {
    if (!doc || doc.isClosed) return
    const current = states.get(doc)
    if (current) return current
    const saved = sessionReports.get(doc.uri.toString())
    if (!saved) {
      if (!restoring.has(doc)) {
        restoring.add(doc)
        cache('get', doc.uri.toString()).then(entry => {
          if (!entry || doc.isClosed || states.has(doc)) return
          sessionReports.set(doc.uri.toString(), entry)
          if (doc === activeDocument()) refresh()
        }).catch(cacheWarning)
      }
      return
    }
    const matches = saved.language === doc.languageId && saved.digest === fingerprint(doc.getText())
    const restored = matches
      ? { report: saved.report, token: randomUUID(), version: doc.version }
      : { message: 'The file has changed since its last review. Run the review again.' }
    states.set(doc, restored)
    return restored
  }

  function refresh() {
    if (!view) return
    const doc = activeDocument()
    const state = stateFor(doc)
    if (lastRender && lastRender.doc === doc && lastRender.state === state &&
        lastRender.report === state?.report && lastRender.message === state?.message) return
    lastRender = { doc, state, report: state?.report, message: state?.message }
    view.description = doc ? path.posix.basename(doc.uri.path) : undefined
    view.webview.html = renderPanel(doc, state)
  }

  function clearHighlights(doc) {
    for (const editor of window.visibleTextEditors) {
      if (editor.document === doc) editor.setDecorations(highlight, [])
    }
  }

  function invalidate(doc, closed) {
    const state = states.get(doc)
    if (!state) return
    state.controller?.abort()
    clearHighlights(doc)
    if (closed) states.delete(doc)
    else states.set(doc, { message: 'File changed. Run the review again.' })
    if (doc === activeDocument()) refresh()
  }

  function withProvider(title, controller, task) {
    const provider = configuredProvider(workspace.getConfiguration('swiftUiCodex'))
    return window.withProgress({ location: vscode.ProgressLocation.Notification, title, cancellable: true },
      async (_, token) => {
        const cancellation = token.onCancellationRequested(() => controller.abort())
        try {
          return await task(provider)
        } finally {
          cancellation.dispose()
        }
      })
  }

  async function run() {
    const doc = activeDocument()
    if (!doc || (doc.languageId !== 'swift' && !doc.uri.path.toLowerCase().endsWith('.swift'))) {
      return window.showInformationMessage('Open a Swift file containing a SwiftUI view.')
    }
    if (!doc.getText().trim()) return window.showInformationMessage('The file is empty.')
    const version = doc.version
    const source = doc.getText()
    const lineCount = doc.lineCount
    const language = doc.languageId
    states.get(doc)?.controller?.abort()
    clearHighlights(doc)
    const controller = new AbortController()
    const state = { controller, version, token: randomUUID(), message: 'Review in progress…' }
    states.set(doc, state)
    refresh()
    try {
      if (!view?.visible) await commands.executeCommand('swiftUiCodex.results.focus')
      const report = await withProvider('SwiftUI review · ' + path.posix.basename(doc.uri.path), controller,
        provider => analyze(provider, language, source, lineCount, controller.signal))
      if (states.get(doc) === state && version === doc.version && !controller.signal.aborted) {
        const entry = { language, digest: fingerprint(source), report }
        sessionReports.set(doc.uri.toString(), entry)
        state.report = report
        state.message = undefined
        await cache('set', doc.uri.toString(), entry).catch(cacheWarning)
      }
    } catch (error) {
      if (states.get(doc) === state) {
        state.message = controller.signal.aborted ? 'Review canceled.' : 'Review failed. ' + error.message
      }
    } finally {
      if (states.get(doc) === state) {
        state.controller = undefined
        refresh()
      }
    }
  }

  function actOnPassage({ action, token, id, index }) {
    const editor = window.activeTextEditor
    if (!editor) return
    const state = states.get(editor.document)
    if (!state?.report || state.token !== token || editor.document.version !== state.version) return
    if (!Object.hasOwn(state.report, id)) return
    const passages = state.report[id].passages
    if (index !== null && (!Number.isInteger(index) || !passages[index])) return
    if (action === 'chat') {
      const doc = editor.document
      const passage = index === null ? undefined : passages[index]
      const entry = state.report[id]
      const topic = principles[id] || 'CRAP'
      const file = workspace.asRelativePath(doc.uri)
      const title = topic + ' · ' + path.posix.basename(doc.uri.path) + (passage ? ' · L' + passage.start : '')
      const description = [passage?.name, passage?.reason || passage?.detail || entry.summary, passage?.suggestion].filter(Boolean).join('\n')
      openChat([state.token, id, index].join('/'), title, description,
        { file, language: doc.languageId, topic, status: entry.status, summary: entry.summary, passage, source: doc.getText() }, doc.uri)
      return
    }
    if (!passages.length) return
    if (action === 'apply') {
      if (index === null || state.controller || passages[index].kind !== 'problem' || passages[index].stale || passages[index].fixed) return
      return applyCorrection(editor, state, id, passages[index])
    }
    const selected = (index === null ? passages : [passages[index]]).filter(p => !p.stale)
    if (!selected.length) return
    const ranges = selected.map(({ start, end }) =>
      new vscode.Range(editor.document.lineAt(start - 1).range.start, editor.document.lineAt(end - 1).range.end))
    editor.setDecorations(highlight, ranges)
    editor.selection = new vscode.Selection(ranges[0].start, ranges[0].start)
    editor.revealRange(ranges[0], vscode.TextEditorRevealType.InCenterIfOutsideViewport)
  }

  async function applyCorrection(editor, state, id, passage) {
    const doc = editor.document
    const source = doc.getText()
    let recorded = false
    async function recordFix() {
      if (states.get(doc) !== state || doc.isClosed) return
      if (state.expectedEdit && doc.getText() !== state.expectedEdit.text) {
        invalidate(doc, false)
        return
      }
      state.expectedEdit?.update(state.report, doc, passage)
      state.version = doc.version
      passage.fixed = true
      recorded = true
      clearHighlights(doc)
      const entry = { language: doc.languageId, digest: fingerprint(doc.getText()), report: state.report }
      sessionReports.set(doc.uri.toString(), entry)
      await cache('set', doc.uri.toString(), entry).catch(cacheWarning)
    }

    const controller = new AbortController()
    state.controller = controller
    const title = 'Correction ' + principles[id] + ' · ' + path.posix.basename(doc.uri.path) + ' · L' + passage.start
    try {
      const result = await withProvider(title, controller, provider =>
        correct(provider, doc.languageId, source, principles[id], passage, controller.signal))
      if (controller.signal.aborted || states.get(doc) !== state || doc.version !== state.version || doc.isClosed) return
      if (result.status === 'unavailable') {
        window.showInformationMessage('Fix not applied. ' + result.explanation)
        return
      }
      let start = doc.lineAt(passage.start - 1).range.start
      let end = doc.lineAt(passage.end - 1).range.end
      if (!result.lines.length) {
        if (passage.end < doc.lineCount) end = doc.lineAt(passage.end).range.start
        else if (passage.start > 1) start = doc.lineAt(passage.start - 2).range.end
      }
      const range = new vscode.Range(start, end)
      const replacement = result.lines.join(doc.eol === vscode.EndOfLine.CRLF ? '\r\n' : '\n')
      if (doc.getText(range) === replacement) {
        window.showInformationMessage('The review provider returned the same code for this passage.')
        return
      }
      state.expectedEdit = prepareReviewEdit(source, [{ start: doc.offsetAt(start), end: doc.offsetAt(end), after: replacement }])
      const applied = await editor.edit(builder => builder.replace(range, replacement))
      if (applied) await recordFix()
      else window.showWarningMessage('VS Code did not apply the fix. Run the review again.')
    } catch (error) {
      if (!controller.signal.aborted) window.showErrorMessage('Fix failed. ' + error.message)
    } finally {
      if (states.get(doc) === state) {
        state.controller = undefined
        delete state.expectedEdit
        if (recorded) {
          lastRender = undefined
          if (doc === activeDocument()) refresh()
        } else if (doc.version !== state.version) invalidate(doc, false)
        else if (doc === activeDocument()) view?.webview.postMessage({ action: 'fixFinished', token: state.token })
      }
    }
  }

  context.subscriptions.push(highlight,
    window.registerWebviewViewProvider('swiftUiCodex.results', provider, {
      webviewOptions: { retainContextWhenHidden: true }
    }),
    commands.registerCommand('swiftUiCodex.analyze', run),
    window.onDidChangeActiveTextEditor(refresh),
    workspace.onDidChangeTextDocument(event => {
      if (!event.contentChanges.length) return
      const pending = states.get(event.document)?.expectedEdit
      if (pending && !pending.seen && event.document.getText() === pending.text) {
        pending.seen = true
        return
      }
      invalidate(event.document, false)
    }),
    workspace.onDidCloseTextDocument(doc => invalidate(doc, true)),
    { dispose() { for (const state of states.values()) state.controller?.abort() } }
  )
  refresh()
}

module.exports = { activate }
