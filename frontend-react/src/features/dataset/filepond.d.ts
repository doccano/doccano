declare module 'filepond/locale/*.js' {
  const locale: import('filepond').FilePondOptions
  export default locale
}

declare module 'filepond-plugin-file-validate-type' {
  const plugin: Parameters<typeof import('filepond').registerPlugin>[0]
  export default plugin
}
