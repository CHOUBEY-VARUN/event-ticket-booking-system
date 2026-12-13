export const maxMoney = 9223372036854775807n
export function formatMoney(paise: string | bigint): string {
  const value = BigInt(paise)
  return `₹${new Intl.NumberFormat('en-IN').format(value / 100n)}.${(value % 100n).toString().padStart(2, '0')}`
}
export function parseRupees(value: string): string {
  if (!/^\d+(\.\d{1,2})?$/.test(value))
    throw new Error(
      'Enter a nonnegative price with at most two decimal places.',
    )
  const [whole, fraction = ''] = value.split('.')
  const paise = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, '0'))
  if (paise > maxMoney) throw new Error('Price exceeds the supported limit.')
  return paise.toString()
}
export const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone
const dates = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZoneName: 'short',
})
export function formatDate(value: string) {
  return dates.format(new Date(value))
}
