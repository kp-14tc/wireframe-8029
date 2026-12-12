// Shared by the canvas, inspector and panel planner. Only physical surfaces use
// these studio reflections. Diagram strokes stay flat for readability.
const finishes = {
  alloy: ['#bfc3c6', '#d4d6d7', '#a3a7ab'],
  black: ['#484a4f', '#303134', '#252629', '#141519', '#242529'],
  graphite: ['#292a2c', '#141517', '#1c1c1f', '#08090b'],
  plastic: ['#55585b', '#3b3d40', '#343639', '#242529'],
  ivory: ['#ffffff', '#eeeDE9', '#c6c8c7', '#e1e2dd'],
  brass: ['#735332', '#f3dc9c', '#d7a968', '#936632'],
  orange: ['#ffcc75', '#ff9a30', '#fe8622', '#c24a08'],
  glass: ['#e2ecf760', '#dae4ee30', '#bccbd848'],
}
export function HardwareMaterials() {
  return (
    <defs>
      {Object.entries(finishes).map(([name, stops]) => (
        <linearGradient key={name} id={'wf-' + name} x1="0" x2="68%" y1="0" y2="100%">
          {stops.map((color, i) => (
            <stop key={i} offset={i / (stops.length - 1)} stopColor={color} />
          ))}
        </linearGradient>
      ))}
      <radialGradient id="wf-motor" cx=".47" cy=".4" r=".72">
        <stop stopColor="#333436" />
        <stop offset=".7" stopColor="#262729" />
        <stop offset="1" stopColor="#191a1d" />
      </radialGradient>
      <radialGradient id="wf-frost" cx=".5" cy=".5" r=".55">
        <stop stopColor="#d8e3f0" stopOpacity=".40" />
        <stop offset=".78" stopColor="#dce7f0" stopOpacity=".47" />
        <stop offset="1" stopColor="#e6eff8" stopOpacity=".78" />
      </radialGradient>
      <radialGradient id="wf-bore" cx=".46" cy=".36">
        <stop offset=".56" stopColor="#050607" />
        <stop offset=".84" stopColor="#17181a" />
        <stop offset="1" stopColor="#505055" />
      </radialGradient>
      <linearGradient id="wf-amber">
        <stop stopColor="#9f4c04" />
        <stop offset=".16" stopColor="#ffae08" />
        <stop offset=".25" stopColor="#ffe49c" />
        <stop offset=".36" stopColor="#ffbd22" />
        <stop offset=".78" stopColor="#ee8500" />
        <stop offset="1" stopColor="#8c3c04" />
      </linearGradient>
    </defs>
  )
}

export function Fastener({
  x,
  y,
  r = 2,
  bright = false,
}: {
  x: number
  y: number
  r?: number
  bright?: boolean
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${r})`}>
      <circle cy=".16" r="1.14" fill="#050607" opacity=".8" />
      <circle
        r="1"
        fill={bright ? 'url(#wf-alloy)' : 'url(#wf-black)'}
        stroke={bright ? '#cfd0d0' : '#6e7173'}
        strokeWidth=".08"
      />
      <path d="M-.48 0l.24-.42h.48l.24.42-.24.42h-.48z" fill="#08090a" stroke="#000" strokeWidth=".08" />
      <path
        d="M-.48 0l.24.42h.48l.24-.42"
        stroke="#fff"
        strokeOpacity=".42"
        fill="none"
        strokeWidth=".08"
      />
    </g>
  )
}
