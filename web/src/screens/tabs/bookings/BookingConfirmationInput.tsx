import { useRef, useState, type ChangeEvent } from 'react';
import { Button, ErrorText, TextArea } from '../../../components/ui';
import { bookingFileError } from '../../../lib/bookingFile';

const MAX_TEXT_LENGTH = 20000;

export type FileChange = { kind: 'keep' } | { kind: 'replace'; file: File } | { kind: 'remove' };

interface BookingConfirmationInputProps {
  text: string;
  onTextChange: (text: string) => void;
  savedFileName: string | null;
  fileChange: FileChange;
  onFileChange: (change: FileChange) => void;
}

/** Confirmation email text and an optional .pdf/.eml file. The file is uploaded when the booking is saved. */
export function BookingConfirmationInput({
  text,
  onTextChange,
  savedFileName,
  fileChange,
  onFileChange,
}: BookingConfirmationInputProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  async function pasteFromClipboard() {
    setPasteError(null);
    try {
      const clipped = await navigator.clipboard.readText();
      if (!clipped.trim()) {
        setPasteError('The clipboard is empty');
        return;
      }
      onTextChange(clipped.slice(0, MAX_TEXT_LENGTH));
    } catch {
      setPasteError('Clipboard access was blocked. Long-press the box below to paste instead.');
    }
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = '';
    if (!file) return;
    const problem = bookingFileError(file);
    setFileError(problem);
    if (!problem) onFileChange({ kind: 'replace', file });
  }

  return (
    <div className="flex min-w-0 max-w-full flex-col gap-4">
      <div className="flex min-w-0 max-w-full flex-col gap-2">
        <TextArea
          label="Paste confirmation email (optional)"
          maxLength={MAX_TEXT_LENGTH}
          placeholder="Paste the text of the confirmation email"
          value={text}
          onChange={(event) => onTextChange(event.target.value)}
        />
        <Button variant="secondary" className="min-h-10 w-full" onClick={() => void pasteFromClipboard()}>
          Paste from clipboard
        </Button>
        {pasteError && <ErrorText>{pasteError}</ErrorText>}
      </div>

      <div className="flex min-w-0 max-w-full flex-col gap-2">
        <span className="text-[13px] font-semibold text-ink">Attach .pdf or .eml file (optional)</span>

        {fileChange.kind === 'remove' ? (
          <div className="flex min-w-0 max-w-full flex-wrap items-center justify-between gap-2 rounded-xl bg-canvas px-3 py-2">
            <span className="text-sm text-muted">The file will be removed when you save.</span>
            <Button variant="ghost" className="min-h-9 px-3 text-sm" onClick={() => onFileChange({ kind: 'keep' })}>
              Undo
            </Button>
          </div>
        ) : fileChange.kind === 'replace' || savedFileName ? (
          <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 rounded-xl bg-canvas px-3 py-2">
            <span className="min-w-0 flex-1 truncate text-sm font-medium" title={fileName(fileChange, savedFileName)}>
              {fileName(fileChange, savedFileName)}
            </span>
            {fileChange.kind === 'replace' && <span className="text-xs text-muted">Uploads on save</span>}
            <Button variant="secondary" className="min-h-9 px-3 text-sm" onClick={() => fileInput.current?.click()}>
              Replace
            </Button>
            <Button
              variant="ghost"
              className="min-h-9 px-3 text-sm"
              onClick={() => onFileChange({ kind: 'remove' })}
            >
              Remove
            </Button>
          </div>
        ) : (
          <Button variant="secondary" className="min-h-10 w-full" onClick={() => fileInput.current?.click()}>
            Choose a .pdf or .eml file
          </Button>
        )}

        <input
          ref={fileInput}
          type="file"
          accept=".pdf,.eml,application/pdf,message/rfc822"
          className="hidden"
          onChange={chooseFile}
        />
        <p className="text-xs text-muted">Up to 5 MB. Visible to the same people as the booking.</p>
        {fileError && <ErrorText>{fileError}</ErrorText>}
      </div>
    </div>
  );
}

function fileName(change: FileChange, savedFileName: string | null): string {
  if (change.kind === 'replace') return change.file.name;
  return savedFileName ?? '';
}
