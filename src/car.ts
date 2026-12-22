/** Seitenansicht eines Kompaktwagens als Strichzeichnung. Jedes Teil mit data-teil lässt sich antippen und färbt sich gelb. */
const wheel = (x: number) => `
  <g data-teil="raeder">
    <circle class="tyre" cx="${x}" cy="318" r="66"/>
    <circle class="rim" cx="${x}" cy="318" r="47"/>
  </g>
  <g data-teil="bremsen">
    <circle class="disc" cx="${x}" cy="318" r="29"/>
    <path class="caliper" d="M${x + 13} 288a33 33 0 0 1 20 30l-13 2a20 20 0 0 0-12-19z"/>
  </g>
  <g class="spokes">${[0, 72, 144, 216, 288].map((a) => `<path d="M${x - 5} 309l-4-36M${x + 5} 309l4-36" transform="rotate(${a} ${x} 318)"/>`).join('')}<circle cx="${x}" cy="318" r="9"/></g>`;

export const car = `<svg class="car" viewBox="0 0 1200 470" aria-hidden="true" focusable="false">
  <path class="ground" d="M40 385H1160"/>
  <g data-teil="alles">
    <path class="body" d="M220 332H164c-20 0-28-8-29-26l-3-34c-1-18 4-30 16-38 14-10 30-18 48-23 62-17 142-27 222-30L528 98c18-11 40-17 66-20 82-8 176-6 246 6 28 5 50 16 68 34 26 25 50 52 74 76 14 14 22 26 24 44l4 48c1 22-4 36-20 44-6 3-14 2-24 2a80 80 0 1 0-152 0H372a80 80 0 1 0-152 0Z"/>
    <path class="glass" d="M452 180l88-72c16-11 36-16 58-18 32-3 66-4 96-4v92Z M712 86c52 0 98 3 130 11 20 5 36 14 50 28 16 16 30 33 42 49l-222 5Z"/>
    <path class="line" d="M418 181c-6 10-8 24-6 42l4 58c1 18 4 30 10 42M703 82v98c2 44 1 92-3 144M934 176c4 14 2 34-10 54-8 8-22 14-34 14M136 268c94-20 196-30 300-32M448 236c170-4 330-8 480-22M426 320h274M726 206h38M456 212h38M164 332c-12-8-14-20-13-32h42M1006 292c-14 6-30 8-44 8"/>
    <path class="mirror" d="M462 176c-2-14 6-22 20-22h12c6 0 8 4 8 10v14z"/>
    <path class="line" d="M150 236c22-2 46-8 66-20 4 12-2 24-14 30-16 7-36 8-52 6z"/>
    <path class="rear" d="M972 190c16 10 26 24 30 46l-26 4c-8-12-10-32-4-50z"/>
  </g>
  <g data-teil="oel">
    <path class="engine" d="M268 236v-26c0-5 3-8 8-8h18v-7h22v7h64c5 0 8 3 8 8v36"/>
    <path class="engine" d="M282 212h84M282 222h84M376 246V214"/>
  </g>
  ${wheel(296)}${wheel(886)}
  <g data-teil="leuchte">
    <circle class="lamp" cx="446" cy="200" r="17"/>
    <path class="lampsign" d="M446 191v11M446 206v2"/>
  </g>
  <g class="leads">
    <path data-lead="oel" d="M214 92v40l96 66"/>
    <path data-lead="leuchte" d="M420 60v96l20 26"/>
    <path data-lead="alles" d="M968 60v36l-62 26"/>
    <path data-lead="bremsen" d="M296 424v-88"/>
    <path data-lead="raeder" d="M886 424v-48"/>
  </g>
</svg>`;
