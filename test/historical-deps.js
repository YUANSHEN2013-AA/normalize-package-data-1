const test = require('node:test')
const assert = require('node:assert')
const normalize = require('../lib/normalize')
const parseDepString = require('../lib/parse_dep_string')
const convertDepArray = require('../lib/convert_dep_array')
const safeFormat = require('../lib/safe_format')
const warningMessages = require('../lib/warning_messages.json')

test('parseDepString: foo >=1.0.0', function () {
  var result = parseDepString('foo >=1.0.0')
  assert.strictEqual(result.name, 'foo')
  assert.strictEqual(result.version, '>=1.0.0')
})

test('parseDepString: foo@^2.0.0', function () {
  var result = parseDepString('foo@^2.0.0')
  assert.strictEqual(result.name, 'foo')
  assert.strictEqual(result.version, '^2.0.0')
})

test('parseDepString: foo@1.2.3', function () {
  var result = parseDepString('foo@1.2.3')
  assert.strictEqual(result.name, 'foo')
  assert.strictEqual(result.version, '1.2.3')
})

test('parseDepString: github:user/repo', function () {
  var result = parseDepString('github:user/repo')
  assert.strictEqual(result.name, 'github:user/repo')
  assert.strictEqual(result.version, '')
})

test('parseDepString: user/repo shortcut', function () {
  var result = parseDepString('isaacs/node-graceful-fs')
  assert.strictEqual(result.name, 'isaacs/node-graceful-fs')
  assert.strictEqual(result.version, '')
})

test('parseDepString: scoped package name alone', function () {
  var result = parseDepString('@scope/pkg')
  assert.strictEqual(result.name, '')
  assert.strictEqual(result.version, 'scope/pkg')
})

test('parseDepString: scoped package with version', function () {
  var result = parseDepString('@scope/pkg@1.0.0')
  assert.strictEqual(result.name, '')
  assert.strictEqual(result.version, 'scope/pkg@1.0.0')
})

test('parseDepString: name only without version', function () {
  var result = parseDepString('lodash')
  assert.strictEqual(result.name, 'lodash')
  assert.strictEqual(result.version, '')
})

test('parseDepString: version with tilde range', function () {
  var result = parseDepString('foo ~1.2.3')
  assert.strictEqual(result.name, 'foo')
  assert.strictEqual(result.version, '~1.2.3')
})

test('parseDepString: exact version with = sign', function () {
  var result = parseDepString('foo =1.0.0')
  assert.strictEqual(result.name, 'foo')
  assert.strictEqual(result.version, '=1.0.0')
})

test('convertDepArray: mixed formats', function () {
  var deps = [
    'foo >=1.0.0',
    'bar@^2.0.0',
    'baz@github:user/repo',
    'qux ~3.0.0',
    'lodash',
  ]
  var result = convertDepArray(deps)
  assert.strictEqual(result.foo, '>=1.0.0')
  assert.strictEqual(result.bar, '^2.0.0')
  assert.strictEqual(result.baz, 'github:user/repo')
  assert.strictEqual(result.qux, '~3.0.0')
  assert.strictEqual(result.lodash, '')
})

test('convertDepArray: filters non-string entries', function () {
  var deps = ['foo@1.0.0', 123, null, undefined, 'bar@2.0.0', true]
  var result = convertDepArray(deps)
  assert.strictEqual(Object.keys(result).length, 2)
  assert.strictEqual(result.foo, '1.0.0')
  assert.strictEqual(result.bar, '2.0.0')
})

test('array dependencies with deprecation warning', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var pkg = {
    name: 'test',
    version: '1.0.0',
    dependencies: [
      'foo >=1.0.0',
      'bar@^2.0.0',
    ],
    devDependencies: [
      'baz ~1.0.0',
    ],
  }
  normalize(pkg, warn)

  assert.ok(warnings.includes(
    safeFormat(warningMessages.deprecatedArrayDependencies, 'dependencies')
  ))
  assert.ok(warnings.includes(
    safeFormat(warningMessages.deprecatedArrayDependencies, 'devDependencies')
  ))

  assert.strictEqual(pkg.dependencies.foo, '>=1.0.0')
  assert.strictEqual(pkg.dependencies.bar, '^2.0.0')
  assert.strictEqual(pkg.devDependencies.baz, '~1.0.0')
})

