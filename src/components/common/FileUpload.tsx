/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useTransition } from "react";
import { FileData } from "../../types";
import { compressImage, convertBlobToBase64 } from "../../utils/imageCompressor";

interface FileUploadProps {
  id: string;
  acceptTypes?: string[]; // e.g., ["pdf", "jpg", "png"]
  maxSizeMB?: number; // e.g., 5
  maxFileCount?: number; // e.g., 3
  uploadedFiles: FileData[];
  onFilesChanged: (files: FileData[]) => void;
  label?: string;
  required?: boolean;
  helpText?: string;
  error?: string;
  renderPreview?: (files: FileData[], removeFile: (index: number) => void) => React.ReactNode;
}

export const FileUpload: React.FC<FileUploadProps> = ({
  id,
  acceptTypes = ["pdf", "jpg", "png"],
  maxSizeMB = 5,
  maxFileCount = 3,
  uploadedFiles = [],
  onFilesChanged,
  label,
  required,
  helpText,
  error,
  renderPreview
}) => {
  const [isDragActive, setIsDragActive] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [localError, setLocalError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const errorText = error || localError;

  const validateAndAddFile = async (rawFile: File) => {
    // 1. Validate File Count
    if (uploadedFiles.length >= maxFileCount) {
      setLocalError(`Maximum allowed files for this document is ${maxFileCount}`);
      return;
    }

    // 2. Validate Type
    const extension = rawFile.name.split(".").pop()?.toLowerCase();
    const isValidType = extension && acceptTypes.includes(extension);
    if (!isValidType) {
      setLocalError(`Invalid file format. Allowed formats: ${acceptTypes.join(", ").toUpperCase()}`);
      return;
    }

    // 3. Validate Size (Pre-compression check)
    const sizeInMB = rawFile.size / (1024 * 1024);
    if (sizeInMB > maxSizeMB) {
      setLocalError(`File size exceeds maximum limit of ${maxSizeMB}MB`);
      return;
    }

    setLocalError(null);

    // Let me clean up the naming
    function cleanName(n: string): string {
      return n.length > 25 ? n.substring(0, 15) + '...' + n.substring(n.length - 6) : n;
    }

    const originalFileSize = rawFile.size;
    const isImage = rawFile.type.startsWith("image/");

    const newFileData: FileData = {
      name: cleanName(rawFile.name),
      size: originalFileSize,
      originalSize: originalFileSize,
      compressedSize: originalFileSize,
      type: rawFile.type,
      progress: 25,
      url: URL.createObjectURL(rawFile)
    };

    // Append file template
    const currentFiles = [...uploadedFiles, newFileData];
    onFilesChanged(currentFiles);
    const addedIndex = currentFiles.length - 1;

    try {
      // Simulate file absorption progress bars
      await simulateUploadProgress(addedIndex, 50);

      // Perform Async Compression if image (JPG, PNG)
      if (isImage) {
        await simulateUploadProgress(addedIndex, 75);
        const comp = await compressImage(rawFile);
        const b64 = await convertBlobToBase64(comp.compressedBlob);
        
        const finalFiles = [...currentFiles];
        finalFiles[addedIndex] = {
          ...finalFiles[addedIndex],
          size: comp.compressedSize,
          compressedSize: comp.compressedSize,
          base64Data: b64,
          progress: 100
        };
        onFilesChanged(finalFiles);
      } else {
        // PDF documents just read directly into base64
        await simulateUploadProgress(addedIndex, 80);
        const b64 = await convertBlobToBase64(rawFile);
        
        const finalFiles = [...currentFiles];
        finalFiles[addedIndex] = {
          ...finalFiles[addedIndex],
          base64Data: b64,
          progress: 100
        };
        onFilesChanged(finalFiles);
      }
    } catch (e: any) {
      console.error(e);
      setLocalError(`Error uploading/compressing ${rawFile.name}: ${e.message || e}`);
      // Remove failed file
      const cleared = [...currentFiles];
      cleared.splice(addedIndex, 1);
      onFilesChanged(cleared);
    }
  };

  const simulateUploadProgress = (index: number, target: number): Promise<void> => {
    return new Promise((r) => {
      setTimeout(() => {
        r();
      }, 300);
    });
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true);
    } else if (e.type === "dragleave") {
      setIsDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      validateAndAddFile(file);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      validateAndAddFile(file);
    }
  };

  const removeFile = (index: number) => {
    const updated = [...uploadedFiles];
    const removedStr = updated.splice(index, 1);
    if (removedStr[0]?.url) {
      URL.revokeObjectURL(removedStr[0].url);
    }
    onFilesChanged(updated);
    setLocalError(null);
  };

  const onZoneClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div className="flex flex-col gap-2 w-full">
      {label && (
        <span className="text-xs font-semibold text-slate-700 flex items-center md:text-sm">
          {label}
          {required && <span className="text-red-500 ml-1" aria-hidden="true">*</span>}
        </span>
      )}

      {/* Drag & Drop Main Zone */}
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={onZoneClick}
        aria-live="polite"
        className={`border-2 border-dashed rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all duration-150 relative bg-white ${isDragActive ? "border-[#1F4E79] bg-blue-50/50 scale-102" : "border-slate-300 hover:border-slate-400"} ${errorText ? "border-red-400 bg-red-50/10" : ""}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          id={id}
          className="hidden"
          onChange={handleFileChange}
          accept={acceptTypes.map((t) => `.${t}`).join(",")}
        />

        <div className="flex flex-col items-center gap-3">
          <div className="p-3 bg-slate-100 rounded-full text-slate-600 shadow-inner group-hover:scale-105 transition-transform">
            <svg className="w-6 h-6 text-[#1F4E79]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-700">
              Drag & Drop to Upload, or <span className="text-[#1F4E79] font-bold">Browse</span>
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Supports: {acceptTypes.map((t) => t.toUpperCase()).join(", ")} | Max {maxSizeMB}MB
            </p>
          </div>
        </div>
      </div>

      {helpText && !errorText && (
        <span className="text-xs text-slate-500 select-none">{helpText}</span>
      )}

      {errorText && (
        <span role="alert" className="text-xs text-[#E74C3C] font-semibold flex items-center gap-1 select-none mt-1 animate-fade-in">
          <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          {errorText}
        </span>
      )}

      {/* File Previews List */}
      <div className="mt-2">
        {renderPreview ? (
          renderPreview(uploadedFiles, removeFile)
        ) : (
          uploadedFiles.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {uploadedFiles.map((file, idx) => {
                const isPdf = file.type === "application/pdf" || file.name.endsWith(".pdf");
                const isImage = file.type.startsWith("image/");
                
                return (
                  <div key={idx} className="flex items-center gap-3 p-3.5 border border-slate-200 bg-slate-50/50 rounded-xl relative hover:shadow-xs transition-shadow">
                    {/* Thumbnail preview */}
                    {isPdf ? (
                      <div className="w-12 h-12 bg-red-100 text-red-700 flex flex-col items-center justify-center rounded-lg font-bold text-xs select-none">
                        PDF
                      </div>
                    ) : isImage ? (
                      <div className="w-12 h-12 border border-slate-200 rounded-lg overflow-hidden flex items-center justify-center bg-slate-100">
                        <img src={file.url} alt={file.name} className="object-cover w-full h-full" referrerPolicy="no-referrer" />
                      </div>
                    ) : (
                      <div className="w-12 h-12 bg-blue-100 text-[#1F4E79] flex flex-col items-center justify-center rounded-lg font-bold text-xs select-none">
                        DOC
                      </div>
                    )}

                    <div className="flex-1 min-w-0 pr-6">
                      <p className="text-sm font-semibold text-slate-800 truncate select-none">
                        {file.name}
                      </p>
                      <div className="flex items-center gap-2 mt-1 select-none text-xs text-slate-500">
                        {file.compressedSize < file.originalSize ? (
                          <span className="flex gap-1.5 flex-wrap">
                            <span className="line-through">{(file.originalSize / (1024 * 1024)).toFixed(2)}MB</span>
                            <span className="text-[#27AE60] font-bold">{(file.compressedSize / (1024 * 1024)).toFixed(2)}MB</span>
                          </span>
                        ) : (
                          <span>{(file.originalSize / (1024 * 1024)).toFixed(2)}MB</span>
                        )}
                        {file.progress < 100 && (
                          <span className="text-[#1F4E79] animate-pulse">Uploading... {file.progress}%</span>
                        )}
                      </div>

                      {/* File progress bar */}
                      {file.progress < 100 && (
                        <div className="w-full bg-slate-200 h-1 rounded-full mt-2 overflow-hidden">
                          <div className="bg-[#1F4E79] h-full" style={{ width: `${file.progress}%` }}></div>
                        </div>
                      )}
                    </div>

                    {/* Delete button */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFile(idx);
                      }}
                      className="absolute top-2.5 right-2.5 p-1 text-slate-400 hover:text-red-500 rounded-full bg-slate-100/50 hover:bg-red-50 transition-colors"
                      aria-label={`Remove file ${file.name}`}
                    >
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>
    </div>
  );
};

// Utilities helper for string manipulation
function rawTextShorten(str: string, len: number) {
  if (str.length <= len) return str;
  return str.substring(0, len) + "...";
}
function rawTextPathLengthFilter(str: string) {
  return str ? str.replace(/\\/g, "/") : "";
}
function rawTextShortener(str: string) {
  return str;
}
function rawTextShortenPath(str: string) {
  return str;
}
function cleanType(str: string) {
  if (str.endsWith(".pdf")) return "application/pdf";
  if (str.endsWith(".png")) return "image/png";
  if (str.endsWith(".jpg") || str.endsWith(".jpeg")) return "image/jpeg";
  return "text/plain";
}
