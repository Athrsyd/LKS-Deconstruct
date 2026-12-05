import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertCircle,
  Camera,
  FileText,
  Image as ImageIcon,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DOCX_MIME_TYPE,
  MAX_INGESTION_FILE_BYTES,
  MAX_INGESTION_FILE_MB,
  MAX_INGESTION_PHOTO_COUNT,
  MAX_INGESTION_TEXT_CHARS,
  TARGET_FOCUS_LABELS,
} from '../../config/ai';
import { deconstructModuleWithAI } from '../../services/aiService';
import { createDeconstructedModule } from '../../services/moduleService';
import type { SourceType, TargetFocusOption } from '../../types/domain';
import { parseDocxFile } from '../../utils/docxHelpers';
import {
  formatBytes,
  prepareImagePayload,
  readFileAsBase64,
  validateAttachmentImages,
  validateIngestionFile,
  type EncodedFilePayload,
} from '../../utils/fileHelpers';
import { AiProcessingSkeleton } from './AiProcessingSkeleton';

interface ModuleIngestionModalProps {
  isOpen: boolean;
  userId: string;
  onClose: () => void;
  onCreated: (moduleId: string) => void;
}

type IngestionTab = 'text' | 'file';

interface AttachedPhotoItem {
  id: string;
  file: File;
  mimeType: string;
  previewUrl: string;
}

