<template>
  <MenuScreen lightning="corners" back>
    <section class="rules" aria-labelledby="rules-title">
      <header class="rules__head">
        <h1 id="rules-title" class="rules__title">туториал</h1>
        <span class="rules__counter">{{ page + 1 }}/{{ pages.length }}</span>
      </header>

      <!-- точки-страницы: можно сразу перейти на любую -->
      <nav class="rules__dots" aria-label="Страницы туториала">
        <button
          v-for="(p, i) in pages"
          :key="p.title"
          type="button"
          class="rules__dot"
          :class="{ 'rules__dot--active': i === page }"
          :aria-label="`страница ${i + 1}: ${p.title}`"
          :aria-current="i === page ? 'step' : null"
          @click="go(i)"
        />
      </nav>

      <Transition name="screen-fade" mode="out-in">
        <article :key="page" class="rules__page">
          <h2 class="rules__subtitle">{{ current.title }}</h2>
          <ol class="rules__list">
            <li v-for="(item, i) in current.items" :key="i" class="rules__item">
              <span class="rules__num">{{ i + 1 }}</span>
              <span>
                <template v-for="(part, j) in item" :key="j">
                  <span v-if="typeof part === 'string'">{{ part }}</span>
                  <code v-else-if="part.code" class="rules__code">{{ part.code }}</code>
                  <span v-else class="rules__accent">{{ part.accent }}</span>
                </template>
              </span>
            </li>
          </ol>
        </article>
      </Transition>

      <div class="rules__actions">
        <AppButton v-if="page > 0" variant="ghost" @click="go(page - 1)">&lt; назад</AppButton>
        <AppButton v-if="page < pages.length - 1" variant="primary" @click="go(page + 1)">далее &gt;</AppButton>
        <AppButton v-else variant="primary" class="rules__play" :to="playLink">понятно, играть</AppButton>
      </div>
    </section>
  </MenuScreen>
</template>

<script>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import MenuScreen from '../components/layout/MenuScreen.vue'
import AppButton from '../components/common/AppButton.vue'
import { useSettingsStore } from '../stores/settings'
import { useSound } from '../composables/useSound'

/*
 * Страницы туториала. Каждый пункт — массив кусочков:
 *   'текст' | { accent: 'выделенное слово' } | { code: 'кусок кода' }
 * Цифры (время, бонусы) совпадают с DIFFICULTIES в stores/settings.js и логикой useGame.
 */
const PAGES = [
  {
    title: 'цель',
    items: [
      ['вирус заразил твой компьютер и ', { accent: 'ломает код на javascript' }, '.'],
      ['в каждом бою — задачи с ошибками. ', { accent: 'исправил задачу' }, ' — ранил вирус.'],
      ['обнули ', { accent: 'hp вируса' }, ' (полоса сверху экрана) — победа.'],
      ['кончились ', { accent: 'ошибки' }, ' или ', { accent: 'время' }, ' — система заражена, бой проигран.'],
    ],
  },
  {
    title: 'как отвечать',
    items: [
      ['в ', { accent: 'окне задачи' }, ' — описание и код с ошибкой. найди, что не так.'],
      ['в ', { accent: 'окне кода' }, ' напиши исправленную строку целиком и нажми ', { accent: 'enter' }, ' или кнопку ▶.'],
      ['пример: в коде ', { code: 'let x = 5' }, ' не хватает точки с запятой. ответ: ', { code: 'let x = 5;' }],
      ['лишние пробелы не важны, а ', { accent: 'регистр букв важен' }, ': ', { code: 'Log' }, ' и ', { code: 'log' }, ' — разные слова.'],
    ],
  },
  {
    title: 'сложности',
    items: [
      [{ accent: 'легкая' }, ' — синтаксис: пропущенные ', { code: ';' }, ', скобки, кавычки.'],
      [{ accent: 'средняя' }, ' — логика: неверные условия, операторы, циклы, возврат значений.'],
      [{ accent: 'сложная' }, ' — напиши функцию целиком. её проверят на тестах.'],
      ['на сложной ', { accent: 'enter' }, ' — новая строка, а проверить — ', { accent: 'ctrl+enter' }, '.'],
      ['средняя откроется после победы на легкой, сложная — после средней.'],
    ],
  },
  {
    title: 'время и ошибки',
    items: [
      [{ accent: 'таймер' }, ' — над вирусом. верный ответ добавляет секунды, ошибка отнимает.'],
      ['легкая: ', { accent: '2:30' }, ', +10 / -10 с. средняя: ', { accent: '3:30' }, ', +10 / -15 с. сложная: ', { accent: '6:00' }, ', +15 / -20 с.'],
      ['каждая ошибка — удар вируса. ', { accent: 'сколько ошибок осталось' }, ', он скажет сам — его реплика серым над твоим кодом.'],
      ['на 30 и 10 секундах вирус предупредит, что время на исходе.'],
    ],
  },
  {
    title: 'вторая фаза и подсказки',
    items: [
      ['когда у вируса остаётся ', { accent: '30% hp' }, ', он падает и возвращается в новой форме. бой в это время на паузе.'],
      ['во второй фазе вирус ', { accent: 'бьёт сильнее' }, ': ошибок можно сделать меньше.'],
      ['кнопка ', { accent: '«!»' }, ' — подсказка: подсвечивает строку с ошибкой и пишет совет внизу окна задачи.'],
      ['подсказки, ошибки и время попадут в итоги боя.'],
    ],
  },
  {
    title: 'управление',
    items: [
      [{ accent: 'enter' }, ' — проверить ответ, ', { accent: 'esc' }, ' — выйти в меню.'],
      ['перегородку между окнами можно ', { accent: 'тянуть мышью или пальцем' }, '. двойной клик — вернуть как было.'],
      ['кнопка ', { accent: '♪' }, ' включает и выключает звук.'],
      ['каждая победа ', { accent: 'чинит одну маску' }, ' в главном меню. собери все три!'],
    ],
  },
]

