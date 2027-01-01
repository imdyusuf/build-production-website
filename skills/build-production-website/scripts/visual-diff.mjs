// Decode only our PNG captures in a blank, isolated browser context. No image dependency.
export async function diffImages(blank, reference, current) {
  const result = await blank.evaluate(async sources => {
    const [before, after] = await Promise.all(sources.map(async source => {
      const img = new Image()
      img.src = 'data:image/png;base64,' + source
      await img.decode()
      return img
    }))
    const width = Math.max(before.width, after.width)
    const height = Math.max(before.height, after.height)
    if (width * height > 16000000) throw Error('Image exceeds the comparison limit.')
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    function read(img) {
      ctx.clearRect(0, 0, width, height)
      ctx.drawImage(img, 0, 0)
      return ctx.getImageData(0, 0, width, height).data
    }
    const a = read(before), b = read(after)
    const output = ctx.createImageData(width, height)
    let pixels = 0, left = width, top = height, right = -1, bottom = -1
    for (let i = 0; i < a.length; i += 4) {
      const x = i / 4 % width, y = Math.floor(i / 4 / width)
      const changed = a[i] !== b[i] || a[i+1] !== b[i+1] || a[i+2] !== b[i+2] || a[i+3] !== b[i+3]
      if (changed) {
        pixels++
        left = Math.min(left, x)
        top = Math.min(top, y)
        right = Math.max(right, x)
        bottom = Math.max(bottom, y)
      }
      const shade = 170 + (b[i] * .22 + b[i+1] * .71 + b[i+2] * .07) * .33
      output.data[i] = changed ? 207 : shade
      output.data[i+1] = changed ? 0 : shade
      output.data[i+2] = changed ? 89 : shade
      output.data[i+3] = 255
    }
    ctx.putImageData(output, 0, 0)
    return {
      pixels, bounds: pixels ? { left, top, right, bottom } : null,
      dimensionsChanged: before.width !== after.width || before.height !== after.height,
      png: canvas.toDataURL('image/png').split(',')[1],
    }
  }, [reference, current].map(b => b.toString('base64')))
  return { ...result, png: Buffer.from(result.png, 'base64') }
}

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;')

export function reviewHtml(report) {
  const cards = report.results.map(row => {
    const photos = Object.entries(row.images).map(([label, file]) =>
      '<figure><figcaption>' + label + '</figcaption><a href="' + escape(file) + '"><img src="' +
      escape(file) + '" loading="lazy" alt="Open ' + label + ' image for ' + escape(row.id) +
      ' at full size"></a></figure>').join('')
    const changes = Number.isInteger(row.pixels)
      ? '<p>' + row.pixels + ' changed pixels, allowance ' + row.maxDiffPixels + '.</p>' : ''
    return '<article><h2>' + escape(row.id) + ' · ' + escape(row.route) + ' · ' + row.width +
      ' px <span class="' + row.status + '">' + row.status + '</span></h2>' + changes +
      (row.issues.length ? '<ul>' + row.issues.map(issue => '<li>' + escape(issue) + '</li>').join('') + '</ul>' : '') +
      '<div>' + photos + '</div></article>'
  }).join('')
  return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
    '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src \'self\'; style-src \'unsafe-inline\'">' +
    '<title>Visual comparison</title><style>body{margin:3vw auto;padding:16px;max-width:1440px;background:#f5f6f3;color:#172721;font:16px/1.55 system-ui;overflow-wrap:anywhere}article{border-top:1px solid #acb6b0;padding:8px 0 36px}article div{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,285px),1fr));gap:18px}figure{margin:0}img{width:100%;max-height:80vh;object-fit:contain;object-position:top;background:#fff}span,figcaption{font:bold 15px/2.5 monospace}span{padding:4px 10px;background:#d2eede}.failed{background:#ffd7e5}.blocked{background:#ffebc2}</style>' +
    '<main><h1>Visual comparison</h1><p>' + escape(report.revision) + ' · ' + report.passed +
    ' of ' + report.total + ' passed · ' + report.failed + ' failed · ' + report.blocked +
    ' blocked</p><p>Pink marks changed pixels. Open any image at full size. Keep captures private.</p>' + cards + '</main></html>'
}
