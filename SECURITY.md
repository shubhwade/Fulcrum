# Security

Report vulnerabilities privately by email to shubhwade@gmail.com. Please do not open a public issue for
a security problem. The latest release and the live site are supported.

## What Fulcrum does with your data

- **No backend.** Every calculation runs in your browser. There is no database, account or cookie.
- **Links carry the scenario.** It is stored after the `#`, which browsers do not send to a server. Anyone
  you give the link to can read what you typed.
- **Links are untrusted input.** A scenario from a link is parsed field by field, limited in size and
  validated before use.
- **Analytics** are anonymous page views from Vercel Web Analytics, with the part after the `#` removed.
- **The engine** has no runtime dependencies and makes no network requests.
