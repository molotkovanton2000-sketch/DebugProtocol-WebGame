<template>
  <div class="stage">
    <div class="stage__screen">
      <RouterView v-slot="{ Component, route }">
        <Transition name="screen-fade" mode="out-in">
          <component :is="Component" :key="route.path" />
        </Transition>
      </RouterView>
    </div>
  </div>
</template>

<script>
import { watch } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { useSound } from './composables/useSound'

// Музыка меню играет на экранах меню; бой и итоги управляют звуком сами
const MENU_ROUTES = ['/', '/difficulty', '/tutorial', '/about']

export default {
  name: 'App',
  components: { RouterView },
  setup() {
    const route = useRoute()
    const sound = useSound()
    sound.installUnlock()

    watch(
      () => route.path,
      (path) => {
        if (MENU_ROUTES.includes(path)) sound.music('music-menu')
        else if (path !== '/game') sound.music(null)
      },
      { immediate: true },
    )
    return {}
  },
}
</script>
