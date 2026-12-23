---
title: 'UrBackup: Install the Server, Deploy Clients, Restore'
description: 'Set up UrBackup in three videos: install the backup server, deploy the client to servers and workstations with Group Policy and restore a full image backup.'
date: '2023-01-11 08:00:00'
categories: [Self-hosting, Backup]
tags: [server 2022, gpo, windows 11, urbackup, backup, tutorial, youtube]
image: {path: /assets/img/posts/ig6by0vgpyQ.jpg, alt: UrBackup - Installing the Backup Server!}
---

UrBackup is a free, open source backup server. I set it up for my lab in three videos: first the server, then the client on every machine and finally a restore.

You'll find the installers on the [UrBackup download page](https://www.urbackup.org/download.html). The [administration manual](https://www.urbackup.org/administration_manual.html) covers the settings.

## Install the backup server

{% youtube "https://youtu.be/ig6by0vgpyQ" %}

## Deploy the client with Group Policy

With the server running, I use Group Policy to install the UrBackup client on all servers and workstations.

{% youtube "https://youtu.be/OPYVI60i54w" %}

## Restore an image backup

In the last video I restore a full image backup to a machine.

{% youtube "https://youtu.be/ICxtXohdmG4" %}
