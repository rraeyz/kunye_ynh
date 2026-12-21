'use client'

import { useEffect, useRef } from 'react'

// Draw once. Only the compositor animates the finished texture.
export default function Galaxy({ accent }: { accent: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    let seed = 701
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
    ctx.clearRect(0, 0, 900, 900)
    const glow = ctx.createRadialGradient(450,450,0,450,450,390)
    glow.addColorStop(0, '#fffde6')
    glow.addColorStop(.09, accent + '88')
    glow.addColorStop(.55, accent + '16')
    glow.addColorStop(1, 'transparent')
    ctx.globalAlpha = 1
    ctx.fillStyle = glow
    ctx.fillRect(0,0,900,900)
    for (let i = 0; i < 23000; i++) {
      const r = 410 * Math.pow(random(), 1.5)
      const a = i % 3 * Math.PI * 2 / 3 + r * .014 + (random() - .5) * (i % 5 ? .88 : 6)
      const size = .5 + random() * 2.8
      ctx.fillStyle = i % 3 && r > 85 ? accent : '#fffde4'
      ctx.globalAlpha = random() * .9
      ctx.fillRect(450 + r * Math.cos(a) + random()*24 - 12, 450 + r * Math.sin(a) + random()*24 - 12, size, size)
    }
  }, [accent])
  return <div className="cosmic-sky" aria-hidden="true"><canvas width="900" height="900" ref={canvas} /></div>
}
