# Contributing

Thanks for helping improve Nodal RFID Inventory. The current application is a
front-end simulation; contributions must not imply that physical readers,
network services, or a database are integrated when they are not.

## Before you start

1. Check existing issues and open an issue for larger changes.
2. Keep changes focused and explain user-visible behavior.
3. Never commit credentials, private operational data, or real tag identifiers.

## Local development

Requirements: Node.js 20 or newer and npm.

```powershell
npm ci
npm run dev
```

Open the local URL printed by Vite. Before opening a pull request, run:

```powershell
npm run typecheck
npm run build
```

## Pull requests

- Use a descriptive title and explain the motivation and testing performed.
- Include screenshots for visual changes when possible.
- Update relevant documentation.
- Keep demo data synthetic and clearly distinguish proposed hardware from
  implemented functionality.
