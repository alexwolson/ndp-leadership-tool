// src/components/SketchCallout.tsx
//
// Renders annotation text in Caveat (handwriting font) with a rough.js sketchy
// border drawn around it, plus an optional directional arrow — giving callout
// labels a "drawn on" feel against the clean UI beneath.

import { useEffect, useRef } from 'react'
import rough from 'roughjs'

type ArrowDir = 'up' | 'down' | 'none'

interface Props {
  children: string
  arrow?: ArrowDir
  /** Stroke + text color. Defaults to ember. */
  color?: string
  /** CSS rotate degrees — slight tilt for the hand-drawn feel. */
  rotate?: number
  /** Font size in px. Defaults to 16. */
  fontSize?: number
}

const PX = 12    // horizontal padding inside the rough box
const PY = 7     // vertical padding inside the rough box
const ARROW_H = 22  // arrow stem height (px extension beyond the box edge)

export function SketchCallout({ children, arrow = 'none', color = '#C85200', rotate = 0, fontSize = 16 }: Props) {
  const wrapRef  = useRef<HTMLDivElement>(null)
  const textRef  = useRef<HTMLSpanElement>(null)
  const svgRef   = useRef<SVGSVGElement>(null)

  function draw() {
    const text = textRef.current
    const svg  = svgRef.current
    if (!text || !svg) return

    // offsetWidth/Height give layout dimensions unaffected by CSS transforms
    const tw = text.offsetWidth
    const th = text.offsetHeight
    if (tw === 0 || th === 0) return

    const hasArrow = arrow !== 'none'
    const svgW = tw + PX * 2
    const svgH = th + PY * 2 + (hasArrow ? ARROW_H : 0)

    svg.setAttribute('width',  String(Math.ceil(svgW)))
    svg.setAttribute('height', String(Math.ceil(svgH)))

    // Position the SVG so it surrounds the text with PX/PY padding.
    // For arrow='up', extend upward (negative top); for 'down', the SVG just
    // grows downward naturally.
    svg.style.left = `-${PX}px`
    svg.style.top  = arrow === 'up' ? `-${PY + ARROW_H}px` : `-${PY}px`

    // Clear previous draw
    while (svg.firstChild) svg.removeChild(svg.firstChild)

    const rc = rough.svg(svg)

    // Vertical offset of the rectangle within the SVG
    const boxY = arrow === 'up' ? ARROW_H : 0

    // — Rough rectangle —
    svg.appendChild(rc.rectangle(2, boxY + 2, svgW - 4, th + PY * 2 - 4, {
      roughness:   1.8,
      stroke:      color,
      strokeWidth: 1.5,
      fill:        'none',
      bowing:      0.6,
    }))

    // — Arrow —
    if (arrow === 'up') {
      const cx = svgW / 2
      // Stem: from top of box upward
      svg.appendChild(rc.line(cx + 1, boxY + 1, cx, 5, {
        roughness: 0.9, stroke: color, strokeWidth: 1.5,
      }))
      // Arrowhead
      svg.appendChild(rc.line(cx, 5, cx - 5, 13, {
        roughness: 0.5, stroke: color, strokeWidth: 1.5,
      }))
      svg.appendChild(rc.line(cx, 5, cx + 5, 14, {
        roughness: 0.5, stroke: color, strokeWidth: 1.5,
      }))
    } else if (arrow === 'down') {
      const cx    = svgW / 2
      const stemY = boxY + th + PY * 2 - 2
      const tipY  = svgH - 4
      // Stem: from bottom of box downward
      svg.appendChild(rc.line(cx, stemY, cx - 1, tipY, {
        roughness: 0.9, stroke: color, strokeWidth: 1.5,
      }))
      // Arrowhead
      svg.appendChild(rc.line(cx - 1, tipY, cx - 6, tipY - 9, {
        roughness: 0.5, stroke: color, strokeWidth: 1.5,
      }))
      svg.appendChild(rc.line(cx - 1, tipY, cx + 5, tipY - 10, {
        roughness: 0.5, stroke: color, strokeWidth: 1.5,
      }))
    }
  }

  useEffect(() => {
    // Wait for Caveat to load so offsetWidth reflects the handwriting font.
    document.fonts.load(`500 ${fontSize}px 'Caveat'`).then(draw).catch(draw)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arrow, color, children, fontSize])

  return (
    <div
      ref={wrapRef}
      className="relative inline-block"
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      <svg
        ref={svgRef}
        style={{ position: 'absolute', pointerEvents: 'none' }}
        aria-hidden="true"
      />
      <span
        ref={textRef}
        style={{
          fontFamily:  "'Caveat', cursive",
          fontWeight:  500,
          fontSize:    `${fontSize}px`,
          color,
          lineHeight:  '1.2',
          display:     'inline-block',
          whiteSpace:  'nowrap',
          userSelect:  'none',
        }}
      >
        {children}
      </span>
    </div>
  )
}
