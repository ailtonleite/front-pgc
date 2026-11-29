import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useOcupacaoStore } from '@/stores/ocupacao'
import * as ocupacaoApi from '@/api/ocupacao'

vi.mock('@/api/ocupacao', () => ({ estadoAtual: vi.fn() }))

const poligono = [{ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 1, y: 1 }, { x: 0, y: 1 }]
const vaga = (id, rotulo, status, cameraId, extras = {}) =>
  ({ id, rotulo, status, camera_id: cameraId, poligono, ...extras })

const VAGAS = [
  vaga('v1', 'A-10', 'LIVRE', 'cam-1'),
  vaga('v2', 'A-2', 'OCUPADA', 'cam-1', { preferencial: true }),
  vaga('v3', 'B-01', 'DESCONHECIDA', 'cam-2'),
  vaga('v4', 'B-02', 'LIVRE', 'cam-2', { preferencial: true }),
]

describe('ocupacaoStore', () => {
  let store

  beforeEach(async () => {
    setActivePinia(createPinia())
    // Cópias: a store altera as vagas recebidas
    ocupacaoApi.estadoAtual.mockResolvedValue(structuredClone(VAGAS))
    store = useOcupacaoStore()
    await store.carregar('est-1')
  })

  it('carrega as vagas ordenadas por rótulo, com "A-2" antes de "A-10"', () => {
    expect(ocupacaoApi.estadoAtual).toHaveBeenCalledWith('est-1')
    expect(store.vagas.map((v) => v.rotulo)).toEqual(['A-2', 'A-10', 'B-01', 'B-02'])
  })

  it('calcula os totais; DESCONHECIDA conta só no total', () => {
    expect(store.totais).toEqual({ total: 4, livres: 2, ocupadas: 1, taxa_ocupacao: 0.25 })
  })

  it('agrupa as vagas por câmera', () => {
    expect(Object.keys(store.vagasPorCamera)).toEqual(['cam-1', 'cam-2'])
    expect(store.vagasPorCamera['cam-1'].map((v) => v.id)).toEqual(['v2', 'v1'])
    expect(store.vagasPorCamera['cam-2'].map((v) => v.id)).toEqual(['v3', 'v4'])
  })

  it('atualizarVaga muda o status e recalcula os totais', () => {
    store.atualizarVaga('v1', 'OCUPADA', '2026-10-25T14:30:00Z')

    expect(store.vagasPorId.v1.status).toBe('OCUPADA')
    expect(store.vagasPorId.v1.atualizado_em).toBe('2026-10-25T14:30:00Z')
    expect(store.ultimaAtualizacao).toBe('2026-10-25T14:30:00Z')
    expect(store.totais).toEqual({ total: 4, livres: 1, ocupadas: 2, taxa_ocupacao: 0.5 })
    expect(store.vagasPorCamera['cam-1'].find((v) => v.id === 'v1').status).toBe('OCUPADA')
  })

  it('atualizarVaga recalcula os totais das preferenciais', () => {
    expect(store.totaisPreferenciais).toEqual({ total: 2, livres: 1, ocupadas: 1, taxa_ocupacao: 0.5 })
    store.atualizarVaga('v4', 'OCUPADA', '2026-10-25T14:31:00Z')
    expect(store.totaisPreferenciais).toEqual({ total: 2, livres: 0, ocupadas: 2, taxa_ocupacao: 1 })
  })

  it('atualizarVaga ignora vagas desconhecidas', () => {
    const antes = store.totais
    store.atualizarVaga('nao-existe', 'OCUPADA', '2026-10-25T14:30:00Z')
    expect(store.totais).toEqual(antes)
    expect(store.vagasPorId['nao-existe']).toBeUndefined()
    expect(store.ultimaAtualizacao).toBeNull()
  })

  it('taxa de ocupação é zero sem vagas', () => {
    store.limpar()
    expect(store.totais).toEqual({ total: 0, livres: 0, ocupadas: 0, taxa_ocupacao: 0 })
    expect(store.vagasPorCamera).toEqual({})
  })

  it('descarta a resposta de um estacionamento que não está mais aberto', async () => {
    let responder
    ocupacaoApi.estadoAtual.mockReturnValueOnce(new Promise((r) => { responder = r }))
    const carga = store.carregar('est-2')
    store.limpar() // o usuário saiu do mapa
    responder([vaga('x', 'X-1', 'LIVRE', 'cam-9')])
    await carga
    expect(store.vagas).toEqual([])
  })
})
