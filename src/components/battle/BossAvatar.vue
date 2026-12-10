<template>
  <div
    class="boss-avatar"
    :class="[`boss-avatar--${mood}`, `boss-avatar--phase-${phase}`, `boss-avatar--stage-${sprite}`]"
    role="img"
    :aria-label="name || 'вирус'"
  >
    <div class="boss-avatar__stage">
      <!-- трещины за спиной вируса: при появлении в бою и при выходе маски 2 фазы -->
      <img v-if="cracksSrc" :key="cracksSrc" class="boss-avatar__cracks pixelated" :src="cracksSrc" alt="" />

      <img
        v-if="withHands"
        class="boss-avatar__hand boss-avatar__hand--left pixelated"
        src="/images/anim/boss-hand.gif"
        alt=""
      />

      <div class="boss-avatar__body">
        <!-- вступление: пока бегут трещины, вируса ещё нет -->
        <template v-if="sprite === 'intro'" />
        <img
          v-else-if="sprite === 'p1'"
          class="boss-avatar__img boss-avatar__img--p1 pixelated"
          :class="{ 'boss-avatar__img--entering': entering }"
          src="/images/anim/boss-p1.gif"
          alt=""
        />
        <!-- 1) вирус 1 фазы падает вниз -->
        <img
          v-else-if="sprite === 'falling'"
          class="boss-avatar__img boss-avatar__img--p1 boss-avatar__img--falling pixelated"
          src="/images/anim/boss-p1.gif"
          alt=""
        />
        <!-- 2) снизу вылезает сломанная маска -->
        <img
          v-else-if="sprite === 'rising'"
          class="boss-avatar__img boss-avatar__img--p2 boss-avatar__img--rising pixelated"
          src="/images/anim/boss-p2-mask.png"
          alt=""
        />
        <!-- 3) у маски растут рога (кадр 128×128, видимая часть вырезана рамкой) -->
        <div v-else-if="sprite === 'growing'" class="boss-avatar__appear">
          <img :key="appearSrc" class="pixelated" :src="appearSrc" alt="" />
        </div>
        <img v-else class="boss-avatar__img boss-avatar__img--p2 pixelated" src="/images/anim/boss-p2.gif" alt="" />
      </div>

      <img
        v-if="withHands"
        class="boss-avatar__hand boss-avatar__hand--right pixelated"
        src="/images/anim/boss-hand.gif"
        alt=""
      />
    </div>
  </div>
</template>

<script>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { freshGif, preloadGif, releaseGif } from '../../utils/freshGif'

const APPEAR_GIF = '/images/anim/boss-p2-appear.gif'
const CRACKS_GIF = '/images/anim/cracks.gif'

/**
 * Длительности этапов перехода во 2 фазу, мс. Всего 7,2 с — ровно под звук phase2-appear.
 * Рост рогов = длина гифки (27 кадров × 140 мс).
 */
export const PHASE_STAGES = { falling: 1700, rising: 1720, growing: 3780 }
/** Вступление: сначала бегут трещины (под звук cracks), потом появляется вирус */
const INTRO_MS = 1650
const ENTER_MS = 1100
export const PHASE_CUTSCENE_MS = PHASE_STAGES.falling + PHASE_STAGES.rising + PHASE_STAGES.growing
const CRACKS_MS = 2600

/**
 * Вирус (анимированные текстуры) + опционально руки (в бою).
 * phase: 1 | 2. При переходе 1 → 2:
 *   falling (вирус падает вниз) → rising (вылезает сломанная маска, трещины)
 *   → growing (растут рога) → p2.
 * В бою (withHands) сначала вступление: intro (трещины, вируса нет) → p1 (вирус проявляется).
 * Событие stage(name) — о начале каждого этапа: intro, p1, falling, rising, growing, p2
 * (для звуков и паузы боя).
 * Масштаб задаётся CSS-переменной --boss-scale (пикселей макета на 1 пиксель арта).
 * mood: idle | hurt | attack | defeated
 */
