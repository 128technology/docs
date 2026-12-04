---
title: SSR 7.3 Release Notes
sidebar_label: '7.3'
---

The SSR has moved away from the historical package-based delivery to an image-based delivery. As such, it is strongly suggested that you revisit your "standard" procedures for installation and upgrade of SSR Software. 

Beginning with SSR v6.3.0, the use of the interactive installer is not supported, or necessary. Software installation and upgrade activities are supported from the Web Interface or the Command Line Interface. 

With the image-based ISO delivered beginning with version 6.3.0, the manual installation process no longer supports the `initialize128t` command. 

Initializing devices as a conductor or conductor-managed router is easily accomplished from the GUI using the [Initialize Your Device - Web Workflow](initialize_u-iso_device.md), or from the CLI using the the `initialize conductor` and `initialize conductor-managed` commands described in the [Initialize Your Device - Advanced Workflow](initialize_u-iso_adv_workflow.md#initialize-a-conductor) documentation.

### Installation from ISO

When installing SSR V6.3.0 or newer on a new system, use the image-based ISO - identified by the filename prefix "SSR": `SSR-6.3.0-107.r1.el7.x86_64.ibu-v1.iso`. Installation documentation for the image-based process can be found in the [Image-based ISO Installation Overview](intro_installation_univ-iso.md). 

Offline mode conductor and router upgrades to image-based installations are detailed in the [Single-Version 6.3.0 Upgrade](upgrade_restricted_access.md#single-version-630-upgrade) instructions.

### Upgrade Considerations

**7.x Conductor Upgrades**

If you are upgrading a **conductor** that is currently running version 6.3.4 or lower, and you wish to upgrade to any version of 7.x, you must first perform a transitional upgrade of the conductor to version 6.3.5 - 6.3.7.

Once the conductor has completed the 6.3.5-6.3.7 transitional upgrade, you may then upgrade the conductor to any 7.x version of the SSR software.

If your conductor is currently running SSR version 6.3.5+, you may upgrade to 7.x normally.

:::important
**Routers that are being upgraded to 7.x DO NOT have to make a transitional upgrade step. The transitional upgrade through 6.3.5-6.3.7 applies ONLY to Conductor. Routers can be upgraded directly from pre-7.x to 7.x.**
::: 

**VM Upgrades 6.2.x to 7.x**

Users upgrading a virtual machine, including those on AWS or Azure, previously installed with package-based SSR releases (6.2 and prior on Conductor-managed deployments only) should be aware of the following:

Due to changes in the base SSR/Linux OS in 7.X, interface naming behavior has changed for virtual machines. Older SSR versions using earlier versions of the SSR OS may have named Linux interfaces with the `ethX` naming convention. Interfaces in 7.X and above use the Linux predictable interface naming convention as seen in SSR hardware installs. This change in interface naming could prevent existing Linux interface configurations not to apply to the `ethX`-named interface. This applies to interfaces configured directly in Linux, such as dedicated management interfaces, and **not** interfaces configured via SSR configuration.  

This issue is currently being addressed by engineering. However, if your deployment requires an upgrade to 7.X on a VM configured with interfaces using the `ethX` naming convention, please ensure that console access is available, as manual updates to the Linux interface configuration may be required.

To avoid manual Linux interface configuration, define these management interfaces in the SSR configuration as non-forwarding interfaces. Configure a `device-interface` with `forwarding` set to `false`, identify the NIC by its `pci-address`, and add a single `network-interface` of type `external` with the management address settings. The SSR then generates and maintains the Linux interface configuration (`ifcfg`) using the interface name that the operating system assigns, so the configuration remains valid regardless of the naming convention. This applies to conductors as well as routers. Note the following:

- Configure exactly one `network-interface` on each non-forwarding `device-interface`. The SSR does not configure the Linux interface if none is present.
- If you configure multiple management interfaces, set `default-route` to `true` and configure a `gateway` only on the interface that provides the default route.
- Committing this configuration can briefly interrupt connectivity on the management interface while the SSR takes control of it. Use console access when changing the interface you are connected through.

For configuration examples and details, see [Non-Forwarding HA Interfaces](config_non_forwarding_ha_interfaces.md), which includes an example of an `external` non-forwarding management interface.

**System Disk Considerations**

As mentioned above, during the upgrade to an image-based installation, existing systems will go through a conversion process to support image-based delivery. This process involves resizing the existing disk partition to support writing a new disk image to the remaining disk space. As such, the usable disk space seen after this conversion will be approximately halved. The system will automatically detect if there is not enough usable disk space on the existing drive to support this partition resizing and, if so, will trigger an upgrade failure. Even if the conversion is successful and the upgrade succeeds, users may note that the system is experiencing disk space alarms after the upgrade due to the reduction in overall capacity. It is suggested to remove unnecessary large files from systems before upgrading. Old saved tech-support-info archives (check for tar.gz or zip files in `/var/log/128technology`) and uploaded ISO images are frequent contributors to used disk space and should be manually deleted.

In certain scenarios, existing cloud routers may have been installed from images that did not use LVM for partitions. For these systems, the automatic resizing of disk partitions will fail and they cannot be upgraded. It is suggested to rebuild these instances from the official SSR BYOL image for either [AWS](intro_installation_byol_aws_conductor.mdx) or [Azure](intro_installation_byol_azure_conductor.mdx).

When the conductor is initially upgraded to an image-based installation, it will be upgraded as a package-based system. This is because the system does not understand how to handle image-based delivery until it is running 6.3 software. Once the conductor is running 6.3 all router upgrades will be treated as image-based upgrades and any subsequent conductor upgrade will be treated as image-based. Therefore, it is possible that issues related to disk usage on conductor may not arise until a subsequent upgrade of the conductor beyond the initial step to 6.3.

**Offline-Mode: Upgrading 6.3.x Conductor Deployments to 6.3.x+**

An issue has been identified that may be observed in conductor deployments running version 6.3.x software, when attempting to upgrade from one 6.3.x patch release to another. This results in the message, “SSR firmware upgrade failed for the local node: SSR upgrade failed after reboot”. To work around this, run `request system software upgrade installation-service` from the command line of the Conductor, after importing the image-based ISO. Once complete, perform the full system upgrade from the Web interface. This issue will be resolved in a future release. 

**Offline-Mode: Onboarding Routers Running older SSR Software to a 6.3.x Conductor**

An issue has been identified when onboarding SSR routers installed with older versions of software (such as 5.4.4) to Conductors running 6.3.x, when running in offline-mode. In some cases, certain software packages are not available to be installed during onboarding. To work around this issue, import the **package-based** (the "128T" prefixed) ISO for the current conductor version onto the conductor. This provides the necessary software packages to complete the onboarding process. This issue will be resolved in a future release. 

:::important
After installing / upgrading to SSR 7.1.3 or later, downgrading *to an earlier version* of SSR software where Configuration Integrity (CI) is not available is NOT supported. 

Rollback to the previously installed version of software *is* supported.  
:::

:::warning
An issue has been identified involving the use of the HA Sync Redundancy Plugin with SSR 7.0.1, which prevents proper functioning of the plugin. If you use the HA Plugin in your SSR deployment and are upgrading to SSR 7.X, it is recommended to upgrade to SSR 7.2.x and replace the plugin with a `bond` control interface.
::: 

:::important
Before upgrading please review the [**Upgrade Considerations**](intro_upgrade_considerations.md) and the [**Rolling Back Software**](intro_rollback.md) pages. Several modifications have been made to the process for verifying configurations, which will impact existing configurations.
:::

After the installation of SSR 7.x, it is not possible to downgrade to a 6.x version of the SSR software. Because of the format of the image based installation (dividing the disk into two partitions), downgrading from SSR 7.x to any package based installation (6.x) is not possible. A downgrade is defined as uninstalling the 7.x software, and attempting to install a 6.x version.

**[Rollback](intro_rollback.md) (to the previously installed version) is supported.**

## Release 7.3.0-12r1

**Release Date:** December 15, 2026

### New Features

- **I95-43701 Customizable Table Columns in the Web Interface:** Tables in the SSR web interface now support resizing, reordering, and showing or hiding columns. Use the column controls button above each table to select visible columns and reset that table's changes; a badge on the button indicates when changes are present. Column settings persist in your user preferences, and resetting user preferences to default reverts all table changes.
------
- **I95-63344 CA Certificate Management available per router:** Certificate management is now available on a per router level, allowing the user to access both the `trusted-ca-certificate` list and the `certificate-revocation` list.
------
- **I95-64098 Asymmetric Session Routing Support:** SSR Hub and spoke deployments now provide support for asymmetric routing of sessions. Where earlier versions could potentially see higher latency or a decreased session setup rate, this change keeps directionality and session ID consistent while adapting to the asymmetry imposed by the network. For more information, see [Asymmetric Session Routing](config-asym-session-routing.md).
------
- **I95-65987 Per-Peer Metadata Encryption:** The metadata key has been expanded to be unique per peer. This provides additional security for each spoke if one spoke is compromised. For additonal information, see [Enhanced Security Key Management](sec_enhanced_key_mgmt.md).
------
- **I95-65931 Configurable Thresholds for Waypoint Pool Exhaustion Alarms:** Waypoint pool exhaustion alarms now support configurable trigger and clear thresholds, as well as a configurable waiting window, allowing you to tune when the alarm is raised and cleared based on waypoint pool utilization. For threshold configuration information, see [`waypoint-pool-exhaustion-alarm-threshold-profile`](config_command_guide.md#configure-authority-router-waypoint-pool-exhaustion-alarm-threshold-profile).
------
- **I95-66061 PPPoE Support on SSR400 and SSR440:** PPPoE is now supported on the front-panel switch ports of SSR400 and SSR440 devices, for both conductor-managed and Mist-managed deployments. Configuration is performed using the existing device-interface configuration commands (PCLI) and web interface settings. See [configure authority router node device-interface pppoe](config_command_guide.md#configure-authority-router-node-device-interface-pppoe) for command information. 

### Resolved Issues

- **The following CVEs have been identified and resolved in this release:** CVE-2023-43000, CVE-2025-13502, CVE-2025-13947, CVE-2025-43272, CVE-2025-43342, CVE-2025-43343, CVE-2025-43356, CVE-2025-43368, CVE-2025-43392, CVE-2025-43419, CVE-2025-43421, CVE-2025-43425, CVE-2025-43427, CVE-2025-43429, CVE-2025-43430, CVE-2025-43431, CVE-2025-43432, CVE-2025-43434, CVE-2025-43440, CVE-2025-43443, CVE-2025-43458, CVE-2025-43480, CVE-2025-43501, CVE-2025-43529, CVE-2025-43531, CVE-2025-43535, CVE-2025-43536, CVE-2025-43541, CVE-2025-66287, CVE-2026-6791, CVE-2026-8924, CVE-2026-8932, CVE-2026-11856, CVE-2026-12080, CVE-2026-12345, CVE-2026-15176, CVE-2026-18374, CVE-2026-19445, CVE-2026-19542, CVE-2026-19553, CVE-2026-19630, CVE-2026-19662, CVE-2026-19953, CVE-2026-34743, CVE-2026-41242, CVE-2026-46300, CVE-2026-46333, CVE-2026-46729, CVE-2026-48005, CVE-2026-56153, CVE-2026-56154, CVE-2026-59997, CVE-2026-59998, CVE-2026-60000, CVE-2026-63045, CVE-2026-63292, CVE-2026-63686, CVE-2026-63718, CVE-2026-73636, CVE-2026-73637, CVE-2026-77117, CVE-2026-77214, CVE-2026-80489, CVE-2026-81634, CVE-2026-81642, CVE-2026-82717, CVE-2026-83374, CVE-2026-83376, CVE-2026-83380, CVE-2026-83381, CVE-2026-83387, CVE-2026-83395, CVE-2026-83400, CVE-2026-84782, CVE-2026-86145, CVE-2026-87290, CVE-2026-87292, CVE-2026-87294, CVE-2026-87367, CVE-2026-89156, CVE-2026-89157, CVE-2026-89158, CVE-2026-89160, CVE-2026-89161, CVE-2026-91332, CVE-2026-91334, CVE-2026-91335, CVE-2026-91373, CVE-2026-91374, CVE-2026-91375, CVE-2026-91379, CVE-2026-91380, CVE-2026-91382, CVE-2026-91394, CVE-2026-91397, CVE-2026-91398, CVE-2026-91400, CVE-2026-91410, CVE-2026-91415, CVE-2026-91418, CVE-2026-91451, CVE-2026-91452, CVE-2026-91453, CVE-2026-91461, CVE-2026-91462, CVE-2026-91463, CVE-2026-91464, CVE-2026-91487, CVE-2026-93479, CVE-2026-93546, CVE-2026-94300, CVE-2026-96888, CVE-2026-97205, CVE-2026-97313, CVE-2026-97687, CVE-2026-97689, CVE-2026-101516, CVE-2026-102556, CVE-2026-102557, CVE-2026-102558, CVE-2026-102559, CVE-2026-102560, CVE-2026-102633, CVE-2026-103111, CVE-2026-103406, CVE-2026-111497, CVE-2026-111943, CVE-2026-113425, CVE-2026-113470, CVE-2026-114406, CVE-2026-114938, CVE-2026-114939, CVE-2026-114940, CVE-2026-114942, CVE-2026-114943, CVE-2026-114944, CVE-2026-114945, CVE-2026-114946, CVE-2026-118899, CVE-2026-120967, CVE-2026-121810, CVE-2026-123007, CVE-2026-123633, CVE-2026-123634, CVE-2026-123640, CVE-2026-125283
------
- **I95-47063 Collect Tech-Support-Info From the Inactive Volume:** Added a `--use-inactive` option to `save-tech-support-info` that collects journals and files from the inactive software volume. When this option is used, the PCLI and shell sections of the manifest are not collected.
------
- **I95-62751 Unsupported SFP Detection and Alarming:** The SSR now checks installed SFP transceivers against a list of supported vendors. Discovered SFPs are logged, and a minor alarm is raised on any port with an unsupported SFP. The alarm clears when the unsupported SFP is removed.
------
- **I95-63779 Default Internet Service Added to Initialized Conductors:** Resolved an issue where conductors initialized using the `initialize conductor` workflow included an auto-generated `internet` service, which had not previously existed in the default conductor configuration. This service is no longer added to the conductor configuration.
------
- **I95-64190 Waypoint Pool Exhaustion Alarm Not Reliably Cleared:** Resolved an issue where the waypoint pool exhaustion alarm might not clear reliably after waypoint utilization returned below the configured threshold. The alarm is now triggered and cleared according to the configured values.
------
- **I95-64221 TPM firmware update capsule support:** Added TPM firmware update capsule support in the SSR400/SSR440 firmware, enabling in-field TPM firmware updates.
------
- **I95-64434 IDP Bypass Alert Policy Not Applied:** Resolved an issue where the IDP bypass `alert` policy was not being applied correctly, causing traffic to be incorrectly handled by the IDP engine.
------
- **I95-64660 Software Download Fails Through a Management Proxy on BYOL Systems:** Resolved an issue where the management proxy specified in the onboarding configuration was not used when downloading SSR software from the BYOL partition, causing downloads to fail on networks without direct DNS access. The proxy setting is now made available to the Mist agent in the BYOL environment.
------
- **I95-65031 AccessManager ACL Configuration Hardening:** Resolved an issue where AccessManager read its ACL defaults file without validating the file's ownership or permissions and passed permission values from the file to shell commands without validation, which could allow local privilege escalation. The file is now installed as root-owned with mode `0600`, AccessManager refuses to read it unless it is private, and permission entries are strictly validated.
------
- **I95-65043 Predictable Default Passwords for QuickStart Files:** Resolved an issue where default passwords for exported QuickStart files were generated using a non-cryptographic random number generator, making them potentially predictable. Default passwords are now generated from cryptographically secure random data.
------
- **I95-65083 Offline-Mode Software Download Failure:** Resolved an issue where downloading a new SSR version in offline-only software repository mode could fail when the target version required an earlier version of the hardware bootstrapper package than the one installed. SSR upgrades now permit the hardware bootstrapper package to be downgraded.
------
- **I95-65092 Build-Time SSH Authorized Keys Retained in AWS BYOL Images:** Resolved an issue where AWS BYOL images retained SSH authorized keys created during the image build process. These keys are now removed before the image is published.
------
- **I95-65220 Deeply Nested JSON Input Could Crash SSR Processes:** Resolved an issue where an SSR process parsing externally supplied JSON could be crashed by a document with excessive nesting depth, resulting in a denial of service. A recursion limit is now enforced when parsing JSON.
------
- **I95-65260 Serial Console Baud Rate Set From the Device IDPROM:** The serial console baud rate on SSR400 and SSR440 devices is now set from the value stored in the device IDPROM. When connecting at 9600 or 38400 baud, disable both software (XON/XOFF) and hardware flow control in your terminal emulator; otherwise, flow control characters received before the baud rate is set can lock up the console.
------
- **I95-65282 GCP Deployment Package Updates:** The GCP BYOL deployment package is now versioned and includes a README that references the SSR documentation, along with settings for marketplace publishing. The version format used in the Azure test templates has also been corrected.
------
- **I95-65307 Increased BYOL Installation Timeout:** The default BYOL installation timeout has been increased, and the timeout can now be overridden in the onboarding configuration.
------
- **I95-65355 HPE Branding in the Web Interface:** The default SSR web interface branding now uses HPE colors, logos, and favicons.
------
- **I95-65418 Compiler Hardening Not Effective in Stripped Binaries:** Resolved an issue where compiler hardening protections, including stack smashing protection, were not effective in the `highway` binary and SSR shared libraries after the binaries were stripped. These protections are now applied correctly.
------
- **I95-65420 Argument Injection in the Disk Cleanup Service:** Resolved an issue where the `128T-disk-cleanup` service, which runs as root, enumerated files in a world-writable log directory in a way that allowed crafted filenames to inject command arguments. File enumeration is now sanitized.
------
- **I95-65452 Router Disconnected From the Conductor After an SSH Forwarding Channel Failure:** Resolved an issue where an SSH forwarding channel used by the salt-minion could fail silently while the SSH transport remained active, leaving the router disconnected from the conductor until manual intervention. The minion-connector now detects failed forwarding channels and includes protection against a deadlock when migrating to a different conductor.
------
- **I95-65549 BYOL Version 5.1:** The BYOL image has been updated to version 5.1.
------
- **I95-65581 Router Unable to Connect to the Conductor After Secure Conductor Onboarding:** Resolved an issue where routers onboarded using Secure Conductor Onboarding could fail to connect to the conductor, because the minion-connector blocked use of the SSH tunnel until it recorded an SSH key exchange that occurs outside of its control during onboarding. This check has been removed.
------
- **I95-65619 Router Node Remains Disconnected After an SSH Connection Disruption:** Resolved an issue where a managed router node could remain in a `DISCONNECTED` state on the conductor for an extended period following an SSH connection disruption, during which the conductor could not manage the node. Timeouts have been added at the service and application layers to ensure timely recovery.
------
- **I95-65924 Asymmetric Routing Session Collision Handling on Hubs:** When an SVR packet arrives at a hub with metadata identifying a stale session, the hub now removes the stale session and establishes the new session, using the previous reverse next hop to determine the new forward next hop.
------
- **I95-65926 Asymmetric Routing Session Collision Handling for HA Routers:** Asymmetric routing session collision handling now supports high availability routers where the WAN interfaces are distributed across both nodes.
------
- **I95-65964 IP Address SANs Not Recognized in TLS Syslog Certificates:** Resolved an issue where TLS syslog forwarding failed with a certificate mismatch error when the syslog server was identified by IP address and its certificate contained an IP address subject alternative name (SAN). IP address SANs in X.509 certificates are now supported.
------
- **I95-66132 Granular RBAC Controls for Certificate Management APIs:** The certificate management REST APIs now authorize requests against the router-level `certificate-management` resource (`128t:/authority/router/<router-name>/certificate-management`) instead of requiring access to the entire configuration. A built-in role template has been added to create roles with access to client certificates, trusted CA certificates, CRLs, and the certificate APIs for a router. Existing roles that relied on full configuration access to use these APIs must be updated.
------
- **I95-66145 Router-Level Trusted CA Certificates for TLS Syslog and RADIUS:** Trusted CA certificates configured at the router level are now installed into the system trust store and used for TLS syslog and RADIUS connections. CA trust is refreshed when the router-level trusted CA configuration changes.
------
- **I95-66151 Network Plugin Script Updates for virtio Compatibility:** Network plugin scripts now remove an interface from its namespace before deleting the namespace, supporting the transition from KNI to virtio-user interfaces.
------
- **I95-66244 False-Positive SSH Forwarding Channel Failures:** Resolved an issue where the SSH forwarding channel health check in the minion-connector reported false-positive channel failures under normal packet loss. This check has been removed; the existing watchdog continues to monitor tunnel health.
------
- **I95-66305 Configuration Validation for Router-Level CA Certificates:** Configuration validation and audit event reporting now include trusted CA certificates configured at the router level.
------
- **I95-66306 Audit Events for Router-Level CA Certificate Changes:** Audit events are now generated for changes to trusted CA certificate configuration at the router level.
------
- **I95-66334 RIB Retains a Stale Next Hop After Moving an IP Address Between VLANs:** Resolved an issue where moving an IP address from one VLAN network-interface to another on the same device-interface left a RIB entry pointing to the original interface. Connected route deletion is now handled correctly when multiple entries exist for the same prefix.
------
- **I95-66424 Running Configuration Support for the Configuration Keys API:** The `/api/config/keys` REST endpoint now accepts an optional `source` query parameter, with a value of `candidate` or `running`.
------
- **I95-66484 BYOL Crash Kernel Memory Setting:** The BYOL partition now uses `crashkernel=192M`, matching the SSR software, instead of the deprecated `crashkernel=auto` setting.
------
- **I95-66505 Office 365 Prefix Updates Now Follow the Application Identification Update Schedule:** Resolved an issue where the Microsoft Office 365 prefix synchronization ran every 24 hours from system startup, independent of the configured application identification update settings, and could trigger forwarding table updates during business hours. The Office 365 prefix synchronization now follows the configured application identification and module update schedule.
------
- **I95-66510 RADIUS Access-Request Sent With an Empty Password Before the Password Prompt:** Resolved an issue where, when an SSH session was opened, the SSR sent a RADIUS Access-Request containing the username and an empty password before the user was prompted for a password, generating an additional failed authentication attempt on the RADIUS server. Empty initial credentials are now rejected locally, and a RADIUS Access-Request is sent only after a password is entered. RADIUS challenge-response behavior is unchanged.
------
- **I95-66566 BYOL Cloud Templates Updated With New Instance Types:** The AWS and GCP BYOL templates have been updated with new instance sizes.
------
- **I95-66597 Highway Crash During Detached Flow Deletion:** Resolved a race condition where a delayed deletion of a detached flow could run after its session was already torn down. This could cause `highway` to crash, record traffic counters twice, or remove a flow belonging to a new session that reused the same flow key. The delayed deletion is now skipped when the session has already been closed.
------
- **I95-66631 LLDP Not Transmitted on Bond Member Interfaces:** Resolved an issue where, after upgrading, LLDP advertisements were not transmitted on bond member interfaces, so neighboring switches no longer detected the SSR as an LLDP neighbor. The parent bond interface is now identified correctly, and LLDP is transmitted on each bond member.
------
- **I95-66687 Per-Peer Metadata Key Support for ESKM:** Added per-peer ESKM metadata key negotiation, isolating key handling for each peer and improving recovery across peer and HA restarts.
------
- **I95-66697 Certificate Name Uniqueness Validation:** Configuration validation now covers trusted CA certificates configured at the router level and requires certificate names to be unique across client and CA certificates.
------
- **I95-66705 Software Access Terminology in the Onboarding Configuration:** The onboarding configuration now uses `software-access` instead of `artifactory` for software repository access settings, matching SSR configuration terminology. Both options are honored.
------
- **I95-66706 Software Access Terminology in Cloud Templates:** All cloud deployment templates now use `software-access` instead of `artifactory` for software repository access settings.
------
- **I95-66728 Thread Statistics Not Collected for Identically Named Threads:** Resolved an issue where statistics were not created for threads that shared a name with another thread in the same process, and a `Duplicate thread name` informational message was logged. Statistics for identically named threads are now aggregated.
------
- **I95-66759 Removal of Legacy DPDK Kernel Modules:** The obsolete `igb_uio` and `rte_kni` kernel modules and the `kmod-dpdk` package have been removed as part of the update to DPDK 23.11. Kernel drivers required by the current forwarding plane, including VFIO, are unaffected.
------
- **I95-66767 Highway Crash During Broadcom BNXT Interface Initialization:** Resolved an issue where `highway` crashed during initialization on platforms with Broadcom BCM57504 or BCM57508 network interfaces, due to an overflow in the BNXT driver's context memory allocation. Context memory is now allocated based on the required size.
------
- **I95-66772 SHA-1 Based `ssh-rsa` Host-Key Algorithm Offered by SSH Services:** Resolved an issue where the system SSH daemon and the internal SSH services used for conductor-to-router communication, including port 930, offered the `ssh-rsa` host-key algorithm, which uses SHA-1 and is flagged by security audits. The `ssh-rsa` algorithm has been removed in both FIPS and non-FIPS modes; RSA algorithms using SHA-2 remain enabled.
------
- **I95-66838 Validation for PPPoE Target Interfaces:** A device-interface whose `interface-name` is also configured as a PPPoE `target-interface` on the same node is now rejected at commit. Previously, the commit was accepted and the device-interface took the port away from PPPoE. On SSR400 and SSR440 devices, the device-interface for a PPPoE switch port target is now generated automatically.
------
- **I95-66840 Missing Local Certificate Expiration and Revocation Alarms:** Resolved an issue where alarms for expired or revoked local system certificates were not raised. Certificate status reports are now parsed correctly, and expiration and revocation alarms are raised and cleared as expected.
------
- **I95-66848 BGP Routes Marked Inaccessible With Third-Party Next Hops:** Resolved an issue where BGP routes whose next hop resolved recursively through another iBGP route were marked inaccessible. Recursive next-hop resolution over BGP routes is now rejected only for configured BGP neighbors.
------
- **I95-66889 Standby Node Without an ESKM Metadata Key After a Simultaneous HA Reboot:** Resolved an issue where, when both nodes of an ESKM HA router rebooted at the same time, the standby node could fail to receive the metadata key from the leader and remain without a key indefinitely. The standby node now retries the metadata key request until it receives a key or becomes the leader.
------
- **I95-66890 ESKM Peering Lost After a Restart Following a Failed Certificate Renewal:** Resolved an issue where, after a custom ESKM peering certificate was deleted and its renewal failed, the router could pair the default certificate with the remaining custom private key, causing peering to fail after a restart. The router now always uses a matching certificate and private key pair.
------
- **I95-66891 ESKM Peer Paths Down With an Expired Peer Certificate When Fail-Soft Is Configured:** Resolved an issue where, with `invalid-certificate-behavior` set to `fail-soft`, metadata keys from a peer with an expired certificate were rejected, preventing the metadata-key exchange from completing and taking the peer paths down. Metadata keys from these peers are now accepted when `fail-soft` is configured.
------
- **I95-66892 Unexpected Security State Error Logged for Disabled ESKM:** Resolved a cosmetic issue where StateMonitor logged an unexpected peer path security status error when enhanced security key management was disabled. Peer connectivity and security behavior were unaffected.
------
- **I95-66893 Metadata Key Rotates at the Previous Interval After Increasing the Rekey Interval:** Resolved an issue where increasing `peer-key-rekey-interval` at runtime updated the displayed next rekey time, but metadata keys still rotated at the previously scheduled time. Rekey scheduling now honors the increased interval without unnecessarily regenerating the existing key.
------
- **I95-66918 Certificates Accepted Without Matching the Stored Private Key:** Resolved an issue where certificate uploads and updates through the REST API could accept a certificate that did not match its stored private key, resulting in failed TLS handshakes and, for updates, overwriting a working certificate. Mismatched certificates are now rejected with an HTTP 400 response, and the existing certificate is left unchanged.
------
- **I95-66926 Routers Reported Out of Sync After an Upgrade:** Resolved an issue where routers could be reported as out of sync with the conductor after an upgrade, because configuration changes made automatically while loading the running configuration, such as compatibility updates or the removal of unrecognized elements, were not saved to disk. These changes are now persisted.
------
- **I95-66927 Default Column Visibility in Configuration Tables:** Less frequently used columns in configuration tables are now hidden by default. You can show them again using the column settings button above each table.
------
- **I95-66929 Configurable Limit for the Syslog Forwarding Spool:** The persistent syslog forwarding spool is now bounded, preventing it from consuming all available disk space when a remote syslog server is unreachable. Use `system syslog forwarding-spool-max-size` to set a limit from 20 to 10240 MiB, or `unlimited`; the default is 1024 MiB. When the spool is full, messages may be delayed or dropped, and reducing the limit does not remove messages that are already queued.
------
- **I95-66942 Diagnostic Log Downloads Bypassed Node Authorization:** Resolved an issue where diagnostic log listings and downloads required authentication but did not enforce node or file-level authorization. Diagnostic log access is now restricted to users authorized for the local node and the corresponding log locations.
------
- **I95-66943 Raw Configuration Exports Bypassed Resource-Scoped Authorization:** Resolved an issue where users with write access scoped to part of the configuration could download raw configuration exports, which include security keys. Raw configuration export downloads now require full configuration write access.
------
- **I95-66946 DNS Response Parsing Used Freed Memory:** Resolved an issue where DNS responses were parsed from memory that had already been released, which could cause unpredictable behavior when resolving hostnames. The response buffer now remains valid while it is parsed.
------
- **I95-66947 Tech-Support Downloads Lacked Node Scoping and Manifest Validation:** Resolved an issue where users with configuration write access scoped to a subset of routers could download tech-support information for other nodes, and manifest names were not validated against path traversal. Tech-support downloads now enforce node-scoped configuration write authorization and accept only manifest file names.
------
- **I95-66988 ESKM Metadata Key Unnecessarily Rotated During HA Failover:** Resolved an issue where an HA failover caused the new leader to generate a new ESKM metadata key, even though the key synchronized from the previous leader was still valid. The synchronized key is now preserved during failover.
------
- **I95-67005 Access-Control Profile Not Selectable for SNMPv3 Traps in the GUI:** Resolved an issue where the Access-Control Profile could not be selected when configuring SNMPv3 notification receivers in the GUI, preventing the configuration from being validated and committed. The Access-Control Profile selector is now available.
------
- **I95-67012 Time Zone Data Updated for Canadian Permanent Daylight Saving Time:** The time zone database has been updated to tzdata 2026e to reflect the permanent daylight saving time changes in several Canadian provinces and territories.
------
- **I95-67037 Azure BYOL Base Image Update:** The Azure BYOL image has been updated to the latest Oracle Linux 9 base image to address vulnerabilities identified during marketplace scanning.
------
- **I95-67060 SSR400 and SSR440 Devices Slow and Unresponsive:** Resolved an issue where SSR400 and SSR440 devices could become slow and unresponsive after startup. The forwarding plane now starts in physical address (PA) IOVA mode on these platforms.
------
- **I95-67066 Time Zone Data Updated to tzdata 2026f:** The time zone database has been updated to tzdata 2026f, reflecting Cuba remaining on UTC-04 through November 7, 2027, and the removal of leap second table expiration.
------
- **I95-67119 Slow BYOL Installation Through a Proxy:** Resolved an issue where BYOL installations through a proxy took an excessive amount of time, because default repository credentials enabled non-proxy repositories that had to time out. Empty credentials are now used when none are configured.
------
- **I95-67146 Libreswan Update for the IPsec Client:** Libreswan has been updated to version 4.15. Automated IPsec client tests now verify the installed Libreswan version against the version required by the `128T-ipsec-client` package.
------
- **I95-67249 Reverse Traffic Dropped After an ESKM AES-GCM Key Change:** Resolved an issue where, with ESKM and AES-GCM encryption, most reverse-direction traffic was dropped after both peers selected different keys with the same key index. The decryption context is now rebuilt from the current encryption key in this case.
------
- **WAN-4298 VRRP Fails When Using Different Ports on Each Node:** Resolved an issue where configuring a redundant interface in Mist with a different port on each node (for example, `ge-0/0/2,ge-1/0/3`) assigned a different VRID to each node, preventing the VRRP group from forming and leaving both interfaces active. Non-symmetrical redundant port configurations are now supported.
------
- **WAN-4766 System Usage Reporting for Mist-Managed Routers:** Mist-managed routers now calculate current configuration usage against platform limits during configuration ingestion. Limits are determined by the device SKU, or by CPU and memory for whitebox platforms.
------
- **WAN-4789 IPv6 Next Hop Rewriting for BGP Over SVR on Mist-Managed Routers:** IPv6 BGP over SVR export policies on Mist-managed routers now use the `ipv6-peer-address` option of `set next-hop-self`, correcting next hop rewriting for IPv6 routes. IPv4 policies are unchanged.
------
- **WAN-4808 Configuration Error When Combining IDP and URL Filtering Policies:** Resolved an issue where Mist application policies that combined IDP with URL filtering, antivirus, or SSL proxy for the same application failed with the error `Service 'any' cannot have a mix of IDP and non-IDP access-policy`, or could disable IDP and antivirus for the entire router. These policy combinations are now applied correctly.
------
- **WAN-4840 Next Term and Next Policy Actions in Mist Routing Policies:** Mist-managed routers now support the `next_term` and `next_policy` routing policy actions, which map to the SSR `continue` flow action and allow policy evaluation to proceed to the next term or policy.
------
- **WAN-4864 Cloud Disconnect Reason Reporting:** Routers now report the reason for a disconnection from the Mist cloud.
------
- **WAN-4865 BGP Redistribution Warning Not Displayed in Mist:** Resolved an issue where the warning generated when redistributing a service prefix with no local access tenants into BGP was not displayed in Mist events. The warning is now visible in the Mist UI.
------
- **WAN-4887 SNMP Validation Error When SNMP Is Disabled:** Resolved an issue where configuration of Mist-managed routers failed with an SNMP v2c/v3 validation error even when SNMP was disabled. The remaining SNMP settings are now ignored when SNMP is disabled.
------
- **WAN-4899 Static IP Address Required on a Non-Mesh WAN Interface:** Resolved an issue where Mist configuration failed with an error requiring a static IP address on a WAN interface that was not used for mesh peering. The static IP address requirement now applies only to WAN interfaces used for mesh peering.
------
- **WAN-4961 SNMPv3 Views With Excluded OIDs:** Resolved an issue where SNMPv3 views configured in Mist with excluded OIDs could not be applied. Excluded OIDs in SNMPv3 views are not supported and are now ignored.
------
- **WAN-5147 Mist HTTP Probe Path Change and Recovery:** Added test coverage for Mist HTTP probes over WAN links, including path changes and recovery. Probe monitoring services are now restarted if they stop, and path and probe events are reported only for probes local to the node.
------
- **WAN-5182 System Guardrail Enforcement Disabled:** System guardrail checks for Mist-managed routers no longer block configurations or generate warnings when usage approaches platform limits.
