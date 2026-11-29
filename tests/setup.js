/**
 * Preparação comum dos testes (ambiente jsdom).
 */

// O jsdom não implementa `ResizeObserver`, usado internamente por componentes do Vuetify
if (!globalThis.ResizeObserver) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
}
