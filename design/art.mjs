// Original vector artwork for the sample briefs. Each view renders one illustration.
const series = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('')
const svg = (box, content) =>
  '<svg class="art" viewBox="' + box + '" aria-hidden="true" focusable="false">' + content + '</svg>'

export function poster() {
  const group = series(14, i => '<ellipse cx="200" cy="200" rx="' + (183 - 9 * i) +
    '" ry="' + (75 - 4 * i) + '" transform="rotate(' + (i * 5) + ' 200 200)"/>')
  return svg('0 0 400 400',
    '<rect width="400" height="400" fill="var(--bpw-accent)"/>' +
    '<g fill="none" stroke="var(--bpw-on-accent)" stroke-width="3.5">' +
    series(3, i => '<g transform="rotate(' + (i * 60) + ' 200 200)">' + group + '</g>') +
    '</g><circle cx="200" cy="200" r="18" fill="var(--bpw-on-accent)"/>')
}

export function lamp(index) {
  const colors = [['#ffae71','#e0551f','#742817'], ['#e5e2cf','#a4b194','#374338']]
  const [hi, mid, lo] = colors[index]
  return svg('0 0 400 430', `
    <defs>
      <linearGradient id="wall" x2="1" y2="1"><stop stop-color="#ece6d9"/><stop offset="1" stop-color="#cdc3b4"/></linearGradient>
      <linearGradient id="enamel"><stop stop-color="${lo}"/><stop offset=".13" stop-color="${mid}"/><stop offset=".33" stop-color="${hi}"/><stop offset=".62" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></linearGradient>
      <radialGradient id="dome" cx=".3" cy=".16" r=".85"><stop stop-color="${hi}"/><stop offset=".59" stop-color="${mid}"/><stop offset="1" stop-color="${lo}"/></radialGradient>
      <radialGradient id="shade"><stop stop-color="#423426" stop-opacity=".6"/><stop offset="1" stop-color="#473723" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="400" height="430" fill="url(#wall)"/>
    <path d="M0 0h215L0 290Z" fill="#f7eddc" opacity=".45"/>
    <ellipse cx="253" cy="378" rx="184" ry="39" fill="url(#shade)"/>
    <path d="M223 358C272 384 349 347 409 379" fill="none" stroke="#3f342a" stroke-width="4"/>
    <ellipse cx="195" cy="361" rx="108" ry="23" fill="${lo}"/>
    <path d="M89 361c7-34 81-23 86-58V169h40v134c5 35 79 24 86 58q-103 34-212 0" fill="url(#enamel)"/>
    <path d="M87 355Q191 383 301 355" fill="none" stroke="${hi}" stroke-width="2"/>
    <path d="M36 199a159 146 0 0 1 318 0Q197 229 36 199" fill="url(#dome)"/>
    <ellipse cx="195" cy="200" rx="159" ry="15" fill="${lo}"/>
    <ellipse cx="195" cy="198" rx="151" ry="11" fill="#ffe7b3"/>
    <path d="M36 195Q195 169 354 195v6Q195 179 36 201" fill="url(#dome)"/>
    <path d="M278 207v68" stroke="#65432a" stroke-width="2"/><circle cx="278" cy="279" r="6" fill="#573c29"/>`)
}

export function wheel() {
  return svg('0 0 400 310', `
    <rect width="400" height="310" fill="var(--bpw-accent)"/>
    <g stroke="var(--bpw-on-accent)" fill="none">
      <circle cx="206" cy="190" r="144" stroke-width="18"/>
      <circle cx="206" cy="190" r="129" stroke-width="4"/>
      ${series(32, i => '<path transform="rotate(' + 11.25*i + ' 206 190)" d="M206 62l' +
          (i%2 ? 12 : -12) + ' 128" stroke-width="1.6"/>')}
      <path d="M204 190L129-15" stroke-width="16"/><circle cx="206" cy="190" r="19" fill="var(--bpw-accent)" stroke-width="5"/>
      <path d="M0 110L149 37M0 285L152 42" stroke-width="12"/>
    </g><circle cx="206" cy="190" r="6" fill="var(--bpw-on-accent)"/>`)
}

export function shore() {
  const waves = series(43, i => '<path d="M' + (i*73%305) + ' ' + (194+i*2.9) + 'h' + (17+(i*43)%176) + '"/>')
  const pines = series(23, i => '<path transform="translate(' + (440+14*i) + ' ' + (184-i*3) +
    ') scale(' + (.4+(i*7%12)/15) + ')" d="M0 0v-110L-9-76h5l-11 26h6l-12 30H0Zm1 0v-110l9 35H6l11 26H9l13 30H0Z"/>')
  return svg('0 0 720 320', `
    <rect width="720" height="320" fill="#e1d8b8"/>
    <circle cx="189" cy="114" r="73" fill="#d25a31"/>
    <path fill="#99a18b" d="M0 96L61 118L103 110L142 142L192 153L278 122L343 144L479 68L529 77L605 36L720 52V227H0Z"/>
    <path fill="#597769" d="M0 144L116 166L213 153L324 163L420 130L514 132L663 85L720 88V224H0Z"/>
    <path fill="#9eafa0" d="M0 185H720V320H0Z"/>
    <g stroke="#f4e6c5" stroke-width="2">${waves}</g>
    <g fill="#213f36">${pines}<path d="M720 94L611 120L434 169L309 190L395 210L588 229L410 244L346 274L158 320H720Z"/></g>
    <path fill="#102c24" d="M720 184L582 196L536 233L461 248L401 289L306 320H720Z"/>
    <path stroke="#29392b" stroke-width="3" fill="none" d="M302 53q15-4 19 6 4-10 18-13M359 25q11-3 15 4 3-7 12-9"/>`)
}
