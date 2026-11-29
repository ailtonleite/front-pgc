import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import { createVuetify } from 'vuetify'
import MapaVagas from '@/components/mapa/MapaVagas.vue'

const quadrado = (x) => [{ x, y: 0 }, { x: x + 100, y: 0 }, { x: x + 100, y: 100 }, { x, y: 100 }]

const VAGAS = [
  { id: 'v1', rotulo: 'A-01', status: 'LIVRE', poligono: quadrado(0) },
  { id: 'v2', rotulo: 'A-02', status: 'OCUPADA', poligono: quadrado(120), preferencial: true },
  { id: 'v3', rotulo: 'A-03', status: 'DESCONHECIDA', poligono: quadrado(240) },
]

function montar(props = {}) {
  return mount(MapaVagas, {
    props: { vagas: VAGAS, ...props },
    global: { plugins: [createVuetify()] },
  })
}

describe('MapaVagas', () => {
  it('renderiza um grupo por vaga, com o polígono nos pontos da vaga', () => {
    const wrapper = montar()
    const grupos = wrapper.findAll('g.vaga')
    expect(grupos).toHaveLength(3)
    expect(grupos[0].find('polygon.vaga__fundo').attributes('points')).toBe('0,0 100,0 100,100 0,100')
    expect(grupos.map((g) => g.find('text').text())).toEqual(['A-01', 'A-02', 'A-03'])
  })

  it('descreve cada vaga no aria-label: rótulo, preferencial, status e "sua vaga"', () => {
    const wrapper = montar({ vagaDestacada: 'v3' })
    expect(wrapper.findAll('g.vaga').map((g) => g.attributes('aria-label'))).toEqual([
      'Vaga A-01, livre',
      'Vaga A-02, preferencial, ocupada',
      'Vaga A-03, desconhecida, sua vaga',
    ])
  })

  it('não indica o status só pela cor: ocupada e desconhecida têm padrão', () => {
    const wrapper = montar()
    const comPadrao = wrapper.findAll('g.vaga').map((g) => g.find('polygon.vaga__padrao').exists())
    expect(comPadrao).toEqual([false, true, true])
  })

  it('interativo: vagas focáveis como botão; emite selecionar no clique, Enter e Espaço', async () => {
    const wrapper = montar({ interativo: true })
    const grupo = wrapper.findAll('g.vaga')[1]
    expect(grupo.attributes('role')).toBe('button')
    expect(grupo.attributes('tabindex')).toBe('0')

    await grupo.trigger('click')
    await grupo.trigger('keydown', { key: 'Enter' })
    await grupo.trigger('keydown', { key: ' ' })

    const eventos = wrapper.emitted('selecionar')
    expect(eventos).toHaveLength(3)
    expect(eventos[0][0]).toMatchObject({ id: 'v2', rotulo: 'A-02' })
  })

  it('não interativo: sem foco e sem evento', async () => {
    const wrapper = montar()
    const grupo = wrapper.find('g.vaga')
    expect(grupo.attributes('role')).toBe('img')
    expect(grupo.attributes('tabindex')).toBeUndefined()

    await grupo.trigger('click')
    expect(wrapper.emitted('selecionar')).toBeUndefined()
  })

  it('usa a imagem da câmera como fundo só quando recebe url e dimensões', () => {
    expect(montar().find('image').exists()).toBe(false)
    const comFundo = montar({ urlFundo: 'blob:frame', largura: 640, altura: 360 })
    expect(comFundo.find('image').attributes('href')).toBe('blob:frame')
    expect(comFundo.find('svg').attributes('viewBox')).toBe('0 0 640 360')
  })
})
