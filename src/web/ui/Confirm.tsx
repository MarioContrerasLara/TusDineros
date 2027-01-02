import { useEffect, useId, useRef } from 'react';
import { useTexts } from '../language/LanguageProvider';
import { Button } from './Button';
import { sharedTexts } from './texts';

type Props = {
  title: string;
  text: string;
  // What the button that goes ahead says, such as "Delete account".
  action: string;
  onConfirm: () => void;
  // Called when it closes, whatever the answer was.
  onClose: () => void;
};

// Asks before something that cannot be undone. Show it only while it is asking. The browser keeps the
// focus inside it, closes it with Escape, and gives the focus back.
export function Confirm({ title, text, action, onConfirm, onClose }: Props) {
  const t = useTexts(sharedTexts);
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onClose={onClose}
      className="m-auto w-[min(22rem,calc(100vw-2.5rem))] rounded-2xl border border-line bg-background p-5 text-ink backdrop:bg-black/50"
    >
      <h2 id={`${id}-title`} className="text-[1.0625rem] font-bold wrap-anywhere">
        {title}
      </h2>
      <p id={`${id}-text`} className="mt-1.5 text-soft">
        {text}
      </p>
      <div className="mt-5 grid gap-2">
        {/* First, so that pressing Enter by accident changes nothing. */}
        <Button kind="other" onClick={() => dialog.current?.close()}>
          {t.cancel}
        </Button>
        <Button
          kind="danger"
          onClick={() => {
            dialog.current?.close();
            onConfirm();
          }}
        >
          {action}
        </Button>
      </div>
    </dialog>
  );
}