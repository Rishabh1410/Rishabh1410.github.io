import React, { useState, useRef } from "react";
import {
  Upload,
  Image as ImageIcon,
  Star,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Plus,
  Maximize2,
  X,
  Loader2,
  Link as LinkIcon,
} from "lucide-react";
import { processMultipleImageFiles } from "@/lib/imageUtils";
import { uploadMediaToStorage } from "@/lib/supabase";
import { showToast } from "@/lib/toast";

interface ProductImageUploadProps {
  images: string[];
  onChange: (images: string[]) => void;
}

export function ProductImageUpload({ images, onChange }: ProductImageUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [urlInput, setUrlInput] = useState("");
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (files: FileList | File[]) => {
    if (!files || files.length === 0) return;

    setIsProcessing(true);
    setProgress({ current: 0, total: files.length });

    try {
      const fileArray = Array.from(files);
      const uploadedUrls: string[] = [];

      for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i];
        setProgress({ current: i + 1, total: fileArray.length });
        const cloudUrl = await uploadMediaToStorage(file, "products");
        if (cloudUrl) {
          uploadedUrls.push(cloudUrl);
        } else {
          const [compressed] = await processMultipleImageFiles([file]);
          if (compressed) {
            uploadedUrls.push(compressed);
          }
        }
      }

      if (uploadedUrls.length > 0) {
        const nextImages = [...images, ...uploadedUrls];
        onChange(nextImages);
        showToast.success(
          "Images Uploaded",
          `Successfully processed and attached ${uploadedUrls.length} image${uploadedUrls.length > 1 ? "s" : ""} to product gallery.`,
        );
      } else {
        showToast.error("Upload Warning", "No valid image files found to upload.");
      }
    } catch (err) {
      console.error("Multi-image upload error:", err);
      showToast.error("Upload Error", "An error occurred while preparing your image files.");
    } finally {
      setIsProcessing(false);
      setProgress({ current: 0, total: 0 });
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    // 1. Direct local file drops
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
      return;
    }

    // 2. Dragged image URLs from other browser tabs or web image searches
    const uriList = e.dataTransfer.getData("text/uri-list");
    const plainText = e.dataTransfer.getData("text/plain");
    const htmlText = e.dataTransfer.getData("text/html");

    let extractedUrl = "";
    if (
      uriList &&
      (uriList.startsWith("http://") ||
        uriList.startsWith("https://") ||
        uriList.startsWith("data:image/"))
    ) {
      extractedUrl = uriList.split(/[\r\n]+/)[0].trim();
    } else if (
      plainText &&
      (plainText.startsWith("http://") ||
        plainText.startsWith("https://") ||
        plainText.startsWith("data:image/"))
    ) {
      extractedUrl = plainText.trim();
    } else if (htmlText) {
      const match = htmlText.match(/<img[^>]+src=["']([^"']+)["']/i);
      if (match && match[1]) {
        extractedUrl = match[1];
      }
    }

    if (extractedUrl) {
      onChange([...images, extractedUrl]);
      showToast.success("Image Attached", "Web image URL successfully added to gallery.");
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    // 1. Clipboard image files (screenshots, copied image files)
    if (e.clipboardData.files && e.clipboardData.files.length > 0) {
      e.preventDefault();
      handleFiles(e.clipboardData.files);
      return;
    }

    // 2. Copied image URLs
    const pastedText = e.clipboardData.getData("text").trim();
    if (
      pastedText.startsWith("http://") ||
      pastedText.startsWith("https://") ||
      pastedText.startsWith("data:image/")
    ) {
      e.preventDefault();
      onChange([...images, pastedText]);
      showToast.success("Image Pasted", "Attached image URL directly from clipboard.");
    }
  };

  const handleAddUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;

    // Support splitting by commas or newlines for multiple URLs pasted together
    const newUrls = urlInput
      .split(/[\n,]+/)
      .map((u) => u.trim())
      .filter(
        (u) =>
          u.length > 5 &&
          (u.startsWith("http://") || u.startsWith("https://") || u.startsWith("data:image/")),
      );

    if (newUrls.length === 0) {
      showToast.error(
        "Invalid URL",
        "Please provide a valid web image URL (starting with http/https).",
      );
      return;
    }

    onChange([...images, ...newUrls]);
    setUrlInput("");
    setShowUrlInput(false);
    showToast.success(
      "Images Added",
      `Added ${newUrls.length} image URL${newUrls.length > 1 ? "s" : ""} to formulation gallery.`,
    );
  };

  const handleSetPrimary = (index: number) => {
    if (index === 0) return;
    const target = images[index];
    const remaining = images.filter((_, i) => i !== index);
    onChange([target, ...remaining]);
    showToast.info("Cover Changed", "Selected image promoted to primary catalog cover.");
  };

  const handleMove = (index: number, direction: "left" | "right") => {
    const targetIndex = direction === "left" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    const next = [...images];
    const temp = next[index];
    next[index] = next[targetIndex];
    next[targetIndex] = temp;
    onChange(next);
  };

  const handleRemove = (index: number) => {
    const next = images.filter((_, i) => i !== index);
    onChange(next);
  };

  const handleClearAll = () => {
    if (confirm("Are you sure you want to remove all product images?")) {
      onChange([]);
      showToast.info("Gallery Cleared", "All images removed from formulation.");
    }
  };

  return (
    <div className="space-y-4" id="product-media-gallery-section">
      {/* Header with Title & Stats */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-2 border-b border-hairline">
        <div>
          <div className="flex items-center gap-2">
            <span className="eyebrow text-bone font-medium tracking-widest uppercase flex items-center gap-1.5">
              <ImageIcon className="w-3.5 h-3.5 text-emerald" />
              Product Media Gallery & Multiple Images *
            </span>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-charcoal border border-hairline text-bone/70">
              {images.length} {images.length === 1 ? "image" : "images"}
            </span>
          </div>
          <p className="text-[11px] text-bone/50 mt-1">
            Upload multiple high-resolution photos. 1st image is the catalog cover, 2nd is the hover
            alternate, and remainder create the customer gallery.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowUrlInput(!showUrlInput)}
            className="text-[10px] tracking-wider uppercase px-2.5 py-1 bg-charcoal/60 hover:bg-charcoal border border-hairline text-bone/70 hover:text-bone flex items-center gap-1.5 transition-colors"
          >
            <LinkIcon className="w-3 h-3 text-emerald" />
            {showUrlInput ? "Hide URL Input" : "+ Add by URL"}
          </button>

          {images.length > 0 && (
            <button
              type="button"
              onClick={handleClearAll}
              className="text-[10px] tracking-wider uppercase px-2 py-1 text-red-400 hover:text-red-300 hover:underline transition-colors"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* URL Input Form (Collapsible) */}
      {showUrlInput && (
        <div className="p-3 bg-charcoal/40 border border-hairline border-dashed space-y-2 animate-fade-in">
          <p className="eyebrow text-[9px] text-bone/60">
            Paste one or multiple web image URLs (separated by commas or line breaks):
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://images.unsplash.com/..., https://cdn.trulyroot.com/..."
              className="flex-1 bg-ink/50 border border-hairline focus:border-emerald px-3 py-1.5 text-bone font-mono text-xs outline-none"
            />
            <button
              type="button"
              onClick={handleAddUrl}
              className="px-4 py-1.5 bg-emerald hover:bg-forest text-bone text-[10px] font-bold tracking-widest uppercase transition-colors"
            >
              Add URL
            </button>
          </div>
        </div>
      )}

      {/* Main Drag-and-Drop & File Upload Area */}
      <div
        tabIndex={0}
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onPaste={handlePaste}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed p-6 sm:p-8 text-center cursor-pointer transition-all duration-300 rounded-sm outline-none focus:border-emerald/70 ${
          dragActive
            ? "border-emerald bg-emerald/10 scale-[1.005]"
            : "border-hairline hover:border-emerald/50 bg-charcoal/30 hover:bg-charcoal/50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,.jpg,.jpeg,.jfif,.pjpeg,.pjp,.png,.webp,.svg,.gif,.avif,.bmp,.tiff,.heic,.heif,.ico"
          className="hidden"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              handleFiles(e.target.files);
            }
          }}
        />

        {isProcessing ? (
          <div className="space-y-3 py-2 flex flex-col items-center">
            <Loader2 className="w-8 h-8 text-emerald animate-spin" />
            <p className="font-display text-base text-bone">
              Optimizing & uploading{" "}
              {progress.total > 0 ? `${progress.current} of ${progress.total}` : "images"}...
            </p>
            <p className="text-xs text-bone/50">
              Compressing high-resolution media for instantaneous catalog loading
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald/10 border border-emerald/30 flex items-center justify-center text-emerald">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <p className="font-display text-lg text-bone">
                Drag & drop product images here, or paste from clipboard
              </p>
              <p className="text-xs text-bone/60 mt-0.5">
                or <span className="text-emerald underline font-medium">browse local files</span>{" "}
                from your computer (Ctrl+V / Cmd+V to paste)
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 text-[10px] text-bone/40 uppercase tracking-wider font-mono">
              <span>Supports Multiple Files</span>
              <span>•</span>
              <span>JPG, PNG, WEBP, JFIF</span>
              <span>•</span>
              <span>Auto-Compressed & Resilient</span>
            </div>
          </div>
        )}
      </div>

      {/* Uploaded Images Gallery Grid */}
      {images.length > 0 && (
        <div className="space-y-2 pt-2">
          <div className="flex items-center justify-between text-[11px] text-bone/60">
            <span>Arrange & manage formulation photos ({images.length})</span>
            <span className="italic text-[10px]">
              Tip: Click "Make Cover" or use arrows to rearrange
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {images.map((imgSrc, idx) => {
              const isPrimary = idx === 0;
              const isHoverAlt = idx === 1;

              return (
                <div
                  key={`${idx}-${imgSrc.slice(0, 32)}`}
                  className={`group relative bg-charcoal border overflow-hidden transition-all duration-200 flex flex-col ${
                    isPrimary
                      ? "border-emerald ring-1 ring-emerald/40"
                      : isHoverAlt
                        ? "border-amber-400/50"
                        : "border-hairline hover:border-bone/40"
                  }`}
                >
                  {/* Position / Role Badge */}
                  <div className="absolute top-2 left-2 z-10">
                    {isPrimary ? (
                      <span className="flex items-center gap-1 bg-emerald text-charcoal font-bold text-[9px] uppercase tracking-widest px-2 py-0.5 shadow-md">
                        <Star className="w-2.5 h-2.5 fill-charcoal text-charcoal" /> Cover
                      </span>
                    ) : isHoverAlt ? (
                      <span className="bg-amber-400/90 text-charcoal font-bold text-[9px] uppercase tracking-wider px-1.5 py-0.5 shadow-sm">
                        Hover Alt
                      </span>
                    ) : (
                      <span className="bg-charcoal/90 border border-hairline text-bone/70 text-[9px] font-mono px-1.5 py-0.5">
                        #{idx + 1}
                      </span>
                    )}
                  </div>

                  {/* Thumbnail Image */}
                  <div className="relative aspect-square w-full bg-ink/60 overflow-hidden cursor-pointer">
                    <img
                      src={imgSrc}
                      alt={`Product asset #${idx + 1}`}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      onClick={() => setPreviewImage(imgSrc)}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        if (!target.src.includes("unsplash.com")) {
                          target.src =
                            "https://images.unsplash.com/photo-1535585209827-a15fcdbc4c2d?auto=format&fit=crop&w=800&q=80";
                        }
                      }}
                    />

                    {/* Quick Lightbox Zoom Icon on Hover */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setPreviewImage(imgSrc);
                      }}
                      title="Enlarge preview"
                      className="absolute top-2 right-2 p-1.5 bg-charcoal/80 text-bone/80 hover:text-bone opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <Maximize2 className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Card Bottom Controls */}
                  <div className="p-2 bg-charcoal/90 border-t border-hairline flex items-center justify-between gap-1">
                    {/* Left / Right Arrow Reorder */}
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, "left")}
                        title="Move image left"
                        className="p-1 text-bone/60 hover:text-bone disabled:opacity-20 disabled:hover:text-bone/60 transition-colors"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => handleMove(idx, "right")}
                        title="Move image right"
                        className="p-1 text-bone/60 hover:text-bone disabled:opacity-20 disabled:hover:text-bone/60 transition-colors"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Make Cover Button or Delete */}
                    <div className="flex items-center gap-1.5">
                      {!isPrimary && (
                        <button
                          type="button"
                          onClick={() => handleSetPrimary(idx)}
                          title="Make primary cover image"
                          className="text-[9px] uppercase tracking-wider text-emerald hover:underline font-medium"
                        >
                          Make Cover
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => handleRemove(idx)}
                        title="Remove this image"
                        className="p-1 text-bone/40 hover:text-red-400 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Lightbox / Zoom Dialog */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 bg-ink/90 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          onClick={() => setPreviewImage(null)}
        >
          <div
            className="relative max-w-2xl max-h-[85vh] bg-charcoal border border-hairline p-3 shadow-2xl flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 mb-2 border-b border-hairline">
              <span className="eyebrow text-bone">Asset Preview</span>
              <button
                type="button"
                onClick={() => setPreviewImage(null)}
                className="p-1 text-bone/60 hover:text-bone"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-hidden flex items-center justify-center max-h-[70vh]">
              <img
                src={previewImage}
                alt="Enlarged asset"
                className="max-w-full max-h-[70vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
