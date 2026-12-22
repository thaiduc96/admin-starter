import { saveAs } from '@/api/download'

type Cell = string | number

/** A spreadsheet runs a cell that starts with one of these as a formula. */
const STARTS_FORMULA = /^[=+\-@\t\r]/

function toCell(value: Cell): string {
  if (typeof value === 'number') return String(value)
  const text = STARTS_FORMULA.test(value) ? `'${value}` : value
  return `"${text.replaceAll('"', '""')}"`
}

/** Saves the rows as a .csv that Excel opens with the right letters. */
export function downloadCsv(fileName: string, rows: Cell[][]) {
  const lines = rows.map((row) => row.map(toCell).join(','))
  // The byte order mark makes Excel read the file as UTF-8.
  saveAs(new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8' }), fileName)
}
