export const repairToolName = 'addRepairRequest'
export const repairToolDescription =
  'Prepare a repair request in this local demo. Fill the visible form; a person must review and click Add request. No request is sent to a service.'
export const repairItems = [
  { value: 'bicycle', label: 'Bicycle' },
  { value: 'clothing', label: 'Clothing' },
] as const
export interface RepairDetails {
  name: string
  item: (typeof repairItems)[number]['value']
  details: string
}
export interface RepairRequest extends RepairDetails {
  id: string
  source: 'you' | 'assistant'
}

// Browser constraints also describe the tool schema, but the submitted values
// cross a trust boundary: validate them again for human and agent submissions.
export function readRepairDetails(data: FormData): RepairDetails {
  const name = data.get('name')
  const item = data.get('item')
  const details = data.get('details')
  if (typeof name !== 'string' || !name.trim() || name.trim().length > 80)
    throw new Error('Enter a name of up to 80 characters.')
  if (item !== 'bicycle' && item !== 'clothing')
    throw new Error('Choose Bicycle or Clothing.')
  if (
    typeof details !== 'string' ||
    !details.trim() ||
    details.trim().length > 1000
  )
    throw new Error('Describe the repair in 1–1000 characters.')
  return { name: name.trim(), item, details: details.trim() }
}
export function repairConfirmation(request: RepairRequest) {
  const label = repairItems.find((item) => item.value === request.item)!.label
  return `Added ${request.id} to the local repair queue for ${request.name}: ${label}. ${request.details}`
}
