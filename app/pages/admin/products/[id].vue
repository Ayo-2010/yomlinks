<script setup lang="ts">
import type { Brand, Category, Product } from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'products:manage' })

interface CategoryFlat {
  id: string
  parent_id: string | null
  name: string
  is_active: boolean
}

const route = useRoute()
const id = computed(() => String(route.params.id || ''))

const { data, error, refresh } = await useAsyncData(`admin-product-edit-${id.value}`, async () => {
  const [prod, cats, brands] = await Promise.all([
    adminFetch<{ product: Product }>(`/api/admin/products/${id.value}`),
    adminFetch<{ categories: Category[]; flat: CategoryFlat[] }>('/api/admin/categories'),
    adminFetch<{ brands: Brand[] }>('/api/admin/brands')
  ])
  return { product: prod.product, categories: cats.flat, brands: brands.brands }
}, { watch: [id] })

const product = computed(() => data.value?.product ?? null)
const notFoundError = computed(() => {
  const e = error.value as { statusCode?: number; status?: number; data?: { statusCode?: number } } | null
  if (!e) return false
  return (e.statusCode ?? e.status ?? e.data?.statusCode) === 404
})

useHead(() => ({
  title: product.value ? `${product.value.name} — Edit product — Yomlinks Admin` : 'Edit product — Yomlinks Admin'
}))

function onSaved() {
  refresh()
}
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Catalogue"
      :title="product?.name || 'Edit product'"
      :description="product ? `SKU ${product.sku} · last updated ${formatDateTime(product.updated_at)}` : 'Update product details, pricing, stock, images and publishing options.'"
    >
      <template #meta>
        <div v-if="product" class="mt-2.5 flex flex-wrap gap-1.5">
          <span class="badge" :class="product.is_published ? 'badge-green' : 'badge-slate'">{{ product.is_published ? 'Published' : 'Draft' }}</span>
          <span v-if="product.category_name" class="badge badge-blue">{{ product.category_name }}</span>
          <span v-if="product.brand_name" class="badge badge-slate">{{ product.brand_name }}</span>
        </div>
      </template>
      <template #actions>
        <NuxtLink to="/admin/products" class="btn btn-outline btn-sm">
          <DynamicIcon name="ArrowLeft" :size="15" /> Back to products
        </NuxtLink>
      </template>
    </AdminPageHeader>

    <!-- Load error -->
    <div v-if="error && !product" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl" :class="notFoundError ? 'bg-amber-50 text-amber-600' : 'bg-red-50 text-red-600'">
        <DynamicIcon :name="notFoundError ? 'Package' : 'AlertCircle'" :size="24" />
      </span>
      <h3 class="mt-4 text-lg font-semibold text-ink">
        {{ notFoundError ? 'This product no longer exists' : "We couldn't load this product" }}
      </h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">
        {{ notFoundError ? 'It may have been deleted or duplicated under a new record. Head back to the product list to find it.' : apiError(error).message }}
      </p>
      <div class="mt-5 flex flex-wrap justify-center gap-2.5">
        <NuxtLink to="/admin/products" class="btn btn-primary">
          <DynamicIcon name="ArrowLeft" :size="16" /> Back to products
        </NuxtLink>
        <button v-if="!notFoundError" type="button" class="btn btn-outline" @click="refresh()">
          <DynamicIcon name="RefreshCw" :size="16" /> Try again
        </button>
      </div>
    </div>

    <!-- Loading skeleton (first load) -->
    <div v-else-if="!product" class="grid gap-5 xl:grid-cols-[minmax(0,1fr)_310px]">
      <div class="space-y-5">
        <div v-for="i in 3" :key="i" class="admin-card h-64 animate-pulse" />
      </div>
      <div class="admin-card h-96 animate-pulse" />
    </div>

    <!-- Form -->
    <ProductForm
      v-else
      :key="product.id"
      :product-id="product.id"
      :initial="product"
      :categories="data?.categories ?? []"
      :brands="data?.brands ?? []"
      @saved="onSaved"
    />
  </div>
</template>
