'use client';

import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Field } from '@headless/ui/components/field/Field';
import { FileUpload } from './FileUpload';
import { useFileUpload } from './useFileUpload';

describe('FileUpload (headless)', () => {
  afterEach(() => {
    cleanup();
  });

  it('handles drag-and-drop, extension/size/maxFiles rejections, and Field binding', () => {
    const onFilesChange = vi.fn();
    const onReject = vi.fn();

    render(
      <Field.Root invalid>
        <Field.Label>멤버 CSV 업로드</Field.Label>
        <FileUpload.Root
          accept=".csv,text/csv"
          maxSize={50}
          maxFiles={1}
          onFilesChange={onFilesChange}
          onReject={onReject}
        >
          <FileUpload.Dropzone aria-label="파일 드롭존">Drop CSV here</FileUpload.Dropzone>
          <FileUpload.Input data-testid="file-input" />
        </FileUpload.Root>
      </Field.Root>,
    );

    const dropzone = screen.getByRole('button', { name: '파일 드롭존' });
    expect(dropzone).toHaveAttribute('data-invalid', '');

    fireEvent.dragEnter(dropzone);
    expect(dropzone).toHaveAttribute('data-dragging', '');

    const badTypeFile = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    fireEvent.drop(dropzone, { dataTransfer: { files: [badTypeFile] } });
    expect(dropzone).not.toHaveAttribute('data-dragging');
    expect(onReject).toHaveBeenCalledWith([{ file: badTypeFile, reason: 'invalid-type' }]);
    expect(onFilesChange).not.toHaveBeenCalled();

    const oversizedCsv = new File(['a'.repeat(100)], 'big.csv', { type: 'text/csv' });
    fireEvent.drop(dropzone, { dataTransfer: { files: [oversizedCsv] } });
    expect(onReject).toHaveBeenLastCalledWith([{ file: oversizedCsv, reason: 'file-too-large' }]);

    const validCsv = new File(['name,email'], 'members.csv', { type: 'text/csv' });
    const extraCsv = new File(['name,email'], 'extra.csv', { type: 'text/csv' });
    fireEvent.change(screen.getByTestId('file-input'), {
      target: { files: [validCsv, extraCsv] },
    });

    expect(onFilesChange).toHaveBeenCalledWith([validCsv]);
    expect(onReject).toHaveBeenLastCalledWith([{ file: extraCsv, reason: 'too-many-files' }]);
  });

  it('supports removeFile and clearFiles in useFileUpload', () => {
    function HookDemo() {
      const { files, removeFile, clearFiles, getInputProps, getDropzoneProps } = useFileUpload();
      return (
        <div>
          <div {...getDropzoneProps({ 'aria-label': 'upload' })} />
          <input data-testid="hook-input" {...getInputProps()} />
          <span data-testid="count">{files.length}</span>
          <button type="button" onClick={() => removeFile(0)}>
            Remove first
          </button>
          <button type="button" onClick={clearFiles}>
            Clear all
          </button>
        </div>
      );
    }

    render(<HookDemo />);

    const f1 = new File(['1'], 'a.csv', { type: 'text/csv' });
    const f2 = new File(['2'], 'b.csv', { type: 'text/csv' });
    fireEvent.change(screen.getByTestId('hook-input'), { target: { files: [f1, f2] } });
    expect(screen.getByTestId('count')).toHaveTextContent('2');

    fireEvent.click(screen.getByRole('button', { name: 'Remove first' }));
    expect(screen.getByTestId('count')).toHaveTextContent('1');

    fireEvent.click(screen.getByRole('button', { name: 'Clear all' }));
    expect(screen.getByTestId('count')).toHaveTextContent('0');
  });
});
