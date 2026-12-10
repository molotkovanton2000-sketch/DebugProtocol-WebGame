<template>
  <div class="menu-screen" :class="`menu-screen--${lightning}`">
    <LightningFrame v-if="lightning !== 'none'" :variant="lightning" />

    <AppHeader class="menu-screen__head" :back="back" :back-to="backTo" />

    <!-- меню и ряд масок — один блок: всегда стоят рядом и не разъезжаются -->
    <div class="menu-screen__left">
      <main class="menu-screen__content" :style="{ marginTop: `calc(var(--px) * ${offset})` }">
        <slot />
      </main>

      <div v-if="$slots.bottom" class="menu-screen__bottom">
        <slot name="bottom" />
      </div>
    </div>

    <div class="menu-screen__boss-slot" aria-hidden="true">
      <BossAvatar class="menu-screen__boss" :mood="bossMood" />
    </div>

    <slot name="overlay" />
  </div>
</template>

<script>
import LightningFrame from './LightningFrame.vue'
import AppHeader from './AppHeader.vue'
import BossAvatar from '../battle/BossAvatar.vue'

/**
 * Каркас для экранов-меню (главное меню, сложность, о нас, туториал):
 * заголовок слева сверху, контент в левой колонке, босс справа,
 * ряд масок/звёзд снизу и молнии по краям.
 */
export default {
  name: 'MenuScreen',
  components: { LightningFrame, AppHeader, BossAvatar },
  props: {
    /** none | corners | medium | hard */
    lightning: { type: String, default: 'corners' },
    back: { type: Boolean, default: false },
    backTo: { type: String, default: '/' },
    /** сдвиг контента по вертикали, px макета */
    offset: { type: Number, default: 0 },
    bossMood: { type: String, default: 'idle' },
  },
}
</script>

<style>
/*
 * Экран меню.
 *   альбомная: шапка сверху; ниже две колонки — слева блок «меню + маски»,
 *     справа вирус. Обе колонки центрируются по высоте, поэтому лицо вируса
 *     всегда напротив меню, на любом соотношении сторон;
 *   портретная: шапка, меню, сразу под ним маски, внизу вирус.
 */
.menu-screen {
  --pad-t: calc(var(--px) * 70);
  --pad-x: calc(var(--px) * 80);
  --pad-b: calc(var(--px) * 40);
  position: absolute;
  inset: 0;
  overflow: hidden;
  display: grid;
  grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
  grid-template-rows: auto minmax(0, 1fr);
  grid-template-areas:
    'head head'
    'left boss';
  column-gap: calc(var(--px) * 40);
  padding: var(--pad-t) var(--pad-x) var(--pad-b);
}

.menu-screen__head {
  grid-area: head;
  position: relative;
  z-index: 3;
}

.menu-screen__left {
  grid-area: left;
  position: relative;
  z-index: 2;
  min-height: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: calc(var(--px) * 70);
}

.menu-screen__content {
  min-height: 0;
  max-height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.menu-screen__bottom {
  flex: none;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Вирус: по центру своей колонки, низ тела растворяется */
.menu-screen__boss-slot {
  grid-area: boss;
  position: relative;
  z-index: 1;
  min-height: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
}

.menu-screen .menu-screen__boss {
  --boss-scale: 11;
  flex: none;
  /* голова чуть выше середины — лицо напротив меню */
  margin-top: calc(var(--px) * 120);
}

/* ---------- Портрет (телефон): шапка, меню, маски, вирус ---------- */
@media (orientation: portrait) {
  .menu-screen {
    --pad-t: calc(var(--px) * 50);
    --pad-x: calc(var(--px) * 50);
    --pad-b: 0px;
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto auto minmax(0, 1fr);
    grid-template-areas:
      'head'
      'left'
      'boss';
  }

  .menu-screen__left {
    gap: calc(var(--px) * 60);
    padding: calc(var(--px) * 70) 0 calc(var(--px) * 40);
  }

  /* вирус занимает оставшееся место снизу, голова сразу под масками */
  .menu-screen__boss-slot {
    align-items: flex-start;
    overflow: hidden;
  }

  .menu-screen .menu-screen__boss {
    --boss-scale: 12;
    margin-top: 0;
  }
}
</style>
