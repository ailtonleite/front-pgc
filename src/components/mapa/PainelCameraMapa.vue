<script setup>
/**
 * Mapa de uma câmera com a imagem de fundo opcional (aviso de carregamento e de erro).
 * Usado em cada aba de câmera e, com `titulo`, na grade da aba "Todas" do `MapaView`.
 */
import { computed } from 'vue'
import MapaVagas from './MapaVagas.vue'

const props = defineProps({
  vagas: { type: Array, required: true },
  /** Retorno de `useFrameCamera`, ou `null` com a imagem desligada. */
  frame: { type: Object, default: null },
  vagaDestacada: { type: String, default: null },
  /** Nome da câmera, mostrado acima do mapa (só na grade). */
  titulo: { type: String, default: null },
})
const emit = defineEmits(['selecionar'])

const fundo = computed(() => (props.frame?.url ? props.frame : null))
const livres = computed(() => props.vagas.filter((vaga) => vaga.status === 'LIVRE').length)
</script>

<template>
  <section :aria-label="titulo ?? undefined">
    <div v-if="titulo" class="d-flex align-center flex-wrap ga-2 mb-2">
      <h2 class="text-subtitle-1 font-weight-medium">{{ titulo }}</h2>
      <v-chip size="small" variant="tonal" color="success">
        {{ livres }} de {{ vagas.length }} {{ vagas.length === 1 ? 'livre' : 'livres' }}
      </v-chip>
    </div>
    <v-progress-linear
      v-if="frame?.carregando && !frame?.url"
      indeterminate
      color="primary"
      class="mb-2"
    />
    <v-alert v-if="frame?.erro" type="warning" variant="tonal" density="compact" class="mb-2">
      {{ frame.erro }}
      <template #append>
        <v-btn variant="text" size="small" @click="frame.recarregar()">Tentar novamente</v-btn>
      </template>
    </v-alert>
    <MapaVagas
      :vagas="vagas"
      :url-fundo="fundo?.url ?? null"
      :largura="fundo?.largura ?? null"
      :altura="fundo?.altura ?? null"
      :vaga-destacada="vagaDestacada"
      interativo
      @selecionar="emit('selecionar', $event)"
    />
  </section>
</template>
