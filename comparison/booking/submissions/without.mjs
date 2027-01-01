// Direct booking form. Arrival and restoration require no extra navigation.
export async function open() {}
export function time(page, i) {
  return page.locator('.times button').filter({ hasText: i ? /^11:00\s*AM$/i : /^0?9:00\s*AM$/i })
}
export async function choose(page, i) {
  await time(page, i).click()
  await page.locator('#continue').click()
}
export async function enter(page, name, email) {
  await page.locator('#name').fill(name)
  await page.locator('#email').fill(email)
}
export const submit = page => page.locator('button[type=submit]')
export const retryRead = page => page.getByRole('button', { name: /try again/i }).click()
export const retryWrite = page => page.getByRole('button', { name: /retry booking/i }).click()
