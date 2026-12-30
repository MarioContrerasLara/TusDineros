# Checks the rules without touching Cloudflare: the provider is imitated.
mock_provider "cloudflare" {
  mock_data "cloudflare_zero_trust_access_service_tokens" {
    defaults = {
      result = [
        {
          id            = "id-a", name = "tusdineros-test-a", client_id = "id-a.access", duration = "8760h", enabled = true,
          expires_at    = "2027-12-30T00:00:00Z", leak_report_url = "", leak_reported_at = null,
          leak_reporter = "", tags = {}
        },
        {
          id            = "id-b", name = "tusdineros-test-b", client_id = "id-b.access", duration = "8760h", enabled = true,
          expires_at    = "2027-12-30T00:00:00Z", leak_report_url = "", leak_reported_at = null,
          leak_reporter = "", tags = {}
        },
        {
          id            = "id-health", name = "tusdineros-prod-health", client_id = "id-health.access", duration = "8760h", enabled = true,
          expires_at    = "2027-12-30T00:00:00Z", leak_report_url = "", leak_reported_at = null,
          leak_reporter = "", tags = {}
        },
      ]
    }
  }
}

variables {
  account_id       = "test-account"
  invited_emails   = " First@example.invalid , second@example.invalid,"
  state_passphrase = "test-only-passphrase-not-used-anywhere"
}

run "environments_and_access" {
  command = plan

  assert {
    condition     = alltrue([for db in cloudflare_d1_database.app : db.jurisdiction == "eu"])
    error_message = "Every database must stay in the EU."
  }
  assert {
    condition     = length(cloudflare_d1_database.app) == 3
    error_message = "There must be one database per environment."
  }
  assert {
    condition     = length(cloudflare_zero_trust_access_policy.invited_users.include) == 2
    error_message = "Spaces and empty entries in the invited list must be ignored."
  }
  assert {
    condition     = length(cloudflare_zero_trust_access_application.app["prod"].policies) == 1
    error_message = "PROD must only admit invited users."
  }
  assert {
    condition     = length(cloudflare_zero_trust_access_application.app["dev"].policies) == 2
    error_message = "DEV must admit invited users and automated tests."
  }
  assert {
    condition     = length(cloudflare_zero_trust_access_application.prod_smoke.policies) == 1
    error_message = "The smoke check must only admit its own token."
  }
}
