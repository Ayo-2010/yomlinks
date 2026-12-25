<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useHead({ title: 'Reset password — Yomlinks Admin' })

const route = useRoute()
const toast = useToast()

const token = computed(() => (typeof route.query.token === 'string' ? route.query.token : ''))
const form = reactive({ password: '', confirmPassword: '' })
const show = reactive({ password: false, confirm: false })
const busy = ref(false)
const errors = ref<Record<string, string>>({})
const formError = ref('')
const done = ref(false)
const tokenRejected = ref(false)

async function submit() {
  formError.value = ''
  errors.value = {}
  const fields: Record<string, string> = {}
  if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
    fields.password = 'Password must contain at least 8 characters, a letter and a number.'
  }
  if (form.confirmPassword !== form.password) fields.confirmPassword = 'Passwords do not match.'
  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }
  if (!token.value) {
    tokenRejected.value = true
    return
  }
  busy.value = true
  try {
    await $fetch<{ ok: boolean; message: string }>('/api/auth/reset', {
      method: 'POST',
      body: { token: token.value, password: form.password, confirmPassword: form.confirmPassword }
    })
    done.value = true
    toast.success('Password updated', 'You can now sign in with your new password.')
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields
    if (e.fields.token) tokenRejected.value = true
    formError.value = e.fields.password || e.fields.confirmPassword ? '' : e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div>
    <template v-if="done">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-green-50 text-green-600">
        <DynamicIcon name="CircleCheck" :size="24" />
      </span>
      <h1 class="mt-4 text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">Password updated</h1>
      <p class="mt-2 text-sm leading-relaxed text-muted">
        Your password has been changed and any previous sessions were signed out. Sign in with your new password to continue.
      </p>
      <NuxtLink to="/admin/login" class="btn btn-primary btn-lg mt-6 w-full">
        <DynamicIcon name="Lock" :size="17" /> Go to sign in
      </NuxtLink>
    </template>

    <template v-else-if="!token || tokenRejected">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-600">
        <DynamicIcon name="AlertTriangle" :size="24" />
      </span>
      <h1 class="mt-4 text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">This reset link can't be used</h1>
      <p class="mt-2 text-sm leading-relaxed text-muted">
        {{ formError || 'The link is incomplete, has already been used, or has expired. Reset links are valid for 30 minutes.' }}
      </p>
      <NuxtLink to="/admin/forgot-password" class="btn btn-primary btn-lg mt-6 w-full">
        <DynamicIcon name="Send" :size="17" /> Request a new reset link
      </NuxtLink>
    </template>

    <template v-else>
      <span class="badge badge-blue mb-4">
        <DynamicIcon name="KeyRound" :size="12" /> Choose a new password
      </span>
      <h1 class="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">Reset your password</h1>
      <p class="mt-2 text-sm leading-relaxed text-muted">
        Pick a strong password you do not use anywhere else. You will be signed out of all devices after resetting.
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
          <label class="label" for="reset-password">New password</label>
          <div class="relative">
            <input
              id="reset-password"
              v-model="form.password"
              :type="show.password ? 'text' : 'password'"
              class="input pr-11"
              :class="errors.password ? 'input-invalid' : ''"
              autocomplete="new-password"
              placeholder="At least 8 characters"
            />
            <button
              type="button"
              class="absolute top-1/2 right-2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-ink"
              :aria-label="show.password ? 'Hide password' : 'Show password'"
              :aria-pressed="show.password"
              @click="show.password = !show.password"
            >
              <DynamicIcon :name="show.password ? 'EyeOff' : 'Eye'" :size="17" />
            </button>
          </div>
          <p v-if="errors.password" class="field-error">{{ errors.password }}</p>
          <p v-else class="mt-1.5 text-xs text-muted">At least 8 characters, including a letter and a number.</p>
        </div>

        <div>
          <label class="label" for="reset-confirm">Confirm new password</label>
          <div class="relative">
            <input
              id="reset-confirm"
              v-model="form.confirmPassword"
              :type="show.confirm ? 'text' : 'password'"
              class="input pr-11"
              :class="errors.confirmPassword ? 'input-invalid' : ''"
              autocomplete="new-password"
              placeholder="Re-enter your new password"
            />
            <button
              type="button"
              class="absolute top-1/2 right-2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-ink"
              :aria-label="show.confirm ? 'Hide password' : 'Show password'"
              :aria-pressed="show.confirm"
              @click="show.confirm = !show.confirm"
            >
              <DynamicIcon :name="show.confirm ? 'EyeOff' : 'Eye'" :size="17" />
            </button>
          </div>
          <p v-if="errors.confirmPassword" class="field-error">{{ errors.confirmPassword }}</p>
        </div>

        <button type="submit" class="btn btn-primary btn-lg w-full" :disabled="busy">
          <DynamicIcon v-if="busy" name="LoaderCircle" :size="18" class="animate-spin" />
          <DynamicIcon v-else name="Save" :size="17" />
          {{ busy ? 'Updating password…' : 'Update password' }}
        </button>
      </form>
    </template>

    <div class="mt-6 border-t border-line pt-5">
      <NuxtLink to="/admin/login" class="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-brand">
        <DynamicIcon name="ArrowLeft" :size="15" /> Back to sign in
      </NuxtLink>
    </div>
  </div>
</template>
