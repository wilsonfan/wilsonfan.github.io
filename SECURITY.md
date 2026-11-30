# Security Policy

This repository is the source for a personal static website, built with Jekyll
and hosted on GitHub Pages. It has no server-side code, user accounts, or
stored visitor data.

## Reporting a vulnerability

Please report security issues privately through GitHub's
[private vulnerability reporting](https://github.com/wilsonfan/wilsonfan.github.io/security/advisories/new),
not as a public issue or pull request.

Helpful details to include:

- the affected page URL or file path
- steps to reproduce
- the impact you think it has

This is a personal project maintained in spare time. I aim to acknowledge
reports within a week, and will credit you in the fix unless you prefer
otherwise.

## Scope

In scope:

- content or scripts in this repository (for example, XSS in a page or in
  `js/`)
- secrets accidentally committed to the repository

Out of scope:

- GitHub Pages hosting and infrastructure: report to
  [GitHub](https://bounty.github.com/)
- vulnerable gems in `Gemfile.lock`: these only affect local preview builds,
  since GitHub Pages builds the live site with its own pinned versions, and
  Dependabot tracks them
- missing security headers that GitHub Pages does not let sites configure