/** Туториал: правила игры по страницам. ← → листают страницы. */
export default {
  name: 'RulesView',
  components: { MenuScreen, AppButton },
  setup() {
    const { difficulty } = storeToRefs(useSettingsStore())
    const sound = useSound()
    const playLink = computed(() =>
      difficulty.value ? '/game' : { path: '/difficulty', query: { next: 'game' } },
    )

    const page = ref(0)
    const current = computed(() => PAGES[page.value])
    const go = (i) => {
      const next = Math.max(0, Math.min(PAGES.length - 1, i))
      if (next === page.value) return
      page.value = next
      sound.play('ui-select')
    }

    const onKey = (e) => {
      if (e.key === 'ArrowRight') go(page.value + 1)
      else if (e.key === 'ArrowLeft') go(page.value - 1)
    }
    onMounted(() => window.addEventListener('keydown', onKey))
    onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

    return { pages: PAGES, page, current, go, playLink }
  },
}
</script>

<style>
.rules {
  width: min(100%, calc(var(--px) * 880));
  max-height: 100%;
  display: flex;
  flex-direction: column;
  gap: calc(var(--px) * 24);
}

.rules__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: calc(var(--px) * 20);
}

.rules__title {
  font-size: max(18px, calc(var(--px) * 46));
  font-weight: 400;
  text-transform: uppercase;
}

.rules__counter {
  font-size: max(var(--fs-min-sm), calc(var(--px) * 20));
  color: var(--color-text-muted);
}

.rules__dots {
  display: flex;
  gap: calc(var(--px) * 12);
}

.rules__dot {
  width: max(14px, calc(var(--px) * 26));
  height: max(8px, calc(var(--px) * 12));
  background: var(--color-slate-dark);
  transition: background var(--transition-fast) steps(2);
}

.rules__dot:hover,
.rules__dot:focus-visible {
  outline: none;
  background: var(--color-violet);
}

.rules__dot--active {
  background: var(--color-neon-bright);
}

.rules__page {
  min-height: 0;
  overflow: auto;
  padding: calc(var(--px) * 20) 0;
  border-top: max(1px, calc(var(--px) * 3)) dashed var(--color-violet);
  border-bottom: max(1px, calc(var(--px) * 3)) dashed var(--color-violet);
}

.rules__subtitle {
  margin-bottom: calc(var(--px) * 18);
  font-size: max(var(--fs-min-md), calc(var(--px) * 26));
  font-weight: 400;
  color: var(--color-violet-light);
}

.rules__list {
  display: flex;
  flex-direction: column;
  gap: calc(var(--px) * 16);
  font-size: max(var(--fs-min-sm), calc(var(--px) * 18));
  line-height: 1.7;
}

.rules__item {
  display: flex;
  gap: calc(var(--px) * 22);
}

.rules__num {
  flex: none;
  color: var(--color-violet-light);
}

.rules__accent {
  color: var(--color-text);
  text-shadow: calc(var(--px) * 3) 0 0 var(--color-violet-dark);
}

.rules__list > .rules__item {
  color: var(--color-text-muted);
}

.rules__code {
  padding: 0 calc(var(--px) * 8);
  font-family: inherit;
  color: var(--color-success);
  background: var(--color-ink-2);
}

.rules__actions {
  display: flex;
  flex-wrap: wrap;
  gap: calc(var(--px) * 20);
}

@media (orientation: portrait) {
  .rules {
    width: 100%;
  }

  .rules__list {
    font-size: max(var(--fs-min-sm), calc(var(--px) * 28));
  }

  .rules__subtitle {
    font-size: max(var(--fs-min-md), calc(var(--px) * 36));
  }

  .rules__actions {
    justify-content: center;
  }
}
</style>
