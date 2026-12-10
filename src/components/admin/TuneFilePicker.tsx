'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { FileMusic, RotateCcw, Upload, X } from 'lucide-react';

export type CurrentTuneFile = { name: string; href: string };

type TuneFilePickerProps = {
  label: string;
  accept: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
  /** Short line under the label that says what this file is for. */
  hint?: ReactNode;
  /** Shown in an amber box, e.g. when the chosen file type will not display on the page. */
  warning?: string | null;
  /** The file already saved on the tune, if any. */
  current?: CurrentTuneFile | null;
  /** True when the saved file is marked to be removed on save. */
  removeCurrent?: boolean;
  onRemoveCurrentChange?: (remove: boolean) => void;
  disabled?: boolean;
};

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** A click-or-drop file field that shows the saved file, the new choice, and lets either be cleared. */
export function TuneFilePicker({
  label,
  accept,
  file,
  onFileChange,
  hint,
  warning,
  current,
  removeCurrent = false,
  onRemoveCurrentChange,
  disabled = false,
}: TuneFilePickerProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const choose = (next: File | null) => {
    onFileChange(next);
    if (next && removeCurrent) onRemoveCurrentChange?.(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  const showCurrent = Boolean(current) && !file;

  return (
    <div>
      <label htmlFor={inputId} className="block text-sm font-medium text-gray-700">
        {label}
      </label>
      {hint ? <p className="mt-1 text-sm text-gray-600">{hint}</p> : null}

      {showCurrent && current ? (
        <div
          className={`mt-3 flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3 text-sm ${
            removeCurrent ? 'border-red-200 bg-red-50' : 'border-gray-200 bg-gray-50'
          }`}
        >
          <FileMusic className="h-5 w-5 shrink-0 text-gray-500" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-wide text-gray-500">
              {removeCurrent ? 'Will be removed when you save' : 'Current file'}
            </p>
            <a
              href={current.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`block truncate font-medium text-gray-900 underline-offset-2 hover:underline ${
                removeCurrent ? 'line-through' : ''
              }`}
            >
              {current.name}
            </a>
          </div>
          {onRemoveCurrentChange ? (
            removeCurrent ? (
              <button
                type="button"
                onClick={() => onRemoveCurrentChange(false)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-gray-700 hover:bg-white"
                disabled={disabled}
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
                Undo
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onRemoveCurrentChange(true)}
                className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-red-700 hover:bg-red-50"
                disabled={disabled}
              >
                <X className="h-4 w-4" aria-hidden />
                Remove
              </button>
            )
          ) : null}
        </div>
      ) : null}

      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        className="sr-only"
        disabled={disabled}
        onChange={(event) => choose(event.target.files?.[0] ?? null)}
      />

      {file ? (
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm">
          <FileMusic className="h-5 w-5 shrink-0 text-amber-700" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-wide text-amber-800">
              {current ? 'New file, replaces the current one when you save' : 'New file, uploads when you save'}
            </p>
            <p className="truncate font-medium text-gray-900">
              {file.name} <span className="font-normal text-gray-600">({formatSize(file.size)})</span>
            </p>
          </div>
          <label
            htmlFor={inputId}
            className="cursor-pointer rounded-md px-2 py-1 font-medium text-gray-700 hover:bg-white"
          >
            Change
          </label>
          <button
            type="button"
            onClick={() => choose(null)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-medium text-gray-700 hover:bg-white"
            disabled={disabled}
            aria-label={`Clear ${file.name}`}
          >
            <X className="h-4 w-4" aria-hidden />
            Clear
          </button>
        </div>
      ) : (
        <label
          htmlFor={inputId}
          onDragOver={(event) => {
            event.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (disabled) return;
            const dropped = event.dataTransfer.files?.[0];
            if (dropped) choose(dropped);
          }}
          className={`mt-3 flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-4 py-6 text-center transition-colors ${
            dragging ? 'border-amber-500 bg-amber-50' : 'border-gray-300 hover:border-amber-500'
          }`}
        >
          <Upload className="mb-2 h-8 w-8 text-gray-400" aria-hidden />
          <span className="font-medium text-gray-800">
            {current && !removeCurrent ? 'Click or drop a file to replace it' : 'Click or drop a file'}
          </span>
          <span className="mt-1 text-xs text-gray-500">{accept.split(',').filter((part) => part.startsWith('.')).join(', ')}</span>
        </label>
      )}

      {warning ? (
        <p role="status" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          {warning}
        </p>
      ) : null}
    </div>
  );
}
