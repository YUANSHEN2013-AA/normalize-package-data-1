const test = require('node:test')
const assert = require('node:assert')
const normalize = require('../lib/normalize')
const depParser = require('../lib/dep_parser')
const warningMessages = require('../lib/warning_messages.json')
const safeFormat = require('../lib/safe_format')

test('parseDependencyString: "foo >=1.0.0"', function () {
  var result = depParser.parseDependencyString('foo >=1.0.0')
  assert.strictEqual(result.name, 'foo')
  assert.strictEqual(result.version, '>=1.0.0')
})

test('parseDependencyString: "foo@^2.0.0"', function () {
  var result = depParser.parseDependencyString('foo@^2.0.0')
  assert.strictEqual(result.name, 'foo')
  assert.strictEqual(result.version, '^2.0.0')
})

test('parseDependencyString: GitHub shortcut "foo@github:user/repo"', function () {
  var result = depParser.parseDependencyString('foo@github:user/repo')
  assert.strictEqual(result.name, 'foo')
  assert.strictEqual(result.version, 'github:user/repo')
})

test('parseDependencyString: GitHub shortcut with space "foo github:user/repo"', function () {
  var result = depParser.parseDependencyString('foo github:user/repo')
  assert.strictEqual(result.name, 'foo')
  assert.strictEqual(result.version, 'github:user/repo')
})

test('parseDependencyString: scoped package "@scoped/pkg@1.0.0"', function () {
  var result = depParser.parseDependencyString('@scoped/pkg@1.0.0')
  assert.strictEqual(result.name, '')
  assert.strictEqual(result.version, 'scoped/pkg@1.0.0')
})

test('parseDependencyString: version with range "foo >= 1.0.0"', function () {
  var result = depParser.parseDependencyString('foo >= 1.0.0')
  assert.strictEqual(result.name, 'foo')
  assert.strictEqual(result.version, '>= 1.0.0')
})

test('parseDependencyString: version with tilde "foo~1.2.3"', function () {
  var result = depParser.parseDependencyString('foo~1.2.3')
  assert.strictEqual(result.name, 'foo~1.2.3')
  assert.strictEqual(result.version, '')
})

test('parseDependencyString: exact version "foo@1.2.3"', function () {
  var result = depParser.parseDependencyString('foo@1.2.3')
  assert.strictEqual(result.name, 'foo')
  assert.strictEqual(result.version, '1.2.3')
})

test('parseDependencyString: git URL "foo@git+https://github.com/user/repo.git"', function () {
  var result = depParser.parseDependencyString('foo@git+https://github.com/user/repo.git')
  assert.strictEqual(result.name, 'foo')
  assert.strictEqual(result.version, 'git+https://github.com/user/repo.git')
})

test('parseDependencyString: empty version after name "foo"', function () {
  var result = depParser.parseDependencyString('foo')
  assert.strictEqual(result.name, 'foo')
  assert.strictEqual(result.version, '')
})

test('parseDependencyList: comma separated', function () {
  var result = depParser.parseDependencyList('foo@1.0.0, bar@2.0.0')
  assert.deepStrictEqual(result, ['foo@1.0.0', 'bar@2.0.0'])
})

test('parseDependencyList: space separated', function () {
  var result = depParser.parseDependencyList('foo@1.0.0 bar@2.0.0')
  assert.deepStrictEqual(result, ['foo@1.0.0', 'bar@2.0.0'])
})

test('parseDependencyList: newline separated', function () {
  var result = depParser.parseDependencyList('foo@1.0.0\nbar@2.0.0')
  assert.deepStrictEqual(result, ['foo@1.0.0', 'bar@2.0.0'])
})

test('parseDependencyList: tab separated', function () {
  var result = depParser.parseDependencyList('foo@1.0.0\tbar@2.0.0')
  assert.deepStrictEqual(result, ['foo@1.0.0', 'bar@2.0.0'])
})

test('arrayToObject: converts array of dependency strings', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var arr = ['foo >=1.0.0', 'bar@^2.0.0', 'baz@github:user/repo']
  var result = depParser.arrayToObject(arr, warn, 'dependencies')
  assert.deepStrictEqual(result, {
    foo: '>=1.0.0',
    bar: '^2.0.0',
    baz: 'github:user/repo',
  })
  assert.strictEqual(warnings.length, 1)
  assert.ok(warnings[0].includes('deprecated'), 'should emit deprecation warning')
})

test('arrayToObject: filters out non-string items', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var arr = ['foo@1.0.0', 123, null, 'bar@2.0.0']
  var result = depParser.arrayToObject(arr, warn, 'devDependencies')
  assert.deepStrictEqual(result, {
    foo: '1.0.0',
    bar: '2.0.0',
  })
})

test('depObjectify: handles null/undefined', function () {
  assert.deepStrictEqual(depParser.depObjectify(null, 'dependencies', function () {}), {})
  assert.deepStrictEqual(depParser.depObjectify(undefined, 'dependencies', function () {}), {})
})

test('depObjectify: passes through non-array objects', function () {
  var input = { foo: '1.0.0', bar: '^2.0.0' }
  var result = depParser.depObjectify(input, 'dependencies', function () {})
  assert.deepStrictEqual(result, input)
})

