<script setup lang="ts">
import { ROLE_LABELS, type AdminRole } from '~~/shared/types'

const route = useRoute()
const auth = useAdminAuth()
const sidebarOpen = useState<boolean>('admin-sidebar-open', () => false)

const section = computed(() => adminSectionForPath(route.path))
const roleLabel = computed(() => ROLE_LABELS[(auth.user.value?.role as AdminRole) || 'super_admin'] || 'Administrator')

const menuOpen = ref(false)
const passwordOpen = ref(false)
const menuRoot = ref<HTMLElement | null>(null)

function onDocClick(e: MouseEvent) {
  if (menuRoot.value && !menuRoot.value.contains(e.target as Node)) menuOpen.value = false
}
function onKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape') menuOpen.value = false
}

onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKeydown)
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKeydown)
})

function openPassword() {
  menuOpen.value = false
  passwordOpen.value = true
}

async function signOut() {
  menuOpen.value = false
  await auth.logout()
  await navigateTo('/admin/login')
}

watch(
  () => route.fullPath,
  () => {
    menuOpen.value = false
  }
)
</script>

<template>
  <header class="no-print sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
    <button
      type="button"
      class="btn-icon -ml-1.5 lg:hidden"
      aria-label="Open navigation"
      @click="sidebarOpen = true"
    >
      <DynamicIcon name="Menu" :size="20" />
    </button>

    <div class="min-w-0 flex-1">
      <div class="flex items-center gap-1.5 text-[12px] text-slate-400">
        <NuxtLink to="/admin" class="transition-colors hover:text-brand">Admin</NuxtLink>
        <template v-if="section.parent">
          <DynamicIcon name="ChevronRight" :size="12" />
          <NuxtLink :to="section.parent.to" class="transition-colors hover:text-brand">{{ section.parent.label }}</NuxtLink>
        </template>
      </div>
      <h1 class="truncate text-[15px] leading-tight font-semibold tracking-[-0.02em] text-ink">{{ section.title }}</h1>
    </div>

    <a
      href="/"
      target="_blank"
      rel="noopener"
      class="btn btn-ghost btn-sm hidden sm:inline-flex"
      title="Open the storefront in a new tab"
    >
      <DynamicIcon name="Store" :size="15" />
      <span class="hidden md:inline">View storefront</span>
      <DynamicIcon name="ArrowUpRight" :size="13" class="text-slate-400" />
    </a>

    <!-- User menu -->
    <div ref="menuRoot" class="relative">
      <button
        type="button"
        class="flex items-center gap-2.5 rounded-xl py-1.5 pr-2 pl-1.5 transition hover:bg-slate-100"
        :aria-expanded="menuOpen"
        aria-haspopup="menu"
        @click="menuOpen = !menuOpen"
      >
        <span class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-brand to-accent text-[11px] font-bold text-white">
          {{ initialsOf(auth.user.value?.name) }}
        </span>
        <span class="hidden text-left leading-tight md:block">
          <span class="block max-w-[140px] truncate text-[13px] font-semibold text-ink">{{ auth.user.value?.name }}</span>
          <span class="block text-[11px] text-slate-500">{{ roleLabel }}</span>
        </span>
        <DynamicIcon name="ChevronDown" :size="15" class="text-slate-400" />
      </button>

      <Transition name="drop">
        <div
          v-if="menuOpen"
          class="absolute right-0 mt-2 w-64 origin-top-right overflow-hidden rounded-2xl border border-line bg-white shadow-pop"
          role="menu"
        >
          <div class="border-b border-line px-4 py-3">
            <p class="truncate text-sm font-semibold text-ink">{{ auth.user.value?.name }}</p>
            <p class="truncate text-xs text-muted">{{ auth.user.value?.email }}</p>
            <span class="badge badge-blue mt-2">{{ roleLabel }}</span>
          </div>
          <div class="p-1.5">
            <button
              type="button"
              class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-slate-700 transition hover:bg-slate-100 hover:text-ink"
              role="menuitem"
              @click="openPassword"
            >
              <DynamicIcon name="KeyRound" :size="16" class="text-slate-400" /> Change password
            </button>
            <a
              href="/"
              target="_blank"
              rel="noopener"
              class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-slate-700 transition hover:bg-slate-100 hover:text-ink"
              role="menuitem"
            >
              <DynamicIcon name="Store" :size="16" class="text-slate-400" /> View storefront
            </a>
          </div>
          <div class="border-t border-line p-1.5">
            <button
              type="button"
              class="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-red-600 transition hover:bg-red-50"
              role="menuitem"
              @click="signOut"
            >
              <DynamicIcon name="LogOut" :size="16" /> Sign out
            </button>
          </div>
        </div>
      </Transition>
    </div>

    <AdminPasswordModal v-model="passwordOpen" />
  </header>
</template>
