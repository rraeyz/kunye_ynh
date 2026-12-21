import { designs, isDesign, type Settings } from '@/lib/designs'
import { FONT_FAMILIES } from '@/lib/themes'

export type Choice = { id: number; type: string; title: string }
const selectClass = 'block w-full min-w-0 rounded-lg border border-gray-700 bg-dark-bg p-3 text-sm text-white mt-2'

export default function DesignGallery({ value, change, links }: {
  value: Settings; change: (settings: Settings) => void; links: Choice[]
}) {
  const id = value.desktop
  const edit = id === 'classic' && value.mobile ? value.mobile : id
  const style = value.styles[edit]
  const update = (patch: Partial<typeof style>) =>
    change({ ...value, styles: { ...value.styles, [edit]: { ...style, ...patch } } })
  const preview = (mobile: boolean) => '/?designPreview=' + encodeURIComponent(JSON.stringify({
    ...value, desktop: mobile && value.mobile ? value.mobile : id, mobile: '',
  }))
  return (
    <section className="rounded-xl border border-gray-800 bg-dark-card p-4 sm:p-6 space-y-4">
      <h3 className="font-semibold text-lg text-white">Tasarım galerisi</h3>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {designs.map(d => (
          <button key={d.id} type="button" aria-pressed={id === d.id}
            onClick={() => change({ ...value, desktop: d.id })}
            className={`min-w-0 overflow-hidden text-left border-2 rounded-xl bg-dark-bg ${id === d.id ? 'border-purple-400' : 'border-gray-800'}`}>
            <span aria-hidden="true" className="block h-24 bg-cover bg-center" style={{
              backgroundImage: d.id === 'classic' ? 'linear-gradient(125deg,#261343,#8147ab,#312445)' :
                d.id === 'cosmic' ? 'radial-gradient(ellipse at center,#fff,#a7bd42 4%,#262b15 22%,#090a0b 60%)' :
                  'url(/designs/' + d.id + '.webp)',
            }} />
            <span className="block p-3 text-white font-semibold">{d.name} {id === d.id && '✓'}
              <span className="block text-sm text-gray-400 font-normal">{d.description}</span>
            </span>
          </button>
        ))}
      </div>
      <label className="block text-gray-200">Telefon tasarımı
        <select className={selectClass} value={value.mobile} onChange={e => change({ ...value, mobile: isDesign(e.target.value) ? e.target.value : '' })}>
          <option value="">Aynı tasarımı kullan</option>
          {designs.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
      </label>
      {edit !== 'classic' && <fieldset className="space-y-3 min-w-0">
        <legend>{designs.find(d => d.id === edit)?.name} ayarları</legend>
        <label className="flex gap-3 items-center">Vurgu rengi
          <input type="color" value={style.accent} onChange={e => update({ accent: e.target.value })} />
        </label>
        <label className="block">Yazı tipi
          <select className={selectClass} value={style.font} onChange={e => update({ font: e.target.value })}>
            {FONT_FAMILIES.map(f => <option key={f.value} value={f.value}>{f.label}</option>)}
          </select>
        </label>
        <label className="flex gap-2"><input type="checkbox" checked={style.motion} onChange={e => update({ motion: e.target.checked })} /> Sahne hareketleri</label>
      </fieldset>}
      {[id, value.mobile].includes('room') && <div className="space-y-3">
        <p className="text-sm text-gray-400">Otomatik seçim görünür bağlantıları sırayla kullanır. Gizli veya süresi dolmuş seçimler gösterilmez.</p>
        {['Kitaplık', 'Bilgisayar', 'Teleskop'].map((label, i) =>
          <label className="block" key={label}>{label}
            <select className={selectClass} value={value.spots[i]} onChange={e => change({ ...value, spots: value.spots.map((n, j) => i === j ? Number(e.target.value) : n) })}>
              <option value={0}>Otomatik</option>
              {links.filter(l => ['link','portfolio','product','donation','contact'].includes(l.type)).map(l =>
                <option key={l.id} value={l.id}>{l.title}</option>)}
            </select>
          </label>)}
      </div>}
      <div className="flex flex-wrap gap-4 text-purple-300 underline">
        <a target="_blank" rel="noopener noreferrer" href={preview(false)}>Tasarımı önizle ↗</a>
        {value.mobile && <a target="_blank" rel="noopener noreferrer" href={preview(true)}>Telefon temasını önizle ↗</a>}
      </div>
      <p className="text-sm text-gray-400">Önizleme kaydedilmiş içeriklerle açılır. Aşağıdaki hazır renk ve arka plan ayarları Classic için saklanır. Diğer tasarımları düzenlemek için kartlarına dokun.</p>
    </section>
  )
}
