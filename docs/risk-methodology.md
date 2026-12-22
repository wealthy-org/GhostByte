# Risk methodology

The score runs from 0 to 100. **Higher means more risk signals.** It is the sum of the weights of flagged rules, capped at 100.

## Rules and weights

| Rule | Severity | Weight |
|---|---|---|
| Supply can be increased | High | 30 |
| Addresses can be blocked | High | 25 |
| Proxy contract | High | 25 |
| Self-destruct opcode | High | 25 |
| Transfer fees can be changed | High | 20 |
| Logic can be upgraded | High | 20 |
| Currently paused | High | 20 |
| ERC-20 interface missing | Medium | 15 |
| Transfers can be paused | Medium | 15 |
| Active owner | Medium | 10 |
| Transaction or wallet limits | Medium | 10 |
| External code execution | Medium | 10 |
| Privileged asset withdrawal | Low | 5 |

## Labels

| Score | Label |
|---|---|
| 0 to 24 | Few risk signals |
| 25 to 59 | Review required |
| 60 to 100 | High risk signals |

## Reproducibility

On-chain reads are pinned to the reported block. Holder distribution and source verification come from the explorer, are not pinned and do not affect the score.

## False positives and gaps

- A selector match does not show who can call the function.
- Legitimate tokens with admin controls, such as issued assets, can score high.
- EIP-1167 clones are flagged as proxies although they cannot be upgraded.
- Data sections can look like opcodes.
- Custom function names are missed.

A score is not an audit or a guarantee.
