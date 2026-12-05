import { ChangeEvent, DragEvent, KeyboardEvent, useRef, useState } from "react";

type Props = {
  selectedFile: File | null;
  onFileSelect: (file: File | null) => void;
  disabled?: boolean;
  hasError?: boolean;
  maxSizeMb: number;
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  const kb = bytes / 1024;
  if (kb < 1024) {
    return `${kb.toFixed(1)} KB`;
  }
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function UploadDropzone({
  selectedFile,
  onFileSelect,
  disabled = false,
  hasError = false,
  maxSizeMb,
}: Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  function openFilePicker() {
    if (disabled) return;
    inputRef.current?.click();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (disabled) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openFilePicker();
    }
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (file) {
      onFileSelect(file);
    }
    // Reset input value so re-selecting the same file still triggers onChange
    event.target.value = "";
  }

  function handleDragEnter(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    dragDepthRef.current += 1;
    setIsDragging(true);
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = "copy";
    }
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (disabled) return;
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDragging(false);
    if (disabled) return;

    const droppedFile = event.dataTransfer?.files?.[0] ?? null;
    if (droppedFile) {
      onFileSelect(droppedFile);
    }
  }

  const borderColor = hasError
    ? "#ef4444"
    : isDragging
    ? "#625cf6"
    : selectedFile
    ? "#a5b4fc"
    : "#cbd5e1";

  const backgroundColor = isDragging
    ? "#eef2ff"
    : selectedFile
    ? "#f8fafc"
    : "#ffffff";

  return (
    <div>
      <input
        ref={inputRef}
        id="resume-file-input"
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleInputChange}
        disabled={disabled}
        aria-label="Choose PDF resume file"
        style={{ display: "none" }}
      />

      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        className="upload-dropzone"
        aria-label={
          selectedFile
            ? `Selected file ${selectedFile.name}, ${formatFileSize(selectedFile.size)}. Press Enter or Space to replace.`
            : `Upload PDF resume. Drag and drop or press Enter to browse files. Maximum size ${maxSizeMb} MB.`
        }
        aria-disabled={disabled}
        onClick={openFilePicker}
        onKeyDown={handleKeyDown}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={{
          border: `2px dashed ${borderColor}`,
          borderRadius: "12px",
          backgroundColor,
          padding: "2rem 1.5rem",
          textAlign: "center",
          cursor: disabled ? "not-allowed" : "pointer",
          opacity: disabled ? 0.65 : 1,
          transition: "border-color 0.15s ease, background-color 0.15s ease, box-shadow 0.15s ease",
          boxShadow: isDragging ? "0 0 0 4px rgba(98, 92, 246, 0.12)" : undefined,
        }}
      >
        <div
          style={{
            width: "48px",
            height: "48px",
            borderRadius: "12px",
            backgroundColor: isDragging ? "#625cf6" : "#eef2ff",
            color: isDragging ? "#ffffff" : "#625cf6",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            marginBottom: "0.85rem",
            transition: "background-color 0.15s ease, color 0.15s ease",
          }}
          aria-hidden="true"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
        </div>

        <p
          style={{
            margin: "0 0 0.35rem 0",
            fontSize: "0.95rem",
            fontWeight: 600,
            color: "#0f172a",
          }}
        >
          {isDragging
            ? "Drop your PDF resume here"
            : selectedFile
            ? "Click or drag another PDF to replace"
            : "Drag and drop your PDF resume here"}
        </p>

        <p
          style={{
            margin: 0,
            fontSize: "0.8125rem",
            color: "#64748b",
          }}
        >
          or{" "}
          <span style={{ color: "#625cf6", fontWeight: 600 }}>
            browse from your computer
          </span>{" "}
          (PDF only, up to {maxSizeMb} MB)
        </p>
      </div>

      {selectedFile && (
        <div
          style={{
            marginTop: "0.85rem",
            padding: "0.75rem 1rem",
            borderRadius: "10px",
            border: "1px solid #e2e8f0",
            backgroundColor: "#f8fafc",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "0.75rem",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", minWidth: 0 }}>
            <div
              aria-hidden="true"
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "8px",
                backgroundColor: "#eef2ff",
                color: "#625cf6",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
              </svg>
            </div>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: "0.875rem",
                  fontWeight: 600,
                  color: "#0f172a",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
                title={selectedFile.name}
              >
                {selectedFile.name}
              </div>
              <div style={{ fontSize: "0.75rem", color: "#64748b" }}>
                {formatFileSize(selectedFile.size)}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexShrink: 0 }}>
            <button
              type="button"
              onClick={openFilePicker}
              disabled={disabled}
              style={{
                background: "#ffffff",
                border: "1px solid #cbd5e1",
                borderRadius: "6px",
                padding: "0.35rem 0.65rem",
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "#0f172a",
                cursor: disabled ? "not-allowed" : "pointer",
              }}
            >
              Replace
            </button>
            <button
              type="button"
              onClick={() => onFileSelect(null)}
              disabled={disabled}
              aria-label={`Remove ${selectedFile.name}`}
              style={{
                background: "#ffffff",
                border: "1px solid #fecaca",
                borderRadius: "6px",
                padding: "0.35rem 0.65rem",
                fontSize: "0.75rem",
                fontWeight: 600,
                color: "#dc2626",
                cursor: disabled ? "not-allowed" : "pointer",
              }}
            >
              Remove
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

