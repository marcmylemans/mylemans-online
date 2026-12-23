---
title: Configure team site libraries to sync automatically
description: 'Make SharePoint team site libraries sync automatically in OneDrive: copy the library ID, decode it with UnescapeDataString and set TenantAutoMount.'
date: '2023-02-16 08:00:00'
categories: [Entra ID & Intune]
tags: [sharepoint, teams, onedrive, azure, sync, tutorial]
image: {path: /assets/img/posts/covers/autosyncteamssite.jpg, alt: Configure team site libraries to sync automatically}
---

You can make a SharePoint library show up in File Explorer without asking every user to click **Sync**. One OneDrive policy does it. The part that trips people up is the library ID, because SharePoint gives it to you in an encoded form.

> **The short version:** copy the library ID from SharePoint, decode it with `[uri]::UnescapeDataString()`, then add it to the OneDrive policy **Configure team site libraries to sync automatically**. It isn't instant: the library can take up to eight hours to appear after the user signs in.
{: .prompt-tip }

## Before you start

- **Files On-Demand** must be on. The files show up as online-only, so nothing is downloaded until someone opens it.
- It only works for SharePoint Online, on Windows 10 version 1709 or later.
- Skip big libraries. Microsoft advises against this for libraries with more than 5,000 files or folders. They also say not to push the same library to more than 1,000 devices.
- Users can't stop the sync themselves while the policy is on.

## 1. Copy the library ID

Open the library in the browser as a SharePoint admin and click **Sync**. In the window that appears, choose **Copy library ID**.

## 2. Decode it

What you copied is full of codes such as `%2D` and `%7B`. This turns them back into normal characters and puts the result on your clipboard:

```powershell
[uri]::UnescapeDataString("Copied String") | clip.exe
```

The result starts with `tenantId=` and ends with `version=1`.

## 3. Add it to the policy

In Group Policy it's under **Administrative Templates > OneDrive > Configure team site libraries to sync automatically**. Intune has the same setting. Give the library a name you'll recognise and paste the decoded ID as the value.

## Check that it arrived

On a test machine, look for the library in this registry key:

```
[HKCU\Software\Policies\Microsoft\OneDrive\TenantAutoMount]"LibraryName"="LibraryID"
```

If the key is there and the library isn't, give it time first. Remember the eight hours.

If you switch the policy off later, people who already have the library keep it until they stop syncing it themselves.

The limits and the behaviour come from [Microsoft's OneDrive policy documentation](https://learn.microsoft.com/sharepoint/use-group-policy#configure-team-site-libraries-to-sync-automatically).
