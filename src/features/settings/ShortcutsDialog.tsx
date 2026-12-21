import { Dialog } from '@/components/Dialog';

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

const SHORTCUTS: ReadonlyArray<{ keys: string; action: string }> = [
  { keys: 'Ctrl + S', action: 'Save workspace to this browser' },
  { keys: 'Ctrl + Enter', action: 'Reload the live preview' },
  { keys: 'Ctrl + ` / Ctrl + J', action: 'Toggle the developer panel' },
  { keys: 'Ctrl + B', action: 'Toggle the preview pane' },
  { keys: 'Ctrl + ,', action: 'Open settings' },
  { keys: 'Ctrl + 1–9', action: 'Switch between open project files' },
  { keys: 'Ctrl + Tab / Ctrl + Shift + Tab', action: 'Next / previous project file' },
  { keys: 'Ctrl + D', action: 'Select next match in the editor' },
  { keys: 'Ctrl + Shift + L', action: 'Select all matches in the editor' },
  { keys: 'Ctrl + Shift + K', action: 'Delete the current line in the editor' },
  { keys: 'Ctrl + Alt + G', action: 'Go to line in the editor' },
  { keys: 'Ctrl + F / Ctrl + H', action: 'Find / replace in the editor' },
  { keys: 'Ctrl + Shift + F', action: 'Search across project files' },
  { keys: 'Shift + Alt + F', action: 'Format the active file in the editor' },
  { keys: 'Ctrl + P', action: 'Quick open a file by name' },
  { keys: 'Ctrl + Shift + P', action: 'Open the command palette' },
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
