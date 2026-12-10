<template>
  <footer class="app-footer">
    <slot>© {{ year }} Debug Protocol team</slot>
  </footer>
</template>

<script>
/** Подвал с копирайтом. */
export default {
  name: 'AppFooter',
  setup() {
    return { year: new Date().getFullYear() }
  },
}
</script>

<style>
.app-footer {
  padding: 0 calc(var(--px) * 20);
  text-align: center;
  font-size: max(var(--fs-min-xs), calc(var(--px) * 16));
  line-height: 1.6;
  color: var(--color-text-muted);
}
</style>