test('string dependencies with comma separator', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var pkg = {
    name: 'test',
    version: '1.0.0',
    dependencies: 'foo@1.0.0, bar@^2.0.0 , baz@~3.0.0',
  }
  normalize(pkg, warn)

  assert.ok(warnings.includes(
    safeFormat(warningMessages.deprecatedArrayDependencies, 'dependencies')
  ))

  assert.strictEqual(pkg.dependencies.foo, '1.0.0')
  assert.strictEqual(pkg.dependencies.bar, '^2.0.0')
  assert.strictEqual(pkg.dependencies.baz, '~3.0.0')
})

test('string dependencies with newline separator', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var pkg = {
    name: 'test',
    version: '1.0.0',
    dependencies: 'foo@1.0.0\nbar@2.0.0\nbaz@3.0.0',
  }
  normalize(pkg, warn)

  assert.ok(warnings.includes(
    safeFormat(warningMessages.deprecatedArrayDependencies, 'dependencies')
  ))
  assert.strictEqual(pkg.dependencies.foo, '1.0.0')
  assert.strictEqual(pkg.dependencies.bar, '2.0.0')
  assert.strictEqual(pkg.dependencies.baz, '3.0.0')
})

test('GitHub shortcut in array dependencies', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var pkg = {
    name: 'test',
    version: '1.0.0',
    dependencies: [
      'node-graceful-fs isaacs/node-graceful-fs',
    ],
  }
  normalize(pkg, warn)

  assert.ok(warnings.includes(
    safeFormat(warningMessages.deprecatedArrayDependencies, 'dependencies')
  ))
  assert.strictEqual(pkg.dependencies['node-graceful-fs'], 'github:isaacs/node-graceful-fs')
})

test('bundleDependencies auto-fills dependencies with *', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var pkg = {
    name: 'test',
    version: '1.0.0',
    bundleDependencies: ['dep-a', 'dep-b'],
  }
  normalize(pkg, warn)

  assert.strictEqual(pkg.dependencies['dep-a'], '*')
  assert.strictEqual(pkg.dependencies['dep-b'], '*')
})

test('bundleDependencies does not overwrite existing dependency versions', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var pkg = {
    name: 'test',
    version: '1.0.0',
    dependencies: {
      'dep-a': '^2.0.0',
    },
    bundleDependencies: ['dep-a'],
  }
  normalize(pkg, warn)

  assert.strictEqual(pkg.dependencies['dep-a'], '^2.0.0')
})

test('optionalDependencies are merged into dependencies', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var pkg = {
    name: 'test',
    version: '1.0.0',
    optionalDependencies: {
      'opt-dep': '^1.0.0',
    },
  }
  normalize(pkg, warn)

  assert.strictEqual(pkg.dependencies['opt-dep'], '^1.0.0')
})

test('optionalDependencies merged with existing dependencies', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var pkg = {
    name: 'test',
    version: '1.0.0',
    dependencies: {
      'core-dep': '^2.0.0',
    },
    optionalDependencies: {
      'opt-dep': '^1.0.0',
    },
  }
  normalize(pkg, warn)

  assert.strictEqual(pkg.dependencies['core-dep'], '^2.0.0')
  assert.strictEqual(pkg.dependencies['opt-dep'], '^1.0.0')
})

test('bundleDependencies with bundlEDDependencies fallback', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var pkg = {
    name: 'test',
    version: '1.0.0',
    bundledDependencies: ['auto-dep'],
  }
  normalize(pkg, warn)

  assert.strictEqual(pkg.bundleDependencies[0], 'auto-dep')
  assert.strictEqual(pkg.bundledDependencies, undefined)

  assert.strictEqual(pkg.dependencies['auto-dep'], '*')
})