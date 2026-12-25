import Markdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

const plugins = [remarkGfm]

export default function GuidelineMarkdown({ markdown }: { markdown: string }) {
  return (
    <div
      className="overflow-x-auto wrap-anywhere [&>:first-child]:mt-0
      [&_h1]:text-2xl [&_h2]:text-xl [&_h3]:text-lg
      [&_:is(h1,h2,h3,h4,h5,h6)]:mt-4 [&_:is(h1,h2,h3,h4,h5,h6)]:mb-2 [&_:is(h1,h2,h3,h4,h5,h6)]:font-semibold
      [&_p]:my-2 [&_ul]:list-disc [&_ol]:list-decimal [&_:is(ol,ul)]:my-2 [&_:is(ol,ul)]:ps-6
      [&_.contains-task-list]:list-none [&_a]:text-primary [&_a]:underline
      [&_blockquote]:my-3 [&_blockquote]:border-s-2 [&_blockquote]:ps-3 [&_blockquote]:text-muted-foreground
      [&_pre]:my-3 [&_pre]:overflow-auto [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-3
      [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_pre_code]:p-0
      [&_table]:my-3 [&_table]:border-collapse [&_:is(th,td)]:border [&_:is(th,td)]:px-3 [&_:is(th,td)]:py-1
      [&_th]:bg-muted [&_hr]:my-4 [&_img]:my-2"
    >
      <Markdown remarkPlugins={plugins} skipHtml>
        {markdown}
      </Markdown>
    </div>
  )
}
