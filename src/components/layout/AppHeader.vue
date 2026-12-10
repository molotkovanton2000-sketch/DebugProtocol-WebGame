<template>
  <header class="app-header">
    <RouterLink to="/" class="app-header__logo" aria-label="Debug protocol — на главную">
      Debug protocol
    </RouterLink>
    <div class="app-header__aside">
      <slot>
        <AppButton v-if="back" variant="ghost" class="app-header__back" @click="goBack">
          &lt; назад
        </AppButton>
      </slot>
      <SoundToggle class="app-header__sound" />
    </div>
  </header>
</template>

<script>
import { onBeforeUnmount, onMounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import AppButton from '../common/AppButton.vue'
import SoundToggle from '../common/SoundToggle.vue'

/** Шапка: логотип «Debug protocol», кнопка «назад» (и Esc), звук вкл/выкл. */
export default {
  name: 'AppHeader',
  components: { RouterLink, AppButton, SoundToggle },
  props: {
    back: { type: Boolean, default: false },
    backTo: { type: String, default: '/' },
  },
  setup(props) {
    const router = useRouter()
    const goBack = () => router.push(props.backTo)

    const onKey = (e) => {
      if (props.back && e.key === 'Escape') goBack()
    }
    onMounted(() => window.addEventListener('keydown', onKey))
    onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

    return { goBack }
  },
}
</script>

<style>
.app-header {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: calc(var(--px) * 24) calc(var(--px) * 30);
}

/* логотип не вылезает за экран: шрифт не больше ширины / 15 знаков */
.app-header__logo {
  font-size: min(calc(var(--px) * 84), calc((100cqw - var(--pad-x, 0px) * 2) / 15));
  line-height: 1;
  letter-spacing: calc(var(--px) * 2);
  white-space: nowrap;
  color: var(--color-text);
}

.app-header__logo:hover,
.app-header__logo:focus-visible {
  outline: none;
  text-shadow: calc(var(--px) * 6) 0 0 var(--color-violet);
}

.app-header__aside {
  display: flex;
  align-items: center;
  gap: calc(var(--px) * 20);
  margin-top: calc(var(--px) * 18);
  margin-left: auto;
}

.app-header__back {
  font-size: max(var(--fs-min-sm), calc(var(--px) * 24));
}

/* Телефон: логотип слева, кнопка звука сбоку (справа), «назад» строкой ниже по центру */
@media (orientation: portrait) {
  .app-header {
    position: relative;
    justify-content: center;
    padding-right: calc(max(36px, calc(var(--px) * 110)) + calc(var(--px) * 16));
  }

  .app-header__logo {
    font-size: min(calc(var(--px) * 80), calc((100cqw - var(--pad-x, 0px) * 2 - max(36px, calc(var(--px) * 110)) - calc(var(--px) * 16)) / 14.5));
  }

  .app-header__aside {
    display: contents;
  }

  .app-header__back {
    order: 3;
    margin: calc(var(--px) * 30) auto 0;
    font-size: max(var(--fs-min-sm), calc(var(--px) * 30));
  }

  .app-header__sound {
    position: absolute;
    top: 50%;
    right: 0;
    transform: translateY(-50%);
  }

  .app-header__back ~ .app-header__sound,
  .app-header__sound:not(:only-child) {
    top: 0;
    transform: none;
  }
}
</style>
