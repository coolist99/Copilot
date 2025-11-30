# OCR Node Demo (tesseract.js)

这是一个最小的 Node.js OCR 演示项目，基于 `tesseract.js`。

快速开始：

1. 进入项目目录：

```bash
cd /Users/hash/Project/Copilot/ocr-node-tesseract
```

2. 安装依赖：

```bash
npm install
```

3. 运行示例：

- 使用默认示例图片（英文）：

```bash
npm start
```

- 识别指定图片 URL：

```bash
node index.js https://tesseract.projectnaptha.com/img/eng_bw.png
```

- 识别本地图片文件：

```bash
node index.js ./my-image.png
```

说明：
- 默认示例使用 `eng` 语言包。要识别中文，可将 `await worker.loadLanguage('chi_sim')` 与 `await worker.initialize('chi_sim')` 替换为简体中文（注意：首次下载语言数据需要一些时间）。
- `tesseract.js` 会在运行时自动下载语言文件。

如需我替你把项目克隆到其他位置、切换到中文识别（示例代码修改），或运行一次 OCR 验证，请告诉我。

前端演示（浏览器）

1. 打开演示页面（推荐通过本地静态服务器以避免浏览器对 worker 的跨域限制）：

```bash
cd /Users/hash/Project/Copilot/ocr-node-tesseract
npm run serve
# 然后在浏览器打开 http://localhost:8080
```

2. 页面功能：
- 上传 PNG/JPG 图片
- 选择识别语言（英文/简体中文/中英混合）
- 识别后生成 PDF（第一页为原图，第二页为识别文本），并提供下载

说明：浏览器端使用 `tesseract.js` 与 `jsPDF`（CDN 引入），第一次识别时会下载语言数据，可能需要一些时间。