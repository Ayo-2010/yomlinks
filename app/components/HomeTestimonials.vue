<script setup lang="ts">
import type { Testimonial } from '~~/shared/types'

const props = defineProps<{ items: Testimonial[]; intro: { title: string; description: string } }>()

const ui = useUi()
const shown = computed(() => props.items.slice(0, 6))
</script>

<template>
  <!-- Only approved reviews from real customers are ever shown here. -->
  <section v-if="shown.length" class="section bg-surface">
    <div class="container-x">
      <div v-reveal>
        <SectionHeading eyebrow="Customer feedback" :title="intro.title" :description="intro.description">
          <template #action>
            <button type="button" class="btn btn-outline" @click="ui.openTestimonial()">
              <DynamicIcon name="MessageSquareQuote" :size="16" /> Leave a review
            </button>
          </template>
        </SectionHeading>
      </div>

      <div class="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        <figure
          v-for="(t, i) in shown"
          :key="t.id"
          v-reveal="{ delay: (i % 3) * 70 }"
          class="flex h-full flex-col rounded-2xl border border-line bg-white p-6 shadow-card"
        >
          <div class="flex items-center justify-between gap-3">
            <StarRating :rating="t.rating" :size="16" />
            <DynamicIcon name="Quote" :size="22" class="text-slate-200" />
          </div>
          <blockquote class="mt-4 flex-1 text-[15px] leading-relaxed text-slate-700">
            “{{ t.review }}”
          </blockquote>
          <figcaption class="mt-5 flex items-center gap-3 border-t border-line pt-4">
            <span class="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-accent text-sm font-semibold text-white">
              {{ initials(t.customer_name) }}
            </span>
            <div class="min-w-0">
              <p class="truncate text-sm font-semibold text-ink">{{ t.customer_name }}</p>
              <p class="truncate text-xs text-muted">{{ t.product_service || 'Verified customer' }} · {{ formatDate(t.created_at) }}</p>
            </div>
          </figcaption>
        </figure>
      </div>
    </div>
  </section>
</template>
