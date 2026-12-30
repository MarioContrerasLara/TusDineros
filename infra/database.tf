resource "cloudflare_d1_database" "app" {
  for_each = local.environments

  account_id = var.account_id
  name       = "tusdineros-${each.key}"

  # Keeps the data in the European Union. It cannot be changed after creation.
  jurisdiction     = "eu"
  read_replication = { mode = "disabled" }

  lifecycle {
    prevent_destroy = true
  }
}
