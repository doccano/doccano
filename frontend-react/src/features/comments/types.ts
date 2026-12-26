export type Comment = {
  id: number
  text: string
  user: number | null
  username: string | null
  example: number
  created_at: string
}

export type CommentPage = {
  count: number
  next: string | null
  previous: string | null
  results: Comment[]
}

export type CommentSortField = 'created_at' | 'example'
