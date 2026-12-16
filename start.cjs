const [major, minor] = process.versions.node.split('.').map(Number)
if (major < 22 || (major === 22 && minor < 13) || (major === 23 && minor < 4)) {
  console.error('Please use Node.js 22.13+ or Node.js 24.')
  process.exit(1)
}
process.env.VOLT_ROOT = __dirname
require('./run/server.cjs')
