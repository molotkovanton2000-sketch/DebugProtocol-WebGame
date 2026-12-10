<template>
  <component
    :is="tag"
    v-bind="linkAttrs"
    class="app-button"
    :class="[
      `app-button--${variant}`,
      { 'app-button--active': active, 'app-button--disabled': disabled },
    ]"
    :disabled="tag === 'button' ? disabled : undefined"
    :aria-disabled="disabled || undefined"
  >
    <span class="app-button__label"><slot /></span>
    <span class="app-button__glitch" aria-hidden="true"><slot /></span>
  </component>
</template>

<script>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'

/**
 * Универсальная пиксельная кнопка.
 * variant: menu (крупный пункт меню), primary, ghost, danger
 * to — ссылка роутера, href — внешняя ссылка, иначе <button>.
 */
export default {
  name: 'AppButton',
  props: {
    variant: { type: String, default: 'primary' },
    to: { type: [String, Object], default: null },
    href: { type: String, default: null },
    active: { type: Boolean, default: false },
    disabled: { type: Boolean, default: false },
  },
  setup(props) {
    const tag = computed(() => {
      if (props.to) return RouterLink
      if (props.href) return 'a'
      return 'button'
    })

    const linkAttrs = computed(() => {
      if (props.to) return { to: props.to }
      if (props.href) return { href: props.href, target: '_blank', rel: 'noopener noreferrer' }
      return { type: 'button' }
    })

    return { tag, linkAttrs }
  },
}
</script>

<style>
.app-button {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-pixel);
  color: var(--color-text);
  text-transform: uppercase;
  line-height: 1;
  white-space: nowrap;
  outline: none;
  transition: color var(--transition-fast) steps(2), transform var(--transition-fast) steps(2);
}

.app-button__label {
  position: relative;
  display: inline-block;
}

/* Глитч-слой: копия текста, появляется при наведении */
.app-button__glitch {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: inherit;
  color: var(--color-violet-light);
  opacity: 0;
  pointer-events: none;
  /* смешивание «screen»: копия лишь подсвечивает текст, а не перекрывает его */
  mix-blend-mode: screen;
}

.app-button:hover .app-button__glitch,
.app-button:focus-visible .app-button__glitch,
.app-button--active .app-button__glitch {
  opacity: 0.85;
  animation: glitch 420ms var(--ease-glitch) infinite;
}

/* ---------- menu: крупный пункт главного меню ---------- */
.app-button--menu {
  font-size: max(calc(var(--fs-min-md) * 1.6), calc(var(--px) * 78));
  padding: calc(var(--px) * 10) calc(var(--px) * 6);
}

/* Подсветка пункта меню управляется только классом active (наведение/фокус ставит его
   AppNavigation и снимает при уходе) — так на тач-экранах ничего не залипает от :hover */
.app-button--menu:hover:not(.app-button--active) .app-button__glitch {
  opacity: 0;
  animation: none;
}

.app-button--menu:focus-visible,
.app-button--menu.app-button--active {
  color: #f3ecfb;
  text-shadow:
    calc(var(--px) * 5) 0 0 var(--color-violet),
    calc(var(--px) * -3) 0 0 var(--color-slate);
}

/* ---------- primary / ghost / danger: кнопка в пиксельной рамке ---------- */
.app-button--primary,
.app-button--danger,
.app-button--ghost {
  --frame-w: max(2px, calc(var(--px) * 5));
  --frame-color: var(--color-neon);
  --frame-bg: var(--color-ink);
  isolation: isolate;
  font-size: max(var(--fs-min-sm), calc(var(--px) * 26));
  padding: calc(var(--px) * 22) calc(var(--px) * 32);
}

.app-button--primary::before,
.app-button--danger::before,
.app-button--ghost::before,
.app-button--primary::after,
.app-button--danger::after,
.app-button--ghost::after {
  content: '';
  position: absolute;
  z-index: -1;
  clip-path: var(--pixel-poly);
  transition: background var(--transition-fast) steps(2);
}

.app-button--primary::before,
.app-button--danger::before,
.app-button--ghost::before {
  inset: 0;
  background: var(--frame-color);
}

.app-button--primary::after,
.app-button--danger::after,
.app-button--ghost::after {
  inset: var(--frame-w);
  background: var(--frame-bg);
}

.app-button--primary:hover,
.app-button--primary:focus-visible {
  --frame-color: var(--color-neon-bright);
  --frame-bg: var(--color-neon);
}

.app-button--primary:active,
.app-button--danger:active,
.app-button--ghost:active {
  transform: translateY(calc(var(--px) * 4));
}

.app-button--danger {
  --frame-color: var(--color-danger);
}

.app-button--danger:hover,
.app-button--danger:focus-visible {
  --frame-bg: var(--color-danger);
}

.app-button--ghost {
  /* сплошной чёрный фон и рамка — кнопку видно даже поверх молний */
  --frame-color: var(--color-violet);
  --frame-bg: #000;
  color: var(--color-text);
}

.app-button--ghost:hover,
.app-button--ghost:focus-visible {
  --frame-color: var(--color-neon-bright);
}

.app-button--locked {
  color: #4a4560;
}

.app-button--locked.app-button--active,
.app-button--locked:focus-visible {
  color: #6b6584;
  text-shadow: none;
}

.app-button--locked .app-button__glitch {
  display: none;
}

.app-button--disabled {
  opacity: 0.4;
  pointer-events: none;
}
</style>
