import dynamic from 'next/dynamic'
import type { Design, Options } from '@/lib/designs'
import LinkButton from '../LinkButton'

const Galaxy = dynamic(() => import('./Galaxy'))
type Spot = { id: number; type: string; title: string; password: string; passwordHint: string; url: string }

export default function Scene({ design, options, children, links, spots, hasContent, projects }: {
  design: Exclude<Design,'classic'>; options: Options; children: React.ReactNode
  links: Spot[]; spots: number[]; hasContent: boolean; projects: boolean
}) {
  const targets = links.filter(l => ['link','portfolio','product','donation','contact'].includes(l.type) && (l.url || l.type === 'contact'))
  const automatic = targets.filter(l => !spots.includes(l.id))
  return (
    <header className="design-scene" data-motion={options.motion}>
      <div className="scene-profile">
        {children}
        {hasContent && <a className="scene-cta" href="#page-blocks">{projects ? 'Projelerim' : 'Bağlantılar'} ↓</a>}
      </div>
      {design === 'cosmic' && <Galaxy accent={options.accent} />}
      {design === 'room' && <div className="pixel-stage">
        {spots.map((id, i) => {
          const l = id ? targets.find(t => t.id === id) : automatic.shift()
          if (!l) return null
          return <div key={i} className={'pixel-spot spot-' + i}>
            <LinkButton title={l.title} url={l.password ? '' : l.url} icon="" type={l.type}
              linkId={l.id} variant="spot" hasPassword={!!l.password} passwordHint={l.passwordHint} />
          </div>
        })}
      </div>}
    </header>
  )
}
