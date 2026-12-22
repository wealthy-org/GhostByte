# Threat model

## Assets

User wallets and signatures, integrity of the deployed bytecode, accuracy of reports and service availability.

## Threats and controls

| Threat | Control | Remaining risk |
|---|---|---|
| Key or seed theft | Never requested or stored | Phishing sites that imitate the app |
| Wrong network | Chain ID checked before deploy | User wallet misconfiguration |
| Malicious token metadata | Rendered as text, length limited | Misleading names |
| Prompt injection | No model connected, output validated | Must be retested when a model is added |
| SSRF | Fixed RPC and explorer hosts | Upstream compromise |
| API abuse | Body limit and rate limit | Client IP headers can be spoofed without a trusted proxy |
| Signature replay | Single-use nonce with expiry, chain ID in message | Sessions cannot be revoked before expiry |
| Reorgs | Indexer re-reads a trailing window | Very deep reorgs |
| Supply changes | No mint path, covered by security tests | Unaudited code |

## Before mainnet

Independent audit, explorer source verification, shared rate limiting, persistent storage, monitoring and legal review.
