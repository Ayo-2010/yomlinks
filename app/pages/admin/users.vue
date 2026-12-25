<script setup lang="ts">
import {
  ROLE_DESCRIPTIONS,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  type AdminRole,
  type AdminUser
} from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'users:manage' })
useHead({ title: 'Admin users — Yomlinks Admin' })

const toast = useToast()
const auth = useAdminAuth()

const { data, status, refresh, error } = await useAsyncData('admin-users', () =>
  adminFetch<{ users: AdminUser[] }>('/api/admin/users')
)

const users = computed<AdminUser[]>(() => data.value?.users ?? [])
const loading = computed(() => status.value === 'pending')
const meId = computed(() => auth.user.value?.id ?? '')

/* ---------- Summary ---------- */
const summary = computed(() => ({
  total: users.value.length,
  active: users.value.filter((u) => u.is_active).length,
  inactive: users.value.filter((u) => !u.is_active).length,
  supers: users.value.filter((u) => u.role === 'super_admin' && u.is_active).length
}))

/* ---------- Search (client-side) ---------- */
const term = ref('')
const filtered = computed(() => {
  const t = term.value.trim().toLowerCase()
  if (!t) return users.value
  return users.value.filter((u) => u.name.toLowerCase().includes(t) || u.email.toLowerCase().includes(t) || ROLE_LABELS[u.role].toLowerCase().includes(t))
})

function clearSearch() {
  term.value = ''
}

/* ---------- Presentation helpers ---------- */
const ROLE_ORDER: AdminRole[] = ['super_admin', 'product_manager', 'service_manager', 'customer_support']

function roleBadge(role: AdminRole): string {
  switch (role) {
    case 'super_admin':
      return 'badge-violet'
    case 'product_manager':
      return 'badge-blue'
    case 'service_manager':
      return 'badge-cyan'
    case 'customer_support':
      return 'badge-amber'
    default:
      return 'badge-slate'
  }
}

const PERMISSION_LABELS: Record<string, string> = {
  'dashboard:view': 'Dashboard',
  'products:manage': 'Products',
  'categories:manage': 'Categories',
  'brands:manage': 'Brands',
  'inventory:manage': 'Inventory',
  'services:manage': 'Services',
  'repairs:manage': 'Repairs',
  'enquiries:manage': 'Enquiries',
  'orders:manage': 'Orders',
  'customers:view': 'Customers',
  'testimonials:manage': 'Testimonials',
  'promotions:manage': 'Promotions',
  'content:manage': 'Website content',
  'settings:manage': 'Settings',
  'users:manage': 'Admin users',
  'media:upload': 'Media uploads'
}

const roles = computed(() =>
  ROLE_ORDER.map((r) => {
    const perms = ROLE_PERMISSIONS[r] as readonly string[]
    const all = perms.includes('*')
    const chips = all
      ? []
      : perms.filter((p) => p !== 'dashboard:view' && p !== 'media:upload').map((p) => PERMISSION_LABELS[p] || p)
    return { value: r, label: ROLE_LABELS[r], description: ROLE_DESCRIPTIONS[r], all, chips }
  })
)

/* ---------- Add / edit modal ---------- */
const modalOpen = ref(false)
const editing = ref<AdminUser | null>(null)
const saving = ref(false)
const formError = ref('')
const errors = ref<Record<string, string>>({})
const showPassword = ref(false)

const form = reactive({
  name: '',
  email: '',
  role: 'customer_support' as AdminRole,
  is_active: true,
  password: ''
})

const editingSelf = computed(() => !!editing.value && editing.value.id === meId.value)

function resetForm() {
  form.name = ''
  form.email = ''
  form.role = 'customer_support'
  form.is_active = true
  form.password = ''
  formError.value = ''
  errors.value = {}
  showPassword.value = false
}

function openCreate() {
  editing.value = null
  resetForm()
  modalOpen.value = true
}

function openEdit(u: AdminUser) {
  editing.value = u
  resetForm()
  form.name = u.name
  form.email = u.email
  form.role = u.role
  form.is_active = u.is_active
  modalOpen.value = true
}

const pwRules = computed(() => {
  const pw = form.password || ''
  return [
    { key: 'length', label: 'At least 8 characters', ok: pw.length >= 8 },
    { key: 'letter', label: 'Contains a letter', ok: /[A-Za-z]/.test(pw) },
    { key: 'number', label: 'Contains a number', ok: /[0-9]/.test(pw) }
  ]
})
const passwordRequired = computed(() => !editing.value)

