# PhoneWatch — Device Console

A responsive, consent-based **single-browser demo**. It shows basic status from the browser currently open; it does not connect to, control, or monitor other phones.

## Run locally

Requires Node.js and npm.

```sh
npm install
npm run dev
```

To create the production build:

```sh
npm run build
npm run preview
```

The project is also configured for GitHub Pages deployment from the repository's `main` branch.

## Features

- Explicit consent before registering the current browser.
- Basic browser platform and online/offline status.
- Battery level only when the browser supports the Battery Status API.
- Local activity log, browser removal, and duplicate-entry protection.
- Responsive layout and keyboard-accessible enrollment dialog.

## Privacy and limitations

This is a **local-only front-end demo**. Its data is stored in the current browser's local storage and is not sent to a server. It cannot see another phone's activity or access messages, files, camera, microphone, location, or keystrokes.

A legitimate multi-device product would need a visible app or webpage on every enrolled device, clear permission from each device owner, an authenticated backend, and clear controls to stop sharing. This demo intentionally does not implement remote or hidden monitoring.
