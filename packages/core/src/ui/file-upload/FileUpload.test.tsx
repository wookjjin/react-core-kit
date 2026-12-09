import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { FileUpload } from './FileUpload';

describe('FileUpload (core)', () => {
  afterEach(() => {
    cleanup();
  });

  it('displays accepted files, rejection alerts, and supports removing files', () => {
    const onFilesChange = vi.fn();
    render(
      <FileUpload
        accept=".csv"
        maxSize={100}
        onFilesChange={onFilesChange}
      />,
    );

    const dropzone = screen.getByRole('button', { name: /파일을 끌어놓거나/ });

    const invalid = new File(['hello'], 'bad.png', { type: 'image/png' });
    fireEvent.drop(dropzone, { dataTransfer: { files: [invalid] } });
    expect(screen.getByRole('alert')).toHaveTextContent('bad.png');

    const valid = new File(['name,email'], 'invite.csv', { type: 'text/csv' });
    fireEvent.drop(dropzone, { dataTransfer: { files: [valid] } });
    expect(screen.getByText('invite.csv')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'invite.csv 파일 제거' }));
    expect(screen.queryByText('invite.csv')).toBeNull();
  });
});
