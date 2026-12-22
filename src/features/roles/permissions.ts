import type { Permission } from '@/api/types'

type Split<Name> = Name extends `${infer Area}.${infer Deed}` ? { group: Area; ability: Deed } : never
type Parts = Split<Permission>
export type Ability = Parts['ability']

/** The columns of the permission table. */
export const ABILITIES = [
  'view',
  'create',
  'update',
  'delete',
  'import',
  'export',
  'manage',
] as const satisfies readonly Ability[]

/** The permissions of the contract, in the order the permission table shows them. */
export const PERMISSION_GROUPS = [
  { group: 'products', abilities: ['view', 'create', 'update', 'delete', 'import', 'export'] },
  { group: 'reports', abilities: ['view'] },
  { group: 'transfers', abilities: ['view'] },
  { group: 'users', abilities: ['view', 'manage'] },
  { group: 'roles', abilities: ['view', 'manage'] },
  { group: 'activity', abilities: ['view'] },
] as const satisfies readonly { group: Parts['group']; abilities: readonly Ability[] }[]

export type PermissionGroup = (typeof PERMISSION_GROUPS)[number]

export const permissionOf = ({ group }: PermissionGroup, ability: Ability) =>
  `${group}.${ability}` as Permission

export const permissionsOf = (group: PermissionGroup) =>
  group.abilities.map((ability) => permissionOf(group, ability))

/**
 * Ticks or unticks one ability. Nobody can change what they cannot open: any other ability of the group
 * brings `view` along, and without `view` the others go too.
 */
export function toggled(
  granted: readonly Permission[],
  group: PermissionGroup,
  ability: Ability,
  isGranted: boolean,
): Permission[] {
  const name = permissionOf(group, ability)
  const view = permissionOf(group, 'view')
  if (isGranted) return [...new Set([...granted, view, name])]
  const gone = name === view ? permissionsOf(group) : [name]
  return granted.filter((permission) => !gone.includes(permission))
}
