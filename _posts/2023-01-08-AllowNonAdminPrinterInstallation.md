---
title: 'Allow Users to Install Printer Drivers Without Admin Rights'
description: 'Let standard users install printer drivers on Windows 10/11 with Group Policy: the right setting under Driver Installation, plus the Printer and PNPPrinters class GUIDs.'
date: '2023-01-08 08:00:00'
categories: [Windows Server]
tags: [server 2022, printer, gpo, non admin, driver installation, group policy, tutorial, youtube]
image: {path: /assets/img/posts/sTIjM9f8e1Q.jpg, alt: Allow (Print) Driver installation (Non Admins)}
---
{% youtube "https://youtu.be/sTIjM9f8e1Q" %}

## Introduction:

Managing printer driver installations in a networked environment can often require administrative privileges. However, in many organizational settings, it's practical to allow non-administrator users to install printer drivers on their workstations. This guide will show you how to configure a Group Policy in Windows Server 2022 to enable this capability.

> **Correction (December 2026):** the first version of this post named the setting under **Device Installation Restrictions**. That one only controls which devices are allowed when you block others. It doesn't give normal users any rights. The steps below use the right one.
{: .prompt-warning }

### Video Tutorial:

For a step-by-step visual guide, watch our video tutorial:

### Step-by-Step Configuration Guide:

1) **Open Group Policy Management Console (GPMC):** Start by accessing the GPMC through your Server Manager or by searching for it in the start menu.

2) **Create or Edit a Group Policy Object (GPO):** Choose to either create a new GPO linked to your domain or edit an existing GPO that applies to the users or groups who need these permissions.

3) **Navigate to Printer Driver Installation Settings:** Go to Computer Configuration -> Policies -> Administrative Templates -> System -> Driver Installation.

4) **Allow Non-Admins to Install Printers:** Locate the setting "Allow non-administrators to install drivers for these device setup classes". Enable this setting and click on the "Show" button to add the device class GUIDs for printers:
- Class = Printer: {4d36e979-e325-11ce-bfc1-08002be10318}
- Class = PNPPrinters: {4658ee7e-f050-11d1-b6bd-00c04fa372a7}

> [System-Defined Device Setup Classes Available to Vendors](https://learn.microsoft.com/en-us/windows-hardware/drivers/install/system-defined-device-setup-classes-available-to-vendors)
{: .prompt-info }

5) **Apply and Test the GPO:** After setting up the policy, apply it by linking it to the appropriate OU. Test the policy by attempting to install a printer on a non-admin user's workstation to ensure the policy is effectively allowing the installation.

The driver has to be signed, otherwise a normal user still can't install it.

> **Printers shared from a print server are a different story.** Since August 2021 Windows only lets administrators install those drivers, because of the PrintNightmare vulnerabilities. The setting is called **Limits print driver installation to Administrators** and it's on by default. This policy doesn't change that. Leave it on and push the driver to your machines with software deployment instead.
{: .prompt-warning }

## Understanding Device Classes:

The GUIDs provided specify the device classes for printers and PNP printers, so the policy only covers printer drivers. It's still a trade-off: a printer driver is software that runs with high rights, so you give normal users more than they had.

## Additional Resources:

For more information on preventing or managing device installation, visit the following Microsoft documentation pages:

[Driver Installation Prevention](https://learn.microsoft.com/en-us/windows/security/threat-protection/security-policy-settings/devices-prevent-users-from-installing-printer-drivers)

[Manage Device Installation with Group Policy](https://learn.microsoft.com/en-us/windows/client-management/manage-device-installation-with-group-policy)

## Conclusion:

By configuring this Group Policy, you empower non-administrator users to install necessary printer drivers on their own, thereby reducing administrative overhead and enhancing productivity. The policy only covers printer drivers, but it does lower your security a little, so use it where the convenience is worth it.

