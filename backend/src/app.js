// Vercel's automatic Express detector looks for this conventional filename.
// The TypeScript build produces the real application in dist/application.js.
module.exports = require('../dist/application.js').default;
