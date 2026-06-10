const test = require('node:test')
const assert = require('node:assert')
const normalize = require('../lib/normalize')

test('valid engines field stays unchanged', function () {
  var data = {
    name: 'test-package',
    version: '1.0.0',
    engines: {
      node: '>=14.0.0',
      npm: '>=6.0.0',
    },
  }
  normalize(data)
  assert.deepStrictEqual(data.engines, { node: '>=14.0.0', npm: '>=6.0.0' })
})

test('missing engines field does not cause error', function () {
  var data = {
    name: 'test-package',
    version: '1.0.0',
  }
  normalize(data)
  assert.strictEqual(data.engines, undefined)
})

test('non-object engines is deleted with warning', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var data = {
    name: 'test-package',
    version: '1.0.0',
    engines: 'node>=14',
  }
  normalize(data, warn)
  assert.strictEqual(data.engines, undefined)
  assert.ok(
    warnings.some(w => w.includes('engines must be an object')),
    'should warn about non-object engines'
  )
})

test('non-object engines (array) is deleted with warning', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var data = {
    name: 'test-package',
    version: '1.0.0',
    engines: ['node>=14'],
  }
  normalize(data, warn)
  assert.strictEqual(data.engines, undefined)
  assert.ok(
    warnings.some(w => w.includes('engines must be an object')),
    'should warn about non-object engines (array)'
  )
})

test('non-string engine values are removed with warning', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var data = {
    name: 'test-package',
    version: '1.0.0',
    engines: {
      node: '>=14.0.0',
      npm: 6,
      yarn: true,
      pnpm: null,
    },
  }
  normalize(data, warn)
  assert.strictEqual(data.engines.node, '>=14.0.0', 'string engine value should remain')
  assert.strictEqual(data.engines.npm, undefined, 'number engine value should be removed')
  assert.strictEqual(data.engines.yarn, undefined, 'boolean engine value should be removed')
  assert.strictEqual(data.engines.pnpm, undefined, 'null engine value should be removed')
  assert.ok(
    warnings.some(w => w.includes("engine value for 'npm' must be a string")),
    'should warn about non-string engine value for npm'
  )
  assert.ok(
    warnings.some(w => w.includes("engine value for 'yarn' must be a string")),
    'should warn about non-string engine value for yarn'
  )
  assert.ok(
    warnings.some(w => w.includes("engine value for 'pnpm' must be a string")),
    'should warn about non-string engine value for pnpm'
  )
})

test('engines with all non-string values becomes empty object', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var data = {
    name: 'test-package',
    version: '1.0.0',
    engines: {
      node: 14,
    },
  }
  normalize(data, warn)
  assert.deepStrictEqual(data.engines, {})
  assert.ok(
    warnings.some(w => w.includes("engine value for 'node' must be a string")),
    'should warn about non-string engine value'
  )
})
