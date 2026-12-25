<script setup lang="ts">
import { PROMO_THEMES, type Promotion } from '~~/shared/types'

const props = defineProps<{
  modelValue: boolean
  promotion: Promotion | null
}>()
const emit = defineEmits<{ 'update:modelValue': [boolean]; saved: [] }>()

const toast = useToast()

const THEME_OPTIONS = [
  { value: 'blue', label: 'Electric blue', hint: 'Bright, high-energy — best for general offers.', swatch: 'from-brand to-cyan' },
  { value: 'dark', label: 'Dark navy', hint: 'Premium and understated — best for featured deals.', swatch: 'from-night to-slate-700' },
  { value: 'cyan', label: 'Cyan', hint: 'Fresh and techy — best for new arrivals.', swatch: 'from-cyan to-blue-400' },
  { value: 'amber', label: 'Amber', hint: 'Warm and urgent — best for limited-time offers.', swatch: 'from-amber-500 to-orange-400' }
] as const

const form = reactive({
  title: '',
  subtitle: '',
  description: '',
  badge: '',
  discount_text: '',
  image_url: '',
  cta_label: 'Shop now',
  cta_url: '/shop',
  theme: 'blue',
  display_order: 0,
  is_active: true,
  starts_at: '',
  ends_at: ''
})
const errors = ref<Record<string, string>>({})
const formError = ref('')
const saving = ref(false)

const open = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v)
})
const editing = computed(() => !!props.promotion)

/** Date inputs store plain YYYY-MM-DD; seeded or legacy records may carry ISO timestamps. */
function toDateInput(value: string | null | undefined): string {
  if (!value) return ''
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : value.slice(0, 10)
}

