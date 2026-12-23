---
title: 'UrBackup on Windows Server: Install, Deploy, Restore'
description: 'Set up UrBackup on Windows Server: install the server, push the client to every machine with Group Policy and restore a full image. Steps plus three videos.'
date: '2023-01-11 08:00:00'
categories: [Self-hosting, Backup]
tags: [server 2022, gpo, windows 11, urbackup, backup, tutorial, youtube]
image: {path: /assets/img/posts/ig6by0vgpyQ.jpg, alt: UrBackup - Installing the Backup Server!}
---

UrBackup is a free, open source backup server that makes file and image backups of your Windows machines. I set it up for my lab in three videos: first the server, then the client on every machine and finally a restore.

This page has the steps next to the videos, so you don't have to pause and rewind.

> **The short version:** install the UrBackup server, open `http://localhost:55414`, create an admin account and pick an NTFS volume for the backups. Deploy the client MSI with a computer GPO; the server finds clients on the same subnet by itself. To restore an image, boot the machine from the UrBackup restore USB stick, log in to the server and pick a disk that's at least as large as the original. Don't skip the admin account: until you create one, anyone who can reach the web interface can see all your backups.
{: .prompt-tip }

The videos are from 2023. I checked the steps against the [UrBackup manual](https://www.urbackup.org/administration_manual.html) in December 2026, when the server was at 2.5.39 and the client at 2.5.32, so some screens may look different.

## Install the backup server

{% youtube "https://youtu.be/ig6by0vgpyQ" %}

1. Download the Windows server installer from the [UrBackup download page](https://www.urbackup.org/download.html) and run it.
2. Open the web interface on the server: `http://localhost:55414`.
3. In the settings, go to the users and add an admin account.
4. In the general server settings, set the backup storage path. Use a separate volume, formatted as NTFS. ReFS and FAT aren't supported.
5. Still in the general settings, fill in the server URL with the server's own address, such as `http://192.0.2.10:55414`. Without it, users can't open their backups from the client.
6. Exclude the `urbackup_tmp_files` folder inside your backup path from your virus scanner. In Windows Security that's under **Virus & threat protection > Manage settings > Exclusions**.
7. Fill in the mail settings if you want reports, then send a test mail.

Step 6 looks optional, but the status page shows a red warning until you do it. UrBackup writes a harmless test file to that folder to see if a scanner steps in, so Defender may report a virus there.

> **There is no password after the install.** Anyone who can open port 55414 sees every backup until you add an admin account. Do that before you add clients.
{: .prompt-warning }

At the end of the video I also turn on Data Deduplication in Windows Server for the data volume. I use the VDI type because image backups are VHD files. The temporary folder is excluded. That's optional.

Think about the storage path before the first backup runs. UrBackup uses one storage location. The manual calls moving it later lengthy and difficult.

## Deploy the client with Group Policy

{% youtube "https://youtu.be/OPYVI60i54w" %}

You could walk past every machine with the installer, but in a domain Group Policy does it for you. You need the client as an MSI, not the EXE. The download page has two: one with a tray icon and one without.

1. Put the MSI in a shared folder that your computers can read. Group Policy installs it as the computer, not as the user, so give **Domain Computers** read access. In the video I use a folder in `NETLOGON`, because every domain computer can already read that.
2. In Group Policy Management, create a new GPO and link it to the OU with your servers or workstations.
3. Edit it and go to **Computer Configuration > Policies > Software Settings > Software installation**.
4. Right-click, choose **New > Package** and type the full network path to the MSI, such as `\\server\share\UrBackup.msi`. Don't browse to a local drive, because the clients can't reach that path.
5. Choose **Assigned**.
6. Restart a test machine. The client installs while Windows starts. Check **Installed apps** on the machine, then the status page on the server.

If the package doesn't show up, `gpresult /r /scope computer` tells you whether the machine received the GPO at all.

The server looks for clients on its own subnet and can take up to 50 seconds to find one. If your clients are in another subnet or VLAN, add them with **Add new client** on the status page, by IP address or hostname. The server connects to the client, so the client has to accept TCP 35621 and 35623 and UDP 35622.

A client trusts the first server it sees. If you ever rebuild the server, carry its identity keys over (the manual shows which files). Otherwise your clients see a stranger and refuse it.

### What it backs up by default

| Backup | Default interval |
|---|---|
| Incremental files | Every 5 hours |
| Full files | Every 30 days |
| Incremental image | Every 7 days |
| Full image | Every 30 days |

Image backups only cover the C: volume until you change **Volumes to backup**. If your server keeps its data on D:, make it `C;D`.

## Restore an image backup

{% youtube "https://youtu.be/ICxtXohdmG4" %}

1. Download the restore ISO from the same download page and write it to a USB stick. For a VM you can mount the ISO directly.
2. Boot the machine you want to restore from it, preferably on a wired connection.
3. Choose the graphical interface and set your keyboard layout. Do that before you type a password, because the default is US.
4. It searches for the backup server. If it doesn't find yours, type the IP address or hostname.
5. Log in with an account from the UrBackup server.
6. Pick the client, the image and the disk to restore to. Read the review screen, then start the restore.
7. When it's done, take out the USB stick or eject the ISO and restart.

In the video I do this on a Generation 2 VM in Hyper-V, with Secure Boot left on.

> **The restore overwrites the disk you pick.** Check it twice. It also has to be at least as large as the original disk, even if most of that one was empty.
{: .prompt-warning }

Restoring to different hardware can end in a blue screen at the first boot. If startup repair doesn't fix it, you may need a repair install from the Windows media. It's better to find that out on a spare machine or a VM than on the day you need the backup.

You don't need any of this for a single file. Open the web interface, browse the client's backups and download what you need.

## FAQ

### What is the default UrBackup password?

There isn't one. After the install the web interface on port 55414 is open to anyone who can reach it, until you add an admin account in the settings.

### Why doesn't UrBackup find my client?

Usually because it's in another subnet. The server finds clients with a broadcast, which stays inside its own network. Add the client by IP address or hostname and check that TCP 35621 and 35623 and UDP 35622 are open on it.

### Can I deploy the UrBackup client with Group Policy?

Yes. Use the MSI version, put it on a share that Domain Computers can read and assign it under Computer Configuration. It installs the next time the computer starts.

### Can I restore an UrBackup image to a smaller disk?

No. The target disk has to be at least as large as the disk the image was made from.

### Does UrBackup make image backups of Linux?

Yes, since version 2.5, but it takes more work than on Windows. The client needs a snapshot method such as the dattobd kernel module and you restore it differently. The [UrBackup blog](https://blog.urbackup.org/category/urbackup-client) has the steps. I only cover Windows here.

## Learn the backup side properly

> A backup only counts once you've restored it, so practise on a test machine first. The Backup & DR path on [Mylemans Labs](https://labs.mylemans.online) walks through snapshots and the 3-2-1 rule in order, free.
{: .prompt-info }
