<script setup lang="ts">
import type { Brand, Category } from '~~/shared/types'

definePageMeta({ layout: 'admin', permission: 'products:manage' })
useHead({ title: 'Add product — Yomlinks Admin' })

interface CategoryFlat {
  id: string
  parent_id: string | null
  name: string
  is_active: boolean
}

const { data, error, refresh } = await useAsyncData('admin-product-form-options', async () => {
  const [cats, brands] = await Promise.all([
    adminFetch<{ categories: Category[]; flat: CategoryFlat[] }>('/api/admin/categories'),
    adminFetch<{ brands: Brand[] }>('/api/admin/brands')
  ])
  return { categories: cats.flat, brands: brands.brands }
})
</script>

<template>
  <div>
    <AdminPageHeader
      eyebrow="Catalogue"
      title="Add a new product"
      description="Complete as much as you can — the product stays a draft until you publish it."
    >
      <template #actions>
        <NuxtLink to="/admin/products" class="btn btn-outline btn-sm">
          <DynamicIcon name="ArrowLeft" :size="15" /> Back to products
        </NuxtLink>
      </template>
    </AdminPageHeader>

    <div v-if="error && !data" class="admin-card flex flex-col items-center px-6 py-14 text-center">
      <span class="grid h-12 w-12 place-items-center rounded-2xl bg-red-50 text-red-600">
        <DynamicIcon name="AlertCircle" :size="24" />
      </span>
      <h3 class="mt-4 text-lg font-semibold text-ink">The product form couldn't load</h3>
      <p class="mt-1.5 max-w-md text-sm text-muted">{{ apiError(error).message }}</p>
      <button type="button" class="btn btn-primary mt-5" @click="refresh()">
        <DynamicIcon name="RefreshCw" :size="16" /> Try again
      </button>
    </div>

    <ProductForm v-else :categories="data?.categories ?? []" :brands="data?.brands ?? []" />
  </div>
</template>
