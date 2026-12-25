<script setup lang="ts">
import { DEVICE_TYPES, REPAIR_PROBLEM_CATEGORIES } from '~~/shared/types'

const props = withDefaults(defineProps<{ service?: string }>(), { service: '' })
const { success } = useToast()

const MAX_FILES = 3
const MAX_FILE_SIZE = 5 * 1024 * 1024
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

const form = reactive({
  full_name: '',
  phone: '',
  email: '',
  device_type: '',
  device_brand: '',
  device_model: '',
  problem_category: '',
  problem_description: '',
  preferred_date: '',
  notes: '',
  website: ''
})
const errors = ref<Record<string, string>>({})
const formError = ref('')
const busy = ref(false)
const done = ref<{ reference: string } | null>(null)
const copied = ref(false)

interface PickedFile {
  file: File
  preview: string
}
const files = ref<PickedFile[]>([])
const fileError = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

const today = todayInputValue(0)

// Pre-fill context when arriving from a service page (e.g. /repairs?service=Screen%20replacement)
watch(
  () => props.service,
  (name) => {
    if (!name) return
    if (!form.problem_description.trim()) {
      form.problem_description = `I would like to request this service: ${name}.\n\nDevice issue: `
    }
  },
  { immediate: true }
)

function addFiles(list: FileList | null) {
  fileError.value = ''
  if (!list?.length) return
  const incoming = Array.from(list)
  for (const file of incoming) {
    if (files.value.length >= MAX_FILES) {
      fileError.value = `You can attach up to ${MAX_FILES} photos.`
      break
    }
    if (!ACCEPTED.includes(file.type)) {
      fileError.value = `${file.name}: only JPG, PNG, WEBP or GIF images are allowed.`
      continue
    }
    if (file.size > MAX_FILE_SIZE) {
      fileError.value = `${file.name} is larger than 5 MB. Please choose a smaller image.`
      continue
    }
    files.value.push({ file, preview: URL.createObjectURL(file) })
  }
  if (fileInput.value) fileInput.value.value = ''
}

function removeFile(index: number) {
  const [removed] = files.value.splice(index, 1)
  if (removed) URL.revokeObjectURL(removed.preview)
  fileError.value = ''
}

onBeforeUnmount(() => {
  for (const f of files.value) URL.revokeObjectURL(f.preview)
})

async function submit() {
  formError.value = ''
  const fields: Record<string, string> = {}
  if (form.full_name.trim().length < 2) fields.full_name = 'Enter your full name.'
  const digits = form.phone.replace(/\D/g, '')
  if (digits.length < 10 || digits.length > 15) fields.phone = 'Enter a valid phone number (e.g. 0803 123 4567).'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) fields.email = 'Enter a valid email address.'
  if (!form.device_type) fields.device_type = 'Select the type of device.'
  if (!form.problem_category) fields.problem_category = 'Select a problem category.'
  if (form.problem_description.trim().length < 10) fields.problem_description = 'Please describe the problem in at least 10 characters.'
  if (form.preferred_date && form.preferred_date < today) fields.preferred_date = 'Preferred date cannot be in the past.'
  if (files.value.length > MAX_FILES) fields.images = `You can upload up to ${MAX_FILES} photos.`
  errors.value = fields
  if (Object.keys(fields).length) {
    const first = document.querySelector<HTMLElement>('.input-invalid, .input-invalid')
    first?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    first?.focus?.()
    return
  }

  const fd = new FormData()
  fd.append('full_name', form.full_name.trim())
  fd.append('phone', form.phone.trim())
  fd.append('email', form.email.trim())
  fd.append('device_type', form.device_type)
  fd.append('device_brand', form.device_brand.trim())
  fd.append('device_model', form.device_model.trim())
  fd.append('problem_category', form.problem_category)
  fd.append('problem_description', form.problem_description.trim())
  fd.append('preferred_date', form.preferred_date)
  fd.append('notes', form.notes.trim())
  fd.append('website', form.website)
  for (const f of files.value) fd.append('photos', f.file, f.file.name)

  busy.value = true
  try {
    const res = await $fetch<{ ok: boolean; reference: string }>('/api/repairs', { method: 'POST', body: fd })
    done.value = { reference: res.reference }
    success('Repair request received', `Your reference is ${res.reference}.`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields
    formError.value = e.message
  } finally {
    busy.value = false
  }
}

