<script setup lang="ts">
const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [boolean] }>()
const { success } = useToast()

const form = reactive({ currentPassword: '', newPassword: '', confirmPassword: '' })
const errors = ref<Record<string, string>>({})
const formError = ref('')
const busy = ref(false)
const show = reactive({ current: false, next: false })

const open = computed({
  get: () => props.modelValue,
  set: (v: boolean) => emit('update:modelValue', v)
})

watch(
  () => props.modelValue,
  (v) => {
    if (v) {
      form.currentPassword = ''
      form.newPassword = ''
      form.confirmPassword = ''
      errors.value = {}
      formError.value = ''
    }
  }
)

async function submit() {
  formError.value = ''
  errors.value = {}
  const fields: Record<string, string> = {}
  if (!form.currentPassword) fields.currentPassword = 'Enter your current password.'
  if (form.newPassword.length < 8 || !/[A-Za-z]/.test(form.newPassword) || !/[0-9]/.test(form.newPassword)) {
    fields.newPassword = 'Password must contain at least 8 characters, a letter and a number.'
  }
  if (form.confirmPassword !== form.newPassword) fields.confirmPassword = 'Passwords do not match.'
  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }

  busy.value = true
  try {
    const res = await adminFetch<{ ok: boolean; message: string }>('/api/auth/change-password', {
      method: 'POST',
      body: { currentPassword: form.currentPassword, newPassword: form.newPassword }
    })
    success('Password updated', res.message || 'Use your new password next time you sign in.')
    open.value = false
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
  <AppModal v-model="open" title="Change password" description="Choose a strong password you do not use on other sites." size="sm" :persistent="busy">
    <form id="admin-password-form" class="space-y-4" novalidate @submit.prevent="submit">
      <div v-if="formError" class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
        <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
        <span>{{ formError }}</span>
      </div>

      <div>
        <label class="label" for="pw-current">Current password</label>
        <div class="relative">
          <input
            id="pw-current"
            v-model="form.currentPassword"
            :type="show.current ? 'text' : 'password'"
            class="input pr-11"
            :class="errors.currentPassword ? 'input-invalid' : ''"
            autocomplete="current-password"
          />
          <button
            type="button"
            class="absolute top-1/2 right-2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-ink"
            :aria-label="show.current ? 'Hide password' : 'Show password'"
            @click="show.current = !show.current"
          >
            <DynamicIcon :name="show.current ? 'EyeOff' : 'Eye'" :size="16" />
          </button>
        </div>
        <p v-if="errors.currentPassword" class="field-error">{{ errors.currentPassword }}</p>
      </div>

      <div>
        <label class="label" for="pw-new">New password</label>
        <div class="relative">
          <input
            id="pw-new"
            v-model="form.newPassword"
            :type="show.next ? 'text' : 'password'"
            class="input pr-11"
            :class="errors.newPassword ? 'input-invalid' : ''"
            autocomplete="new-password"
          />
          <button
            type="button"
            class="absolute top-1/2 right-2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-ink"
            :aria-label="show.next ? 'Hide password' : 'Show password'"
            @click="show.next = !show.next"
          >
            <DynamicIcon :name="show.next ? 'EyeOff' : 'Eye'" :size="16" />
          </button>
        </div>
        <p v-if="errors.newPassword" class="field-error">{{ errors.newPassword }}</p>
        <p v-else class="mt-1.5 text-xs text-muted">At least 8 characters, including a letter and a number.</p>
      </div>

      <div>
        <label class="label" for="pw-confirm">Confirm new password</label>
        <input
          id="pw-confirm"
          v-model="form.confirmPassword"
          :type="show.next ? 'text' : 'password'"
          class="input"
          :class="errors.confirmPassword ? 'input-invalid' : ''"
          autocomplete="new-password"
        />
        <p v-if="errors.confirmPassword" class="field-error">{{ errors.confirmPassword }}</p>
      </div>
      <p class="text-xs leading-relaxed text-muted">Changing your password signs you out of other devices and browsers.</p>
    </form>

    <template #footer>
      <button type="button" class="btn btn-outline" :disabled="busy" @click="open = false">Cancel</button>
      <button type="submit" form="admin-password-form" class="btn btn-primary" :disabled="busy">
        <DynamicIcon v-if="busy" name="LoaderCircle" :size="16" class="animate-spin" />
        <DynamicIcon v-else name="Save" :size="16" />
        {{ busy ? 'Saving…' : 'Update password' }}
      </button>
    </template>
  </AppModal>
</template>
