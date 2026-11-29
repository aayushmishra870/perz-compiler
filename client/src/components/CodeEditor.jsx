import Editor from "@monaco-editor/react";

/**
 * CodeEditor Component
 * Wraps the Monaco Editor (the same editor engine used by VS Code).
 *
 * Props:
 * - language: Monaco language identifier (e.g., "javascript", "python", "cpp")
 * - value: Current source code string
 * - onChange: Callback fired when the user edits the code
 * - readOnly: Optional boolean to disable editing (used on public share pages)
 */
export default function CodeEditor({ language, value, onChange, readOnly = false }) {
  return (
    <div className="h-full min-h-[380px] w-full overflow-hidden rounded-lg border border-slate-800 bg-[#1e1e1e]">
      <Editor
        height="100%"
        language={language}
        value={value}
        theme="vs-dark"
        onChange={(newValue) => onChange && onChange(newValue ?? "")}
        options={{
          readOnly,
          fontSize: 14,
          minimap: { enabled: false }, // Keeps UI clean on smaller screens
          scrollBeyondLastLine: false,
          automaticLayout: true, // Resizes cleanly when container changes
          tabSize: 2,
          wordWrap: "on",
        }}
      />
    </div>
  );
}