test('depObjectify: converts string dependencies', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var result = depParser.depObjectify('foo@1.0.0, bar@2.0.0', 'dependencies', warn)
  assert.deepStrictEqual(result, { foo: '1.0.0', bar: '2.0.0' })
  assert.strictEqual(warnings.length, 1)
  assert.ok(warnings[0].includes('deprecated'), 'should emit deprecation warning for string deps (treated as array)')
})

test('depObjectify: converts array dependencies', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var result = depParser.depObjectify(['foo@1.0.0', 'bar@2.0.0'], 'devDependencies', warn)
  assert.deepStrictEqual(result, { foo: '1.0.0', bar: '2.0.0' })
})

test('normalize: string dependencies "foo@>=1.0.0, bar@^2.0.0"', function () {
  var data = {
    name: 'test-package',
    version: '1.0.0',
    dependencies: 'foo@>=1.0.0, bar@^2.0.0',
  }
  normalize(data)
  assert.strictEqual(data.dependencies.foo, '>=1.0.0')
  assert.strictEqual(data.dependencies.bar, '^2.0.0')
})

test('normalize: array dependencies with various formats', function () {
  var data = {
    name: 'test-package',
    version: '1.0.0',
    dependencies: [
      'foo >=1.0.0',
      'bar@^2.0.0',
      'baz@github:user/repo',
      'qux github:user/repo2',
    ],
  }
  normalize(data)
  assert.strictEqual(data.dependencies.foo, '>=1.0.0')
  assert.strictEqual(data.dependencies.bar, '^2.0.0')
  assert.strictEqual(data.dependencies.baz, 'github:user/repo')
  assert.strictEqual(data.dependencies.qux, 'github:user/repo2')
})

test('normalize: devDependencies as string', function () {
  var data = {
    name: 'test-package',
    version: '1.0.0',
    devDependencies: 'foo@>=1.0.0, bar@^2.0.0',
  }
  normalize(data)
  assert.strictEqual(data.devDependencies.foo, '>=1.0.0')
  assert.strictEqual(data.devDependencies.bar, '^2.0.0')
})

test('normalize: optionalDependencies merged into dependencies', function () {
  var data = {
    name: 'test-package',
    version: '1.0.0',
    dependencies: { foo: '1.0.0' },
    optionalDependencies: { opt: '2.0.0' },
  }
  normalize(data)
  assert.strictEqual(data.dependencies.foo, '1.0.0')
  assert.strictEqual(data.dependencies.opt, '2.0.0')
  assert.deepStrictEqual(data.optionalDependencies, { opt: '2.0.0' })
})

test('normalize: bundleDependencies auto-adds missing dependencies', function () {
  var data = {
    name: 'test-package',
    version: '1.0.0',
    dependencies: { foo: '1.0.0' },
    bundleDependencies: ['foo', 'bar'],
  }
  normalize(data)
  assert.strictEqual(data.dependencies.foo, '1.0.0', 'existing dep unchanged')
  assert.strictEqual(data.dependencies.bar, '*', 'missing dep added with *')
  assert.deepStrictEqual(data.bundleDependencies, ['foo', 'bar'])
})

test('normalize: bundledDependencies typo renamed to bundleDependencies', function () {
  var data = {
    name: 'test-package',
    version: '1.0.0',
    bundledDependencies: ['foo'],
  }
  normalize(data)
  assert.strictEqual(data.bundledDependencies, undefined, 'typo field removed')
  assert.deepStrictEqual(data.bundleDependencies, ['foo'], 'renamed to bundleDependencies')
})

test('normalize: GitHub shortcut dependency preserved', function () {
  var data = {
    name: 'test-package',
    version: '1.0.0',
    dependencies: { 'node-graceful-fs': 'isaacs/node-graceful-fs' },
  }
  normalize(data)
  assert.strictEqual(data.dependencies['node-graceful-fs'], 'github:isaacs/node-graceful-fs')
})

test('normalize: optionalDependencies as array', function () {
  var warnings = []
  function warn (w) {
    warnings.push(w)
  }
  var data = {
    name: 'test-package',
    version: '1.0.0',
    dependencies: { foo: '1.0.0' },
    optionalDependencies: ['opt@1.0.0', 'opt2@2.0.0'],
  }
  normalize(data, warn)
  assert.strictEqual(data.dependencies.foo, '1.0.0')
  assert.strictEqual(data.dependencies.opt, '1.0.0')
  assert.strictEqual(data.dependencies.opt2, '2.0.0')
  assert.ok(
    warnings.some(w => w.includes('deprecated')),
    'should warn about array optionalDependencies'
  )
})

test('normalize: string dependencies with newline separation', function () {
  var data = {
    name: 'test-package',
    version: '1.0.0',
    dependencies: 'foo@1.0.0\nbar@2.0.0',
  }
  normalize(data)
  assert.strictEqual(data.dependencies.foo, '1.0.0')
  assert.strictEqual(data.dependencies.bar, '2.0.0')
})

test('normalize: string dependencies with tab separation', function () {
  var data = {
    name: 'test-package',
    version: '1.0.0',
    dependencies: 'foo@1.0.0\tbar@2.0.0',
  }
  normalize(data)
  assert.strictEqual(data.dependencies.foo, '1.0.0')
  assert.strictEqual(data.dependencies.bar, '2.0.0')
})