export default {
  name: 'BossAvatar',
  props: {
    mood: { type: String, default: 'idle' },
    phase: { type: Number, default: 1 },
    withHands: { type: Boolean, default: false },
    name: { type: String, default: '' },
  },
  emits: ['stage'],
  setup(props, { emit }) {
    const stage = ref('p2') // этап для phase >= 2
    const intro = ref(props.withHands)
    const entering = ref(false)
    const appearSrc = ref('')
    const cracksSrc = ref('')
    const timers = []
    let cracksTimer = null

    const later = (ms, fn) => timers.push(setTimeout(fn, ms))

    const showCracks = async () => {
      const src = await freshGif(CRACKS_GIF)
      releaseGif(cracksSrc.value)
      cracksSrc.value = src
      clearTimeout(cracksTimer)
      cracksTimer = setTimeout(() => {
        releaseGif(cracksSrc.value)
        cracksSrc.value = ''
      }, CRACKS_MS)
    }

    const setStage = (name) => {
      stage.value = name
      emit('stage', name)
    }

    onMounted(() => {
      if (!props.withHands) return
      preloadGif(APPEAR_GIF)
      // вступление: сначала по экрану бегут трещины, потом из них проявляется вирус
      showCracks()
      emit('stage', 'intro')
      later(INTRO_MS, () => {
        intro.value = false
        entering.value = true
        emit('stage', 'p1')
        later(ENTER_MS, () => (entering.value = false))
      })
    })

    watch(
      () => props.phase,
      (now, before) => {
        if (now < 2 || before >= 2) return
        timers.forEach(clearTimeout)
        timers.length = 0
        const nextSrc = freshGif(APPEAR_GIF) // готовим, пока вирус падает
        setStage('falling')
        later(PHASE_STAGES.falling, () => {
          setStage('rising')
          showCracks()
        })
        later(PHASE_STAGES.falling + PHASE_STAGES.rising, async () => {
          const src = await nextSrc
          releaseGif(appearSrc.value)
          appearSrc.value = src
          setStage('growing')
          later(PHASE_STAGES.growing, () => setStage('p2'))
        })
      },
    )

    onBeforeUnmount(() => {
      timers.forEach(clearTimeout)
      clearTimeout(cracksTimer)
      releaseGif(appearSrc.value)
      releaseGif(cracksSrc.value)
    })

    const sprite = computed(() => {
      if (props.phase >= 2) return stage.value
      return intro.value ? 'intro' : 'p1'
    })
    return { sprite, appearSrc, cracksSrc, entering }
  },
}
</script>

<style>
/* 1 пиксель арта = --k пикселей макета */
.boss-avatar {
  --k: calc(var(--px) * var(--boss-scale, 10));
  position: relative;
  width: calc(var(--k) * 80);
  height: calc(var(--k) * 80);
  pointer-events: none;
}

.boss-avatar__stage {
  position: absolute;
  inset: 0;
}

.boss-avatar img {
  max-width: none;
}

