import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ModuleIngestionModal } from '../components/ingestion/ModuleIngestionModal';
import { DOCX_MIME_TYPE } from '../config/ai';

describe('ModuleIngestionModal', () => {
  beforeEach(() => {
    Object.defineProperty(URL, 'createObjectURL', {
      value: vi.fn(() => 'blob:mock-preview'),
      configurable: true,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      value: vi.fn(),
      configurable: true,
    });
  });

  it('menampilkan opsi upload DOCX serta lampiran foto pada kedua tab', async () => {
    render(
      <ModuleIngestionModal
        isOpen={true}
        userId="user-1"
        onClose={() => {}}
        onCreated={() => {}}
      />,
    );

    expect(screen.getByText('Upload PDF / DOCX / Gambar')).toBeInTheDocument();
    expect(
      screen.getByText(/Lampirkan Foto Soal \/ Mockup UI/),
    ).toBeInTheDocument();

    const photoInput = document.querySelector('#ingestion-photo-attachments') as HTMLInputElement;
    expect(photoInput).not.toBeNull();
    const photoFile = new File(['fake-png'], 'mockup-ui.png', { type: 'image/png' });
    fireEvent.change(photoInput, { target: { files: [photoFile] } });

    await waitFor(() => {
      expect(screen.getByAltText('mockup-ui.png')).toBeInTheDocument();
      expect(screen.getByText('1/4 foto')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByText('Upload PDF / DOCX / Gambar'));

    const docInput = document.querySelector('#ingestion-file-input') as HTMLInputElement;
    expect(docInput).not.toBeNull();
    const docxFile = new File(['fake-docx'], 'soal-lks.docx', { type: DOCX_MIME_TYPE });
    fireEvent.change(docInput, { target: { files: [docxFile] } });

    await waitFor(() => {
      expect(screen.getByText('soal-lks.docx')).toBeInTheDocument();
      expect(screen.getByText(/9 B · DOCX/)).toBeInTheDocument();
    });
  });
});
