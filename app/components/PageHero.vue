<script setup lang="ts">
withDefaults(
  defineProps<{
    eyebrow?: string
    title: string
    description?: string
    crumbs?: Array<{ label: string; to?: string }>
    size?: 'md' | 'sm'
  }>(),
  { eyebrow: '', description: '', crumbs: () => [], size: 'md' }
)
</script>

<template>
  <section class="relative isolate overflow-hidden bg-night text-white">
    <div class="absolute inset-0 -z-10 bg-[radial-gradient(90%_120%_at_85%_-10%,rgb(37_99_235/0.42),transparent_55%),radial-gradient(70%_90%_at_0%_110%,rgb(6_182_212/0.22),transparent_60%)]" aria-hidden="true" />
    <div class="bg-grid-dark absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black,transparent_92%)]" aria-hidden="true" />
    <div class="container-x relative py-10 sm:py-14" :class="size === 'md' ? 'lg:py-16' : ''">
      <nav v-if="crumbs.length" aria-label="Breadcrumb" class="mb-5">
        <ol class="flex flex-wrap items-center gap-1.5 text-[13px] text-slate-400">
          <li v-for="(c, i) in crumbs" :key="c.label + i" class="flex items-center gap-1.5">
            <DynamicIcon v-if="i > 0" name="ChevronRight" :size="14" class="text-slate-600" />
            <NuxtLink v-if="c.to && i < crumbs.length - 1" :to="c.to" class="transition-colors hover:text-white">{{ c.label }}</NuxtLink>
            <span v-else class="font-medium text-slate-200" aria-current="page">{{ c.label }}</span>
          </li>
        </ol>
      </nav>
      <div class="grid gap-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <div class="max-w-3xl">
          <p v-if="eyebrow" class="eyebrow !text-cyan-300">
            <span class="inline-block h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
            {{ eyebrow }}
          </p>
          <h1 class="mt-3 text-3xl leading-[1.08] font-semibold tracking-[-0.035em] text-white sm:text-4xl lg:text-[2.9rem]">
            {{ title }}
          </h1>
          <p v-if="description" class="mt-4 max-w-2xl text-[15px] leading-relaxed text-slate-300 sm:text-base">
            {{ description }}
          </p>
        </div>
        <div v-if="$slots.default" class="shrink-0">
          <slot />
        </div>
      </div>
    </div>
  </section>
</template>
