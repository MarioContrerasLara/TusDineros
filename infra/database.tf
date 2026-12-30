resource "cloudflare_d1_database" "app" {
  for_each = local.environments

  account_id = var.account_id
  name       = "${var.name}-${each.key}"

  # Where the data is kept. It cannot be changed after creation.
  jurisdiction     = var.jurisdiction == "default" ? null : var.jurisdiction
  read_replication = { mode = "disabled" }

  lifecycle {
    prevent_destroy = true
  }
}