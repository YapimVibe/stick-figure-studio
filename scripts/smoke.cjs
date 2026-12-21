const {chromium} = require('playwright');
const {pathToFileURL, fileURLToPath} = require('node:url');
const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROME});
  try {
    const page = await browser.newPage({offline:true});
    const errors = [];
    page.on('pageerror',e => errors.push(e.message));
    page.on('requestfailed',req => errors.push(req.url()));
    await page.goto(pathToFileURL(path.resolve('index.html')).href);
    const players = await page.locator('main a').evaluateAll(links => links.map(a=>a.href));
    assert.equal(new Set(players).size,10);
    players.push(await page.locator('header a').evaluate(a=>a.href));
    for (const url of players) {
      await page.goto(url);
      await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
      });
      assert.ok(await page.locator('canvas').count(),url);
      for (const link of await page.locator('a[href]').evaluateAll(links=>links.map(a=>a.href))) {
        if (link.startsWith('file:')) assert.ok(fs.existsSync(fileURLToPath(link)),link);
      }
      assert.deepEqual(errors,[],url+' '+errors.join(', '));
    }
    console.log('10 prova ve mimik kataloğu çevrimdışı açıldı.');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
