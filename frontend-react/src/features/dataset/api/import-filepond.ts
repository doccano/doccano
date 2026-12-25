import { t } from 'i18next'
import { FileStatus, type FilePond, type FilePondOptions } from 'filepond'
import de from 'filepond/locale/de-de.js'
import en from 'filepond/locale/en-en.js'
import es from 'filepond/locale/es-es.js'
import fr from 'filepond/locale/fr-fr.js'
import ja from 'filepond/locale/ja-ja.js'
import ko from 'filepond/locale/ko-kr.js'
import pt from 'filepond/locale/pt-br.js'
import ru from 'filepond/locale/ru-ru.js'
import zh from 'filepond/locale/zh-cn.js'
import { getCsrfToken } from '@/lib/csrf'
import { revertTemporaryFile, uploadTemporaryFile } from '@/lib/temporary-upload'
import hi from '@/locales/hi/filepond'
import id from '@/locales/id/filepond'

export const filePondLocales: Record<string, FilePondOptions> = {
  en,
  de,
  es,
  fr,
  hi,
  id,
  ja,
  ko,
  pt,
  ru,
  zh,
}

export const importFileServer: FilePondOptions['server'] = {
  process: (_field, file, _metadata, load, error, progress, abort) => {
    const controller = new AbortController()
    const csrf = getCsrfToken()
    void uploadTemporaryFile(file, csrf, {
      signal: controller.signal,
      onProgress: (loaded) => progress(true, loaded, file.size),
    })
      .then((id) => {
        if (controller.signal.aborted) void revertTemporaryFile(id, csrf).catch(() => undefined)
        else load(id)
      })
      .catch(() => {
        if (!controller.signal.aborted)
          error(
            t('react.could-not-upload-import-file', {
              defaultValue: 'Could not upload {filename}.',
              filename: file.name,
            }),
          )
      })

    return {
      abort: () => {
        controller.abort()
        abort()
      },
    }
  },
  revert: (id, load, error) => {
    void revertTemporaryFile(String(id), getCsrfToken())
      .then((response) => {
        if (response.ok || response.status === 404) load()
        else throw new Error()
      })
      .catch(() =>
        error(t('react.could-not-remove-import-file', 'Could not remove the uploaded file.')),
      )
  },
}

export type ImportFileQueue = Pick<FilePond, 'getFiles' | 'processFile'>

const processableStatuses = [
  FileStatus.IDLE,
  FileStatus.PROCESSING_COMPLETE,
  FileStatus.PROCESSING_ERROR,
]

function incompleteUpload() {
  return new Error(
    t(
      'react.dataset-upload-incomplete',
      'Some files could not be uploaded. Check the file list and try again.',
    ),
  )
}

export async function processImportFiles(queue: ImportFileQueue) {
  const files = queue.getFiles()
  if (files.some(({ status }) => !processableStatuses.includes(status))) throw incompleteUpload()

  const processed = await Promise.allSettled(
    files.map((file) =>
      file.status === FileStatus.PROCESSING_COMPLETE ? file : queue.processFile(file.id),
    ),
  )
  const uploadIds = processed.flatMap((result) =>
    result.status === 'fulfilled' && /^[a-zA-Z0-9]{22}$/.test(result.value.serverId)
      ? [result.value.serverId]
      : [],
  )
  if (uploadIds.length !== processed.length || !uploadIds.length) throw incompleteUpload()
  return uploadIds
}
