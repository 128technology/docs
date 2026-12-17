---
title: Asymmetric Session Routing 
sidebar_label: Asymmetric Session Routing
---

The Session Smart Router (SSR) creates symmetric sessions, sending forward and reverse traffic along the same path through the network. This symmetry gives each session a deterministic, predictable path in both directions, and the SSR expects return traffic to arrive from the same peer that carried the forward traffic.

In many enterprise networks, you cannot guarantee that symmetry end to end. Routing policies on existing, non-SSR infrastructure can send reverse traffic along a different path than the forward traffic. Changing routing policy across the entire enterprise to match the symmetric behavior the SSR expects is often not practical, and it adds risk to SSR adoption.

When return traffic arrives through an unexpected hub, that hub treats it as a new session. When the traffic reaches the spoke, the new session collides with the existing session for the same conversation. Depending on how the collision resolves, every return packet can require full session processing instead of being forwarded directly. This persistent condition increases latency, reduces the session setup rate, and degrades the user experience. 

Asymmetric session routing addresses this problem by detecting the collision and adapting the session to the path the network is actually using, enforcing symmetry along that path.

## How It Works

The examples in this section use a spoke router that peers with two hubs, Hub 1 and Hub 2. A client on the spoke LAN opens a session to a server beyond the hubs. The SSR routes the forward traffic through Hub 1, but routing policy in the core network returns the server's traffic through Hub 2.

Because Hub 2 has no record of the original session, it creates a new session for the return traffic. When that traffic reaches the spoke, the spoke has two sessions for the same conversation: the original session through Hub 1 and the new session from Hub 2. Asymmetric session routing resolves this conflict on each router in the path.

The following diagram shows how the spoke, Hub 2, and Hub 1 respond when return traffic arrives through Hub 2.

![Reverse Flow Collision Handling](/img/asym-session-routing1.png)

### Collision Handling on the Spoke

When the spoke detects the collision, it keeps the original session but moves it to the peer the network is using. The spoke updates the original session to send forward traffic to Hub 2 and to expect return traffic from Hub 2. The session ID and the direction of the session do not change.

#### Asymmetric Session Lifecycle

The following explanation walks through the life of the sessions in an asymmetry scenario, using a TCP connection:

1. The client SYN arrives at the Spoke. The Spoke creates a new session, `Session S`. SSR vector policy prefers a Hub 1 peer next-hop.

2. The SYN arrives on Hub 1 for `Session S`. `Session S` is built and forwarded out the Hub 1 LAN into the core network.

3. The server within the core generates a SYN-ACK. The core network forwards any client-destined packets to Hub 2, instead of Hub 1.

4. Hub 2 receives the SYN-ACK. Hub 2 has no knowledge about `Session S`, so it creates a new session - `Session H` - likely using a different service, to forward the SYN-ACK to the Spoke.

5. The Spoke receives the SYN-ACK for `Session H`. During installation of `Session H`, a flow collision occurs against `Session S` on their respective LAN flows.

6. The Spoke recognizes this as a peer asymmetry collision, and abandons the creation of `Session H` in favor of an update of `Session S`. `Session S` is given a new next-hop peer of Hub 2, matching the source peer of the SYN-ACK packet. The SYN-ACK is then forwarded out the LAN flow of `Session S` toward the client.

7. The client ACK arrives on the Spoke and is a flow-hit for `Session S`. The ACK is forwarded to Hub 2 using `Session S`. It also carries with it metadata indicating `Session H` as stale.

8. The ACK arrives at Hub 2 for `Session S` as a flow-miss. Hub 2 deletes `Session H`, as signaled by metadata, and processes the ACK as a new session packet. This allows `Session S` to be created. The ACK is then forwarded out the Hub 2 LAN to the server.

9. At this point, all routers in the path from client to server are using `Session S` for this TCP conversation. Any client packets are forward flow-hits through the overlay and any server packets are reverse flow-hits.

### Session Cleanup

When Hub 2 receives the packet that identifies the stale session, it deletes that session and creates a new session in its place. Traffic in both directions now follows the same path through Hub 2, and the routers forward packets without additional session processing.

Hub 1 still holds the original session, but no traffic reaches it after the spoke moves the session to Hub 2. The idle session eventually times out. 

### Behavior to Consider

- **Corrections are reactive.** The SSR corrects each session after the collision occurs. A new session between the same endpoints goes through the same collision and correction.
- **Network routing takes precedence.** When asymmetry is present, the overlay path imposed by the network overrides SSR routing policy, such as vector-based path selection, for the corrected session.
- **A path path to the new peer must be available.** If the spoke cannot use the path to Hub 2, the session update fails and the spoke drops the packet.
- **The session will retain the learned next-hop peer.** The session will continue to only consider paths toward the updated peer even across session modifications, even if another path to a different peer is considered better per vector priority. Only when ALL paths to the learned peer are unavailable will the session revert to typical FIB / load-balanced policy path selection. If the core reroutes the session either back to hub1 or to a hub3, the collision may re-occur. In that case, the asymmetry handling will manage the collision and route accordingly.

