---
title: 'Convert a Windows ISO to VHDX for Hyper-V With PowerShell'
description: 'Turn a Windows ISO into a bootable VHDX for Hyper-V with one PowerShell command: pick the edition, add an unattend.xml and catch the error that stays hidden.'
date: '2024-05-09 08:00:00'
categories: [Hyper-V, Scripts]
tags: [hyper-v, powershell, iso, vhdx, convert-windowsimage, template, windows server, homelab]
image: {path: /assets/img/posts/iso-to-vhdx/cover.png, alt: Convert a Windows ISO to VHDX for Hyper-V with PowerShell}
---

In the video for [my automated RDS lab](/posts/HomeLabAutomation/) I built the Hyper-V template by hand. Create a VM, install Windows Server from the ISO, add .NET 3.5, run sysprep, wait for the shutdown, delete the checkpoint, mount the disk, copy an answer file into it. It works, but it's the same list of clicks every time you want a fresh template.

You can skip nearly all of that. An ISO already contains a Windows image that's ready to be applied to a disk, so PowerShell can create the VHDX, put Windows on it and make it bootable without ever starting a VM. Here's the command, what each part does and the two things that are most likely to trip you up.

> **The short version:** download `Convert-WindowsImage.ps1`, load it with a dot in front (`. .\Convert-WindowsImage.ps1`) and run `Convert-WindowsImage` from an elevated PowerShell with `-SourcePath` (your ISO), `-Edition`, `-VHDFormat VHDX`, `-DiskLayout UEFI` and `-VHDPath`. UEFI means a Generation 2 VM; use BIOS for Generation 1. Look up the exact edition name with `Get-WindowsImage` first, because a name that matches two editions stops the script. If you use the `main.ps1` from my HomeLab repo, check that the file exists afterwards: it says "complete" even when the conversion failed.
{: .prompt-tip }

## What you need