export function ModuleIngestionModal({
  isOpen,
  userId,
  onClose,
  onCreated,
}: ModuleIngestionModalProps) {
  const [activeTab, setActiveTab] = useState<IngestionTab>('text');
  const [rawText, setRawText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [resolvedMimeType, setResolvedMimeType] = useState<string | null>(null);
  const [attachedPhotos, setAttachedPhotos] = useState<AttachedPhotoItem[]>([]);
  const [additionalNotes, setAdditionalNotes] = useState('');
  const [targetFocus, setTargetFocus] = useState<TargetFocusOption>('fundamental_lengkap');
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [canRetry, setCanRetry] = useState(false);

  const photosRef = useRef<AttachedPhotoItem[]>([]);
  photosRef.current = attachedPhotos;

  useEffect(() => {
    return () => {
      photosRef.current.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
    };
  }, []);

  if (!isOpen) return null;

  function clearAttachedPhotos() {
    setAttachedPhotos((prev) => {
      prev.forEach((photo) => URL.revokeObjectURL(photo.previewUrl));
      return [];
    });
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setError(null);
    setCanRetry(false);
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const validation = validateIngestionFile(file);
    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    setSelectedFile(file);
    setResolvedMimeType(validation.mimeType);
  }

  function handlePhotoAttachmentsChange(event: ChangeEvent<HTMLInputElement>) {
    setError(null);
    setCanRetry(false);
    const files = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = '';
    if (files.length === 0) return;

    const validation = validateAttachmentImages(files, attachedPhotos.length);
    if (!validation.valid) {
      setError(validation.error);
      return;
    }

    const nextItems: AttachedPhotoItem[] = validation.files.map(({ file, mimeType }) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      mimeType,
      previewUrl: URL.createObjectURL(file),
    }));

    setAttachedPhotos((prev) => [...prev, ...nextItems]);
  }

  function handleRemovePhoto(photoId: string) {
    setAttachedPhotos((prev) => {
      const target = prev.find((item) => item.id === photoId);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((item) => item.id !== photoId);
    });
  }

  async function processModule() {
    setError(null);
    setCanRetry(false);

    if (activeTab === 'text') {
      if (rawText.trim().length < 30 && attachedPhotos.length === 0) {
        setError(
          'Masukkan teks spesifikasi soal LKS minimal 30 karakter atau lampirkan minimal 1 foto soal/mockup.',
        );
        return;
      }
    } else if (!selectedFile && attachedPhotos.length === 0) {
      setError('Pilih file PDF, DOCX, atau lampirkan foto soal/mockup terlebih dahulu.');
      return;
    }

    setIsProcessing(true);
    try {
      const preparedPhotos: EncodedFilePayload[] = await Promise.all(
        attachedPhotos.map((item) => prepareImagePayload(item.file, item.mimeType)),
      );
      const totalAttachmentBytes = preparedPhotos.reduce((sum, img) => sum + img.sizeBytes, 0);

      const assertTotalPayloadLimit = (extraBytes: number, contextLabel: string) => {
        const total = extraBytes + totalAttachmentBytes;
        if (total > MAX_INGESTION_FILE_BYTES) {
          throw new Error(
            `Total ukuran ${contextLabel} (${formatBytes(total)}) melebihi batas aman ${MAX_INGESTION_FILE_MB} MB.`,
          );
        }
      };

      assertTotalPayloadLimit(0, 'lampiran foto');

      let sourceType: SourceType = 'text';
      let aiPayload;

      if (activeTab === 'text') {
        if (rawText.trim().length >= 30) {
          sourceType = 'text';
          aiPayload = await deconstructModuleWithAI({
            sourceType: 'text',
            text: rawText,
            attachments: preparedPhotos,
            targetFocus,
          });
        } else {
          const [primaryPhoto, ...restPhotos] = preparedPhotos;
          sourceType = 'image';
          aiPayload = await deconstructModuleWithAI({
            sourceType: 'image',
            file: primaryPhoto,
            attachments: restPhotos,
            additionalNotes: rawText,
            targetFocus,
          });
        }
      } else if (selectedFile && resolvedMimeType) {
        if (resolvedMimeType === DOCX_MIME_TYPE) {
          sourceType = 'docx';
          const parsedDocx = await parseDocxFile(selectedFile);
          const embeddedBytes = parsedDocx.embeddedImages.reduce((sum, img) => sum + img.sizeBytes, 0);
          assertTotalPayloadLimit(embeddedBytes, 'gambar pada DOCX dan lampiran foto');

          aiPayload = await deconstructModuleWithAI({
            sourceType: 'docx',
            fileName: selectedFile.name,
            extractedText: parsedDocx.text,
            embeddedImages: parsedDocx.embeddedImages,
            attachments: preparedPhotos,
            additionalNotes,
            targetFocus,
          });
        } else if (resolvedMimeType === 'application/pdf') {
          sourceType = 'pdf';
          const encoded = await readFileAsBase64(selectedFile, resolvedMimeType);
          assertTotalPayloadLimit(encoded.sizeBytes, 'PDF dan lampiran foto');
          aiPayload = await deconstructModuleWithAI({
            sourceType: 'pdf',
            file: encoded,
            attachments: preparedPhotos,
            additionalNotes,
            targetFocus,
          });
        } else {
          sourceType = 'image';
          const encoded = await prepareImagePayload(selectedFile, resolvedMimeType);
          assertTotalPayloadLimit(encoded.sizeBytes, 'gambar utama dan lampiran foto');
          aiPayload = await deconstructModuleWithAI({
            sourceType: 'image',
            file: encoded,
            attachments: preparedPhotos,
            additionalNotes,
            targetFocus,
          });
        }
      } else if (preparedPhotos.length > 0) {
        const [primaryPhoto, ...restPhotos] = preparedPhotos;
        sourceType = 'image';
        aiPayload = await deconstructModuleWithAI({
          sourceType: 'image',
          file: primaryPhoto,
          attachments: restPhotos,
          additionalNotes,
          targetFocus,
        });
      } else {
        throw new Error('Input tidak valid.');
      }

      const moduleId = await createDeconstructedModule({
        userId,
        sourceType,
        payload: aiPayload,
      });

      setRawText('');
      setSelectedFile(null);
      setResolvedMimeType(null);
      clearAttachedPhotos();
      setAdditionalNotes('');
      onCreated(moduleId);
    } catch (err) {
      setError((err as Error)?.message || 'Gagal memproses modul soal LKS.');
      setCanRetry(true);
    } finally {
      setIsProcessing(false);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void processModule();
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ingestion-modal-title"
    >
      <div className="bg-surface border border-default rounded-xl w-full max-w-[680px] max-h-[calc(100vh-2rem)] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-default flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="ingestion-modal-title" className="text-[18px] font-semibold text-primary">
              Tambah Modul Soal LKS
            </h2>
            <p className="text-[13px] text-secondary">
              AI akan memecah spesifikasi soal menjadi 5–10 micro-lessons bertahap.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="p-2 rounded-md border border-default text-secondary hover:text-primary hover:border-zinc-400 disabled:opacity-40 transition-colors"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {isProcessing ? (
            <AiProcessingSkeleton />
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="flex rounded-md bg-muted p-1 border border-default">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('text');
                    setError(null);
                  }}
                  className={`flex-1 py-2 px-3 rounded-[5px] text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors ${
                    activeTab === 'text'
                      ? 'bg-surface text-primary border border-default'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  <FileText className="w-4 h-4" />
                  <span>Paste Teks Soal</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('file');
                    setError(null);
                  }}
                  className={`flex-1 py-2 px-3 rounded-[5px] text-[13px] font-semibold flex items-center justify-center gap-2 transition-colors ${
                    activeTab === 'file'
                      ? 'bg-surface text-primary border border-default'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  <Upload className="w-4 h-4" />
                  <span>Upload PDF / DOCX / Gambar</span>
                </button>
              </div>

              {activeTab === 'text' ? (
                <div className="space-y-2">
                  <label htmlFor="lks-raw-text" className="block text-[13px] font-medium text-primary">
                    Spesifikasi Soal / Brief LKS (Teks atau Markdown)
                  </label>
                  <textarea
                    id="lks-raw-text"
                    rows={7}
                    maxLength={MAX_INGESTION_TEXT_CHARS}
                    value={rawText}
                    onChange={(e) => setRawText(e.target.value)}
                    placeholder="Tempelkan spesifikasi proyek LKS Client-Side di sini (misal: fitur yang diminta, struktur tampilan, interaksi Canvas/DOM, penyimpanan localStorage)..."
                    className="w-full px-3.5 py-2.5 rounded-md border border-default bg-surface text-[14px] leading-[22px] text-primary placeholder:text-zinc-400 focus:outline-none focus:border-accent-primary focus:ring-2 focus:ring-blue-100"
                  />
                  <div className="flex justify-between text-[12px] text-secondary font-mono">
                    <span>Minimal 30 karakter (atau lampirkan foto di bawah)</span>
                    <span>
                      {rawText.trim().length}/{MAX_INGESTION_TEXT_CHARS.toLocaleString('id-ID')} karakter
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <label className="block text-[13px] font-medium text-primary">
                      Unggah Dokumen Soal (PDF / DOCX) atau Mockup UI (PNG/JPG/WebP)
                    </label>
                    <label
                      htmlFor="ingestion-file-input"
                      className="block border border-dashed border-zinc-300 dark:border-zinc-700 hover:border-zinc-400 rounded-xl p-5 text-center bg-canvas cursor-pointer transition-colors"
                    >
                      <input
                        id="ingestion-file-input"
                        name="ingestionFile"
                        type="file"
                        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/png,image/jpeg,image/webp"
                        onChange={handleFileChange}
                        className="sr-only"
                      />
                      <div className="flex flex-col items-center gap-2">
                        <div className="w-10 h-10 rounded-md bg-surface border border-default flex items-center justify-center text-secondary">
                          <ImageIcon className="w-5 h-5" />
                        </div>
                        <p className="text-[14px] font-medium text-primary">
                          Klik untuk memilih file PDF, DOCX, atau gambar mockup
                        </p>
                        <p className="text-[12px] text-secondary font-mono">
                          Maksimal {MAX_INGESTION_FILE_MB} MB · PDF, DOCX, PNG, JPG, WebP
                        </p>
                      </div>
                    </label>

                    {selectedFile && (
                      <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-md border border-default bg-muted">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-accent-primary shrink-0" />
                          <div className="min-w-0">
                            <p className="text-[13px] font-medium text-primary truncate">
                              {selectedFile.name}
                            </p>
                            <p className="text-[11px] font-mono text-secondary">
                              {formatBytes(selectedFile.size)} ·{' '}
                              {resolvedMimeType === DOCX_MIME_TYPE ? 'DOCX' : resolvedMimeType}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFile(null);
                            setResolvedMimeType(null);
                          }}
                          className="text-[12px] font-medium text-secondary hover:text-state-danger"
                        >
                          Hapus
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="lks-extra-notes"
                      className="block text-[13px] font-medium text-primary"
                    >
                      Konteks Tambahan (Opsional)
                    </label>
                    <input
                      id="lks-extra-notes"
                      type="text"
                      value={additionalNotes}
                      onChange={(e) => setAdditionalNotes(e.target.value)}
                      placeholder="Misal: Fokus di fitur timer dan penyimpanan high score."
                      className="w-full px-3 py-2 rounded-md border border-default bg-surface text-[14px] text-primary placeholder:text-zinc-400 focus:outline-none focus:border-accent-primary focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-[13px] font-medium text-primary">
                    Lampiran Foto / Screenshot Mockup (Opsional)
                  </label>
                  <span className="font-mono text-[11px] text-secondary">
                    {attachedPhotos.length}/{MAX_INGESTION_PHOTO_COUNT} foto
                  </span>
                </div>

                <label
                  htmlFor="ingestion-photo-attachments"
                  className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-dashed border-zinc-300 dark:border-zinc-700 bg-canvas text-[13px] font-medium text-primary transition-colors ${
                    attachedPhotos.length >= MAX_INGESTION_PHOTO_COUNT
                      ? 'opacity-50 cursor-not-allowed'
                      : 'hover:border-zinc-400 cursor-pointer'
                  }`}
                >
                  <input
                    id="ingestion-photo-attachments"
                    name="photoAttachments"
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp"
                    disabled={attachedPhotos.length >= MAX_INGESTION_PHOTO_COUNT}
                    onChange={handlePhotoAttachmentsChange}
                    className="sr-only"
                  />
                  <Camera className="w-4 h-4 text-accent-primary shrink-0" />
                  <span>
                    Lampirkan Foto Soal / Mockup UI (PNG, JPG, WebP · maks{' '}
                    {MAX_INGESTION_PHOTO_COUNT} foto)
                  </span>
                </label>

                {attachedPhotos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {attachedPhotos.map((photo) => (
                      <div
                        key={photo.id}
                        className="relative group rounded-lg border border-default bg-muted overflow-hidden"
                      >
                        <img
                          src={photo.previewUrl}
                          alt={photo.file.name}
                          className="w-full h-20 object-cover bg-canvas"
                        />
                        <div className="px-2 py-1 flex items-center justify-between gap-1 bg-surface border-t border-default">
                          <span className="font-mono text-[10px] text-secondary truncate">
                            {formatBytes(photo.file.size)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleRemovePhoto(photo.id)}
                            className="p-0.5 text-secondary hover:text-state-danger"
                            aria-label={`Hapus foto ${photo.file.name}`}
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label htmlFor="target-focus" className="block text-[13px] font-medium text-primary">
                  Target Fokus Kurikulum
                </label>
                <select
                  id="target-focus"
                  value={targetFocus}
                  onChange={(e) => setTargetFocus(e.target.value as TargetFocusOption)}
                  className="w-full px-3 py-2 rounded-md border border-default bg-surface text-[14px] text-primary focus:outline-none focus:border-accent-primary focus:ring-2 focus:ring-blue-100"
                >
                  {(Object.keys(TARGET_FOCUS_LABELS) as TargetFocusOption[]).map((key) => (
                    <option key={key} value={key}>
                      {TARGET_FOCUS_LABELS[key].label}
                    </option>
                  ))}
                </select>
                <p className="text-[12px] text-secondary">
                  {TARGET_FOCUS_LABELS[targetFocus].description}
                </p>
              </div>

              {error && (
                <div
                  role="alert"
                  className="p-3.5 rounded-md border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-state-danger text-[13px] space-y-2"
                >
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="whitespace-pre-line">{error}</span>
                  </div>
                  {canRetry && (
                    <button
                      type="button"
                      onClick={() => void processModule()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-red-300 dark:border-red-800 bg-surface text-[12px] font-semibold text-state-danger hover:bg-red-100 dark:hover:bg-red-950/70 transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Coba Lagi</span>
                    </button>
                  )}
                </div>
              )}

              <div className="pt-2 border-t border-default flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-md border border-default bg-surface text-[13px] font-semibold text-secondary hover:text-primary hover:border-zinc-400 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-surface text-[13px] font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Pecah Modul dengan AI</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
