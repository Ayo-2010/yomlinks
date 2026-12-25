import type { Directive, DirectiveBinding } from 'vue'

interface RevealOptions {
  type?: '' | 'left' | 'right' | 'zoom'
  delay?: number
}

type RevealValue = RevealOptions | '' | 'left' | 'right' | 'zoom' | undefined

function parse(value: RevealValue): { type: string; delay: number } {
  if (typeof value === 'string') return { type: value, delay: 0 }
  return { type: value?.type ?? '', delay: value?.delay ?? 0 }
}

/**
 * v-reveal — fades/slides an element in when it scrolls into view.
 * SSR renders the initial `data-reveal` attribute (see main.css); motion is skipped for reduced-motion users.
 */
export default defineNuxtPlugin((nuxtApp) => {
  const reveal: Directive<HTMLElement, RevealValue> = {
    getSSRProps(binding: DirectiveBinding<RevealValue>) {
      const { type, delay } = parse(binding.value)
      return {
        'data-reveal': type,
        ...(delay ? { style: `--reveal-delay:${delay}ms` } : {})
      }
    },
    mounted(el, binding) {
      const { delay } = parse(binding.value)
      if (delay) el.style.setProperty('--reveal-delay', `${delay}ms`)

      const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      if (reduce || typeof IntersectionObserver === 'undefined') {
        el.classList.add('is-revealed')
        return
      }

      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              el.classList.add('is-revealed')
              observer.unobserve(el)
            }
          }
        },
        { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
      )
      observer.observe(el)
      ;(el as HTMLElement & { __revealObserver?: IntersectionObserver }).__revealObserver = observer
    },
    unmounted(el) {
      const elx = el as HTMLElement & { __revealObserver?: IntersectionObserver }
      elx.__revealObserver?.disconnect()
      delete elx.__revealObserver
    }
  }

  nuxtApp.vueApp.directive('reveal', reveal)
})
