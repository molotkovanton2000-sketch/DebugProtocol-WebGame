<template>
  <MenuScreen lightning="corners" back :offset="-20">
    <AppNavigation :items="links" :font-size="88" :gap="52" aria-label="Мы в сети" />

    <template #bottom>
      <div class="about__bottom">
        <MaskRow :states="['whole', 'whole', 'whole']" />
        <AppFooter>© {{ year }} Debug Protocol · авторы: {{ authors }}</AppFooter>
      </div>
    </template>
  </MenuScreen>
</template>

<script>
import MenuScreen from '../components/layout/MenuScreen.vue'
import AppNavigation from '../components/layout/AppNavigation.vue'
import AppFooter from '../components/layout/AppFooter.vue'
import MaskRow from '../components/common/MaskRow.vue'

const LINKS = [
  { id: 'github', label: 'github', href: 'https://github.com/molotkovanton2000-sketch/DebugProtocol-WebGame' },
]

/** Экран «О нас»: ссылка на GitHub и авторы. */
export default {
  name: 'AboutView',
  components: { MenuScreen, AppNavigation, AppFooter, MaskRow },
  setup() {
    return {
      links: LINKS,
      authors: 'Коняхин А. В., Наташкин А. А., Молотков А. Д., Григоркин А. Д.',
      year: new Date().getFullYear(),
    }
  },
}
</script>

<style>
.about__bottom {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(var(--px) * 30);
}
</style>
