const test = require('node:test')
const assert = require('node:assert')
const normalize = require('../lib/normalize')
const fixer = require('../lib/fixer')

// ---- 字符串依赖（历史兼容）

test('space-separated version expression (legacy string deps', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: 'foo >=1.0.0 bar@^2.0.0',
  }
  normalize(data)
  assert.deepStrictEqual(data.dependencies, {
    foo: '>=1.0.0',
    bar: '^2.0.0',
  }, 'multi string deps')
})

test('newline-separated legacy string deps', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: 'foo@1.0.0\nbar@2.0.0',
  }
  normalize(data)
  assert.deepStrictEqual(data.dependencies, {
    foo: '1.0.0',
    bar: '2.0.0',
  }, 'newline split')
})

test('comma-separated legacy string deps', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: 'foo@1.0.0,bar@2.0.0',
  }
  normalize(data)
  assert.deepStrictEqual(data.dependencies, {
    foo: '1.0.0',
    bar: '2.0.0',
  }, 'comma split')
})

test('legacy dep expression with leading/trailing whitespace', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: '  foo@1.0.0  ',
  }
  normalize(data)
  assert.deepStrictEqual(data.dependencies, {
    foo: '1.0.0',
  }, 'trimmed')
})

test('legacy dep: name only without version', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: 'foo',
  }
  normalize(data)
  assert.deepStrictEqual(data.dependencies, {
    foo: '',
  }, 'no version → empty string')
})

test('legacy dep: scoped package with @ separator', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: ['@scope/foo@^1.0.0',
  }
  normalize(data)
  assert.deepStrictEqual(data.dependencies, {
    '@scope/foo': '^1.0.0',
  }, 'scoped pkg parsed')
})

test('legacy dep: scoped package with space separator', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: ['@scope/foo >=1.0.0',
  }
  normalize(data)
  assert.deepStrictEqual(data.dependencies, {
    '@scope/foo': '>=1.0.0',
  }, 'scoped pkg with >=')
})

// ---- 数组依赖（历史兼容）

test('array form deps emit deprecated warning', function () {
  var warnings = []
  function warn (w) { warnings.push(w) }
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: ['foo@1.0.0', 'bar@^2.0.0'],
  }
  normalize(data, warn)
  assert.deepStrictEqual(data.dependencies, {
    foo: '1.0.0',
    bar: '^2.0.0',
  }, 'array → object')
  assert.ok(
    warnings.some(function (w) { return typeof w === 'string' && w.length > 0 }),
    'warned about array dep'
  )
})

test('array form deps ignore non-string entries', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: ['foo@1.0.0', 42, null, { bar: 'ignored' },
  }
  normalize(data)
  assert.deepStrictEqual(data.dependencies, {
    foo: '1.0.0',
  }, 'only strings consumed')
})

test('array devDependencies + optionalDependencies also converted', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    devDependencies: ['devpkg@1.0.0',
    optionalDependencies: ['optpkg@2.0.0',
  }
  normalize(data)
  assert.deepStrictEqual(data.devDependencies, {
    devpkg: '1.0.0',
  }, 'dev deps converted')
  assert.deepStrictEqual(data.optionalDependencies, {
    optpkg: '2.0.0',
  }, 'optional deps converted')
})

// ---- GitHub shortcut & hosted-git-info normalization

test('GitHub shortcut dep is normalized to github:user/repo', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: { foo: 'user/repo' },
  }
  normalize(data)
  assert.deepStrictEqual(data.dependencies, {
    foo: 'github:user/repo',
  }, 'shortcut normalized')
})

test('plain object deps without version range untouched after hosted-git-info', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: { foo: '^1.0.0' },
  }
  normalize(data)
  assert.deepStrictEqual(data.dependencies, { foo: '^1.0.0' }, 'regular object')
})

// ---- bundleDependencies 自动补齐 dependencies

test('bundleDependencies auto-fills missing entries with "*"', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: { existing: '1.0.0' },
    bundleDependencies: ['existing', 'missing'],
  }
  normalize(data)
  assert.strictEqual(data.dependencies.existing, '1.0.0', 'existing stays')
  assert.strictEqual(data.dependencies.missing, '*', 'missing added with *')
  assert.deepStrictEqual(data.bundleDependencies, ['existing', 'missing'], 'bundle list kept')
})

test('bundledDependencies (plural alias) → bundleDependencies (singular)', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: {},
    bundledDependencies: ['foo'],
  }
  normalize(data)
  assert.deepStrictEqual(data.bundleDependencies, ['foo'], 'aliased')
  assert.strictEqual(data.bundledDependencies, undefined, 'old key removed')
  assert.strictEqual(data.dependencies.foo, '*', 'filled in deps')
})

test('non-string bundleDependencies entries are filtered with warning', function () {
  var warnings = []
  function warn (w) { warnings.push(w) }
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: {},
    bundleDependencies: ['foo', 123, { a: 1 }],
  }
  normalize(data, warn)
  assert.deepStrictEqual(data.bundleDependencies, ['foo'])
  assert.strictEqual(data.dependencies.foo, '*')
})

test('bundleDependencies non-array is removed with warning', function () {
  var warnings = []
  function warn (w) { warnings.push(w) }
  var data = {
    name: 'p',
    version: '1.0.0',
    bundleDependencies: 'not-an-array',
  }
  normalize(data, warn)
  assert.strictEqual(data.bundleDependencies, undefined)
  assert.ok(warnings.length > 0, 'warned')
})

// ---- optionalDependencies 合并到 dependencies

test('optionalDependencies entries copied into dependencies', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: { a: '1.0.0' },
    optionalDependencies: { b: '2.0.0' },
  }
  normalize(data)
  assert.deepStrictEqual(data.dependencies, {
    a: '1.0.0',
    b: '2.0.0',
  }, 'merged')
  assert.deepStrictEqual(data.optionalDependencies, {
    b: '2.0.0',
  }, 'optional unchanged')
})

test('optionalDependencies override existing in dependencies', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: { shared: '1.0.0' },
    optionalDependencies: { shared: '2.0.0' },
  }
  normalize(data)
  assert.strictEqual(data.dependencies.shared, '2.0.0', 'optional wins')
})

test('optionalDependencies alone still copied when dependencies was absent', function () {
  var data = {
    name: 'p',
    version: '1.0.0',
    optionalDependencies: { a: '1.0.0' },
  }
  normalize(data)
  assert.deepStrictEqual(data.dependencies, { a: '1.0.0' }, 'copied over')
  assert.deepStrictEqual(data.optionalDependencies, { a: '1.0.0' })
})

// ---- 其他 edge cases

test('non-object dependencies are removed with warning', function () {
  var warnings = []
  function warn (w) { warnings.push(w) }
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: null,
    devDependencies: 42,
  }
  normalize(data, warn)
  assert.strictEqual(data.dependencies, undefined, 'null deps removed')
  assert.strictEqual(data.devDependencies, undefined, 'number dev deps removed')
})

test('non-string dependency values are removed', function () {
  var warnings = []
  function warn (w) { warnings.push(w) }
  var data = {
    name: 'p',
    version: '1.0.0',
    dependencies: { a: 1, b: '^1.0.0', c: { nested: true } },
  }
  normalize(data, warn)
  assert.deepStrictEqual(data.dependencies, { b: '^1.0.0' })
})

// ---- 直接暴露的 fixer 行为可测试（作为单元级验证）

test('fixer.warn wiring is accessible', function () {
  assert.strictEqual(typeof fixer.warn, 'function', 'warn is a function')
})
