<template>
  <MenuScreen lightning="corners" back>
    <section class="about" aria-labelledby="about-title">
      <h1 id="about-title" class="about__title">команда</h1>
      <p class="about__lead">студенты сургу, группа 609-51</p>

      <ul class="about__team">
        <li v-for="m in team" :key="m.name" class="about__member">
          <span class="about__name">{{ m.name }}</span>
          <span class="about__role">{{ m.role }}</span>
        </li>
      </ul>

      <AppNavigation :items="links" :font-size="40" :gap="0" aria-label="Мы в сети" />
    </section>

    <template #bottom>
      <div class="about__bottom">
        <MaskRow :states="['whole', 'whole', 'whole']" size="md" />
        <AppFooter>© {{ year }} Debug Protocol</AppFooter>
      </div>
    </template>
  </MenuScreen>
</template>

<script>
import MenuScreen from '../components/layout/MenuScreen.vue'
import AppNavigation from '../components/layout/AppNavigation.vue'
import AppFooter from '../components/layout/AppFooter.vue'
import MaskRow from '../components/common/MaskRow.vue'

const LINKS = [
  { id: 'github', label: 'github', href: 'https://github.com/molotkovanton2000-sketch/DebugProtocol-WebGame' },
]

const TEAM = [
  { name: 'Молотков А. Д.', role: 'тимлид, full stack: архитектура, игровая логика, роутинг, ревью кода' },
  { name: 'Григоркин А. Д.', role: 'дизайнер: макеты в figma, боссы, анимации, цвета' },
  { name: 'Коняхин А. В.', role: 'вёрстка: экраны, адаптив, общие компоненты' },
  { name: 'Наташкин А. А.', role: 'контент: задания, реплики боссов, звуки, тестирование' },
]

/** Экран «О нас»: команда (кто чем занимался) и ссылка на GitHub. */
export default {
  name: 'AboutView',
  components: { MenuScreen, AppNavigation, AppFooter, MaskRow },
  setup() {
    return { links: LINKS, team: TEAM, year: new Date().getFullYear() }
  },
}
</script>

<style>
.about {
  width: min(100%, calc(var(--px) * 900));
  max-height: 100%;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: calc(var(--px) * 16);
}

.about__title {
  font-size: max(18px, calc(var(--px) * 36));
  font-weight: 400;
  text-transform: uppercase;
}

.about__lead {
  font-size: max(var(--fs-min-sm), calc(var(--px) * 19));
  line-height: 1.6;
  color: var(--color-violet-light);
}

.about__team {
  display: flex;
  flex-direction: column;
  gap: calc(var(--px) * 12);
  padding: calc(var(--px) * 14) 0;
  border-top: max(1px, calc(var(--px) * 3)) dashed var(--color-violet);
  border-bottom: max(1px, calc(var(--px) * 3)) dashed var(--color-violet);
}

.about__member {
  display: flex;
  flex-direction: column;
  gap: calc(var(--px) * 6);
  line-height: 1.5;
}

.about__name {
  font-size: max(var(--fs-min-sm), calc(var(--px) * 18));
  color: var(--color-text);
}

.about__role {
  font-size: max(var(--fs-min-xs), calc(var(--px) * 15));
  color: var(--color-text-muted);
}

.about .app-navigation__list {
  align-items: flex-start;
}

.about__bottom {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: calc(var(--px) * 18);
}

/* на экране «О нас» блок и так плотный — между ним и масками меньше места */
.menu-screen__left:has(.about) {
  gap: calc(var(--px) * 30);
}

@media (orientation: portrait) {
  .about {
    width: 100%;
  }

  .about__name {
    font-size: max(var(--fs-min-sm), calc(var(--px) * 30));
  }

  .about__role {
    font-size: max(var(--fs-min-xs), calc(var(--px) * 24));
  }

  .about .app-navigation__list {
    align-items: center;
  }
}
</style>
