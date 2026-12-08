# Contributing to {{PROJECT_NAME}}

Thank you for contributing! This repository uses [repo-governance-kit](https://github.com/Acfufu/repo-governance-kit) for AI-assisted engineering governance — please review [AGENTS.md](./AGENTS.md) before making changes.

## Local Setup

1. Enable the repository pre-commit hook:
   ```bash
   git config core.hooksPath .githooks
   ```
2. Run the verification suite before opening a PR:
   ```bash
   {{FAST_CMD}}
   {{CHECK_CMD}}
   ```

## AI-Assisted Contributions

- Disclose the exact AI model and agent/tool in the PR template.
- Review every changed line yourself and attach verification outputs (`Ran:` and `Not run:`).
- For bug fixes or security/isolation/cache guards, include Red/Break check evidence.
