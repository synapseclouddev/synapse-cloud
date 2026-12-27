import { Field, Input } from "@/components/ui/input";

interface Change {
  value: string;
  onChange: (value: string) => void;
}

export function EmailField({ value, onChange }: Change) {
  return (
    <Field label="Email">
      <Input size="lg" type="email" required autoFocus autoComplete="username" value={value} onChange={(event) => onChange(event.target.value)} />
    </Field>
  );
}

export function PasswordField({ value, onChange, label = "Password" }: Change & { label?: string }) {
  return (
    <Field label={label}>
      <Input size="lg" type="password" required autoComplete="current-password" value={value} onChange={(event) => onChange(event.target.value)} />
    </Field>
  );
}

export function NewPasswordFields({ password, repeated }: { password: Change; repeated: Change }) {
  return (
    <>
      <Field label="New password" hint="At least 12 characters.">
        <Input size="lg" type="password" required autoComplete="new-password" value={password.value} onChange={(event) => password.onChange(event.target.value)} />
      </Field>

      <Field label="Repeat the password">
        <Input size="lg" type="password" required autoComplete="new-password" value={repeated.value} onChange={(event) => repeated.onChange(event.target.value)} />
      </Field>
    </>
  );
}
