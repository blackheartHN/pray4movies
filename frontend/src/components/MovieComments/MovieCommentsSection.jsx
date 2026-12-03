import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import * as accountApi from '../../services/accountApi'
import './MovieComments.css'

function formatDate(value) {
  return new Intl.DateTimeFormat('vi-VN', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value))
}

export default function MovieCommentsSection({ movieSlug, movieTitle }) {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [comments, setComments] = useState([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [content, setContent] = useState('')
  const [replyTo, setReplyTo] = useState(null)
  const [editingId, setEditingId] = useState(null)
  const [editingContent, setEditingContent] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(true)

  async function loadComments(nextPage = 1) {
    setIsLoading(true)
    setError('')
    try {
      const data = await accountApi.getMovieComments(movieSlug, nextPage, 20)
      setComments(nextPage === 1 ? data.items : (current) => [...current, ...data.items])
      setPage(data.page)
      setTotalPages(data.totalPages)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadComments(1)
  }, [movieSlug])

  async function submitComment(event) {
    event.preventDefault()
    if (!user) {
      navigate('/login', { state: { from: window.location.pathname } })
      return
    }
    if (!content.trim()) return

    setError('')
    try {
      await accountApi.createComment(movieSlug, {
        content,
        movieTitle,
        parentCommentId: replyTo?.id || null,
      })
      setContent('')
      setReplyTo(null)
      await loadComments(1)
    } catch (requestError) {
      setError(requestError.data?.message || requestError.message)
    }
  }

  async function saveEdit(comment) {
    if (!editingContent.trim()) return
    try {
      const updated = await accountApi.updateComment(comment.id, editingContent)
      setComments((current) => current.map((item) => item.id === comment.id ? updated : item))
      setEditingId(null)
      setEditingContent('')
    } catch (requestError) {
      setError(requestError.data?.message || requestError.message)
    }
  }

  async function removeComment(comment) {
    if (!window.confirm('Xóa bình luận này?')) return
    try {
      await accountApi.deleteComment(comment.id)
      await loadComments(1)
    } catch (requestError) {
      setError(requestError.data?.message || requestError.message)
    }
  }

  return (
    <section className="movie-comments-section">
      <div className="movie-comments-head">
        <div>
          <h2>Bình luận</h2>
        </div>
        <span>{comments.length} bình luận đã tải</span>
      </div>

      {error && <p className="movie-comments-error">{error}</p>}

      <form className={`movie-comment-composer${content.trim() || replyTo ? ' is-active' : ''}`} onSubmit={submitComment}>
        {replyTo && <div className="movie-comment-replying">Đang trả lời <strong>{replyTo.userName}</strong><button type="button" onClick={() => setReplyTo(null)}>Hủy</button></div>}
        <textarea
          value={content}
          onChange={(event) => setContent(event.target.value)}
          maxLength={2000}
          rows={4}
          placeholder={user ? 'Viết bình luận...' : 'Đăng nhập để viết bình luận'}
        />
        <div className="movie-comment-composer-footer">
          <span>{content.length}/2000</span>
          <button type="submit">{user ? 'Gửi bình luận' : 'Đăng nhập để bình luận'}</button>
        </div>
      </form>

      {isLoading && comments.length === 0 ? (
        <div className="movie-comments-empty">Đang tải bình luận...</div>
      ) : comments.length === 0 ? (
        <div className="movie-comments-empty">Chưa có bình luận nào.</div>
      ) : (
        <div className="movie-comment-list">
          {comments.map((comment) => (
            <article className="movie-comment" key={comment.id}>
              <div className="movie-comment-avatar">{comment.userName.charAt(0).toUpperCase()}</div>
              <div className="movie-comment-body">
                <div className="movie-comment-meta">
                  <strong>{comment.userName}</strong>
                  <span>{formatDate(comment.createdAt)}{comment.updatedAt ? ' · đã chỉnh sửa' : ''}</span>
                </div>

                {editingId === comment.id ? (
                  <div className="movie-comment-edit">
                    <textarea value={editingContent} onChange={(event) => setEditingContent(event.target.value)} maxLength={2000} rows={3} />
                    <div>
                      <button type="button" onClick={() => saveEdit(comment)}>Lưu</button>
                      <button type="button" onClick={() => setEditingId(null)}>Hủy</button>
                    </div>
                  </div>
                ) : (
                  <p>{comment.content}</p>
                )}

                {!comment.isDeleted && (
                  <div className="movie-comment-actions">
                    <button type="button" onClick={() => setReplyTo({ id: comment.id, userName: comment.userName })}>Trả lời</button>
                    {comment.isOwner && (
                      <>
                        <button type="button" onClick={() => { setEditingId(comment.id); setEditingContent(comment.content) }}>Sửa</button>
                        <button type="button" className="danger" onClick={() => removeComment(comment)}>Xóa</button>
                      </>
                    )}
                  </div>
                )}

                {comment.replyCount > 0 && <CommentReplies movieSlug={movieSlug} comment={comment} />}
              </div>
            </article>
          ))}
        </div>
      )}

      {page < totalPages && (
        <button className="movie-comments-load" type="button" onClick={() => loadComments(page + 1)}>Tải thêm bình luận</button>
      )}
    </section>
  )
}

function CommentReplies({ movieSlug, comment }) {
  const [replies, setReplies] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)

  async function loadReplies(nextPage = 1) {
    const data = await accountApi.getCommentReplies(movieSlug, comment.id, nextPage, 20)
    setReplies(nextPage === 1 ? data.items : (current) => [...current, ...data.items])
    setPage(data.page)
    setTotalPages(data.totalPages)
    setLoaded(true)
  }

  return (
    <div className="movie-comment-replies">
      {!loaded ? (
        <button type="button" onClick={() => loadReplies(1)}>Xem {comment.replyCount} phản hồi</button>
      ) : (
        <>
          {replies.map((reply) => (
            <article className="movie-comment reply" key={reply.id}>
              <div className="movie-comment-avatar">{reply.userName.charAt(0).toUpperCase()}</div>
              <div className="movie-comment-body">
                <div className="movie-comment-meta"><strong>{reply.userName}</strong><span>{formatDate(reply.createdAt)}</span></div>
                <p>{reply.content}</p>
              </div>
            </article>
          ))}
          {page < totalPages && <button type="button" onClick={() => loadReplies(page + 1)}>Tải thêm phản hồi</button>}
        </>
      )}
    </div>
  )
}
