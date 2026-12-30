# Identifiers, not secrets. Feature 0.3 and 0.4 need them.
output "database_ids" {
  value = { for env, db in cloudflare_d1_database.app : env => db.id }
}

output "access_audiences" {
  value = { for env, app in cloudflare_zero_trust_access_application.app : env => app.aud }
}
