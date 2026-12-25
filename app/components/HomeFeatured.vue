<script setup lang="ts">
import type { Product } from '~~/shared/types'

const props = withDefaults(
  defineProps<{
    products: Product[]
    newArrivals?: Product[]
    intro: { title: string; description: string }
  }>(),
  { newArrivals: () => [] }
)

const tab = ref<'featured' | 'new'>('featured')
const canSwitch = computed(() => props.newArrivals.length > 0 && props.products.length > 0)
const list = computed(() => (tab.value === 'new' && props.newArrivals.length ? props.newArrivals : props.products))

watch(
  () => [props.products.length, props.newArrivals.length],
  () => {
    if (tab.value === 'featured' && !props.products.length && props.newArrivals.length) tab.value = 'new'
  },
  { immediate: true }
)
</script>

<template>
  <section v-if="products.length || newArrivals.length" class="section bg-surface">
    <div class="container-x">
      <div v-reveal>
        <SectionHeading eyebrow="Handpicked for you" :title="intro.title" :description="intro.description">
          <template #action>
            <div class="flex flex-wrap items-center gap-2">
              <div v-if="canSwitch" class="inline-flex rounded-xl border border-line bg-white p-1 shadow-sm">
                <button
                  type="button"
                  class="cursor-pointer rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition"
                  :class="tab === 'featured' ? 'bg-ink text-white shadow-sm' : 'text-slate-600 hover:text-ink'"
                  @click="tab = 'featured'"
                >
                  Featured
                </button>
                <button
                  type="button"
                  class="cursor-pointer rounded-lg px-3.5 py-1.5 text-[13px] font-semibold transition"
                  :class="tab === 'new' ? 'bg-ink text-white shadow-sm' : 'text-slate-600 hover:text-ink'"
                  @click="tab = 'new'"
                >
                  New arrivals
                </button>
              </div>
              <NuxtLink to="/shop" class="btn btn-outline">
                View all <DynamicIcon name="ArrowRight" :size="16" />
              </NuxtLink>
            </div>
          </template>
        </SectionHeading>
      </div>

      <div :key="tab" class="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <ProductCard v-for="(p, i) in list" :key="p.id" :product="p" :delay="(i % 4) * 60" />
      </div>

      <div class="mt-10 flex justify-center sm:hidden">
        <NuxtLink to="/shop" class="btn btn-primary">
          Browse all products <DynamicIcon name="ArrowRight" :size="16" />
        </NuxtLink>
      </div>
    </div>
  </section>
</template>
