# Moderating the guestbook

Routine moderation uses a reversible hide list in
[`src/guestbook-moderation.json`](../src/guestbook-moderation.json). A listed ID
disappears from both the landscape and history, including server-rendered
snapshots and the public API. Other entries keep their original content,
positions, dates, and IDs. The hidden record remains in storage so you can undo
a mistake. Hiding does not ban a person or website from submitting a new entry.

The commands below edit the repository; **they do not change the live site until
you deploy the updated site**. Once this feature is deployed, future hides only
need an edit to this one JSON file and another normal deployment. No temporary
maintenance Worker, new password, or direct database access is needed.

## From Terminal

Open Terminal in this repository and review entries:

```bash
npm run guestbook -- list
npm run guestbook -- list "Visitor Name"
```

The output includes each entry's ID, name, message, website, sticker, position,
and date. To hide one entry, use the exact name or copy its ID:

```bash
npm run guestbook -- hide "Visitor Name"
```

If multiple entries share a name, the command refuses to choose; use the ID
instead. It records only the ID and name in the hide list, leaving the full
entry in storage. It never deletes a stored entry.

Review and publish the change:

```bash
git diff -- src/guestbook-moderation.json
git add src/guestbook-moderation.json
git commit -m "Hide a guestbook entry"
git push
```

Use your normal Cloudflare site deployment after pushing. If your GitHub branch
already triggers a Cloudflare build, wait for that build to succeed. If deploying
manually from this checkout, rebuild and deploy the generated Worker:

```bash
npm run build
npx wrangler deploy --config dist/server/wrangler.json --name personal-website --keep-vars
```

Manual deployment requires your existing Cloudflare login (`npx wrangler login`
if needed). The moderation commands themselves need no Cloudflare credentials.
For the first deployment of this feature, include the new script, JSON file,
store changes, package script, tests, and documentation in your normal code
commit; committing the JSON file alone cannot enable the feature.

After the deployment, refresh [the guestbook](https://nicolejiang.com/side#guestbook)
and run `npm run guestbook -- list` again to verify the selected entry is gone.
An already-open page may take its next guestbook refresh to update.

## Undoing a hide

Show the local hide list and copy the ID to restore:

```bash
npm run guestbook -- hidden
npm run guestbook -- restore <entry-id>
```

Commit, push, and deploy the updated JSON file as above. The original sticker
and history row return with the same message, website, position, and date.
`restore` also accepts an exact name if it is unique in the hide list.

This only restores entries hidden with this feature. Amelia Hart's earlier entry
was actually deleted from storage, so removing an ID from this list cannot
restore that deleted record.

## Editing on GitHub instead

After these changes have been committed and pushed, you can edit
`src/guestbook-moderation.json` directly on GitHub. Get an entry's ID from
[`/api/guestbook`](https://nicolejiang.com/api/guestbook) (search the page for the
visitor's name), then add an object to `hiddenEntries`:

```json
{
  "hiddenEntries": [
    {
      "id": "the-exact-entry-id-copied-from-the-API",
      "name": "Visitor Name"
    }
  ]
}
```

Keep existing objects and separate them with commas. The ID determines what is
hidden; the name is just a reminder for you. Commit the edit and deploy normally.
To undo, remove just that object, commit, and deploy again. To empty the list,
use `{ "hiddenEntries": [] }`.

## Why the earlier removal took more work

The original guestbook accepted only reads and new submissions. It had no
moderation control. Cloudflare Data Studio could not access its internal
key-value records, so deleting Amelia's record required a temporary, carefully
guarded code change followed by restoration of the original deployed version.
The hide list avoids that maintenance procedure for future routine moderation.
