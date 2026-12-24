import { useState, type FormEvent } from 'react';
import { api } from '../../../api/endpoints';
import { messageOf } from '../../../api/client';
import { Button, ErrorText } from '../../../components/ui';
import { useLoad } from '../../../lib/useLoad';

interface CommentsSectionProps {
  tripId: string;
  suggestionId: string;
  onPosted: () => void;
}

export function CommentsSection({ tripId, suggestionId, onPosted }: CommentsSectionProps) {
  const comments = useLoad(() => api.listComments(tripId, suggestionId), suggestionId);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function post(event: FormEvent) {
    event.preventDefault();
    const text = body.trim();
    if (!text) return;
    setBusy(true);
    setError(null);
    try {
      await api.addComment(tripId, suggestionId, text);
      setBody('');
      comments.reload();
      onPosted();
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {comments.loading && !comments.data && <p className="text-sm text-ink-muted">Loading comments…</p>}
      {comments.error && <ErrorText>{comments.error}</ErrorText>}
      {comments.data?.length === 0 && <p className="text-sm text-ink-muted">No comments yet.</p>}
      <ul className="flex flex-col gap-3">
        {comments.data?.map((comment) => (
          <li key={comment.id} className="text-sm">
            <p>
              <span className="font-medium">{comment.author.displayName}</span>{' '}
              <span className="text-xs text-ink-muted">{new Date(comment.createdAt).toLocaleDateString()}</span>
            </p>
            <p className="whitespace-pre-wrap text-ink/90">{comment.body}</p>
          </li>
        ))}
      </ul>

      <form className="flex flex-col gap-2" onSubmit={post}>
        <label className="flex flex-col gap-1.5 text-sm">
          <span className="font-medium">Add a comment</span>
          <textarea
            className="min-h-20 rounded-xl border border-border bg-surface px-3 py-2 text-base outline-none focus:border-primary"
            maxLength={2000}
            value={body}
            onChange={(event) => setBody(event.target.value)}
          />
        </label>
        {error && <ErrorText>{error}</ErrorText>}
        <Button type="submit" variant="secondary" disabled={busy || !body.trim()}>
          Post comment
        </Button>
      </form>
    </div>
  );
}
