<script setup lang="ts">
import type { Service } from '~~/shared/types'

const props = defineProps<{
  modelValue: boolean
  service: Service | null
}>()
const emit = defineEmits<{ 'update:modelValue': [boolean]; saved: [] }>()

const toast = useToast()

const ICON_CHOICES = [
  'Wrench', 'Laptop', 'Cpu', 'HardDrive', 'MemoryStick', 'Monitor', 'Printer', 'Router', 'Wifi', 'Network',
  'Globe', 'Cloud', 'LifeBuoy', 'Headset', 'ShieldCheck', 'Lock', 'Gauge', 'Activity', 'Zap', 'Settings2', 'Sparkles', 'Server'
]

const form = reactive({
  name: '',
  slug: '',
  icon: 'Wrench',
  summary: '',
  description: '',
  turnaround: '',
  image_url: '',
  problems: [] as string[],
  benefits: [] as string[],
  display_order: 0,
  is_published: true
})
const errors = ref<Record<string, string>>({})
const formError = ref('')
const saving = ref(false)
const slugTouched = ref(false)

const open = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v)
})
const editing = computed(() => !!props.service)

function reset() {
  const s = props.service
  errors.value = {}
  formError.value = ''
  slugTouched.value = !!s
  form.name = s?.name ?? ''
  form.slug = s?.slug ?? ''
  form.icon = s?.icon || 'Wrench'
  form.summary = s?.summary ?? ''
  form.description = s?.description ?? ''
  form.turnaround = s?.turnaround ?? ''
  form.image_url = s?.image_url ?? ''
  form.problems = [...(s?.problems ?? [])]
  form.benefits = [...(s?.benefits ?? [])]
  form.display_order = s?.display_order ?? 0
  form.is_published = s?.is_published ?? true
}

watch(
  () => props.modelValue,
  (v) => {
    if (v) reset()
  }
)

function onNameInput() {
  if (!slugTouched.value) form.slug = slugify(form.name)
}

