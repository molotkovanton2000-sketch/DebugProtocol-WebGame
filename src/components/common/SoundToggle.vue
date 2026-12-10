<template>
  <button
    type="button"
    class="sound-toggle pixel-frame"
    :class="{ 'sound-toggle--off': muted }"
    :aria-pressed="!muted"
    :aria-label="muted ? 'включить звук' : 'выключить звук'"
    :title="muted ? 'включить звук' : 'выключить звук'"
    @click="toggleMuted"
  >
    <span class="sound-toggle__icon" aria-hidden="true">♪</span>
    <span class="sound-toggle__label">{{ muted ? 'выкл' : 'вкл' }}</span>
  </button>
</template>

<script>
import { useSound } from '../../composables/useSound'

/** Кнопка «звук вкл/выкл». Выбор запоминается в браузере. */
export default {
  name: 'SoundToggle',
  setup() {
    const { muted, toggleMuted } = useSound()
    return { muted, toggleMuted }
  },
}
</script>

<style>
/* По виду — как кнопка «назад»: чёрный фон, рамка цвета вируса, светлый текст */
.sound-toggle {
  --frame-w: max(2px, calc(var(--px) * 5));
  --frame-color: var(--color-neon);
  --frame-bg: #000;
  display: inline-flex;
  align-items: center;
  gap: calc(var(--px) * 12);
  padding: calc(var(--px) * 22) calc(var(--px) * 28);
  font-size: max(var(--fs-min-sm), calc(var(--px) * 24));
  line-height: 1;
  color: var(--color-text);
  text-transform: uppercase;
  white-space: nowrap;
}

.sound-toggle:hover,
.sound-toggle:focus-visible {
  --frame-color: var(--color-neon-bright);
  outline: none;
}

.sound-toggle__icon {
  color: var(--color-neon-bright);
}

.sound-toggle--off {
  --frame-color: var(--color-violet-dark);
  color: var(--color-text-muted);
}

.sound-toggle--off .sound-toggle__icon {
  color: var(--color-text-muted);
}

/* Телефон: только значок ♪, квадратная кнопка сбоку */
@media (orientation: portrait) {
  .sound-toggle {
    min-width: max(36px, calc(var(--px) * 110));
    min-height: max(36px, calc(var(--px) * 110));
    justify-content: center;
    padding: 0;
    font-size: max(16px, calc(var(--px) * 44));
  }

  .sound-toggle__label {
    display: none;
  }

  .sound-toggle--off .sound-toggle__icon {
    opacity: 0.5;
  }
}
</style>
