<script setup lang="ts">
import type { AppSettings, CommerceSettings, SiteSettings } from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'settings:manage' })
useHead({ title: 'Settings — Yomlinks Admin' })

const toast = useToast()
const storefront = useSite()

const { data, error, refresh, status } = await useAsyncData('admin-settings', () =>
  adminFetch<{ settings: AppSettings }>('/api/admin/settings')
)

const loading = computed(() => status.value === 'pending' && !data.value)

/* ---------- Tabs ---------- */
const tab = ref<'site' | 'commerce'>('site')
const TABS = [
  { value: 'site', label: 'Business details', icon: 'Building2' },
  { value: 'commerce', label: 'Commerce & payments', icon: 'CreditCard' }
] as const

/* ---------- Drafts with dirty snapshots (one per group so each saves independently) ---------- */
function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

const siteForm = ref<SiteSettings | null>(null)
const siteSnapshot = ref('')
const commerceForm = ref<CommerceSettings | null>(null)
const commerceSnapshot = ref('')

const siteErrors = ref<Record<string, string>>({})
const commerceErrors = ref<Record<string, string>>({})
const siteError = ref('')
const commerceError = ref('')
const savingSite = ref(false)
const savingCommerce = ref(false)

function hydrateSite(next: SiteSettings) {
  siteForm.value = clone(next)
  siteForm.value.hours = siteForm.value.hours ?? []
  const socials = siteForm.value.socials || ({} as SiteSettings['socials'])
  siteForm.value.socials = {
    facebook: socials.facebook || '',
    instagram: socials.instagram || '',
    x: socials.x || '',
    linkedin: socials.linkedin || ''
  }
  siteSnapshot.value = JSON.stringify(siteForm.value)
  siteErrors.value = {}
  siteError.value = ''
}

function hydrateCommerce(next: CommerceSettings) {
  commerceForm.value = clone(next)
  commerceSnapshot.value = JSON.stringify(commerceForm.value)
  commerceErrors.value = {}
  commerceError.value = ''
}

watch(
  data,
  (res) => {
    if (!res?.settings) return
    if (!siteSnapshot.value && res.settings.site) hydrateSite(res.settings.site)
    if (!commerceSnapshot.value && res.settings.commerce) hydrateCommerce(res.settings.commerce)
  },
  { immediate: true }
)

const siteDirty = computed(() => !!siteForm.value && JSON.stringify(siteForm.value) !== siteSnapshot.value)
const commerceDirty = computed(() => !!commerceForm.value && JSON.stringify(commerceForm.value) !== commerceSnapshot.value)
const dirty = computed(() => siteDirty.value || commerceDirty.value)

const activeDirty = computed(() => (tab.value === 'site' ? siteDirty.value : commerceDirty.value))
const activeSaving = computed(() => (tab.value === 'site' ? savingSite.value : savingCommerce.value))

function saveActive() {
  if (tab.value === 'site') saveSite()
  else saveCommerce()
}

function discardActive() {
  if (tab.value === 'site' && data.value?.settings?.site) {
    hydrateSite(data.value.settings.site)
    toast.info('Changes discarded', 'Business details have been reset to the last saved version.')
  } else if (tab.value === 'commerce' && data.value?.settings?.commerce) {
    hydrateCommerce(data.value.settings.commerce)
    toast.info('Changes discarded', 'Commerce settings have been reset to the last saved version.')
  }
}

const refreshing = ref(false)
async function refreshAll() {
  if (dirty.value || refreshing.value) return
  refreshing.value = true
  try {
    await refresh()
  } finally {
    refreshing.value = false
  }
}

/* ---------- Validation ---------- */
const SOCIAL_KEYS = ['facebook', 'instagram', 'x', 'linkedin'] as const
const digitsOf = (v: string) => (v || '').replace(/\D/g, '')

function validateSite(): Record<string, string> {
  const s = siteForm.value
  const out: Record<string, string> = {}
  if (!s) return out
  if (s.businessName.trim().length < 2) out.businessName = 'Business name is required (at least 2 characters).'
  if (!looksLikeEmail(s.email.trim())) out.email = 'Enter a valid business email address.'
  const wa = digitsOf(s.whatsapp)
  if (wa.length < 10) out.whatsapp = 'Enter the WhatsApp number with country code, e.g. 2348012345678.'
  else if (wa.length > 15) out.whatsapp = 'A phone number can have at most 15 digits.'
  if (s.phone.trim()) {
    const ph = digitsOf(s.phone)
    if (ph.length < 7) out.phone = 'Enter a valid phone number, or leave it blank.'
    else if (ph.length > 15) out.phone = 'A phone number can have at most 15 digits.'
  }
  const logo = (s.logoUrl || '').trim()
  if (logo && !/^(\/[A-Za-z0-9_\-./]+|https?:\/\/\S+)$/.test(logo)) out.logoUrl = 'Enter a valid logo URL or upload an image.'
  if (s.tagline.trim().length > 160) out.tagline = 'Keep the tagline under 160 characters.'
  s.hours.forEach((h, i) => {
    if (!h.days.trim() && !h.time.trim()) return
    if (!h.days.trim()) out[`hours.${i}.days`] = 'Add the days, e.g. Monday – Friday.'
    if (!h.time.trim()) out[`hours.${i}.time`] = 'Add the opening hours, or write “Closed”.'
  })
  for (const key of SOCIAL_KEYS) {
    const v = (s.socials[key] || '').trim()
    if (v && !/^https?:\/\/\S+$/.test(v)) out[`socials.${key}`] = 'Enter a full link starting with https://'
  }
  return out
}

