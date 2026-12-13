import { describe, expect, it } from 'vitest'
import { formatMoney, parseRupees } from './format'

describe('Additional exact money verification', () => {
  it.each([
    ['0', '₹0.00'],
    ['1', '₹0.01'],
    ['10010', '₹100.10'],
    ['9223372036854775807', '₹92,23,37,20,36,85,47,758.07'],
  ])('formats %s paise without precision loss', (value, expected) => {
    expect(formatMoney(value)).toBe(expected)
  })
  it.each([
    ['0', '0'],
    ['0.01', '1'],
    ['100.1', '10010'],
    ['92233720368547758.07', '9223372036854775807'],
  ])('converts %s rupees exactly', (value, expected) => {
    expect(parseRupees(value)).toBe(expected)
  })
  it.each(['-1', '1.001', '1e3', 'Infinity', '92233720368547758.08'])(
    'rejects unsupported price %s',
    (value) => {
      expect(() => parseRupees(value)).toThrow()
    },
  )
})
