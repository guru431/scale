export const normalize = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, '')
  .replace(/^philophrosyn$/, 'philophrosyne').replace(/^magaclite$/, 'megaclite')

function candidates(rows: string[][], id: (row: string[]) => string) {
  const groups = new Map<string,string[][]>()
  for (const row of rows) {
    const key = normalize(id(row))
    const list = groups.get(key) ?? []
    list.push(row)
    groups.set(key, list)
  }
  return groups
}

export function sourceRows(elements: string[][], discoveries: string[][]) {
  const orbits = candidates(elements.filter(r => r.length >= 14 && /^\d+$/.test(r[0]!)), r => r[2]!)
  const records = candidates(discoveries.filter(r => r.length > 4 && /^\d{4}(,|$)/.test(r[3]!)), r => r[1] || r[2]!)
  const remote = new Map<string,string[]>()
  const years = new Map<string,number>()
  const changes: (string | number)[][] = []
  for (const [id, rows] of orbits) {
    const selected = id === 'puck' ? rows.filter(r => r[3] === '715' && r[4] === 'URA184' && r[6] === '2025-01-01.0') : rows
    if (selected.length !== 1) changes.push([id, 'expected one orbit solution', selected.length])
    else remote.set(id, selected[0]!)
  }
  for (const [id, rows] of records) {
    if (rows.length !== 1) changes.push([id, 'ambiguous discovery', rows.length])
    else years.set(id, Number(rows[0]![3]!.split(',')[0]))
  }
  return { remote, years, changes }
}
