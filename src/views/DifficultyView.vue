<template>
  <MenuScreen :lightning="previewLightning" back :offset="-40">
    <AppNavigation
      :items="items"
      :font-size="84"
      :gap="56"
      aria-label="Выбор сложности"
      @hover="onHover"
      @leave="hovered = null"
      @select="onSelect"
    />

    <template #bottom>
      <MaskRow :states="maskStates" />
    </template>
  </MenuScreen>
</template>

<script>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import MenuScreen from '../components/layout/MenuScreen.vue'
import AppNavigation from '../components/layout/AppNavigation.vue'
import MaskRow from '../components/common/MaskRow.vue'
import { DIFFICULTIES, useSettingsStore } from '../stores/settings'

/**
 * Выбор сложности. При наведении на пункт собирается 1/2/3 маски
 * и молнии по краям показывают, как будет выглядеть меню.
 * Средняя открывается после победы на лёгкой, сложная — после средней.
 */
export default {
  name: 'DifficultyView',
  components: { MenuScreen, AppNavigation, MaskRow },
  setup() {
    const route = useRoute()
    const router = useRouter()
    const settings = useSettingsStore()
    const { difficultyConfig } = storeToRefs(settings)

    const hovered = ref(null)
    const items = computed(() =>
      Object.values(DIFFICULTIES).map((d) => ({
        id: d.id,
        label: d.label,
        locked: !settings.isUnlocked(d.id),
        note: d.requires ? `сначала пройди «${DIFFICULTIES[d.requires].label}»` : '',
      })),
    )

    const current = computed(() => (hovered.value ? DIFFICULTIES[hovered.value] : difficultyConfig.value))
    const litStars = computed(() => (current.value ? current.value.stars : 3))
    // целые маски = уровень сложности, остальные — сломанные
    const maskStates = computed(() => [1, 2, 3].map((n) => (n <= litStars.value ? 'whole' : 'broken')))
    const previewLightning = computed(() => (current.value ? current.value.lightning : 'corners'))

    const onHover = (item) => {
      hovered.value = item.id
    }

    const onSelect = (item) => {
      if (!settings.isUnlocked(item.id)) return
      settings.setDifficulty(item.id)
      router.push(route.query.next === 'game' ? '/game' : '/')
    }

    return { items, hovered, maskStates, previewLightning, onHover, onSelect }
  },
}
</script>
