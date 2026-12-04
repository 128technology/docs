<!--- BYOL Manual Image Load -->

## Manually Load an SSR Image for Offline Deployments

Use this procedure when you deploy a BYOL instance into an offline, isolated, or air-gapped cloud environment. In these environments, the instance has no outbound internet or software repository access by design, so it cannot reach the external SSR repository to download software automatically.

:::note
In an offline, isolated, or air-gapped environment, the BYOL instance deploys successfully, but the automatic software download step cannot reach the external SSR repository by design because the network has no outbound or repository access. You must load the SSR image onto the instance manually.
:::

### Prerequisites

Before you begin, confirm the following:

* You deployed the BYOL instance using the provided template, specifying the desired SSR version (`ssr-version`) in the cloud-init user-data onboarding configuration.
* You have SSH access to the instance, either directly or through a private bastion or jump host.
* You have the SSR image file (`.tar`) for the desired version available on a system that can reach the instance.

### Procedure

1. Deploy the BYOL instance using the provided template, specifying the desired SSR version (`ssr-version`) in the cloud-init user-data onboarding configuration when you launch the template.

   :::note
   During launch, the instance deploys and enters the bootstrapper phase. In an isolated or offline network, the automatic download step in this phase cannot reach external repositories by design, so it does not complete.
   :::

2. Upload the image (`.tar`) file to the instance using `scp`, or through a private bastion or jump host if the instance has no direct route:

   ```bash
   scp <ssr-image-file>.tar <username>@<instance-ip>:/tmp/
   ```

3. Move the image to the `/var/lib/ssr-upgrade/images/` directory:

   ```bash
   sudo mv /tmp/<ssr-image-file>.tar /var/lib/ssr-upgrade/images/
   ```

4. Restart the `128T-hardware-bootstrapper` service to trigger installation:

   ```bash
   sudo systemctl restart 128T-hardware-bootstrapper
   ```

   Restarting this service causes the hardware bootstrapper to rescan the `/var/lib/ssr-upgrade/images/` directory, locate the uploaded image, and resume the installation process using the local image instead of attempting to reach the external repository.

Once you run this command, the system installs the image into the workspace specified in the onboarding configuration.

:::tip
To verify that the installation completed successfully, log in to the PCLI and run `show system` to confirm that the router or conductor is running the expected SSR version.
:::