async function copyReference() {
  if (!done.value) return
  try {
    await navigator.clipboard.writeText(done.value.reference)
    copied.value = true
    window.setTimeout(() => (copied.value = false), 2000)
  } catch {
    /* clipboard may be unavailable */
  }
}

function startAnother() {
  done.value = null
  errors.value = {}
  formError.value = ''
  form.device_type = ''
  form.device_brand = ''
  form.device_model = ''
  form.problem_category = ''
  form.problem_description = props.service ? `I would like to request this service: ${props.service}.\n\nDevice issue: ` : ''
  form.preferred_date = ''
  form.notes = ''
  for (const f of files.value) URL.revokeObjectURL(f.preview)
  files.value = []
}
</script>

<template>
  <div class="card overflow-hidden">
    <!-- Success state -->
    <div v-if="done" class="flex flex-col items-center px-6 py-14 text-center sm:px-10">
      <span class="grid h-16 w-16 place-items-center rounded-2xl bg-green-50 text-green-600">
        <DynamicIcon name="CircleCheck" :size="32" />
      </span>
      <h2 class="mt-5 text-2xl font-semibold text-ink">Your repair request is in!</h2>
      <p class="mt-2 max-w-md text-sm leading-relaxed text-muted">
        Our team will contact you shortly to confirm the booking. Keep your reference number safe — you will need it, together with your phone number or email, to track progress.
      </p>

      <div class="mt-6 flex w-full max-w-sm items-center justify-between gap-3 rounded-2xl border border-dashed border-brand/40 bg-brand-soft px-5 py-4">
        <div class="text-left">
          <p class="text-[11px] font-semibold tracking-[0.12em] text-brand uppercase">Your reference</p>
          <p class="mt-0.5 font-mono text-xl font-bold tracking-wide text-ink">{{ done.reference }}</p>
        </div>
        <button type="button" class="btn btn-outline btn-sm" @click="copyReference">
          <DynamicIcon :name="copied ? 'Check' : 'Copy'" :size="15" /> {{ copied ? 'Copied' : 'Copy' }}
        </button>
      </div>

      <div class="mt-7 flex flex-wrap justify-center gap-2.5">
        <NuxtLink :to="{ path: '/repairs/track', query: { reference: done.reference } }" class="btn btn-primary">
          <DynamicIcon name="Radar" :size="16" /> Track this repair
        </NuxtLink>
        <button type="button" class="btn btn-outline" @click="startAnother">Book another device</button>
      </div>
    </div>

    <!-- Form -->
    <form v-else class="p-6 sm:p-8" novalidate @submit.prevent="submit">
      <div
        v-if="formError"
        class="mb-6 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
        role="alert"
      >
        <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
        <span>{{ formError }}</span>
      </div>

      <!-- 1. Contact -->
      <fieldset>
        <legend class="flex items-center gap-2.5 text-base font-semibold text-ink">
          <span class="grid h-7 w-7 place-items-center rounded-lg bg-brand-soft text-xs font-bold text-brand">1</span>
          Your contact details
        </legend>
        <div class="mt-4 grid gap-5 sm:grid-cols-2">
          <div>
            <label class="label" for="rb-name">Full name <span class="text-danger">*</span></label>
            <input
              id="rb-name"
              v-model="form.full_name"
              type="text"
              class="input"
              :class="errors.full_name ? 'input-invalid' : ''"
              autocomplete="name"
              placeholder="e.g. Chinedu Okafor"
            />
            <p v-if="errors.full_name" class="field-error">{{ errors.full_name }}</p>
          </div>
          <div>
            <label class="label" for="rb-phone">Phone / WhatsApp <span class="text-danger">*</span></label>
            <input
              id="rb-phone"
              v-model="form.phone"
              type="tel"
              class="input"
              :class="errors.phone ? 'input-invalid' : ''"
              autocomplete="tel"
              placeholder="0803 123 4567"
            />
            <p v-if="errors.phone" class="field-error">{{ errors.phone }}</p>
          </div>
          <div class="sm:col-span-2">
            <label class="label" for="rb-email">Email address <span class="text-danger">*</span></label>
            <input
              id="rb-email"
              v-model="form.email"
              type="email"
              class="input"
              :class="errors.email ? 'input-invalid' : ''"
              autocomplete="email"
              placeholder="you@example.com"
            />
            <p v-if="errors.email" class="field-error">{{ errors.email }}</p>
            <p class="mt-1.5 text-xs text-muted">We send your reference and status updates here.</p>
          </div>
        </div>
      </fieldset>

      <!-- 2. Device -->
      <fieldset class="mt-9 border-t border-line pt-8">
        <legend class="flex items-center gap-2.5 text-base font-semibold text-ink">
          <span class="grid h-7 w-7 place-items-center rounded-lg bg-brand-soft text-xs font-bold text-brand">2</span>
          Device details
        </legend>
        <div class="mt-4 grid gap-5 sm:grid-cols-2">
          <div>
            <label class="label" for="rb-type">Device type <span class="text-danger">*</span></label>
            <select id="rb-type" v-model="form.device_type" class="select" :class="errors.device_type ? 'input-invalid' : ''">
              <option value="" disabled>Select device type</option>
              <option v-for="t in DEVICE_TYPES" :key="t" :value="t">{{ t }}</option>
            </select>
            <p v-if="errors.device_type" class="field-error">{{ errors.device_type }}</p>
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="label" for="rb-brand">Brand</label>
              <input id="rb-brand" v-model="form.device_brand" type="text" class="input" :class="errors.device_brand ? 'input-invalid' : ''" placeholder="e.g. HP" />
              <p v-if="errors.device_brand" class="field-error">{{ errors.device_brand }}</p>
            </div>
            <div>
              <label class="label" for="rb-model">Model</label>
              <input id="rb-model" v-model="form.device_model" type="text" class="input" :class="errors.device_model ? 'input-invalid' : ''" placeholder="e.g. ProBook 450" />
              <p v-if="errors.device_model" class="field-error">{{ errors.device_model }}</p>
            </div>
          </div>
        </div>
      </fieldset>

      <!-- 3. Problem -->
      <fieldset class="mt-9 border-t border-line pt-8">
        <legend class="flex items-center gap-2.5 text-base font-semibold text-ink">
          <span class="grid h-7 w-7 place-items-center rounded-lg bg-brand-soft text-xs font-bold text-brand">3</span>
          Describe the problem
        </legend>
        <div class="mt-4 grid gap-5">
          <div class="grid gap-5 sm:grid-cols-2">
            <div>
              <label class="label" for="rb-category">Problem category <span class="text-danger">*</span></label>
              <select id="rb-category" v-model="form.problem_category" class="select" :class="errors.problem_category ? 'input-invalid' : ''">
                <option value="" disabled>What seems to be the issue?</option>
                <option v-for="c in REPAIR_PROBLEM_CATEGORIES" :key="c" :value="c">{{ c }}</option>
              </select>
              <p v-if="errors.problem_category" class="field-error">{{ errors.problem_category }}</p>
            </div>
            <div>
              <label class="label" for="rb-date">Preferred drop-off / visit date <span class="font-normal text-slate-400">(optional)</span></label>
              <input
                id="rb-date"
                v-model="form.preferred_date"
                type="date"
                class="input"
                :class="errors.preferred_date ? 'input-invalid' : ''"
                :min="today"
              />
              <p v-if="errors.preferred_date" class="field-error">{{ errors.preferred_date }}</p>
            </div>
          </div>

          <div>
            <label class="label" for="rb-description">What is happening? <span class="text-danger">*</span></label>
            <textarea
              id="rb-description"
              v-model="form.problem_description"
              class="textarea"
              :class="errors.problem_description ? 'input-invalid' : ''"
              rows="5"
              placeholder="Tell us when the problem started, any error messages you see, and what you have already tried."
            />
            <div class="mt-1.5 flex items-center justify-between gap-3">
              <p v-if="errors.problem_description" class="field-error !mt-0">{{ errors.problem_description }}</p>
              <span v-else />
              <span class="text-[11px] text-slate-400">{{ form.problem_description.length }} / 3000</span>
            </div>
          </div>

          <div>
            <label class="label" for="rb-notes">Anything else we should know? <span class="font-normal text-slate-400">(optional)</span></label>
            <textarea id="rb-notes" v-model="form.notes" class="textarea min-h-[80px]" rows="2" placeholder="e.g. Important files on the device, previous repairs, best time to call you." />
          </div>
        </div>
      </fieldset>

      <!-- 4. Photos -->
      <fieldset class="mt-9 border-t border-line pt-8">
        <legend class="flex items-center gap-2.5 text-base font-semibold text-ink">
          <span class="grid h-7 w-7 place-items-center rounded-lg bg-brand-soft text-xs font-bold text-brand">4</span>
          Add photos <span class="text-sm font-normal text-slate-400">(optional)</span>
        </legend>
        <p class="mt-2 text-sm text-muted">Photos of the device or error screen help us prepare. Up to {{ MAX_FILES }} images, 5 MB each (JPG, PNG, WEBP, GIF).</p>

        <div class="mt-4 grid gap-3 sm:grid-cols-3">
          <div v-for="(f, i) in files" :key="f.preview" class="group relative overflow-hidden rounded-xl border border-line bg-surface">
            <img :src="f.preview" :alt="`Selected photo ${i + 1}: ${f.file.name}`" class="h-28 w-full object-cover" />
            <button
              type="button"
              class="absolute top-2 right-2 grid h-8 w-8 place-items-center rounded-lg bg-ink/75 text-white backdrop-blur transition hover:bg-danger"
              :aria-label="`Remove ${f.file.name}`"
              @click="removeFile(i)"
            >
              <DynamicIcon name="X" :size="15" />
            </button>
            <p class="truncate px-2.5 py-1.5 text-[11px] text-slate-500">{{ f.file.name }} · {{ formatBytes(f.file.size) }}</p>
          </div>

          <button
            v-if="files.length < MAX_FILES"
            type="button"
            class="flex h-full min-h-[126px] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-line bg-surface px-4 py-6 text-center text-sm text-slate-500 transition hover:border-brand/50 hover:bg-brand-soft hover:text-brand"
            @click="fileInput?.click()"
          >
            <DynamicIcon name="ImagePlus" :size="22" />
            <span class="font-medium">Add photos</span>
            <span class="text-[11px] text-slate-400">{{ files.length }} of {{ MAX_FILES }} added</span>
          </button>
        </div>
        <input
          ref="fileInput"
          type="file"
          class="sr-only"
          accept="image/jpeg,image/png,image/webp,image/gif"
          multiple
          @change="addFiles(($event.target as HTMLInputElement).files)"
        />
        <p v-if="fileError || errors.images" class="field-error" role="alert">
          <DynamicIcon name="AlertCircle" :size="14" class="mt-px shrink-0" /> {{ fileError || errors.images }}
        </p>
      </fieldset>

      <div class="hidden" aria-hidden="true">
        <label for="rb-website">Website</label>
        <input id="rb-website" v-model="form.website" type="text" tabindex="-1" autocomplete="off" />
      </div>

      <div class="mt-9 flex flex-col gap-3 border-t border-line pt-7 sm:flex-row sm:items-center sm:justify-between">
        <p class="max-w-md text-xs leading-relaxed text-muted">
          By submitting this request you agree to be contacted about your repair. Diagnosis and pricing are confirmed with you before any work begins.
        </p>
        <button type="submit" class="btn btn-primary btn-lg shrink-0" :disabled="busy">
          <DynamicIcon v-if="busy" name="LoaderCircle" :size="17" class="animate-spin" />
          <DynamicIcon v-else name="Wrench" :size="17" />
          {{ busy ? 'Submitting…' : 'Submit repair request' }}
        </button>
      </div>
    </form>
  </div>
</template>