function passwordIssuesClient(pw: string): string[] {
  const issues: string[] = []
  if (pw.length < 8) issues.push('at least 8 characters')
  if (!/[A-Za-z]/.test(pw)) issues.push('a letter')
  if (!/[0-9]/.test(pw)) issues.push('a number')
  return issues
}

async function save() {
  if (saving.value) return
  formError.value = ''
  const fields: Record<string, string> = {}
  const name = form.name.trim()
  const email = form.email.trim().toLowerCase()
  const target = editing.value

  if (name.length < 2) fields.name = "Enter the administrator's full name."
  if (!target && !looksLikeEmail(email)) fields.email = 'Enter a valid email address.'
  if (!(form.role in ROLE_LABELS)) fields.role = 'Choose a valid role.'
  if (target && target.id === meId.value) {
    if (!form.is_active) fields.role = 'You cannot deactivate your own account.'
    else if (form.role !== target.role) fields.role = 'You cannot change the role of your own account.'
  }

  const pw = form.password || ''
  if (passwordRequired.value || pw) {
    const issues = passwordIssuesClient(pw)
    if (issues.length) fields.password = `Password must contain ${issues.join(', ')}.`
  }

  if (Object.keys(fields).length) {
    errors.value = fields
    return
  }
  errors.value = {}
  saving.value = true
  try {
    if (target) {
      const body: Record<string, unknown> = { name, role: form.role, is_active: form.is_active }
      if (pw) body.password = pw
      const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/users/${target.id}`, { method: 'PUT', body })
      toast.success('Administrator updated', res.message || 'The account was updated.')
      if (target.id === meId.value) await auth.fetchMe(true)
    } else {
      const res = await adminFetch<{ ok: boolean; id: string; message: string }>('/api/admin/users', {
        method: 'POST',
        body: { name, email, role: form.role, password: pw }
      })
      toast.success('Administrator added', res.message || 'They can now sign in to the admin portal.')
    }
    modalOpen.value = false
    await refresh()
  } catch (err) {
    const e = apiError(err)
    errors.value = e.fields || {}
    formError.value = e.message
  } finally {
    saving.value = false
  }
}

/* ---------- Activate / deactivate quick toggle ---------- */
const busy = ref('')

async function toggleActive(u: AdminUser) {
  if (busy.value || u.id === meId.value) return
  busy.value = u.id
  try {
    const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/users/${u.id}`, {
      method: 'PUT',
      body: { name: u.name, role: u.role, is_active: !u.is_active }
    })
    toast.success(u.is_active ? 'Account deactivated' : 'Account activated', res.message || 'Saved.')
    await refresh()
  } catch (err) {
    toast.error('Could not update account', apiError(err).message)
  } finally {
    busy.value = ''
  }
}

/* ---------- Delete ---------- */
const confirmState = reactive({
  open: false,
  loading: false,
  target: null as AdminUser | null
})

function askDelete(u: AdminUser) {
  if (u.id === meId.value) return
  confirmState.target = u
  confirmState.open = true
}

const deleteMessage = computed(() => {
  const u = confirmState.target
  if (!u) return ''
  const base = `${u.name} (${u.email}) will lose access to the admin portal immediately and any active sessions will be signed out. This cannot be undone.`
  if (u.role === 'super_admin') {
    return `${base} They are a Super Admin, so deleting them permanently removes their access to settings and admin accounts.`
  }
  return base
})

async function runDelete() {
  const u = confirmState.target
  if (!u) return
  confirmState.loading = true
  try {
    const res = await adminFetch<{ ok: boolean; message: string }>(`/api/admin/users/${u.id}`, { method: 'DELETE' })
    toast.success('Administrator deleted', res.message || 'The account was removed.')
    await refresh()
  } catch (err) {
    toast.error('Administrator not deleted', apiError(err).message)
  } finally {
    confirmState.open = false
    confirmState.loading = false
    confirmState.target = null
  }
}