- A Windows PC or server where you can open PowerShell as administrator. The Hyper-V role isn't required for the conversion itself, only to run the VM afterwards.
- A Windows ISO. Microsoft has evaluation versions of [Windows Server 2022](https://www.microsoft.com/en-us/evalcenter/download-windows-server-2022) and [Windows Server 2025](https://www.microsoft.com/en-us/evalcenter/download-windows-server-2025).
- `Convert-WindowsImage.ps1`. The original lives in [the Convert-WindowsImage project on GitHub](https://github.com/x0nn/Convert-WindowsImage). There's a copy in the `TemplateBuilder` folder of [my HomeLab repo](https://github.com/marcmylemans/HomeLab), together with a sample answer file.

On Windows Home you'll need an extra step to get Hyper-V itself; I wrote that down in [enabling Hyper-V on Windows 11 Home](/posts/EnableHyperv-Windows11-Home/).

## First, ask the ISO what's inside

A Windows Server ISO holds several editions in one file. Standard and Datacenter, each with and without the desktop. The script needs to know which one you want, so get the exact names before you start:

```powershell
$iso = "C:\ISO\WindowsServer2022.iso"

$drive = (Mount-DiskImage -ImagePath $iso -PassThru | Get-Volume).DriveLetter
Get-WindowsImage -ImagePath "$($drive):\sources\install.wim" |
    Select-Object ImageIndex, ImageName
Dismount-DiskImage -ImagePath $iso
```

If it can't find `install.wim`, look for `install.esd` in the same folder and use that name instead. Some ISOs ship with that compressed version. The conversion script handles both.

Write down the full name, including the part between brackets. `(Desktop Experience)` is the version with the normal Windows desktop; without it you get Server Core.

## The command

Open PowerShell as administrator, go to the folder with the script and load it:

```powershell
Set-ExecutionPolicy Unrestricted -Scope Process -Force
Unblock-File .\Convert-WindowsImage.ps1
. .\Convert-WindowsImage.ps1
```

That last line starts with a dot and a space on purpose. The file only contains a function. Run it the normal way and nothing seems to happen; with the dot, the function stays available in your session.

Then convert the ISO:

```powershell
New-Item -ItemType Directory -Path "C:\HyperV\Templates" -Force

Convert-WindowsImage -SourcePath "C:\ISO\WindowsServer2022.iso" `
    -Edition "Windows Server 2022 Standard (Desktop Experience)" `
    -VHDFormat "VHDX" `
    -DiskLayout "UEFI" `
    -SizeBytes 64GB `
    -VHDPath "C:\HyperV\Templates\WindowsServer2022.vhdx" `
    -Verbose
```

| Parameter | What it does |
|---|---|
| `-Edition` | The name from the previous step. The index number works too. |
| `-VHDFormat` | `VHDX` or `VHD`. It has to match the extension in `-VHDPath`. |
| `-DiskLayout` | `UEFI` for Generation 2 VMs, `BIOS` for Generation 1. |
| `-SizeBytes` | The maximum size. The disk is dynamic by default, so the file only grows as it fills up. |
| `-Verbose` | Shows each step. I'd leave it on, otherwise you're looking at a quiet window. |

An existing file with the same name gets overwritten, so don't point `-VHDPath` at a disk you still need.

## Skip the setup questions with an unattend.xml

The VHDX from the previous step boots into the Windows first-run questions: region, keyboard, administrator password. For one VM that's fine. For a template you'll use ten times, an answer file does it for you. Add these two lines to the command, above `-Verbose`:

```powershell
    -UnattendPath "C:\HomeLab-main\TemplateBuilder\unattend.xml" `
    -Feature "NetFx3"
```

`-UnattendPath` copies your answer file into the root of the Windows drive, which is the step I did by hand in the video. `-Feature "NetFx3"` switches on .NET Framework 3.5 using the files on the ISO.

You can generate your own file with the [Windows Answer File Generator](https://www.windowsafg.com/) or start from the sample in my repo. If you take the sample, change these first:

1. **The password.** It's in there twice, in plain text. Everybody who downloads the sample has the same one.
2. **Region and keyboard.** Mine are set to Belgium (`nl-BE` with a Belgian keyboard). Typing a password on the wrong layout is no fun.
3. **The comment block at the top.** XML wants the `<?xml ...?>` line to be the very first thing in the file, so remove the comment above it.

The password stays readable inside the template, so use a lab password and never one you use anywhere else.

## When it says complete but there's no VHDX

My repo also has a `main.ps1` that wraps all of this: fill in the paths at the top, run it, done. It has a flaw you should know about. I set it to silence errors, while the last line prints a success message no matter what happened. Point it at an ISO that doesn't exist and you still get:

```text
VHD creation and customization complete. VHD is located at C:\HyperV\Templates\WindowsServer2022Template.vhdx
```

There's no VHDX at that location. So either run `Convert-WindowsImage` directly like above, where you do see the errors, or change `silentlycontinue` to `Continue` near the top of `main.ps1`. In both cases, this is the check that counts:

```powershell
Test-Path "C:\HyperV\Templates\WindowsServer2022.vhdx"
```

> **If Convert-WindowsImage finishes without creating a VHDX,** check the edition name first. `There is more than one WindowsImage (Edition) available` means your text matches several editions: "Windows Server 2022 Standard" also matches the Desktop Experience version, so use the index number for Server Core. `The filter did not find any WindowsImages (Edition)` means nothing matches, which happens easily with an evaluation ISO because its edition names can be different from the retail ones.
{: .prompt-warning }

Two other messages are easier to solve. `Images can only be applied by an administrator` means PowerShell isn't elevated. `There is a mismatch between the VHDPath file extension` means you asked for a VHDX and gave the file a `.vhd` name, or the other way around.

## Boot a VM from it

Keep the VHDX as your template and work on a copy. Once you boot the template itself, Windows finishes its setup and it's no longer a clean starting point.

```powershell
$vm = "lab01"
$folder = "C:\HyperV\VMs\$vm"

New-Item -ItemType Directory -Path $folder -Force
Copy-Item "C:\HyperV\Templates\WindowsServer2022.vhdx" "$folder\$vm.vhdx"

New-VM -Name $vm -Generation 2 -MemoryStartupBytes 4GB `
    -VHDPath "$folder\$vm.vhdx" -SwitchName "Default Switch"
Start-VM $vm
```

The `-Generation 2` has to match the UEFI layout you picked earlier. `Default Switch` exists on Windows 10 and 11; on Windows Server, use the name of your own virtual switch. If switches are new to you, [the Hyper-V networking chapter](/posts/Hyper-V-Chapter3/) explains the three types.

For a handful of VMs at once, I have [a script that deploys VMs from a template](/posts/Server2022-Hyper-V-VirtualMachineTemplates/) and asks for the CPU, memory and VLAN.

## What I'd tell a friend doing this

Look up the edition name before anything else. Run the command once without an answer file, so you know the disk boots, then add the `unattend.xml`. Keep the template in its own folder, away from your VM disks, so you don't attach the original by accident. And build a new one from a fresh ISO now and then, so your new VMs don't start with years of updates waiting.

After that, a new lab server is a file copy plus one `New-VM`.

## FAQ

### How do I convert an ISO to VHDX?

Use the `Convert-WindowsImage` PowerShell function with `-SourcePath` for the ISO, `-VHDFormat VHDX`, `-DiskLayout UEFI` and `-VHDPath` for the result. It works for Windows installation ISOs only, because it applies the Windows image inside the ISO to a new virtual disk.

### Can I just rename an ISO to VHDX?

No. An ISO is a copy of an installation disc, a VHDX is a hard disk with partitions and a boot loader. Windows has to be applied to the disk first, which is what the script does.

### Do I need Hyper-V to create the VHDX?

No. If Hyper-V isn't enabled, the script creates the disk through Windows itself. You only need Hyper-V to run a VM from it.

### Do I have to sysprep the VHDX?

Not when you build it straight from the ISO. The image on the installation media is already generalized, so every copy goes through its own first boot. You do need sysprep if you boot the VM, install software and want to turn that into a template.

### Why does Convert-WindowsImage say there is more than one WindowsImage available?

Your `-Edition` text matches more than one edition in the ISO. Use the full name including `(Desktop Experience)`, or pass the index number you get from `Get-WindowsImage`.

## Practise on the VMs you just built

> Now that a fresh server takes one command, you have no excuse not to break a few. [Mylemans Labs](https://labs.mylemans.online) has hands-on paths for Active Directory and PowerShell to try on them, free.
{: .prompt-info }
