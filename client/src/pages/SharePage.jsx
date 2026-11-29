import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import Editor from "@monaco-editor/react";
import { Heart, MessageCircle, Send, Trash2, Loader2 } from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

/** Language → Monaco language id mapping */
const MONACO_LANG = {
  javascript: "javascript",
  python: "python",
  cpp: "cpp",
  c: "c",
  java: "java",
};

/**
 * SharePage Component
 * Public read-only view of a shared project identified by its unique shareId.
 *
 * Features:
 * - Read-only Monaco editor showing the first file's code
 * - Like button (requires login)
 * - Comments section: view, post, and delete comments
 */
export default function SharePage() {
  const { shareId } = useParams();
  const { user } = useAuth();

  const [project, setProject] = useState(null);
  const [files, setFiles] = useState([]);
  const [activeFile, setActiveFile] = useState(null);
  const [comments, setComments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Like state
  const [liked, setLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(0);

  // Comment form state
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [commentError, setCommentError] = useState("");

  /** Load shared project data via public route GET /api/projects/share/:shareId */
  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await api.get(`/projects/share/${shareId}`);
        setProject(data);
        setFiles(data.files || []);
        setActiveFile(data.files?.[0] || null);
        setComments(data.comments || []);
        setLikesCount(data.likesCount ?? 0);
      } catch (err) {
        const status = err.response?.status;
        if (status === 403) {
          setError("This project is private and cannot be viewed via share link.");
        } else if (status === 404) {
          setError("Shared project not found.");
        } else {
          setError(err.response?.data?.message || "Failed to load shared project.");
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [shareId]);

  /** Toggle like via POST /api/projects/:projectId/like */
  const handleLike = async () => {
    if (!user) return;
    try {
      const { data } = await api.post(`/projects/${project._id}/like`);
      setLiked(data.liked);
      setLikesCount(data.likesCount);
    } catch (err) {
      console.error("Like failed:", err.message);
    }
  };

  /** Post a new comment via POST /api/projects/:projectId/comments */
  const handlePostComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setPostingComment(true);
    setCommentError("");
    try {
      const { data } = await api.post(`/projects/${project._id}/comments`, {
        text: commentText.trim(),
      });
      setComments((prev) => [data, ...prev]);
      setCommentText("");
    } catch (err) {
      setCommentError(err.response?.data?.message || "Failed to post comment");
    } finally {
      setPostingComment(false);
    }
  };

  /** Delete a comment via DELETE /api/projects/:projectId/comments/:commentId */
  const handleDeleteComment = async (commentId) => {
    try {
      await api.delete(`/projects/${project._id}/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
    } catch (err) {
      console.error("Delete comment failed:", err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center text-slate-400">
        <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading project…
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto mt-12 max-w-lg rounded-xl border border-rose-500/30 bg-slate-900 p-8 text-center text-rose-400">
        {error}
      </div>
    );
  }

  const monacoLang = MONACO_LANG[activeFile?.language] || "plaintext";

  return (
    <div className="mx-auto max-w-6xl p-4 sm:p-6">
      {/* Project header */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-white">{project.title}</h1>
          {project.description && (
            <p className="mt-1 text-sm text-slate-400">{project.description}</p>
          )}
          <p className="mt-1 text-xs text-slate-500">
            by{" "}
            <span className="font-medium text-slate-300">
              {project.owner?.username || project.owner?.name}
            </span>{" "}
            · {project.language}
          </p>
        </div>

        {/* Like button */}
        <button
          onClick={handleLike}
          disabled={!user}
          title={user ? "Like this project" : "Login to like"}
          className={`flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition ${
            liked
              ? "border-rose-500/40 bg-rose-500/10 text-rose-400"
              : "border-slate-700 bg-slate-900 text-slate-300 hover:border-rose-500/40 hover:text-rose-400"
          } ${!user ? "cursor-not-allowed opacity-60" : ""}`}
        >
          <Heart className="h-4 w-4" fill={liked ? "currentColor" : "none"} />
          <span>{likesCount}</span>
        </button>
      </div>

      {/* File selector tabs */}
      {files.length > 1 && (
        <div className="mb-3 flex gap-2 overflow-x-auto">
          {files.map((file) => (
            <button
              key={file._id}
              onClick={() => setActiveFile(file)}
              className={`shrink-0 rounded-md border px-3 py-1 text-xs font-medium transition ${
                activeFile?._id === file._id
                  ? "border-indigo-500 bg-indigo-600/20 text-indigo-300"
                  : "border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200"
              }`}
            >
              {file.filename}
            </button>
          ))}
        </div>
      )}

      {/* Read-only Monaco Editor */}
      <div className="mb-6 h-[420px] overflow-hidden rounded-xl border border-slate-800">
        {activeFile ? (
          <Editor
            height="100%"
            language={monacoLang}
            value={activeFile.content || ""}
            theme="vs-dark"
            options={{
              readOnly: true,
              fontSize: 14,
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              automaticLayout: true,
              tabSize: 2,
              wordWrap: "on",
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center text-slate-500">
            No files in this project.
          </div>
        )}
      </div>

      {/* ── Comments Section ── */}
      <div className="rounded-xl border border-slate-800 bg-slate-900 p-5">
        <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-200">
          <MessageCircle className="h-4 w-4 text-indigo-400" />
          Comments ({comments.length})
        </h2>

        {/* Post a comment (logged-in users only) */}
        {user ? (
          <form onSubmit={handlePostComment} className="mb-5">
            {commentError && (
              <p className="mb-2 text-xs text-rose-400">{commentError}</p>
            )}
            <div className="flex gap-2">
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment…"
                maxLength={500}
                className="flex-1 rounded-md border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={postingComment || !commentText.trim()}
                className="flex items-center gap-1.5 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
                {postingComment ? "…" : "Post"}
              </button>
            </div>
          </form>
        ) : (
          <p className="mb-4 text-sm text-slate-500">
            <a href="/login" className="text-indigo-400 hover:underline">Login</a> to post a comment.
          </p>
        )}

        {/* Comment list */}
        {comments.length === 0 ? (
          <p className="text-sm text-slate-500">No comments yet. Be the first!</p>
        ) : (
          <ul className="space-y-3">
            {comments.map((comment) => {
              const isAuthor = user?._id === comment.userId?._id;
              const isProjectOwner = user?._id === project.owner?._id;

              return (
                <li
                  key={comment._id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950 p-3"
                >
                  <div className="min-w-0">
                    <div className="mb-1 flex items-center gap-2">
                      <span className="text-xs font-semibold text-indigo-300">
                        @{comment.userId?.username || comment.userId?.name || "unknown"}
                      </span>
                      <span className="text-xs text-slate-600">
                        {new Date(comment.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-slate-300 break-words">{comment.text}</p>
                  </div>

                  {/* Delete (comment author or project owner can delete) */}
                  {(isAuthor || isProjectOwner) && (
                    <button
                      onClick={() => handleDeleteComment(comment._id)}
                      title="Delete comment"
                      className="shrink-0 rounded p-1 text-slate-500 transition hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
