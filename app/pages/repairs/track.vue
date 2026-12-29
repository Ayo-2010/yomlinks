<script setup lang="ts">
import { REPAIR_STATUS_LABELS, type RepairRequest, type RepairStatus } from '~~/shared/types'

const route = useRoute()
const { site } = useSite()

const form = reactive({
  reference: typeof route.query.reference === 'string' ? route.query.reference : '',
  contact: ''
})
const errors = ref<Record<string, string>>({})
const formError = ref('')
const busy = ref(false)
const repair = ref<RepairRequest | null>(null)

async function track() {
  formError.value = ''
  errors.value = {}
  const fields: Record<string, string> = {}
  if (!form.reference.trim()) fields.reference = 'Enter your repair reference number.'
  if (!form.contact.trim()) fields.contact = 'Enter the phone number or email used for the booking.'
  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }

  busy.value = true
  repair.value = null
  try {
    const res = await $fetch<{ repair: RepairRequest }>('/api/repairs/track', {
      method: 'POST',
      body: { reference: form.reference.trim(), contact: form.contact.trim() }
    })
    repair.value = res.repair
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields
    formError.value = e.message
  } finally {
    busy.value = false
  }
}

const statusLabel = (s: string) => REPAIR_STATUS_LABELS[s as RepairStatus] ?? s
const deviceTitle = computed(() => {
  if (!repair.value) return ''
  return [repair.value.device_brand, repair.value.device_model].filter(Boolean).join(' ') || repair.value.device_type
})
const timeline = computed(() => {
  const list = [...(repair.value?.history ?? [])]
  return list.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
})

const waHref = computed(() => {
  if (!site.value.whatsapp || !repair.value) return ''
  return whatsappLink(site.value.whatsapp, `Hello, I would like to follow up on my repair ${repair.value.reference}.`)
})

function resetSearch() {
  repair.value = null
  form.reference = ''
  form.contact = ''
  errors.value = {}
  formError.value = ''
}

usePageSeo({
  title: 'Track your repair',
  description: 'Enter your repair reference number and phone or email to see the latest status of your device repair.',
  path: '/repairs/track',
  pageType: 'WebPage',
  breadcrumbs: [
    { name: 'Home', url: '/' },
    { name: 'Repairs', url: '/repairs' },
    { name: 'Track repair', url: '/repairs/track' }
  ]
})
</script>

