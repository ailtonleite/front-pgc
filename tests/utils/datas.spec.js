import { describe, expect, it } from 'vitest'
import { paraIsoLocal } from '@/utils/datas'

describe('paraIsoLocal', () => {
  it('usa o horário local, sem fuso nem conversão para UTC', () => {
    // Construída no horário local: o resultado deve repetir os mesmos números
    const data = new Date(2026, 9, 25, 14, 30, 5)
    expect(paraIsoLocal(data)).toBe('2026-10-25T14:30:05')
  })

  it('não termina com "Z" nem com deslocamento de fuso', () => {
    expect(paraIsoLocal(new Date())).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/)
  })

  it('completa com zeros e mantém a meia-noite no mesmo dia', () => {
    expect(paraIsoLocal(new Date(2026, 0, 1, 0, 0, 0))).toBe('2026-01-01T00:00:00')
  })

  it('difere de toISOString quando o fuso não é UTC', () => {
    const data = new Date(2026, 9, 25, 23, 0, 0)
    const iso = data.toISOString().slice(0, 19)
    if (data.getTimezoneOffset() === 0) expect(paraIsoLocal(data)).toBe(iso)
    else expect(paraIsoLocal(data)).not.toBe(iso)
  })
})
