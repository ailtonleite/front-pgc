import { beforeEach, describe, expect, it } from 'vitest'
import { useEditorVagas } from '@/composables/useEditorVagas'

const pontos = (x) => [{ x, y: 0 }, { x: x + 10, y: 0 }, { x: x + 10, y: 10 }, { x, y: 10 }]

/** Desenha uma vaga com 4 cliques. */
function desenhar(editor, x = 0) {
  editor.novaVaga()
  for (const ponto of pontos(x)) editor.clicar(ponto)
}

describe('useEditorVagas', () => {
  let editor

  beforeEach(() => {
    editor = useEditorVagas()
  })

  describe('criar vaga com 4 cliques', () => {
    it('só cria a vaga no quarto clique', () => {
      editor.novaVaga()
      expect(editor.modo.value).toBe('desenho')

      for (const ponto of pontos(0).slice(0, 3)) editor.clicar(ponto)
      expect(editor.vagas.value).toHaveLength(0)
      expect(editor.pontosEmDesenho.value).toHaveLength(3)

      editor.clicar(pontos(0)[3])
      expect(editor.vagas.value).toHaveLength(1)
      expect(editor.vagas.value[0].poligono).toEqual(pontos(0))
      expect(editor.pontosEmDesenho.value).toEqual([])
    })

    it('volta ao modo seleção com a vaga nova selecionada e marca alteração', () => {
      desenhar(editor)
      const [nova] = editor.vagas.value
      expect(editor.modo.value).toBe('selecao')
      expect(editor.selecionada.value).toBe(nova.chave)
      expect(nova.id).toBeNull()
      expect(nova.preferencial).toBe(false)
      expect(editor.alterado.value).toBe(true)
    })

    it('sugere rótulos em sequência', () => {
      desenhar(editor, 0)
      desenhar(editor, 20)
      expect(editor.vagas.value.map((v) => v.rotulo)).toEqual(['A-01', 'A-02'])
    })

    it('ignora cliques fora do modo desenho', () => {
      editor.clicar({ x: 1, y: 1 })
      expect(editor.pontosEmDesenho.value).toEqual([])
      expect(editor.vagas.value).toHaveLength(0)
    })

    it('desfazerPonto e cancelarDesenho descartam pontos', () => {
      editor.novaVaga()
      editor.clicar({ x: 1, y: 1 })
      editor.clicar({ x: 2, y: 2 })
      editor.desfazerPonto()
      expect(editor.pontosEmDesenho.value).toEqual([{ x: 1, y: 1 }])
      editor.cancelarDesenho()
      expect(editor.pontosEmDesenho.value).toEqual([])
      expect(editor.modo.value).toBe('selecao')
    })
  })

  describe('arrastar vértice', () => {
    it('move o vértice arrastado até soltar', () => {
      desenhar(editor)
      const { chave } = editor.vagas.value[0]
      editor.alterado.value = false

      editor.iniciarArraste(chave, 2)
      editor.mover({ x: 15, y: 12 })
      expect(editor.vagas.value[0].poligono[2]).toEqual({ x: 15, y: 12 })
      expect(editor.selecionada.value).toBe(chave)
      expect(editor.alterado.value).toBe(true)

      editor.soltar()
      editor.mover({ x: 99, y: 99 })
      expect(editor.vagas.value[0].poligono[2]).toEqual({ x: 15, y: 12 })
    })

    it('não move nada sem arraste iniciado', () => {
      desenhar(editor)
      editor.mover({ x: 99, y: 99 })
      expect(editor.vagas.value[0].poligono).toEqual(pontos(0))
    })
  })

  describe('validação', () => {
    it('detecta rótulo repetido nas duas vagas', () => {
      desenhar(editor, 0)
      desenhar(editor, 20)
      const [a, b] = editor.vagas.value
      editor.renomear(b.chave, ' A-01 ') // espaços são ignorados na comparação

      expect(editor.erros.value).toEqual({ [a.chave]: 'Rótulo repetido.', [b.chave]: 'Rótulo repetido.' })
      expect(editor.valido.value).toBe(false)

      editor.renomear(b.chave, 'A-02')
      expect(editor.erros.value).toEqual({})
      expect(editor.valido.value).toBe(true)
    })

    it('exige rótulo e polígono com área', () => {
      desenhar(editor, 0)
      desenhar(editor, 20)
      const [a, b] = editor.vagas.value
      editor.renomear(a.chave, '  ')
      editor.iniciarArraste(b.chave, 1)
      editor.mover({ x: 20, y: 0 }) // vértices 0 e 1 coincidem
      editor.iniciarArraste(b.chave, 2)
      editor.mover({ x: 20, y: 0 })
      editor.iniciarArraste(b.chave, 3)
      editor.mover({ x: 20, y: 0 })

      expect(editor.erros.value[a.chave]).toBe('Informe o rótulo da vaga.')
      expect(editor.erros.value[b.chave]).toBe('O polígono da vaga deve ter área positiva.')
    })
  })

  describe('paraPayload', () => {
    it('envia o id das vagas existentes e omite o das novas', () => {
      editor.carregar([
        { id: 'v1', rotulo: 'A-01', poligono: pontos(0), preferencial: true, status: 'LIVRE' },
      ])
      desenhar(editor, 20)
      editor.renomear(editor.vagas.value[1].chave, '  A-02  ')

      expect(editor.paraPayload()).toEqual([
        { id: 'v1', rotulo: 'A-01', poligono: pontos(0), preferencial: true },
        { rotulo: 'A-02', poligono: pontos(20), preferencial: false },
      ])
    })

    it('envia só os campos do VagaIn, com cópias dos pontos', () => {
      editor.carregar([{ id: 'v1', rotulo: 'A-01', poligono: pontos(0), status: 'OCUPADA', camera_id: 'c' }])
      const [item] = editor.paraPayload()
      expect(Object.keys(item).sort()).toEqual(['id', 'poligono', 'preferencial', 'rotulo'])
      item.poligono[0].x = 999
      expect(editor.vagas.value[0].poligono[0].x).toBe(0)
    })

    it('reflete preferencial e remoções', () => {
      editor.carregar([
        { id: 'v1', rotulo: 'A-01', poligono: pontos(0) },
        { id: 'v2', rotulo: 'A-02', poligono: pontos(20) },
      ])
      expect(editor.alterado.value).toBe(false)

      editor.definirPreferencial('v2', true)
      editor.remover('v1')

      expect(editor.removidas.value).toBe(1)
      expect(editor.alterado.value).toBe(true)
      expect(editor.paraPayload()).toEqual([
        { id: 'v2', rotulo: 'A-02', poligono: pontos(20), preferencial: true },
      ])
    })
  })
})
