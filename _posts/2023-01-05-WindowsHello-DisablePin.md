---
title: 'Disable Windows Hello for Business and Remove the PIN'
description: 'Turn off Windows Hello for Business on Windows 10 and 11 with PowerShell and remove existing PINs. This also stops face and fingerprint sign-in.'
date: '2023-01-05 08:00:00'
categories: [Windows 11]
tags: [windows 10, windows 11, powershell, windows hello, windows hello for business, disable pin]
image: {path: /assets/img/posts/covers/windowshello-disablepin.jpg, alt: Windows hello - Disable PIN}
---

Windows keeps asking users to set up a PIN when Windows Hello for Business is on. This script turns that off and removes the PINs that are already there.

> **This turns off all of Windows Hello for Business, not only the PIN.** Face and fingerprint sign-in depend on the same setup and stop working too. An earlier version of this post said they'd keep working. That was wrong. Users go back to their password, so make sure they know it and that they have another MFA method before you run this.
{: .prompt-warning }

## Stop the PIN prompt

If you only want new users to stop getting the prompt, this is enough. Run it in PowerShell as an administrator:

```powershell
$path = "HKLM:\SOFTWARE\Policies\Microsoft\PassportForWork"

if (-not (Test-Path $path)) {
    New-Item -Path $path | Out-Null
}

New-ItemProperty -Path $path -Name "Enabled" -Value 0 -PropertyType DWORD -Force
```

It's the same value the Group Policy **Use Windows Hello for Business** writes when you set it to disabled. On more than a few machines, use that policy or the matching one in Intune.

## Remove a PIN that already exists

For one user, let that user run this in a normal command prompt, then sign out:

```cmd
certutil -deletehellocontainer
```

To clear it for every user on the machine, you can delete the folder that holds the Hello data. Windows protects that folder, so the script takes ownership first. There's no undo:

```powershell
$passportFolder = "C:\Windows\ServiceProfiles\LocalService\AppData\Local\Microsoft\Ngc"

if (Test-Path -Path $passportFolder) {
    takeown /f $passportFolder /r /d "Y"
    icacls $passportFolder /reset /T /C /L /Q
    Remove-Item -Path $passportFolder -Recurse -Force
}
```

Try it on one test machine first. On a Windows that isn't in English, `takeown` expects the local letter for yes instead of `Y`.

## Check that it worked

Restart, sign in with the password and open **Settings > Accounts > Sign-in options**. The PIN should be gone and Windows shouldn't ask for a new one. To go back, set `Enabled` to `1` or remove the value, then let users enrol again.

Microsoft lists the registry keys in [Configure Windows Hello for Business](https://learn.microsoft.com/windows/security/identity-protection/hello-for-business/configure).
