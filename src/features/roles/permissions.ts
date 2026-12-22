import type { Permission } from '@/api/types'

type Split<Name> = Name extends `${infer Group}.${infer Ability}` ? { group: Group; ability: Ability } : never
type Parts = Split<Permission>

/** The permissions of the contract, in the order the role form shows them. */
export const PERMISSION_GROUPS = [
  { group: 'products', abilities: ['view', 'create', 'update', 'delete', 'import', 'export'] },
  { group: 'reports', abilities: ['view'] },
  { group: 'transfers', abilities: ['view'] },
  { group: 'users', abilities: ['view', 'manage'] },
  { group: 'roles', abilities: ['view', 'manage'] },
  { group: 'activity', abilities: ['view'] },
] as const satisfies readonly { group: Parts['group']; abilities: readonly Parts['ability'][] }[]

export type PermissionGroup = (typeof PERMISSION_GROUPS)[number]

export const permissionsOf = ({ group, abilities }: PermissionGroup) =>
  abilities.map((ability) => `${group}.${ability}` as Permission)
