locals {
  environments = {
    dev  = { domain = "tusdineros-dev.mariocl.com", automated_tests = true }
    uat  = { domain = "tusdineros-uat.mariocl.com", automated_tests = true }
    prod = { domain = "tusdineros.mariocl.com", automated_tests = false }
  }

  # How long a login lasts before a new emailed code is needed: 7 days.
  session_duration = "168h"

  invited_emails = [
    for email in split(",", var.invited_emails) : lower(trimspace(email)) if trimspace(email) != ""
  ]

  # Service tokens are created by hand, so their secrets never enter the state.
  token_names = {
    test_a      = "tusdineros-test-a"
    test_b      = "tusdineros-test-b"
    prod_health = "tusdineros-prod-health"
  }
  token_ids = {
    for key, name in local.token_names :
    key => one([for t in data.cloudflare_zero_trust_access_service_tokens.all.result : t.id if t.name == name])
  }
}
