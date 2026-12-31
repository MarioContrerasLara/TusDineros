# name, jurisdiction, domains and invited_emails come from the deployer's config.json.
# None has a default, so a missing one stops the run and is named.

variable "name" {
  description = "Start of every resource name."
  type        = string

  validation {
    condition     = can(regex("^[a-z][a-z0-9-]{1,30}[a-z0-9]$", var.name))
    error_message = "name must be 3 to 32 lowercase letters, digits or hyphens, starting with a letter."
  }
}

variable "jurisdiction" {
  description = "Where the data is kept: eu, fedramp or default (no restriction)."
  type        = string

  validation {
    condition     = contains(["eu", "fedramp", "default"], var.jurisdiction)
    error_message = "jurisdiction must be eu, fedramp or default."
  }
}

variable "domains" {
  description = "Address of each environment."
  type        = object({ dev = string, uat = string, prod = string })

  validation {
    condition = alltrue([
      for domain in values(var.domains) :
      can(regex("^([a-z0-9]([a-z0-9-]*[a-z0-9])?\\.)+[a-z]{2,}$", domain))
    ])
    error_message = "Each of the domains must be a plain host name such as app.example.com, without https:// or a path."
  }

  validation {
    condition     = length(distinct(values(var.domains))) == 3
    error_message = "The domains for dev, uat and prod must be different."
  }
}

variable "invited_emails" {
  description = "Email addresses that may log in to each environment."
  type        = object({ dev = list(string), uat = list(string), prod = list(string) })
  sensitive   = true

  validation {
    condition = alltrue([
      for emails in values(var.invited_emails) :
      length(emails) > 0 && alltrue([for email in emails : strcontains(email, "@")])
    ])
    error_message = "invited_emails must list at least one email address for each of dev, uat and prod, and only email addresses."
  }
}

variable "account_id" {
  description = "Cloudflare account ID."
  type        = string
  sensitive   = true
}

variable "state_passphrase" {
  description = "Passphrase that encrypts state and plans."
  type        = string
  sensitive   = true

  validation {
    condition     = length(var.state_passphrase) >= 32
    error_message = "STATE_PASSPHRASE must be at least 32 characters."
  }
}