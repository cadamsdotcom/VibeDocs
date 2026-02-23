export function SaveStatus({ saving, lastSaved }: { saving: boolean; lastSaved: Date | null }) {
  if (saving) {
    return <span className="text-xs text-gray-400">Saving...</span>;
  }

  if (lastSaved) {
    const time = lastSaved.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    return <span className="text-xs text-gray-400">Last saved {time}</span>;
  }

  return null;
}
