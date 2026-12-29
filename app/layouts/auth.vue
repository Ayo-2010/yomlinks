<script setup lang="ts">
// Auth screens (admin login, forgot/reset password) should never be indexed.
useHead({
  meta: [{ name: 'robots', content: 'noindex, nofollow' }]
})
</script>

<template>
  <div class="relative flex min-h-screen items-center justify-center overflow-hidden bg-night px-4 py-10">
    <div class="absolute inset-0 bg-[radial-gradient(80%_90%_at_15%_0%,rgb(37_99_235/0.35),transparent_55%),radial-gradient(70%_80%_at_100%_100%,rgb(6_182_212/0.18),transparent_55%)]" aria-hidden="true" />
    <div class="bg-grid-dark absolute inset-0 [mask-image:radial-gradient(80%_80%_at_50%_40%,black,transparent)]" aria-hidden="true" />

    <div class="relative grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/10 bg-white shadow-pop lg:grid-cols-[1.05fr_1fr]">
      <!-- Brand panel -->
      <aside class="relative hidden flex-col justify-between overflow-hidden bg-ink p-10 text-white lg:flex">
        <div class="absolute inset-0 bg-[radial-gradient(100%_80%_at_100%_0%,rgb(37_99_235/0.5),transparent_60%)]" aria-hidden="true" />
        <div class="bg-grid-dark absolute inset-0 opacity-70" aria-hidden="true" />
        <div class="relative">
          <AppLogo light />
          <h1 class="mt-12 text-3xl leading-[1.12] font-semibold tracking-[-0.03em] text-white">
            Store operations,<br /><span class="text-gradient">in one place.</span>
          </h1>
          <p class="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
            Manage products, inventory, repairs, orders and customer enquiries for the Yomlinks storefront.
          </p>
          <ul class="mt-8 space-y-3 text-sm text-slate-300">
            <li class="flex items-center gap-3">
              <span class="grid h-8 w-8 place-items-center rounded-lg bg-white/5 text-cyan-300 ring-1 ring-white/10"><DynamicIcon name="Package" :size="16" /></span>
              Catalogue, pricing &amp; stock control
            </li>
            <li class="flex items-center gap-3">
              <span class="grid h-8 w-8 place-items-center rounded-lg bg-white/5 text-cyan-300 ring-1 ring-white/10"><DynamicIcon name="Wrench" :size="16" /></span>
              Repair tracking with customer updates
            </li>
            <li class="flex items-center gap-3">
              <span class="grid h-8 w-8 place-items-center rounded-lg bg-white/5 text-cyan-300 ring-1 ring-white/10"><DynamicIcon name="ShoppingBag" :size="16" /></span>
              Orders, receipts &amp; enquiry follow-up
            </li>
          </ul>
        </div>
        <p class="relative text-xs text-slate-500">Authorised staff only. All activity is tied to your admin account.</p>
      </aside>

      <!-- Form panel -->
      <div class="flex flex-col justify-center p-6 sm:p-10">
        <div class="mb-8 lg:hidden">
          <AppLogo />
        </div>
        <slot />
      </div>
    </div>

    <ToastHost />
  </div>
</template>
