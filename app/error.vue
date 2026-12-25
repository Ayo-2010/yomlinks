<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()

const is404 = computed(() => props.error?.statusCode === 404)
const title = computed(() => (is404.value ? 'Page not found' : 'Something went wrong'))

useHead({
  title: title.value,
  meta: [{ name: 'robots', content: 'noindex' }]
})

function goHome() {
  clearError({ redirect: '/' })
}
</script>

<template>
  <div class="relative isolate flex min-h-screen flex-col overflow-hidden bg-night text-white">
    <div class="absolute inset-0 -z-10 bg-[radial-gradient(70%_70%_at_80%_10%,rgb(37_99_235/0.4),transparent_55%),radial-gradient(50%_60%_at_10%_90%,rgb(6_182_212/0.18),transparent_60%)]" aria-hidden="true" />
    <div class="bg-grid-dark absolute inset-0 -z-10 [mask-image:radial-gradient(80%_80%_at_50%_40%,black,transparent)]" aria-hidden="true" />

    <header class="container-x flex h-20 items-center justify-between">
      <AppLogo light />
      <NuxtLink to="/contact" class="btn btn-outline-light btn-sm">Contact support</NuxtLink>
    </header>

    <main class="container-x flex flex-1 flex-col items-center justify-center py-16 text-center">
      <p class="text-[88px] leading-none font-bold tracking-[-0.06em] text-gradient sm:text-[140px]">
        {{ error?.statusCode || 500 }}
      </p>
      <h1 class="mt-4 text-2xl font-semibold tracking-[-0.03em] text-white sm:text-4xl">{{ title }}</h1>
      <p class="mt-3 max-w-md text-[15px] leading-relaxed text-slate-400">
        <template v-if="is404">
          The page you are looking for may have been moved, removed, or the link may be incorrect. Let's get you back on track.
        </template>
        <template v-else>
          An unexpected error occurred while loading this page. Please try again — if it keeps happening, let our team know.
        </template>
      </p>
      <div class="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" class="btn btn-primary btn-lg" @click="goHome">
          <DynamicIcon name="ArrowLeft" :size="17" /> Back to homepage
        </button>
        <NuxtLink to="/shop" class="btn btn-outline-light btn-lg">
          <DynamicIcon name="ShoppingBag" :size="17" /> Browse products
        </NuxtLink>
      </div>
    </main>

    <footer class="container-x border-t border-white/10 py-6 text-center text-xs text-slate-500">
      Need help finding something? <NuxtLink to="/contact" class="text-cyan-300 hover:underline">Talk to our team</NuxtLink> or call us during business hours.
    </footer>
  </div>
</template>
