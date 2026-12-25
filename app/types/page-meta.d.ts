import type { Permission } from '~~/shared/types'

declare module '#app' {
  interface PageMeta {
    /** Permission required to view this admin page (checked by the global admin middleware and on every API call). */
    permission?: Permission
    /** Hide the storefront chrome / mark a page as noindex. */
    noindex?: boolean
  }
}

declare module 'vue-router' {
  interface RouteMeta {
    permission?: Permission
    noindex?: boolean
  }
}

export {}
