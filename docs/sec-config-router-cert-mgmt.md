---
title: Router CA Certificate Management
sidebar_label: Router CA Certificate Management
---

#### Version History

| Release | Modification                |
| ------- | --------------------------- |
| 7.3.0   | Router-level CA Certificate Management added. |

Router level CA certificate management allows users with the appropriate permissions to manage certificate configuration and certificate APIs of the listed routers.

## Overview

Before 7.3.0, trusted CA certificates (`trusted-ca-certificate`) could only be configured at the authority level. As a result, every router trusted the same set of CAs, and managing CAs required write access to authority-level configuration. Certificate management could not be delegated to a user whose RBAC role was limited to specific routers.

Additionally, the certificate-management REST APIs only required the read or write capability on *any* resource, so their authorization could not be limited to a router.

This feature adds a per-router option for trusted CAs, and makes the certificate APIs authorizable per router.