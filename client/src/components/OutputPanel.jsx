import { Terminal } from "lucide-react";

/**
 * OutputPanel Component
 * Displays a Standard Input (stdin) box and the program's execution output/errors.
 *
 * Props:
 * - stdin: Current input string sent to the program
 * - onStdinChange: Callback to update stdin
 * - result: Execution result object { stdout, stderr, compileOutput, status, time, memory }
 * - error: Optional API or network error message
 * - isRunning: Boolean indicating if code is currently executing
 * - readOnlyInput: Optional boolean to lock stdin editing on read-only views
 */
export default function OutputPanel({
  stdin,
  onStdinChange,
  result,
  error,
  isRunning,
  readOnlyInput = false,
}) {
  return (
    <div className="flex h-full flex-col gap-3">
      {/* Standard Input (stdin) Box */}
      <div className="rounded-lg border border-slate-800 bg-slate-900 p-3">
        <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
          Standard Input (stdin)
        </label>
        <textarea
          rows={3}
          value={stdin}
          readOnly={readOnlyInput}
          onChange={(e) => onStdinChange && onStdinChange(e.target.value)}
          placeholder="Enter optional program input here..."
          className="w-full resize-none rounded border border-slate-700 bg-slate-950 p-2 font-mono text-sm text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
        />
      </div>

      {/* Output Console */}
      <div className="flex flex-1 flex-col rounded-lg border border-slate-800 bg-slate-900 p-3">
        <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <Terminal className="h-4 w-4 text-emerald-400" />
            <span>Output</span>
          </div>

          {/* Execution Status Badge */}
          {result?.status && (
            <span className="rounded bg-slate-800 px-2 py-0.5 text-xs text-slate-300">
              {result.status}
              {result.time ? ` • ${result.time}s` : ""}
            </span>
          )}
        </div>

        <div className="min-h-[200px] flex-1 overflow-auto rounded bg-slate-950 p-3 font-mono text-sm">
          {isRunning && (
            <p className="text-indigo-400">Running your code, please wait...</p>
          )}

          {!isRunning && error && (
            <pre className="whitespace-pre-wrap text-rose-400">{error}</pre>
          )}

          {!isRunning && !error && !result && (
            <p className="text-slate-500">
              Click &quot;Run Code&quot; to see your output here.
            </p>
          )}

          {!isRunning && !error && result && (
            <div className="space-y-2">
              {result.stdout && (
                <pre className="whitespace-pre-wrap text-emerald-300">
                  {result.stdout}
                </pre>
              )}
              {result.compileOutput && (
                <pre className="whitespace-pre-wrap text-amber-300">
                  {result.compileOutput}
                </pre>
              )}
              {result.stderr && (
                <pre className="whitespace-pre-wrap text-rose-400">
                  {result.stderr}
                </pre>
              )}
              {!result.stdout && !result.compileOutput && !result.stderr && (
                <p className="text-slate-500">Program finished with no output.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
