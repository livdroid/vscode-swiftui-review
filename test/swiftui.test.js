const test = require('node:test')
const assert = require('node:assert/strict')
const { principles, parseReport } = require('../src/analysis')
const { renderPanel } = require('../src/panel')

test('une hypothèse de rendu est distinguée d’un défaut et ne propose pas de correction automatique', () => {
  const clean = { status:'ok', summary:'Aucun écart.', findings:[] }
  const input = Object.fromEntries(Object.keys(principles).map(id => [id, clean]))
  input.contrast = { pairs: [], unresolved: 'Fond inconnu.' }
  input.performance = { status:'profile', summary:'Repeints à profiler.', findings:[
    {kind:'profile',reason:'La zone animée peut repeindre ses voisins.',suggestion:'Mesurer dans Instruments en mode profile.',ranges:[{start:1,end:1}]}
  ]}
  const report = parseReport(JSON.stringify(input),1)
  const html = renderPanel({lineAt:()=>({text:'.drawingGroup()'})},{report,token:'test'})
  assert.match(html,/Hypothèse de performance/)
  assert.match(html,/Mesurer dans Instruments/)
  assert.doesNotMatch(html,/<button class="apply"/)
  input.performance.status='issue'
  assert.throws(()=>parseReport(JSON.stringify(input),1))
  input.performance.findings[0].kind='problem'
  const fixed=renderPanel({lineAt:()=>({text:'.drawingGroup()'})},{report:parseReport(JSON.stringify(input),1),token:'test'})
  assert.match(fixed,/<button class="apply"/)
})

test('un avertissement compact affiche le scénario, la ligne et une adaptation', () => {
  const unknown = { status:'unknown', summary:'Contexte insuffisant.', findings:[] }
  const input = Object.fromEntries(Object.keys(principles).map(id => [id, unknown]))
  input.contrast = { pairs: [], unresolved: 'Fond inconnu.' }
  input.compact = { status:'issue',summary:'Rangée trop large.',findings:[{
    kind:'problem',reason:'Les deux blocs de 180 pt dépassent les 320 pt disponibles.',
    suggestion:'Empiler les éléments et vérifier à 320 pt.',ranges:[{start:2,end:2}]
  }]}
  const report = parseReport(JSON.stringify(input),4)
  const html = renderPanel({lineAt:()=>({text:'HStack { tiles }'})},{report,token:'compact'})
  assert.match(html,/icon warning/)
  assert.match(html,/Ligne 2/)
  assert.match(html,/Petits écrans et débordements/)
  assert.match(html,/Empiler les éléments/)
})
