# Security policy

Fable Box handles account information and private family media. Please report suspected security issues privately so maintainers can investigate before details are public.

## Supported versions

Security fixes are intended for the current `main` branch. There is no separate published release support policy at this time.

## Reporting a vulnerability

If GitHub private vulnerability reporting is enabled for this repository, use **Security → Report a vulnerability**. Otherwise, contact a repository maintainer through a private channel listed on their GitHub profile. If you cannot find one, ask the maintainer for a private reporting route without posting technical details publicly.

Include, when safe to do so:

- Affected commit, file, route, or component.
- The security impact and conditions needed to reproduce it.
- Minimal reproduction steps or a harmless proof of concept.
- Any suggested mitigation.

Do not include real passwords, access keys, personal data, or family media in a report. Do not access, modify, or download another person's data while validating a concern.

Maintainers will acknowledge reports when practical, investigate privately, and coordinate disclosure after a fix or mitigation is available. No response-time guarantee is made.

## Secret handling

Never commit `.env.local`, MongoDB credentials, Blomp keys, SSH private keys, Docker secret files, or media. If a secret is exposed, revoke or rotate it at the provider and remove it from active configuration. Removing it from a later commit does not invalidate a leaked secret.
