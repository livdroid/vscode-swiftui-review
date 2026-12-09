const thresholds = { text: 4.5, largeText: 3, essentialGraphic: 3 }

function color(hex) {
  if (typeof hex !== 'string' || !/^#(?:[\da-f]{6}|[\da-f]{8})$/i.test(hex)) {
    throw new Error('Couleur sRGB invalide dans le rapport de contraste.')
  }
  const bytes = hex.slice(1).match(/../g).map(pair => Number.parseInt(pair, 16))
  const alpha = bytes.length === 4 ? bytes.pop() / 255 : 1
  return { alpha, rgb: bytes }
}

function luminance(rgb) {
  const [r, g, b] = rgb.map(byte => {
    const s = byte / 255
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrastReport(data, lineCount) {
  if (!data || !Array.isArray(data.pairs) || typeof data.unresolved !== 'string') {
    throw new Error('Rapport de contraste incomplet.')
  }
  const findings = []
  for (const pair of data.pairs) {
    if (!pair || !Object.hasOwn(thresholds, pair.role) ||
        !Number.isInteger(pair.start) || !Number.isInteger(pair.end) ||
        pair.start < 1 || pair.end < pair.start || pair.end > lineCount ||
        typeof pair.element !== 'string' || !pair.element.trim() || typeof pair.suggestion !== 'string') {
      throw new Error('Paire de couleurs ou passage invalide.')
    }
    const fg = color(pair.foreground)
    const bg = color(pair.background)
    if (bg.alpha !== 1) throw new Error('Le fond indiqué pour le contraste doit être opaque.')
    const front = luminance(fg.rgb.map((v, i) => v * fg.alpha + bg.rgb[i] * (1 - fg.alpha)))
    const back = luminance(bg.rgb)
    const ratio = (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05)
    const threshold = thresholds[pair.role]
    if (ratio >= threshold) continue
    // Round down for display so a failing value never appears to meet its threshold.
    const shown = (Math.floor(ratio * 100) / 100).toLocaleString('fr-FR')
    const minimum = threshold.toLocaleString('fr-FR')
    findings.push({
      kind: 'problem',
      reason: pair.element + ' · ' + pair.foreground + ' sur ' + pair.background +
        ' donne un contraste de ' + shown + ':1, inférieur au minimum de ' + minimum + ':1.',
      suggestion: pair.suggestion.trim() || 'Ajuster le premier plan ou le fond pour atteindre ' + minimum + ':1.',
      ranges: [{ start: pair.start, end: pair.end }]
    })
  }
  const unresolved = data.unresolved.trim()
  const status = findings.length ? 'issue' : (!data.pairs.length || unresolved ? 'unknown' : 'ok')
  const summary = data.pairs.length ? data.pairs.length + ' paire(s) de couleurs évaluée(s).' : 'Aucune paire de couleurs évaluable.'
  return { status, summary: unresolved ? summary + ' ' + unresolved : summary, findings }
}

module.exports = { contrastReport }
