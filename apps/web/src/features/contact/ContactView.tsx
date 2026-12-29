import { useState, type FormEvent } from "react";

const AUTHOR_EMAIL = "aditya.swe.work@gmail.com";
const LINKEDIN_URL = "https://www.linkedin.com/in/adityadivine/";
const GITHUB_URL = "https://github.com/adityadivine";

export function ContactView() {
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const buildBody = () => {
    const prefix = name.trim() ? `From: ${name.trim()}\n\n` : "";
    return `${prefix}${message.trim()}`;
  };

  const handleGmailSubmit = (e: FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams({
      view: "cm",
      to: AUTHOR_EMAIL,
      su: subject.trim() || "BugRewind inquiry",
      body: buildBody(),
    });
    window.open(
      `https://mail.google.com/mail/?${params.toString()}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const handleMailtoOpen = () => {
    const params = new URLSearchParams({
      subject: subject.trim() || "BugRewind inquiry",
      body: buildBody(),
    });
    window.location.href = `mailto:${AUTHOR_EMAIL}?${params.toString()}`;
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">Contact us</h1>
          <p className="page-subtitle">
            Reach out to the maintainer for research questions, bug reports, or collaboration.
          </p>
        </div>
        <span className="page-context">Aditya Raj</span>
      </div>

      <div className="workspace-body" style={{ maxWidth: "880px" }}>
        <section className="section" aria-labelledby="author-details-heading">
          <div className="section-header">
            <h2 id="author-details-heading" className="section-title">
              Maintainer details
            </h2>
          </div>
          <dl className="summary-strip">
            <div className="summary-item">
              <dt>Author</dt>
              <dd>Aditya Raj</dd>
            </div>
            <div className="summary-item">
              <dt>Email</dt>
              <dd>
                <a
                  href={`https://mail.google.com/mail/?view=cm&to=${AUTHOR_EMAIL}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {AUTHOR_EMAIL}
                </a>
              </dd>
            </div>
            <div className="summary-item">
              <dt>LinkedIn</dt>
              <dd>
                <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer">
                  linkedin.com/in/adityadivine
                </a>
              </dd>
            </div>
            <div className="summary-item">
              <dt>GitHub</dt>
              <dd>
                <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer">
                  github.com/adityadivine
                </a>
              </dd>
            </div>
          </dl>
        </section>

        <section className="section" aria-labelledby="contact-form-heading">
          <div className="section-header">
            <h2 id="contact-form-heading" className="section-title">
              Send a message
            </h2>
            <span className="section-meta">
              Opens your selected mail client with fields pre-filled
            </span>
          </div>

          <form onSubmit={handleGmailSubmit} className="info-box">
            <div className="form-grid">
              <label className="field">
                <span className="field-label">Your name</span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Optional"
                />
              </label>
              <label className="field">
                <span className="field-label">Subject</span>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. BugRewind feedback"
                />
              </label>
            </div>

            <label className="field" style={{ marginBottom: "14px" }}>
              <span className="field-label">Message</span>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your message..."
                style={{
                  padding: "8px 10px",
                  background: "var(--workspace-bg)",
                  color: "var(--text-primary)",
                  border: "1px solid var(--border-default)",
                  borderRadius: "var(--radius-control)",
                  fontFamily: "var(--font-sans)",
                  fontSize: "14px",
                  resize: "vertical",
                }}
              />
            </label>

            <div className="btn-row">
              <button type="submit" className="btn btn-primary">
                Open in Gmail
              </button>
              <button type="button" className="btn" onClick={handleMailtoOpen}>
                Open in default mail app (Apple Mail / Outlook)
              </button>
            </div>
          </form>
        </section>
      </div>
    </>
  );
}
