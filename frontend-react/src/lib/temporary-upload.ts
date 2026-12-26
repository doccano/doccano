const chunkSize = 5 * 1024 * 1024

type UploadOptions = {
  signal?: AbortSignal
  onProgress?: (loaded: number) => void
}

function sendUpload(
  url: string,
  method: 'POST' | 'PATCH',
  headers: Record<string, string>,
  body: FormData | Blob,
  signal?: AbortSignal,
  progress?: (fraction: number) => void,
): Promise<{ ok: boolean; text: () => Promise<string> }> {
  if (!progress) return fetch(url, { method, headers, body, signal })

  return new Promise((resolve, reject) => {
    signal?.throwIfAborted()
    const request = new XMLHttpRequest()
    const abort = () => request.abort()
    request.open(method, url)
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value)
    request.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total) progress(event.loaded / event.total)
    }
    request.onload = () =>
      resolve({
        ok: request.status >= 200 && request.status < 300,
        text: async () => request.responseText,
      })
    request.onerror = () => reject(new Error('Upload request failed.'))
    request.onabort = () =>
      reject(signal?.reason ?? new DOMException('Upload aborted.', 'AbortError'))
    request.onloadend = () => signal?.removeEventListener('abort', abort)
    signal?.addEventListener('abort', abort, { once: true })
    request.send(body)
  })
}

export async function uploadTemporaryFile(
  file: Blob & { name: string },
  csrf: string,
  { signal, onProgress }: UploadOptions = {},
) {
  // Fetch headers cannot carry arbitrary Unicode filenames. Multipart preserves the name.
  const chunked = file.size > chunkSize && /^[\x20-\x7E]+$/.test(file.name)
  const body = new FormData()
  if (chunked) body.append('filepond', '{}')
  else body.append('filepond', file, file.name)
  const headers: Record<string, string> = { 'X-CSRFToken': csrf }
  if (chunked) headers['Upload-Length'] = String(file.size)
  const response = await sendUpload(
    '/v1/fp/process/',
    'POST',
    headers,
    body,
    signal,
    !chunked && onProgress ? (fraction) => onProgress(fraction * file.size) : undefined,
  )
  const id = (await response.text()).trim()
  if (!response.ok || !/^[a-zA-Z0-9]{22}$/.test(id))
    throw new Error(`Could not upload ${file.name}.`)

  try {
    if (chunked) {
      for (let offset = 0; offset < file.size; offset += chunkSize) {
        const part = file.slice(offset, offset + chunkSize)
        const chunk = await sendUpload(
          `/v1/fp/patch/${id}`,
          'PATCH',
          {
            'Content-Type': 'application/offset+octet-stream',
            'X-CSRFToken': csrf,
            'Upload-Length': String(file.size),
            'Upload-Offset': String(offset),
            'Upload-Name': file.name,
          },
          part,
          signal,
          onProgress ? (fraction) => onProgress(offset + fraction * part.size) : undefined,
        )
        if (!chunk.ok) throw new Error(`Could not upload ${file.name}.`)
      }
    }
    signal?.throwIfAborted()
    onProgress?.(file.size)
    return id
  } catch (error) {
    await revertTemporaryFile(id, csrf).catch(() => undefined)
    throw error
  }
}

export function revertTemporaryFile(id: string, csrf: string) {
  return fetch('/v1/fp/revert/', {
    method: 'DELETE',
    headers: { 'Content-Type': 'text/plain', 'X-CSRFToken': csrf },
    body: id,
  })
}
