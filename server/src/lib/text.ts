// "  Màu  Đỏ " -> "mau do": ignore case, extra spaces and Vietnamese diacritics.
// Used for searching (US-02) and for comparing verification answers (US-03).
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
}