<template>
  <div>
    <PageHero
      eyebrow="Repair tracking"
      title="Track your repair"
      description="Enter your reference number and the phone number or email you booked with to see live progress updates."
      :crumbs="[{ label: 'Home', to: '/' }, { label: 'Repairs', to: '/repairs' }, { label: 'Track repair' }]"
      size="sm"
    >
      <NuxtLink to="/repairs" class="btn btn-outline-light">
        <DynamicIcon name="Wrench" :size="16" /> Book a new repair
      </NuxtLink>
    </PageHero>

    <section class="container-x py-12 lg:py-16">
      <div class="mx-auto max-w-3xl">
        <!-- Lookup form -->
        <div class="card p-6 sm:p-8">
          <div class="flex items-start gap-3.5">
            <span class="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
              <DynamicIcon name="Radar" :size="21" />
            </span>
            <div>
              <h2 class="text-lg font-semibold text-ink">Find your repair</h2>
              <p class="mt-1 text-sm leading-relaxed text-muted">
                Your reference looks like <span class="font-mono text-[13px] font-semibold text-slate-700">YL-R-XXXXXX</span> and was shown when you booked.
              </p>
            </div>
          </div>

          <form class="mt-6" novalidate @submit.prevent="track">
            <div
              v-if="formError"
              class="mb-5 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
              role="alert"
            >
              <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
              <span>{{ formError }}</span>
            </div>

            <div class="grid gap-5 sm:grid-cols-2">
              <div>
                <label class="label" for="track-reference">Reference number <span class="text-danger">*</span></label>
                <input
                  id="track-reference"
                  v-model="form.reference"
                  type="text"
                  class="input font-mono uppercase"
                  :class="errors.reference ? 'input-invalid' : ''"
                  placeholder="YL-R-XXXXXX"
                  autocomplete="off"
                  autocapitalize="characters"
                  spellcheck="false"
                />
                <p v-if="errors.reference" class="field-error">{{ errors.reference }}</p>
              </div>
              <div>
                <label class="label" for="track-contact">Phone number or email <span class="text-danger">*</span></label>
                <input
                  id="track-contact"
                  v-model="form.contact"
                  type="text"
                  class="input"
                  :class="errors.contact ? 'input-invalid' : ''"
                  placeholder="0803 123 4567 or you@example.com"
                  autocomplete="off"
                />
                <p v-if="errors.contact" class="field-error">{{ errors.contact }}</p>
              </div>
            </div>

            <div class="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p class="flex items-center gap-1.5 text-xs text-muted">
                <DynamicIcon name="Lock" :size="13" /> For your privacy, both details must match your booking.
              </p>
              <button type="submit" class="btn btn-primary" :disabled="busy">
                <DynamicIcon v-if="busy" name="LoaderCircle" :size="16" class="animate-spin" />
                <DynamicIcon v-else name="Search" :size="16" />
                {{ busy ? 'Checking…' : 'Track repair' }}
              </button>
            </div>
          </form>
        </div>

        <!-- Result -->
        <div v-if="repair" class="mt-8 space-y-6">
          <!-- Summary card -->
          <div class="overflow-hidden rounded-2xl border border-line bg-white shadow-card">
            <div class="relative isolate overflow-hidden bg-night p-6 text-white sm:p-7">
              <div class="absolute inset-0 -z-10 bg-[radial-gradient(80%_120%_at_90%_0%,rgb(37_99_235/0.45),transparent_60%)]" aria-hidden="true" />
              <div class="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p class="text-[11px] font-semibold tracking-[0.14em] text-cyan-300 uppercase">Repair {{ repair.reference }}</p>
                  <h2 class="mt-2 text-2xl font-semibold text-white">{{ deviceTitle }}</h2>
                  <p class="mt-1 text-sm text-slate-300">{{ repair.device_type }} · {{ repair.problem_category }}</p>
                </div>
                <span class="badge !px-3 !py-1.5 !text-xs" :class="repairStatusBadge(repair.status)">
                  {{ statusLabel(repair.status) }}
                </span>
              </div>

              <dl class="mt-6 grid gap-4 border-t border-white/10 pt-5 text-sm sm:grid-cols-3">
                <div>
                  <dt class="text-xs text-slate-400">Booked on</dt>
                  <dd class="mt-1 font-medium text-white">{{ formatDate(repair.created_at) }}</dd>
                </div>
                <div>
                  <dt class="text-xs text-slate-400">Technician</dt>
                  <dd class="mt-1 font-medium text-white">{{ repair.technician || 'To be assigned' }}</dd>
                </div>
                <div>
                  <dt class="text-xs text-slate-400">Estimated completion</dt>
                  <dd class="mt-1 font-medium text-white">{{ repair.estimated_completion ? formatDate(repair.estimated_completion) : 'Confirmed after diagnosis' }}</dd>
                </div>
              </dl>
            </div>

            <!-- Latest note -->
            <div v-if="timeline.length" class="border-b border-line bg-brand-soft/60 px-6 py-4 sm:px-7">
              <p class="text-[11px] font-semibold tracking-[0.12em] text-brand uppercase">Latest update</p>
              <p class="mt-1.5 text-sm leading-relaxed text-slate-700">{{ timeline[timeline.length - 1]!.note }}</p>
              <p class="mt-1 text-xs text-muted">{{ formatDateTime(timeline[timeline.length - 1]!.created_at) }}</p>
            </div>

            <!-- Details -->
            <div class="grid gap-6 p-6 sm:grid-cols-2 sm:p-7">
              <div>
                <h3 class="text-sm font-semibold text-ink">Reported problem</h3>
                <p class="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-600">{{ repair.problem_description }}</p>
              </div>
              <div>
                <h3 class="text-sm font-semibold text-ink">Booking details</h3>
                <dl class="mt-2 space-y-2 text-sm">
                  <div class="flex justify-between gap-3">
                    <dt class="text-muted">Name</dt>
                    <dd class="text-right font-medium text-ink">{{ repair.full_name }}</dd>
                  </div>
                  <div class="flex justify-between gap-3">
                    <dt class="text-muted">Preferred date</dt>
                    <dd class="text-right font-medium text-ink">{{ repair.preferred_date ? formatDate(repair.preferred_date) : 'Flexible' }}</dd>
                  </div>
                  <div class="flex justify-between gap-3">
                    <dt class="text-muted">Last updated</dt>
                    <dd class="text-right font-medium text-ink">{{ formatDateTime(repair.updated_at) }}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </div>

          <!-- Timeline -->
          <div class="card p-6 sm:p-7">
            <h3 class="text-base font-semibold text-ink">Repair timeline</h3>
            <p class="mt-1 text-sm text-muted">Updates shared by our technicians as your repair progresses.</p>

            <ol v-if="timeline.length" class="mt-6 space-y-0">
              <li v-for="(entry, i) in timeline" :key="entry.id" class="relative flex gap-4 pb-7 last:pb-0">
                <span
                  v-if="i < timeline.length - 1"
                  class="absolute top-8 left-[15px] h-[calc(100%-2rem)] w-px bg-line"
                  aria-hidden="true"
                />
                <span
                  class="relative z-10 grid h-8 w-8 shrink-0 place-items-center rounded-full ring-4 ring-white"
                  :class="i === timeline.length - 1 ? 'bg-brand text-white' : 'bg-slate-100 text-slate-500'"
                >
                  <DynamicIcon :name="i === timeline.length - 1 ? 'Activity' : 'Check'" :size="15" />
                </span>
                <div class="min-w-0 pt-0.5">
                  <div class="flex flex-wrap items-center gap-2">
                    <p class="text-sm font-semibold text-ink">{{ statusLabel(entry.status) }}</p>
                    <span v-if="i === timeline.length - 1" class="badge badge-blue">Current stage</span>
                  </div>
                  <p class="mt-1 text-sm leading-relaxed text-slate-600">{{ entry.note }}</p>
                  <p class="mt-1 text-xs text-muted">{{ formatDateTime(entry.created_at) }}</p>
                </div>
              </li>
            </ol>
            <p v-else class="mt-4 text-sm text-muted">No updates have been posted yet. Please check back shortly.</p>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-3">
            <button type="button" class="btn btn-ghost" @click="resetSearch">
              <DynamicIcon name="ArrowLeft" :size="16" /> Track another repair
            </button>
            <div class="flex flex-wrap gap-2.5">
              <a v-if="waHref" :href="waHref" target="_blank" rel="noopener" class="btn btn-outline text-green-700 hover:bg-green-50">
                <DynamicIcon name="MessageCircle" :size="16" /> Ask about this repair
              </a>
              <NuxtLink to="/contact" class="btn btn-outline">
                <DynamicIcon name="Phone" :size="16" /> Contact support
              </NuxtLink>
            </div>
          </div>
        </div>

        <!-- Help note when nothing searched yet -->
        <div v-else class="mt-8 grid gap-4 sm:grid-cols-3">
          <div class="card p-5">
            <span class="grid h-9 w-9 place-items-center rounded-xl bg-blue-50 text-brand"><DynamicIcon name="ClipboardList" :size="18" /></span>
            <h3 class="mt-3 text-sm font-semibold text-ink">Received your request?</h3>
            <p class="mt-1 text-[13px] leading-relaxed text-muted">You will see “Request Received” until we confirm your drop-off.</p>
          </div>
          <div class="card p-5">
            <span class="grid h-9 w-9 place-items-center rounded-xl bg-cyan-50 text-cyan-600"><DynamicIcon name="Wrench" :size="18" /></span>
            <h3 class="mt-3 text-sm font-semibold text-ink">Work in progress</h3>
            <p class="mt-1 text-[13px] leading-relaxed text-muted">Diagnosis, approval and repair stages appear here as they happen.</p>
          </div>
          <div class="card p-5">
            <span class="grid h-9 w-9 place-items-center rounded-xl bg-green-50 text-green-600"><DynamicIcon name="CircleCheck" :size="18" /></span>
            <h3 class="mt-3 text-sm font-semibold text-ink">Ready to collect</h3>
            <p class="mt-1 text-[13px] leading-relaxed text-muted">We mark your device ready once it passes final testing.</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
