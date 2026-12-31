# Checks the rules without touching Cloudflare: the provider is imitated and every setting is invented.
mock_provider "cloudflare" {
  mock_data "cloudflare_zero_trust_access_service_tokens" {
    defaults = {
      result = [
        {
          id            = "id-a", name = "example-app-test-a", client_id = "id-a.access", duration = "8760h", enabled = true,
          expires_at    = "2027-12-30T00:00:00Z", leak_report_url = "", leak_reported_at = null,
          leak_reporter = "", tags = {}
        },
        {
          id            = "id-b", name = "example-app-test-b", client_id = "id-b.access", duration = "8760h", enabled = true,
          expires_at    = "2027-12-30T00:00:00Z", leak_report_url = "", leak_reported_at = null,
          leak_reporter = "", tags = {}
        },
        {
          id            = "id-health", name = "example-app-prod-health", client_id = "id-health.access", duration = "8760h", enabled = true,
          expires_at    = "2027-12-30T00:00:00Z", leak_report_url = "", leak_reported_at = null,
          leak_reporter = "", tags = {}
        },
      ]
    }
  }
}

variables {
  name         = "example-app"
  jurisdiction = "eu"
  domains = {
    dev  = "dev.example.com"
    uat  = "uat.example.com"
    prod = "money.example.com"
  }
  account_id = "test-account"
  invited_emails = {
    dev  = [" Developer@example.com ", "second@example.com"]
    uat  = ["tester@example.com"]
    prod = ["owner@example.com"]
  }
  state_passphrase = "test-only-passphrase-not-used-anywhere"
}

run "environments_and_access" {
  command = plan

  assert {
    condition     = alltrue([for db in cloudflare_d1_database.app : db.jurisdiction == "eu"])
    error_message = "Every database must stay in the chosen jurisdiction."
  }
  assert {
    condition     = cloudflare_d1_database.app["prod"].name == "example-app-prod"
    error_message = "Resource names must start with the configured name."
  }
  assert {
    condition     = length(cloudflare_d1_database.app) == 3
    error_message = "There must be one database per environment."
  }
  assert {
    condition     = cloudflare_zero_trust_access_application.prod_smoke.domain == "money.example.com/api/smoke"
    error_message = "The smoke check must be on the configured PROD address."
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

run "each_environment_admits_its_own_users" {
  # Applied to the imitation, so the policy identifiers exist. The databases are left out,
  # because they are protected against deletion and the test could not clean them up.
  command = apply
  plan_options {
    target = [cloudflare_zero_trust_access_application.app]
  }

  assert {
    condition = alltrue([
      for environment, app in cloudflare_zero_trust_access_application.app :
      app.policies[0].id == cloudflare_zero_trust_access_policy.invited_users[environment].id
    ])
    error_message = "Each address must use the invited list of its own environment."
  }
  assert {
    condition = nonsensitive(toset([
      for rule in cloudflare_zero_trust_access_policy.invited_users["dev"].include : rule.email.email
    ])) == toset(["developer@example.com", "second@example.com"])
    error_message = "DEV must admit the DEV list, in lowercase and without spaces."
  }
  assert {
    condition = nonsensitive(toset([
      for rule in cloudflare_zero_trust_access_policy.invited_users["prod"].include : rule.email.email
    ])) == toset(["owner@example.com"])
    error_message = "PROD must admit only the PROD list."
  }
}

run "bad_name_is_refused" {
  command = plan
  variables {
    name = "Not A Name"
  }
  expect_failures = [var.name]
}

run "bad_jurisdiction_is_refused" {
  command = plan
  variables {
    jurisdiction = "moon"
  }
  expect_failures = [var.jurisdiction]
}

run "address_with_scheme_is_refused" {
  command = plan
  variables {
    domains = { dev = "https://dev.example.com", uat = "uat.example.com", prod = "money.example.com" }
  }
  expect_failures = [var.domains]
}

run "repeated_address_is_refused" {
  command = plan
  variables {
    domains = { dev = "money.example.com", uat = "uat.example.com", prod = "money.example.com" }
  }
  expect_failures = [var.domains]
}

run "environment_without_invited_users_is_refused" {
  command = plan
  variables {
    invited_emails = { dev = ["developer@example.com"], uat = ["tester@example.com"], prod = [] }
  }
  expect_failures = [var.invited_emails]
}