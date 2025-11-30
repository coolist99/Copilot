const fs = require('fs');
const path = require('path');
const { createWorker } = require('tesseract.js');
const fetch = require('node-fetch');

async function download(url, dest) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  const fileStream = fs.createWriteStream(dest);
  await new Promise((resolve, reject) => {
    res.body.pipe(fileStream);
    res.body.on('error', reject);
    fileStream.on('finish', resolve);
  });
}

(async () => {
  const arg = process.argv[2] || 'https://tesseract.projectnaptha.com/img/eng_bw.png';
  let imgPath = arg;
  let downloaded = false;

  if (/^https?:\/\//.test(arg)) {
    imgPath = path.join(__dirname, 'temp_image.png');
    console.log('Downloading image to', imgPath);
    await download(arg, imgPath);
    downloaded = true;
  }

  const worker = createWorker({ logger: m => console.log(m) });

  try {
    console.log('Starting tesseract worker...');
    await worker.load();
    await worker.loadLanguage('eng');
    await worker.initialize('eng');

    const { data: { text } } = await worker.recognize(imgPath);
    console.log('\n--- OCR Result ---\n');
    console.log(text);

    await worker.terminate();
  } catch (err) {
    console.error('Error during OCR:', err);
    process.exitCode = 1;
  } finally {
    if (downloaded) {
      try { fs.unlinkSync(imgPath); } catch(e){}
    }
  }
})();
