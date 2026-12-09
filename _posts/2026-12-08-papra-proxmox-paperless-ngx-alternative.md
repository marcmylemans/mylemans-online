---
title: 'Papra on Proxmox: A Lighter Paperless-ngx Alternative'
description: 'I installed Papra on Proxmox with one command, scanned a 12-page workbook in about three minutes and made every word searchable. What works and what is off.'
date: '2026-12-08 13:00:00 +0100'
categories: [Self-hosting, Proxmox]
tags: [papra, paperless-ngx, proxmox, lxc, ocr, document management, homelab, youtube]
image: {path: /assets/img/posts/bFa5--zIQkI.jpg, alt: 'Papra on Proxmox: A Lighter Paperless-ngx Alternative'}
---

I scan something about once a week: a letter, a warranty slip, a handout from a training day. Until now that meant my phone, a cleared desk and a fight with the ceiling light. The scans ended up in a folder I never searched, because nothing in it was searchable.

So I set up a small document archive on my own Proxmox server and fed it real paper. The app is Papra, an open source document manager that's a lot lighter than Paperless-ngx, the one most people know. This post is the whole route from paper to search hit, including the parts that are switched off when you host it yourself.

> **The short version:** Papra installs on Proxmox with one command from the community scripts and runs in a small unprivileged LXC (Debian 13, 2 cores, 2 GB of memory with the defaults). I scanned a 12-page A4 workbook in about three minutes, exported it as one searchable PDF and dropped it into Papra, where every word is searchable. Papra also reads plain JPGs. Two things to know: uploading the same scan twice fails with `The document already exists`, which is the duplicate check doing its job, and on a self-hosted instance email intake is disabled and AI auto-tagging isn't available. You still get upload, text extraction, search and rule-based tags.
{: .prompt-tip }

> **Disclosure:** CZUR sent me the Shine Ultra scanner used in this post for free. I wasn't paid for the video or this post, and nobody from CZUR saw either before they went live.
{: .prompt-warning }

{% youtube "https://youtu.be/bFa5--zIQkI" %}

## Why not just Paperless-ngx

Paperless-ngx is good and I'm not here to talk anyone out of it. For my once-a-week paperwork it felt like a lot of moving parts for one filing cabinet. What I wanted was simple: give it a page, let it read the text, find the page again later by typing a word.

Papra does that in one small container. That's the whole reason I picked it. If you already run Paperless-ngx and you're happy, stay where you are.

## One command on the Proxmox host

There's a [community script](https://community-scripts.org) for [Papra](https://papra.app), so the install is one line pasted into the shell of the Proxmox host itself, not a VM. If Proxmox is new to you, [my first home server post](/posts/build-your-first-home-server-proxmox/) gets you to that shell.

I took the default settings. The script builds an unprivileged container with Debian 13, 2 cores and 2 GB of memory, then installs Papra inside it. When it's done it prints the address, on port 1221.

One line in the output is red: `IPv6 Internet Not Connected`. I don't use IPv6 in my lab, so that one is fine and you can ignore it for the same reason.

On the first visit you register an account and create an organization. After that you're looking at an empty home screen that's waiting for paper.

## Getting paper in: scan, export, check

The scanner is a CZUR Shine Ultra, a camera on an arm with auto-scan. I put a page down, take my hand away and it fires, so there's no button to press. The test document was a workbook from a training day, twelve loose A4 pages. That took about three minutes, so roughly fifteen seconds a page including my own fumbling. The scanner itself gets [its own review](/posts/czur-shine-ultra-review/).

Then I export the stack as one searchable PDF. That means the scanner software reads the text and hides it behind the picture of the page. The export dialog asks for the language of the text and it defaults to English. The workbook is English, so that was right. For anything else, pick the language of the paper, not the language of the app.

Before the file goes anywhere I do one check: open the PDF, search for a word I know is in there and see if it highlights. If it does, the text layer is real.

## Into Papra and the tab that matters

Getting it into Papra is drag and drop. The upload takes a few seconds and the document page shows a preview.

