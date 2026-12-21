---
title: Upgrade Considerations
sidebar_label: Upgrade Considerations
---

Before upgrading, please review the following information.

:::important
After installing / upgrading to SSR 7.1.3, downgrading *to an earlier version* of SSR software where Configuration Integrity (CI) is not available is NOT supported.

Rollback to the previously installed version of software *is* supported.
:::

:::warning
An issue has been identified involving the use of the HA Sync Redundancy Plugin with SSR 7.0.1, which prevents proper functioning of the plugin. If you use the HA Plugin in your SSR deployment and are upgrading to SSR 7.X, it is recommended to upgrade to SSR 7.2.x and replace the plugin with a `bond` control interface.

Beginning with version 7.2.0, HA Sync Redundancy allows you to configure a non-forwarding `bond` device interface for the HA control traffic interface. Grouping this bond interface with multiple ethernet device interfaces provides redundancy in the event of a port or cable failure.

For configuration information, see [Configure HA Sync Redundancy](config_non_forwarding_ha_interfaces.md#configure-ha-sync-redundancy).
:::

:::important
**7.x Conductor Upgrades**

If you are upgrading a **conductor** that is currently running version 6.3.4 or lower, and you wish to upgrade to any version of 7.x, you must first perform a transitional upgrade of the conductor to version 6.3.5 - 6.3.7.

Once the conductor has completed the 6.3.5-6.3.7 transitional upgrade, you may then upgrade the conductor to any 7.x version of the SSR software.

If your conductor is currently running SSR version 6.3.5+, you may upgrade to 7.x normally.

**Routers that are being upgraded to 7.x DO NOT have to make a transitional upgrade step. The transitional upgrade through 6.3.5-6.3.7 applies ONLY to Conductor. Routers can be upgraded directly from pre-7.x to 7.x.**
:::

:::important
Some legacy Azure and AWS installations, including installations originating from the historical 5.4.4 private offer, have a disk layout that cannot be automatically converted to the layout required for image-based software delivery. Specifically, these installations did not use LVM for partitioning. For these systems, the automatic resizing of disk partitions will fail and they cannot be upgraded. Installing a newer package on an old VM does not change its disk layout. These older, non-LVM partioned deployments can only be upgraded using the [Upgrade via Migration process](upgrade-cloud-images.md).

To determine if your cloud conductor is a non-LVM deployment, see [Cloud Conductor Upgrades](upgrade-cloud-images.md) for details.
:::warning
**IPsec Client Plugin Deprecated Algorithms**

When the conductor is upgraded, the [IPsec Client plugin](plugin_ipsec_client.md) automatically upgrades to the latest version available for the target SSR release. Newer plugin versions, such as version 5.0 used with SSR 7.0.x, no longer support the `modp1024` (also known as `dh2`) and `dh22` groups. IPsec tunnels that rely on these groups go down after the upgrade and cannot re-form. This applies to every SSR upgrade, such as from 6.2 to 6.3.x, not only from 6.x to 7.x.

Before upgrading, install IPsec Client plugin version 4.2.0. Review the deprecation warnings reported during the `validate` and `commit` process, and replace the unsupported groups. For the complete procedure, see [Remove Deprecated IPsec Algorithms Before Upgrading SSR](/kb/2026/12/02/PLUGIN-2782).
:::

### Upgrade Installer
For software versions prior to 6.3.0, before **upgrading or installing**, update the Installer to the latest version. Failing to upgrade the installer may result in a rollback failure, should a rollback be necessary at any time.

### Rollback Considerations
With an upgrade or installation of SSR v6.3.0, conductor rollbacks are performed using the `request system software revert` command from the conductor's PCLI. On routers, it is recommended that upgrades are performed from the conductor's GUI. Router rollbacks must be performed from the PCLI.

Beginning with SSR v6.3.0, the use of the interactive installer is not supported, or necessary. Software installation and upgrade activities are supported from the GUI or PCLI; rollback activities can only be performed from the PCLI.

With software versions earlier than 6.3.0, using the interactive installer (`install128t`) to upgrade or roll back a conductor-managed peer conductor or router may cause the system to become unresponsive. For this reason it is highly recommended that managed router rollbacks be performed through the conductor UI. Manual upgrades and rollbacks may not be resilient to failures. See [Rolling Back Software](intro_rollback.md) for more information on these operations.

## Configuration Validation Changes
Several modifications have been made to the verification process for configurations. As a result, configurations that were valid in earlier versions of the SSR software may now present configuration errors. The information below provides an awareness of what to look for and address.

The following configuration validation checks may present errors in previously valid configurations:

#### The Candidate configuration is not synchronized between nodes and is not stored on disk.

Configuration changes are always made to a candidate configuration. In releases prior to 5.3, the candidate configuration was stored on disk and would persist through product reboots. The candidate configuration is no longer saved to disk and will not persist through reboots.

Additionally, the candidate configuration is no longer synchronized between HA nodes. Only the running configuration is synchronized between nodes.

It is strongly recommended to frequently save the candidate configuration using the [`export config`](cli_reference.md#export-config) command while working, especially if you are performing multiple changes. Doing so will provide a checkpoint for changes to be committed. Changes to the running configuration are only made when the configuration is committed.

#### A Profile is required when `performance-monitoring` is enabled on a neighborhood.

Stricter validations have been added to enforce the requirement that a profile must be configured when `performance-monitoring` is enabled on a neighborhood. This requirement was loosely enforced prior to version 5.3 through configuration checks. With the stricter checks, errors may appear in previously valid configurations. These configurations should be updated immediately after upgrade to ensure correct operation of the redundant interfaces during failover.

#### A service with a peer-service route that does not have security configured generates an "Error: Candidate configuration is invalid: Security not configured" message.

Services with a peer-service route must have security configured. If there is no security configuration, the message "Error: Candidate configuration is invalid: Security not configured" is displayed when performing a commit on new configuration changes. Stricter validations have been added. With the stricter checks, errors may appear in previously valid configurations. These configurations should be updated by configuring a security policy on each service with a `peer` and `next-peer` service route.

#### Stricter validations have been added to InterfaceRedundancyCheck:

When configuring redundant interfaces, **all** configured fields must be identical. This requirement was loosely enforced prior to version 5.3 through configuration checks, and allowed invalid configurations to be accepted. Stricter checks have been added, causing errors to appear in previously valid configurations. To avoid any configuration issues, it is highly recommended to correct the errors **as well as perform a manual comparison of the redundant interfaces** immediately after upgrade to ensure correct operation during failover.

#### Committing changes to a configuration during an upgrade is not permitted:

Committing configuration changes is not allowed when the system is in a "mixed version" state that may occur during an upgrade. For example, if one node of an HA pair is at 4.5.3 and an upgrade to 5.3 or higher has been performed on the other node, do not attempt to commit a configuration change until both nodes are updated to the new release.


## Plugin Configuration Generation Changes

The configuration generation for plugins has been adapted to work with the improved configuration handling available in 5.3 and higher. When upgrading from a 4.x version of conductor, no action is required to take advantage of this new functionality.

However, when upgrading from 5.1 or 5.2 to version 5.3 or higher, the following plugins must be updated **prior to upgrading** the SSR conductor. Please see [Upgrading an Existing Plugin](plugin_intro.md#upgrading-an-existing-plugin) for instructions.

| Plugin | Version |
| ------ | ------- |
| dns-cache | [>=3.2.1](plugin_dns_cache.md#release-notes) |
| dns-app-id | [>=3.1.3](plugin_dns_app_id.md#release-notes) |
| ha-sync-redundancy | [>=1.1.0](plugin_ha_sync_redundancy.mdx#release-notes) |
| icmp-reachability-detection | [>=3.0.3](plugin_icmp_reachability_detection.md#release-notes) |
| wireguard | [>=2.0.3](plugin_wireguard.md#release-notes) |
