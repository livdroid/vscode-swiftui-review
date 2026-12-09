const { request } = require('./transport')
const { providerSummary } = require('./provider')
const { schema, promptFor, parseReport } = require('./analysis')

const { correctionSchema, correctionPrompt, parseCorrection } = require('./correction')

async function analyze(provider, language, source, lineCount, signal) {
  const report = parseReport(await request(provider, schema, promptFor(language, source), signal), lineCount)
  report.engine = providerSummary(provider)
  return report
}

async function correct(provider, language, source, principle, passage, signal) {
  const prompt = correctionPrompt(language, source, principle, passage)
  return parseCorrection(await request(provider, correctionSchema, prompt, signal))
}

module.exports = { request, analyze, correct }
