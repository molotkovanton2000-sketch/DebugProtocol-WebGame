<template>
  <MenuScreen lightning="corners" back>
    <section class="rules" aria-labelledby="rules-title">
      <h1 id="rules-title" class="rules__title">туториал</h1>
      <ol class="rules__list">
        <li v-for="(rule, i) in rules" :key="i" class="rules__item">
          <span class="rules__num">{{ i + 1 }}</span>
          <span>{{ rule }}</span>
        </li>
      </ol>
      <AppButton variant="primary" class="rules__play" :to="playLink">понятно, играть</AppButton>
    </section>
  </MenuScreen>
</template>

<script>
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import MenuScreen from '../components/layout/MenuScreen.vue'
import AppButton from '../components/common/AppButton.vue'
import { useSettingsStore } from '../stores/settings'

/** Туториал: правила игры. */
export default {
  name: 'RulesView',
  components: { MenuScreen, AppButton },
  setup() {
    const { difficulty } = storeToRefs(useSettingsStore())
    const playLink = computed(() =>
      difficulty.value ? '/game' : { path: '/difficulty', query: { next: 'game' } },
    )

    const rules = [
      'вирус деформировал твой код. справа — задача с ошибкой.',
      'найди ошибку и введи исправленный код слева. пиши на javascript.',
      'верный ответ ранит вирус и даёт время. ошибка — отнимает время.',
      'сколько ошибок осталось, вирус скажет сам. кончились ошибки или время — система заражена.',
      'на 30% hp вирус переходит во вторую фазу и бьёт сильнее.',
      'победа чинит маску в меню и открывает следующую сложность.',
      'кнопка «!» даёт подсказку. перегородку между окнами можно двигать мышью.',
    ]
    return { rules, playLink }
  },
}
</script>

<style>
.rules {
  width: min(100%, calc(var(--px) * 860));
  max-height: 100%;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: calc(var(--px) * 26);
}

.rules__title {
  font-size: max(18px, calc(var(--px) * 46));
  font-weight: 400;
  text-transform: uppercase;
}

.rules__list {
  display: flex;
  flex-direction: column;
  gap: calc(var(--px) * 12);
  font-size: max(var(--fs-min-sm), calc(var(--px) * 17));
  line-height: 1.65;
}

.rules__item {
  display: flex;
  gap: calc(var(--px) * 22);
}

.rules__num {
  flex: none;
  color: var(--color-violet-light);
}

.rules__play {
  align-self: flex-start;
}

@media (orientation: portrait) {
  .rules {
    width: 100%;
  }

  .rules__list {
    font-size: max(var(--fs-min-sm), calc(var(--px) * 30));
  }
}
</style>
