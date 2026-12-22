import { useTranslation } from 'react-i18next'
import type { Permission } from '@/api/types'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import {
  ABILITIES,
  PERMISSION_GROUPS,
  permissionOf,
  permissionsOf,
  toggled,
  type Ability,
} from './permissions'

interface PermissionTableProps {
  granted: readonly Permission[]
  disabled?: boolean
  onChange: (granted: Permission[]) => void
}

/** Stays in sight, and on top, while the abilities scroll sideways under it on a phone. */
const AREA_CELL = 'sticky left-0 z-10 min-w-32 bg-inherit pl-3 whitespace-normal'

/** One row for each part of the admin, one column for each thing that can be done there. */
export function PermissionTable({ granted, disabled = false, onChange }: PermissionTableProps) {
  const { t } = useTranslation()
  return (
    <div className="overflow-hidden rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted hover:bg-muted">
            <TableHead className={`${AREA_CELL} text-xs text-muted-foreground`}>{t('roles.area')}</TableHead>
            {ABILITIES.map((ability) => (
              <TableHead key={ability} className="px-1.5 text-center text-xs text-muted-foreground">
                {t(`roles.abilities.${ability}`)}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {PERMISSION_GROUPS.map((group) => {
            const all = permissionsOf(group)
            const count = all.filter((name) => granted.includes(name)).length
            const others = granted.filter((name) => !all.includes(name))
            const area = t(`roles.groups.${group.group}`)
            return (
              <TableRow key={group.group} className="bg-card hover:bg-muted">
                <TableCell className={`${AREA_CELL} py-2.5`}>
                  <Label className="leading-snug">
                    <Checkbox
                      disabled={disabled}
                      checked={count === all.length || (count > 0 && 'indeterminate')}
                      onCheckedChange={() => onChange(count === all.length ? others : [...others, ...all])}
                    />
                    {area}
                  </Label>
                </TableCell>
                {ABILITIES.map((ability) => (
                  <TableCell key={ability} className="px-1.5 py-2.5 text-center">
                    {group.abilities.some((offered: Ability) => offered === ability) && (
                      <Checkbox
                        aria-label={`${area}: ${t(`roles.abilities.${ability}`)}`}
                        disabled={disabled}
                        checked={granted.includes(permissionOf(group, ability))}
                        onCheckedChange={(checked) =>
                          onChange(toggled(granted, group, ability, checked === true))
                        }
                      />
                    )}
                  </TableCell>
                ))}
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
