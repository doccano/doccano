export function mediaSource(filename: string | null) {
  if (!filename) return
  const url = URL.parse(filename, window.location.origin)
  if (url?.protocol !== 'http:' && url?.protocol !== 'https:') return
  return url.pathname.startsWith('/media/') ? url.pathname + url.search : url.href
}
