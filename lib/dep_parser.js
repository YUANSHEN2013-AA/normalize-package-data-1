var depSplitPattern = /[\n\r\s\t ,]+/
var depParsePattern = /(:?[@\s><=])/

function parseDependencyString(depStr) {
  var parts = depStr.trim().split(depParsePattern)
  var name = parts.shift()
  var version = parts.join('').trim().replace(/^@/, '')
  return { name: name, version: version }
}

function parseDependencyList(depString) {
  return depString.trim().split(depSplitPattern).filter(function (s) {
    return s.length > 0
  })
}

function arrayToObject(arr, warn, type) {
  warn('deprecatedArrayDependencies', type)
  var result = {}
  arr.filter(function (item) {
    return typeof item === 'string'
  }).forEach(function (item) {
    var parsed = parseDependencyString(item)
    result[parsed.name] = parsed.version
  })
  return result
}

function depObjectify(deps, type, warn) {
  if (!deps) {
    return {}
  }
  if (typeof deps === 'string') {
    deps = parseDependencyList(deps)
  }
  if (!Array.isArray(deps)) {
    return deps
  }
  return arrayToObject(deps, warn, type)
}

module.exports = {
  depObjectify: depObjectify,
  parseDependencyString: parseDependencyString,
  parseDependencyList: parseDependencyList,
  arrayToObject: arrayToObject,
}
