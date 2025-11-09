export const METADATA_FIELD_IDS = [
  'workItemId',
  'workItemType',
  'state',
  'areaPath',
  'assignedTo',
  'iterationPath',
  'changedDate',
  'createdDate',
  'tags',
] as const

export type MetadataFieldId = (typeof METADATA_FIELD_IDS)[number]

export interface MetadataField {
  id: MetadataFieldId
  label: string
  description: string
}

const METADATA_FIELD_MAP: Record<MetadataFieldId, MetadataField> = {
  workItemId: {
    id: 'workItemId',
    label: 'ID',
    description: 'The unique identifier for the work item in Azure DevOps.',
  },
  workItemType: {
    id: 'workItemType',
    label: 'Work Item Type',
    description: 'The Azure DevOps work item type (User Story, Task, etc.).',
  },
  state: {
    id: 'state',
    label: 'State',
    description: 'Current workflow state from Azure DevOps.',
  },
  areaPath: {
    id: 'areaPath',
    label: 'Area Path',
    description: 'Area path used to group work items.',
  },
  assignedTo: {
    id: 'assignedTo',
    label: 'Assigned To',
    description: 'The current owner/assignee of the work item.',
  },
  iterationPath: {
    id: 'iterationPath',
    label: 'Iteration Path',
    description: 'Iteration (sprint) associated with the work item.',
  },
  changedDate: {
    id: 'changedDate',
    label: 'Changed Date',
    description: 'Timestamp of the most recent change.',
  },
  createdDate: {
    id: 'createdDate',
    label: 'Created Date',
    description: 'When the work item was created.',
  },
  tags: {
    id: 'tags',
    label: 'Tags',
    description: 'Azure DevOps tags associated with the work item.',
  },
}

export const METADATA_FIELDS: MetadataField[] = METADATA_FIELD_IDS.map((id) => METADATA_FIELD_MAP[id])

export const DEFAULT_METADATA_FIELDS: MetadataFieldId[] = [
  'workItemType',
  'state',
  'assignedTo',
  'iterationPath',
]

const METADATA_FIELD_ALIASES: Record<string, MetadataFieldId> = {
  owner: 'assignedTo',
  assignee: 'assignedTo',
  assignedto: 'assignedTo',
  'system.assignedto': 'assignedTo',
  'system.workitemtype': 'workItemType',
  workitemtype: 'workItemType',
  'system.state': 'state',
  state: 'state',
  'system.areapath': 'areaPath',
  areapath: 'areaPath',
  backlogpath: 'areaPath', // Legacy field name from old sync
  'system.iterationpath': 'iterationPath',
  iterationpath: 'iterationPath',
  sprintname: 'iterationPath', // Legacy field name from old sync
  'system.changeddate': 'changedDate',
  changeddate: 'changedDate',
  'system.createddate': 'createdDate',
  createddate: 'createdDate',
  'system.tags': 'tags',
  tags: 'tags',
  'system.id': 'workItemId',
  id: 'workItemId',
  workitemid: 'workItemId',
}

export function isMetadataFieldId(value: string): value is MetadataFieldId {
  return (METADATA_FIELD_IDS as readonly string[]).includes(value)
}

export function getMetadataField(id: MetadataFieldId): MetadataField {
  return METADATA_FIELD_MAP[id]
}

export function resolveMetadataFieldId(value: string): MetadataFieldId | null {
  if (isMetadataFieldId(value)) {
    return value
  }

  const normalized = value.trim().toLowerCase()

  return METADATA_FIELD_ALIASES[normalized] ?? null
}

/**
 * Gets a metadata value from candidate context, checking aliases
 */
export function getMetadataValue(context: Record<string, unknown> | null, fieldId: MetadataFieldId): unknown {
  if (!context) return null

  // Try direct match first
  if (context[fieldId] !== undefined) {
    return context[fieldId]
  }

  // Try aliases (for backward compatibility with old data)
  const aliasEntries = Object.entries(METADATA_FIELD_ALIASES)
  for (const [alias, targetId] of aliasEntries) {
    if (targetId === fieldId && context[alias] !== undefined) {
      return context[alias]
    }
  }

  return null
}
