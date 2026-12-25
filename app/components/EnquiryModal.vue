<script setup lang="ts">
const ui = useUi()
const { success } = useToast()

const form = reactive({ full_name: '', email: '', phone: '', message: '', website: '' })
const errors = ref<Record<string, string>>({})
const formError = ref('')
const busy = ref(false)
const done = ref<{ reference: string } | null>(null)

const open = computed({
  get: () => ui.enquiry.value.open,
  set: (v: boolean) => {
    if (!v) ui.closeEnquiry()
  }
})

const ctx = computed(() => ui.enquiry.value)
const title = computed(() => {
  if (ctx.value.type === 'product') return 'Ask about this product'
  if (ctx.value.type === 'service') return 'Ask about this service'
  return 'Send us a message'
})
const description = computed(() => {
  if (ctx.value.type === 'product' && ctx.value.product_name) return `We usually reply within business hours about ${ctx.value.product_name}.`
  if (ctx.value.type === 'service' && ctx.value.service_name) return `Tell us what you need for ${ctx.value.service_name}.`
  return 'Share a few details and our team will get back to you.'
})

watch(
  () => ctx.value.open,
  (isOpen) => {
    if (!isOpen) return
    errors.value = {}
    formError.value = ''
    done.value = null
    form.full_name = ''
    form.email = ''
    form.phone = ''
    form.website = ''
    form.message = ctx.value.message || (ctx.value.product_name ? `Hello, I would like to know more about ${ctx.value.product_name}.` : '')
  }
)

async function submit() {
  formError.value = ''
  errors.value = {}
  if (form.full_name.trim().length < 2) errors.value.full_name = 'Enter your full name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errors.value.email = 'Enter a valid email address.'
  if (form.message.trim().length < 5) errors.value.message = 'Please enter a short message.'
  if (Object.keys(errors.value).length) return

  busy.value = true
  try {
    const res = await $fetch<{ ok: boolean; reference: string }>('/api/enquiries', {
      method: 'POST',
      body: {
        type: ctx.value.type || 'general',
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        subject: ctx.value.subject || (ctx.value.product_name ? `Product enquiry: ${ctx.value.product_name}` : ctx.value.service_name ? `Service enquiry: ${ctx.value.service_name}` : 'Website enquiry'),
        message: form.message.trim(),
        product_id: ctx.value.type === 'product' ? ctx.value.product_id || undefined : undefined,
        service_id: ctx.value.service_id || undefined,
        website: form.website
      }
    })
    done.value = { reference: res.reference }
    success('Message sent', 'Our team will get back to you shortly.')
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields
    formError.value = e.message
  } finally {
    busy.value = false
  }
}

function close() {
  ui.closeEnquiry()
}
</script>

<template>
  <AppModal v-model="open" :title="title" :description="description" size="md">
    <div v-if="done" class="flex flex-col items-center py-6 text-center">
      <span class="grid h-14 w-14 place-items-center rounded-2xl bg-green-50 text-green-600">
        <DynamicIcon name="CircleCheck" :size="28" />
      </span>
      <h3 class="mt-4 text-lg font-semibold">Thanks — your message is with our team</h3>
      <p class="mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
        We have received your enquiry. Keep this reference for follow-up:
        <span class="mt-1 block font-mono text-sm font-semibold text-ink">{{ done.reference }}</span>
      </p>
      <div class="mt-5 flex gap-2.5">
        <button type="button" class="btn btn-primary" @click="close">Done</button>
        <button type="button" class="btn btn-outline" @click="done = null">Send another</button>
      </div>
    </div>

    <form v-else class="space-y-4" novalidate @submit.prevent="submit">
      <div
        v-if="formError"
        class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
        role="alert"
      >
        <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
        <span>{{ formError }}</span>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label class="label" for="enq-name">Full name <span class="text-danger">*</span></label>
          <input id="enq-name" v-model="form.full_name" type="text" class="input" :class="errors.full_name ? 'input-invalid' : ''" autocomplete="name" placeholder="e.g. Adaeze Okafor" />
          <p v-if="errors.full_name" class="field-error">{{ errors.full_name }}</p>
        </div>
        <div>
          <label class="label" for="enq-email">Email address <span class="text-danger">*</span></label>
          <input id="enq-email" v-model="form.email" type="email" class="input" :class="errors.email ? 'input-invalid' : ''" autocomplete="email" placeholder="you@example.com" />
          <p v-if="errors.email" class="field-error">{{ errors.email }}</p>
        </div>
      </div>

      <div>
        <label class="label" for="enq-phone">Phone / WhatsApp <span class="font-normal text-slate-400">(optional)</span></label>
        <input id="enq-phone" v-model="form.phone" type="tel" class="input" :class="errors.phone ? 'input-invalid' : ''" autocomplete="tel" placeholder="0803 123 4567" />
        <p v-if="errors.phone" class="field-error">{{ errors.phone }}</p>
      </div>

      <div v-if="ctx.type === 'product' && ctx.product_name || ctx.type === 'service' && ctx.service_name" class="rounded-xl bg-surface px-3.5 py-2.5 text-[13px] text-slate-600 ring-1 ring-line">
        Regarding: <span class="font-semibold text-ink">{{ ctx.product_name || ctx.service_name }}</span>
      </div>

      <div>
        <label class="label" for="enq-message">Message <span class="text-danger">*</span></label>
        <textarea id="enq-message" v-model="form.message" class="textarea" :class="errors.message ? 'input-invalid' : ''" rows="4" placeholder="How can we help?" />
        <p v-if="errors.message" class="field-error">{{ errors.message }}</p>
      </div>

      <div class="hidden" aria-hidden="true">
        <label for="enq-website">Website</label>
        <input id="enq-website" v-model="form.website" type="text" tabindex="-1" autocomplete="off" />
      </div>

      <div class="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        <button type="button" class="btn btn-outline" :disabled="busy" @click="close">Cancel</button>
        <button type="submit" class="btn btn-primary" :disabled="busy">
          <DynamicIcon v-if="busy" name="LoaderCircle" :size="16" class="animate-spin" />
          <DynamicIcon v-else name="Send" :size="16" />
          {{ busy ? 'Sending…' : 'Send message' }}
        </button>
      </div>
    </form>
  </AppModal>
</template>
