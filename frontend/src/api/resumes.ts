import axios, { AxiosProgressEvent } from "axios";
import { api } from "./client";
import { getApiErrorMessage } from "./auth";

export const MAX_RESUME_SIZE_MB = 5;
export const MAX_RESUME_SIZE_BYTES = MAX_RESUME_SIZE_MB * 1024 * 1024;
export const MAX_RESUME_TITLE_LENGTH = 150;

export interface UploadResumeResponse {
  success: boolean;
  message: string;
  data: {
    resumeId: string;
    status: string;
  };
}

export interface UploadResumeOptions {
  file: File;
  title?: string;
  onProgress?: (percent: number) => void;
}

/**
 * Extract a user-friendly error message for resume upload requests,
 * reusing the shared API error extractor and handling 413 payloads.
 */
export function getResumeUploadErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) {
      const data = error.response.data as { message?: string; error?: string } | undefined;
      if (typeof data?.error === "string" && data.error.trim()) {
        return data.error;
      }
      if (typeof data?.message === "string" && data.message.trim()) {
        return data.message;
      }
      return "Your session has expired. Please sign in again.";
    }
    if (error.response?.status === 413) {
      const data = error.response.data as { message?: string; error?: string } | undefined;
      if (typeof data?.message === "string" && data.message.trim()) {
        return data.message;
      }
      return `Resume must be ${MAX_RESUME_SIZE_MB} MB or smaller.`;
    }
  }
  return getApiErrorMessage(error);
}

/**
 * Upload a PDF resume to POST /api/resumes using multipart/form-data.
 * Reuses the shared Axios instance so Authorization headers are attached automatically.
 */
export async function uploadResume({
  file,
  title,
  onProgress,
}: UploadResumeOptions): Promise<UploadResumeResponse> {
  const formData = new FormData();
  formData.append("resumeFile", file);

  const trimmedTitle = title?.trim();
  if (trimmedTitle) {
    formData.append("title", trimmedTitle);
  }

  const { data } = await api.post<UploadResumeResponse>("/api/resumes", formData, {
    // Clear the instance's default application/json header so the browser sets
    // multipart/form-data with the proper boundary automatically.
    headers: {
      "Content-Type": undefined,
    },
    onUploadProgress: (progressEvent: AxiosProgressEvent) => {
      if (!onProgress) return;
      if (typeof progressEvent.total === "number" && progressEvent.total > 0) {
        const percent = Math.min(
          100,
          Math.round((progressEvent.loaded * 100) / progressEvent.total)
        );
        onProgress(percent);
      }
    },
  });

  return data;
}

