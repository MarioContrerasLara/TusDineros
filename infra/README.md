# Infrastructure

OpenTofu configuration for the databases and the login rules. See [spec 0.2](../docs/features/0.2-infrastructure.md).

| File | Content |
|---|---|
| `variables.tf` | The settings each deployment provides |
| `database.tf` | One database per environment |
| `access.tf` | Who can reach each address |
| `main.tf` | Shared values |
| `versions.tf` | Versions, state storage and encryption |
| `tests/` | Rules checked without touching Cloudflare, with invented settings |

Pull requests only check this folder. Real changes run from a deployer's private repository, through the shared workflows [deploy-plan](../.github/workflows/deploy-plan.yml) and [deploy-apply](../.github/workflows/deploy-apply.yml). See [deploy your own](../docs/deploy.md).

The bucket, tokens and secrets these need are created once with [bootstrap-cloudflare.sh](../scripts/bootstrap-cloudflare.sh). OpenTofu cannot create them, because it needs them to run.