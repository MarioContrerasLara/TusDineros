locals {
  environments = {
    dev  = { domain = var.domains.dev, automated_tests = true }
    uat  = { domain = var.domains.uat, automated_tests = true }
    prod = { domain = var.domains.prod, automated_tests = false }
  }

  # How long a login lasts before a new emailed code is needed: 7 days.
  session_duration = "168h"

  # Kept apart from environments: sensitive values cannot be used to repeat resources.
  invited_emails = {
    for environment, emails in var.invited_emails :
    environment => [for email in emails : lower(trimspace(email))]
  }

  # Service tokens are created by the setup script, so their secrets never enter the state.
  token_names = {
    test_a      = "${var.name}-test-a"
    test_b      = "${var.name}-test-b"
    prod_health = "${var.name}-prod-health"
  }
  token_ids = {
    for key, name in local.token_names :
    key => one([for t in data.cloudflare_zero_trust_access_service_tokens.all.result : t.id if t.name == name])
  }
}