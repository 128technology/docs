---
title: Cloud Conductor Upgrade
sidebar_label: Cloud Conductor Upgrade
---

Some legacy Azure and AWS installations including installations originating from the historical 5.4.4 private offer, have a disk layout that cannot be automatically converted to the layout required for image-based software delivery. Specifically, these installations did not use LVM for partitioning. For these systems, the automatic resizing of disk partitions will fail and they cannot be upgraded. Installing a newer package on an old VM does not change its disk layout.

This guide documents the upgrade path for Conductor deployments moving from a non-LVM, SSR package-based cloud deployment to an image-based cloud deployment. For these systems, the upgrade requires a new deployment with an image-based installation using the official SSR BYOL image for either [AWS](intro_installation_byol_aws_conductor.mdx) or [Azure](intro_installation_byol_azure_conductor.mdx).

:::important
Mist-managed routers are not affected and do not require this procedure.
:::

### How can I tell if my upgrade path is not possible with standard upgrade procedures?

Run the following command on your conductor instance to determine whether you require the upgrade-via-migration process.

`[root@t236-dut1 t128]# lvm lvs`

If nothing is returned from the command, then you must use the upgrade-via-migration procedure.

If any output is returned, then you do not need to rebuild your conductor on a new instance. You can follow the standard [image-based (post 6.3.0) upgrade procedure](upgrade_ibu_conductor.mdx). 

### Upgrade Failure Messages

If you have already initiated an upgrade and received any of the following log messages or errors, these indicate that the upgrade failure is due to disk partition restrictions (non-LVM disk configuration).

- `SSR firmware upgrade failed for the local node: Failed to prepare SSR for upgrade.`
- `SSR firmware download failed: Failed to download supplementary packages for SSR upgrade.`
- `Failed to prepare disk for conversion:` 
- `Prerequisites for disk preparation are not met:` 
- `Failed to determine root volume size:` 
- `Failed to get root volume info:` 
- `lvm failed to get volume report for volume group vg00:` 
- `Error running "/usr/sbin/lvm lvs -o lv_name,lv_size --units G vg00 --reportformat json": exit status 5 100.00%`

## Conductor Upgrade via Migration 

Migrating a non-lvm, package-based cloud conductor to an LVM, image-based cloud deployment requires the backup procedure covered in Step 1 of this guide. 

The creation of a new VM and redeployment of the conductor depends on your current deployment, as well as your security needs. There are two types of deployments to consider when upgrading your cloud conductor. 

 - **Option A:** A private IP attached to the conductor VM, with a corresponding public IP that is is managed by the external NAT/Firewall. This is the recommended deployment model, whether you have a standalone or HA network. It is more secure, with access to the conductor limited by the rules configured on the firewall. If this is not your default network configuration, you can use this guide to migrate to this configuration.
 - **Option B:** Public and private IPs attached to the conductor VM. This deployment type provides a public IP address on the conductor, giving it direct access to the internet.  

The procedures that follow deploys either a standalone Session Smart Conductor (node0), or a Highly Available Session Smart Conductor (node0, node1) in Azure from the BYOL marketplace image, using an ARM template, a parameters file and a cloud-init file. Allow approximately 60 minutes to complete the upgrade process.

If your deployment model is Option A, continue with the Backup Procedure in Step 1, and then select the migration path for Option A offered at the end of the backup procedure.

If your deployment model is Option B, continue with the Backup Procedure in Step 1, and then select the migration path for Option B offered at the end of the backup procedure.

Backup procedures are the same for Standalone or High Availability Conductors. The  Migration procedures are different for each type of deployment. 

- [Create a Conductor Backup File](upgrade-cloud-image-backup.md)
- [Standalone Cloud Conductor Upgrade Process: Option A](upgrade-cloud-cond-single-process.md)
- Standalone Cloud Conductor Upgrade Process: Option B
- [HA Cloud Conductor Upgrade Process: Option A](upgrade-cloud-cond-ha-process.md)
- HA Cloud Conductor Upgrade Process: Option B
