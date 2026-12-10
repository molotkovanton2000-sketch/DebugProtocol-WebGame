<template>
  <div class="game" :class="{ 'game--resizing': resizing, 'game--cutscene': paused }">
    <!-- ===== Верхняя строка: меню/звук, HP вируса с именем, маски-сложность ===== -->
    <header class="game__top">
      <div class="game__top-left">
        <AppButton variant="ghost" class="game__exit" to="/">&lt; меню</AppButton>
        <SoundToggle class="game__sound" />
      </div>

      <div
        class="game__hp"
        role="progressbar"
        :aria-label="`HP вируса ${boss.name}`"
        :aria-valuenow="boss.hp"
        aria-valuemin="0"
        :aria-valuemax="boss.maxHp"
      >
        <!-- полоса тает с обеих сторон к центру -->
        <div class="game__hp-fill" :style="{ width: hpPercent + '%' }" />
        <span class="game__hp-name">{{ boss.name }}</span>
      </div>

      <div class="game__top-right" :aria-label="difficultyLabel" :title="difficultyLabel">
        <MaskRow :states="difficultyMasks" size="sm" />
      </div>
    </header>

    <!-- ===== Арена: таймер над вирусом, вирус с руками ===== -->
    <section class="game__arena" aria-label="Вирус">
      <div class="game__timer" :class="{ 'game__timer--low': timeLeft <= 30 }" role="timer" aria-live="off">
        <span class="game__timer-value">{{ timeText }}</span>
        <span
          v-if="timeDelta"
          :key="timeDelta.id"
          class="game__timer-delta"
          :class="timeDelta.value > 0 ? 'game__timer-delta--plus' : 'game__timer-delta--minus'"
        >
          {{ timeDelta.value > 0 ? '+' : '-' }}{{ Math.abs(timeDelta.value) }}
        </span>
      </div>

      <BossAvatar
        class="game__boss"
        with-hands
        :mood="boss.mood"
        :phase="boss.phaseIndex + 1"
        :name="boss.name"
        @stage="onBossStage"
      />
    </section>

    <!-- ===== Низ: два окна с подвижной перегородкой ===== -->
    <section ref="panels" class="game__panels" :style="panelsStyle">
      <div class="game__panel game__panel--input">
        <!-- речь вируса печатается серым прямо в окне кода, над строками ввода -->
        <AnswerInput
          ref="answerInput"
          :state="answerState"
          :multiline="isWriteTask"
          :placeholder="inputPlaceholder"
          :note="typedSpeech"
          :disabled="status !== 'playing' || paused"
          @submit="onSubmit"
          @typing="onTyping"
        />
      </div>

      <div
        class="game__splitter"
        role="separator"
        tabindex="0"
        :aria-orientation="isPortrait ? 'horizontal' : 'vertical'"
        aria-label="Перегородка между окнами"
        :aria-valuenow="Math.round(split)"
        aria-valuemin="30"
        aria-valuemax="70"
        @pointerdown="startResize"
        @keydown="onSplitterKey"
        @dblclick="split = 50"
      >
        <span class="game__splitter-grip" />
      </div>

      <div class="game__panel game__panel--task">
        <button
          type="button"
          class="game__hint"
          :disabled="hintShown || status !== 'playing' || paused || !currentTask"
          aria-label="подсказка"
          title="подсказка"
          @click="onHint"
        >
          !
        </button>

        <template v-if="currentTask">
          <p class="game__task-text">
            <span class="game__task-type">[{{ typeLabel(currentTask.type) }}]</span>
            {{ currentTask.description }}
          </p>
          <CodeDisplay
            :code="currentTask.code"
            :highlight-line="hintShown ? currentTask.errorLine : 0"
            :shake="answerState === 'error'"
          />
        </template>
        <p v-else class="game__task-text">все задачи решены</p>

        <BattleLog class="game__log" :entries="log" />
      </div>
    </section>

    <!-- Трещины от вируса при ошибке -->
    <img v-if="cracksSrc" :key="cracksSrc" class="game__cracks pixelated" :src="cracksSrc" alt="" />

    <!-- ===== Конец боя ===== -->
    <Transition name="screen-fade">
      <div v-if="status !== 'playing'" class="game__banner" :class="`game__banner--${status}`">
        <img v-if="status === 'lost'" class="game__rift pixelated" src="/images/anim/rift-full.gif" alt="" />
        <span class="game__banner-text">{{ bannerText }}</span>
      </div>
    </Transition>
  </div>
