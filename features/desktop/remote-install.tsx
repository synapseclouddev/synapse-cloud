export function RemoteInstallChoice({ allowed, onChange }: { allowed: boolean; onChange: (allowed: boolean) => void }) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input type="checkbox" className="mt-1" checked={allowed} onChange={(event) => onChange(event.target.checked)} />
      <span>
        Let the owner of the cluster install tools on this machine
        <span className="block text-xs text-muted-foreground">On by default. The owner can then run winget or apt for tools of a fixed list, such as Go or Python, on Windows and Linux. Clear it to refuse.</span>
      </span>
    </label>
  );
}
