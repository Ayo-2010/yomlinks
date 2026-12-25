<script setup lang="ts">
const props = withDefaults(defineProps<{ defaultSubject?: string }>(), { defaultSubject: '' })

const form = reactive({
  full_name: '',
  email: '',
  phone: '',
  subject: props.defaultSubject,
  message: '',
  website: ''
})
const errors = ref<Record<string, string>>({})
const formError = ref('')
const busy = ref(false)
const done = ref<{ reference: string } | null>(null)

async function submit() {
  formError.value = ''
  errors.value = {}
  const fields: Record<string, string> = {}
  if (form.full_name.trim().length < 2) fields.full_name = 'Enter your full name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) fields.email = 'Enter a valid email address.'
  const digits = form.phone.replace(/\D/g, '')
  if (form.phone.trim() && (digits.length < 10 || digits.length > 15)) fields.phone = 'Enter a valid phone number (e.g. 0803 123 4567).'
  if (form.message.trim().length < 5) fields.message = 'Please enter a short message.'
  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }

  busy.value = true
  try {
    const res = await $fetch<{ ok: boolean; reference: string }>('/api/enquiries', {
      method: 'POST',
      body: {
        type: 'general',
        full_name: form.full_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        subject: form.subject.trim() || 'Website enquiry',
        message: form.message.trim(),
        website: form.website
      }
    })
    done.value = { reference: res.reference }
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields
    formError.value = e.message
  } finally {
    busy.value = false
  }
}

function reset() {
  form.full_name = ''
  form.email = ''
  form.phone = ''
  form.subject = props.defaultSubject
  form.message = ''
  form.website = ''
  errors.value = {}
  formError.value = ''
  done.value = null
}
</script>

<template>
  <div class="card p-6 sm:p-8">
    <!-- Success -->
    <div v-if="done" class="flex flex-col items-center py-8 text-center">
      <span class="grid h-16 w-16 place-items-center rounded-2xl bg-green-50 text-green-600">
        <DynamicIcon name="MailCheck" :size="30" />
      </span>
      <h3 class="mt-5 text-xl font-semibold text-ink">Message received</h3>
      <p class="mt-2 max-w-sm text-sm leading-relaxed text-muted">
        Thank you for reaching out. Our team usually responds within business hours. Quote this reference if you follow up:
      </p>
      <p class="mt-3 rounded-xl bg-surface px-4 py-2 font-mono text-sm font-semibold text-ink ring-1 ring-line">{{ done.reference }}</p>
      <button type="button" class="btn btn-outline mt-6" @click="reset">Send another message</button>
    </div>

    <form v-else class="space-y-5" novalidate @submit.prevent="submit">
      <div
        v-if="formError"
        class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
        role="alert"
      >
        <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
        <span>{{ formError }}</span>
      </div>

      <div class="grid gap-5 sm:grid-cols-2">
        <div>
          <label class="label" for="contact-name">Full name <span class="text-danger">*</span></label>
          <input
            id="contact-name"
            v-model="form.full_name"
            type="text"
            class="input"
            :class="errors.full_name ? 'input-invalid' : ''"
            autocomplete="name"
            placeholder="e.g. Adaeze Okafor"
          />
          <p v-if="errors.full_name" class="field-error">{{ errors.full_name }}</p>
        </div>
        <div>
          <label class="label" for="contact-email">Email address <span class="text-danger">*</span></label>
          <input
            id="contact-email"
            v-model="form.email"
            type="email"
            class="input"
            :class="errors.email ? 'input-invalid' : ''"
            autocomplete="email"
            placeholder="you@example.com"
          />
          <p v-if="errors.email" class="field-error">{{ errors.email }}</p>
        </div>
      </div>

      <div class="grid gap-5 sm:grid-cols-2">
        <div>
          <label class="label" for="contact-phone">Phone / WhatsApp <span class="font-normal text-slate-400">(optional)</span></label>
          <input
            id="contact-phone"
            v-model="form.phone"
            type="tel"
            class="input"
            :class="errors.phone ? 'input-invalid' : ''"
            autocomplete="tel"
            placeholder="0803 123 4567"
          />
          <p v-if="errors.phone" class="field-error">{{ errors.phone }}</p>
        </div>
        <div>
          <label class="label" for="contact-subject">Subject <span class="font-normal text-slate-400">(optional)</span></label>
          <input id="contact-subject" v-model="form.subject" type="text" class="input" placeholder="e.g. Bulk laptop enquiry" />
        </div>
      </div>

      <div>
        <label class="label" for="contact-message">Message <span class="text-danger">*</span></label>
        <textarea
          id="contact-message"
          v-model="form.message"
          class="textarea"
          :class="errors.message ? 'input-invalid' : ''"
          rows="5"
          placeholder="Tell us what you need — the product, service or question you have in mind."
        />
        <p v-if="errors.message" class="field-error">{{ errors.message }}</p>
      </div>

      <div class="hidden" aria-hidden="true">
        <label for="contact-website">Website</label>
        <input id="contact-website" v-model="form.website" type="text" tabindex="-1" autocomplete="off" />
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 pt-1">
        <p class="text-xs text-muted">We only use your details to respond to this enquiry.</p>
        <button type="submit" class="btn btn-primary btn-lg" :disabled="busy">
          <DynamicIcon v-if="busy" name="LoaderCircle" :size="17" class="animate-spin" />
          <DynamicIcon v-else name="Send" :size="17" />
          {{ busy ? 'Sending…' : 'Send message' }}
        </button>
      </div>
    </form>
  </div>
</template>
