<template>
  <form class="answer-input" :class="`answer-input--${state}`" @submit.prevent="submit">
    <label class="visually-hidden" :for="id">{{ label }}</label>
    <div class="answer-input__editor" :style="{ '--note-h': noteHeight + 'px' }">
      <!-- нумерация строк: синхронно прокручивается с полем -->
      <ol ref="gutter" class="answer-input__gutter" aria-hidden="true">
        <li v-for="n in lineCount" :key="n">{{ n }}</li>
      </ol>
      <!-- реплика вируса: серым, как подсказка «пиши код на js», над строками кода -->
      <p v-if="note" ref="noteEl" class="answer-input__note" aria-live="polite">
        {{ note }}<span class="answer-input__note-caret" aria-hidden="true">_</span>
      </p>
      <textarea
        :id="id"
        ref="field"
        v-model="value"
        class="answer-input__field"
        :placeholder="placeholder"
        :disabled="disabled"
        spellcheck="false"
        autocomplete="off"
        autocapitalize="off"
        wrap="off"
        @keydown.enter="onEnter"
        @input="$emit('typing')"
        @scroll="syncScroll"
      />
    </div>
    <button
      type="submit"
      class="answer-input__send"
      :disabled="disabled || !value.trim()"
      aria-label="проверить"
      title="проверить"
    >
      &#9654;
    </button>
  </form>
</template>

<script>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'

let uid = 0
const MIN_LINES = 14

/**
 * Окно ввода кода: нумерация строк, полоски между строками, ничего лишнего.
 * Enter — отправить, Shift+Enter — перенос строки.
 * В режиме multiline: Enter — перенос, Ctrl/Cmd+Enter — отправить.
 * state: idle | success | error (подсветка)
 */
export default {
  name: 'AnswerInput',
  props: {
    label: { type: String, default: 'код на javascript' },
    placeholder: { type: String, default: 'пиши код на js здесь' },
    disabled: { type: Boolean, default: false },
    /** реплика вируса — показывается серым в окне кода над строками */
    note: { type: String, default: '' },
    state: { type: String, default: 'idle' },
    /** многострочный режим (задачи «напиши код»): Enter — перенос, Ctrl+Enter — отправка */
    multiline: { type: Boolean, default: false },
  },
  emits: ['submit', 'typing'],
  setup(props, { emit, expose }) {
    const id = `answer-${++uid}`
    const value = ref('')
    const field = ref(null)
    const gutter = ref(null)

    // высота реплики: строки кода сдвигаются под неё
    const noteEl = ref(null)
    const noteHeight = ref(0)
    let ro = null
    const measure = () => {
      noteHeight.value = noteEl.value ? noteEl.value.offsetHeight : 0
    }
    onMounted(() => {
      ro = new ResizeObserver(measure)
      watch(
        noteEl,
        (el, old) => {
          if (old) ro.unobserve(old)
          if (el) ro.observe(el)
          measure()
        },
        { immediate: true },
      )
    })
    onBeforeUnmount(() => ro && ro.disconnect())

    const lineCount = computed(() => Math.max(MIN_LINES, value.value.split('\n').length))

    const submit = () => {
      if (props.disabled || !value.value.trim()) return
      emit('submit', value.value)
    }

    const onEnter = (e) => {
      const send = props.multiline ? e.ctrlKey || e.metaKey : !e.shiftKey
      if (!send) return
      e.preventDefault()
      submit()
    }

    const syncScroll = () => {
      if (gutter.value && field.value) gutter.value.scrollTop = field.value.scrollTop
    }

    const clear = () => {
      value.value = ''
    }
    const focus = () => field.value && field.value.focus()

    expose({ clear, focus })
    return { id, value, field, gutter, noteEl, noteHeight, lineCount, submit, onEnter, syncScroll }
  },
}
</script>

<style>
.answer-input {
  --line: max(22px, calc(var(--px) * 40));
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
  display: flex;
}

.answer-input__editor {
  --pad-top: calc(var(--px) * 12 + var(--note-h, 0px));
  position: relative;
  flex: 1;
  min-width: 0;
  display: flex;
}

.answer-input__gutter {
  flex: none;
  width: max(30px, calc(var(--px) * 64));
  overflow: hidden;
  padding: var(--pad-top) calc(var(--px) * 14) 0 0;
  border-right: max(2px, calc(var(--px) * 4)) solid var(--color-violet);
  font-size: max(var(--fs-min-xs), calc(var(--px) * 16));
  line-height: var(--line);
  text-align: right;
  color: var(--color-violet);
  user-select: none;
}

