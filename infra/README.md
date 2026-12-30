# Infrastructure

OpenTofu configuration for the databases and the login rules. See [spec 0.2](../docs/features/0.2-infrastructure.md).

| File | Content |
|---|---|
| `database.tf` | One database per environment, in the EU |
| `access.tf` | Who can reach each address |
| `main.tf` | Addresses and shared values |
| `versions.tf` | Versions, state storage and encryption |
| `tests/` | Rules checked without touching Cloudflare |

Pull requests only check this folder. Real changes run from `main` through the [Infrastructure workflow](../.github/workflows/infra.yml), after approval. Do not run `tofu apply` from your own machine.

The token, bucket and secrets these need are created once with [bootstrap-cloudflare.sh](../scripts/bootstrap-cloudflare.sh). OpenTofu cannot create them, because it needs them to run.
