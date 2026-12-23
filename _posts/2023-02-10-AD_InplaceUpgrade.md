---
published: false
title: 'Upgrade Domain Controllers to a Newer Windows Server'
description: Run adprep /forestprep and adprep /domainprep /gpprep before an in-place domain controller upgrade, with the supported paths from Server 2008 to 2022.
date: '2023-02-10 08:00:00'
categories: [Windows Server]
tags: [upgrade, domain controller, ad, windows server, tutorial]
image: {path: /assets/img/posts/covers/ad-inplaceupgrade.jpg, alt: Upgrade domain controllers to a newer version of Windows Server}
---

Upgrading a domain controller in place works, but it isn't the first choice. Microsoft recommends a clean server that you promote, after which you demote the old one. I wrote that route down in [Migrating to a New Domain Controller](/posts/MigratingNewDomainController/).

If in-place is what you have to do, you prepare Active Directory by hand with `adprep`. When you promote a new server, Windows does this for you.

> **Check SYSVOL first.** If your domain still replicates SYSVOL with FRS, move it to DFSR before you upgrade to Server 2019 or later. The in-place upgrade doesn't stop you, but the move can get stuck afterwards and SYSVOL stops being shared. Microsoft describes it in [this article](https://learn.microsoft.com/troubleshoot/windows-server/networking/sysvol-dfsr-migration-fails-after-in-place-upgrade).
{: .prompt-warning }

You'll find `adprep.exe` on the Windows Server installation media, in the `support\adprep` folder. Use the one from the version you're upgrading to and run it from an elevated prompt.

In this table you can see the supported upgrade paths, based on the version you're currently on.

Upgrade from / to|Windows Server 2008 R2|Windows Server 2012|Windows Server 2012 R2|Windows Server 2016|Windows Server 2019|Windows Server 2022
Windows Server 2008|Yes|Yes|-|-|-|-
Windows Server 2008 R2|-|Yes|Yes|-|-|-
Windows Server 2012|-|-|Yes|Yes|-|-
Windows Server 2012 R2|-|-|-|Yes|Yes|-
Windows Server 2016|-|-|-|-|Yes|Yes
Windows Server 2019|-|-|-|-|-|Yes

Prepare the forest. You do this once for each new Windows Server version:

```powershell
adprep /forestprep
```

Then prepare the domain. Once per domain is enough, not once per domain controller:

```powershell
Adprep /domainprep /gpprep
```

For the details, see [Microsoft's guide to upgrading domain controllers](https://learn.microsoft.com/windows-server/identity/ad-ds/deploy/upgrade-domain-controllers).
