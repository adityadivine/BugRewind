import { useState } from "react";

interface CopyCommandProps {
  label: string;
  command: string;
  hint?: string;
}

export function CopyCommand({ label, command, hint }: CopyCommandProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  return (
    <div className="cli-block">
      <div className="cli-block-head">
        <span className="cli-label">{label}</span>
        <button
          type="button"
          className="copy-btn"
          onClick={handleCopy}
          aria-label={`Copy command: ${label}`}
        >
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <code className="cli-cmd">{command}</code>
      {hint && <p className="cli-hint">{hint}</p>}
    </div>
  );
}
