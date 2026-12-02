import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { exportPlan, importPlan, lastLoadRepairs, resetPlan } from '../../stores/planData';
import { ConfirmDialog } from './ConfirmDialog';

// Plan ownership (gap-closure Stage 2 item 13): export, import, and delete-all with a confirm
// step and a one-time undo. The hook owns the state so the desktop sidebar and the mobile "More"
// menu (which unmounts when it closes) share one dialog and one notice.

interface Notice {
  text: string;
  undo?: () => void;
}

export interface PlanDataControls {
  exportFile: () => void;
  chooseImportFile: () => void;
  requestDelete: () => void;
  /** Hidden file input and the confirm dialog; render once anywhere. */
  hidden: ReactNode;
  /** Polite live notice (import result, delete + Undo, load repairs); render at the top of the page. */
  notice: ReactNode;
}

function todayStamp(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function usePlanData(): PlanDataControls {
  const fileRef = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // One-time notice when saved values could not be read at load and were reset (storage repair).
  useEffect(() => {
    if (lastLoadRepairs().length > 0) {
      setNotice({
        text: 'Some saved values could not be read, so they were reset to their starting values. Please check your entries.',
      });
    }
  }, []);

  const exportFile = () => {
    const blob = new Blob([exportPlan()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const name = `retirement-plan-${todayStamp()}.json`;
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    setNotice({ text: `Your plan was saved to a file named ${name}.` });
  };

  const chooseImportFile = () => fileRef.current?.click();

  const onFileChosen = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // choosing the same file again still fires a change
    if (!file) return;
    let text: string;
    try {
      text = await file.text();
    } catch {
      setNotice({ text: 'This file could not be read. Nothing was changed.' });
      return;
    }
    const result = importPlan(text);
    setNotice({ text: result.ok ? 'Your plan was imported.' : result.error });
  };

  const confirmDelete = () => {
    setConfirmingDelete(false);
    const snapshot = exportPlan();
    resetPlan();
    setNotice({
      text: 'All your data was deleted from this browser.',
      undo: () => {
        const result = importPlan(snapshot);
        setNotice({ text: result.ok ? 'Your plan is back.' : result.error });
      },
    });
  };

  const hidden = (
    <>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={onFileChosen}
      />
      <ConfirmDialog
        open={confirmingDelete}
        title="Delete all your data?"
        body="This removes every value you entered from this browser. You can undo it once, right after."
        confirmLabel="Delete my data"
        cancelLabel="Keep my data"
        onConfirm={confirmDelete}
        onCancel={() => setConfirmingDelete(false)}
      />
    </>
  );

  // The live region is always mounted, so a new message is announced (polite). It holds only the
  // sentence; the Undo and Dismiss buttons sit beside it and are not read as part of the message.
  const noticeNode = (
    <div
      className={
        notice
          ? 'mb-6 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-overlay/10 bg-background-paper px-4 py-3 text-sm text-text-primary'
          : undefined
      }
    >
      <p role="status" aria-live="polite" aria-atomic="true" className="flex-1 min-w-0">
        {notice?.text ?? ''}
      </p>
      {notice?.undo && (
        <button
          type="button"
          onClick={notice.undo}
          className="font-semibold text-accent-primary-text underline underline-offset-2"
        >
          Undo
        </button>
      )}
      {notice && (
        <button
          type="button"
          onClick={() => setNotice(null)}
          className="text-text-secondary underline underline-offset-2"
        >
          Dismiss
        </button>
      )}
    </div>
  );

  return {
    exportFile,
    chooseImportFile,
    requestDelete: () => setConfirmingDelete(true),
    hidden,
    notice: noticeNode,
  };
}

/** The three plan-data actions as a plain button list (desktop sidebar footer). */
export function PlanDataList({ controls }: { controls: PlanDataControls }) {
  const item =
    'w-full text-left rounded-md px-3 py-2 text-sm text-text-secondary hover:bg-overlay/5 hover:text-text-primary transition-colors';
  return (
    <div>
      <p className="px-3 pb-2 text-xs font-medium uppercase tracking-widest text-text-secondary">
        Your plan data
      </p>
      <button type="button" className={item} onClick={controls.exportFile}>
        Export my plan
      </button>
      <button type="button" className={item} onClick={controls.chooseImportFile}>
        Import a plan
      </button>
      <button type="button" className={item} onClick={controls.requestDelete}>
        Delete all my data
      </button>
    </div>
  );
}
