<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: string | string[]
    multiple?: boolean
    max?: number
    error?: string
    hint?: string
    hidePreviews?: boolean
    compact?: boolean
    label?: string
    allowUrl?: boolean
  }>(),
  { multiple: true, max: 0, error: '', hint: '', hidePreviews: false, compact: false, label: '', allowUrl: true }
)

const emit = defineEmits<{ 'update:modelValue': [string | string[]] }>()

const fileInput = ref<HTMLInputElement | null>(null)
const dragOver = ref(false)
const busy = ref(false)
const uploadErrors = ref<string[]>([])
const urlInput = ref('')

const limit = computed(() => props.max || (props.multiple ? 8 : 1))
const urls = computed<string[]>(() => {
  if (Array.isArray(props.modelValue)) return props.modelValue.filter(Boolean)
  return props.modelValue ? [props.modelValue] : []
})
const remaining = computed(() => Math.max(0, limit.value - urls.value.length))

function emitUrls(next: string[]) {
  if (props.multiple) emit('update:modelValue', next.slice(0, limit.value))
  else emit('update:modelValue', next[0] || '')
}

function openPicker() {
  if (busy.value) return
  if (remaining.value <= 0) {
    uploadErrors.value = [`You can add up to ${limit.value} image${limit.value === 1 ? '' : 's'}.`]
    return
  }
  fileInput.value?.click()
}

async function addFiles(fileList: File[] | FileList | null) {
  if (!fileList || !fileList.length) return
  uploadErrors.value = []
  const { valid, errors } = checkImageFiles(Array.from(fileList))
  const accepted = valid.slice(0, remaining.value)
  if (valid.length > remaining.value) {
    errors.push(`Only ${remaining.value} more image${remaining.value === 1 ? '' : 's'} can be added here.`)
  }
  if (!accepted.length) {
    uploadErrors.value = errors
    return
  }
  busy.value = true
  try {
    const uploaded = await uploadImages(accepted)
    emitUrls([...urls.value, ...uploaded])
    if (errors.length) uploadErrors.value = errors
  } catch (err) {
    uploadErrors.value = [...errors, apiError(err).message]
  } finally {
    busy.value = false
    if (fileInput.value) fileInput.value.value = ''
  }
}

function onFileChange(e: Event) {
  addFiles((e.target as HTMLInputElement).files)
}

function onDrop(e: DragEvent) {
  dragOver.value = false
  addFiles(e.dataTransfer?.files ?? null)
}

function addUrl() {
  const url = urlInput.value.trim()
  if (!url) return
  if (!/^(\/[A-Za-z0-9_\-./]+|https?:\/\/\S+)$/.test(url)) {
    uploadErrors.value = ['Enter a valid image URL starting with / or https://.']
    return
  }
  if (remaining.value <= 0) {
    uploadErrors.value = [`You can add up to ${limit.value} image${limit.value === 1 ? '' : 's'}.`]
    return
  }
  uploadErrors.value = []
  emitUrls([...urls.value, url])
  urlInput.value = ''
}

function removeAt(i: number) {
  const next = [...urls.value]
  next.splice(i, 1)
  uploadErrors.value = []
  emitUrls(next)
}
</script>

<template>
  <div>
    <label v-if="label" class="label">{{ label }}</label>

    <div
      class="rounded-2xl border-2 border-dashed p-3 transition-colors sm:p-4"
      :class="[
        dragOver ? 'border-brand bg-brand-soft' : error || uploadErrors.length ? 'border-red-300 bg-red-50/30' : 'border-line bg-slate-50/60',
        compact ? '' : 'sm:p-5'
      ]"
      @dragenter.prevent="dragOver = true"
      @dragover.prevent="dragOver = true"
      @dragleave.prevent="dragOver = false"
      @drop.prevent="onDrop"
    >
      <input
        ref="fileInput"
        type="file"
        class="sr-only"
        :accept="IMAGE_ACCEPTED_ATTR"
        :multiple="multiple"
        tabindex="-1"
        @change="onFileChange"
      />

      <button
        type="button"
        class="flex w-full flex-col items-center justify-center gap-2 rounded-xl px-3 text-center outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
        :class="compact ? 'py-4' : 'py-6 sm:py-8'"
        :disabled="busy"
        @click="openPicker"
      >
        <span
          class="grid place-items-center rounded-xl transition-colors"
          :class="[compact ? 'h-9 w-9' : 'h-12 w-12', dragOver ? 'bg-brand text-white' : 'bg-white text-brand shadow-sm ring-1 ring-line']"
        >
          <DynamicIcon :name="busy ? 'LoaderCircle' : 'Upload'" :size="compact ? 17 : 22" :class="busy ? 'animate-spin' : ''" />
        </span>
        <span class="text-sm font-semibold text-ink">
          {{ busy ? 'Uploading images…' : dragOver ? 'Drop images to upload' : 'Click to choose images, or drag & drop' }}
        </span>
        <span class="text-xs text-muted">
          JPG, PNG, WEBP or GIF · up to 5 MB each{{ remaining > 0 ? ` · ${remaining} slot${remaining === 1 ? '' : 's'} left` : ' · limit reached' }}
        </span>
      </button>

      <div v-if="allowUrl && remaining > 0" class="mt-1 flex flex-col gap-2 sm:flex-row">
        <input
          v-model="urlInput"
          type="url"
          class="input input-sm flex-1"
          placeholder="…or paste an image URL (/images/… or https://…)"
          aria-label="Add image by URL"
          @keydown.enter.prevent="addUrl"
        />
        <button type="button" class="btn btn-outline btn-sm shrink-0" @click="addUrl">
          <DynamicIcon name="Plus" :size="14" /> Add URL
        </button>
      </div>

      <ul v-if="uploadErrors.length" class="mt-2.5 space-y-1" role="alert">
        <li v-for="msg in uploadErrors" :key="msg" class="flex items-start gap-1.5 text-xs font-medium text-danger">
          <DynamicIcon name="AlertCircle" :size="14" class="mt-px shrink-0" />
          <span>{{ msg }}</span>
        </li>
      </ul>
    </div>

    <p v-if="error" class="field-error">{{ error }}</p>
    <p v-else-if="hint" class="mt-1.5 text-xs text-muted">{{ hint }}</p>

    <!-- Previews -->
    <ul v-if="!hidePreviews && urls.length" class="mt-3 grid grid-cols-3 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
      <li v-for="(url, i) in urls" :key="`${url}-${i}`" class="group relative aspect-[4/3] overflow-hidden rounded-xl border border-line bg-slate-100">
        <img :src="url" alt="" class="h-full w-full object-cover" loading="lazy" />
        <span v-if="i === 0 && !multiple" class="sr-only">Selected image</span>
        <button
          type="button"
          class="absolute top-1.5 right-1.5 grid h-7 w-7 place-items-center rounded-lg bg-ink/75 text-white shadow-sm backdrop-blur-sm transition hover:bg-red-600"
          :aria-label="`Remove image ${i + 1}`"
          @click="removeAt(i)"
        >
          <DynamicIcon name="X" :size="14" />
        </button>
      </li>
    </ul>
  </div>
</template>
