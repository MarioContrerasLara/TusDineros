data "cloudflare_zero_trust_access_service_tokens" "all" {
  account_id = var.account_id
}

resource "cloudflare_zero_trust_access_identity_provider" "email_code" {
  account_id = var.account_id
  name       = "Emailed code"
  type       = "onetimepin"
  config     = {}
}

# Each environment has its own list, so being invited to one does not open another.
resource "cloudflare_zero_trust_access_policy" "invited_users" {
  for_each = local.environments

  account_id       = var.account_id
  name             = "TusDineros ${upper(each.key)} invited users"
  decision         = "allow"
  session_duration = local.session_duration
  include          = [for email in local.invited_emails[each.key] : { email = { email = email } }]
}

# The single list there was before v0.4.1 becomes the one for PROD.
moved {
  from = cloudflare_zero_trust_access_policy.invited_users
  to   = cloudflare_zero_trust_access_policy.invited_users["prod"]
}

resource "cloudflare_zero_trust_access_policy" "automated_tests" {
  account_id       = var.account_id
  name             = "TusDineros automated tests"
  decision         = "non_identity"
  session_duration = local.session_duration
  include = [
    for key in ["test_a", "test_b"] : { service_token = { token_id = local.token_ids[key] } }
  ]

  lifecycle {
    precondition {
      condition     = local.token_ids.test_a != null && local.token_ids.test_b != null
      error_message = "Create the service tokens ${local.token_names.test_a} and ${local.token_names.test_b} first."
    }
  }
}

resource "cloudflare_zero_trust_access_policy" "prod_health" {
  account_id       = var.account_id
  name             = "TusDineros production health check"
  decision         = "non_identity"
  session_duration = local.session_duration
  include          = [{ service_token = { token_id = local.token_ids.prod_health } }]

  lifecycle {
    precondition {
      condition     = local.token_ids.prod_health != null
      error_message = "Create the service token ${local.token_names.prod_health} first."
    }
  }
}

# One application per address. Automated tests get in to DEV and UAT, never to PROD.
resource "cloudflare_zero_trust_access_application" "app" {
  for_each = local.environments

  account_id                = var.account_id
  name                      = "TusDineros ${upper(each.key)}"
  domain                    = each.value.domain
  type                      = "self_hosted"
  session_duration          = local.session_duration
  allowed_idps              = [cloudflare_zero_trust_access_identity_provider.email_code.id]
  auto_redirect_to_identity = true

  policies = concat(
    [{ id = cloudflare_zero_trust_access_policy.invited_users[each.key].id, precedence = 1 }],
    each.value.automated_tests ? [{ id = cloudflare_zero_trust_access_policy.automated_tests.id, precedence = 2 }] : [],
  )
}

# The only PROD address an automated check can reach.
resource "cloudflare_zero_trust_access_application" "prod_smoke" {
  account_id                = var.account_id
  name                      = "TusDineros PROD smoke check"
  domain                    = "${local.environments.prod.domain}/api/smoke"
  type                      = "self_hosted"
  session_duration          = local.session_duration
  service_auth_401_redirect = true

  policies = [{ id = cloudflare_zero_trust_access_policy.prod_health.id, precedence = 1 }]
}