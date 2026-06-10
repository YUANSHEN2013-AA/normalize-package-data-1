const test = require('node:test')
const assert = require('node:assert')
const normalize = require('../lib/normalize')

test('keeps valid engines object with string values', function () {
  var data = {
    name: 'test-package',
    version: '1.0.0',
    engines: {
      node: '>=10.0.0',
      npm: '>=6.0.0',
    },
  }
  normalize(data)
  assert.ok(data.engines)
  assert.strictEqual(data.engines.node, '>=10.0.0')
  assert.strictEqual(data.engines.npm, '>=6.0.0')
})

test('removes engines when it is not an object', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var data = {
    name: 'test-package',
    version: '1.0.0',
    engines: 'node >=10.0.0',
  }
  normalize(data, warn)
  assert.strictEqual(data.engines, undefined)
  assert.ok(
    warnings.some(w => w.includes("Invalid 'engines' field. Must be an object.")),
    'should warn about non-object engines'
  )
})

test('removes non-string engine values', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var data = {
    name: 'test-package',
    version: '1.0.0',
    engines: {
      node: '>=10.0.0',
      npm: 123,
      yarn: { version: '1.0.0' },
      pnpm: null,
    },
  }
  normalize(data, warn)
  assert.strictEqual(data.engines.node, '>=10.0.0', 'valid string engine should remain')
  assert.strictEqual(data.engines.npm, undefined, 'number engine should be removed')
  assert.strictEqual(data.engines.yarn, undefined, 'object engine should be removed')
  assert.strictEqual(data.engines.pnpm, undefined, 'null engine should be removed')
  assert.ok(
    warnings.some(w => w.includes('Invalid engine value. Must be a string.')),
    'should warn about non-string engines'
  )
})

test('does nothing when engines is not present', function () {
  var data = {
    name: 'test-package',
    version: '1.0.0',
  }
  normalize(data)
  assert.strictEqual(data.engines, undefined)
})