The tab I'd look at first is Content. That's the text Papra pulled out of the file. It's what search uses. Most of mine was clean. Where it fell over was a logo, which came out as `gio.vlh & deve'opmef-1`. For search that doesn't matter, because nobody searches for a logo.

Papra also reads a plain photo. I uploaded a JPG of a page from a Dutch book straight from the scanner, without making a PDF first. It still found the words in it.

## The upload that got refused

This one happened by accident. I uploaded the same scan a second time and the upload panel went red: `1 documents failed`, with `The document already exists` underneath.

The second file had a completely different name, so Papra isn't comparing file names. It's comparing what's in the file. Once I understood that, I liked it. When you dump a pile of scans into an archive, a duplicate check is what keeps it from filling up with the same letter three times.

> If Papra refuses an upload with `The document already exists`, the file isn't broken and the upload didn't half fail. The same content is already in your archive under another name. Search for it; don't rename the file and try again.
{: .prompt-warning }

## Search, then tags

Search is the point of all of it. I typed `hack` in the quick search and both pages from that Dutch book came up, the JPGs included. That's the moment the folder of scans turned into something I'd use.

To keep things findable I made a tag called Training and put it on the workbook. Papra also has tagging rules, which tag a document automatically when its text matches something. I haven't built any yet, so no verdict on those.

## What's off when you host it yourself

Two features in the menu don't work on my instance. I'd rather you hear that here than find out after the install.

- **Email intake.** You can forward emails to Papra, but the settings page says `Intake Emails are disabled on this instance`. Turning it on goes through a separate relay service. I haven't set that up.
- **Auto tagging.** That page says `Auto tagging is currently not available for your organization`.

So what I have today is upload, text extraction, search and tags. For my paperwork that's the part that matters.

One more thing I haven't done yet. The script page mentions an ingestion folder inside the container, where anything you drop gets imported by itself. For now I upload by hand.

## What I'd tell a friend doing this

Start with the container and one real document, not with a plan for your whole paper pile. Scan it, export it as a searchable PDF with the right language, check the text layer in a PDF reader, then upload it and open the Content tab. If the word you search for is in that tab, the chain works and everything after that is repetition.

Pick your scanner by your paper. An overhead scanner took me about fifteen seconds a page on loose A4, which is fine for a workbook and slow for forty pages every week. For big loose stacks a sheet-fed scanner is quicker. For books, receipts and anything you don't want to push through rollers, a camera on an arm is the better fit.

An archive like this also needs a backup the day it holds anything you care about. Mine runs as a container on [the cluster I built this autumn](/posts/proxmox-cluster-without-a-monitor/), so I'd put that container in a backup job before the first real letter goes in.

## FAQ

### Is Papra a good alternative to Paperless-ngx?

For a small personal archive, yes. Papra runs in one small container, reads the text in PDFs and images and makes it searchable. Paperless-ngx does more, so if you need its extra features, Papra will feel thin.

### How do I install Papra on Proxmox?

Run the Papra script from the Proxmox community scripts in the shell of the host. With the default settings you get an unprivileged Debian 13 container with 2 cores and 2 GB of memory. The script prints the address on port 1221 when it finishes.

### Why does Papra say "The document already exists"?

Because the same content is already in your archive. Papra compares what's in the file, not the file name, so renaming the file doesn't help. Search for the document you already have.

### Can Papra read scanned images without a searchable PDF?

Yes. I uploaded plain JPGs from the scanner and Papra extracted the text, including Dutch pages. The Content tab on a document shows exactly what it read.

### Do email intake and AI auto-tagging work on self-hosted Papra?

Not out of the box on my instance. Email intake shows as disabled and needs a separate relay service to switch on. Auto tagging reports that it isn't available for my organization.

## Learn the Proxmox side properly

> A container on Proxmox stops feeling like magic once you know what an LXC is and where its storage lives. The virtualization path on [Mylemans Labs](https://labs.mylemans.online) walks through that in order, free.
{: .prompt-info }

Prefer to watch? The full build is on [Mylemans Online on YouTube](https://www.youtube.com/@mylemansonline), next to the rest of the homelab and IT content.
