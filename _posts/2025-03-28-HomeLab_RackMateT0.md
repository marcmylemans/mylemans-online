---
title: 'Mini PC Rack: DeskPi RackMate T0 Review with 3 HP Mini PCs'
description: 'A 10-inch rack for mini PCs: building the DeskPi RackMate T0 around three HP ProDesk 600 G4 Minis running Proxmox and Ceph, with a PDU and a hidden switch.'
date: '2025-03-28'
categories: [Homelab, Hardware]
tags: [deskpi, proxmox, minipc, ceph, rackmount, homelab]
image: {path: /assets/img/posts/rackmate-front.jpg, alt: DeskPi Rackmate T0 Review – My HP Mini PC Cluster in a 10" Rack}
---
{% youtube "https://youtu.be/-lN0Wyh-Y6o" %}

## Intro

Looking for a clean, compact way to house your homelab hardware? In this post, I’ll walk you through unboxing and assembling the [**DeskPi Rackmate T0**](https://www.amazon.de/dp/B0DPGZPTPP), and how I used it to build a powerful yet whisper-quiet Proxmox cluster using three HP Mini PCs.

---

## What’s in the Box?

The packaging is layered, and everything is well protected. Here’s what you get:

- Instruction manual with step-by-step guidance  
- Side panels, handles, and top brace  
- Two included screwdrivers  
- Acrylic top cover  
- Full screw set—no extra hardware needed  
- 1U front filler panel and bottom plate  
- 1U Hidden shelf (under the toolset!)

![Unboxing Contents](/assets/img/posts/rackmate-unboxing.webp)

---

## Assembly + My Homelab Story

While assembling the rack, I shared my homelab story—starting from a single desktop, to a noisy 2U server, and eventually to a quiet, efficient micro-cluster.

### My current setup:

- 3× HP ProDesk 600 G4 Mini PCs  
- Each with: i3-8100T, 32GB RAM, 2TB NVMe, 2.5GbE networking  
- Running: Proxmox for virtualization, Ceph for shared storage  
- Connected via 2.5GbE switch

![HP ProDesk Cluster](/assets/img/posts/prodesk-stack.jpg)

---

## Power and Mounting

I added a 10-inch PDU to the bottom of the rack. There’s a gap underneath—perfect for tucking away the power cable.

Also installed the included shelf and demoed the blank panel. All parts mount directly to the front rails—no cage nuts required.

![Mounted PDU](/assets/img/posts/rackmate-pdu.webp)

---

## Final Showcase

Here are a few shots of the completed build:

- **Inside:** power and network neatly managed

![Inside Rack](/assets/img/posts/rackmate-inside.jpg)  

- **Front view:** super minimal—switch is hidden

![Front View](/assets/img/posts/rackmate-front.jpg)  

- **Now:** Rack mounted in the Kallax

![Kallax Hack](/assets/img/posts/kallax-hack.jpg)

---

## What Would You Do?

Would you:

1. Keep the rack **displayed in your office** (inside a Kallax)?  
2. Or **hide it in the utility closet** for a cleaner space?

Let me know in the comments!

---

## Update: the finished rack with 3D-printed mounts

The rack didn't stay like this for long. The three ProDesks now each sit in their own 3D-printed 1U mount. I didn't design those myself: they're the [10" rackmount by farhoodliquor](https://www.printables.com/model/585091-10-inch-rackmount-for-mini-hp-prodesk-elitedesk-g1) on Printables, and the minis slid right in.

I also moved the PDU to the back. A blank panel at the front now hides the power bricks, which looks a lot cleaner.

While I was fitting everything, I noticed there was still room at the top of the rack, just enough for a 2.5GbE switch. So I designed a mount that replaces the top bar at the back and holds my XikeStor SKS3200-8E1X. It only fits that switch, or one with the same size (156.2 mm wide and 30.7 mm high). You can [download the STL for free](https://print.deskpi.com/models/126).

You can see the whole build in the video:

{% youtube "https://youtu.be/NQuqIrai7fg" %}

### Try this layout with your own gear

Sasha from RunAHomeLab turned my rack into an [editable starter build](https://runahomelab.com/rack-builder/?starter=t0-r1&utm_source=mylemans.online&utm_medium=referral&utm_campaign=rackmate-t0). You can move things around and share your own copy without changing mine. It's a planning tool, so measure your own parts before you buy or print anything. It may also show a 0.2 mm conflict on the ProDesks; mine fit fine in these printed mounts.

*Sasha and I tried each other's tools, and he links to my app PrivateGlue on his site. Nobody paid for this mention. His site has affiliate links; the link above isn't one.*

## 🙏 Thank You to My YouTube Members

A huge shoutout to the amazing people who support **Mylemans Online** through channel memberships.  
Your support helps keep the homelab running and allows me to create more tutorials, reviews, and behind-the-scenes content.

### Systems Specialist 
*Exclusive members-only videos + all previous tier perks*

- **Michael Jochum**

---

### Tech Enthusiast
*Loyalty badges • Custom emojis • Early video access*

- **Antonio Oliveira**  
- **Ringo Richter** 
- **Brian Ochoa** 
- **brian prinkki** 
- **Shogun Chungath** 
- **Josh Cochenour**  
- **Oliver Saarniit**

---

### Network Architect 
This tier is currently open! Want to see your name here and unlock **the highest level of support**?  
Join today and help shape the future of Mylemans Online.

---

*Want to support the channel?*  
[👉 Become a Member on YouTube](https://www.youtube.com/channel/UC1y0Dtbzss2I3mm45xPMm1Q/join)
