var parseDepString = require('./parse_dep_string')

module.exports = convertDepArray

function convertDepArray (deps) {
  var o = {}
  deps.filter(function (d) {
    return typeof d === 'string'
  }).forEach(function (d) {
    var parsed = parseDepString(d)
    o[parsed.name] = parsed.version
  })
  return o
}