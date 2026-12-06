import { Dialog } from '@/components/Dialog';

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: ReadonlyArray<{ keys: string; action: string }> = [
  { keys: 'Ctrl + S', action: 'Save workspace to this browser' },
  { keys: 'Ctrl + Enter', action: 'Reload the live preview' },
  { keys: 'Ctrl + `', action: 'Toggle the developer panel' },
  { keys: 'Ctrl + ,', action: 'Open settings' },
  { keys: 'Ctrl + 1', action: 'Open index.html' },
  { keys: 'Ctrl + 2', action: 'Open style.css' },
  { keys: 'Ctrl + 3', action: 'Open script.js' },
  { keys: 'Ctrl + L', action: 'Clear the terminal when focused' },
  { keys: 'Esc', action: 'Close a dialog, menu, or fullscreen preview' },
  { keys: 'Tab / Shift + Tab', action: 'Move through controls and dialog actions' },
];

export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  return (
    <Dialog
      open={open}
      title="Keyboard shortcuts"
      description="Shortcuts use Ctrl on Windows and Linux. Use Cmd on macOS."
      onClose={onClose}
      footer={
        <button type="button" className="ui-button ui-button--primary" onClick={onClose}>
          Close
        </button>
      }
    >
      <ul className="dialog-list">
        {SHORTCUTS.map((shortcut) => (
          <li className="dialog-list__item" key={shortcut.keys}>
            <span>{shortcut.action}</span>
            <span className="dialog-list__key">{shortcut.keys}</span>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
