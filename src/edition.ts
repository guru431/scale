import { useEffect, useState } from 'react'
import type { HistoryEvent } from './data/history'
import type { Language } from './language'

type Resource = Language | 'media'
const requests = new Map<string, Promise<Record<string, unknown>>>()

function load(url: string) {
  let request = requests.get(url)
  if (!request) {
    request = fetch(url, { cache: 'no-cache', signal: AbortSignal.timeout(20000) }).then(response => {
      if (!response.ok) throw Error(url)
      return response.json() as Promise<Record<string, unknown>>
    }).catch(error => {
      if (requests.get(url) === request) requests.delete(url)
      throw error
    })
  }
  requests.delete(url)
  requests.set(url, request)
  if (requests.size > 12) requests.delete(requests.keys().next().value!)
  return request
}

// A stable block key allows the worker to reuse unchanged files across editions.
export function useRecord<T>(resource: Resource, event?: HistoryEvent) {
  const [record, setRecord] = useState<T | null>()
  const [attempt, setAttempt] = useState(0)
  const id = event?.id
  const folder = event?.humanOnly ? 'humanity' : 'history'
  useEffect(() => {
    setRecord(undefined)
    if (!id) return
    let current = true
    const block = id.startsWith('Q') ? Number(id.slice(1)) % 64 : 'original'
    const url = '/' + folder + '/' + resource + '/' + block + '.json'
    load(url).then(page => {
      const row = page?.[id]
      if (resource !== 'media' && (!Array.isArray(row) || typeof row[0] !== 'string' || !row[0].trim())) {
        requests.delete(url)
        if (current) setRecord(null)
      } else if (current) setRecord((row as T | undefined) ?? null)
    }, () => { if (current) setRecord(null) })
    return () => { current = false }
  }, [id, folder, resource, attempt])
  return { record, retry: () => { setRecord(undefined); setAttempt(n => n + 1) } }
}
