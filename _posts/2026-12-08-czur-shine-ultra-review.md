---
title: 'CZUR Shine Ultra Review: Better Than Scanning by Phone?'
description: 'I tested the CZUR Shine Ultra overhead scanner on cards, books and a 12-page workbook: about 15 seconds a page, good OCR, glare on glossy paper and no Linux.'
date: '2026-12-08 13:00:00 +0100'
categories: [Hardware, Reviews]
tags: [czur, shine ultra, book scanner, ocr, document scanner, review, youtube]
image: {path: /assets/img/posts/mrV30fpRAvw.jpg, alt: CZUR Shine Ultra overhead scanner next to an open book and a PDF icon}
---

The CZUR Shine Ultra is an overhead scanner: a camera on an arm that photographs whatever you put under it and turns it into a PDF. CZUR sent me one, I set it up on my desk and I've used it over a few sessions on cards, books and one stack of loose A4.

My question going in was a practical one. I scan something about once a week and I was doing it with my phone, which means clearing the desk, fighting the light and holding the phone straight. So this review answers whether a dedicated scanner is better than that and where it isn't.

> **The short version:** For occasional scanning, yes, it beats a phone. Auto-scan fires as soon as your hand leaves the page, so a 12-page A4 workbook took me about three minutes, roughly 15 seconds a page. The text recognition was good as long as I picked the right language in the export dialog, which defaults to English. The catches: it only works on a USB cable to a Windows or Mac PC, there's no Linux software for this model, glossy cards get a bright spot from the lamp that ends up in the scan, and the finger removal doesn't remove a whole hand.
{: .prompt-tip }

> **Disclosure:** CZUR sent me this unit for free. I wasn't paid for the video or this post, and nobody from CZUR saw either before they went live.
{: .prompt-warning }

{% youtube "https://youtu.be/mrV30fpRAvw" %}

This is a first honest look after a few sessions, not a long-term test.

## Setting it up

The base and the arm go together without tools. One USB cable runs to the PC and the foot pedal plugs into the scanner. Then a black mat goes on the desk under the camera. The mat matters more than it looks: the software finds the edges of a page much more easily against black.

The software is a download from CZUR's site for Windows and macOS. There is no Linux version for this model. CZUR confirmed that to me when I asked, so if your desk PC runs Linux, this isn't your scanner.

On first launch the software offers two modes, Scanner and Visual Presenter. The second one turns it into a document camera. I only used Scanner.

## The check most people skip: the export language

When you export a searchable PDF, the dialog asks which language the text is in. It defaults to English. The software uses that to read the page. Pick the language of the paper before you export, because that choice decides how good the hidden text layer is.

Then test it the cheap way. Open the PDF, search for a word you can see on the page and check that it highlights. I did that on the 12-page workbook and the word lit up on the pages where it appears.

The export panel offers Word and Excel with text recognition, PDF, searchable PDF, TXT and TIFF. The scans themselves are JPGs.

## What I scanned and how it went

| Test | Result |
| --- | --- |
| Single cards, auto-scan | Fires once my hand is out of the frame. With my arm still in view it waited. |
| 12 loose A4 pages, auto-scan | About 3 minutes, so roughly 15 seconds a page including my own fumbling |
| Poster | Fine |
| Glossy postcards | Bright spot from the lamp on every card, baked into the saved scan |
| Books | A yellow guide line marks the spine; press the pedal per spread |
| Book pages held open by hand, no finger cots | My hand is still in the final PDF |

The timing comes from the screen recording of the scan session, start of the first page to the end of the last.

The auto-scan is the feature I'd miss most. There's no button and no pedal for loose pages: put the page down, take your hand away, done. That's what makes it quicker than a phone, where every page is a new photo to line up.

The glare is the one that surprised me. A poster scanned fine, but four glossy postcards in a row each got a hotspot from the lamp. You can see it in the thumbnails afterwards. If most of what you scan is glossy, look at that before buying.

The finger removal is built around the finger cots in the box. I held a book open with my bare hand flat on the page and the software left the hand in. So it tidies up fingertips at the page edge; it doesn't erase a hand.

It will also photograph anything else you put under it. I tried a mug and a plant. It's a camera, so it works, but that's not what I'd buy it for.

## Who should buy it and who shouldn't

| Your situation | What I'd do |
| --- | --- |
| A few pages a week, tired of the phone | This fits |
| Bound books, receipts, fragile paper | This fits; nothing goes through rollers |
| Forty loose pages every week | Get a sheet-fed scanner, it will be quicker |
| Mostly glossy photos or cards | Test for glare first |
| Linux on the desk PC, or scan-to-network without a PC | Not this model |

## Verdict

What worked: it's fast to use, the auto-scan removes the fiddling, book mode with the spine guide does its job and the text recognition was good in my testing once the language was set.

What I'd improve: it's tied to a PC by a USB cable and doesn't scan to a network folder by itself, there's no Linux software, glossy paper gets glare and the finger removal has clear limits.

What I haven't tested: scanning with the finger cots on, the Word and Excel export, long books and anything over a longer period. I also haven't compared it against a sheet-fed scanner on the same stack.

If you scan now and then and your phone annoys you, I'd look at it. If you process stacks, I wouldn't.

**Links from the video**

- [CZUR](https://www.czur.com), for the current models and price
- What I do with the scans afterwards: [Papra on Proxmox, a lighter Paperless-ngx alternative](/posts/papra-proxmox-paperless-ngx-alternative/)

## FAQ

### Is the CZUR Shine Ultra better than scanning with a phone?

For regular paperwork, yes. The lamp, the fixed camera and auto-scan take away the lining up and the lighting problems. A 12-page A4 stack took me about three minutes.

### Does the CZUR Shine Ultra work on Linux?

No. The software for this model is Windows and macOS only, which CZUR confirmed to me. It also needs that PC connected by USB while you scan.

### How fast is the CZUR Shine Ultra?

About 15 seconds a page on loose A4 with auto-scan, measured on a 12-page workbook that took roughly three minutes. That includes me placing and removing each page.

### Does the CZUR Shine Ultra scan glossy photos without glare?

Not in my test. Glossy postcards each got a bright spot from the lamp and it was saved into the scan. A matte poster scanned fine.

### Why is the text in my CZUR searchable PDF wrong?

Check the language in the export dialog first. It defaults to English and the software reads the page in the language you pick there. Export again with the language of the paper and search the PDF for a word to test it.

## Learn the storage side properly

> Scans you care about need a backup like any other data. The Backup & DR path on [Mylemans Labs](https://labs.mylemans.online) walks through snapshots and the 3-2-1 rule in order, free.
{: .prompt-info }

Prefer to watch? The full look is on Mylemans Online Extra, my second YouTube channel, where the unboxings and hardware first looks go.