</template>

<script>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useSettingsStore, DIFFICULTIES } from '../stores/settings'
import { useGame } from '../composables/useGame'
import { useSound } from '../composables/useSound'
import AppButton from '../components/common/AppButton.vue'
import MaskRow from '../components/common/MaskRow.vue'
import SoundToggle from '../components/common/SoundToggle.vue'
import BossAvatar from '../components/battle/BossAvatar.vue'
import CodeDisplay from '../components/battle/CodeDisplay.vue'
import AnswerInput from '../components/battle/AnswerInput.vue'
import BattleLog from '../components/battle/BattleLog.vue'
import { freshGif, preloadGif, releaseGif } from '../utils/freshGif'

const TYPE_LABELS = { syntax: 'синтаксис', logic: 'логика', write: 'написать код' }
const PRELOAD = ['boss-p2', 'boss-p2-appear', 'cracks', 'rift-full']
const TYPE_MS = 45 // скорость печати реплики вируса, мс на символ

export default {
  name: 'GameView',
  components: { AppButton, MaskRow, SoundToggle, BossAvatar, CodeDisplay, AnswerInput, BattleLog },
  setup() {
    const router = useRouter()
    const settings = useSettingsStore()
    const sound = useSound()

    // закрытую сложность играть нельзя — откатываемся на лёгкую
    const difficulty = settings.difficulty && settings.isUnlocked(settings.difficulty) ? settings.difficulty : 'easy'
    if (settings.difficulty !== difficulty) settings.setDifficulty(difficulty)
    const config = DIFFICULTIES[difficulty]

    const game = useGame(difficulty, { time: config.time, bonus: config.timeBonus, penalty: config.timePenalty })
    const difficultyLabel = `сложность: ${config.label}`
    // маски справа — индекс сложности: 1, 2 или 3 целые маски
    const difficultyMasks = Array.from({ length: config.stars }, () => 'whole')
    const hpPercent = computed(() => Math.max(0, Math.min(100, (game.boss.hp / game.boss.maxHp) * 100)))

    const timeText = computed(() => {
      const t = Math.max(0, game.timeLeft.value)
      return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`
    })

    const bannerText = computed(() => {
      if (game.status.value === 'won') return 'вирус уничтожен'
      return game.loseReason.value === 'time' ? 'время вышло' : 'система заражена'
    })

    // ---------- Ответ ----------
    const answerInput = ref(null)
    const answerState = ref('idle')
    const cracksSrc = ref('')
    let stateTimer = null
    let cracksTimer = null

    // трещины от вируса при ошибке — каждый раз с первого кадра
    const showCracks = async () => {
      const src = await freshGif('/images/anim/cracks.gif')
      releaseGif(cracksSrc.value)
      cracksSrc.value = src
      clearTimeout(cracksTimer)
      cracksTimer = setTimeout(() => {
        releaseGif(cracksSrc.value)
        cracksSrc.value = ''
      }, 1300)
    }

    const onSubmit = (answer) => {
      const res = game.submit(answer)
      if (!res) return
      answerState.value = res.correct ? 'success' : 'error'
      clearTimeout(stateTimer)
      stateTimer = setTimeout(() => (answerState.value = 'idle'), 900)
      if (res.correct) {
        sound.play('correct')
        setTimeout(() => sound.play('time-plus', { volume: 0.7 }), 260)
        if (answerInput.value) answerInput.value.clear()
      } else {
        sound.play('error')
        sound.play('cracks', { volume: 0.5 })
        setTimeout(() => sound.play('time-minus', { volume: 0.7 }), 320)
        showCracks()
      }
    }

    let lastTypeSound = 0
    const onTyping = () => {
      const now = performance.now()
      if (now - lastTypeSound < 55) return
      lastTypeSound = now
      sound.play('type', { volume: 0.5, rate: 0.9 + Math.random() * 0.25 })
    }

    const onHint = () => {
      game.showHint()
      sound.play('hint')
    }

    // ---------- Вступление и сцена перехода во 2 фазу ----------
    // вступление (трещины) и сцена 2 фазы: звук на весь этап, бой на паузе
    const STAGE_SOUNDS = { intro: 'cracks', falling: 'phase2-appear' }
    const onBossStage = (stage) => {
      if (STAGE_SOUNDS[stage]) sound.play(STAGE_SOUNDS[stage])
      if (stage === 'intro') game.paused.value = true
      if (stage === 'p1') {
        game.paused.value = false
        answerInput.value && answerInput.value.focus()
      }
      if (stage === 'falling') {
        game.paused.value = true
        sound.music(null)
      }
      if (stage === 'p2') {
        game.paused.value = false
        if (game.status.value === 'playing') sound.music('music-battle-2')
        answerInput.value && answerInput.value.focus()
      }
    }

    // ---------- Реплика вируса с эффектом печати ----------
    const typedSpeech = ref('')
    let typeTimer = null
    watch(
      game.speech,
      (text) => {
        clearInterval(typeTimer)
        typedSpeech.value = ''
        let i = 0
        typeTimer = setInterval(() => {
          typedSpeech.value = text.slice(0, ++i)
          if (i >= text.length) clearInterval(typeTimer)
        }, TYPE_MS)
      },
      { immediate: true },
    )

    // ---------- Таймер: тиканье и предупреждения ----------
    watch(game.timeLeft, (t, before) => {
      if (game.status.value !== 'playing' || t >= before) return
      if (t <= 10 && t > 0) sound.play('tick', { volume: 0.8 })
      if (before > 30 && t <= 30) game.speech.value = 'тик-так... твоё время утекает ко мне!'
      if (before > 10 && t <= 10) game.speech.value = 'десять секунд — и система моя!'
    })

    // ---------- Конец боя ----------
    let endTimer = null
    watch(game.status, (s) => {
      if (s === 'playing') return
      sound.music(null)
      sound.play(s === 'won' ? 'victory' : 'defeat')
      settings.setResult({
        status: s,
        reason: game.loseReason.value,
        difficulty,
        boss: game.boss.name,
        correct: game.stats.correct,
        mistakes: game.stats.mistakes,
        hints: game.stats.hints,
        seconds: Math.round((Date.now() - game.stats.startedAt) / 1000),
      })
      // победа чинит одну маску в меню (анимация — при возврате в меню) и открывает следующую сложность
      if (s === 'won') settings.markCleared(difficulty)
      endTimer = setTimeout(() => router.push(s === 'won' ? '/victory' : '/defeat'), s === 'won' ? 3000 : 3600)
    })

    // ---------- Подвижная перегородка ----------
    const panels = ref(null)
    const split = ref(50) // % ширины (или высоты в портрете) первого окна
    const resizing = ref(false)
    const isPortrait = ref(false)
    const mq = window.matchMedia('(orientation: portrait)')
    const syncOrientation = () => (isPortrait.value = mq.matches)

    const clampSplit = (v) => Math.min(70, Math.max(30, v))

    const startResize = (e) => {
      if (e.button !== undefined && e.button !== 0) return
      e.preventDefault()
      resizing.value = true
      const el = e.currentTarget
      el.setPointerCapture && el.setPointerCapture(e.pointerId)

      const move = (ev) => {
        const rect = panels.value.getBoundingClientRect()
        split.value = clampSplit(
          isPortrait.value
            ? ((ev.clientY - rect.top) / rect.height) * 100
            : ((ev.clientX - rect.left) / rect.width) * 100,
        )
      }
      const up = () => {
        resizing.value = false
        el.removeEventListener('pointermove', move)
        el.removeEventListener('pointerup', up)
        el.removeEventListener('pointercancel', up)
      }
      el.addEventListener('pointermove', move)
      el.addEventListener('pointerup', up)
      el.addEventListener('pointercancel', up)
    }

    const onSplitterKey = (e) => {
      const step = e.shiftKey ? 10 : 3
      if (['ArrowLeft', 'ArrowUp'].includes(e.key)) split.value = clampSplit(split.value - step)
      else if (['ArrowRight', 'ArrowDown'].includes(e.key)) split.value = clampSplit(split.value + step)
      else return
      e.preventDefault()
    }

    const isWriteTask = computed(() => game.currentTask.value?.type === 'write')
    const inputPlaceholder = computed(() =>
      isWriteTask.value ? 'пиши код на js здесь\nctrl+enter — проверить' : 'пиши код на js здесь\nenter — проверить',
    )

    const panelsStyle = computed(() => ({ '--split': split.value }))

    const onKey = (e) => {
      if (e.key === 'Escape') router.push('/')
    }

    onMounted(() => {
      syncOrientation()
      mq.addEventListener('change', syncOrientation)
      window.addEventListener('keydown', onKey)
      answerInput.value && answerInput.value.focus()
      sound.music('music-battle')
      // прогреваем гифки 2-й фазы и эффектов, чтобы они стартовали без задержки
      PRELOAD.forEach((name) => {
        new Image().src = `/images/anim/${name}.gif`
      })
      new Image().src = '/images/anim/boss-p2-mask.png'
      preloadGif('/images/anim/cracks.gif')
    })

    onBeforeUnmount(() => {
      game.stop()
      mq.removeEventListener('change', syncOrientation)
      window.removeEventListener('keydown', onKey)
      clearInterval(typeTimer)
      clearTimeout(stateTimer)
      clearTimeout(cracksTimer)
      releaseGif(cracksSrc.value)
      clearTimeout(endTimer)
    })

    return {
      ...game,
      difficultyLabel,
      difficultyMasks,
      hpPercent,
      timeText,
      bannerText,
      answerInput,
      answerState,
      cracksSrc,
      onSubmit,
      onTyping,
      onHint,
      onBossStage,
      typedSpeech,
      panels,
      split,
      resizing,
      isPortrait,
      startResize,
      onSplitterKey,
      panelsStyle,
      isWriteTask,
      inputPlaceholder,
      typeLabel: (t) => TYPE_LABELS[t] || t,
    }
  },
}
</script>

<style>
/*
 * Экран боя — сетка на весь экран:
 *   строка 1 — меню/звук, HP вируса, маски сложности;
 *   строка 2 — арена: таймер и вирус (тянется на свободное место);
 *   строка 3 — два окна (ввод кода и задача) с подвижной перегородкой.
 * Высота окон задана долей экрана (--panels-h), вирус масштабируется под арену.
 */
.game {
  --pad-x: calc(var(--px) * 48);
  --top-h: calc(var(--px) * 76);
  /* как в макете Frame 2: окна начинаются на 628 px макета, всё лишнее по высоте отдаётся окнам */
  --panels-h: max(30cqh, calc(100cqh - var(--px) * 628));
  position: absolute;
  inset: 0;
  overflow: hidden;
  display: grid;
  grid-template-rows: var(--top-h) minmax(0, 1fr) var(--panels-h);
}

.game--resizing {
  cursor: col-resize;
  user-select: none;
}

/* ---------- Верхняя строка ---------- */
.game__top {
  position: relative;
  z-index: 4;
  display: grid;
  grid-template-columns: 1fr minmax(0, 3.2fr) 1fr;
  align-items: center;
  gap: calc(var(--px) * 30);
  padding: 0 var(--pad-x);
}

.game__top-left {
  display: flex;
  align-items: center;
  gap: calc(var(--px) * 14);
}

.game__top-right {
  display: flex;
  justify-content: flex-end;
}

.game__exit,
.game__top .sound-toggle {
  font-size: max(var(--fs-min-xs), calc(var(--px) * 20));
  padding: calc(var(--px) * 14) calc(var(--px) * 20);
}

/* HP вируса: пиксельная рамка, сегменты, тает с обеих сторон к центру */
.game__hp {
  --pix: max(2px, calc(var(--px) * 5));
  position: relative;
  height: max(18px, calc(var(--px) * 44));
  display: grid;
  place-items: center;
  clip-path: var(--pixel-poly);
  background: var(--color-slate);
  isolation: isolate;
}

.game__hp::before {
  /* чёрный «жёлоб» внутри рамки */
  content: '';
  position: absolute;
  z-index: -2;
  inset: max(2px, calc(var(--px) * 5));
  background: var(--color-ink);
}

.game__hp-fill {
  position: absolute;
  z-index: -1;
  top: max(2px, calc(var(--px) * 5));
  bottom: max(2px, calc(var(--px) * 5));
  left: 50%;
  max-width: calc(100% - max(4px, calc(var(--px) * 10)));
  transform: translateX(-50%);
  /* светлая полоска сверху + деления как у пиксельной полосы здоровья */
  background:
    linear-gradient(to bottom, var(--color-hp-boss-light) 0 25%, transparent 25%),
    repeating-linear-gradient(
      to right,
      var(--color-hp-boss) 0 calc(var(--px) * 22),
      var(--color-violet-dark) calc(var(--px) * 22) calc(var(--px) * 26)
    );
  transition: width 700ms steps(10, end);
}

.game__hp-name {
  font-size: max(var(--fs-min-xs), calc(var(--px) * 18));
  line-height: 1;
  white-space: nowrap;
  color: var(--color-text);
  text-shadow:
    max(1px, calc(var(--px) * 3)) 0 0 #000,
    calc(-1 * max(1px, calc(var(--px) * 3))) 0 0 #000,
    0 max(1px, calc(var(--px) * 3)) 0 #000,
    0 calc(-1 * max(1px, calc(var(--px) * 3))) 0 #000;
}

/* ---------- Арена ---------- */
.game__arena {
  position: relative;
  z-index: 1;
  min-height: 0;
}

.game__timer {
  position: absolute;
  z-index: 3;
  left: 50%;
  top: 0;
  transform: translateX(-50%);
  display: flex;
  align-items: baseline;
  gap: calc(var(--px) * 16);
}

.game__timer-value {
  font-size: max(16px, calc(var(--px) * 38));
  line-height: 1;
  letter-spacing: calc(var(--px) * 4);
  color: var(--color-text);
  text-shadow: calc(var(--px) * 5) calc(var(--px) * 5) 0 var(--color-violet-dark);
}

.game__timer--low .game__timer-value {
  color: var(--color-danger);
  animation: flicker 1.6s steps(1) infinite;
}

.game__timer-delta {
  position: absolute;
  left: 100%;
  top: 0;
  margin-left: calc(var(--px) * 16);
  font-size: max(12px, calc(var(--px) * 26));
  white-space: nowrap;
  animation: time-delta 1.4s steps(8, end) forwards;
}

.game__timer-delta--plus {
  color: var(--color-success);
}

.game__timer-delta--minus {
  color: var(--color-danger);
}

@keyframes time-delta {
  0% { opacity: 0; transform: translateY(calc(var(--px) * 16)); }
  15% { opacity: 1; transform: translateY(0); }
  70% { opacity: 1; }
  100% { opacity: 0; transform: translateY(calc(var(--px) * -26)); }
}

/* Вирус как в прошлой версии: масштаб 7, голова на 118 px макета от верха экрана,
   низ тела уходит за окна */
.game .game__boss {
  --boss-scale: 7;
  position: absolute;
  left: 50%;
  top: calc(var(--px) * 42);
  transform: translateX(-50%);
}

/* ---------- Окна ---------- */
.game__panels {
  --split: 50;
  --gap: max(4px, calc(var(--px) * 10));
  --pix: max(3px, calc(var(--px) * 8));
  position: relative;
  z-index: 2;
  min-height: 0;
  display: grid;
  grid-template-columns: calc((100% - var(--gap)) * var(--split) / 100) var(--gap) 1fr;
  grid-template-rows: minmax(0, 1fr);
  padding: var(--gap) var(--gap) 0;
  margin-bottom: calc(-2 * var(--pix));
  padding-bottom: calc(2 * var(--pix));
  background: var(--color-neon);
  clip-path: var(--pixel-poly);
}

.game__panel {
  position: relative;
  min-width: 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: calc(var(--px) * 14);
  padding: calc(var(--px) * 20) calc(var(--px) * 22) calc(var(--px) * 16);
  background: #000;
  clip-path: var(--pixel-poly);
  overflow: hidden;
}

.game__panel--input {
  padding-left: calc(var(--px) * 12);
  padding-right: calc(var(--px) * 12);
}

.game__panel--task {
  padding-right: calc(var(--px) * 84);
}

/* «!» — подсказка: пиксельная кнопка */
.game__hint {
  --pix: max(2px, calc(var(--px) * 6));
  position: absolute;
  z-index: 2;
  top: calc(var(--px) * 14);
  right: calc(var(--px) * 18);
  width: max(30px, calc(var(--px) * 50));
  height: max(30px, calc(var(--px) * 50));
  display: grid;
  place-items: center;
  padding-top: calc(var(--px) * 3);
  font-size: max(14px, calc(var(--px) * 22));
  color: #fff;
  background: var(--color-violet);
  clip-path: var(--pixel-poly);
  transition: background var(--transition-fast) steps(2);
}

.game__hint:hover:not(:disabled),
.game__hint:focus-visible {
  outline: none;
  background: var(--color-neon-bright);
}

.game__hint:disabled {
  opacity: 0.35;
}

.game__task-text {
  flex: none;
  font-size: max(var(--fs-min-sm), calc(var(--px) * 16));
  line-height: 1.7;
  color: var(--color-text-muted);
}

.game__task-type {
  color: var(--color-violet-light);
}

.game__panel--task .code-display {
  flex: 0 1 auto;
  max-height: 55%;
  border-top-width: max(1px, calc(var(--px) * 3));
  border-bottom-width: max(1px, calc(var(--px) * 3));
  padding: calc(var(--px) * 10) 0;
}

.game__panel--task .code-display__lines {
  font-size: max(var(--fs-min-md), calc(var(--px) * 18));
}

/* Комментарии внизу: занимают всё оставшееся место окна */
.game__log {
  flex: 1 1 0;
  min-height: calc(var(--px) * 110);
}

.game__splitter {
  position: relative;
  cursor: col-resize;
  touch-action: none;
  outline: none;
}

.game__splitter-grip {
  position: absolute;
  top: 50%;
  left: 50%;
  width: max(2px, calc(var(--px) * 4));
  height: calc(var(--px) * 90);
  transform: translate(-50%, -50%);
  background: repeating-linear-gradient(to bottom, #fff 0 calc(var(--px) * 10), transparent calc(var(--px) * 10) calc(var(--px) * 18));
  opacity: 0.35;
  transition: opacity 160ms steps(2);
}

.game__splitter:hover .game__splitter-grip,
.game__splitter:focus-visible .game__splitter-grip,
.game--resizing .game__splitter-grip {
  opacity: 1;
}

/* ---------- Трещины от вируса при ошибке ---------- */
.game__cracks {
  /* над вирусом, но под окнами — текст задачи не перекрывается */
  position: absolute;
  z-index: 1;
  left: 50%;
  bottom: calc(var(--panels-h) - var(--px) * 140);
  width: calc(var(--px) * 420);
  height: auto;
  transform: translateX(-50%);
  opacity: 0.9;
  pointer-events: none;
  animation: fade-in 160ms steps(2) 1;
}

/* ---------- Баннер окончания ---------- */
.game__banner {
  position: absolute;
  z-index: 40;
  inset: 0;
  display: grid;
  place-items: center;
  overflow: hidden;
  padding: 0 calc(var(--px) * 40);
  background: rgba(0, 0, 0, 0.75);
  text-transform: uppercase;
  text-align: center;
}

.game__banner-text {
  position: relative;
  font-size: max(22px, calc(var(--px) * 76));
  line-height: 1.3;
  animation: glitch 420ms var(--ease-glitch) 3;
}

.game__banner--won {
  color: var(--color-success);
}

.game__banner--lost {
  color: var(--color-danger);
}

/* разлом расползается по экрану */
.game__rift {
  position: absolute;
  left: 50%;
  top: 50%;
  width: max(100cqw, 100cqh);
  height: auto;
  opacity: 0.8;
  transform: translate(-50%, -50%) scale(0.05);
  animation: rift-grow 2.2s steps(14, end) forwards;
}

@keyframes rift-grow {
  to { transform: translate(-50%, -50%) scale(1.3); }
}

/* ---------- Низкие экраны в альбомной ориентации (телефон боком) ---------- */
@media (orientation: landscape) and (max-height: 520px) {
  .game {
    --top-h: max(40px, calc(var(--px) * 90));
    --panels-h: 58cqh;
  }

  .game .game__boss {
    --boss-scale: 5;
  }

  .game__log {
    display: none;
  }

  .game__panel--task .code-display {
    max-height: none;
    flex: 1 1 auto;
  }
}

/* ---------- Портрет: окна друг под другом, задача сверху, ввод снизу (ближе к клавиатуре) ---------- */
@media (orientation: portrait) {
  .game {
    --pad-x: calc(var(--px) * 30);
    --top-h: auto;
    --panels-h: 58cqh;
  }

  .game__top {
    grid-template-columns: auto 1fr;
    grid-template-areas:
      'left right'
      'hp hp';
    row-gap: calc(var(--px) * 22);
    padding: calc(var(--px) * 30) var(--pad-x) calc(var(--px) * 10);
  }

  .game__top-left {
    grid-area: left;
  }

  .game__top-right {
    grid-area: right;
  }

  .game__hp {
    grid-area: hp;
  }

  .game .game__boss {
    --boss-scale: 5.5;
    top: calc(var(--px) * 64);
  }

  .game__panels {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: calc((100% - var(--gap) - 2 * var(--pix)) * var(--split) / 100) var(--gap) minmax(0, 1fr);
  }

  .game__panel--task {
    order: 1;
  }

  .game__splitter {
    order: 2;
    cursor: row-resize;
  }

  .game__panel--input {
    order: 3;
  }

  .game__splitter-grip {
    width: calc(var(--px) * 120);
    height: max(2px, calc(var(--px) * 4));
    background: repeating-linear-gradient(to right, #fff 0 calc(var(--px) * 10), transparent calc(var(--px) * 10) calc(var(--px) * 18));
  }

  .game--resizing {
    cursor: row-resize;
  }

  /* на телефоне окно задачи не сжимает строки кода, а прокручивается */
  .game__panel--task {
    overflow-y: auto;
  }

  .game__panel--task > * {
    flex: none;
  }

  .game__panel--task .code-display {
    flex: none;
    max-height: none;
    overflow: visible;
  }

  .game__log {
    flex: none;
    min-height: 0;
    overflow: visible;
  }
}
</style>