function reset() {
  const p = props.promotion
  errors.value = {}
  formError.value = ''
  form.title = p?.title ?? ''
  form.subtitle = p?.subtitle ?? ''
  form.description = p?.description ?? ''
  form.badge = p?.badge ?? ''
  form.discount_text = p?.discount_text ?? ''
  form.image_url = p?.image_url ?? ''
  form.cta_label = p?.cta_label || 'Shop now'
  form.cta_url = p?.cta_url || '/shop'
  form.theme = p?.theme || 'blue'
  form.display_order = p?.display_order ?? 0
  form.is_active = p?.is_active ?? true
  form.starts_at = toDateInput(p?.starts_at)
  form.ends_at = toDateInput(p?.ends_at)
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
  if (form.title.trim().length < 2) fields.title = 'Give the promotion a title (at least 2 characters).'
  if (form.description.trim().length < 10) fields.description = 'Write a short description (at least 10 characters).'
  if (form.image_url && !/^(\/[A-Za-z0-9_\-./]+|https?:\/\/\S+)$/.test(form.image_url.trim())) fields.image_url = 'Enter a valid image URL or upload an image.'
  const cta = form.cta_url.trim()
  if (cta && !(cta.startsWith('/') || cta.startsWith('https://'))) fields.cta_url = 'Button link must start with "/" (e.g. /shop) or "https://".'
  if (!PROMO_THEMES.includes(form.theme as (typeof PROMO_THEMES)[number])) fields.theme = 'Choose a colour theme.'
  if (form.starts_at && form.ends_at && form.ends_at < form.starts_at) fields.ends_at = 'The end date must be on or after the start date.'
  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }
  errors.value = {}
  const body = {
    title: form.title.trim(),
    subtitle: form.subtitle.trim(),
    description: form.description.trim(),
    badge: form.badge.trim(),
    discount_text: form.discount_text.trim(),
    image_url: (form.image_url || '').trim(),
    cta_label: form.cta_label.trim() || 'Shop now',
    cta_url: cta || '/shop',
    theme: form.theme,
    display_order: Number(form.display_order) || 0,
    is_active: form.is_active,
    starts_at: form.starts_at,
    ends_at: form.ends_at
  }
  saving.value = true
  try {
    const res = props.promotion
      ? await adminFetch<{ ok: boolean; id: string; message: string }>(`/api/admin/promotions/${props.promotion.id}`, { method: 'PUT', body })
      : await adminFetch<{ ok: boolean; id: string; message: string }>('/api/admin/promotions', { method: 'POST', body })
    toast.success(props.promotion ? 'Promotion updated' : 'Promotion created', res.message || 'Saved.')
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
    :title="editing ? `Edit “${promotion?.title}”` : 'Add a promotion'"
    description="Promotions appear in the homepage promotions section and can advertise a sale, new arrival or seasonal offer."
    size="xl"
    :persistent="saving"
  >
    <form id="promotion-form" class="space-y-5" novalidate @submit.prevent="save">
      <div v-if="formError" class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
        <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
        <span>{{ formError }}</span>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="label" for="promo-title">Title <span class="text-danger">*</span></label>
          <input
            id="promo-title"
            v-model="form.title"
            type="text"
            class="input"
            :class="errors.title ? 'input-invalid' : ''"
            maxlength="120"
            placeholder="e.g. Student season savings"
          />
          <p v-if="errors.title" class="field-error">{{ errors.title }}</p>
        </div>
        <div>
          <label class="label" for="promo-subtitle">Subtitle</label>
          <input
            id="promo-subtitle"
            v-model="form.subtitle"
            type="text"
            class="input"
            :class="errors.subtitle ? 'input-invalid' : ''"
            maxlength="140"
            placeholder="e.g. Save on selected business laptops"
          />
          <p v-if="errors.subtitle" class="field-error">{{ errors.subtitle }}</p>
        </div>
      </div>

      <div>
        <label class="label" for="promo-desc">Description <span class="text-danger">*</span></label>
        <textarea
          id="promo-desc"
          v-model="form.description"
          class="textarea !min-h-[76px]"
          :class="errors.description ? 'input-invalid' : ''"
          maxlength="600"
          placeholder="A short sentence explaining the offer and any terms."
        />
        <p v-if="errors.description" class="field-error">{{ errors.description }}</p>
      </div>

      <div class="grid gap-4 sm:grid-cols-3">
        <div>
          <label class="label" for="promo-badge">Badge text</label>
          <input id="promo-badge" v-model="form.badge" type="text" class="input" :class="errors.badge ? 'input-invalid' : ''" maxlength="60" placeholder="e.g. Limited offer" />
          <p v-if="errors.badge" class="field-error">{{ errors.badge }}</p>
        </div>
        <div>
          <label class="label" for="promo-discount">Discount callout</label>
          <input id="promo-discount" v-model="form.discount_text" type="text" class="input" :class="errors.discount_text ? 'input-invalid' : ''" maxlength="80" placeholder="e.g. Up to 15% off" />
          <p v-if="errors.discount_text" class="field-error">{{ errors.discount_text }}</p>
          <p v-else class="mt-1.5 text-xs text-muted">Short highlight in the offer card.</p>
        </div>
        <div>
          <label class="label" for="promo-order">Display order</label>
          <input id="promo-order" v-model.number="form.display_order" type="number" step="1" class="input" :class="errors.display_order ? 'input-invalid' : ''" />
          <p v-if="errors.display_order" class="field-error">{{ errors.display_order }}</p>
        </div>
      </div>

      <div>
        <ImageUploader
          :model-value="form.image_url"
          :multiple="false"
          label="Promotion image"
          :error="errors.image_url"
          hint="Landscape image shown in the offer card. Optional — a themed graphic is used when empty."
          @update:model-value="form.image_url = String($event || '')"
        />
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="label" for="promo-cta-label">Button label</label>
          <input id="promo-cta-label" v-model="form.cta_label" type="text" class="input" :class="errors.cta_label ? 'input-invalid' : ''" maxlength="60" placeholder="Shop now" />
          <p v-if="errors.cta_label" class="field-error">{{ errors.cta_label }}</p>
        </div>
        <div>
          <label class="label" for="promo-cta-url">Button link</label>
          <input id="promo-cta-url" v-model="form.cta_url" type="text" class="input font-mono !text-[13px]" :class="errors.cta_url ? 'input-invalid' : ''" maxlength="300" placeholder="/shop" />
          <p v-if="errors.cta_url" class="field-error">{{ errors.cta_url }}</p>
          <p v-else class="mt-1.5 text-xs text-muted">Must start with “/” (e.g. /shop?category=laptops) or “https://”.</p>
        </div>
      </div>

      <fieldset>
        <legend class="label">Colour theme</legend>
        <div class="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          <label
            v-for="t in THEME_OPTIONS"
            :key="t.value"
            class="flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 transition"
            :class="form.theme === t.value ? 'border-brand bg-brand-soft ring-1 ring-brand' : 'border-line bg-white hover:border-slate-300'"
          >
            <input v-model="form.theme" type="radio" class="sr-only" name="promo-theme" :value="t.value" />
            <span class="mt-0.5 h-8 w-8 shrink-0 rounded-lg bg-gradient-to-br" :class="t.swatch" />
            <span class="min-w-0">
              <span class="flex items-center gap-1.5 text-sm font-semibold text-ink">
                {{ t.label }}
                <DynamicIcon v-if="form.theme === t.value" name="CircleCheck" :size="14" class="text-brand" />
              </span>
              <span class="mt-0.5 block text-[11px] leading-snug text-slate-500">{{ t.hint }}</span>
            </span>
          </label>
        </div>
        <p v-if="errors.theme" class="field-error">{{ errors.theme }}</p>
      </fieldset>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="label" for="promo-start">Starts on</label>
          <input id="promo-start" v-model="form.starts_at" type="date" class="input" :class="errors.starts_at ? 'input-invalid' : ''" />
          <p v-if="errors.starts_at" class="field-error">{{ errors.starts_at }}</p>
          <p v-else class="mt-1.5 text-xs text-muted">Leave blank to start showing immediately.</p>
        </div>
        <div>
          <label class="label" for="promo-end">Ends on</label>
          <input id="promo-end" v-model="form.ends_at" type="date" class="input" :class="errors.ends_at ? 'input-invalid' : ''" :min="form.starts_at || undefined" />
          <p v-if="errors.ends_at" class="field-error">{{ errors.ends_at }}</p>
          <p v-else class="mt-1.5 text-xs text-muted">Leave blank to run indefinitely. Expired promotions are hidden automatically.</p>
        </div>
      </div>

      <div class="rounded-xl border border-line bg-slate-50/60 p-3.5">
        <AdminSwitch v-model="form.is_active" label="Active" description="Inactive promotions are hidden from the storefront even if they are within their dates." />
        <p v-if="errors.is_active" class="field-error">{{ errors.is_active }}</p>
      </div>
    </form>

    <template #footer>
      <button type="button" class="btn btn-outline" :disabled="saving" @click="open = false">Cancel</button>
      <button type="submit" form="promotion-form" class="btn btn-primary" :disabled="saving">
        <DynamicIcon :name="saving ? 'LoaderCircle' : 'Save'" :size="16" :class="saving ? 'animate-spin' : ''" />
        {{ saving ? 'Saving…' : editing ? 'Save changes' : 'Create promotion' }}
      </button>
    </template>
  </AppModal>
</template>
