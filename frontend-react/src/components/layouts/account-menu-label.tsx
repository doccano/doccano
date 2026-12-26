import { DropdownMenuLabel } from '@/components/ui/dropdown-menu'

export function AccountMenuLabel({ username }: { username: string }) {
  return <DropdownMenuLabel className="max-w-52 wrap-break-word">{username}</DropdownMenuLabel>
}
