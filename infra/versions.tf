terraform {
  required_version = "~> 1.13"

  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "~> 5.30"
    }
  }

  # State lives in a private Cloudflare R2 bucket, reached through its S3-compatible address.
  # The address contains the account ID, so it comes from the AWS_ENDPOINT_URL_S3 variable.
  # The bucket and key depend on the deployment's name and are given to "tofu init".
  backend "s3" {
    region = "auto"

    # Stops two runs from writing at the same time.
    use_lockfile = true

    skip_credentials_validation = true
    skip_metadata_api_check     = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    skip_s3_checksum            = true
    use_path_style              = true
  }

  # State and saved plans are encrypted on the machine before they are stored anywhere.
  encryption {
    key_provider "pbkdf2" "main" {
      passphrase = var.state_passphrase
    }
    method "aes_gcm" "main" {
      keys = key_provider.pbkdf2.main
    }
    state {
      method   = method.aes_gcm.main
      enforced = true
    }
    plan {
      method   = method.aes_gcm.main
      enforced = true
    }
  }
}

# The token comes from the CLOUDFLARE_API_TOKEN environment variable.
provider "cloudflare" {}