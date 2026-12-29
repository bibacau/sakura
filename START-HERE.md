# Sakura transfer guide

All application source, Android resources, website assets, tests, schemas, examples and build scripts are included.
The current version is in package.json and android/AndroidManifest.xml. Older release notes describe earlier versions.
Compiled APKs, build caches, Git history and the private signing key are separate from this source archive.

## Website on your new laptop
Install Node.js with npm. Open a terminal in the Sakura folder and run:

    npm test
    npm run preview

Open http://127.0.0.1:4173/ .
To transfer your plans, export a backup in Sakura Settings and import it on the new device.

## Android on Windows
The existing scripts use Windows PowerShell, Node.js, curl.exe, and downloadable Java/Android SDK tools.
Extract the private signing-key ZIP beside the Sakura folder:

    YourFolder/
      Sakura/
        setup-build.ps1
        package.json
        android/
        dist/
        tests/
      toolchain/
        sakura-local.jks

Keep toolchain outside the GitHub repository.
This key is required to build APK updates for the existing installation.
If the key is missing, the build script creates a different key whose APK cannot update your current app.

After reviewing and accepting Google's Android SDK license terms, run from Sakura:

    powershell -ExecutionPolicy Bypass -File .\setup-build.ps1 -AcceptSdkLicenses

Initial setup downloads build tools, runs tests and generates an APK in the project folder.
Internet is required for initial setup.

After setup, rebuild using:

    powershell -ExecutionPolicy Bypass -File .\build-android.ps1 -OutputApk .\Sakura-Updated.apk

To enable the website APK download, build/copy the APK into dist/ under the filename referenced by download.html.

## GitHub
Create a GitHub repository and upload the CONTENTS of Sakura, including .gitignore.
Or run these commands from the Sakura folder, using your own repository URL:

    git init
    git add .
    git commit -m "Import Sakura source"
    git branch -M main
    git remote add origin YOUR_GITHUB_REPOSITORY_URL
    git push -u origin main

Clone the repository on your other laptop and follow the setup above.
Keep the private signing-key ZIP, toolchain, personal backups and credentials out of GitHub.
The included .gitignore excludes keys and Android build output.
Use GitHub Releases if you want to distribute compiled APKs.

## Website hosting
.openai/hosting.json identifies your existing Sakura Site.
Pushing to GitHub does not automatically publish that Site.
dist/ is the static website. Update download.html if changing the download address.