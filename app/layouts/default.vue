<template>
  <div class="flex min-h-screen flex-col bg-white">
    <a
      href="#main-content"
      class="sr-only z-[200] rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
    >
      Skip to main content
    </a>
    <SiteHeader />
    <main id="main-content" class="flex-1">
      <slot />
    </main>
    <SiteFooter />

    <QuickViewModal />
    <EnquiryModal />
    <TestimonialModal />
    <ToastHost />
  </div>
</template>
