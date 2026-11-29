# Specification link audit

Generated 2026-11-29T08:39:42.339Z by `node scripts/audit-specs.js`.

This is a contributor work queue, not a build artefact. Entries here pass validation but
their `spec` field is not a useful direct link to an official specification.

- Entries linking only to a bare domain: **8** (across 8 hosts)
- Entries sharing a `spec` URL with another entry: **28** (across 13 URLs)
- Entries with no `standard` identifier: **140**

## How to fix an entry

1. Find the official specification page on the standards body website (not a blog, wiki or homepage).
2. Set `spec` to that exact URL in `data/protocols.json`.
3. If the identifier is known, add `standard` (e.g. `RFC 9114`, `ISO/IEC 11898-1`).
4. Run `node scripts/validate.js && node scripts/build.js`, then `node scripts/audit-specs.js`.

Never guess a URL or identifier just to make this report shorter.

## Bare-domain links by host

- **www.flexray.com** (1): flexray
- **www.fibrechannel.org** (1): fibrechannel
- **www.ddwg.org** (1): dvi
- **www.analog.com** (1): pdm
- **www.3gpp2.org** (1): cdma2000
- **library.cablelabs.com** (1): docsis
- **www.audinate.com** (1): dante
- **www.sunspec.org** (1): sunspec

## Shared specification URLs

- 3 × `https://www.usb.org/documents` — usb, usbc, usb4
- 3 × `https://standards.tiaonline.org/standards/catalog/index.cfm` — rs232, rs485, rs422
- 2 × `https://www.rfc-editor.org/rfc/rfc4918` — webdav, webdavstorage
- 2 × `https://www.rfc-editor.org/rfc/rfc3550` — rtp, rtcp
- 2 × `https://github.com/veovera/enhanced-rtmp` — rtmp, rtmps
- 2 × `https://www.fieldcommgroup.org/hart-specifications` — hart, wirelesshart
- 2 × `https://www.rfc-editor.org/rfc/rfc4254` — sftp, scp
- 2 × `https://learn.microsoft.com/en-us/openspecs/windows_protocols/ms-smb2/` — smb, smb3
- 2 × `https://www.bluetooth.com/specifications/specs/core-specification/` — ble, btclassic
- 2 × `https://tsp.esta.org/tsp/documents/published_docs.php` — sacn, rdm
- 2 × `https://www.amwa.tv/nmos` — nmos04, nmos05
- 2 × `https://www.itu.int/rec/T-REC-G.704` — e1, t1
- 2 × `https://www.itu.int/rec/T-REC-X.25` — x25, lapb

## Missing `standard` by domain

- Web 与互联网: 10
- 网络分层: 17
- 音视频与流媒体: 24
- 硬件与总线: 27
- 工业与物联网: 10
- 安全与认证: 6
- 应用服务: 12
- 存储与消息: 13
- 无线通信: 6
- 电信与移动网络: 10
- 行业专用: 5
