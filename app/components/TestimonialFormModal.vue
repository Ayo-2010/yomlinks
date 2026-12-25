<script setup lang="ts">
import { Star } from '@lucide/vue'

const props = defineProps<{
  modelValue: boolean
}>()
const emit = defineEmits<{ 'update:modelValue': [boolean]; saved: [] }>()

const toast = useToast()

const form = reactive({
  customer_name: '',
  email: '',
  rating: 5,
  review: '',
  product_service: '',
  image_url: '',
  is_featured: false
})
const errors = ref<Record<string, string>>({})
const formError = ref('')
const saving = ref(false)
const hoverRating = ref(0)

const open = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v)
})

const RATING_WORDS: Record<number, string> = { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Very good', 5: 'Excellent' }

function reset() {
  errors.value = {}
  formError.value = ''
  form.customer_name = ''
  form.email = ''
  form.rating = 5
  form.review = ''
  form.product_service = ''
  form.image_url = ''
  form.is_featured = false
  hoverRating.value = 0
}

watch(
  () => props.modelValue,
  (v) => {
    if (v) reset()
  }
)

async function save() {
  if (saving.value) return
  formError.value = ''
  const fields: Record<string, string> = {}
  if (form.customer_name.trim().length < 2) fields.customer_name = 'Enter the customer’s name.'
  if (form.email.trim() && !looksLikeEmail(form.email.trim())) fields.email = 'Enter a valid email address, or leave it blank.'
  if (form.rating < 1 || form.rating > 5) fields.rating = 'Choose a rating between 1 and 5.'
  if (form.review.trim().length < 15) fields.review = 'The review should be at least 15 characters.'
  if (form.image_url && !/^(\/[A-Za-z0-9_\-./]+|https?:\/\/\S+)$/.test(form.image_url.trim())) fields.image_url = 'Enter a valid image URL or upload an image.'
  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }
  errors.value = {}
  saving.value = true
  try {
    const res = await adminFetch<{ ok: boolean; id: string; message: string }>('/api/admin/testimonials', {
      method: 'POST',
      body: {
        customer_name: form.customer_name.trim(),
        email: form.email.trim(),
        rating: Number(form.rating),
        review: form.review.trim(),
        product_service: form.product_service.trim(),
        image_url: (form.image_url || '').trim(),
        is_featured: form.is_featured
      }
    })
    toast.success('Testimonial published', res.message || 'The review is now live on the storefront.')
    open.value = false
    emit('saved')
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields || {}
    formError.value = e.message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <AppModal
    v-model="open"
    title="Add a testimonial"
    description="Record a review you genuinely received from a customer (in store, by WhatsApp or email). It is published immediately."
    size="lg"
    :persistent="saving"
  >
    <form id="testimonial-form" class="space-y-4" novalidate @submit.prevent="save">
      <div v-if="formError" class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
        <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
        <span>{{ formError }}</span>
      </div>

      <div class="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[13px] leading-relaxed text-amber-900">
        <p class="flex items-start gap-2">
          <DynamicIcon name="ShieldCheck" :size="16" class="mt-0.5 shrink-0" />
          <span>Only add testimonials from real customers about real purchases. Never write or edit a review on a customer's behalf without their permission.</span>
        </p>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="label" for="t-name">Customer name <span class="text-danger">*</span></label>
          <input id="t-name" v-model="form.customer_name" type="text" class="input" :class="errors.customer_name ? 'input-invalid' : ''" maxlength="100" placeholder="e.g. Chinedu O." />
          <p v-if="errors.customer_name" class="field-error">{{ errors.customer_name }}</p>
        </div>
        <div>
          <label class="label" for="t-email">Customer email <span class="font-normal text-slate-400">(optional)</span></label>
          <input id="t-email" v-model="form.email" type="email" class="input" :class="errors.email ? 'input-invalid' : ''" maxlength="254" placeholder="Used only to verify authenticity — never published" autocomplete="off" />
          <p v-if="errors.email" class="field-error">{{ errors.email }}</p>
        </div>
      </div>

      <div>
        <span class="label" id="t-rating-label">Rating <span class="text-danger">*</span></span>
        <div class="flex flex-wrap items-center gap-3" role="radiogroup" aria-labelledby="t-rating-label">
          <div class="flex items-center gap-1" @mouseleave="hoverRating = 0">
            <button
              v-for="n in 5"
              :key="n"
              type="button"
              role="radio"
              :aria-checked="form.rating === n"
              :aria-label="`${n} star${n === 1 ? '' : 's'} — ${RATING_WORDS[n]}`"
              class="rounded-md p-1 transition hover:scale-110"
              @mouseenter="hoverRating = n"
              @focus="hoverRating = n"
              @blur="hoverRating = 0"
              @click="form.rating = n"
            >
              <Star
                :size="24"
                :fill="(hoverRating || form.rating) >= n ? 'currentColor' : 'none'"
                :stroke-width="1.6"
                :class="(hoverRating || form.rating) >= n ? 'text-amber-400' : 'text-slate-300'"
              />
            </button>
          </div>
          <span class="text-sm font-medium text-slate-600">{{ hoverRating || form.rating }} / 5 — {{ RATING_WORDS[hoverRating || form.rating] }}</span>
        </div>
        <p v-if="errors.rating" class="field-error">{{ errors.rating }}</p>
      </div>

      <div>
        <label class="label" for="t-review">Review <span class="text-danger">*</span></label>
        <textarea
          id="t-review"
          v-model="form.review"
          class="textarea !min-h-[120px]"
          :class="errors.review ? 'input-invalid' : ''"
          maxlength="2000"
          placeholder="Write the customer's review in their own words."
        />
        <div class="mt-1.5 flex items-start justify-between gap-3">
          <p v-if="errors.review" class="field-error !mt-0">{{ errors.review }}</p>
          <p v-else class="text-xs text-muted">At least 15 characters. Use the customer's own words as closely as possible.</p>
          <span class="shrink-0 text-[11px] text-slate-400 tabular-nums">{{ form.review.length }} / 2000</span>
        </div>
      </div>

      <div>
        <label class="label" for="t-product">Product or service</label>
        <input id="t-product" v-model="form.product_service" type="text" class="input" :class="errors.product_service ? 'input-invalid' : ''" maxlength="160" placeholder="e.g. HP EliteBook 840 G8 — laptop repair" />
        <p v-if="errors.product_service" class="field-error">{{ errors.product_service }}</p>
        <p v-else class="mt-1.5 text-xs text-muted">Shown under the customer's name to give the review context.</p>
      </div>

      <div>
        <ImageUploader
          :model-value="form.image_url"
          :multiple="false"
          label="Customer photo (optional)"
          :error="errors.image_url"
          hint="A photo of the product or customer, if they shared one. Leave empty to show initials only."
          @update:model-value="form.image_url = String($event || '')"
        />
      </div>

      <div class="rounded-xl border border-line bg-slate-50/60 p-3.5">
        <AdminSwitch v-model="form.is_featured" label="Feature on the homepage" description="Featured reviews are preferred when the homepage testimonial slider picks its reviews." />
        <p v-if="errors.is_featured" class="field-error">{{ errors.is_featured }}</p>
      </div>
    </form>

    <template #footer>
      <button type="button" class="btn btn-outline" :disabled="saving" @click="open = false">Cancel</button>
      <button type="submit" form="testimonial-form" class="btn btn-primary" :disabled="saving">
        <DynamicIcon :name="saving ? 'LoaderCircle' : 'BadgeCheck'" :size="16" :class="saving ? 'animate-spin' : ''" />
        {{ saving ? 'Publishing…' : 'Publish testimonial' }}
      </button>
    </template>
  </AppModal>
</template>
