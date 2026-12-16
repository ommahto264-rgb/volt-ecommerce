const multer = require('multer')
module.exports = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 1024 * 1024, files: 1, fields: 10, fieldSize: 4000 },
})
