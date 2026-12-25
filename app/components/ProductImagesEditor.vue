<script setup lang="ts">
interface EditorImage {
  url: string
  alt: string
}

const props = withDefaults(
  defineProps<{
    modelValue: EditorImage[]
    defaultAlt?: string
    error?: string
  }>(),
  { defaultAlt: '', error: '' }
)

const emit = defineEmits<{ 'update:modelValue': [EditorImage[]] }>()

const MAX_IMAGES = 10
const remaining = computed(() => Math.max(0, MAX_IMAGES - props.modelValue.length))

function commit(next: EditorImage[]) {
  emit('update:modelValue', next.slice(0, MAX_IMAGES))
}

function onUploaded(value: string | string[]) {
  const list = (Array.isArray(value) ? value : [value]).filter(Boolean)
  if (!list.length) return
  const next = [...props.modelValue]
  for (const url of list) {
    if (next.length >= MAX_IMAGES) break
    if (next.some((img) => img.url === url)) continue
    next.push({ url, alt: props.defaultAlt })
  }
  commit(next)
}

function removeAt(i: number) {
  const next = [...props.modelValue]
  next.splice(i, 1)
  commit(next)
}

function move(i: number, dir: -1 | 1) {
  const j = i + dir
  if (j < 0 || j >= props.modelValue.length) return
  const next = [...props.modelValue]
  const tmp = next[i]!
  next[i] = next[j]!
  next[j] = tmp
  commit(next)
}

function makePrimary(i: number) {
  if (i === 0) return
  const next = [...props.modelValue]
  const [picked] = next.splice(i, 1)
  next.unshift(picked!)
  commit(next)
}

function setAlt(i: number, value: string) {
  const next = props.modelValue.map((img, idx) => (idx === i ? { ...img, alt: value } : img))
  commit(next)
}

function setUrl(i: number, value: string) {
  const next = props.modelValue.map((img, idx) => (idx === i ? { ...img, url: value } : img))
  commit(next)
}
</script>

<template>
  <div>
    <ul v-if="modelValue.length" class="space-y-3">
      <li
        v-for="(img, i) in modelValue"
        :key="`${img.url}-${i}`"
        class="flex flex-col gap-3 rounded-2xl border p-3 transition-colors sm:flex-row sm:items-center"
        :class="i === 0 ? 'border-brand/30 bg-brand-soft/40' : 'border-line bg-slate-50/50'"
      >
        <div class="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl border border-line bg-white sm:w-36">
          <img :src="img.url" alt="" class="h-full w-full object-cover" />
          <span v-if="i === 0" class="badge badge-blue absolute top-1.5 left-1.5 shadow-sm">Main image</span>
        </div>

        <div class="min-w-0 flex-1 space-y-2">
          <div>
            <label class="mb-1 block text-[11px] font-semibold tracking-wide text-slate-500 uppercase" :for="`img-alt-${i}`">
              Alt text <span class="font-normal normal-case">(describes the image for search engines &amp; screen readers)</span>
            </label>
            <input
              :id="`img-alt-${i}`"
              :value="img.alt"
              type="text"
              class="input input-sm"
              maxlength="200"
              placeholder="e.g. HP ProBook 450 G10 front view"
              @input="setAlt(i, ($event.target as HTMLInputElement).value)"
            />
          </div>
          <div>
            <label class="mb-1 block text-[11px] font-semibold tracking-wide text-slate-500 uppercase" :for="`img-url-${i}`">Image URL</label>
            <input
              :id="`img-url-${i}`"
              :value="img.url"
              type="text"
              class="input input-sm font-mono !text-xs"
              maxlength="500"
              @change="setUrl(i, ($event.target as HTMLInputElement).value.trim())"
            />
          </div>
        </div>

        <div class="flex shrink-0 flex-wrap items-center gap-1.5 sm:flex-col sm:items-stretch">
          <button
            v-if="i !== 0"
            type="button"
            class="btn btn-outline btn-sm justify-center"
            @click="makePrimary(i)"
          >
            <DynamicIcon name="Star" :size="13" /> Make main
          </button>
          <div class="flex items-center justify-center gap-1">
            <button
              type="button"
              class="btn-icon h-8 w-8 rounded-lg"
              :disabled="i === 0"
              :aria-label="`Move image ${i + 1} up`"
              @click="move(i, -1)"
            >
              <DynamicIcon name="ArrowUp" :size="14" />
            </button>
            <button
              type="button"
              class="btn-icon h-8 w-8 rounded-lg"
              :disabled="i === modelValue.length - 1"
              :aria-label="`Move image ${i + 1} down`"
              @click="move(i, 1)"
            >
              <DynamicIcon name="ArrowDown" :size="14" />
            </button>
            <button
              type="button"
              class="btn-icon h-8 w-8 rounded-lg hover:bg-red-50 hover:text-red-600"
              :aria-label="`Remove image ${i + 1}`"
              @click="removeAt(i)"
            >
              <DynamicIcon name="Trash2" :size="14" />
            </button>
          </div>
        </div>
      </li>
    </ul>

    <div v-else class="rounded-xl border border-dashed border-line bg-slate-50/60 px-4 py-5 text-center">
      <span class="mx-auto grid h-10 w-10 place-items-center rounded-xl bg-white text-slate-400 ring-1 ring-line">
        <DynamicIcon name="ImagePlus" :size="18" />
      </span>
      <p class="mt-2.5 text-sm font-medium text-slate-600">No images yet</p>
      <p class="mt-0.5 text-xs text-muted">The first image becomes the main product photo shown in the shop and listings.</p>
    </div>

    <div class="mt-3">
      <ImageUploader
        :model-value="[]"
        multiple
        hide-previews
        compact
        :max="remaining"
        :error="error"
        :allow-url="false"
        :hint="`${modelValue.length}/${MAX_IMAGES} images · upload JPG, PNG, WEBP or GIF (max 5 MB each). Use the URL field on each image to add one by link.`"
        @update:model-value="onUploaded"
      />
    </div>
  </div>
</template>