function validateCommerce(): Record<string, string> {
  const c = commerceForm.value
  const out: Record<string, string> = {}
  if (!c) return out
  if (!/^[A-Za-z]{3}$/.test(c.currency.trim())) out.currency = 'Use a 3-letter currency code, e.g. NGN.'
  if (!(c.symbol || '').trim()) out.symbol = 'Enter the currency symbol, e.g. ₦.'
  const fee = Number(c.shippingFee)
  const threshold = Number(c.freeShippingThreshold)
  const low = Number(c.defaultLowStock)
  if (!Number.isFinite(fee) || fee < 0) out.shippingFee = 'Delivery fee cannot be negative.'
  if (!Number.isFinite(threshold) || threshold < 0) out.freeShippingThreshold = 'Free delivery threshold cannot be negative.'
  if (!Number.isFinite(low) || low < 0 || !Number.isInteger(low)) out.defaultLowStock = 'Enter a whole number (0 or more).'
  if (c.checkoutEnabled && c.bankTransferEnabled && c.bankDetails.trim().length < 10) {
    out.bankDetails = 'Add your bank account details so customers know where to pay, or switch off bank transfer.'
  }
  if (c.checkoutEnabled && !c.bankTransferEnabled && !c.payOnPickupEnabled && !c.paystackEnabled) {
    out.paymentMethods = 'Enable at least one payment method so customers can pay, or switch off online checkout.'
  }
  if (c.checkoutEnabled && !c.deliveryEnabled && !c.payOnPickupEnabled) {
    out.fulfilment = 'Enable delivery or pay on pickup so customers have a way to receive their order.'
  }
  return out
}

