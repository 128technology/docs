---
title: Router CA Certificate Management
sidebar_label: Router CA Certificate Management
---

#### Version History

| Release | Modification                |
| ------- | --------------------------- |
| 7.3.0   | Router-level CA Certificate Management added. |

Router level CA certificate management allows users with the appropriate permissions to manage certificate configuration and certificate APIs of the listed routers.

In earlier versions, trusted CA certificates (`trusted-ca-certificate`) could only be configured at the authority level. As a result, every router trusted the same set of CAs, and managing CAs required write access to authority-level configuration. Certificate management could not be delegated to a user whose RBAC role was limited to specific routers.

This feature adds a per-router option for trusted CAs, and makes the certificate APIs authorizable per router.

## How It Works

Router-level trusted CA certificates extend the authority-level trust list. Each router trusts both the CAs defined on the router as well as at the authority level. A CA added to one router is not trusted by any other router, and a router-level CA does not override or remove an authority-level CA. Changes take effect when you commit the configuration; no restart is required.

Because client certificates and trusted CA certificates share a single namespace on each router, certificate names and files must be unique at every level. However, different routers can use the same certificate names, and file names. Validation rules generate failure messages, allowing you to resolve the conflict before committing the changes.

Access to the certificate management REST APIs is evaluated per router. Each router has its own certificate management RBAC resource, and every certificate API request is authorized against the resource for the router. Read operations require the `config-read` capability on that resource, and operations that make changes require `config-write`. Additionally, a custom role that was scoped to a different router or configuration subtree no longer has access to the certificate APIs after upgrade.

The built-in `CertificateManagementRole` configuration template creates a read-only or read-write role that grants access to each router's certificate configuration and certificate APIs, and nothing else. This allows you to delegate certificate management for specific routers to an administrator without granting write access to the authority-level configuration.

## Configuration - Router Level Trusted CA Certificates

The certificate information can be provided by either pasting the certificate content directly into the PCLI, or using the certificate management API workflow to ingest a PEM formatted certificate on the router and providing a file name. Use the following examples to configure a router-level trusted CA certificate using the PCLI.

The router-level fields are as shown below.

| Field | Meaning | Type / constraints | Default |
|---|---|---|---|
| `name` | List key; identifies the CA certificate | Letters, digits, `_`, `-`; first and last character must be a letter or digit; max 63 characters | — |
| `content` | The CA certificate in PEM format | Multi-line string. Mutually exclusive with `file` | — |
| `file` | Name of an ingested certificate file on the router | Letters, digits, `_`, `-`, `.`. Mutually exclusive with `content` | — |
| `validation-mode` | How certificate problems are handled at commit | `strict`: reject insecure certificates. `warn`: warn about insecure certificates | `strict` |

There are two ways to supply the CA, either as content or as a file.

| Mode | How | Where the certificate is stored |
|---|---|---|
| `content` | Paste the PEM into the config entry (multi-line input; in PCLI, end the input with Ctrl-D). | In the configuration |
| `file` | Ingest the PEM on the router with [`POST /api/v1/trusted-ca-certificate`](section 4.6), then set `file` to the ingested name. | On the router node; the config holds only the file name |

### Example Configuration

Enter the certificate contents at `BEGIN CERTIFICATE`.

```
config
    authority
        router my-router
            system
                trusted-ca-certificate my-router-ca
                    name             my-router-ca
                    validation-mode  strict
                    content
-----BEGIN CERTIFICATE-----
<paste certificate contents here>
-----END CERTIFICATE-----
<Ctrl-D>
                exit
            exit
        exit
    exit
commit
```

File-based (after ingesting `my-router-ca` on the router):

```
config
    authority
        router my-router
            system
                trusted-ca-certificate my-router-ca
                    name  my-router-ca
                    file  my-router-ca
                exit
            exit
        exit
    exit
commit
```

### Trust Model

A router trusts the **union** of the authority-level CAs and its **own** router-level CAs. Router-level CAs only **add to** the authority-level CAs. They cannot override, replace, or remove an authority-level CA for a router.
By default, a router's router-level CAs are not trusted by any other router. However you can configure the `trusted-ca-certificate` list on specific routers to trust a CA on more than one router. The same name and file may be reused on different routers.

Changes take effect on commit; no restart is required.

#### Example:

```
config
    authority
        trusted-ca-certificate authority-ca
        router my-router
            system
                trusted-ca-certificate my-router-ca
        router other-router
            system
                trusted-ca-certificate other-router-ca
```

| Router | Trusted CAs |
|---|---|
| `my-router` | `authority-ca`, `my-router-ca` |
| `other-router` | `authority-ca`, `other-router-ca` |

## Ingesting and Updating a file-based CA

The endpoints for authority-level file-based CAs, request bodies, and behavior are unchanged from earlier releases. Only their authorization changed, and router-level `file` entries can now reference the ingested files.

The request is handled by the node that receives it. The certificate is stored only on that node, as `<name>.pem` in the node's PKI directory (default `/etc/128technology/pki`). To be referenced by `file`, the name must also satisfy the `filepointer` pattern in section 4.2.

