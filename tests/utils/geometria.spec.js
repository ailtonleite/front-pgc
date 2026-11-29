import { describe, expect, it } from 'vitest'
import { area, caixaEnvolvente, validarPoligono } from '@/utils/geometria'

const quadrado = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }, { x: 0, y: 10 }]

describe('area', () => {
  it('calcula a área de um quadrado', () => {
    expect(area(quadrado)).toBe(100)
  })

  it('é positiva nos dois sentidos dos vértices', () => {
    expect(area([...quadrado].reverse())).toBe(100)
  })

  it('calcula a área de um trapézio', () => {
    const trapezio = [{ x: 0, y: 0 }, { x: 8, y: 0 }, { x: 6, y: 4 }, { x: 2, y: 4 }]
    expect(area(trapezio)).toBe(24) // (8 + 4) / 2 * 4
  })

  it('é zero com os pontos alinhados', () => {
    expect(area([{ x: 0, y: 0 }, { x: 1, y: 1 }, { x: 2, y: 2 }, { x: 3, y: 3 }])).toBe(0)
  })
})

describe('validarPoligono', () => {
  it('aceita 4 pontos com área positiva', () => {
    expect(validarPoligono(quadrado)).toBeNull()
  })

  it('recusa quantidade de pontos diferente de 4', () => {
    expect(validarPoligono(quadrado.slice(0, 3))).toBe('A vaga deve ter exatamente 4 pontos.')
    expect(validarPoligono([...quadrado, { x: 5, y: 5 }])).toBe('A vaga deve ter exatamente 4 pontos.')
  })

  it('recusa valores que não são listas', () => {
    expect(validarPoligono(null)).toBe('A vaga deve ter exatamente 4 pontos.')
  })

  it('recusa polígono sem área', () => {
    const alinhados = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 2, y: 0 }, { x: 3, y: 0 }]
    expect(validarPoligono(alinhados)).toBe('O polígono da vaga deve ter área positiva.')
  })
})

describe('caixaEnvolvente', () => {
  it('contém todos os polígonos, com a margem padrão de 20', () => {
    const outro = [{ x: 30, y: 5 }, { x: 50, y: 5 }, { x: 50, y: 40 }, { x: 30, y: 40 }]
    expect(caixaEnvolvente([quadrado, outro])).toEqual({ x: -20, y: -20, largura: 90, altura: 80 })
  })

  it('aceita margem personalizada', () => {
    expect(caixaEnvolvente([quadrado], 0)).toEqual({ x: 0, y: 0, largura: 10, altura: 10 })
  })

  it('devolve caixa vazia sem polígonos', () => {
    expect(caixaEnvolvente([])).toEqual({ x: 0, y: 0, largura: 0, altura: 0 })
  })
})
