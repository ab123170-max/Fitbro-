import React, { useEffect, useState } from 'react';
import { Download, FileCode2, X } from 'lucide-react';

interface AndroidFile {
  path: string;
  content: string;
}

interface AndroidSourceModalProps {
  open: boolean;
  onClose: () => void;
}

export const AndroidSourceModal: React.FC<AndroidSourceModalProps> = ({ open, onClose }) => {
  const [files, setFiles] = useState<AndroidFile[]>([]);
  const [selectedPath, setSelectedPath] = useState<string>('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetch('/api/android-files')
      .then((r) => r.json())
      .then((data: { files?: AndroidFile[] }) => {
        const list = data.files ?? [];
        setFiles(list);
        if (list.length > 0 && !selectedPath) {
          setSelectedPath(list[0].path);
        }
      })
      .finally(() => setLoading(false));
  }, [open, selectedPath]);

  if (!open) return null;

  const activeFile = files.find((f) => f.path === selectedPath) ?? files[0];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-6xl h-[85vh] rounded-3xl bg-white dark:bg-[#141A22] border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <FileCode2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Native Android Studio Project (Kotlin + Jetpack Compose)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Target Android 16 (API 36) · Room · DataStore · WorkManager · {files.length} source files
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/api/android-project.zip"
              download="FitPlannerAI-Android-Kotlin.zip"
              className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              Download ZIP
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close source explorer"
              className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 dark:border-slate-700 inline-flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 grid md:grid-cols-12 overflow-hidden">
          <div className="md:col-span-4 border-r border-slate-200 dark:border-slate-800 overflow-y-auto p-3 space-y-1 bg-slate-50 dark:bg-[#0B0F14]">
            {loading && <p className="text-xs text-slate-500 p-2">Loading Android Studio files...</p>}
            {files.map((f) => (
              <button
                key={f.path}
                type="button"
                onClick={() => setSelectedPath(f.path)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-mono-num truncate cursor-pointer ${
                  activeFile?.path === f.path
                    ? 'bg-emerald-600 text-white font-semibold'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                }`}
              >
                {f.path}
              </button>
            ))}
          </div>

          <div className="md:col-span-8 overflow-auto p-5 bg-slate-950 text-slate-100">
            {activeFile ? (
              <pre className="text-xs font-mono leading-relaxed whitespace-pre-wrap break-words">
                {activeFile.content}
              </pre>
            ) : (
              <p className="text-xs text-slate-400">Select a file to inspect its Kotlin or Gradle code.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
