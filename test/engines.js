const test = require('node:test')
const assert = require('node:assert')

const normalize = require('../lib/normalize')
const warningMessages = require('../lib/warning_messages.json')
const safeFormat = require('../lib/safe_format')

const validPackage = () => ({
  name: 'test-package',
  version: '1.0.0',
  description: 'description',
  readme: 'readme',
  repository: 'https://npmjs.org/test-package',
  license: 'MIT',
})

test('removes non-object engines field and warns', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }

  var stringData = {
    ...validPackage(),
    engines: '>=18',
  }
  normalize(stringData, warn)

  var arrayData = {
    ...validPackage(),
    engines: ['>=18'],
  }
  normalize(arrayData, warn)

  var nullData = {
    ...validPackage(),
    engines: null,
  }
  normalize(nullData, warn)

  assert.strictEqual(stringData.engines, undefined, 'string engines should be removed')
  assert.strictEqual(arrayData.engines, undefined, 'array engines should be removed')
  assert.strictEqual(nullData.engines, undefined, 'null engines should be removed')
  assert.deepStrictEqual(warnings, [
    warningMessages.nonObjectEngines,
    warningMessages.nonObjectEngines,
    warningMessages.nonObjectEngines,
  ])
})

test('removes non-string engine values and warns', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }

  var data = {
    ...validPackage(),
    engines: {
      node: '>=18',
      npm: 10,
      pnpm: null,
      yarn: { version: '4' },
    },
  }

  normalize(data, warn)

  assert.deepStrictEqual(data.engines, {
    node: '>=18',
  })
  assert.deepStrictEqual(warnings, [
    safeFormat(warningMessages.nonStringEngine, 'npm'),
    safeFormat(warningMessages.nonStringEngine, 'pnpm'),
    safeFormat(warningMessages.nonStringEngine, 'yarn'),
  ])
})
