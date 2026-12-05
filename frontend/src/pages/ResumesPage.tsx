import axios from "axios";
import { FormEvent, useState } from "react";
import { UploadDropzone } from "../components/UploadDropzone";
import {
  MAX_RESUME_SIZE_BYTES,
  MAX_RESUME_SIZE_MB,
  MAX_RESUME_TITLE_LENGTH,
  getResumeUploadErrorMessage,
  uploadResume,
} from "../api/resumes";

type Props = {
  onBackToDashboard?: () => void;
  onUnauthorized?: (message: string) => void;
};

const PDF_SIGNATURE = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-

async function hasPdfSignature(file: File): Promise<boolean> {
  if (file.size < PDF_SIGNATURE.length) {
    return false;
  }
  const buffer = await file.slice(0, PDF_SIGNATURE.length).arrayBuffer();
  const bytes = new Uint8Array(buffer);
  return PDF_SIGNATURE.every((expectedByte, index) => bytes[index] === expectedByte);
}

export function ResumesPage({ onBackToDashboard, onUnauthorized }: Props) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<{
    message: string;
    resumeId: string;
    status: string;
  } | null>(null);

  async function validateFile(file: File | null): Promise<string | null> {
    if (!file) {
      return "Please select a PDF resume to upload.";
    }

    if (file.size > MAX_RESUME_SIZE_BYTES) {
      return `Resume must be ${MAX_RESUME_SIZE_MB} MB or smaller.`;
    }

    if (file.type && file.type !== "application/pdf") {
      return "Only PDF files are allowed.";
    }

    try {
      const validSignature = await hasPdfSignature(file);
      if (!validSignature) {
        return "The selected file is not a valid PDF.";
      }
    } catch {
      // If browser cannot read slice, defer to backend validation
    }

    return null;
  }

  function validateTitle(rawTitle: string, file: File | null): string | null {
    const trimmed = rawTitle.trim();
    if (trimmed.length > MAX_RESUME_TITLE_LENGTH) {
      return `Resume title must be ${MAX_RESUME_TITLE_LENGTH} characters or fewer.`;
    }
    if (!trimmed && file) {
      const fallbackTitle = file.name.replace(/\.pdf$/i, "").trim();
      if (!fallbackTitle) {
        return "Please enter a resume title.";
      }
    }
    return null;
  }

  async function handleFileSelect(file: File | null) {
    setServerError(null);
    setSuccessResult(null);
    setUploadProgress(0);

    if (!file) {
      setSelectedFile(null);
      setValidationError(null);
      return;
    }

    setSelectedFile(file);
    const fileError = await validateFile(file);
    setValidationError(fileError);
  }

  function handleTitleChange(value: string) {
    setTitle(value);
    setServerError(null);
    setSuccessResult(null);
    if (validationError && selectedFile) {
      const titleError = validateTitle(value, selectedFile);
      if (!titleError) {
        setValidationError(null);
      }
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    // Prevent duplicate submissions while an upload is in progress
    if (isUploading) return;

    setServerError(null);
    setSuccessResult(null);

    const fileError = await validateFile(selectedFile);
    if (fileError) {
      setValidationError(fileError);
      return;
    }

    const titleError = validateTitle(title, selectedFile);
    if (titleError) {
      setValidationError(titleError);
      return;
    }

    if (!selectedFile) return;

    setValidationError(null);
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const response = await uploadResume({
        file: selectedFile,
        title,
        onProgress: (percent) => setUploadProgress(percent),
      });

      setUploadProgress(100);
      setSuccessResult({
        message: response.message || "Resume uploaded successfully.",
        resumeId: response.data.resumeId,
        status: response.data.status,
      });
      setSelectedFile(null);
      setTitle("");
    } catch (error: unknown) {
      setUploadProgress(0);
      const message = getResumeUploadErrorMessage(error);
      if (axios.isAxiosError(error) && error.response?.status === 401 && onUnauthorized) {
        onUnauthorized(message);
        return;
      }
      setServerError(message);
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="auth-wrapper" style={{ alignItems: "flex-start", paddingTop: "3rem" }}>
      <div style={{ width: "100%", maxWidth: "680px" }}>
        {/* Top Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "1.5rem",
            gap: "1rem",
          }}
        >
          <div className="brand-header">
            <div className="brand-logo-icon" aria-hidden="true">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 2L2 7l10 5 10-5-10-5z" />
                <path d="M2 17l10 5 10-5" />
                <path d="M2 12l10 5 10-5" />
              </svg>
            </div>
            <span className="brand-name">CareerAI</span>
          </div>

          {onBackToDashboard && (
            <button
              type="button"
              className="auth-link-btn"
              onClick={onBackToDashboard}
              disabled={isUploading}
            >
              Back to Dashboard
            </button>
          )}
        </div>

        {/* Upload Card */}
        <div className="signin-card">
          <div className="signin-header">
            <h1 className="signin-title">Upload your resume</h1>
            <p className="signin-subtitle">
              Upload a PDF resume (max {MAX_RESUME_SIZE_MB} MB) to analyze ATS compatibility and match it against target roles.
            </p>
          </div>

          {successResult && (
            <div className="alert-success" role="status">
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
                <polyline points="20 6 9 17 4 12" />
              </svg>
              <div>
                <div style={{ fontWeight: 600 }}>{successResult.message}</div>
                <div style={{ fontSize: "0.8125rem", marginTop: "0.2rem" }}>
                  Resume ID: <code>{successResult.resumeId}</code> · Status:{" "}
                  <strong>{successResult.status}</strong>
                </div>
              </div>
            </div>
          )}

          {(validationError || serverError) && (
            <div className="alert-error" role="alert">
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
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              <span>{validationError || serverError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="signin-form">
            <div className="form-group">
              <label htmlFor="resume-title" className="form-label">
                Resume title <span style={{ color: "#64748b", fontWeight: 400 }}>(optional)</span>
              </label>
              <input
                id="resume-title"
                type="text"
                name="title"
                className="form-input"
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                disabled={isUploading}
                maxLength={MAX_RESUME_TITLE_LENGTH}
                placeholder="e.g. Senior Backend Engineer Resume"
              />
              <span style={{ fontSize: "0.75rem", color: "#64748b", marginTop: "0.35rem" }}>
                If left blank, your PDF filename will be used as the title.
              </span>
            </div>

            <div className="form-group">
              <span className="form-label">Resume file</span>
              <UploadDropzone
                selectedFile={selectedFile}
                onFileSelect={handleFileSelect}
                disabled={isUploading}
                hasError={!!validationError}
                maxSizeMb={MAX_RESUME_SIZE_MB}
              />
            </div>

            {isUploading && (
              <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "0.8125rem",
                    fontWeight: 600,
                    color: "#0f172a",
                  }}
                >
                  <span>Uploading resume…</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Resume upload progress"
                  aria-valuenow={uploadProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="preview-progress-bar"
                >
                  <div
                    style={{
                      height: "100%",
                      width: `${uploadProgress}%`,
                      background: "linear-gradient(90deg, #625cf6 0%, #4338ca 100%)",
                      borderRadius: "9999px",
                      transition: "width 0.15s ease",
                    }}
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="btn-primary"
              disabled={isUploading || !selectedFile || !!validationError}
            >
              {isUploading ? (
                <>
                  <span className="spinner" aria-hidden="true" />
                  Uploading ({uploadProgress}%)…
                </>
              ) : serverError ? (
                "Retry Upload"
              ) : (
                "Upload Resume"
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