- **Asymmetric Session Routing and route withdrawal:** When enabling Asymmetric Session Routing, ensure that the core network withdraws its routes to a hub (for example, using dynamic routing protocols) when all SVR peer paths between that hub and a spoke are lost. In some cases, using Asymmetric Session Routing may result in a stuck session scenario, and is not currently recommended for use with static paths. Configurations using `bgp-over-svr` may avoid this scenario. For example, when the `spoke-to-hub2` SVR paths fail, the associated BGP routes are withdrawn, allowing the core network to route return traffic through hub1 instead.

## Basic Configuration

:::note
Asymmetric session routing is available in SSR 7.3.x and later. All routers that will be configured with asymmetric session routing must be upgraded to SSR 7.3.x.
:::

Asymmetric session routing is disabled by default. To enable it, set [`enhanced-asymmetry-collision-detection`](config_command_guide.md#configure-authority-enhanced-asymmetry-collision-detection) to `true` at the authority level. The setting applies to every router in the authority, including the spokes and hubs that carry asymmetric traffic.

```text
config
    authority
        enhanced-asymmetry-collision-detection  true
    exit
exit
```

### Allow TCP Traffic on Asymmetric Paths

By default, the SSR tracks the state of each TCP connection and expects to see both directions of the conversation. When traffic is asymmetric, a router sees only one direction, so TCP state enforcement resets the session or drops the packets. To support TCP traffic on asymmetric paths, set [`transport-state-enforcement`](config_command_guide.md#configure-authority-service-policy-transport-state-enforcement) to `allow` on the service policy for the affected services.

```text
config
    authority
        service-policy  <service-policy-name>
            transport-state-enforcement  allow
        exit
    exit
exit
```

This requirement applies to any asymmetric TCP traffic, whether or not you enable asymmetric session routing.

:::caution
With `transport-state-enforcement` set to `allow`, the SSR permits TCP packets that do not conform to the TCP state machine, including non-SYN first packets. Apply this setting only to the service policies that require it.
:::

### Verify Asymmetric Session Routing

When the SSR detects a packet from an unexpected peer, it increments the [`session-collision-asymmetry`](cli_stats_reference.md#show-stats-service-area-received-session-collision-asymmetry) counter. Run the following command on the spoke to confirm that the SSR is detecting and correcting asymmetric sessions:

```text
show stats service-area received session-collision-asymmetry router <router-name>
```

A value that increases over time indicates that the network is routing return traffic through a different peer and that the SSR is adapting sessions to that path.

Additionally, you can run `show stats service-area received stale-session-removed router <router-name>` to show how many stale session cleanup packets have been processed.

### Considerations and Limitations

- **Corrections complete after the next client packet.** The spoke corrects its own session as soon as it detects the collision, but Hub 2 corrects its session only after it receives the next packet from the client side - the old session is deleted and the session from the spoke is identified as a new session. Until then, return traffic from the server continues to arrive on the stale session, and the spoke processes each of those packets in full before delivering it to the LAN.

- **Outbound-only adjacencies require no additional configuration.** When a hub's adjacency to the spoke uses a [`peer-connectivity`](config_command_guide.md#configure-authority-router-node-device-interface-network-interface-adjacency-peer-connectivity) value of `outbound-only`, such as when the spoke is behind a firewall or NAT device, return traffic reaches the spoke through the firewall opening that the routers use for BFD. Asymmetric session routing works with this connectivity without any change to your configuration.

- **Earlier SSR versions ignore stale session notifications.** A hub running a version earlier than SSR 7.3 does not recognize the notification that the spoke sends and does not remove its stale session. Upgrade all hubs and spokes before you enable the feature.

- **The session will retain the learned next-hop peer.** The session will continue to only consider paths toward the updated peer even across session modifications, even if another path to a different peer is considered better per vector priority. Only when ALL paths to the learned peer are unavailable will the session revert to typical FIB / load-balanced policy path selection.

- **High availability routers retain corrected paths.** On high availability routers, the SSR synchronizes the corrected peer between nodes. When a node recovers a session, the session continues to use the corrected peer.

- **Per-packet load balancing in the core network is not supported.** If the core network load balances on a per-packet basis, return traffic for a single session alternates between hubs. Each change of path causes another collision and correction, which increases session processing load on the routers.

- **The asymmetry counter does not persist across restarts.** The `session-collision-asymmetry` counter resets to zero when the SSR shuts down. Compare values over a period of continuous operation.
