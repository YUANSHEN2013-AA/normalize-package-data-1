const test = require('node:test')
const assert = require('node:assert')
const normalize = require('../lib/normalize')

test('bad engines', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var data = {
    name: 'test-package',
    version: '1.0.0',
    engines: {
      node: '>=10',
      npm: 123,
      yarn: null,
      pnpm: { version: '>=6' },
    },
  }
  normalize(data, warn)
  assert.strictEqual(data.engines.node, '>=10', 'valid string engine should remain')
  assert.strictEqual(data.engines.npm, undefined, 'number engine should be removed')
  assert.strictEqual(data.engines.yarn, undefined, 'null engine should be removed')
  assert.strictEqual(data.engines.pnpm, undefined, 'object engine should be removed')
  assert.ok(
    warnings.some(w => w.includes('engine values must be strings')),
    'should warn about non-string engines'
  )
})

test('non-object engines', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var data = {
    name: 'test-package',
    version: '1.0.0',
    engines: 'node >= 10',
  }
  normalize(data, warn)
  assert.strictEqual(data.engines, undefined, 'non-object engines should be removed')
  assert.ok(
    warnings.some(w => w.includes('engines must be an object')),
    'should warn about non-object engines'
  )
})
