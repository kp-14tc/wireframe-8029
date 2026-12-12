// Approximate printed marks in face coordinates. Paths keep the small stencil
// cuts and extended lettering intact at arbitrary board zoom and rotation.
export function RevMark({ x, y, width }: { x: number; y: number; width: number }) {
  return (
    <g transform={`translate(${x - width / 2} ${y}) scale(${width / 36})`} fill="#f6f6f4">
      <g transform="translate(4 0) skewX(-24)">
        <path
          fillRule="evenodd"
          d="M0 10V0H9Q12 0 12 3.2Q12 5.8 9.2 6.3L12.4 10H8.3L4 4.4H8Q9 4.4 9 3.4Q9 2.5 8 2.5H3V10Z"
        />
        <path d="M13 0H24L25 2.5H13ZM13 3.8H21V6.2H13ZM13 7.5H23L24 10H13Z" />
        <path d="M21.5 0H25L29 6.9 33.2 0H36.6L30.4 10H27.4Z" />
      </g>
      <text
        x="18"
        y="15"
        textAnchor="middle"
        textLength="33"
        lengthAdjust="spacingAndGlyphs"
        fontSize="3.5"
        fontWeight="600"
        fontFamily="var(--font-sans)"
      >
        ROBOTICS
      </text>
    </g>
  )
}

export function TalonMarks() {
  return (
    <g>
      <g transform="translate(52 48) scale(1 .85)" fill="#c3d62d" fillRule="evenodd">
        <path d="M0 0H11V2H6.6V10H4.4V2H0Z M10 10L16 0H18.2L24 10H21.3L17 2.6L14.7 6.4H18L19.2 8.4H13.5L12.6 10Z" />
        <path d="M25 0H27.4V8H35V10H25ZM38 0H46Q48 0 48 2V8Q48 10 46 10H38Q36 10 36 8V2Q36 0 38 0ZM38.4 2V8H45.6V2Z" />
        <path d="M50 10V0H52.4L60 7V0H62.3V10H60L52.3 3V10Z" />
      </g>
      <path
        transform="translate(117 48) scale(.78 .85) skewX(-10)"
        fill="#f2f3f2"
        d="M0 0H10V2H0ZM0 4H8V6H2.3V10H0ZM10 0H13L16 3.5L19 0H22L17.5 5L22 10H19L16 6.5L13 10H10L14.5 5Z"
      />
      <path
        transform="translate(72 66)"
        fill="#1675ac"
        stroke="#0f4767"
        strokeWidth=".3"
        fillRule="evenodd"
        d="M0 0H2.7L4.3 5.5L6 1.5H8L9.7 5.5L11.2 0H14L11 9H8.6L7 5L5.4 9H3ZM16 0H24V2.2H17.4V6.8H24V9H16L15 8V1ZM25.5 0H35L36 1V5.3L35 6.3H28V9H25.5ZM28 2V4.2H33.5V2Z"
      />
    </g>
  )
}

export function CtrMark({ x, y, width }: { x: number; y: number; width: number }) {
  return (
    <g transform={`translate(${x - width / 2} ${y}) scale(${width / 43})`}>
      <path
        transform="translate(4 0) skewX(-20)"
        fill="#b4d443"
        stroke="#f6f7e8"
        strokeWidth=".85"
        strokeLinejoin="round"
        fillRule="evenodd"
        d="M2 0H13V2.8H3.3V7.2H13V10H2Q0 10 0 8V2Q0 0 2 0ZM14.4 0H27.4V2.8H22.5V10H19.3V2.8H14.4ZM29 10V0H40Q42 0 42 2V4.3Q42 6.3 40 6.3H37L42.3 10H37.4L32 5.8V10ZM32 2.6V4H39V2.6Z"
      />
      <path d="M0 12H43" stroke="#c4d865" strokeWidth=".7" />
      <text
        x="21.5"
        y="17"
        textAnchor="middle"
        textLength="39"
        lengthAdjust="spacingAndGlyphs"
        fontWeight="600"
        fontSize="4.5"
        fontFamily="var(--font-sans)"
        fill="#f7f6f2"
      >
        ELECTRONICS
      </text>
    </g>
  )
}
