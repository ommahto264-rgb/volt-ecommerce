function check(ok, message, status = 400) {
  if (!ok) throw Object.assign(new Error(message), { status })
}
function field(v, label, min = 1, max = 100) {
  check(
    typeof v === 'string' && v.trim().length >= min && v.trim().length <= max,
    'Check ' + label + ' (' + min + '–' + max + ' characters).',
  )
  return v.trim()
}
function number(v, label = 'item ID', min = 1, max = 2147483647) {
  check(
    (typeof v === 'number' || typeof v === 'string') &&
      /^\d+$/.test(String(v)) &&
      +v >= min &&
      +v <= max,
    'Invalid ' + label + '.',
  )
  return Number(v)
}
const qty = (v) => number(v, 'quantity', 1, 99)
const categories = ['Audio', 'Wearables', 'Cameras', 'Computing', 'Accessories']
module.exports = { check, field, number, qty, categories }
