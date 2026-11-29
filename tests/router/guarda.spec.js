import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import * as authApi from '@/api/auth'
import { guarda, routes } from '@/router'
import { useNotificacaoStore } from '@/stores/notificacao'

vi.mock('@/api/auth', () => ({ me: vi.fn() }))

const USUARIOS = {
  motorista: { id: 'u1', nome: 'Maria', email: 'maria@ufabc.br', papel: 'MOTORISTA' },
  admin: { id: 'u2', nome: 'Admin', email: 'admin@ufabc.br', papel: 'ADMIN' },
}

/** As views reais trocadas por um texto com o nome da rota: o teste é da guarda, não das telas. */
const rotasDeTeste = routes.map((rota) => ({
  ...rota,
  component: defineComponent({ render: () => h('p', { class: 'tela' }, rota.name) }),
}))

/** Monta o app com router em memória e a guarda real; abre `caminho` como primeira navegação. */
async function abrir(caminho) {
  const router = createRouter({ history: createMemoryHistory(), routes: rotasDeTeste })
  router.beforeEach(guarda)
  const wrapper = mount({ render: () => h(RouterView) }, { global: { plugins: [router] } })
  await router.push(caminho)
  await flushPromises()
  return { router, wrapper }
}

/** Sessão simulada no `GET /me`; `null` responde 401. */
function logadoComo(usuario) {
  if (usuario) authApi.me.mockResolvedValue(usuario)
  else authApi.me.mockRejectedValue({ response: { status: 401 } })
}

describe('guarda de rotas', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    authApi.me.mockReset()
  })

  it.each([
    '/admin/estacionamentos',
    '/admin/estacionamentos/e1/cameras',
    '/admin/cameras/c1/vagas',
    '/admin/estacionamentos/e1/historico',
  ])('motorista em %s é levado ao início com "Acesso restrito."', async (caminho) => {
    logadoComo(USUARIOS.motorista)
    const { router, wrapper } = await abrir(caminho)

    expect(router.currentRoute.value.name).toBe('inicio')
    expect(wrapper.find('.tela').text()).toBe('inicio')
    const notificacao = useNotificacaoStore()
    expect(notificacao.mensagem).toBe('Acesso restrito.')
    expect(notificacao.cor).toBe('error')
  })

  it('admin abre as rotas de admin', async () => {
    logadoComo(USUARIOS.admin)
    const { router, wrapper } = await abrir('/admin/estacionamentos')
    expect(router.currentRoute.value.name).toBe('admin-estacionamentos')
    expect(wrapper.find('.tela').text()).toBe('admin-estacionamentos')
  })

  it('motorista abre as rotas comuns', async () => {
    logadoComo(USUARIOS.motorista)
    const { router } = await abrir('/estacionamentos/e1')
    expect(router.currentRoute.value.name).toBe('mapa')
  })

  it('sem login, vai ao login guardando o destino', async () => {
    logadoComo(null)
    const { router } = await abrir('/admin/estacionamentos')
    expect(router.currentRoute.value.name).toBe('login')
    expect(router.currentRoute.value.query.redirect).toBe('/admin/estacionamentos')
  })

  it('logado não volta ao login nem ao cadastro', async () => {
    logadoComo(USUARIOS.motorista)
    const { router } = await abrir('/cadastro')
    expect(router.currentRoute.value.name).toBe('inicio')
  })

  it('consulta o /me uma única vez entre navegações', async () => {
    logadoComo(USUARIOS.motorista)
    const { router } = await abrir('/')
    await router.push('/perfil')
    await router.push('/admin/estacionamentos')
    expect(authApi.me).toHaveBeenCalledTimes(1)
  })
})
