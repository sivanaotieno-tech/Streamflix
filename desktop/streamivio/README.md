# Streamivio for Windows

This folder packages the Next.js application as a Windows desktop app using Electron.

## Build locally on Windows

From the repository root:

```powershell
npm ci
npm run build
New-Item -ItemType Directory -Force .next/standalone/.next | Out-Null
Copy-Item public .next/standalone/public -Recurse -Force
Copy-Item .next/static .next/standalone/.next/static -Recurse -Force
cd desktop/streamivio
npm install
npm run dist:win
```

The installer is written to `desktop/streamivio/dist`.

## GitHub Actions build

Run **Build Streamivio Windows App** from the repository's Actions tab. The workflow builds the site and uploads the Windows x64 installer as the `Streamivio-Windows-x64` artifact.

The desktop app starts a local copy of the Next.js server and opens it in its own window. Streaming providers, Firebase services and other remote integrations still require an internet connection and their normal server-side configuration. This installer does not bundle production secrets.
