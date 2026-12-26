export function getCsrfToken() {
  const cookie = document.cookie
    .split(';')
    .find((part) => part.trimStart().startsWith('csrftoken='))
  return cookie?.trimStart().slice('csrftoken='.length) ?? ''
}
