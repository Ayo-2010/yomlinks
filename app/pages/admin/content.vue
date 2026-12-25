<script setup lang="ts">
import type { AppSettings, ContentPage, ContentSettings } from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'content:manage' })
useHead({ title: 'Website content â€” Yomlinks Admin' })

const toast = useToast()

const ICON_CHOICES = [
  'ShieldCheck', 'Wrench', 'Headset', 'HeartHandshake', 'MessagesSquare', 'Truck', 'BadgeCheck', 'Clock', 'Wallet', 'Laptop',
  'Cpu', 'Printer', 'LifeBuoy', 'Sparkles', 'Package', 'CreditCard', 'Users', 'Star', 'Zap', 'Lock', 'Settings2', 'Monitor',
  'HardDrive', 'Gauge', 'Phone', 'MessageCircle', 'Store', 'Award', 'ThumbsUp', 'Flame', 'Globe', 'Server', 'Wifi', 'Layers'
]

/* ---------- Tabs ---------- */
const tab = ref<'home' | 'intros' | 'pages'>('home')
const TABS = [
  { value: 'home', label: 'Homepage content', icon: 'Newspaper', hint: 'Hero, trust strip, section headings, calls to action and footer text.' },
  { value: 'intros', label: 'Page introductions', icon: 'FileText', hint: 'Hero titles and intro text for the About, Contact, Repairs and Services pages.' },
  { value: 'pages', label: 'Information pages', icon: 'BookOpen', hint: 'FAQs, warranty, shipping, privacy and any other policy pages.' }
] as const

/* ---------- Settings (homepage + intros) ---------- */
const { data: settingsData, error: settingsError, refresh: refreshSettings } = await useAsyncData('admin-content-settings', () =>
  adminFetch<{ settings: AppSettings }>('/api/admin/settings'))

const content = ref<ContentSettings | null>(null)
const snapshot = ref('')
const errors = ref<Record<string, string>>({})
const formError = ref('')
const saving = ref(false)

function hydrateContent(next: ContentSettings) {
  content.value = JSON.parse(JSON.stringify(next)) as ContentSettings
  snapshot.value = JSON.stringify(content.value)
  errors.value = {}
  formError.value = ''
}

watch(
  settingsData,
  (res) => {
    if (res?.settings?.content && !snapshot.value) hydrateContent(res.settings.content)
  },
  { immediate: true }
)

const dirty = computed(() => !!content.value && JSON.stringify(content.value) !== snapshot.value)

function resetContent() {
  if (!settingsData.value?.settings?.content) return
  hydrateContent(settingsData.value.settings.content)
  toast.info('Changes discarded', 'Content has been reset to the last saved version.')
}

function validHref(value: string): boolean {
  return value.startsWith('/') || value.startsWith('https://')
}

function validate(): Record<string, string> {
  const c = content.value
  const out: Record<string, string> = {}
  if (!c) return out
  if (c.hero.heading.trim().length < 2) out['hero.heading'] = 'Hero heading is required.'
  if (c.hero.description.trim().length < 10) out['hero.description'] = 'Write a short hero description (at least 10 characters).'
  if (!validHref(c.hero.primary_href.trim())) out['hero.primary_href'] = 'Link must start with "/" or "https://".'
  if (!validHref(c.hero.secondary_href.trim())) out['hero.secondary_href'] = 'Link must start with "/" or "https://".'
  c.trust.forEach((t, i) => {
    if (t.title.trim().length < 2) out[`trust.${i}.title`] = 'Title is required.'
    if (t.text.trim().length < 5) out[`trust.${i}.text`] = 'Write a short line of text.'
  })
  c.why.items.forEach((it, i) => {
    if (it.title.trim().length < 2) out[`why.items.${i}.title`] = 'Title is required.'
    if (it.text.trim().length < 5) out[`why.items.${i}.text`] = 'Write a short line of text.'
  })
  if (c.final_cta.heading.trim().length < 2) out['final_cta.heading'] = 'Heading is required.'
  if (!validHref(c.final_cta.primary_href.trim())) out['final_cta.primary_href'] = 'Link must start with "/" or "https://".'
  if (!validHref(c.final_cta.secondary_href.trim())) out['final_cta.secondary_href'] = 'Link must start with "/" or "https://".'
  c.about.story.forEach((p, i) => {
    if (p.trim().length < 10) out[`about.story.${i}`] = 'Paragraphs should be at least 10 characters. Remove empty ones instead.'
  })
  return out
}

function trimDeep<T>(value: T): T {
  if (typeof value === 'string') return value.trim() as T
  if (Array.isArray(value)) return value.map((v) => trimDeep(v)) as T
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) out[k] = trimDeep(v)
    return out as T
  }
  return value
}

