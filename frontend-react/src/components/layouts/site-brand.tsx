import logo from '@/assets/icon.png'

export function SiteBrand() {
  return (
    <a className="flex items-center gap-2 text-xl font-semibold" href="/">
      <img src={logo} alt="" width="32" height="32" />
      doccano
    </a>
  )
}
