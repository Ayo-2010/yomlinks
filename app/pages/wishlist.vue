<script setup lang="ts">
const wishlist = useWishlist()
const cart = useCart()
const { money } = useSite()
const { success, info, error } = useToast()

function addToCart(item: (typeof wishlist.items.value)[number]) {
  const res = cart.add(wishlist.toProduct(item), 1)
  if (res.ok) {
    success('Added to cart', res.message)
    wishlist.remove(item.id)
  } else {
    error('Could not add to cart', res.message)
  }
}

function addAll() {
  let added = 0
  for (const item of [...wishlist.items.value]) {
    const res = cart.add(wishlist.toProduct(item), 1)
    if (res.ok) {
      added++
      wishlist.remove(item.id)
    }
  }
  if (added) success('Added to cart', `${added} item${added === 1 ? '' : 's'} moved to your cart.`)
  else info('Nothing added', 'The saved items are currently out of stock or already at the maximum quantity in your cart.')
}

function removeItem(id: string, name: string) {
  wishlist.remove(id)
  info('Removed from saved items', name)
}

useSeoMeta({
  title: 'Saved items',
  description: 'Your saved products at Yomlinks.',
  robots: 'noindex, nofollow'
})
</script>

<template>
  <div>
    <PageHero
      eyebrow="Wishlist"
      title="Saved items"
      description="Keep products you are considering in one place. Saved items stay on this device until you add or remove them."
      :crumbs="[{ label: 'Home', to: '/' }, { label: 'Saved items' }]"
      size="sm"
    />

    <section class="container-x py-10 lg:py-14">
      <ClientOnly>
        <template #fallback>
          <div class="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div v-for="i in 4" :key="i" class="overflow-hidden rounded-2xl border border-line bg-white">
              <div class="skeleton aspect-square w-full rounded-none" />
              <div class="space-y-2.5 p-4">
                <div class="skeleton h-3 w-1/3" />
                <div class="skeleton h-4 w-4/5" />
                <div class="skeleton h-9 w-full" />
              </div>
            </div>
          </div>
        </template>

        <div v-if="!wishlist.items.value.length" class="rounded-2xl border border-line bg-white shadow-card">
          <EmptyState
            icon="Heart"
            title="No saved items yet"
            text="Tap the heart icon on any product to save it here for later."
          >
            <NuxtLink to="/shop" class="btn btn-primary"><DynamicIcon name="ShoppingBag" :size="16" /> Explore products</NuxtLink>
          </EmptyState>
        </div>

        <div v-else>
          <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
            <p class="text-sm text-muted">
              <span class="font-semibold text-ink">{{ wishlist.count.value }}</span> saved item{{ wishlist.count.value === 1 ? '' : 's' }}
            </p>
            <div class="flex flex-wrap gap-2">
              <button type="button" class="btn btn-primary btn-sm" @click="addAll">
                <DynamicIcon name="ShoppingCart" :size="15" /> Move all to cart
              </button>
              <button type="button" class="btn btn-ghost btn-sm text-slate-500 hover:text-danger" @click="wishlist.clear()">
                <DynamicIcon name="Trash2" :size="15" /> Clear all
              </button>
            </div>
          </div>

          <ul class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            <li
              v-for="item in wishlist.items.value"
              :key="item.id"
              class="group card flex flex-col overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:shadow-lift"
            >
              <div class="relative block aspect-square overflow-hidden bg-surface">
                <NuxtLink :to="`/products/${item.slug}`" class="block h-full w-full">
                  <img :src="resolveImage(item.image)" :alt="item.name" loading="lazy" class="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                </NuxtLink>
                <span
                  class="badge absolute top-3 left-3"
                  :class="item.stock_status === 'out_of_stock' ? 'bg-slate-800 text-white' : item.stock_status === 'low_stock' ? 'bg-amber-500 text-white' : 'bg-green-600 text-white'"
                >
                  {{ item.stock_status === 'out_of_stock' ? 'Out of Stock' : item.stock_status === 'low_stock' ? 'Limited Stock' : 'In Stock' }}
                </span>
                <button
                  type="button"
                  class="absolute top-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-white/95 text-red-500 shadow-card backdrop-blur transition hover:bg-red-50 hover:text-red-600"
                  :aria-label="`Remove ${item.name} from saved items`"
                  @click="removeItem(item.id, item.name)"
                >
                  <DynamicIcon name="Trash2" :size="16" />
                </button>
              </div>

              <div class="flex flex-1 flex-col p-4">
                <p v-if="item.brand_name" class="text-[11px] font-semibold tracking-wide text-brand uppercase">{{ item.brand_name }}</p>
                <NuxtLink :to="`/products/${item.slug}`" class="mt-0.5 line-clamp-2-fix text-sm leading-snug font-semibold text-ink transition-colors hover:text-brand">
                  {{ item.name }}
                </NuxtLink>

                <div class="mt-2.5 flex flex-wrap items-baseline gap-2">
                  <span class="text-lg font-bold tracking-tight text-ink">{{ money(item.price) }}</span>
                  <span v-if="item.previous_price && item.previous_price > item.price" class="text-xs text-slate-400 line-through">{{ money(item.previous_price) }}</span>
                </div>

                <div class="mt-auto grid grid-cols-[1fr_auto] gap-2 pt-4">
                  <button
                    type="button"
                    class="btn btn-primary btn-sm"
                    :disabled="item.stock_status === 'out_of_stock' && !item.allow_backorders"
                    @click="addToCart(item)"
                  >
                    <DynamicIcon name="ShoppingCart" :size="15" />
                    {{ item.stock_status === 'out_of_stock' && !item.allow_backorders ? 'Unavailable' : 'Add to cart' }}
                  </button>
                  <NuxtLink :to="`/products/${item.slug}`" class="btn btn-outline btn-sm px-2.5" :aria-label="`View ${item.name}`">
                    <DynamicIcon name="ArrowRight" :size="15" />
                  </NuxtLink>
                </div>
              </div>
            </li>
          </ul>

          <div class="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-sm">
            <NuxtLink to="/shop" class="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline">
              <DynamicIcon name="ArrowLeft" :size="15" /> Continue shopping
            </NuxtLink>
            <NuxtLink to="/cart" class="inline-flex items-center gap-1.5 font-semibold text-slate-600 hover:text-ink">
              <DynamicIcon name="ShoppingCart" :size="15" /> View cart ({{ cart.count.value }})
            </NuxtLink>
          </div>
        </div>
      </ClientOnly>
    </section>
  </div>
</template>