async function save() {
  if (saving.value) return
  formError.value = ''
  const fields: Record<string, string> = {}
  if (form.name.trim().length < 2) fields.name = 'Service name is required.'
  if (form.summary.trim().length < 10) fields.summary = 'Write a short summary (at least 10 characters).'
  if (form.description.trim().length < 20) fields.description = 'Write a description (at least 20 characters).'
  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }
  errors.value = {}
  const body = {
    name: form.name.trim(),
    slug: form.slug.trim(),
    summary: form.summary.trim(),
    description: form.description.trim(),
    image_url: (form.image_url || '').trim(),
    icon: form.icon.trim() || 'Wrench',
    problems: form.problems.map((p) => p.trim()).filter(Boolean),
    benefits: form.benefits.map((b) => b.trim()).filter(Boolean),
    turnaround: form.turnaround.trim(),
    is_published: form.is_published,
    display_order: Number(form.display_order) || 0
  }
  saving.value = true
  try {
    const res = props.service
      ? await adminFetch<{ ok: boolean; id: string; message: string }>(`/api/admin/services/${props.service.id}`, { method: 'PUT', body })
      : await adminFetch<{ ok: boolean; id: string; message: string }>('/api/admin/services', { method: 'POST', body })
    toast.success(props.service ? 'Service updated' : 'Service created', res.message || 'Saved.')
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
    :title="editing ? `Edit “${service?.name}”` : 'Add a service'"
    description="Services appear on the storefront services page, homepage and service enquiry form."
    size="xl"
    :persistent="saving"
  >
    <form id="service-form" class="space-y-5" novalidate @submit.prevent="save">
      <div v-if="formError" class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
        <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
        <span>{{ formError }}</span>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="label" for="svc-name">Service name <span class="text-danger">*</span></label>
          <input
            id="svc-name"
            v-model="form.name"
            type="text"
            class="input"
            :class="errors.name ? 'input-invalid' : ''"
            maxlength="120"
            placeholder="e.g. Laptop screen replacement"
            @input="onNameInput"
          />
          <p v-if="errors.name" class="field-error">{{ errors.name }}</p>
        </div>
        <div>
          <label class="label" for="svc-slug">Slug</label>
          <input
            id="svc-slug"
            v-model="form.slug"
            type="text"
            class="input font-mono !text-[13px]"
            :class="errors.slug ? 'input-invalid' : ''"
            maxlength="120"
            placeholder="auto-generated"
            @input="slugTouched = true"
          />
          <p v-if="errors.slug" class="field-error">{{ errors.slug }}</p>
        </div>
      </div>

      <div class="grid gap-4 sm:grid-cols-3">
        <div>
          <label class="label" for="svc-icon">Icon</label>
          <div class="flex items-center gap-2">
            <span class="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
              <DynamicIcon :name="form.icon || 'Wrench'" :size="19" />
            </span>
            <select id="svc-icon" v-model="form.icon" class="select" :class="errors.icon ? 'input-invalid' : ''">
              <option v-for="ic in ICON_CHOICES" :key="ic" :value="ic">{{ ic }}</option>
              <option v-if="form.icon && !ICON_CHOICES.includes(form.icon)" :value="form.icon">{{ form.icon }}</option>
            </select>
          </div>
          <p v-if="errors.icon" class="field-error">{{ errors.icon }}</p>
        </div>
        <div>
          <label class="label" for="svc-turnaround">Typical turnaround</label>
          <input id="svc-turnaround" v-model="form.turnaround" type="text" class="input" maxlength="120" placeholder="e.g. Same day – 48 hours" />
          <p v-if="errors.turnaround" class="field-error">{{ errors.turnaround }}</p>
        </div>
        <div>
          <label class="label" for="svc-order">Display order</label>
          <input id="svc-order" v-model.number="form.display_order" type="number" step="1" class="input" />
          <p v-if="errors.display_order" class="field-error">{{ errors.display_order }}</p>
        </div>
      </div>

      <div>
        <label class="label" for="svc-summary">Short summary <span class="text-danger">*</span></label>
        <textarea
          id="svc-summary"
          v-model="form.summary"
          class="textarea !min-h-[70px]"
          :class="errors.summary ? 'input-invalid' : ''"
          maxlength="400"
          placeholder="One or two sentences shown on service cards."
        />
        <p v-if="errors.summary" class="field-error">{{ errors.summary }}</p>
      </div>

      <div>
        <label class="label" for="svc-desc">Full description <span class="text-danger">*</span></label>
        <textarea
          id="svc-desc"
          v-model="form.description"
          class="textarea !min-h-[160px]"
          :class="errors.description ? 'input-invalid' : ''"
          rows="7"
          placeholder="Explain what the service covers, what is included and what the customer can expect."
        />
        <p v-if="errors.description" class="field-error">{{ errors.description }}</p>
        <p v-else class="mt-1.5 text-xs text-muted">Separate paragraphs with a blank line.</p>
      </div>

      <div>
        <ImageUploader
          :model-value="form.image_url"
          :multiple="false"
          label="Service image"
          :error="errors.image_url"
          hint="Shown on the service page hero and service cards (recommended landscape image)."
          @update:model-value="form.image_url = String($event || '')"
        />
      </div>

      <div class="grid gap-5 lg:grid-cols-2">
        <div>
          <label class="label">Problems this service solves</label>
          <TagListInput
            v-model="form.problems"
            :max="20"
            placeholder="e.g. Cracked screen — press Enter to add"
            :error="errors.problems"
            hint="Bullet list of common issues, shown on the service detail page."
          />
        </div>
        <div>
          <label class="label">Customer benefits</label>
          <TagListInput
            v-model="form.benefits"
            :max="20"
            placeholder="e.g. Genuine replacement parts — press Enter to add"
            :error="errors.benefits"
            hint="Why customers should choose this service."
          />
        </div>
      </div>

      <div class="rounded-xl border border-line bg-slate-50/60 p-3.5">
        <AdminSwitch v-model="form.is_published" label="Published on the storefront" description="Unpublished services are hidden from customers but kept for later." />
        <p v-if="errors.is_published" class="field-error">{{ errors.is_published }}</p>
      </div>
    </form>

    <template #footer>
      <button type="button" class="btn btn-outline" :disabled="saving" @click="open = false">Cancel</button>
      <button type="submit" form="service-form" class="btn btn-primary" :disabled="saving">
        <DynamicIcon :name="saving ? 'LoaderCircle' : 'Save'" :size="16" :class="saving ? 'animate-spin' : ''" />
        {{ saving ? 'Saving…' : editing ? 'Save changes' : 'Create service' }}
      </button>
    </template>
  </AppModal>
</template>
