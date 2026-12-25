<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useHead({ title: 'Forgot password — Yomlinks Admin' })

const form = reactive({ email: '' })
const busy = ref(false)
const errors = ref<Record<string, string>>({})
const formError = ref('')
const sent = ref(false)
const sentMessage = ref('')

async function submit() {
  formError.value = ''
  errors.value = {}
  const fields: Record<string, string> = {}
  if (!form.email.trim()) fields.email = 'Enter your email address.'
  else if (!looksLikeEmail(form.email)) fields.email = 'Enter a valid email address.'
  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }
  busy.value = true
  try {
    const res = await $fetch<{ ok: boolean; message: string }>('/api/auth/forgot', {
      method: 'POST',
      body: { email: form.email.trim() }
    })
    sentMessage.value = res.message || 'If an account exists for that email address, password reset instructions have been sent.'
    sent.value = true
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields
    formError.value = e.fields.email ? '' : e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div>
    <template v-if="!sent">
      <span class="badge badge-slate mb-4">
        <DynamicIcon name="KeyRound" :size="12" /> Password help
      </span>
      <h1 class="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">Forgot your password?</h1>
      <p class="mt-2 text-sm leading-relaxed text-muted">
        Enter the email address linked to your administrator account and we will send you a secure link to choose a new password.
        The link expires after 30 minutes.
      </p>

      <div
        v-if="formError"
        class="mt-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
        role="alert"
      >
        <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
        <span>{{ formError }}</span>
      </div>

      <form class="mt-6 space-y-4" novalidate @submit.prevent="submit">
        <div>
          <label class="label" for="forgot-email">Email address</label>
          <div class="relative">
            <span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
              <DynamicIcon name="Mail" :size="16" />
            </span>
            <input
              id="forgot-email"
              v-model="form.email"
              type="email"
              class="input pl-10"
              :class="errors.email ? 'input-invalid' : ''"
              placeholder="you@yomlinks.ng"
              autocomplete="username"
              inputmode="email"
              autofocus
            />
          </div>
          <p v-if="errors.email" class="field-error">{{ errors.email }}</p>
        </div>

        <button type="submit" class="btn btn-primary btn-lg w-full" :disabled="busy">
          <DynamicIcon v-if="busy" name="LoaderCircle" :size="18" class="animate-spin" />
          <DynamicIcon v-else name="Send" :size="17" />
          {{ busy ? 'Sending reset link…' : 'Send reset link' }}
        </button>
      </form>
    </template>

    <template v-else>
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-green-50 text-green-600">
        <DynamicIcon name="MailCheck" :size="24" />
      </span>
      <h1 class="mt-4 text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">Check your inbox</h1>
      <p class="mt-2 text-sm leading-relaxed text-muted">{{ sentMessage }}</p>

      <div class="mt-5 rounded-xl border border-line bg-surface px-4 py-3.5 text-sm leading-relaxed text-slate-600">
        <p class="font-semibold text-ink">Didn't receive the email?</p>
        <ul class="mt-2 list-disc space-y-1 pl-5 text-[13px] text-muted">
          <li>Check your spam or promotions folder.</li>
          <li>Make sure you entered the same email used for your admin account.</li>
          <li>If the site is not yet connected to an email service, the reset link is written to the server console log.</li>
        </ul>
        <button type="button" class="mt-3 text-sm font-semibold text-brand hover:underline" @click="sent = false">
          Use a different email address
        </button>
      </div>
    </template>

    <div class="mt-6 border-t border-line pt-5">
      <NuxtLink to="/admin/login" class="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-brand">
        <DynamicIcon name="ArrowLeft" :size="15" /> Back to sign in
      </NuxtLink>
    </div>
  </div>
</template>
