// https://nuxt.com/docs/api/configuration/nuxt-config
import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  css: ['~/assets/css/main.css'],

  components: [{ path: '~/components', pathPrefix: false }],

  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      include: ['@lucide/vue']
    }
  },

  runtimeConfig: {
    // Server-only (override with NUXT_DATABASE_PATH, NUXT_SESSION_SECRET, ...)
    databasePath: './data/yomlinks.db',
    uploadDir: './data/uploads',
    sessionSecret: '',
    sessionTtlDays: '7',
    resendApiKey: '',
    mailFrom: 'Yomlinks <no-reply@yomlinks.local>',
    paystackSecretKey: '',
    public: {
      siteUrl: 'http://localhost:3000'
    }
  },

  app: {
    head: {
      htmlAttrs: { lang: 'en' },
      // Unhead supports a function at runtime; Nuxt's config type only declares `string`.
      titleTemplate: ((title?: string) =>
        title ? `${title} · Yomlinks` : 'Yomlinks — Computers, Accessories, Printers & Repairs') as unknown as string,
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#101828' },
        {
          name: 'description',
          content:
            'Yomlinks supplies laptops, desktops, accessories, printers and computer components, with expert repairs, upgrades and business technology support.'
        },
        { property: 'og:type', content: 'website' },
        { property: 'og:site_name', content: 'Yomlinks' },
        { name: 'twitter:card', content: 'summary_large_image' }
      ],
      link: [
        { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' },
        { rel: 'apple-touch-icon', href: '/favicon.svg' }
      ]
    },
    pageTransition: { name: 'page', mode: 'out-in' }
  },

  typescript: {
    strict: true
  },

  nitro: {
    compressPublicAssets: true
  }
})
