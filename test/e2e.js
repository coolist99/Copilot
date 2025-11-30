const fs = require('fs');
const path = require('path');
const fetch = require('node-fetch');

async function waitForServer(url, timeout = 10000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      const res = await fetch(url);
      if (res.ok) return true;
    } catch (e) {}
    await new Promise(r => setTimeout(r, 500));
  }
  throw new Error('Server did not become available: ' + url);
}

(async () => {
  const publicDir = path.join(__dirname, '..', 'public');
  const imgPath = path.join(publicDir, 'test-image.png');
  const imgUrl = 'https://tesseract.projectnaptha.com/img/eng_bw.png';

  if (!fs.existsSync(imgPath)) {
    console.log('Downloading test image to', imgPath);
    const res = await fetch(imgUrl);
    if (!res.ok) throw new Error('Failed to download test image: ' + res.status);
    const buf = await res.buffer();
    fs.writeFileSync(imgPath, buf);
  } else {
    console.log('Test image exists:', imgPath);
  }

  const serverUrl = 'http://localhost:8080';
  console.log('Waiting for server', serverUrl);
  await waitForServer(serverUrl + '/', 15000);
  console.log('Server is up, launching Puppeteer...');

  const puppeteer = require('puppeteer');
  // Try to find a system Chrome/Chromium executable on macOS to avoid
  // downloading Chromium. Fall back to default launch if not found.
  const possiblePaths = [
    process.env.CHROME_BIN,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary'
  ].filter(Boolean);

  const { existsSync } = require('fs');
  let launchOptions = { headless: true };
  const found = possiblePaths.find(p => existsSync(p));
  if (found) {
    console.log('Using system Chrome at', found);
    launchOptions.executablePath = found;
  } else {
    console.log('No system Chrome found; attempting default Puppeteer launch (may fail if Chromium not installed)');
  }

  const browser = await puppeteer.launch(launchOptions);
  const page = await browser.newPage();
  page.setDefaultTimeout(60_000);

  await page.goto(serverUrl, { waitUntil: 'networkidle2' });

  // Upload file
  const fileInput = await page.$('input[type=file]');
  await fileInput.uploadFile(imgPath);
  console.log('Uploaded file:', imgPath);

  // Click run
  await page.click('#run');
  console.log('Clicked run, waiting for result...');

  // Wait until textarea has content or timeout
  await page.waitForFunction(() => {
    const ta = document.getElementById('result');
    return ta && ta.value && ta.value.trim().length > 5;
  }, { timeout: 120_000 });

  console.log('OCR result appears in textarea.');

  // Extract PDF as data URL from window.lastPdfBlob
  const dataUrl = await page.evaluate(() => {
    return new Promise((resolve, reject) => {
      if (!window.lastPdfBlob) return reject('lastPdfBlob not found');
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = (e) => reject(e);
      reader.readAsDataURL(window.lastPdfBlob);
    });
  });

  if (!dataUrl || !dataUrl.startsWith('data:application/pdf;base64,')) {
    throw new Error('Did not receive PDF data URL');
  }

  const base64 = dataUrl.split(',')[1];
  const outPath = path.join(__dirname, 'e2e-output.pdf');
  fs.writeFileSync(outPath, Buffer.from(base64, 'base64'));
  console.log('Saved PDF to', outPath);

  await browser.close();
  console.log('Puppeteer done.');
})();