### Ingest: `POST /api/v1/trusted-ca-certificate`

```
POST /api/v1/trusted-ca-certificate
{
    "name": "my-router-ca",
    "certificate": "-----BEGIN CERTIFICATE-----\n..."
}
```

Both fields are required strings.

| Code | Message / cause |
|---|---|
| 204 | Ingested |
| 400 | `Name contains unallowed characters: <name>` (name contains `/` or `\`, or is `.` or `..`); `Name cannot be empty`; missing `name` or `certificate` field |
| 403 | **New in 7.3.0.** `failed to authorize user: you do not have access to resource='128t:/authority/router/<router-name>/certificate-management' capability='config-write'` |
| 409 | `A certificate already exists with the name: <name>` |
| 500 | `Could not ingest trusted CA certificate with name: <name>, error: The certificate with name <name> is invalid.` followed by details |

#### Update: `PUT /api/v1/trusted-ca-certificate`

Same body as `POST`; this will replace the contents of an already-ingested file.

| Code | Message / cause |
|---|---|
| 204 | Updated |
| 400 | Same as `POST` |
| 403 | **New in 7.3.0.** Same as `POST` |
| 404 | `A certificate does not exist for name: <name>` |
| 500 | `Could not update trusted CA certificate with name: <name>, error: The certificate with name <name> is invalid.` followed by details |

After a successful `PUT`, no configuration change is needed; the `file` entry keeps the same name.

#### Delete: `DEL /api/v1/certificate` 

This API can be used to delete a trusted CA certificate that was previously ingested with the API workflows. See [Certificate REST API Authorization](#certificate-rest-api-authorization) for more information. 

#### Missing File

If a router-level `file` entry refers to a file that is not present on the router, the router skips that CA until the file is present and logs a warning.

### Content Validation

Router-level CA content is validated using the same checks as authority-level CA content:

- `validation-mode strict`: a failing certificate is a commit **error**. The message ends with `To bypass validation error configure validation-mode to warn.`
- `validation-mode warn`: depending on the problem, it is a warning or an error, the same as for authority-level CAs.

When `enhanced-security-key-management` is enabled, router-level CA content must also parse as PEM, as already required for authority-level CAs. If errors are encountered, the following messages are displayed:

- `Failed to parse trusted CA certificate: <details>`
- `Failed to parse combined trusted CA certificate: <details>`

#### Unique Certificate and File Names

Unique certificate and file names are required. 

**Names (`name`):**

- Unique across authority-level `client-certificate` **and** authority-level `trusted-ca-certificate`.
- A router-level name (client or CA) must not match any authority-level client or CA name.
- Unique within one router across its `client-certificate` and `trusted-ca-certificate` lists.
- Allowed: the same name on different routers.

When there are commit **errors** the following messages are displayed. Both conflicting entries are flagged with the same message.

```
Certificate name '<name>' must be unique across all client and trusted CA certificates.
```

**Files (`file`):**

- Unique across all authority-level client and CA entries.
- A router-level file must not match any authority-level file.
- Unique within one router across its client and CA lists.
- Allowed: the same file on different routers.

```
Certificate file '<file>' must be unique across all client and trusted CA certificates.
```

Names must be unique because client and CA certificates share one namespace on each router.

#### Examples

An authority-level client certificate and CA certificate. 

Success:

```
config
    authority
        client-certificate corp-cert-client
        trusted-ca-certificate corp-cert-ca
```

Files with the same name will fail validation:

```
config
    authority
        client-certificate corp-cert
        trusted-ca-certificate corp-cert
```

```
Certificate name 'corp-cert' must be unique across all client and trusted CA certificates.
```

A router-level CA Must have a unique name. 

Success:

```
config
    authority
        trusted-ca-certificate corp-ca-authority
        router my-router
            system
                trusted-ca-certificate corp-ca-router
```

A router-level **CA** that reuses an authority-level **CA name** fails validation; a router-level entry cannot use an authority-level name:

```
config
    authority
        trusted-ca-certificate corp-ca
        router my-router
            system
                trusted-ca-certificate corp-ca
```

```
Certificate name 'corp-ca' must be unique across all client and trusted CA certificates.
```

A router-level CA that uses a **file** must have a **unique file name**.

```
config
    authority
        client-certificate corp-client
            file  corp-ca-client
        router my-router
            system
                trusted-ca-certificate my-router-ca
                    file  corp-ca-router
```

A router-level CA that uses a **file** already used at the authority level fails validation:

```
config
    authority
        client-certificate corp-client
            file  corp-ca
        router my-router
            system
                trusted-ca-certificate my-router-ca
                    file  corp-ca
```

```
Certificate file 'corp-ca' must be unique across all client and trusted CA certificates.
```

The same name and file on **different routers** is allowed:

```
config
    authority
        router my-router
            system
                trusted-ca-certificate site-ca
                    file  site-ca
        router other-router
            system
                trusted-ca-certificate site-ca
                    file  site-ca
```

These rules also apply to configurations that use only authority-level certificates. See [Upgrade Impact](#upgrade-impact) for more information.

## Certificate REST API Authorization

```
128t:/authority/router/<router-name>/certificate-management
```

- Grants the certificate REST APIs served by router `<router-name>`.
- `<router-name>` is the name of the router whose node handles the request. When the API is called directly on a conductor node, it is the conductor's router name.
- `config-read` grants the read endpoints; `config-write` grants the endpoints that make changes.
- A resource ending in `/*` also grants the path without `/*`, so `.../certificate-management/*` works. A role with `128t:/authority/router/<router-name>/*` also covers this resource. An `exclude-resource` covering `.../certificate-management` removes access.

| Endpoint | Capability |
|---|---|
| `GET /api/v1/certificate` | `config-read` |
| `GET /api/v1/certificate/:name` | `config-read` |
| `POST /api/v1/certificate` | `config-write` |
| `PUT /api/v1/certificate` | `config-write` |
| `DELETE /api/v1/certificate/:name` | `config-write` |
| `POST /api/v1/private-key` | `config-write` |
| `GET /api/v1/private-key/:name` | `config-read` |
| `DELETE /api/v1/private-key/:name` | `config-write` |
| `GET /api/v1/certificate-request` (generates a CSR) | `config-write` |
| `DELETE /api/v1/certificate-request/:name` | `config-write` |
| `GET /api/v1/certificate-revocation-list` | `config-read` |
| `POST /api/v1/certificate-revocation-list` | `config-write` |
| `POST /api/v1/trusted-ca-certificate` | `config-write` |
| `PUT /api/v1/trusted-ca-certificate` | `config-write` |

#### Considerations

Denied response (HTTP 403):

```
failed to authorize user: you do not have access to resource='128t:/authority/router/<router-name>/certificate-management' capability='<config-read|config-write>'
```

The following PCLI commands call the certificate APIs on the target node. The user must have `config-read` permissions on that router's `certificate-management` resource:

- `show certificate ca router <router-name> node <node-name> [name <name>] [detail]`
- `show certificate-revocation router <router-name> node <node-name> [detail]`

## `CertificateManagementRole` Template

A new built-in configuration template that generates an access-management role limited to certificate management on a list of routers.

| Property | Value |
|---|---|
| Template name | `CertificateManagementRole` |
| Built in | Yes (enabled) |
| Mode | advanced |
| Where | Conductor UI, Templates |

Inputs:

| UI label | Variable | Type | Rules | Default |
|---|---|---|---|---|
| Role Name | `roleName` | string | Required. 1–63 characters; letters, digits, `_`, `-`; first and last character must be a letter or digit | — |
| Read Only | `readOnly` | boolean | — | `true` |
| Routers | `routers` | array of strings | Required. At least one; no duplicates; each 1–63 characters with the same character rules as Role Name | — |

Generated configuration (example: Role Name `my-router-cert-admin`, Read Only `false`, Routers `my-router`):

```
config
    authority
        access-management
            role my-router-cert-admin
                name        my-router-cert-admin
                capability  config-read
                capability  config-write
                resource    128t:/authority/router/my-router/certificate-management/*
                resource    128t:/authority/router/my-router/system/client-certificate/*
                resource    128t:/authority/router/my-router/system/trusted-ca-certificate/*
                resource    128t:/authority/router/my-router/certificate-revocations
```

- With Read Only set to `true`, only `capability config-read` is generated.
- Each listed router adds the same four resources:
  - `certificate-management/*`: the certificate REST APIs on that router (section 5)
  - `system/client-certificate/*`: the router-level client certificate config
  - `system/trusted-ca-certificate/*`: the router-level trusted CA config (section 4)
  - `certificate-revocations`: the router's existing setting that selects an authority-level `certificate-revocation` profile
- The role is written to the **candidate** configuration. It must be validated and committed.
- A role configured by hand with the same resources behaves the same way.
- Assigning the role to users uses the existing user management (no change).

## Upgrade Impact

### Certificate API access

Custom roles that relied on the old check, which accepted the capability on any resource, **lose certificate API access** after upgrade.

| Role resources (example router `my-router`) | Certificate APIs on `my-router` in 7.3.0 |
|---|---|
| Built-in `admin` (`*`, read + write) | Read and write. No change |
| Built-in `user` (`128t:*`, read only) | Read only. No change |
| `128t:/authority/router/my-router/*` | Allowed, per the role's capabilities |
| `128t:/authority/router/my-router/certificate-management` (or `.../*`) | Allowed, per the role's capabilities |
| Scoped elsewhere, for example to another router or to a config subtree | 403. Had access to most of these APIs before 7.3.0 |
| `exclude-resource` covering `.../my-router/certificate-management` | 403 |

### Certificate Name and File Uniqueness

The new commit errors also apply to authority-level certificates. If an existing configuration will fail validation on commit if:

- An authority `client-certificate` and an authority `trusted-ca-certificate` share a name;
- A router-level client certificate has the same name as an authority-level certificate; or
- Two entries use the same `file`.