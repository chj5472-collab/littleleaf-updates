const { _electron: electron } = require('playwright-core');
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const fs = require('node:fs');
const { createHash } = require('node:crypto');

function verifyAssets(source, installed) {
  let count = 0;
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(installed, entry.name);
    if (entry.isDirectory()) count += verifyAssets(from, to);
    else {
      const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');
      assert.equal(digest(to), digest(from), from);
      count++;
    }
  }
  return count;
}

async function verify(executablePath) {
  const source = path.join(__dirname, '..', 'dist');
  console.log('Verified installed game files:', verifyAssets(source, path.join(path.dirname(executablePath), 'resources', 'dist')));
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'littleleaf-test-'));
  let app;
  async function launch() {
    app = await electron.launch({ executablePath, env: { ...process.env, LITTLELEAF_TEST_PROFILE: profile } });
    const page = await app.firstWindow();
    await page.locator('#titleStart').waitFor();
    assert.equal(page.url(), 'leaf://game/index.html');
    return page;
  }
  try {
    let page = await launch();
    for (const expected of [true, false]) {
      // F11 is handled by Electron's native window before renderer input.
      await app.evaluate(({ BrowserWindow }) => {
        const win = BrowserWindow.getAllWindows()[0];
        win.show();
        win.focus();
        win.webContents.focus();
      });
      const pid = app.process().pid;
      const command = `$ws = New-Object -ComObject WScript.Shell; if (!$ws.AppActivate(${pid})) { throw 'Cannot focus game window' }; Start-Sleep -Milliseconds 250; $ws.SendKeys('{F11}')`;
      require('node:child_process').execFileSync('powershell.exe', ['-NoProfile', '-Command', command]);
      const deadline = Date.now() + 8000;
      while (await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isFullScreen()) !== expected) {
        assert.ok(Date.now() < deadline, 'Native F11 should set fullscreen to ' + expected);
        await page.waitForTimeout(100);
      }
    }
    const duration = await page.evaluate(async () => {
      const bytes = await (await fetch('assets/music/fern-and-feather.mp3')).arrayBuffer();
      const ctx = new AudioContext();
      try { return (await ctx.decodeAudioData(bytes)).duration; }
      finally { await ctx.close(); }
    });
    assert.ok(duration > 0);
    await page.locator('#titleStart').click();
    await page.locator('#slotList button').first().click();
    await page.locator('[data-gender="female"]').click();
    await page.locator('#newCharacterName').fill('설치확인');
    await page.locator('#createCharacter').click();
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('little-leaf-v1'))?.characterCreated);
    await app.close();
    app = null;
    page = await launch();
    await page.locator('#titleStart').click();
    await page.locator('#slotList button').filter({ hasText: '설치확인' }).click();
    await page.locator('#enterSlot').click();
    await page.waitForFunction(() => started && custom.name === '설치확인' && custom.gender === 'female');
    console.log('PASS: title, fullscreen toggle, music decode, create, save, restart and resume.');
  } finally {
    if (app) await app.close();
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 });
  }
}
verify(process.argv[2]).catch(error => { console.error(error); process.exitCode = 1; });
