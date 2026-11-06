# LINced Desktop (Windows)

This project keeps the existing React + Firebase frontend. Tauri wraps it as a native Windows desktop app; no frontend rewrite is required.

## 1. Install Windows prerequisites

- Node.js LTS
- Microsoft C++ Build Tools with **Desktop development with C++**
- Rust with the **stable-msvc** toolchain
- WebView2 (normally already present on modern Windows)

## 2. Install the Tauri CLI

From the LINced project folder in PowerShell:

```powershell
npm install -D @tauri-apps/cli@2.11.4
```

## 3. Run LINced as a Windows desktop app

```powershell
npm run desktop:dev
```

This starts the existing React frontend on port 3000 and opens it inside a Tauri window.

## 4. Build the Windows installer

```powershell
npm run desktop:build
```

The installer will be generated under:

```text
src-tauri\target\release\bundle\nsis\
```

## Important

The web version remains available through Firebase Hosting. Both web and desktop use the same React source and Firebase backend.