.boss-avatar__body {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  overflow: hidden;
  animation: breathe 6s ease-in-out infinite;
  /* низ тела растворяется, а не обрывается ровной линией */
  -webkit-mask-image: linear-gradient(to bottom, #000 68%, transparent 97%);
  mask-image: linear-gradient(to bottom, #000 68%, transparent 97%);
}

.boss-avatar__img--p1 {
  display: block;
  width: calc(var(--k) * 76);
  height: auto;
}

.boss-avatar__img--p2 {
  display: block;
  width: calc(var(--k) * 62);
  height: auto;
}

/* 2 фаза ниже ростом — поднимаем, чтобы голова была на уровне головы 1 фазы */
.boss-avatar__img--p2,
.boss-avatar__appear {
  margin-bottom: calc(var(--k) * 12);
}

/* 1) Падение: дёргается, проваливается вниз и уходит за край */
.boss-avatar__img--falling {
  animation: boss-fall 1.7s steps(15, end) forwards;
}

@keyframes boss-fall {
  0% { transform: translate(0, 0); filter: none; }
  10% { transform: translate(calc(var(--k) * -2), 0); filter: brightness(1.8); }
  20% { transform: translate(calc(var(--k) * 2), calc(var(--k) * 2)); filter: none; }
  30% { transform: translate(calc(var(--k) * -1), calc(var(--k) * 1)); }
  100% { transform: translate(0, 110%); filter: brightness(0.5); }
}

/* Вступление: вирус проявляется из трещин — мерцает и набирает яркость */
.boss-avatar__img--entering {
  animation: boss-enter 1.1s steps(11, end) forwards;
}

@keyframes boss-enter {
  0% { opacity: 0; transform: translateY(calc(var(--k) * 6)); filter: brightness(3) saturate(0); }
  20% { opacity: 0.6; }
  30% { opacity: 0.1; }
  45% { opacity: 0.8; filter: brightness(2) saturate(1.5); }
  55% { opacity: 0.3; }
  100% { opacity: 1; transform: translateY(0); filter: none; }
}

/* 2) Сломанная маска вылезает снизу рывками */
.boss-avatar__img--rising {
  animation: mask-rise 1.72s steps(14, end) forwards;
}

@keyframes mask-rise {
  0% { transform: translateY(130%); filter: brightness(0.4); }
  60% { transform: translateY(8%); filter: brightness(0.9); }
  75% { transform: translateY(14%); }
  100% { transform: translateY(0); filter: none; }
}

.boss-avatar__appear {
  position: relative;
  width: calc(var(--k) * 62);
  height: calc(var(--k) * 62);
  overflow: hidden;
}

.boss-avatar__appear img {
  position: absolute;
  left: calc(var(--k) * -33);
  top: calc(var(--k) * -18);
  width: calc(var(--k) * 128);
  height: auto;
  max-width: none;
}

/* Трещины за вирусом (кадр 56×56) */
.boss-avatar__cracks {
  position: absolute;
  left: 50%;
  top: 46%;
  width: calc(var(--k) * 110);
  height: auto;
  transform: translate(-50%, -50%);
  opacity: 0.75;
  animation: cracks-life 2.6s steps(10, end) forwards;
}

@keyframes cracks-life {
  0%, 70% { opacity: 0.75; }
  100% { opacity: 0; }
}

/* Руки (кадр 69×83): висят по бокам на уровне головы и «летают» */
.boss-avatar__hand {
  position: absolute;
  top: calc(var(--k) * -2);
  width: calc(var(--k) * 42);
  height: auto;
  animation: float 4.2s ease-in-out infinite;
  transition: opacity 600ms steps(6), translate 600ms steps(6);
}

/* Текстура — рука с большим пальцем слева; слева на экране её отражаем,
   чтобы большие пальцы обеих рук смотрели к вирусу */
.boss-avatar__hand--left {
  left: calc(var(--k) * -38);
  transform: scaleX(-1);
  animation-name: float-mirrored;
}

.boss-avatar__hand--right {
  left: calc(var(--k) * 76);
  animation-delay: -2.1s;
}

@keyframes float-mirrored {
  0%, 100% { transform: scaleX(-1) translateY(0); }
  50% { transform: scaleX(-1) translateY(calc(var(--px) * -12)); }
}

/* На вступлении и во время перехода рук нет: уходят вниз и возвращаются с вирусом */
.boss-avatar--stage-intro .boss-avatar__hand,
.boss-avatar--stage-falling .boss-avatar__hand,
.boss-avatar--stage-rising .boss-avatar__hand {
  opacity: 0;
  translate: 0 calc(var(--k) * 40);
}

/* Получил урон */
.boss-avatar--hurt .boss-avatar__body {
  animation: shake 600ms steps(6, end) 1;
  filter: brightness(1.8) saturate(2) drop-shadow(0 0 calc(var(--px) * 20) var(--color-neon));
}

/* Атакует игрока: руки бьют вниз, к панелям */
.boss-avatar--attack .boss-avatar__hand--left {
  animation: hand-strike-left 650ms steps(6, end) 1;
}

.boss-avatar--attack .boss-avatar__hand--right {
  animation: hand-strike-right 650ms steps(6, end) 1;
}

/* обе руки бьют вниз и к центру */
@keyframes hand-strike-left {
  50% { transform: scaleX(-1) translate(calc(var(--px) * -60), calc(var(--px) * 130)) rotate(10deg); }
}

@keyframes hand-strike-right {
  50% { transform: translate(calc(var(--px) * -60), calc(var(--px) * 130)) rotate(10deg); }
}

.boss-avatar--defeated {
  opacity: 0.25;
  filter: grayscale(1);
  transition: opacity 1.4s steps(8), filter 1.4s steps(8);
}
</style>
