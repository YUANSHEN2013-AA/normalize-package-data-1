var SPLIT_REGEX = /(:?[@\s><=])/

module.exports = parseDepString

function parseDepString (d) {
  d = d.trim().split(SPLIT_REGEX)
  var dn = d.shift()
  var dv = d.join('')
  dv = dv.trim()
  dv = dv.replace(/^@/, '')
  return { name: dn, version: dv }
}