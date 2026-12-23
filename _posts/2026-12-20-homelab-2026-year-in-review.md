---
title: 'My Homelab in 2026: Fails, Saves and What''s Next'
description: 'My 2026 in the homelab: prints that went soft in a heatwave, a Proxmox cluster built without a monitor, a UniFi controller rebuilt from NetBox and 2027 plans.'
date: '2026-12-20 14:00:00 +0100'
categories: [Homelab, Community]
tags: [homelab, proxmox, netbox, unifi, 3d printing, year in review, youtube]
image: {path: /assets/img/posts/g2j9pqUwbxw.webp, alt: 'Homelab year in review: Marc next to a server rack'}
---

This year I watched my 3D prints go soft in a Belgian heatwave, showed a licence key to the whole internet and uploaded five videos in one afternoon. So here's my 2026 in the homelab, told as the moments I'll remember, with a quick look at what's in the rack right now.

If you only know the channel from one tutorial, this is also the short way to catch up: what I built, what I ripped out, what went wrong and what's planned for 2027.

> **The short version:** The lab now runs on three Lenovo Tiny PCs as one Proxmox cluster, with a separate NAS for the things I rely on. The lesson of the summer was PLA to PETG for printed rack parts. The save of the year was rebuilding a lost UniFi controller from NetBox. The most watched new video wasn't on the main channel: it was the cluster hardware video on Mylemans Online Extra, with more than 20,000 views. For 2027 I want two videos a month, starting with the Windows deployment series and a homelab documentation video.
{: .prompt-tip }

{% youtube "https://youtu.be/g2j9pqUwbxw" %}

## What's in the rack right now

Three little Lenovo Tiny PCs run Proxmox as one cluster, so if one of them dies, the virtual machines move over to the other two. Next to it sits my NAS with the movies and photos, which got a new motherboard not long before I recorded this.

The network is UniFi with a Sophos firewall in front. NetBox keeps track of what's plugged in where, which mattered more this year than I expected. Everything I run gets its own name, so one bookmark page opens all of it.

The full build is in [the cluster series](/posts/m720q-10-inch-rack-cluster-build/), so I'll keep it at that here.

## Hottest moment: my prints against a Belgian summer

I print a lot of rack brackets and mounts myself. I used PLA because it's easy, then Belgium had a real summer and the prints went soft.

So I switched to PETG, which handles heat a lot better. The PETG prints are what's holding the cluster together now.

## Most stubborn build: a cluster without a monitor

I set up the whole cluster without plugging a monitor into anything. A small KVM box, [the GL.iNet Comet X](/posts/glinet-comet-x-kvm-review/), got me into the BIOS of each node from my desk. It mostly worked. [The build log](/posts/proxmox-cluster-without-a-monitor/) has the parts where it didn't.

The question I get most about this cluster is whether the 10 gig cards cook inside such a tiny PC. I can't tell you yet, because the card doesn't give me a temperature to read. I'm printing a fan shroud so I can test with and without it.

## Best save: the controller I rebuilt from NetBox

I lost my UniFi controller, the thing that manages the switches and the access point. Normally that means starting from zero, but the switches and the access point still had their config. I read it out over SSH, put every port and every VLAN into NetBox and [rebuilt the new controller from there](/posts/rebuild-lost-unifi-controller-netbox/).

That was the moment documentation stopped feeling like homework. It also led to [NetBox publishing my services](/posts/publish-homelab-services-from-netbox/). A full video on homelab documentation is coming next year.

## The rule I keep

The stuff I play with and the stuff I rely on never share a box. The cluster is where I break things on purpose. The NAS is where my movies live. I can wreck the cluster on a Tuesday night and still watch something afterwards.

If you're starting your first homelab, that's where I'd start.

## Things I ripped out

The old cluster, three HP minis in a little rack with handles, made way for the new one. Its drives moved over.

I tried Checkmk for monitoring and took it out again, because I didn't like using it. That says more about me than about Checkmk.

MDT, the tool I've deployed Windows with for years, was retired by Microsoft. I wrote up [what still works and what I'd move to](/posts/mdt-retired-wds-deprecated-alternatives/), which is the start of the next series.

## Oops of the year

In the Beelink video, the lifetime licence key for the review unit was readable on screen. A viewer spotted it in the comments within days.

I blurred it and asked Fygo to replace the key. Since then I check every frame with a licence on it before I publish.

> If a licence key, token or password was ever visible in a published video or screenshot, blurring it afterwards isn't enough. Treat it as leaked and have it replaced.
{: .prompt-warning }

## Five videos in one afternoon

On 27 October I had five videos about the cluster ready: four for the second channel and one for the main one. I didn't space them out. I put them all live in one afternoon.

I wouldn't recommend it as a plan. It did lead to the surprise of the year.

## Biggest surprise: the best video isn't on the main channel

The video that did best this year is "Is This the Best Homelab Cluster?" on Mylemans Online Extra, my second channel. It passed 20,000 views in its first month. Extra is where the unboxings and the shorter first looks go, so if you like the hardware side, that's the place.

On the main channel, the most watched this year were my first home server tutorial with Proxmox, the Hyper-V to Proxmox migration and the zero trust VPN video with OpenVPN, which was sponsored.

## The website and the desk

The blog and the main site are one site now. Every video gets a written guide here with the exact commands. [Mylemans Labs](https://labs.mylemans.online), my free learning paths, is linked from the home page.

Behind the camera I finally built a proper setup: a second desk for top-down shots, a webcam that runs over a 12 metre fiber USB cable to my main PC, and a teleprompter.

## What's next in 2027

Two videos a month on the main channel is the goal. The first ones are the Windows deployment series with DeployR and the homelab documentation video. In February I'll be at PVEday in Ghent, so come say hi if you're there.

I'd also like to do more live streams. Testing DeployR and the other MDT alternatives live seems like a good first one. If you'd watch that, tell me in the comments under the video.

Thank you to the channel members, to everyone who left a comment that made a video better and to OpenVPN, Fygo and Beelink for trusting me with a video.

## What I'd tell a friend doing this

Keep the experiments and the data on separate boxes before you do anything clever. Write down what's plugged in where while it still works, because the day you need it is the day the controller is gone. Print anything that sits near warm hardware in PETG. And look at every frame before you publish a screen recording.

## FAQ

### What hardware does your homelab run on in 2026?

Three Lenovo Tiny PCs running Proxmox as one cluster, plus a separate NAS for movies and photos. The network is UniFi with a Sophos firewall. NetBox documents the ports and VLANs.

### Should I print rack mounts in PLA or PETG?

PETG. My PLA rack parts went soft during a hot summer. PETG handles heat a lot better. The cluster is held together by PETG prints now.

### Do 10GbE cards overheat in a Lenovo Tiny PC?

I can't say yet. The card in my nodes doesn't expose a temperature I can read, so I'm printing a fan shroud to test with and without it. I'll publish the result when I have numbers.

### Can you rebuild a UniFi controller without a backup?

Yes. The switches and the access point keep their last config, so you can read it out over SSH. I put mine in NetBox and rebuilt the new controller from there.

### What is Mylemans Online Extra?

It's my second YouTube channel, for unboxings, shorter first looks and hardware builds. The most watched video I made in 2026 lives there: the three-node cluster hardware video.

## Start your own lab the right way round

> If 2027 is the year you build a first homelab, start with the basics in order. The virtualization path on [Mylemans Labs](https://labs.mylemans.online) takes you from one box to your first VMs, free.
{: .prompt-info }

Prefer to watch? The full look is on [Mylemans Online on YouTube](https://www.youtube.com/@mylemansonline), next to the rest of the homelab and IT content.
