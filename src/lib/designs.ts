import { FONT_FAMILIES } from './themes'

export const designs = [
  { id: 'classic', name: 'Classic', description: 'Orijinal profil ve blok düzeni', accent: '#a855f7' },
  { id: 'observatory', name: 'Observatory', description: 'Dağ manzarası ve tam genişlikte profil', accent: '#50efbd' },
  { id: 'room', name: 'Pixel Room', description: 'Etkileşimli kitaplık, bilgisayar ve teleskop', accent: '#16f1ff' },
  { id: 'cosmic', name: 'Cosmic Portfolio', description: 'Sarmal galaksi ve proje vitrini', accent: '#ceff32' },
] as const

export type Design = typeof designs[number]['id']
export const isDesign = (value: unknown): value is Design => designs.some(d => d.id === value)
export type Options = { accent: string; font: string; motion: boolean }
export type Settings = {
  desktop: Design
  mobile: Design | ''
  styles: Record<Design, Options>
  spots: number[]
}

export function readDesigns(raw: unknown): Settings {
  let parsed
  try { parsed = JSON.parse(typeof raw === 'string' && raw.length < 4096 ? raw : '{}') } catch { parsed = {} }
  const styles = {} as Settings['styles']
  for (const d of designs) {
    const s = parsed?.styles?.[d.id]
    styles[d.id] = {
      accent: typeof s?.accent === 'string' && /^#[0-9a-f]{6}$/i.test(s.accent) ? s.accent : d.accent,
      font: FONT_FAMILIES.some(f => f.value === s?.font) ? s.font : 'Inter',
      motion: s?.motion !== false,
    }
  }
  return {
    desktop: isDesign(parsed?.desktop) ? parsed.desktop : 'classic',
    mobile: isDesign(parsed?.mobile) ? parsed.mobile : '',
    styles,
    spots: [0, 1, 2].map(i => {
      const id = parsed?.spots?.[i]
      return Number.isSafeInteger(id) && id > 0 ? id : 0
    }),
  }
}