const ROLE_ICON: Record<AdminRole, string> = {
  super_admin: 'ShieldCheck',
  product_manager: 'Package',
  service_manager: 'Wrench',
  customer_support: 'Headset'
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="System"
      title="Admin users"
      description="Who can sign in to the admin portal and what they can manage. Permissions are enforced on the server for every action."
    >
      <template #actions>
        <button type="button" class="btn btn-outline btn-sm" :disabled="loading" @click="refresh()">
          <DynamicIcon name="RefreshCw" :size="15" :class="loading ? 'animate-spin' : ''" /> Refresh
        </button>
        <button type="button" class="btn btn-primary btn-sm" @click="openCreate">
          <DynamicIcon name="UserPlus" :size="15" /> Add administrator
        </button>
      </template>
    </AdminPageHeader>

    <!-- Summary -->
    <div class="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      <div class="admin-card px-4 py-3.5">
        <p class="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Administrators</p>
        <p class="mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink">{{ summary.total }}</p>
        <p class="mt-0.5 text-xs text-muted">total accounts</p>
      </div>
      <div class="admin-card px-4 py-3.5">
        <p class="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          <span class="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Active
        </p>
        <p class="mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink">{{ summary.active }}</p>
        <p class="mt-0.5 text-xs text-muted">can sign in right now</p>
      </div>
      <div class="admin-card px-4 py-3.5">
        <p class="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          <span class="h-1.5 w-1.5 rounded-full bg-slate-400" /> Deactivated
        </p>
        <p class="mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink">{{ summary.inactive }}</p>
        <p class="mt-0.5 text-xs text-muted">access suspended</p>
      </div>
      <div class="admin-card px-4 py-3.5">
        <p class="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
          <span class="h-1.5 w-1.5 rounded-full bg-violet-500" /> Active super admins
        </p>
        <p class="mt-1 text-2xl font-semibold tracking-[-0.02em] text-ink">{{ summary.supers }}</p>
        <p class="mt-0.5 text-xs text-muted">at least one is always required</p>
      </div>
    </div>

    <!-- Search -->
    <div v-if="users.length" class="admin-card mb-4 flex flex-wrap items-center justify-between gap-3 p-4">
      <div class="relative w-full sm:max-w-md">
        <span class="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"><DynamicIcon name="Search" :size="16" /></span>
        <input v-model="term" type="search" class="input pl-10" placeholder="Search by name, email or role…" aria-label="Search administrators" />
      </div>
      <div class="flex items-center gap-2">
        <p class="text-xs text-muted">
          <span class="font-semibold text-slate-700">{{ filtered.length }}</span> of {{ users.length }} account{{ users.length === 1 ? '' : 's' }}
        </p>
        <button v-if="term" type="button" class="btn btn-ghost btn-sm" @click="clearSearch"><DynamicIcon name="X" :size="14" /> Clear</button>
      </div>
    </div>

    <!-- Error -->
    <div v-if="error && !data" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600"><DynamicIcon name="AlertCircle" :size="24" /></span>
      <h3 class="mt-4 text-lg font-semibold text-ink">We couldn't load the administrator accounts</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">{{ apiError(error).message }}</p>
      <button type="button" class="btn btn-primary mt-5" @click="refresh()"><DynamicIcon name="RefreshCw" :size="16" /> Try again</button>
    </div>

    <template v-else>
      <!-- Table -->
      <div class="admin-card mb-5 overflow-hidden">
        <div class="relative overflow-x-auto">
          <div v-if="loading" class="absolute inset-x-0 top-0 z-10 h-0.5 overflow-hidden bg-blue-100"><div class="h-full w-1/3 animate-pulse rounded-full bg-brand" /></div>
          <table class="w-full min-w-[860px]">
            <thead class="border-b border-line bg-surface">
              <tr>
                <th class="admin-th">Administrator</th>
                <th class="admin-th">Role</th>
                <th class="admin-th">Status</th>
                <th class="admin-th">Last sign-in</th>
                <th class="admin-th">Added</th>
                <th class="admin-th text-right">Actions</th>
              </tr>
            </thead>
            <tbody v-if="filtered.length" class="divide-y divide-line" :class="loading ? 'opacity-60' : ''">
              <tr v-for="u in filtered" :key="u.id" class="align-middle transition hover:bg-slate-50/70" :class="u.is_active ? '' : 'bg-slate-50/40'">
                <td class="admin-td">
                  <div class="flex items-center gap-3">
                    <span
                      class="grid h-10 w-10 shrink-0 place-items-center rounded-full text-xs font-semibold"
                      :class="u.is_active ? 'bg-night text-white' : 'bg-slate-200 text-slate-500'"
                    >
                      {{ initialsOf(u.name) }}
                    </span>
                    <div class="min-w-0">
                      <p class="flex flex-wrap items-center gap-1.5 font-semibold text-ink">
                        <span class="max-w-[220px] truncate">{{ u.name }}</span>
                        <span v-if="u.id === meId" class="badge badge-blue !px-1.5 !py-0 !text-[10px]">You</span>
                      </p>
                      <p class="max-w-[260px] truncate text-xs text-slate-500">{{ u.email }}</p>
                    </div>
                  </div>
                </td>
                <td class="admin-td">
                  <span class="badge" :class="roleBadge(u.role)"><DynamicIcon :name="ROLE_ICON[u.role]" :size="11" /> {{ ROLE_LABELS[u.role] || u.role }}</span>
                  <p class="mt-1 max-w-[220px] text-[11px] leading-relaxed text-slate-400">{{ ROLE_DESCRIPTIONS[u.role] }}</p>
                </td>
                <td class="admin-td">
                  <span class="badge" :class="u.is_active ? 'badge-green' : 'badge-slate'">
                    <DynamicIcon :name="u.is_active ? 'CircleCheck' : 'Ban'" :size="11" /> {{ u.is_active ? 'Active' : 'Deactivated' }}
                  </span>
                </td>
                <td class="admin-td whitespace-nowrap">
                  <template v-if="u.last_login_at">
                    <span class="text-[13px] text-slate-700">{{ timeAgo(u.last_login_at) }}</span>
                    <span class="mt-0.5 block text-[11px] text-slate-400">{{ formatDateTime(u.last_login_at) }}</span>
                  </template>
                  <span v-else class="text-[13px] text-slate-400">Never signed in</span>
                </td>
                <td class="admin-td text-[13px] whitespace-nowrap text-slate-500">{{ formatDate(u.created_at) }}</td>
                <td class="admin-td">
                  <div class="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      class="btn-icon h-8 w-8 rounded-lg"
                      :class="u.is_active ? 'hover:bg-amber-50 hover:text-amber-700' : 'hover:bg-emerald-50 hover:text-emerald-700'"
                      :disabled="u.id === meId || busy === u.id"
                      :title="u.id === meId ? 'You cannot deactivate your own account' : u.is_active ? 'Deactivate account' : 'Activate account'"
                      :aria-label="u.is_active ? `Deactivate ${u.name}` : `Activate ${u.name}`"
                      @click="toggleActive(u)"
                    >
                      <DynamicIcon :name="busy === u.id ? 'LoaderCircle' : u.is_active ? 'Ban' : 'CircleCheck'" :size="15" :class="busy === u.id ? 'animate-spin' : ''" />
                    </button>
                    <button type="button" class="btn btn-outline btn-sm" @click="openEdit(u)">
                      <DynamicIcon name="Pencil" :size="13" /> Edit
                    </button>
                    <button
                      v-if="u.id !== meId"
                      type="button"
                      class="btn-icon h-8 w-8 rounded-lg hover:bg-red-50 hover:text-red-600"
                      title="Delete account"
                      :aria-label="`Delete ${u.name}`"
                      @click="askDelete(u)"
                    >
                      <DynamicIcon name="Trash2" :size="15" />
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>

          <!-- Empty -->
          <div v-if="!loading && !users.length" class="flex flex-col items-center px-6 py-14 text-center">
            <span class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400"><DynamicIcon name="Users" :size="24" /></span>
            <h3 class="mt-4 text-base font-semibold text-ink">No administrator accounts yet</h3>
            <p class="mt-1.5 max-w-sm text-sm text-muted">Add an administrator to give someone access to the admin portal.</p>
            <button type="button" class="btn btn-primary mt-5" @click="openCreate"><DynamicIcon name="UserPlus" :size="16" /> Add administrator</button>
          </div>
          <div v-else-if="!loading && !filtered.length" class="flex flex-col items-center px-6 py-14 text-center">
            <span class="grid h-12 w-12 place-items-center rounded-2xl bg-slate-100 text-slate-400"><DynamicIcon name="Search" :size="24" /></span>
            <h3 class="mt-4 text-base font-semibold text-ink">No administrators match “{{ term }}”</h3>
            <p class="mt-1.5 max-w-sm text-sm text-muted">Try part of a name, email address or role name.</p>
            <button type="button" class="btn btn-outline mt-5" @click="clearSearch"><DynamicIcon name="RotateCcw" :size="15" /> Clear search</button>
          </div>
        </div>
      </div>

      <!-- Roles & access -->
      <section class="admin-card p-5 sm:p-6">
        <div class="mb-4 flex items-start gap-3">
          <span class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"><DynamicIcon name="ShieldCheck" :size="17" /></span>
          <div>
            <h3 class="text-base font-semibold text-ink">Roles &amp; access</h3>
            <p class="mt-0.5 text-[13px] text-muted">Each role only sees the modules and actions they need. Assign the smallest role that lets someone do their job.</p>
          </div>
        </div>
        <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div v-for="r in roles" :key="r.value" class="rounded-xl border border-line bg-surface/60 p-4">
            <div class="flex items-center gap-2">
              <span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-brand ring-1 ring-line"><DynamicIcon :name="ROLE_ICON[r.value]" :size="16" /></span>
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold text-ink">{{ r.label }}</p>
                <p class="truncate font-mono text-[10px] text-slate-400">{{ r.value }}</p>
              </div>
            </div>
            <p class="mt-3 text-xs leading-relaxed text-slate-600">{{ r.description }}</p>
            <div class="mt-3 flex flex-wrap gap-1.5">
              <template v-if="r.all">
                <span class="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">Every module</span>
                <span class="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">Settings</span>
                <span class="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">Admin users</span>
              </template>
              <template v-else>
                <span v-for="c in r.chips" :key="c" class="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-line">{{ c }}</span>
              </template>
            </div>
          </div>
        </div>
        <p class="mt-4 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
          <DynamicIcon name="Lock" :size="14" class="mt-0.5 shrink-0 text-slate-400" />
          Deactivating an account or resetting a password signs that administrator out everywhere (resetting your own password keeps your current session). You can never deactivate, demote or delete your own account, and the last active Super Admin is always protected.
        </p>
      </section>
    </template>

    <!-- Add / edit modal -->
    <AppModal
      v-model="modalOpen"
      :title="editing ? `Edit ${editing.name}` : 'Add administrator'"
      :description="editing ? 'Update this administrator’s details, role or access. Leave the password blank to keep it unchanged.' : 'Create an account so a team member can sign in to the admin portal.'"
      size="lg"
      :persistent="saving"
    >
      <form id="user-form" class="space-y-4" novalidate @submit.prevent="save">
        <div v-if="formError" class="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700" role="alert">
          <DynamicIcon name="AlertCircle" :size="17" class="mt-0.5 shrink-0" />
          <span>{{ formError }}</span>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label class="label" for="user-name">Full name <span class="text-danger">*</span></label>
            <input
              id="user-name"
              v-model="form.name"
              type="text"
              class="input"
              :class="errors.name ? 'input-invalid' : ''"
              maxlength="100"
              placeholder="e.g. Adaeze Okafor"
              autocomplete="off"
            />
            <p v-if="errors.name" class="field-error">{{ errors.name }}</p>
          </div>
          <div>
            <label class="label" for="user-email">Email address <span v-if="!editing" class="text-danger">*</span></label>
            <input
              v-if="!editing"
              id="user-email"
              v-model="form.email"
              type="email"
              class="input"
              :class="errors.email ? 'input-invalid' : ''"
              maxlength="254"
              placeholder="name@yourdomain.com"
              autocomplete="off"
            />
            <input v-else id="user-email" :value="form.email" type="email" class="input bg-slate-50 text-slate-500" disabled />
            <p v-if="errors.email" class="field-error">{{ errors.email }}</p>
            <p v-else-if="editing" class="mt-1.5 text-xs text-muted">Email addresses can't be changed. Create a new account if it was entered incorrectly.</p>
            <p v-else class="mt-1.5 text-xs text-muted">Used to sign in at <span class="font-mono">/admin/login</span>.</p>
          </div>
        </div>

        <div>
          <label class="label" for="user-role">Role <span class="text-danger">*</span></label>
          <select
            id="user-role"
            v-model="form.role"
            class="select"
            :class="[errors.role ? 'input-invalid' : '', editingSelf ? 'bg-slate-50 text-slate-500' : '']"
            :disabled="editingSelf"
          >
            <option v-for="r in roles" :key="r.value" :value="r.value">{{ r.label }}</option>
          </select>
          <p v-if="errors.role" class="field-error">{{ errors.role }}</p>
          <div class="mt-2 rounded-xl border border-line bg-surface px-3.5 py-3">
            <p class="text-[13px] leading-relaxed text-slate-700">{{ ROLE_DESCRIPTIONS[form.role] }}</p>
            <div class="mt-2 flex flex-wrap gap-1.5">
              <template v-if="form.role === 'super_admin'">
                <span class="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">Every module</span>
                <span class="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">Settings</span>
                <span class="rounded-full bg-violet-50 px-2 py-0.5 text-[11px] font-medium text-violet-700">Admin users</span>
              </template>
              <template v-else>
                <span
                  v-for="c in (roles.find((r) => r.value === form.role)?.chips ?? [])"
                  :key="c"
                  class="rounded-full bg-white px-2 py-0.5 text-[11px] font-medium text-slate-600 ring-1 ring-line"
                >{{ c }}</span>
              </template>
            </div>
          </div>
          <p v-if="editingSelf" class="mt-1.5 flex items-start gap-1.5 text-xs text-slate-500">
            <DynamicIcon name="Lock" :size="13" class="mt-0.5 shrink-0" /> You can't change the role of your own account. Ask another Super Admin if it needs to change.
          </p>
        </div>

        <!-- Active state (edit only) -->
        <div v-if="editing" class="rounded-xl border border-line bg-slate-50/60 p-3.5">
          <AdminSwitch
            v-model="form.is_active"
            label="Account active"
            :description="editingSelf ? 'You cannot deactivate your own account while signed in.' : 'Deactivated administrators are signed out immediately and cannot sign in until reactivated. Their records are kept.'"
            :disabled="editingSelf"
          />
          <p v-if="errors.is_active" class="field-error">{{ errors.is_active }}</p>
        </div>

        <!-- Password -->
        <div>
          <label class="label" for="user-password">
            {{ editing ? 'Reset password' : 'Password' }}
            <span v-if="editing" class="font-normal text-slate-400">(optional — leave blank to keep the current password)</span>
            <span v-else class="text-danger">*</span>
          </label>
          <div class="relative">
            <input
              id="user-password"
              v-model="form.password"
              :type="showPassword ? 'text' : 'password'"
              class="input pr-11"
              :class="errors.password ? 'input-invalid' : ''"
              maxlength="128"
              :placeholder="editing ? 'Enter a new password to reset it' : 'Create a strong password'"
              autocomplete="new-password"
              spellcheck="false"
            />
            <button
              type="button"
              class="btn-icon absolute top-1/2 right-1.5 h-8 w-8 -translate-y-1/2 rounded-lg text-slate-400 hover:text-ink"
              :aria-label="showPassword ? 'Hide password' : 'Show password'"
              :aria-pressed="showPassword"
              @click="showPassword = !showPassword"
            >
              <DynamicIcon :name="showPassword ? 'EyeOff' : 'Eye'" :size="16" />
            </button>
          </div>
          <p v-if="errors.password" class="field-error">{{ errors.password }}</p>

          <div v-if="passwordRequired || form.password" class="mt-2 flex flex-wrap gap-x-4 gap-y-1.5">
            <span
              v-for="rule in pwRules"
              :key="rule.key"
              class="inline-flex items-center gap-1.5 text-xs font-medium"
              :class="rule.ok ? 'text-emerald-700' : 'text-slate-500'"
            >
              <DynamicIcon :name="rule.ok ? 'CircleCheck' : 'CircleX'" :size="14" :class="rule.ok ? 'text-emerald-600' : 'text-slate-300'" />
              {{ rule.label }}
            </span>
          </div>

          <p class="mt-2 flex items-start gap-1.5 text-xs leading-relaxed text-muted">
            <DynamicIcon name="Info" :size="13" class="mt-0.5 shrink-0" />
            <span v-if="editing">Setting a new password signs this administrator out of all other sessions. Share the new password with them securely — it is never shown again.</span>
            <span v-else>Share this password with the administrator through a secure channel. They can change it later from the account menu in the admin top bar.</span>
          </p>
        </div>
      </form>

      <template #footer>
        <button type="button" class="btn btn-outline" :disabled="saving" @click="modalOpen = false">Cancel</button>
        <button type="submit" form="user-form" class="btn btn-primary" :disabled="saving">
          <DynamicIcon :name="saving ? 'LoaderCircle' : editing ? 'Save' : 'UserPlus'" :size="16" :class="saving ? 'animate-spin' : ''" />
          {{ saving ? 'Saving…' : editing ? 'Save changes' : 'Create administrator' }}
        </button>
      </template>
    </AppModal>

    <ConfirmDialog
      v-model="confirmState.open"
      title="Delete this administrator?"
      :message="deleteMessage"
      confirm-label="Delete account"
      :loading="confirmState.loading"
      @confirm="runDelete"
    />
  </div>
</template>
