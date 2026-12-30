variable "account_id" {
  description = "Cloudflare account ID."
  type        = string
  sensitive   = true
}

variable "invited_emails" {
  description = "Comma-separated email addresses that may log in."
  type        = string
  sensitive   = true

  validation {
    condition     = length([for e in split(",", var.invited_emails) : e if strcontains(e, "@")]) > 0
    error_message = "INVITED_EMAILS must contain at least one email address."
  }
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
