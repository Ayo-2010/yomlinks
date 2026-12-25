<script setup lang="ts">
definePageMeta({ layout: 'auth' })
useHead({ title: 'Admin sign in — Yomlinks' })

const auth = useAdminAuth()
const route = useRoute()
const toast = useToast()

const form = reactive({ email: '', password: '' })
const showPassword = ref(false)
const busy = ref(false)
const errors = ref<Record<string, string>>({})
const formError = ref('')

const expired = computed(() => route.query.expired === '1')

async function submit() {
  formError.value = ''
  errors.value = {}
  const fields: Record<string, string> = {}
  if (!form.email.trim()) fields.email = 'Enter your email address.'
  else if (!looksLikeEmail(form.email)) fields.email = 'Enter a valid email address.'
  if (!form.password) fields.password = 'Enter your password.'
  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }

  busy.value = true
  try {
    const user = await auth.login(form.email.trim(), form.password)
    toast.success('Welcome back', `Signed in as ${user.name}.`)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : ''
    const target = redirect.startsWith('/admin') && !redirect.startsWith('/admin/login') ? redirect : '/admin'
    await navigateTo(target)
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields
    formError.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div>
    <span class="badge badge-blue mb-4">
      <DynamicIcon name="Lock" :size="12" /> Staff portal
    </span>
    <h1 class="text-2xl font-semibold tracking-[-0.03em] text-ink sm:text-3xl">Sign in to the admin portal</h1>
    <p class="mt-2 text-sm leading-relaxed text-muted">
      Use the administrator account assigned to you. Forgot your password? You can request a reset link below.
    </p>

    <div
      v-if="expired && !formError"
      class="mt-5 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-sm text-amber-800"
      role="status"
    >
      <DynamicIcon name="Clock" :size="17" class="mt-0.5 shrink-0" />
      <span>Your session ended or expired. Please sign in again to continue.</span>
    </div>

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
        <label class="label" for="login-email">Email address</label>
        <div class="relative">
          <span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
            <DynamicIcon name="Mail" :size="16" />
          </span>
          <input
            id="login-email"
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

      <div>
        <div class="flex items-center justify-between">
          <label class="label" for="login-password">Password</label>
          <NuxtLink to="/admin/forgot-password" class="mb-1.5 text-xs font-semibold text-brand hover:underline">
            Forgot password?
          </NuxtLink>
        </div>
        <div class="relative">
          <span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400">
            <DynamicIcon name="KeyRound" :size="16" />
          </span>
          <input
            id="login-password"
            v-model="form.password"
            :type="showPassword ? 'text' : 'password'"
            class="input pr-11 pl-10"
            :class="errors.password ? 'input-invalid' : ''"
            placeholder="Enter your password"
            autocomplete="current-password"
          />
          <button
            type="button"
            class="absolute top-1/2 right-2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-ink"
            :aria-label="showPassword ? 'Hide password' : 'Show password'"
            :aria-pressed="showPassword"
            @click="showPassword = !showPassword"
          >
            <DynamicIcon :name="showPassword ? 'EyeOff' : 'Eye'" :size="17" />
          </button>
        </div>
        <p v-if="errors.password" class="field-error">{{ errors.password }}</p>
      </div>

      <button type="submit" class="btn btn-primary btn-lg w-full" :disabled="busy">
        <DynamicIcon v-if="busy" name="LoaderCircle" :size="18" class="animate-spin" />
        <DynamicIcon v-else name="Lock" :size="17" />
        {{ busy ? 'Signing in…' : 'Sign in securely' }}
      </button>
    </form>

    <p class="mt-5 flex items-start gap-2 text-xs leading-relaxed text-muted">
      <DynamicIcon name="Info" :size="14" class="mt-0.5 shrink-0" />
      <span>Access is restricted to authorised Yomlinks staff. Sign-in attempts are rate limited and sessions expire automatically.</span>
    </p>

    <div class="mt-6 border-t border-line pt-5">
      <NuxtLink to="/" class="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-brand">
        <DynamicIcon name="ArrowLeft" :size="15" /> Back to the storefront
      </NuxtLink>
    </div>
  </div>
</template>
