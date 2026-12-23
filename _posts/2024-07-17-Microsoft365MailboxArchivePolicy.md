---
title: How to set up Microsoft 365 archive policy
description: 'Keep Exchange Online mailboxes under quota: enable archive mailboxes, create a retention tag and a policy, then move everything older than 3 years.'
date: '2024-07-17 08:00:00'
categories: [Microsoft 365]
tags: []
image: {path: /assets/img/posts/covers/microsoft365mailboxarchivepolicy.jpg, alt: How to set up Microsoft 365 archive policy}
---

A mailbox that's almost full is easy to fix once: switch on the archive and tell the user to move old mail. A few months later you're back. An archive policy does the moving for you.

> **The short version:** enable the archive mailbox, create a retention tag that moves mail to the archive after 1095 days, put that tag in a retention policy, then assign the policy to the mailbox. The tag does nothing until it's in a policy. After that it can take up to seven days before mail starts to move.
{: .prompt-tip }

The first version of this post followed [CodeTwo's guide](https://www.codetwo.com/admins-blog/archive-policy-in-microsoft-365/) closely and stopped halfway. If you'd rather click through the portal, read theirs. Below is the whole route in PowerShell.

> **Test this on one mailbox first.** A mailbox has only one retention policy, so assigning a new one replaces the current one, including any delete or personal tags in it. Look at what's there with `Get-Mailbox user@contoso.com | Format-List RetentionPolicy`.
{: .prompt-warning }

## 1. Enable the archive

```powershell
Connect-ExchangeOnline
Enable-Mailbox -Identity user@contoso.com -Archive
```

## 2. Create the tag

This one applies to the whole mailbox and moves everything older than three years:

```powershell
New-RetentionPolicyTag "Archive after 3 years" -Type All -RetentionEnabled $true -AgeLimitForRetention 1095 -RetentionAction MoveToArchive
```

If you want users to be able to archive a folder sooner themselves, add a personal tag:

```powershell
New-RetentionPolicyTag "Archive after 1 year" -Type Personal -RetentionEnabled $true -AgeLimitForRetention 365 -RetentionAction MoveToArchive
```

## 3. Put the tags in a policy

```powershell
New-RetentionPolicy "Archive policy" -RetentionPolicyTagLinks "Archive after 3 years","Archive after 1 year"
```

Leave out the second name if you skipped the personal tag.

## 4. Assign the policy

```powershell
Set-Mailbox -Identity user@contoso.com -RetentionPolicy "Archive policy"
```

## 5. Start it and check

The Managed Folder Assistant does the moving. It visits each mailbox at least once every seven days. You can ask it to start now:

```powershell
Start-ManagedFolderAssistant -Identity user@contoso.com
```

Give it time, then compare the archive before and after:

```powershell
Get-MailboxStatistics user@contoso.com -Archive | Format-List ItemCount,TotalItemSize
```

If nothing moves, check the size of the mailbox. Below 10 MB the assistant doesn't run by itself, which is easy to run into with a fresh test account.

Microsoft documents the same steps in [Create a retention policy in Exchange Online](https://learn.microsoft.com/exchange/security-and-compliance/messaging-records-management/create-a-retention-policy).