function scrollToFirstError() {
  if (!import.meta.client) return
  nextTick(() => {
    document.querySelector('[data-settings-error="true"]')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
}

/* ---------- Payload cleaning ---------- */
function cleanSite(s: SiteSettings): SiteSettings {
  return {
    businessName: s.businessName.trim(),
    tagline: s.tagline.trim(),
    logoUrl: (s.logoUrl || '').trim(),
    phone: s.phone.trim(),
    whatsapp: s.whatsapp.trim(),
    email: s.email.trim(),
    address: s.address.trim(),
    mapQuery: s.mapQuery.trim(),
    hours: s.hours.map((h) => ({ days: h.days.trim(), time: h.time.trim() })).filter((h) => h.days || h.time),
    socials: {
      facebook: s.socials.facebook.trim(),
      instagram: s.socials.instagram.trim(),
      x: s.socials.x.trim(),
      linkedin: s.socials.linkedin.trim()
    }
  }
}

function cleanCommerce(c: CommerceSettings): CommerceSettings {
  return {
    currency: c.currency.trim().toUpperCase(),
    symbol: c.symbol.trim() || '₦',
    checkoutEnabled: !!c.checkoutEnabled,
    paystackEnabled: !!c.paystackEnabled,
    bankTransferEnabled: !!c.bankTransferEnabled,
    payOnPickupEnabled: !!c.payOnPickupEnabled,
    deliveryEnabled: !!c.deliveryEnabled,
    bankDetails: c.bankDetails.trim(),
    shippingFee: Math.max(0, Math.round(Number(c.shippingFee) || 0)),
    freeShippingThreshold: Math.max(0, Math.round(Number(c.freeShippingThreshold) || 0)),
    deliveryInfo: c.deliveryInfo.trim(),
    defaultLowStock: Math.max(0, Math.round(Number(c.defaultLowStock) || 0)),
    defaultWarranty: c.defaultWarranty.trim(),
    showOutOfStock: !!c.showOutOfStock
  }
}

async function refreshStorefront() {
  await Promise.allSettled([refreshNuxtData('public-bootstrap'), refreshNuxtData('admin-dashboard')])
}

/* ---------- Save: site ---------- */
async function saveSite() {
  if (!siteForm.value || savingSite.value) return
  siteError.value = ''
  const found = validateSite()
  if (Object.keys(found).length) {
    siteErrors.value = found
    siteError.value = `Please fix ${Object.keys(found).length} highlighted field${Object.keys(found).length === 1 ? '' : 's'} before saving.`
    scrollToFirstError()
    return
  }
  siteErrors.value = {}
  savingSite.value = true
  try {
    const payload = cleanSite(siteForm.value)
    const res = await adminFetch<{ ok: boolean; settings: AppSettings; message: string }>('/api/admin/settings', {
      method: 'PUT',
      body: { site: payload }
    })
    hydrateSite(res.settings?.site ?? payload)
    if (res.settings) data.value = { settings: res.settings }
    toast.success('Business details saved', 'Your contact details are now live on the storefront.')
    await refreshStorefront()
  } catch (err) {
    const e = apiError(err)
    siteErrors.value = e.fields || {}
    siteError.value = e.message
    if (Object.keys(e.fields || {}).length) scrollToFirstError()
  } finally {
    savingSite.value = false
  }
}

/* ---------- Save: commerce ---------- */
async function saveCommerce() {
  if (!commerceForm.value || savingCommerce.value) return
  commerceError.value = ''
  const found = validateCommerce()
  if (Object.keys(found).length) {
    commerceErrors.value = found
    commerceError.value = `Please fix ${Object.keys(found).length} highlighted field${Object.keys(found).length === 1 ? '' : 's'} before saving.`
    scrollToFirstError()
    return
  }
  commerceErrors.value = {}
  savingCommerce.value = true
  try {
    const payload = cleanCommerce(commerceForm.value)
    const res = await adminFetch<{ ok: boolean; settings: AppSettings; message: string }>('/api/admin/settings', {
      method: 'PUT',
      body: { commerce: payload }
    })
    hydrateCommerce(res.settings?.commerce ?? payload)
    if (res.settings) data.value = { settings: res.settings }
    toast.success('Commerce settings saved', 'Checkout, payments and delivery settings are now live.')
    await refreshStorefront()
  } catch (err) {
    const e = apiError(err)
    commerceErrors.value = e.fields || {}
    commerceError.value = e.message
    if (Object.keys(e.fields || {}).length) scrollToFirstError()
  } finally {
    savingCommerce.value = false
  }
}

/* ---------- Paystack status ---------- */
const savedPaystackEnabled = computed(() => {
  try {
    return !!JSON.parse(commerceSnapshot.value || '{}').paystackEnabled
  } catch {
    return false
  }
})
/** Effective value comes from the bootstrap payload, which already accounts for whether the server has the secret key. */
const paystackEffective = computed(() => !!storefront.commerce.value.paystackEnabled)
const paystackWarning = computed(() => {
  if (!commerceForm.value?.paystackEnabled || paystackEffective.value) return ''
  if (savedPaystackEnabled.value) {
    return 'Paystack is switched on, but this server has no Paystack secret key configured (NUXT_PAYSTACK_SECRET_KEY). Paystack is hidden at checkout as a safety measure until the key is added to your .env file and the server is restarted.'
  }
  return 'Paystack is switched on here, but this server has no Paystack secret key configured (NUXT_PAYSTACK_SECRET_KEY). After saving, Paystack will stay hidden at checkout until the key is added and the server restarted.'
})

/* ---------- Hours helpers ---------- */
function addHour() {
  if (!siteForm.value || siteForm.value.hours.length >= 8) return
  siteForm.value.hours.push({ days: '', time: '' })
}
function removeHour(i: number) {
  siteForm.value?.hours.splice(i, 1)
}

const previewHours = computed(() => (siteForm.value?.hours ?? []).filter((h) => h.days.trim() || h.time.trim()))

/* ---------- Live preview helpers ---------- */
const previewMoney = computed(() => {
  const sym = (commerceForm.value?.symbol || '₦').trim() || '₦'
  return formatMoney(125000, sym)
})
const previewSocials = computed(() => {
  const s = siteForm.value
  if (!s) return []
  const labels: Record<(typeof SOCIAL_KEYS)[number], string> = { facebook: 'Facebook', instagram: 'Instagram', x: 'X (Twitter)', linkedin: 'LinkedIn' }
  return SOCIAL_KEYS.filter((k) => (s.socials[k] || '').trim()).map((k) => labels[k])
})

/* ---------- Unsaved-changes guard ---------- */
onMounted(() => window.addEventListener('beforeunload', onBeforeUnload))
onBeforeUnmount(() => window.removeEventListener('beforeunload', onBeforeUnload))
function onBeforeUnload(e: BeforeUnloadEvent) {
  if (!dirty.value) return
  e.preventDefault()
  e.returnValue = ''
}
onBeforeRouteLeave(() => {
  if (!dirty.value) return true
  return window.confirm('You have unsaved settings changes. Leave this page and discard them?')
})
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="System"
      title="Settings"
      description="Business details, checkout, payments and delivery. Changes go live on the storefront as soon as you save."
    >
      <template #actions>
        <button
          type="button"
          class="btn btn-outline btn-sm"
          :disabled="refreshing || dirty"
          :title="dirty ? 'Save or discard your changes before refreshing' : 'Reload settings from the server'"
          @click="refreshAll"
        >
          <DynamicIcon name="RefreshCw" :size="15" :class="refreshing ? 'animate-spin' : ''" /> Refresh
        </button>
        <button v-if="activeDirty" type="button" class="btn btn-ghost btn-sm" :disabled="activeSaving" @click="discardActive">
          <DynamicIcon name="RotateCcw" :size="15" /> Discard
        </button>
        <button type="button" class="btn btn-primary btn-sm" :disabled="!activeDirty || activeSaving || !siteForm || !commerceForm" @click="saveActive">
          <DynamicIcon :name="activeSaving ? 'LoaderCircle' : 'Save'" :size="15" :class="activeSaving ? 'animate-spin' : ''" />
          {{ activeSaving ? 'Saving…' : activeDirty ? 'Save changes' : 'Saved' }}
        </button>
      </template>
    </AdminPageHeader>

    <!-- Tabs -->
    <div class="mb-4 flex gap-1.5 overflow-x-auto pb-1" role="tablist" aria-label="Settings sections">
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
        <span
          v-if="(t.value === 'site' && siteDirty) || (t.value === 'commerce' && commerceDirty)"
          class="h-1.5 w-1.5 rounded-full bg-amber-400"
          aria-label="Unsaved changes"
        />
      </button>
    </div>

    <!-- Load error -->
    <div v-if="error && !data" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600"><DynamicIcon name="AlertCircle" :size="24" /></span>
      <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load the settings</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">{{ apiError(error).message }}</p>
      <button type="button" class="btn btn-primary mt-5" @click="refresh()"><DynamicIcon name="RefreshCw" :size="16" /> Try again</button>
    </div>

    <!-- Skeleton -->
    <div v-else-if="loading && (!siteForm || !commerceForm)" class="space-y-4">
      <div v-for="i in 3" :key="i" class="admin-card h-52 animate-pulse" />
    </div>

    <!-- ============ BUSINESS DETAILS ============ -->
    <div v-else-if="tab === 'site' && siteForm" class="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div class="space-y-5">
        <!-- Error banner -->
        <div v-if="siteError" class="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
          <span>{{ siteError }}</span>
        </div>

        <!-- Unsaved banner -->
        <div v-if="siteDirty" class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p class="flex items-center gap-2"><DynamicIcon name="Info" :size="16" class="shrink-0" /> You have unsaved business details. They are not visible on the website until you save.</p>
          <button type="button" class="btn btn-primary btn-sm" :disabled="savingSite" @click="saveSite">
            <DynamicIcon name="Save" :size="14" /> Save changes
          </button>
        </div>

        <!-- Identity -->
        <section class="admin-card p-5 sm:p-6">
          <div class="mb-4 flex items-start gap-3">
            <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="Building2" :size="17" /></span>
            <div>
              <h3 class="text-base font-semibold text-ink">Business identity</h3>
              <p class="mt-0.5 text-[13px] text-muted">Your business name, tagline and logo. Shown in the header, footer, emails, receipts and page titles.</p>
            </div>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div :data-settings-error="!!siteErrors.businessName">
              <label class="label" for="site-name">Business name <span class="text-danger">*</span></label>
              <input id="site-name" v-model="siteForm.businessName" type="text" class="input" :class="siteErrors.businessName ? 'input-invalid' : ''" maxlength="100" autocomplete="organization" placeholder="e.g. Yomlinks" />
              <p v-if="siteErrors.businessName" class="field-error">{{ siteErrors.businessName }}</p>
            </div>
            <div :data-settings-error="!!siteErrors.tagline">
              <label class="label" for="site-tagline">Tagline</label>
              <input id="site-tagline" v-model="siteForm.tagline" type="text" class="input" :class="siteErrors.tagline ? 'input-invalid' : ''" maxlength="160" placeholder="e.g. Computers, Accessories & Technology Services" />
              <p v-if="siteErrors.tagline" class="field-error">{{ siteErrors.tagline }}</p>
              <p v-else class="mt-1.5 text-xs text-muted">A short line that describes what you do.</p>
            </div>
          </div>
          <div class="mt-4">
            <ImageUploader
              :model-value="siteForm.logoUrl"
              :multiple="false"
              label="Business logo"
              hint="Optional. A square or wide PNG, JPG or WEBP under 5 MB looks best. Leave empty to show the business initials."
              :error="siteErrors.logoUrl"
              @update:model-value="siteForm.logoUrl = String($event || '')"
            />
          </div>
        </section>

        <!-- Contact -->
        <section class="admin-card p-5 sm:p-6">
          <div class="mb-4 flex items-start gap-3">
            <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="Phone" :size="17" /></span>
            <div>
              <h3 class="text-base font-semibold text-ink">Contact details</h3>
              <p class="mt-0.5 text-[13px] text-muted">Used across the storefront, WhatsApp buttons, email links, invoices and the contact map.</p>
            </div>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div :data-settings-error="!!siteErrors.phone">
              <label class="label" for="site-phone">Phone number</label>
              <input id="site-phone" v-model="siteForm.phone" type="tel" class="input" :class="siteErrors.phone ? 'input-invalid' : ''" maxlength="30" autocomplete="tel" placeholder="e.g. +234 801 234 5678" />
              <p v-if="siteErrors.phone" class="field-error">{{ siteErrors.phone }}</p>
              <p v-else class="mt-1.5 text-xs text-muted">Shown as a tap-to-call link. Leave blank to hide it.</p>
            </div>
            <div :data-settings-error="!!siteErrors.whatsapp">
              <label class="label" for="site-whatsapp">WhatsApp number <span class="text-danger">*</span></label>
              <input id="site-whatsapp" v-model="siteForm.whatsapp" type="tel" class="input" :class="siteErrors.whatsapp ? 'input-invalid' : ''" maxlength="30" inputmode="tel" placeholder="e.g. 2348012345678" />
              <p v-if="siteErrors.whatsapp" class="field-error">{{ siteErrors.whatsapp }}</p>
              <p v-else class="mt-1.5 text-xs text-muted">Include the country code (no leading + needed), e.g. <span class="font-mono">2348012345678</span>. Powers every “Chat on WhatsApp” button.</p>
            </div>
            <div :data-settings-error="!!siteErrors.email">
              <label class="label" for="site-email">Email address <span class="text-danger">*</span></label>
              <input id="site-email" v-model="siteForm.email" type="email" class="input" :class="siteErrors.email ? 'input-invalid' : ''" maxlength="254" autocomplete="email" placeholder="e.g. hello@yourdomain.com" />
              <p v-if="siteErrors.email" class="field-error">{{ siteErrors.email }}</p>
              <p v-else class="mt-1.5 text-xs text-muted">Customers use this to send payment receipts and enquiries.</p>
            </div>
            <div>
              <label class="label" for="site-map">Map location</label>
              <input id="site-map" v-model="siteForm.mapQuery" type="text" class="input" maxlength="200" placeholder="e.g. Computer Village, Ikeja, Lagos, Nigeria" />
              <p class="mt-1.5 text-xs text-muted">Search text for the embedded Google Map on the Contact page.</p>
            </div>
            <div class="sm:col-span-2">
              <label class="label" for="site-address">Street address</label>
              <textarea id="site-address" v-model="siteForm.address" class="textarea !min-h-[70px]" maxlength="300" rows="2" placeholder="e.g. 12 Example Street, Computer Village, Ikeja, Lagos" />
              <p class="mt-1.5 text-xs text-muted">Shown in the footer, contact page and on receipts and emails.</p>
            </div>
          </div>
        </section>

        <!-- Opening hours -->
        <section class="admin-card p-5 sm:p-6">
          <div class="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div class="flex items-start gap-3">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="Clock" :size="17" /></span>
              <div>
                <h3 class="text-base font-semibold text-ink">Opening hours</h3>
                <p class="mt-0.5 text-[13px] text-muted">Shown on the contact page, footer and repair pages so customers know when to reach you.</p>
              </div>
            </div>
            <button type="button" class="btn btn-outline btn-sm" :disabled="siteForm.hours.length >= 8" @click="addHour">
              <DynamicIcon name="Plus" :size="14" /> Add row
            </button>
          </div>

          <div v-if="siteForm.hours.length" class="space-y-2.5">
            <div
              v-for="(h, i) in siteForm.hours"
              :key="`hour-${i}`"
              class="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-start"
              :data-settings-error="!!(siteErrors[`hours.${i}.days`] || siteErrors[`hours.${i}.time`])"
            >
              <div>
                <label class="sr-only" :for="`hour-days-${i}`">Days {{ i + 1 }}</label>
                <input
                  :id="`hour-days-${i}`"
                  v-model="h.days"
                  type="text"
                  class="input"
                  :class="siteErrors[`hours.${i}.days`] ? 'input-invalid' : ''"
                  maxlength="60"
                  placeholder="Days, e.g. Monday – Friday"
                />
                <p v-if="siteErrors[`hours.${i}.days`]" class="field-error">{{ siteErrors[`hours.${i}.days`] }}</p>
              </div>
              <div>
                <label class="sr-only" :for="`hour-time-${i}`">Hours {{ i + 1 }}</label>
                <input
                  :id="`hour-time-${i}`"
                  v-model="h.time"
                  type="text"
                  class="input"
                  :class="siteErrors[`hours.${i}.time`] ? 'input-invalid' : ''"
                  maxlength="60"
                  placeholder="Time, e.g. 9:00 AM – 6:00 PM"
                />
                <p v-if="siteErrors[`hours.${i}.time`]" class="field-error">{{ siteErrors[`hours.${i}.time`] }}</p>
              </div>
              <button
                type="button"
                class="btn-icon mt-0.5 h-[42px] w-9 rounded-lg hover:bg-red-50 hover:text-red-600"
                :aria-label="`Remove opening hours row ${i + 1}`"
                title="Remove row"
                @click="removeHour(i)"
              >
                <DynamicIcon name="Trash2" :size="15" />
              </button>
            </div>
          </div>
          <p v-else class="rounded-xl border border-dashed border-line bg-surface px-4 py-5 text-center text-[13px] text-muted">
            No opening hours listed — the hours section will be hidden on the storefront. Use “Add row” to add one.
          </p>
          <p class="mt-3 text-xs text-muted">Rows with both fields left blank are ignored when you save.</p>
        </section>

        <!-- Social links -->
        <section class="admin-card p-5 sm:p-6">
          <div class="mb-4 flex items-start gap-3">
            <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="Globe" :size="17" /></span>
            <div>
              <h3 class="text-base font-semibold text-ink">Social media links</h3>
              <p class="mt-0.5 text-[13px] text-muted">Add full links to your social profiles. Empty fields are hidden on the storefront.</p>
            </div>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <div v-for="key in SOCIAL_KEYS" :key="key" :data-settings-error="!!siteErrors[`socials.${key}`]">
              <label class="label" :for="`social-${key}`">
                {{ key === 'x' ? 'X (Twitter)' : key.charAt(0).toUpperCase() + key.slice(1) }}
              </label>
              <div class="relative">
                <span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"><DynamicIcon name="Globe" :size="15" /></span>
                <input
                  :id="`social-${key}`"
                  v-model="siteForm.socials[key]"
                  type="url"
                  class="input pl-10"
                  :class="siteErrors[`socials.${key}`] ? 'input-invalid' : ''"
                  maxlength="250"
                  :placeholder="`https://${key === 'x' ? 'x.com' : key + '.com'}/yourpage`"
                />
              </div>
              <p v-if="siteErrors[`socials.${key}`]" class="field-error">{{ siteErrors[`socials.${key}`] }}</p>
            </div>
          </div>
        </section>

        <!-- Bottom save bar -->
        <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3.5 shadow-sm">
          <p class="text-[13px] text-muted">
            <template v-if="siteDirty"><span class="font-semibold text-amber-700">Unsaved changes</span> — remember to save before leaving.</template>
            <template v-else><span class="inline-flex items-center gap-1.5 font-medium text-emerald-700"><DynamicIcon name="CircleCheck" :size="15" /> All changes saved</span> and live on the storefront.</template>
          </p>
          <div class="flex flex-wrap gap-2">
            <button v-if="siteDirty" type="button" class="btn btn-outline btn-sm" :disabled="savingSite" @click="discardActive"><DynamicIcon name="RotateCcw" :size="14" /> Discard</button>
            <button type="button" class="btn btn-primary btn-sm" :disabled="savingSite || !siteDirty" @click="saveSite">
              <DynamicIcon :name="savingSite ? 'LoaderCircle' : 'Save'" :size="14" :class="savingSite ? 'animate-spin' : ''" /> {{ savingSite ? 'Saving…' : 'Save changes' }}
            </button>
          </div>
        </div>
      </div>

      <!-- Live storefront preview -->
      <aside class="space-y-5 xl:sticky xl:top-24">
        <div class="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
          <div class="border-b border-line bg-surface px-4 py-3">
            <p class="eyebrow !text-[10px]">Storefront preview</p>
            <p class="mt-1 text-xs text-muted">How your business details appear to customers.</p>
          </div>
          <div class="bg-night p-5 text-white">
            <div class="flex items-center gap-3">
              <span class="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/10 text-sm font-bold ring-1 ring-white/15">
                <img v-if="siteForm.logoUrl" :src="siteForm.logoUrl" alt="" class="h-full w-full object-cover" />
                <template v-else>{{ initials(siteForm.businessName || 'YL') }}</template>
              </span>
              <div class="min-w-0">
                <p class="truncate text-[15px] font-semibold">{{ siteForm.businessName || 'Business name' }}</p>
                <p class="truncate text-xs text-slate-300">{{ siteForm.tagline || 'Your tagline appears here' }}</p>
              </div>
            </div>

            <dl class="mt-5 space-y-2.5 text-[13px]">
              <div v-if="siteForm.phone.trim()" class="flex items-start gap-2.5">
                <DynamicIcon name="Phone" :size="15" class="mt-0.5 shrink-0 text-slate-400" />
                <dd class="text-slate-200">{{ siteForm.phone }}</dd>
              </div>
              <div v-if="siteForm.whatsapp.trim()" class="flex items-start gap-2.5">
                <DynamicIcon name="MessageCircle" :size="15" class="mt-0.5 shrink-0 text-emerald-400" />
                <dd class="text-slate-200">WhatsApp: {{ siteForm.whatsapp }}</dd>
              </div>
              <div v-if="siteForm.email.trim()" class="flex items-start gap-2.5">
                <DynamicIcon name="Mail" :size="15" class="mt-0.5 shrink-0 text-slate-400" />
                <dd class="break-all text-slate-200">{{ siteForm.email }}</dd>
              </div>
              <div v-if="siteForm.address.trim()" class="flex items-start gap-2.5">
                <DynamicIcon name="MapPin" :size="15" class="mt-0.5 shrink-0 text-slate-400" />
                <dd class="leading-relaxed text-slate-200">{{ siteForm.address }}</dd>
              </div>
            </dl>

            <div v-if="previewHours.length" class="mt-4 border-t border-white/10 pt-3">
              <p class="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">Opening hours</p>
              <ul class="mt-1.5 space-y-1 text-xs">
                <li v-for="(h, i) in previewHours" :key="i" class="flex justify-between gap-3">
                  <span class="text-slate-200">{{ h.days || '—' }}</span>
                  <span class="shrink-0 text-slate-400">{{ h.time || '—' }}</span>
                </li>
              </ul>
            </div>

            <div v-if="previewSocials.length" class="mt-4 flex flex-wrap gap-1.5 border-t border-white/10 pt-3">
              <span v-for="s in previewSocials" :key="s" class="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-200">{{ s }}</span>
            </div>
          </div>
        </div>

        <div class="rounded-2xl border border-line bg-white px-4 py-3.5 text-xs leading-relaxed text-slate-500">
          <p class="flex items-start gap-2">
            <DynamicIcon name="Info" :size="15" class="mt-0.5 shrink-0 text-brand" />
            <span>These details power the phone, WhatsApp and email links across the whole site, plus receipts and the map on the contact page. Double-check them before launch.</span>
          </p>
        </div>
      </aside>
    </div>

    <!-- ============ COMMERCE ============ -->
    <div v-else-if="tab === 'commerce' && commerceForm" class="mx-auto max-w-4xl space-y-5">
      <!-- Error banner -->
      <div v-if="commerceError" class="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
        <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
        <span>{{ commerceError }}</span>
      </div>

      <!-- Unsaved banner -->
      <div v-if="commerceDirty" class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        <p class="flex items-center gap-2"><DynamicIcon name="Info" :size="16" class="shrink-0" /> You have unsaved commerce settings. Checkout behaviour will not change until you save.</p>
        <button type="button" class="btn btn-primary btn-sm" :disabled="savingCommerce" @click="saveCommerce">
          <DynamicIcon name="Save" :size="14" /> Save changes
        </button>
      </div>

      <!-- Checkout & payments -->
      <section class="admin-card p-5 sm:p-6">
        <div class="mb-4 flex items-start gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="CreditCard" :size="17" /></span>
          <div>
            <h3 class="text-base font-semibold text-ink">Checkout &amp; payments</h3>
            <p class="mt-0.5 text-[13px] text-muted">Control how customers pay and which payment methods appear at checkout.</p>
          </div>
        </div>

        <div class="rounded-xl border border-line bg-slate-50/60 p-4">
          <AdminSwitch
            v-model="commerceForm.checkoutEnabled"
            label="Enable online checkout"
            description="When off, customers can browse and use the cart but cannot place orders — they are guided to contact you instead. Enquiries, repair bookings and quote requests keep working."
          />
          <p v-if="commerceErrors.checkoutEnabled" class="field-error">{{ commerceErrors.checkoutEnabled }}</p>
        </div>

        <div class="mt-4 space-y-3">
          <div class="rounded-xl border border-line p-4">
            <AdminSwitch
              v-model="commerceForm.paystackEnabled"
              label="Paystack — cards, bank, USSD and transfers"
              description="Customers pay online securely through Paystack. Requires a Paystack secret key (NUXT_PAYSTACK_SECRET_KEY) configured on the server."
            />
            <p v-if="commerceErrors.paystackEnabled" class="field-error">{{ commerceErrors.paystackEnabled }}</p>
          </div>

          <div
            v-if="paystackWarning"
            class="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-[13px] leading-relaxed text-amber-900"
            role="status"
          >
            <DynamicIcon name="ShieldAlert" :size="17" class="mt-0.5 shrink-0" />
            <span>{{ paystackWarning }}</span>
          </div>

          <div class="rounded-xl border border-line p-4">
            <AdminSwitch
              v-model="commerceForm.bankTransferEnabled"
              label="Bank transfer"
              description="The order is placed as unpaid and the customer is shown your bank details to complete a transfer. You confirm payment in Orders once the money arrives."
            />
            <p v-if="commerceErrors.bankTransferEnabled" class="field-error">{{ commerceErrors.bankTransferEnabled }}</p>
          </div>

          <div class="rounded-xl border border-line p-4">
            <AdminSwitch
              v-model="commerceForm.payOnPickupEnabled"
              label="Pay on pickup"
              description="Customers reserve items online and pay when they collect them from your store. Orders are marked unpaid until you confirm payment."
            />
            <p v-if="commerceErrors.payOnPickupEnabled" class="field-error">{{ commerceErrors.payOnPickupEnabled }}</p>
          </div>

          <div v-if="commerceErrors.paymentMethods" data-settings-error="true" class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-[13px] text-red-700">
            <DynamicIcon name="AlertCircle" :size="16" class="mt-0.5 shrink-0" />
            <span>{{ commerceErrors.paymentMethods }}</span>
          </div>
        </div>

        <div v-if="commerceForm.bankTransferEnabled" class="mt-5" :data-settings-error="!!commerceErrors.bankDetails">
          <label class="label" for="commerce-bank">Bank account details <span class="text-danger">*</span></label>
          <textarea
            id="commerce-bank"
            v-model="commerceForm.bankDetails"
            class="textarea !min-h-[120px] font-mono !text-[13px] !leading-relaxed"
            :class="commerceErrors.bankDetails ? 'input-invalid' : ''"
            maxlength="1000"
            rows="5"
            placeholder="Bank name: ...&#10;Account name: ...&#10;Account number: ..."
          />
          <p v-if="commerceErrors.bankDetails" class="field-error">{{ commerceErrors.bankDetails }}</p>
          <p v-else class="mt-1.5 text-xs text-muted">
            Shown to customers on the order confirmation page whenever they choose bank transfer. Include the bank name, account name and account number, and any transfer instructions. The default text is a placeholder — replace it with your real account.
          </p>
        </div>
      </section>

      <!-- Delivery -->
      <section class="admin-card p-5 sm:p-6">
        <div class="mb-4 flex items-start gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="Truck" :size="17" /></span>
          <div>
            <h3 class="text-base font-semibold text-ink">Delivery &amp; fulfilment</h3>
            <p class="mt-0.5 text-[13px] text-muted">Delivery fees, free-delivery thresholds and the delivery information customers see at checkout.</p>
          </div>
        </div>

        <div class="rounded-xl border border-line bg-slate-50/60 p-4">
          <AdminSwitch
            v-model="commerceForm.deliveryEnabled"
            label="Offer delivery"
            description="Customers can choose courier delivery at checkout and enter a delivery address. When off, only store pickup is offered."
          />
          <p v-if="commerceErrors.deliveryEnabled" class="field-error">{{ commerceErrors.deliveryEnabled }}</p>
        </div>

        <div v-if="commerceErrors.fulfilment" data-settings-error="true" class="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-[13px] text-red-700">
          <DynamicIcon name="AlertCircle" :size="16" class="mt-0.5 shrink-0" />
          <span>{{ commerceErrors.fulfilment }}</span>
        </div>

        <div class="mt-4 grid gap-4 sm:grid-cols-2" :class="commerceForm.deliveryEnabled ? '' : 'opacity-60'">
          <div :data-settings-error="!!commerceErrors.shippingFee">
            <label class="label" for="commerce-shipping">Delivery fee</label>
            <div class="relative">
              <span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-medium text-slate-400">{{ commerceForm.symbol || '₦' }}</span>
              <input
                id="commerce-shipping"
                v-model.number="commerceForm.shippingFee"
                type="number"
                min="0"
                step="50"
                class="input pl-9 tabular-nums"
                :class="commerceErrors.shippingFee ? 'input-invalid' : ''"
                inputmode="numeric"
              />
            </div>
            <p v-if="commerceErrors.shippingFee" class="field-error">{{ commerceErrors.shippingFee }}</p>
            <p v-else class="mt-1.5 text-xs text-muted">Flat fee added to delivery orders below the free-delivery threshold.</p>
          </div>
          <div :data-settings-error="!!commerceErrors.freeShippingThreshold">
            <label class="label" for="commerce-threshold">Free delivery from</label>
            <div class="relative">
              <span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-medium text-slate-400">{{ commerceForm.symbol || '₦' }}</span>
              <input
                id="commerce-threshold"
                v-model.number="commerceForm.freeShippingThreshold"
                type="number"
                min="0"
                step="1000"
                class="input pl-9 tabular-nums"
                :class="commerceErrors.freeShippingThreshold ? 'input-invalid' : ''"
                inputmode="numeric"
              />
            </div>
            <p v-if="commerceErrors.freeShippingThreshold" class="field-error">{{ commerceErrors.freeShippingThreshold }}</p>
            <p v-else class="mt-1.5 text-xs text-muted">Orders at or above this subtotal get free delivery. Set to <span class="font-semibold">0</span> to charge delivery on every order.</p>
          </div>
        </div>

        <div class="mt-4">
          <label class="label" for="commerce-delivery-info">Delivery information</label>
          <textarea
            id="commerce-delivery-info"
            v-model="commerceForm.deliveryInfo"
            class="textarea !min-h-[96px]"
            :class="commerceErrors.deliveryInfo ? 'input-invalid' : ''"
            maxlength="1500"
            rows="4"
            placeholder="Explain delivery coverage, timelines and dispatch. e.g. “Delivery within Lagos takes 1–2 working days; nationwide 2–4 working days after payment confirmation.”"
          />
          <p v-if="commerceErrors.deliveryInfo" class="field-error">{{ commerceErrors.deliveryInfo }}</p>
          <p v-else class="mt-1.5 text-xs text-muted">Shown to customers at checkout, in the cart and on the shipping information page.</p>
        </div>
      </section>

      <!-- Currency & defaults -->
      <section class="admin-card p-5 sm:p-6">
        <div class="mb-4 flex items-start gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="Wallet" :size="17" /></span>
          <div>
            <h3 class="text-base font-semibold text-ink">Currency &amp; catalogue defaults</h3>
            <p class="mt-0.5 text-[13px] text-muted">How prices are displayed and the default values applied to new products.</p>
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-[160px_160px_1fr] sm:items-start">
          <div :data-settings-error="!!commerceErrors.currency">
            <label class="label" for="commerce-currency">Currency code</label>
            <input
              id="commerce-currency"
              v-model="commerceForm.currency"
              type="text"
              class="input uppercase"
              :class="commerceErrors.currency ? 'input-invalid' : ''"
              maxlength="3"
              placeholder="NGN"
              autocomplete="off"
            />
            <p v-if="commerceErrors.currency" class="field-error">{{ commerceErrors.currency }}</p>
          </div>
          <div :data-settings-error="!!commerceErrors.symbol">
            <label class="label" for="commerce-symbol">Currency symbol</label>
            <input
              id="commerce-symbol"
              v-model="commerceForm.symbol"
              type="text"
              class="input"
              :class="commerceErrors.symbol ? 'input-invalid' : ''"
              maxlength="4"
              placeholder="₦"
              autocomplete="off"
            />
            <p v-if="commerceErrors.symbol" class="field-error">{{ commerceErrors.symbol }}</p>
          </div>
          <div class="rounded-xl border border-line bg-surface px-4 py-3 sm:mt-[26px]">
            <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Price preview</p>
            <p class="mt-0.5 text-lg font-semibold tracking-[-0.02em] text-ink tabular-nums">{{ previewMoney }}</p>
          </div>
        </div>

        <div class="mt-4 space-y-3">
          <div class="rounded-xl border border-line p-4">
            <AdminSwitch
              v-model="commerceForm.showOutOfStock"
              label="Show sold-out products in the shop"
              description="When off, products with no stock (and backorders disabled) are hidden from shop and category browsing. Shoppers who explicitly filter for “Out of stock” can still find them, and direct product links keep working."
            />
            <p v-if="commerceErrors.showOutOfStock" class="field-error">{{ commerceErrors.showOutOfStock }}</p>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <div :data-settings-error="!!commerceErrors.defaultLowStock">
              <label class="label" for="commerce-low-stock">Default low-stock alert level</label>
              <input
                id="commerce-low-stock"
                v-model.number="commerceForm.defaultLowStock"
                type="number"
                min="0"
                step="1"
                class="input tabular-nums"
                :class="commerceErrors.defaultLowStock ? 'input-invalid' : ''"
                inputmode="numeric"
              />
              <p v-if="commerceErrors.defaultLowStock" class="field-error">{{ commerceErrors.defaultLowStock }}</p>
              <p v-else class="mt-1.5 text-xs text-muted">New products start with this reorder level and trigger low-stock alerts at or below it. You can override it per product.</p>
            </div>
            <div :data-settings-error="!!commerceErrors.defaultWarranty">
              <label class="label" for="commerce-warranty">Default warranty text</label>
              <input
                id="commerce-warranty"
                v-model="commerceForm.defaultWarranty"
                type="text"
                class="input"
                :class="commerceErrors.defaultWarranty ? 'input-invalid' : ''"
                maxlength="120"
                placeholder="e.g. 3 months warranty"
              />
              <p v-if="commerceErrors.defaultWarranty" class="field-error">{{ commerceErrors.defaultWarranty }}</p>
              <p v-else class="mt-1.5 text-xs text-muted">Pre-filled on new products. Only state a warranty you actually provide.</p>
            </div>
          </div>
        </div>

        <!-- Payment methods summary -->
        <div class="mt-5 rounded-xl border border-line bg-surface p-4">
          <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">What customers will see at checkout</p>
          <p v-if="!commerceForm.checkoutEnabled" class="mt-2 flex items-start gap-2 text-[13px] text-slate-600">
            <DynamicIcon name="Info" :size="15" class="mt-0.5 shrink-0 text-slate-400" />
            Online checkout is switched off — customers are asked to contact you to order.
          </p>
          <ul v-else class="mt-2 grid gap-1.5 text-[13px] text-slate-700 sm:grid-cols-2">
            <li class="flex items-center gap-2">
              <DynamicIcon :name="commerceForm.paystackEnabled && paystackEffective ? 'CircleCheck' : 'CircleX'" :size="15" :class="commerceForm.paystackEnabled && paystackEffective ? 'text-emerald-600' : 'text-slate-300'" />
              Paystack online payment
            </li>
            <li class="flex items-center gap-2">
              <DynamicIcon :name="commerceForm.bankTransferEnabled ? 'CircleCheck' : 'CircleX'" :size="15" :class="commerceForm.bankTransferEnabled ? 'text-emerald-600' : 'text-slate-300'" />
              Bank transfer
            </li>
            <li class="flex items-center gap-2">
              <DynamicIcon :name="commerceForm.payOnPickupEnabled ? 'CircleCheck' : 'CircleX'" :size="15" :class="commerceForm.payOnPickupEnabled ? 'text-emerald-600' : 'text-slate-300'" />
              Pay on pickup
            </li>
            <li class="flex items-center gap-2">
              <DynamicIcon :name="commerceForm.deliveryEnabled ? 'CircleCheck' : 'CircleX'" :size="15" :class="commerceForm.deliveryEnabled ? 'text-emerald-600' : 'text-slate-300'" />
              Courier delivery{{ commerceForm.deliveryEnabled ? ` (${formatMoney(commerceForm.shippingFee || 0, commerceForm.symbol || '₦')}${commerceForm.freeShippingThreshold > 0 ? `, free from ${formatMoney(commerceForm.freeShippingThreshold, commerceForm.symbol || '₦')}` : ''})` : '' }}
            </li>
          </ul>
          <p v-if="commerceForm.checkoutEnabled && commerceForm.paystackEnabled && !paystackEffective" class="mt-2.5 text-xs text-amber-700">
            Paystack is hidden for shoppers until the server secret key is configured.
          </p>
        </div>
      </section>

      <!-- Bottom save bar -->
      <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3.5 shadow-sm">
        <p class="text-[13px] text-muted">
          <template v-if="commerceDirty"><span class="font-semibold text-amber-700">Unsaved changes</span> — remember to save before leaving.</template>
          <template v-else><span class="inline-flex items-center gap-1.5 font-medium text-emerald-700"><DynamicIcon name="CircleCheck" :size="15" /> All changes saved</span> and live on the storefront.</template>
        </p>
        <div class="flex flex-wrap gap-2">
          <button v-if="commerceDirty" type="button" class="btn btn-outline btn-sm" :disabled="savingCommerce" @click="discardActive"><DynamicIcon name="RotateCcw" :size="14" /> Discard</button>
          <button type="button" class="btn btn-primary btn-sm" :disabled="savingCommerce || !commerceDirty" @click="saveCommerce">
            <DynamicIcon :name="savingCommerce ? 'LoaderCircle' : 'Save'" :size="14" :class="savingCommerce ? 'animate-spin' : ''" /> {{ savingCommerce ? 'Saving…' : 'Save changes' }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
