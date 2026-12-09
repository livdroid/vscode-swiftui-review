const { test } = require('node:test')
const assert = require('node:assert/strict')
const { contrastReport } = require('../src/contrast')
const base = { foreground: '#999999', background: '#FFFFFF', role: 'text', element: 'Libellé', start: 2, end: 2, suggestion: 'Assombrir le texte.' }
const evaluate = (changes = {}, unresolved = '') => contrastReport({ pairs: [{ ...base, ...changes }], unresolved }, 3)

test('mesure les paires et compare le ratio non arrondi selon le rôle', () => {
  assert.match(evaluate().findings[0].reason, /2,84:1.*4,5:1/)
  assert.equal(evaluate({foreground:'#777777'}).status, 'issue')
  assert.equal(evaluate({foreground:'#767676'}).status, 'ok')
  for (const role of ['largeText', 'essentialGraphic']) assert.equal(evaluate({foreground:'#777777',role}).status,'ok')
  assert.equal(evaluate({foreground:'#000000'}).status,'ok')
})

test('compose l’alpha sRGB sur le fond et préserve les cas indéterminés', () => {
  assert.match(evaluate({ foreground: '#FFFFFF00', background:'#000000' }).findings[0].reason, /1:1/)
  assert.equal(evaluate({ foreground:'#00000080' }).status,'issue')
  assert.equal(evaluate({ foreground:'#000000FF' },'Le thème sombre manque.').status,'unknown')
  assert.equal(contrastReport({pairs:[],unresolved:'Fond image.'},1).status,'unknown')
  assert.throws(()=>evaluate({background:'#FFFFFF80'}))
  assert.throws(()=>evaluate({end:9}))
})