.answer-input__field {
  flex: 1;
  min-width: 0;
  resize: none;
  padding: var(--pad-top) calc(var(--px) * 18) calc(var(--px) * 12);
  white-space: pre;
  overflow: auto;
  font-size: max(var(--fs-min-md), calc(var(--px) * 22));
  line-height: var(--line);
  color: var(--color-text);
  caret-color: var(--color-neon-bright);
  outline: none;
  /* полоски между строками (пиксельные, через строку темнее), прокручиваются вместе с текстом */
  background: linear-gradient(
      to bottom,
      transparent calc(var(--line) - max(1px, calc(var(--px) * 3))),
      rgba(118, 66, 138, 0.3) calc(var(--line) - max(1px, calc(var(--px) * 3)))
    )
    0 var(--pad-top) / 100% var(--line) repeat-y local;
}

.answer-input__note {
  position: absolute;
  z-index: 1;
  top: 0;
  left: 0;
  right: calc(var(--px) * 10);
  margin: 0;
  padding: calc(var(--px) * 12) calc(var(--px) * 18) calc(var(--px) * 6);
  padding-left: calc(max(30px, calc(var(--px) * 64)) + max(2px, calc(var(--px) * 4)) + calc(var(--px) * 18));
  background: #000;
  font-size: max(var(--fs-min-sm), calc(var(--px) * 17));
  line-height: 1.7;
  color: #5d5775;
  text-transform: lowercase;
  pointer-events: none;
}

.answer-input__note-caret {
  animation: blink 1.1s steps(1) infinite;
}

.answer-input__field::placeholder {
  font-size: max(var(--fs-min-sm), calc(var(--px) * 17));
  color: #5d5775;
}

/* Подсветка ответа: рамка отдельным слоем поверх всего окна (и над репликой вируса),
   поэтому она замкнутая, без разрывов */
.answer-input__editor::after {
  content: '';
  position: absolute;
  z-index: 2;
  inset: 0;
  border: max(2px, calc(var(--px) * 4)) solid transparent;
  pointer-events: none;
  transition: border-color 160ms steps(2);
}

.answer-input--success .answer-input__editor::after {
  border-color: var(--color-success);
}

.answer-input--error .answer-input__editor::after {
  border-color: var(--color-danger);
}

.answer-input--error .answer-input__editor {
  animation: shake 520ms steps(6, end) 1;
}

/* Кнопка «проверить» в углу окна — пиксельная, Enter работает и без неё */
.answer-input__send {
  --pix: max(2px, calc(var(--px) * 6));
  position: absolute;
  right: calc(var(--px) * 14);
  bottom: calc(var(--px) * 24);
  width: max(34px, calc(var(--px) * 58));
  height: max(34px, calc(var(--px) * 58));
  display: grid;
  place-items: center;
  padding-left: calc(var(--px) * 4);
  font-size: max(12px, calc(var(--px) * 18));
  color: #fff;
  background: var(--color-violet);
  clip-path: var(--pixel-poly);
  transition: background var(--transition-fast) steps(2);
}

.answer-input__send:hover:not(:disabled),
.answer-input__send:focus-visible {
  outline: none;
  background: var(--color-neon-bright);
}

.answer-input__send:disabled {
  opacity: 0.35;
}

/* Телефоны: шрифт поля не меньше 16px, иначе iOS при фокусе приближает страницу */
@media (pointer: coarse) {
  .answer-input {
    --line: max(28px, calc(var(--px) * 52));
  }

  .answer-input__field,
  .answer-input__note {
  position: absolute;
  z-index: 1;
  top: 0;
  left: 0;
  right: calc(var(--px) * 10);
  margin: 0;
  padding: calc(var(--px) * 12) calc(var(--px) * 18) calc(var(--px) * 6);
  padding-left: calc(max(30px, calc(var(--px) * 64)) + max(2px, calc(var(--px) * 4)) + calc(var(--px) * 18));
  background: #000;
  font-size: max(var(--fs-min-sm), calc(var(--px) * 17));
  line-height: 1.7;
  color: #5d5775;
  text-transform: lowercase;
  pointer-events: none;
}

.answer-input__note-caret {
  animation: blink 1.1s steps(1) infinite;
}

.answer-input__field::placeholder {
    font-size: 16px;
  }
}
</style>
