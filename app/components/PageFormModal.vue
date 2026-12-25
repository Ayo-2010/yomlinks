<script setup lang="ts">
import type { ContentPage } from '~~/shared/types'

const props = defineProps<{
  modelValue: boolean
  page: ContentPage | null
}>()
const emit = defineEmits<{ 'update:modelValue': [boolean]; saved: [] }>()

const toast = useToast()

const form = reactive({
  title: '',
  slug: '',
  meta_description: '',
  body: '',
  is_published: true
})
const errors = ref<Record<string, string>>({})
const formError = ref('')
const saving = ref(false)
const slugTouched = ref(false)
const preview = ref(false)

const open = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v)
})
const editing = computed(() => !!props.page)

function reset() {
  const p = props.page
  errors.value = {}
  formError.value = ''
  slugTouched.value = !!p
  preview.value = false
  form.title = p?.title ?? ''
  form.slug = p?.slug ?? ''
  form.meta_description = p?.meta_description ?? ''
  form.body = p?.body ?? ''
  form.is_published = p?.is_published ?? true
}

watch(
  () => props.modelValue,
  (v) => {
    if (v) reset()
  }
)

function onTitleInput() {
  if (!slugTouched.value) form.slug = slugify(form.title)
}

const previewHtml = computed(() => renderBasicMarkdown(form.body))

async function save() {
  if (saving.value) return
  formError.value = ''
  const fields: Record<string, string> = {}
  if (form.title.trim().length < 2) fields.title = 'Page title is required.'
  if (form.body.trim().length < 10) fields.body = 'Write the page content (at least 10 characters).'
  if (form.slug.trim() && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug.trim())) fields.slug = 'Use lowercase letters, numbers and hyphens only.'
  if (form.meta_description.trim().length > 300) fields.meta_description = 'Keep the meta description under 300 characters.'
  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }
  errors.value = {}
  const body = {
    title: form.title.trim(),
    slug: form.slug.trim(),
    meta_description: form.meta_description.trim(),
    body: form.body,
    is_published: form.is_published
  }
  saving.value = true
  try {
    const res = props.page
      ? await adminFetch<{ ok: boolean; id: string; slug: string; message: string }>(`/api/admin/pages/${props.page.id}`, { method: 'PUT', body })
      : await adminFetch<{ ok: boolean; id: string; slug: string; message: string }>('/api/admin/pages', { method: 'POST', body })
    toast.success(props.page ? 'Page updated' : 'Page created', res.message || 'Saved.')
    open.value = false
    refreshNuxtData('public-bootstrap')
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
    :title="editing ? `Edit “${page?.title}”` : 'Add an information page'"
    description="Information pages appear at /pages/<slug> and can be linked from the footer, FAQs or product descriptions."
    size="xl"
    :persistent="saving"
  >
    <form id="page-form" class="space-y-4" novalidate @submit.prevent="save">
      <div v-if="formError" class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
        <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
        <span>{{ formError }}</span>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="label" for="page-title">Page title <span class="text-danger">*</span></label>
          <input id="page-title" v-model="form.title" type="text" class="input" :class="errors.title ? 'input-invalid' : ''" maxlength="140" placeholder="e.g. Returns Policy" @input="onTitleInput" />
          <p v-if="errors.title" class="field-error">{{ errors.title }}</p>
        </div>
        <div>
          <label class="label" for="page-slug">Slug</label>
          <input id="page-slug" v-model="form.slug" type="text" class="input font-mono !text-[13px]" :class="errors.slug ? 'input-invalid' : ''" maxlength="120" placeholder="auto-generated" @input="slugTouched = true" />
          <p v-if="errors.slug" class="field-error">{{ errors.slug }}</p>
          <p v-else class="mt-1.5 text-xs text-muted">Address: /pages/{{ form.slug || 'slug' }}</p>
        </div>
      </div>

      <div>
        <label class="label" for="page-meta">Meta description <span class="font-normal text-slate-400">(optional, for search engines)</span></label>
        <textarea
          id="page-meta"
          v-model="form.meta_description"
          class="textarea !min-h-[64px]"
          :class="errors.meta_description ? 'input-invalid' : ''"
          maxlength="300"
          placeholder="A one-sentence summary shown in search results."
        />
        <div class="mt-1.5 flex justify-between gap-3">
          <p v-if="errors.meta_description" class="field-error !mt-0">{{ errors.meta_description }}</p>
          <span v-else class="text-xs text-muted">Around 150–160 characters works best in Google results.</span>
          <span class="shrink-0 text-[11px] text-slate-400 tabular-nums">{{ form.meta_description.length }} / 300</span>
        </div>
      </div>

      <div>
        <div class="mb-1.5 flex items-center justify-between gap-3">
          <label class="label !mb-0" for="page-body">Page content <span class="text-danger">*</span></label>
          <div class="inline-flex rounded-lg border border-line bg-surface p-0.5 text-xs font-medium">
            <button type="button" class="rounded-md px-2.5 py-1 transition" :class="!preview ? 'bg-white text-ink shadow-sm' : 'text-slate-500 hover:text-ink'" @click="preview = false">Write</button>
            <button type="button" class="rounded-md px-2.5 py-1 transition" :class="preview ? 'bg-white text-ink shadow-sm' : 'text-slate-500 hover:text-ink'" @click="preview = true">Preview</button>
          </div>
        </div>

        <textarea
          v-if="!preview"
          id="page-body"
          v-model="form.body"
          class="textarea !min-h-[280px] font-mono !text-[13px] !leading-relaxed"
          :class="errors.body ? 'input-invalid' : ''"
          rows="14"
          placeholder="## Section heading&#10;&#10;Write a paragraph here.&#10;&#10;- A bullet point&#10;- Another bullet point"
        />
        <div v-else class="min-h-[280px] rounded-xl border border-line bg-surface px-5 py-4">
          <div v-if="form.body.trim()" class="prose-basic max-w-none text-[15px]" v-html="previewHtml" />
          <p v-else class="text-sm text-muted">Nothing to preview yet — switch back to Write and start typing.</p>
        </div>
        <p v-if="errors.body" class="field-error">{{ errors.body }}</p>
        <div v-else class="mt-1.5 rounded-lg bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-500">
          <span class="font-semibold text-slate-600">Formatting:</span>
          <code class="rounded bg-white px-1">## Heading</code>,
          <code class="rounded bg-white px-1">### Subheading</code>,
          <code class="rounded bg-white px-1">- Bullet point</code>,
          <code class="rounded bg-white px-1">**bold**</code> and
          <code class="rounded bg-white px-1">[link text](https://example.com)</code>. Leave a blank line between paragraphs.
        </div>
      </div>

      <div class="rounded-xl border border-line bg-slate-50/60 p-3.5">
        <AdminSwitch v-model="form.is_published" label="Published" description="Unpublished pages return a 404 on the storefront until you publish them again." />
        <p v-if="errors.is_published" class="field-error">{{ errors.is_published }}</p>
      </div>
    </form>

    <template #footer>
      <button type="button" class="btn btn-outline" :disabled="saving" @click="open = false">Cancel</button>
      <button type="submit" form="page-form" class="btn btn-primary" :disabled="saving">
        <DynamicIcon :name="saving ? 'LoaderCircle' : 'Save'" :size="16" :class="saving ? 'animate-spin' : ''" />
        {{ saving ? 'Saving…' : editing ? 'Save changes' : 'Create page' }}
      </button>
    </template>
  </AppModal>
</template>
