/** Active category tree with rolled-up product counts. */
export default defineEventHandler(() => {
  return { categories: getCategoryTree({ publishedOnly: true }) }
})
