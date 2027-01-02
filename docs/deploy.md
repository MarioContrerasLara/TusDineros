# Deploy your own

This creates your own databases and login rules in your own Cloudflare account, and deploys the app to three addresses: DEV to try pull requests, UAT to try versions, and PROD to use.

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
| `invited_emails` | Who may log in, with one list each for `dev`, `uat` and `prod`. Each address must receive email, because the login code is sent to it. The first address of `dev` and of `uat` also gets the [test data](#test-data). |

Use different addresses for each environment. An address that is on two lists is let into both after logging in once. If your mail provider supports it, `you+dev@example.com` reaches the same mailbox as `you@example.com`, and Cloudflare treats it as a different person.

Then commit and push everything to the default branch of your private repository. It must never contain a token or password.

## 3. Create a temporary bootstrap token

In Cloudflare: Manage Account → Account API Tokens → Create Token → Custom token. Let it expire after one day, and give it **Edit** on these account permissions:

- Account API Tokens
- D1
- Access: Apps and Policies
- Access: Organizations, Identity Providers, and Groups
- Access: Service Tokens
- Workers R2 Storage
- Workers Scripts

In the same token, add your domain under zone permissions, with **Read** on Zone and **Edit** on Workers Routes.

## 4. Run the setup script

```bash
TusDineros/scripts/bootstrap-cloudflare.sh TusDineros-deploy
```

It asks for the token (hidden) and your account ID. It then creates the state bucket, four API tokens, three test tokens and three [encryption keys](#encryption-keys), and saves what the workflows need as secrets of your private repository and of its `DEV`, `UAT` and `PROD` environments. No secret is shown. At the end it offers to revoke the bootstrap token: accept.

Running it again only creates what is missing. If it no longer has the secret of a test token, it renews it, and the old secret stops working.

GitHub describes environments in private repositories as a paid feature, although they work on the free plan.

## 5. Keep your copy

Move the contents of `~/.config/<name>/keep-in-password-manager.txt` to your password manager, and keep an offline copy of the state passphrase and of `DATA_KEY_PROD`. Without the passphrase the state cannot be read, and without the key neither can the names and numbers that people typed in the app.

## 6. Plan and apply

1. In your private repository: Actions → **Plan** → Run workflow.
2. Read the plan in the run. The first one only creates things.
3. Actions → **Apply** → Run workflow, with the run ID shown in the plan's summary.

A saved plan expires after one day.

## 7. Deploy the app

In your private repository: Actions → **Deploy** → Run workflow. Choose the environment, and type the version, such as `v0.4.0`.

1. Deploy the version to `UAT`, and check it at your UAT address.
2. Deploy the same version to `PROD`. It is refused unless it passed on UAT.

A browser stays logged in as one person across the three addresses, for 24 hours by default. To use environments with different addresses side by side, use a private window or a separate browser profile for each.

**Settings** shows the environment and version that are running, and who is signed in. **Log out** ends the login on all three addresses, which is how you change from one person to another. A new address can take a few minutes the first time.

To try a pull request, choose `DEV` and type its number instead of a version. Its checks must have passed. Its own tests then run against DEV with the DEV test token, so **read a pull request before deploying it**. Pull requests from forks are refused. DEV keeps its data, unless it holds a database change that the new deployment does not have; then it is emptied and filled again.

### Test data

Each deployment to DEV and UAT, from `v0.7.0` on, adds the invented data that is missing and changes nothing else. The summary of the run lists the cases and how many records were added. PROD never gets any.

The main test user is the first address of `invited_emails` for that environment. If that address already had a record, the record stays in the database, but you no longer see it when you sign in.

To return to exactly the original data, tick **Start again** when you deploy to DEV or UAT. **Everything in that database is deleted first**, also what you typed. PROD refuses it.

### Encryption keys

From `v0.8.0` on, the app encrypts the names and account numbers that people type. DEV, UAT and PROD each have their own key, `DATA_KEY`, as a secret of the GitHub environment. Each deployment hands it to the app.

- **Keep your copy.** GitHub and Cloudflare never show a secret again. If every copy is lost, those names and numbers cannot be read any more. Amounts and dates can.
- **Never replace a key** of a database that is in use. A deployment with another key stops before it changes anything. Put the old one back: in your private repository, Settings → Environments → the environment → `DATA_KEY`.
- To create the keys that are missing, run this. It leaves the existing ones as they are:

  ```bash
  TusDineros/scripts/create-data-keys.sh TusDineros-deploy
  ```

If the key of DEV or UAT is lost, create a new one and deploy with **Start again**. That deletes everything in that database.

## Returning to the previous version

Deploy the previous version to `PROD`, in the same way. It has already passed on UAT.

This returns the code, not the database: changes to its structure stay, and versions are written so that the previous one still works with them. If data itself was damaged, restore the database to the point noted in the summary of the PROD run. **Everything entered since then is lost.**

```bash
npx wrangler login
npx wrangler d1 time-travel restore NAME-prod --bookmark=BOOKMARK
```

Replace `NAME` with the `name` in your `config.json`. Cloudflare keeps restore points for 7 days on the free plan.

## Changing your email address

Your data is linked to an ID of its own, so it stays when your address changes. Do these in order, **before you log in with the new address**:

1. Put the new address in `config.json`, then **Plan** and **Apply**.
2. In Cloudflare: Storage & databases → D1 → `NAME-prod` → Console, and run this with your addresses in lowercase:

   ```sql
   UPDATE users SET login = 'new@example.com' WHERE login = 'old@example.com';
   ```

If you already logged in with the new address, the app made an empty record for it and the command is refused. Delete that record first, after checking that it is the new, empty one.

## Upgrading

Change the version after `@` in the three workflow files. If infrastructure changed, run **Plan**, read it and **Apply**. Then **Deploy**. Read the release notes first.

Coming from a version before `v0.8.0`: run `scripts/create-data-keys.sh` once, as described in [encryption keys](#encryption-keys), and add this line at the end of `.github/workflows/deploy.yml`, under `secrets:` and aligned with the others:

```yaml
DATA_KEY: ${{ secrets.DATA_KEY }}
```

Coming from a version before `v0.7.0`: copy `deploy-template/.github/workflows/deploy.yml` into your private repository, replacing `OWNER/TusDineros` and `VERSION` as in step 1. This adds the **Start again** option. At the next deployment to DEV and to UAT, your user there becomes the main test user, as described in [test data](#test-data).

Coming from a version before `v0.4.1`: before you run **Plan**, change `invited_emails` in your `config.json` to one list per environment, as in step 2. After **Apply**, whoever you removed from an environment stays logged in there for up to 7 days; to end that now, go to Zero Trust → Access → Applications → the application → **Revoke existing tokens**.

Coming from a version before `v0.4.0`: copy `deploy-template/.github/workflows/deploy.yml` into your private repository, replacing `OWNER/TusDineros` and `VERSION` as in step 1, then do steps 3 and 4 again with a new bootstrap token.

## Once a year

The three test tokens expire after a year, and deployments then fail their smoke test. Refresh them in Zero Trust → Access → Service credentials before that. Their secrets stay the same.