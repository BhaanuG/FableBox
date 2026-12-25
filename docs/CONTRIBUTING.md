# Contributing to Fable Box

Thank you for helping improve Fable Box. Contributions should preserve the existing family-library experience and avoid adding private family content, credentials, or unrelated generated files to the repository.

## Before you start

- Check existing issues and pull requests for related work.
- For a large feature or behavior change, open an issue first so its scope can be discussed.
- Do not include real family videos, images, account data, storage keys, or database credentials in a change.

## Development setup

The project uses Node.js 22 and pnpm 10.34.3, as declared in `.mise.toml` and `package.json`.

```bash
pnpm install --frozen-lockfile
```

Create `.env.local` from `.env.example` and supply development-only MongoDB and Blomp values if you need API or media features. Keep `.env.local` private; it is ignored by Git.

```bash
pnpm dev
```

The Vite app uses port 8443 by default. The local API is attached under `/api`.

## Change workflow

1. Keep each change focused and follow the existing JavaScript, React, and CSS patterns.
2. Update the root README or relevant document when behavior, configuration, or operations change.
3. Run the checks that match your change. The available project commands are `pnpm build`, `pnpm format`, and Node's built-in test runner (`node --test`).
4. Review `git diff` before committing. Do not include `.env.local`, `keys/`, worker secrets, generated builds, or media files.
5. Use a clear commit message that describes the change.

## Pull requests

Include a short summary, the reason for the change, and the checks you ran. For user-facing changes, describe the affected screen and include a screenshot only when it contains no private family media or account information. Call out deployment or data migration steps when applicable.

## Security and accessibility

Do not post suspected vulnerabilities in a public issue; follow [SECURITY.md](SECURITY.md). Keep keyboard use, labels, focus visibility, readable contrast, and reduced-motion preferences in mind; see [ACCESSIBILITY.md](ACCESSIBILITY.md).
