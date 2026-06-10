const test = require('node:test')
const assert = require('node:assert')
const normalize = require('../lib/normalize')

test('engines field is left unchanged when it is a valid object', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var data = {
    name: 'test-package',
    version: '1.0.0',
    engines: {
      node: '>=14.0.0',
      npm: '>=6.0.0',
    },
  }
  normalize(data, warn)
  assert.deepStrictEqual(data.engines, {
    node: '>=14.0.0',
    npm: '>=6.0.0',
  }, 'valid engines object should remain unchanged')
  assert.strictEqual(warnings.length, 0, 'should emit no warnings')
})

test('engines field is deleted when it is not an object', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var data = {
    name: 'test-package',
    version: '1.0.0',
    engines: 'node >=14',
  }
  normalize(data, warn)
  assert.strictEqual(data.engines, undefined, 'engines should be deleted when it is a string')
  assert.ok(
    warnings.some(function (w) { return w.includes('engines field must be an object') }),
    'should warn that engines must be an object'
  )
})

test('engines field is deleted when it is an array', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var data = {
    name: 'test-package',
    version: '1.0.0',
    engines: ['node >=14'],
  }
  normalize(data, warn)
  assert.strictEqual(data.engines, undefined, 'engines should be deleted when it is an array')
  assert.ok(
    warnings.some(function (w) { return w.includes('engines field must be an object') }),
    'should warn that engines must be an object'
  )
})

test('non-string values in engines are removed', function () {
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
      yarn: { version: '1.0.0' },
      pnpm: null,
    },
  }
  normalize(data, warn)
  assert.deepStrictEqual(data.engines, {
    node: '>=14.0.0',
  }, 'only string values in engines should remain')
  assert.ok(
    warnings.some(function (w) { return w.includes('engines values must be strings') }),
    'should warn about non-string engine values'
  )
})

test('engines field is absent when not provided', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var data = {
    name: 'test-package',
    version: '1.0.0',
  }
  normalize(data, warn)
  assert.strictEqual(data.engines, undefined, 'engines should remain undefined')
  assert.strictEqual(warnings.length, 0, 'should emit no warnings')
})