async function saveContent() {
  if (!content.value || saving.value) return
  formError.value = ''
  const found = validate()
  if (Object.keys(found).length) {
    errors.value = found
    formError.value = `Please fix ${Object.keys(found).length} highlighted field${Object.keys(found).length === 1 ? '' : 's'} before saving.`
    if (import.meta.client) {
      nextTick(() => {
        document.querySelector('[data-content-error="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      })
    }
    return
  }
  errors.value = {}
  saving.value = true
  try {
    const clean = trimDeep(content.value)
    const res = await adminFetch<{ ok: boolean; settings: AppSettings; message: string }>('/api/admin/settings', {
      method: 'PUT',
      body: { content: clean }
    })
    if (res.settings?.content) hydrateContent(res.settings.content)
    else snapshot.value = JSON.stringify(clean)
    toast.success('Content saved', res.message || 'Your website content is live.')
    await refreshNuxtData('public-bootstrap')
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields || {}
    formError.value = e.message
  } finally {
    saving.value = false
  }
}

/* ---------- List helpers for content arrays ---------- */
function addTrust() {
  if (!content.value) return
  content.value.trust.push({ icon: 'BadgeCheck', title: '', text: '' })
}
function removeTrust(i: number) {
  content.value?.trust.splice(i, 1)
}
function addWhy() {
  if (!content.value) return
  content.value.why.items.push({ icon: 'Sparkles', title: '', text: '' })
}
function removeWhy(i: number) {
  content.value?.why.items.splice(i, 1)
}
function addStory() {
  content.value?.about.story.push('')
}
function removeStory(i: number) {
  content.value?.about.story.splice(i, 1)
}
function addValue() {
  content.value?.about.values.push({ title: '', text: '' })
}
function removeValue(i: number) {
  content.value?.about.values.splice(i, 1)
}
function addDifference() {
  content.value?.about.difference.push({ title: '', text: '' })
}
function removeDifference(i: number) {
  content.value?.about.difference.splice(i, 1)
}

/* ---------- Info pages ---------- */
const { data: pagesData, error: pagesError, refresh: refreshPages, status: pagesStatus } = await useAsyncData('admin-content-pages', async () => {
  const res = await adminFetch<{ pages: ContentPage[] }>('/api/admin/pages')
  return res.pages.map((p) => ({ ...p, is_published: !!p.is_published }))
})

const pages = computed<ContentPage[]>(() => pagesData.value ?? [])
const pagesLoading = computed(() => pagesStatus.value === 'pending')

const pageModalOpen = ref(false)
const editingPage = ref<ContentPage | null>(null)

function openAddPage() {
  editingPage.value = null
  pageModalOpen.value = true
}
function openEditPage(p: ContentPage) {
  editingPage.value = p
  pageModalOpen.value = true
}

const confirmState = reactive({
  open: false,
  title: '',
  message: '',
  loading: false,
  target: null as ContentPage | null
})

function askDeletePage(p: ContentPage) {
  confirmState.target = p
  confirmState.title = `Delete â€œ${p.title}â€?`
  confirmState.message = `The page at /pages/${p.slug} will be permanently removed and any links to it will break. To hide it temporarily, edit it and switch off â€œPublishedâ€ instead.`
  confirmState.open = true
}

async function runDeletePage() {
  const p = confirmState.target
  if (!p) return
  confirmState.loading = true
  try {
    const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/pages/${p.id}`, { method: 'DELETE' })
    toast.success('Page deleted', res.message || 'The page was removed.')
    await refreshPages()
    await refreshNuxtData('public-bootstrap')
  } catch (err) {
    toast.error('Page not deleted', apiError(err).message)
  } finally {
    confirmState.open = false
    confirmState.loading = false
    confirmState.target = null
  }
}

function onPageSaved() {
  refreshPages()
}

/* ---------- Global refresh ---------- */
const refreshing = ref(false)
async function refreshAll() {
  refreshing.value = true
  try {
    await Promise.all([refreshSettings(), refreshPages()])
    if (settingsData.value?.settings?.content) hydrateContent(settingsData.value.settings.content)
  } finally {
    refreshing.value = false
  }
}

/* ---------- Unsaved-changes guard ---------- */
const leaving = ref(false)
function onBeforeUnload(e: BeforeUnloadEvent) {
  if (!dirty.value) return
  e.preventDefault()
  e.returnValue = ''
}
onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))
onBeforeRouteLeave(() => {
  if (leaving.value || !dirty.value) return true
  return window.confirm('You have unsaved content changes. Leave this page and discard them?')
})
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Content"
      title="Website content"
      description="Edit the words customers read on your storefront â€” homepage sections, page introductions and information pages â€” without touching any code."
    >
      <template #actions>
        <button type="button" class="btn btn-outline btn-sm" :disabled="refreshing" @click="refreshAll">
          <DynamicIcon name="RefreshCw" :size="15" :class="refreshing ? 'animate-spin' : ''" /> Refresh
        </button>
        <NuxtLink to="/" target="_blank" class="btn btn-outline btn-sm">
          <DynamicIcon name="ExternalLink" :size="15" /> View website
        </NuxtLink>
        <template v-if="tab !== 'pages'">
          <button v-if="dirty" type="button" class="btn btn-ghost btn-sm" :disabled="saving" @click="resetContent">
            <DynamicIcon name="RotateCcw" :size="15" /> Discard
          </button>
          <button type="button" class="btn btn-primary btn-sm" :disabled="saving || !dirty || !content" @click="saveContent">
            <DynamicIcon :name="saving ? 'LoaderCircle' : 'Save'" :size="15" :class="saving ? 'animate-spin' : ''" />
            {{ saving ? 'Savingâ€¦' : dirty ? 'Save changes' : 'Saved' }}
          </button>
        </template>
        <button v-else type="button" class="btn btn-primary btn-sm" @click="openAddPage">
          <DynamicIcon name="Plus" :size="15" /> Add page
        </button>
      </template>
    </AdminPageHeader>

    <!-- Tabs -->
    <div class="mb-4 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Content sections">
      <button
        v-for="t in TABS"
        :key="t.value"
        type="button"
        role="tab"
        :aria-selected="tab === t.value"
        class="inline-flex shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2.5 text-[13px] font-medium transition"
        :class="tab === t.value ? 'border-night bg-night text-white shadow-sm' : 'border-line bg-white text-slate-600 hover:border-slate-300 hover:text-ink'"
        @click="tab = t.value"
      >
        <DynamicIcon :name="t.icon" :size="15" /> {{ t.label }}
        <span v-if="t.value === 'pages'" class="rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums" :class="tab === 'pages' ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'">{{ pages.length }}</span>
        <span v-else-if="dirty" class="h-1.5 w-1.5 rounded-full bg-amber-400" aria-label="Unsaved changes" />
      </button>
    </div>

    <!-- ============ HOMEPAGE / INTROS ============ -->
    <template v-if="tab !== 'pages'">
      <div v-if="settingsError && !settingsData" class="admin-card flex flex-col items-center px-6 py-14 text-center">
        <span class="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600"><DynamicIcon name="AlertCircle" :size="24" /></span>
        <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load the website content</h3>
        <p class="mt-1.5 max-w-md text-sm text-muted">{{ apiError(settingsError).message }}</p>
        <button type="button" class="btn btn-primary mt-5" @click="refreshSettings()"><DynamicIcon name="RefreshCw" :size="16" /> Try again</button>
      </div>

      <div v-else-if="!content" class="space-y-4">
        <div v-for="i in 3" :key="i" class="admin-card h-48 animate-pulse" />
      </div>

      <div v-else class="space-y-5">
        <!-- Error banner -->
        <div v-if="formError" class="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
          <span>{{ formError }}</span>
        </div>

        <!-- Unsaved banner -->
        <div v-if="dirty" class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p class="flex items-center gap-2"><DynamicIcon name="Info" :size="16" class="shrink-0" /> You have unsaved changes. They are not visible on the website until you save.</p>
          <button type="button" class="btn btn-primary btn-sm" :disabled="saving" @click="saveContent">
            <DynamicIcon name="Save" :size="14" /> Save changes
          </button>
        </div>

        <!-- ===== HOMEPAGE ===== -->
        <template v-if="tab === 'home'">
          <!-- Hero -->
          <section class="admin-card p-5 sm:p-6">
            <div class="mb-4 flex items-start gap-3">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="Sparkles" :size="17" /></span>
              <div>
                <h3 class="text-base font-semibold text-ink">Hero section</h3>
                <p class="mt-0.5 text-[13px] text-muted">The first thing visitors see. Keep the heading short and benefit-driven.</p>
              </div>
            </div>
            <div class="grid gap-4">
              <div class="grid gap-4 sm:grid-cols-2">
                <div>
                  <label class="label" for="hero-eyebrow">Eyebrow text</label>
                  <input id="hero-eyebrow" v-model="content.hero.eyebrow" type="text" class="input" maxlength="120" />
                  <p v-if="errors['hero.eyebrow']" class="field-error">{{ errors['hero.eyebrow'] }}</p>
                </div>
                <div :data-content-error="!!errors['hero.heading']">
                  <label class="label" for="hero-heading">Heading <span class="text-danger">*</span></label>
                  <input id="hero-heading" v-model="content.hero.heading" type="text" class="input" :class="errors['hero.heading'] ? 'input-invalid' : ''" maxlength="160" />
                  <p v-if="errors['hero.heading']" class="field-error">{{ errors['hero.heading'] }}</p>
                </div>
              </div>
              <div class="grid gap-4 sm:grid-cols-2">
                <div>
                  <label class="label" for="hero-highlight">Highlighted phrase</label>
                  <input id="hero-highlight" v-model="content.hero.highlight" type="text" class="input" maxlength="100" />
                  <p class="mt-1.5 text-xs text-muted">The part of the heading to colour in electric blue. It should match the end of the heading exactly.</p>
                </div>
                <div>
                  <label class="label" for="hero-badge-title">Floating badge title</label>
                  <input id="hero-badge-title" v-model="content.hero.badge_title" type="text" class="input" maxlength="80" />
                </div>
              </div>
              <div :data-content-error="!!errors['hero.description']">
                <label class="label" for="hero-desc">Description <span class="text-danger">*</span></label>
                <textarea id="hero-desc" v-model="content.hero.description" class="textarea !min-h-[84px]" :class="errors['hero.description'] ? 'input-invalid' : ''" maxlength="500" />
                <p v-if="errors['hero.description']" class="field-error">{{ errors['hero.description'] }}</p>
              </div>
              <div>
                <label class="label" for="hero-badge-text">Floating badge text</label>
                <input id="hero-badge-text" v-model="content.hero.badge_text" type="text" class="input" maxlength="120" />
              </div>
              <div class="grid gap-4 sm:grid-cols-2">
                <div>
                  <label class="label" for="hero-p-label">Primary button label</label>
                  <input id="hero-p-label" v-model="content.hero.primary_label" type="text" class="input" maxlength="40" />
                </div>
                <div :data-content-error="!!errors['hero.primary_href']">
                  <label class="label" for="hero-p-href">Primary button link <span class="text-danger">*</span></label>
                  <input id="hero-p-href" v-model="content.hero.primary_href" type="text" class="input font-mono !text-[13px]" :class="errors['hero.primary_href'] ? 'input-invalid' : ''" maxlength="200" placeholder="/shop" />
                  <p v-if="errors['hero.primary_href']" class="field-error">{{ errors['hero.primary_href'] }}</p>
                </div>
                <div>
                  <label class="label" for="hero-s-label">Secondary button label</label>
                  <input id="hero-s-label" v-model="content.hero.secondary_label" type="text" class="input" maxlength="40" />
                </div>
                <div :data-content-error="!!errors['hero.secondary_href']">
                  <label class="label" for="hero-s-href">Secondary button link <span class="text-danger">*</span></label>
                  <input id="hero-s-href" v-model="content.hero.secondary_href" type="text" class="input font-mono !text-[13px]" :class="errors['hero.secondary_href'] ? 'input-invalid' : ''" maxlength="200" placeholder="/repairs" />
                  <p v-if="errors['hero.secondary_href']" class="field-error">{{ errors['hero.secondary_href'] }}</p>
                </div>
              </div>
            </div>
          </section>

          <!-- Trust strip -->
          <section class="admin-card p-5 sm:p-6">
            <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div class="flex items-start gap-3">
                <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="ShieldCheck" :size="17" /></span>
                <div>
                  <h3 class="text-base font-semibold text-ink">Trust strip</h3>
                  <p class="mt-0.5 text-[13px] text-muted">Short reassurance points shown right below the hero. Only promise what you actually offer.</p>
                </div>
              </div>
              <button type="button" class="btn btn-outline btn-sm" :disabled="content.trust.length >= 6" @click="addTrust">
                <DynamicIcon name="Plus" :size="14" /> Add point
              </button>
            </div>
            <div class="space-y-3">
              <div v-for="(t, i) in content.trust" :key="`trust-${i}`" class="rounded-xl border border-line bg-surface/60 p-3.5" :data-content-error="!!(errors[`trust.${i}.title`] || errors[`trust.${i}.text`])">
                <div class="grid gap-3 sm:grid-cols-[190px_1fr_auto] sm:items-start">
                  <div>
                    <label class="label !text-xs" :for="`trust-icon-${i}`">Icon</label>
                    <div class="flex items-center gap-2">
                      <span class="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-xl bg-white text-brand ring-1 ring-line"><DynamicIcon :name="t.icon || 'BadgeCheck'" :size="18" /></span>
                      <select :id="`trust-icon-${i}`" v-model="t.icon" class="select">
                        <option v-for="ic in ICON_CHOICES" :key="ic" :value="ic">{{ ic }}</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label class="label !text-xs" :for="`trust-title-${i}`">Title</label>
                    <input :id="`trust-title-${i}`" v-model="t.title" type="text" class="input" :class="errors[`trust.${i}.title`] ? 'input-invalid' : ''" maxlength="60" placeholder="e.g. Quality Products" />
                    <p v-if="errors[`trust.${i}.title`]" class="field-error">{{ errors[`trust.${i}.title`] }}</p>
                  </div>
                  <button type="button" class="btn-icon mt-6 h-9 w-9 justify-self-end rounded-lg hover:bg-red-50 hover:text-red-600" :disabled="content.trust.length <= 1" :aria-label="`Remove trust point ${i + 1}`" title="Remove" @click="removeTrust(i)">
                    <DynamicIcon name="Trash2" :size="15" />
                  </button>
                </div>
                <div class="mt-3">
                  <label class="label !text-xs" :for="`trust-text-${i}`">Text</label>
                  <textarea :id="`trust-text-${i}`" v-model="t.text" class="textarea !min-h-[60px]" :class="errors[`trust.${i}.text`] ? 'input-invalid' : ''" maxlength="240" rows="2" />
                  <p v-if="errors[`trust.${i}.text`]" class="field-error">{{ errors[`trust.${i}.text`] }}</p>
                </div>
              </div>
            </div>
          </section>

          <!-- Section intros -->
          <section class="admin-card p-5 sm:p-6">
            <div class="mb-4 flex items-start gap-3">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="Newspaper" :size="17" /></span>
              <div>
                <h3 class="text-base font-semibold text-ink">Section headings</h3>
                <p class="mt-0.5 text-[13px] text-muted">Introductions for the category, featured product, repairs, brands and testimonial sections.</p>
              </div>
            </div>
            <div class="grid gap-4 lg:grid-cols-2">
              <div class="rounded-xl border border-line p-4">
                <p class="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Categories section</p>
                <label class="label !text-xs" for="ci-title">Title</label>
                <input id="ci-title" v-model="content.categories_intro.title" type="text" class="input" maxlength="80" />
                <label class="label mt-3 !text-xs" for="ci-desc">Description</label>
                <textarea id="ci-desc" v-model="content.categories_intro.description" class="textarea !min-h-[64px]" maxlength="300" rows="2" />
              </div>
              <div class="rounded-xl border border-line p-4">
                <p class="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Featured products section</p>
                <label class="label !text-xs" for="fi-title">Title</label>
                <input id="fi-title" v-model="content.featured_intro.title" type="text" class="input" maxlength="80" />
                <label class="label mt-3 !text-xs" for="fi-desc">Description</label>
                <textarea id="fi-desc" v-model="content.featured_intro.description" class="textarea !min-h-[64px]" maxlength="300" rows="2" />
              </div>
              <div class="rounded-xl border border-line p-4">
                <p class="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Repairs section</p>
                <label class="label !text-xs" for="ri-title">Title</label>
                <input id="ri-title" v-model="content.repairs.title" type="text" class="input" maxlength="80" />
                <label class="label mt-3 !text-xs" for="ri-desc">Description</label>
                <textarea id="ri-desc" v-model="content.repairs.description" class="textarea !min-h-[64px]" maxlength="300" rows="2" />
              </div>
              <div class="rounded-xl border border-line p-4">
                <p class="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Brands section</p>
                <label class="label !text-xs" for="bi-title">Title</label>
                <input id="bi-title" v-model="content.brands.title" type="text" class="input" maxlength="80" />
                <label class="label mt-3 !text-xs" for="bi-desc">Description</label>
                <textarea id="bi-desc" v-model="content.brands.description" class="textarea !min-h-[64px]" maxlength="300" rows="2" />
              </div>
              <div class="rounded-xl border border-line p-4 lg:col-span-2">
                <p class="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Testimonials section</p>
                <div class="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label class="label !text-xs" for="ti-title">Title</label>
                    <input id="ti-title" v-model="content.testimonials.title" type="text" class="input" maxlength="80" />
                  </div>
                  <div>
                    <label class="label !text-xs" for="ti-desc">Description</label>
                    <textarea id="ti-desc" v-model="content.testimonials.description" class="textarea !min-h-[60px]" maxlength="300" rows="2" />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <!-- Why choose us -->
          <section class="admin-card p-5 sm:p-6">
            <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div class="flex items-start gap-3">
                <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="ThumbsUp" :size="17" /></span>
                <div>
                  <h3 class="text-base font-semibold text-ink">Why choose us</h3>
                  <p class="mt-0.5 text-[13px] text-muted">Your key differentiators, shown as cards with icons.</p>
                </div>
              </div>
              <button type="button" class="btn btn-outline btn-sm" :disabled="content.why.items.length >= 8" @click="addWhy">
                <DynamicIcon name="Plus" :size="14" /> Add reason
              </button>
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="label" for="why-title">Section title</label>
                <input id="why-title" v-model="content.why.title" type="text" class="input" maxlength="100" />
              </div>
              <div>
                <label class="label" for="why-desc">Section description</label>
                <textarea id="why-desc" v-model="content.why.description" class="textarea !min-h-[60px]" maxlength="400" rows="2" />
              </div>
            </div>
            <div class="mt-4 space-y-3">
              <div v-for="(it, i) in content.why.items" :key="`why-${i}`" class="rounded-xl border border-line bg-surface/60 p-3.5" :data-content-error="!!(errors[`why.items.${i}.title`] || errors[`why.items.${i}.text`])">
                <div class="grid gap-3 sm:grid-cols-[190px_1fr_auto] sm:items-start">
                  <div>
                    <label class="label !text-xs" :for="`why-icon-${i}`">Icon</label>
                    <div class="flex items-center gap-2">
                      <span class="grid h-[42px] w-[42px] shrink-0 place-items-center rounded-xl bg-white text-brand ring-1 ring-line"><DynamicIcon :name="it.icon || 'Sparkles'" :size="18" /></span>
                      <select :id="`why-icon-${i}`" v-model="it.icon" class="select">
                        <option v-for="ic in ICON_CHOICES" :key="ic" :value="ic">{{ ic }}</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label class="label !text-xs" :for="`why-item-title-${i}`">Title</label>
                    <input :id="`why-item-title-${i}`" v-model="it.title" type="text" class="input" :class="errors[`why.items.${i}.title`] ? 'input-invalid' : ''" maxlength="60" />
                    <p v-if="errors[`why.items.${i}.title`]" class="field-error">{{ errors[`why.items.${i}.title`] }}</p>
                  </div>
                  <button type="button" class="btn-icon mt-6 h-9 w-9 justify-self-end rounded-lg hover:bg-red-50 hover:text-red-600" :disabled="content.why.items.length <= 1" :aria-label="`Remove reason ${i + 1}`" title="Remove" @click="removeWhy(i)">
                    <DynamicIcon name="Trash2" :size="15" />
                  </button>
                </div>
                <div class="mt-3">
                  <label class="label !text-xs" :for="`why-item-text-${i}`">Text</label>
                  <textarea :id="`why-item-text-${i}`" v-model="it.text" class="textarea !min-h-[60px]" :class="errors[`why.items.${i}.text`] ? 'input-invalid' : ''" maxlength="240" rows="2" />
                  <p v-if="errors[`why.items.${i}.text`]" class="field-error">{{ errors[`why.items.${i}.text`] }}</p>
                </div>
              </div>
            </div>
          </section>

          <!-- Final CTA -->
          <section class="admin-card p-5 sm:p-6">
            <div class="mb-4 flex items-start gap-3">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="Megaphone" :size="17" /></span>
              <div>
                <h3 class="text-base font-semibold text-ink">Closing call to action</h3>
                <p class="mt-0.5 text-[13px] text-muted">The final banner near the bottom of the homepage.</p>
              </div>
            </div>
            <div class="grid gap-4">
              <div :data-content-error="!!errors['final_cta.heading']">
                <label class="label" for="cta-heading">Heading <span class="text-danger">*</span></label>
                <input id="cta-heading" v-model="content.final_cta.heading" type="text" class="input" :class="errors['final_cta.heading'] ? 'input-invalid' : ''" maxlength="140" />
                <p v-if="errors['final_cta.heading']" class="field-error">{{ errors['final_cta.heading'] }}</p>
              </div>
              <div>
                <label class="label" for="cta-desc">Description</label>
                <textarea id="cta-desc" v-model="content.final_cta.description" class="textarea !min-h-[70px]" maxlength="400" />
              </div>
              <div class="grid gap-4 sm:grid-cols-2">
                <div>
                  <label class="label" for="cta-p-label">Primary button label</label>
                  <input id="cta-p-label" v-model="content.final_cta.primary_label" type="text" class="input" maxlength="40" />
                </div>
                <div :data-content-error="!!errors['final_cta.primary_href']">
                  <label class="label" for="cta-p-href">Primary button link <span class="text-danger">*</span></label>
                  <input id="cta-p-href" v-model="content.final_cta.primary_href" type="text" class="input font-mono !text-[13px]" :class="errors['final_cta.primary_href'] ? 'input-invalid' : ''" maxlength="200" />
                  <p v-if="errors['final_cta.primary_href']" class="field-error">{{ errors['final_cta.primary_href'] }}</p>
                </div>
                <div>
                  <label class="label" for="cta-s-label">Secondary button label</label>
                  <input id="cta-s-label" v-model="content.final_cta.secondary_label" type="text" class="input" maxlength="40" />
                </div>
                <div :data-content-error="!!errors['final_cta.secondary_href']">
                  <label class="label" for="cta-s-href">Secondary button link <span class="text-danger">*</span></label>
                  <input id="cta-s-href" v-model="content.final_cta.secondary_href" type="text" class="input font-mono !text-[13px]" :class="errors['final_cta.secondary_href'] ? 'input-invalid' : ''" maxlength="200" />
                  <p v-if="errors['final_cta.secondary_href']" class="field-error">{{ errors['final_cta.secondary_href'] }}</p>
                </div>
              </div>
            </div>
          </section>

          <!-- Footer -->
          <section class="admin-card p-5 sm:p-6">
            <div class="mb-4 flex items-start gap-3">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="PanelLeft" :size="17" /></span>
              <div>
                <h3 class="text-base font-semibold text-ink">Footer text</h3>
                <p class="mt-0.5 text-[13px] text-muted">Shown at the bottom of every storefront page.</p>
              </div>
            </div>
            <div class="grid gap-4">
              <div>
                <label class="label" for="footer-about">About paragraph</label>
                <textarea id="footer-about" v-model="content.footer.about" class="textarea !min-h-[84px]" maxlength="600" />
              </div>
              <div class="grid gap-4 sm:grid-cols-2">
                <div>
                  <label class="label" for="footer-news">Newsletter text</label>
                  <textarea id="footer-news" v-model="content.footer.newsletter_text" class="textarea !min-h-[60px]" maxlength="240" rows="2" />
                </div>
                <div>
                  <label class="label" for="footer-copy">Copyright line</label>
                  <input id="footer-copy" v-model="content.footer.copyright" type="text" class="input" maxlength="160" placeholder="Leave blank to use the automatic year and business name" />
                  <p class="mt-1.5 text-xs text-muted">Optional. Leave blank to generate â€œÂ© current year Business nameâ€ automatically.</p>
                </div>
              </div>
            </div>
          </section>
        </template>

        <!-- ===== PAGE INTROS ===== -->
        <template v-else>
          <section class="admin-card p-5 sm:p-6">
            <div class="mb-4 flex items-start gap-3">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="FileText" :size="17" /></span>
              <div>
                <h3 class="text-base font-semibold text-ink">Page hero titles &amp; intros</h3>
                <p class="mt-0.5 text-[13px] text-muted">The heading and short introduction at the top of the Contact, Repairs and Services pages.</p>
              </div>
            </div>
            <div class="grid gap-4">
              <div class="grid gap-4 rounded-xl border border-line p-4 sm:grid-cols-2">
                <div class="sm:col-span-2">
                  <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Contact page</p>
                </div>
                <div>
                  <label class="label" for="contact-title">Title</label>
                  <input id="contact-title" v-model="content.contact.title" type="text" class="input" maxlength="140" />
                </div>
                <div>
                  <label class="label" for="contact-desc">Description</label>
                  <textarea id="contact-desc" v-model="content.contact.description" class="textarea !min-h-[64px]" maxlength="400" rows="2" />
                </div>
              </div>
              <div class="grid gap-4 rounded-xl border border-line p-4 sm:grid-cols-2">
                <div class="sm:col-span-2">
                  <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Repair booking page</p>
                </div>
                <div>
                  <label class="label" for="repairs-title">Title</label>
                  <input id="repairs-title" v-model="content.repairs_page.title" type="text" class="input" maxlength="140" />
                </div>
                <div>
                  <label class="label" for="repairs-desc">Description</label>
                  <textarea id="repairs-desc" v-model="content.repairs_page.description" class="textarea !min-h-[64px]" maxlength="400" rows="2" />
                </div>
              </div>
              <div class="grid gap-4 rounded-xl border border-line p-4 sm:grid-cols-2">
                <div class="sm:col-span-2">
                  <p class="text-xs font-semibold tracking-wide text-slate-500 uppercase">Services page</p>
                </div>
                <div>
                  <label class="label" for="services-title">Title</label>
                  <input id="services-title" v-model="content.services_page.title" type="text" class="input" maxlength="140" />
                </div>
                <div>
                  <label class="label" for="services-desc">Description</label>
                  <textarea id="services-desc" v-model="content.services_page.description" class="textarea !min-h-[64px]" maxlength="400" rows="2" />
                </div>
              </div>
            </div>
          </section>

          <!-- About page -->
          <section class="admin-card p-5 sm:p-6">
            <div class="mb-4 flex items-start gap-3">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="Building2" :size="17" /></span>
              <div>
                <h3 class="text-base font-semibold text-ink">About page</h3>
                <p class="mt-0.5 text-[13px] text-muted">Your story, mission, vision, values and what sets you apart.</p>
              </div>
            </div>
            <div class="grid gap-4">
              <div>
                <label class="label" for="about-hero-title">Hero title</label>
                <input id="about-hero-title" v-model="content.about.hero_title" type="text" class="input" maxlength="160" />
              </div>
              <div>
                <label class="label" for="about-hero-text">Hero introduction</label>
                <textarea id="about-hero-text" v-model="content.about.hero_text" class="textarea !min-h-[70px]" maxlength="500" />
              </div>
              <div>
                <label class="label" for="about-story-title">Story section title</label>
                <input id="about-story-title" v-model="content.about.story_title" type="text" class="input" maxlength="100" />
              </div>
              <div>
                <div class="mb-1.5 flex items-center justify-between gap-3">
                  <span class="label !mb-0">Story paragraphs</span>
                  <button type="button" class="btn btn-outline btn-sm" :disabled="content.about.story.length >= 12" @click="addStory"><DynamicIcon name="Plus" :size="13" /> Add paragraph</button>
                </div>
                <div class="space-y-2.5">
                  <div v-for="(p, i) in content.about.story" :key="`story-${i}`" :data-content-error="!!errors[`about.story.${i}`]">
                    <div class="flex items-start gap-2">
                      <textarea
                        v-model="content.about.story[i]"
                        class="textarea !min-h-[84px]"
                        :class="errors[`about.story.${i}`] ? 'input-invalid' : ''"
                        maxlength="1500"
                        rows="3"
                        :aria-label="`Story paragraph ${i + 1}`"
                      />
                      <button type="button" class="btn-icon mt-1 h-9 w-9 shrink-0 rounded-lg hover:bg-red-50 hover:text-red-600" :disabled="content.about.story.length <= 1" :aria-label="`Remove paragraph ${i + 1}`" title="Remove paragraph" @click="removeStory(i)">
                        <DynamicIcon name="Trash2" :size="15" />
                      </button>
                    </div>
                    <p v-if="errors[`about.story.${i}`]" class="field-error">{{ errors[`about.story.${i}`] }}</p>
                  </div>
                </div>
              </div>
              <div class="grid gap-4 sm:grid-cols-2">
                <div>
                  <label class="label" for="about-mission">Mission statement</label>
                  <textarea id="about-mission" v-model="content.about.mission" class="textarea !min-h-[90px]" maxlength="500" rows="3" />
                </div>
                <div>
                  <label class="label" for="about-vision">Vision statement</label>
                  <textarea id="about-vision" v-model="content.about.vision" class="textarea !min-h-[90px]" maxlength="500" rows="3" />
                </div>
              </div>

              <!-- Values -->
              <div class="rounded-xl border border-line p-4">
                <div class="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <p class="text-sm font-semibold text-ink">Core values</p>
                    <p class="text-xs text-muted">Short principle cards shown on the About page.</p>
                  </div>
                  <button type="button" class="btn btn-outline btn-sm" :disabled="content.about.values.length >= 8" @click="addValue"><DynamicIcon name="Plus" :size="13" /> Add value</button>
                </div>
                <div class="space-y-2.5">
                  <div v-for="(val, i) in content.about.values" :key="`val-${i}`" class="flex items-start gap-2">
                    <div class="grid flex-1 gap-2 sm:grid-cols-[200px_1fr]">
                      <input v-model="val.title" type="text" class="input" maxlength="60" placeholder="Value title" :aria-label="`Value ${i + 1} title`" />
                      <textarea v-model="val.text" class="textarea !min-h-[44px] !py-2.5" maxlength="300" rows="1" placeholder="Short description" :aria-label="`Value ${i + 1} description`" />
                    </div>
                    <button type="button" class="btn-icon mt-1 h-9 w-9 shrink-0 rounded-lg hover:bg-red-50 hover:text-red-600" :disabled="content.about.values.length <= 1" :aria-label="`Remove value ${i + 1}`" title="Remove" @click="removeValue(i)">
                      <DynamicIcon name="Trash2" :size="15" />
                    </button>
                  </div>
                </div>
              </div>

              <!-- Difference -->
              <div class="rounded-xl border border-line p-4">
                <div class="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <p class="text-sm font-semibold text-ink">The Yomlinks difference</p>
                    <p class="text-xs text-muted">Reasons customers should choose you over alternatives.</p>
                  </div>
                  <button type="button" class="btn btn-outline btn-sm" :disabled="content.about.difference.length >= 8" @click="addDifference"><DynamicIcon name="Plus" :size="13" /> Add item</button>
                </div>
                <div class="space-y-2.5">
                  <div v-for="(diff, i) in content.about.difference" :key="`diff-${i}`" class="flex items-start gap-2">
                    <div class="grid flex-1 gap-2 sm:grid-cols-[200px_1fr]">
                      <input v-model="diff.title" type="text" class="input" maxlength="60" placeholder="Title" :aria-label="`Difference ${i + 1} title`" />
                      <textarea v-model="diff.text" class="textarea !min-h-[44px] !py-2.5" maxlength="300" rows="1" placeholder="Short description" :aria-label="`Difference ${i + 1} description`" />
                    </div>
                    <button type="button" class="btn-icon mt-1 h-9 w-9 shrink-0 rounded-lg hover:bg-red-50 hover:text-red-600" :disabled="content.about.difference.length <= 1" :aria-label="`Remove difference ${i + 1}`" title="Remove" @click="removeDifference(i)">
                      <DynamicIcon name="Trash2" :size="15" />
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <label class="label">Areas of expertise</label>
                <TagListInput
                  v-model="content.about.expertise"
                  :max="16"
                  placeholder="e.g. Laptop sales â€” press Enter to add"
                  hint="Short labels shown as chips on the About page."
                />
              </div>
            </div>
          </section>
        </template>

        <!-- Bottom save bar -->
        <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3.5 shadow-sm">
          <p class="text-[13px] text-muted">
            <template v-if="dirty"><span class="font-semibold text-amber-700">Unsaved changes</span> â€” remember to save before leaving.</template>
            <template v-else><span class="inline-flex items-center gap-1.5 font-medium text-emerald-700"><DynamicIcon name="CircleCheck" :size="15" /> All changes saved</span> and live on the storefront.</template>
          </p>
          <div class="flex flex-wrap gap-2">
            <button v-if="dirty" type="button" class="btn btn-outline btn-sm" :disabled="saving" @click="resetContent"><DynamicIcon name="RotateCcw" :size="14" /> Discard</button>
            <button type="button" class="btn btn-primary btn-sm" :disabled="saving || !dirty" @click="saveContent">
              <DynamicIcon :name="saving ? 'LoaderCircle' : 'Save'" :size="14" :class="saving ? 'animate-spin' : ''" /> {{ saving ? 'Savingâ€¦' : 'Save changes' }}
            </button>
          </div>
        </div>
      </div>
    </template>

    <!-- ============ INFORMATION PAGES ============ -->
    <template v-else>
      <div class="mb-4 flex items-start gap-2.5 rounded-2xl border border-line bg-white px-4 py-3 text-[13px] leading-relaxed text-slate-600">
        <DynamicIcon name="Info" :size="17" class="mt-0.5 shrink-0 text-brand" />
        <p>
          Information pages are public pages at <code class="rounded bg-slate-100 px-1 font-mono text-xs">/pages/&lt;slug&gt;</code> â€” such as FAQs, warranty, shipping and privacy policy. Published pages appear in the footer links and sitemap automatically.
        </p>
      </div>

      <div v-if="pagesError && !pagesData" class="admin-card flex flex-col items-center px-6 py-14 text-center">
        <span class="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600"><DynamicIcon name="AlertCircle" :size="24" /></span>
        <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load the information pages</h3>
        <p class="mt-1.5 max-w-md text-sm text-muted">{{ apiError(pagesError).message }}</p>
        <button type="button" class="btn btn-primary mt-5" @click="refreshPages()"><DynamicIcon name="RefreshCw" :size="16" /> Try again</button>
      </div>

      <div v-else class="admin-card overflow-hidden">
        <div class="relative overflow-x-auto">
          <div v-if="pagesLoading" class="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-blue-100"><div class="h-full w-1/3 animate-pulse rounded-full bg-brand" /></div>
          <table class="w-full min-w-[820px]">
            <thead class="border-b border-line bg-surface">
              <tr>
                <th class="admin-th">Page</th>
                <th class="admin-th">Meta description</th>
                <th class="admin-th">Status</th>
                <th class="admin-th">Last updated</th>
                <th class="admin-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody v-if="pages.length" class="divide-y divide-line" :class="pagesLoading ? 'opacity-60' : ''">
              <tr v-for="p in pages" :key="p.id" class="align-top transition hover:bg-slate-50/70">
                <td class="admin-td">
                  <button type="button" class="text-left font-semibold text-ink hover:text-brand" @click="openEditPage(p)">{{ p.title }}</button>
                  <p class="mt-0.5 font-mono text-xs text-slate-500">/pages/{{ p.slug }}</p>
                </td>
                <td class="admin-td max-w-[320px]">
                  <p class="line-clamp-2 text-xs leading-relaxed text-slate-600">{{ p.meta_description || 'â€”' }}</p>
                </td>
                <td class="admin-td">
                  <span class="badge" :class="p.is_published ? 'badge-green' : 'badge-slate'">{{ p.is_published ? 'Published' : 'Draft' }}</span>
                </td>
                <td class="admin-td text-[13px] whitespace-nowrap text-slate-500">{{ p.updated_at ? formatDate(p.updated_at) : 'â€”' }}</td>
                <td class="admin-td">
                  <div class="flex items-center justify-end gap-1">
                    <a
                      v-if="p.is_published"
                      :href="`/pages/${p.slug}`"
                      target="_blank"
                      rel="noopener"
                      class="btn-icon h-8 w-8 rounded-lg"
                      title="View page"
                      :aria-label="`View ${p.title}`"
                    >
                      <DynamicIcon name="ExternalLink" :size="15" />
                    </a>
                    <button type="button" class="btn-icon h-8 w-8 rounded-lg" title="Edit page" :aria-label="`Edit ${p.title}`" @click="openEditPage(p)">
                      <DynamicIcon name="Pencil" :size="15" />
                    </button>
                    <button type="button" class="btn-icon h-8 w-8 rounded-lg hover:bg-red-50 hover:text-red-600" title="Delete page" :aria-label="`Delete ${p.title}`" @click="askDeletePage(p)">
                      <DynamicIcon name="Trash2" :size="15" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <div v-if="!pagesLoading && !pages.length" class="flex flex-col items-center px-6 py-14 text-center">
            <span class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400"><DynamicIcon name="BookOpen" :size="24" /></span>
            <h3 class="mt-4 text-base font-semibold text-ink">No information pages yet</h3>
            <p class="mt-1.5 max-w-sm text-sm text-muted">Create pages like FAQs, warranty information or a privacy policy to answer common customer questions.</p>
            <button type="button" class="btn btn-primary mt-5" @click="openAddPage"><DynamicIcon name="Plus" :size="16" /> Add your first page</button>
          </div>
        </div>
      </div>
    </template>

    <PageFormModal v-model="pageModalOpen" :page="editingPage" @saved="onPageSaved" />

    <ConfirmDialog
      v-model="confirmState.open"
      :title="confirmState.title"
      :message="confirmState.message"
      confirm-label="Delete page"
      :loading="confirmState.loading"
      @confirm="runDeletePage"
    />
  </div>
</template>
