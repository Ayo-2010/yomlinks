<script setup lang="ts">
import { Star } from '@lucide/vue'

const ui = useUi()
const { success } = useToast()

const form = reactive({ customer_name: '', email: '', rating: 0, product_service: '', review: '', website: '' })
const errors = ref<Record<string, string>>({})
const formError = ref('')
const busy = ref(false)
const done = ref(false)
const hovered = ref(0)

const open = computed({
  get: () => ui.testimonialOpen.value,
  set: (v: boolean) => {
    if (!v) ui.closeTestimonial()
  }
})

watch(open, (isOpen) => {
  if (!isOpen) return
  errors.value = {}
  formError.value = ''
  done.value = false
  form.customer_name = ''
  form.email = ''
  form.rating = 0
  form.product_service = ''
  form.review = ''
  form.website = ''
})

const ratingLabels = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent']

async function submit() {
  formError.value = ''
  errors.value = {}
  if (form.customer_name.trim().length < 2) errors.value.customer_name = 'Enter your name.'
  if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.value.email = 'Enter a valid email address.'
  if (form.rating < 1) errors.value.rating = 'Choose a rating from 1 to 5 stars.'
  if (form.review.trim().length < 15) errors.value.review = 'Please write at least 15 characters about your experience.'
  if (Object.keys(errors.value).length) return

  busy.value = true
  try {
    await $fetch('/api/testimonials', {
      method: 'POST',
      body: {
        customer_name: form.customer_name.trim(),
        email: form.email.trim(),
        rating: form.rating,
        product_service: form.product_service.trim(),
        review: form.review.trim(),
        website: form.website
      }
    })
    done.value = true
    success('Review submitted', 'Thank you for sharing your experience.')
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields
    formError.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <AppModal v-model="open" title="Share your experience" description="Bought from us or used our repair service? We would love to hear how it went." size="md">
    <div v-if="done" class="flex flex-col items-center py-6 text-center">
      <span class="grid h-14 w-14 place-items-center rounded-2xl bg-green-50 text-green-600">
        <DynamicIcon name="CircleCheck" :size="28" />
      </span>
      <h3 class="mt-4 text-lg font-semibold">Thank you for your feedback</h3>
      <p class="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
        Your review has been received and will appear on the site once a member of our team has approved it.
      </p>
      <button type="button" class="btn btn-primary mt-5" @click="open = false">Close</button>
    </div>

    <form v-else class="space-y-4" novalidate @submit.prevent="submit">
      <div v-if="formError" class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
        <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
        <span>{{ formError }}</span>
      </div>

      <div>
        <span class="label">Your rating <span class="text-danger">*</span></span>
        <div class="flex items-center gap-1.5" role="radiogroup" aria-label="Rating">
          <button
            v-for="i in 5"
            :key="i"
            type="button"
            role="radio"
            :aria-checked="form.rating === i"
            :aria-label="`${i} star${i > 1 ? 's' : ''} — ${ratingLabels[i]}`"
            class="grid h-10 w-10 cursor-pointer place-items-center rounded-xl transition hover:bg-amber-50"
            @click="form.rating = i"
            @mouseenter="hovered = i"
            @mouseleave="hovered = 0"
          >
            <Star
              :size="26"
              :fill="(hovered || form.rating) >= i ? 'currentColor' : 'none'"
              :class="(hovered || form.rating) >= i ? 'text-amber-400' : 'text-slate-300'"
              :stroke-width="1.5"
            />
          </button>
          <span v-if="hovered || form.rating" class="ml-2 text-sm font-medium text-slate-600">{{ ratingLabels[hovered || form.rating] }}</span>
        </div>
        <p v-if="errors.rating" class="field-error">{{ errors.rating }}</p>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="label" for="ts-name">Your name <span class="text-danger">*</span></label>
          <input id="ts-name" v-model="form.customer_name" type="text" class="input" :class="errors.customer_name ? 'input-invalid' : ''" autocomplete="name" placeholder="e.g. Chinedu A." />
          <p v-if="errors.customer_name" class="field-error">{{ errors.customer_name }}</p>
        </div>
        <div>
          <label class="label" for="ts-email">Email <span class="font-normal text-slate-400">(not published)</span></label>
          <input id="ts-email" v-model="form.email" type="email" class="input" :class="errors.email ? 'input-invalid' : ''" autocomplete="email" placeholder="you@example.com" />
          <p v-if="errors.email" class="field-error">{{ errors.email }}</p>
        </div>
      </div>

      <div>
        <label class="label" for="ts-product">Product or service</label>
        <input id="ts-product" v-model="form.product_service" type="text" class="input" placeholder="e.g. Laptop battery replacement, HP EliteBook purchase" />
      </div>

      <div>
        <label class="label" for="ts-review">Your review <span class="text-danger">*</span></label>
        <textarea id="ts-review" v-model="form.review" class="textarea" :class="errors.review ? 'input-invalid' : ''" rows="4" placeholder="Tell us what you bought or had repaired, and how the experience was." />
        <p class="mt-1.5 text-xs text-slate-400">Minimum 15 characters. Reviews are checked before publishing.</p>
        <p v-if="errors.review" class="field-error">{{ errors.review }}</p>
      </div>

      <div class="hidden" aria-hidden="true">
        <label for="ts-website">Website</label>
        <input id="ts-website" v-model="form.website" type="text" tabindex="-1" autocomplete="off" />
      </div>

      <div class="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        <button type="button" class="btn btn-outline" :disabled="busy" @click="open = false">Cancel</button>
        <button type="submit" class="btn btn-primary" :disabled="busy">
          <DynamicIcon v-if="busy" name="LoaderCircle" :size="16" class="animate-spin" />
          <DynamicIcon v-else name="Send" :size="16" />
          {{ busy ? 'Submitting…' : 'Submit review' }}
        </button>
      </div>
    </form>
  </AppModal>
</template>
