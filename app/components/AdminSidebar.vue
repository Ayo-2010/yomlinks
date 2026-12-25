<script setup lang="ts">
import { ROLE_LABELS, type AdminRole } from '~~/shared/types'

const route = useRoute()
const auth = useAdminAuth()
const sidebarOpen = useState<boolean>('admin-sidebar-open', () => false)

const groups = computed(() => {
  const visible = ADMIN_NAV.filter((item) => auth.can(item.permission))
  const map = new Map<string, typeof visible>()
  for (const item of visible) {
    const list = map.get(item.group) ?? []
    list.push(item)
    map.set(item.group, list)
  }
  return Array.from(map.entries()).map(([group, items]) => ({ group, items }))
})

function isActive(to: string): boolean {
  if (to === '/admin') return route.path === '/admin' || route.path === '/admin/'
  return route.path === to || route.path.startsWith(`${to}/`)
}

const roleLabel = computed(() => ROLE_LABELS[(auth.user.value?.role as AdminRole) || 'super_admin'] || 'Administrator')

async function signOut() {
  await auth.logout()
  await navigateTo('/admin/login')
}
</script>

<template>
  <aside
    class="fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-night text-white transition-transform duration-300 ease-[var(--ease-out-soft)] lg:translate-x-0"
    :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    aria-label="Admin navigation"
  >
    <div class="pointer-events-none absolute inset-x-0 top-0 h-56 bg-[radial-gradient(90%_100%_at_10%_0%,rgb(37_99_235/0.35),transparent_65%)]" aria-hidden="true" />

    <!-- Brand -->
    <div class="relative flex h-16 shrink-0 items-center justify-between gap-2 border-b border-white/[0.07] px-4">
      <AppLogo light />
      <button
        type="button"
        class="grid h-9 w-9 place-items-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
        aria-label="Close navigation"
        @click="sidebarOpen = false"
      >
        <DynamicIcon name="X" :size="18" />
      </button>
    </div>

    <!-- Nav -->
    <nav class="relative min-h-0 flex-1 overflow-y-auto px-3 py-4">
      <div v-for="g in groups" :key="g.group" class="mb-5 last:mb-0">
        <p class="px-3 pb-2 text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">{{ g.group }}</p>
        <ul class="space-y-0.5">
          <li v-for="item in g.items" :key="item.to">
            <NuxtLink
              :to="item.to"
              class="group relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors"
              :class="
                isActive(item.to)
                  ? 'bg-white/[0.09] text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/0.06)]'
                  : 'text-slate-400 hover:bg-white/[0.05] hover:text-white'
              "
              :aria-current="isActive(item.to) ? 'page' : undefined"
            >
              <span
                v-if="isActive(item.to)"
                class="absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-brand-bright to-accent"
                aria-hidden="true"
              />
              <DynamicIcon
                :name="item.icon"
                :size="17"
                :class="isActive(item.to) ? 'text-cyan-300' : 'text-slate-500 transition-colors group-hover:text-slate-300'"
              />
              <span>{{ item.label }}</span>
            </NuxtLink>
          </li>
        </ul>
      </div>
    </nav>

    <!-- Account -->
    <div class="relative shrink-0 border-t border-white/[0.07] p-3">
      <div class="flex items-center gap-3 rounded-xl bg-white/[0.04] p-3 ring-1 ring-white/[0.06]">
        <span class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-gradient-to-br from-brand to-accent text-xs font-bold text-white">
          {{ initialsOf(auth.user.value?.name) }}
        </span>
        <div class="min-w-0 flex-1">
          <p class="truncate text-[13px] font-semibold text-white">{{ auth.user.value?.name || 'Administrator' }}</p>
          <p class="truncate text-[11px] text-slate-400">{{ roleLabel }}</p>
        </div>
        <button
          type="button"
          class="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-white/10 hover:text-white"
          :title="`Sign out (${auth.user.value?.email || ''})`"
          aria-label="Sign out"
          @click="signOut"
        >
          <DynamicIcon name="LogOut" :size="16" />
        </button>
      </div>
    </div>
  </aside>
</template>
