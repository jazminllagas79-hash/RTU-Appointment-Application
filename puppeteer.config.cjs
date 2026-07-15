// Tells Puppeteer to download/cache Chrome inside the project directory
// (./.cache/puppeteer) instead of the OS home directory (~/.cache/puppeteer).
//
// This matters specifically for Render: their build step and the actual
// running container don't share $HOME, so anything Puppeteer downloads to
// the default home-directory cache during `npm install` is gone by the
// time the server actually starts — causing "Could not find Chrome" at
// runtime even though the build log showed no errors. Keeping the cache
// inside the project directory means it's included in whatever Render
// carries over from build to deploy.
//
// Puppeteer reads this file automatically (no code changes needed
// elsewhere) — see src/pdfGatePass.js, which just calls puppeteer.launch()
// and lets Puppeteer resolve the browser location using this config.

const { join } = require('path');

/** @type {import("puppeteer").Configuration} */
module.exports = {
  cacheDirectory: join(__dirname, '.cache', 'puppeteer')
};
