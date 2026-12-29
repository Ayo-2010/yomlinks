<script setup lang="ts">
const sidebarOpen = useState<boolean>('admin-sidebar-open', () => false)
const route = useRoute()

// Keep the entire admin portal out of search indexes, including deep links.
useHead({
  meta: [{ name: 'robots', content: 'noindex, nofollow' }]
})

watch(
  () => route.fullPath,
  () => {
    sidebarOpen.value = false
  }
)
</script>

<template>
  <div class="min-h-screen bg-surface text-ink">
    <a
      href="#admin-main"
      class="sr-only z-[200] rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      Skip to content
    </a>

    <AdminSidebar />

    <Transition name="fade">
      <div
        v-if="sidebarOpen"
        class="fixed inset-0 z-40 bg-ink/55 backdrop-blur-[2px] lg:hidden"
        aria-hidden="true"
        @click="sidebarOpen = false"
      />
    </Transition>

    <div class="flex min-h-screen flex-col lg:pl-64">
      <AdminTopbar />
      <main id="admin-main" class="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <slot />
      </main>
      <footer class="no-print flex flex-wrap items-center justify-between gap-2 px-4 pb-6 text-xs text-slate-400 sm:px-6 lg:px-8">
        <span>Yomlinks Admin Portal</span>
        <span>All times shown in your local timezone</span>
      </footer>
    </div>

    <ToastHost />
  </div>
</template>
