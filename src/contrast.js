const thresholds = { text: 4.5, largeText: 3, essentialGraphic: 3 }

function color(hex) {
  if (typeof hex !== 'string' || !/^#(?:[\da-f]{6}|[\da-f]{8})$/i.test(hex)) {
    throw new Error('Invalid sRGB color in the contrast report.')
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
    throw new Error('Incomplete contrast report.')
  }
  const findings = []
  for (const pair of data.pairs) {
    if (!pair || !Object.hasOwn(thresholds, pair.role) ||
        !Number.isInteger(pair.start) || !Number.isInteger(pair.end) ||
        pair.start < 1 || pair.end < pair.start || pair.end > lineCount ||
        typeof pair.element !== 'string' || !pair.element.trim() || typeof pair.suggestion !== 'string') {
      throw new Error('Invalid color pair or line range.')
    }
    const fg = color(pair.foreground)
    const bg = color(pair.background)
    if (bg.alpha !== 1) throw new Error('The background used for contrast must be opaque.')
    const front = luminance(fg.rgb.map((v, i) => v * fg.alpha + bg.rgb[i] * (1 - fg.alpha)))
    const back = luminance(bg.rgb)
    const ratio = (Math.max(front, back) + 0.05) / (Math.min(front, back) + 0.05)
    const threshold = thresholds[pair.role]
    if (ratio >= threshold) continue
    // Round down for display so a failing value never appears to meet its threshold.
    const shown = (Math.floor(ratio * 100) / 100).toLocaleString('en-US')
    const minimum = threshold.toLocaleString('en-US')
    findings.push({
      kind: 'problem',
      reason: pair.element + ' · ' + pair.foreground + ' on ' + pair.background +
        ' has a contrast ratio of ' + shown + ':1, below the minimum of ' + minimum + ':1.',
      suggestion: pair.suggestion.trim() || 'Adjust the foreground or background to reach ' + minimum + ':1.',
      ranges: [{ start: pair.start, end: pair.end }]
    })
  }
  const unresolved = data.unresolved.trim()
  const status = findings.length ? 'issue' : (!data.pairs.length || unresolved ? 'unknown' : 'ok')
  const summary = data.pairs.length ? data.pairs.length + ' color pair(s) assessed.' : 'No color pairs could be assessed.'
  return { status, summary: unresolved ? summary + ' ' + unresolved : summary, findings }
}

module.exports = { contrastReport }
