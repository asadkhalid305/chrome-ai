import { useEffect, useRef, useState } from 'react'
import {
  webmcpImperativeApi,
  type WebmcpImperativeAdapter,
} from './webmcp-imperative-api'
import {
  initialPackingItems,
  packingToolContracts,
  readItemName,
  readPackingInput,
  type PackingItem,
} from './packing-list'

export function useWebmcpImperative(
  adapter: WebmcpImperativeAdapter = webmcpImperativeApi,
) {
  const [support, setSupport] = useState<
    'checking' | 'supported' | 'unavailable'
  >('checking')
  const [items, setItems] = useState(initialPackingItems)
  // Registered callbacks must see updates made earlier in the same turn,
  // before React commits. Only command handlers write this snapshot, not render.
  const itemsRef = useRef(initialPackingItems)
  const nextId = useRef(3)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState<string | null>(null)

  function commit(next: readonly PackingItem[]) {
    itemsRef.current = next
    setItems(next)
  }
  function addItem(value: unknown, source: PackingItem['source']) {
    const name = readItemName(value)
    const existing = itemsRef.current.find(
      (item) =>
        item.name.toLocaleLowerCase('en') === name.toLocaleLowerCase('en'),
    )
    if (existing) return { item: existing, added: false }
    if (itemsRef.current.length >= 40)
      throw new Error('This weekend list has room for 40 items.')
    const item: PackingItem = {
      id: `pack-${++nextId.current}`,
      name,
      packed: false,
      source,
    }
    commit([...itemsRef.current, item])
    return { item, added: true }
  }
  function setPacked(id: unknown, packed: unknown) {
    if (typeof id !== 'string' || typeof packed !== 'boolean')
      throw new Error('Supply an item id and a boolean packed value.')
    const item = itemsRef.current.find((entry) => entry.id === id)
    if (!item)
      throw new Error('Item not found. Read listPackingItems for current ids.')
    const updated = { ...item, packed }
    commit(itemsRef.current.map((entry) => (entry.id === id ? updated : entry)))
    return updated
  }

  useEffect(() => {
    if (!adapter.isSupported()) {
      setSupport('unavailable')
      return
    }
    const controller = new AbortController()
    // Registration cancellation does not cancel in-flight executions in modern
    // Chrome. Guard callbacks separately so retained calls cannot mutate a closed UI.
    function execute(
      operation: (input: unknown) => unknown,
    ): WebmcpToolSpec['execute'] {
      return async (input, options) => {
        if (controller.signal.aborted || options?.signal.aborted)
          throw new DOMException('Packing tool canceled.', 'AbortError')
        try {
          const result = operation(input)
          setError(null)
          return JSON.stringify(result)
        } catch (reason) {
          setError(
            reason instanceof Error ? reason.message : 'Packing action failed.',
          )
          throw reason
        }
      }
    }
    const tools: WebmcpToolSpec[] = [
      {
        ...packingToolContracts.list,
        execute: execute((input) => {
          readPackingInput(input, [])
          setNotice('Assistant read the current packing list.')
          return { items: itemsRef.current }
        }),
      },
      {
        ...packingToolContracts.add,
        execute: execute((input) => {
          const data = readPackingInput(input, ['name'])
          const result = addItem(data.name, 'assistant')
          setNotice(
            result.added
              ? `Assistant added ${result.item.name}.`
              : `${result.item.name} is already on the list.`,
          )
          return result
        }),
      },
      {
        ...packingToolContracts.pack,
        execute: execute((input) => {
          const data = readPackingInput(input, ['id', 'packed'])
          const item = setPacked(data.id, data.packed)
          setNotice(
            `Assistant marked ${item.name} ${item.packed ? 'packed' : 'unpacked'}.`,
          )
          return { item }
        }),
      },
    ]
    async function register() {
      try {
        for (const tool of tools) {
          if (controller.signal.aborted) return
          await adapter.registerTool(tool, controller.signal)
        }
        if (!controller.signal.aborted) setSupport('supported')
      } catch (reason) {
        if (controller.signal.aborted) return
        // A partial registration is unusable: unregister the whole feature.
        controller.abort()
        setSupport('unavailable')
        setError(
          reason instanceof Error
            ? reason.message
            : 'Assistant tools could not be registered.',
        )
      }
    }
    void register()
    return () => controller.abort()
    // Commands use stable setters and refs only; state changes must not register
    // new tools or interrupt a browser invocation.
  }, [adapter])

  function addFromPerson(name: string) {
    try {
      const result = addItem(name, 'you')
      setError(null)
      setNotice(
        result.added
          ? `Added ${result.item.name}.`
          : `${result.item.name} is already on the list.`,
      )
      return true
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : 'Item could not be added.',
      )
      return false
    }
  }
  function setFromPerson(id: string, packed: boolean) {
    const item = setPacked(id, packed)
    setError(null)
    setNotice(`${item.name} marked ${packed ? 'packed' : 'unpacked'}.`)
  }
  return { support, items, notice, error, addFromPerson, setFromPerson }
}
