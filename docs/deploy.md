# Deploy your own

This creates your own databases and login rules in your own Cloudflare account. The app itself is not deployed yet; that arrives with [0.4](features/0.4-delivery.md).

You keep two repositories: this public one, which you do not change, and a private one with your settings and secrets.

## What you need

- A Cloudflare account with a domain managed by Cloudflare
- R2 and Zero Trust turned on. Both ask for a payment card. This project is designed to stay within the free plans, but use beyond them is billed.
- A GitHub account
- On your computer, Linux or Windows with WSL, with `git`, `gh` (logged in), `jq`, `curl` and `openssl`

If your Cloudflare account already has a "One-time PIN" login method, remove it first, because this creates one.

## 1. Create your private repository

Set the first two lines to the repository you are using and its [latest release](../../../releases/latest).

```bash
SOURCE=OWNER/TusDineros
VERSION=v0.0.0

git clone "https://github.com/$SOURCE.git"
git -C TusDineros checkout "$VERSION"

gh repo create TusDineros-deploy --private --add-readme --clone
cp -r TusDineros/deploy-template/. TusDineros-deploy/
sed -i "s#OWNER/TusDineros#$SOURCE#; s#@VERSION#@$VERSION#" TusDineros-deploy/.github/workflows/*.yml
```

## 2. Fill in `config.json`

| Setting | What it is |
|---|---|
| `name` | Start of every resource name. Lowercase letters, digits and hyphens. |
| `jurisdiction` | Where the data is kept: `eu`, `fedramp` or `default`. It cannot be changed later. |
| `domains` | One address each for `dev`, `uat` and `prod`, on your domain |
| `invited_emails` | Who may log in |

Then commit and push everything to the default branch of your private repository. It must never contain a token or password.

## 3. Create a temporary bootstrap token

In Cloudflare: Manage Account → Account API Tokens → Create Token → Custom token. Let it expire after one day, and give it **Edit** on these account permissions:

- Account API Tokens
- D1
- Access: Apps and Policies
- Access: Organizations, Identity Providers, and Groups
- Access: Service Tokens
- Workers R2 Storage

## 4. Run the setup script

```bash
TusDineros/scripts/bootstrap-cloudflare.sh TusDineros-deploy
```

It asks for the token (hidden) and your account ID. It then creates the state bucket, three API tokens and three test tokens, and saves what the workflows need as secrets of your private repository. No secret is shown. At the end it offers to revoke the bootstrap token: accept.

Running it again only creates what is missing.

## 5. Keep your copy

Move the contents of `~/.config/<name>/keep-in-password-manager.txt` to your password manager, and keep an offline copy of the state passphrase. Without the passphrase the state cannot be read.

## 6. Plan and apply

1. In your private repository: Actions → **Plan** → Run workflow.
2. Read the plan in the run. The first one only creates things.
3. Actions → **Apply** → Run workflow, with the run ID shown in the plan's summary.

A saved plan expires after one day.

## Upgrading

Change the version after `@` in both workflow files, then run **Plan**, read it and **Apply**. Read the release notes first.