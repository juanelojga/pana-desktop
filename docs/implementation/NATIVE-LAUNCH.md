# Native trick launch · Platform handoff

[Issue #12](https://github.com/juanelojga/pana-desktop/issues/12) · **Proposed SDK contract. Live verification remains open.**

Selecting **Claude Connector** in Desktop’s **All tricks** should open that installation in Pana in one action. The same behavior applies to search, favorites (including the touch dock) and desk shortcuts. There is no confirmation, extension, chat request or second activation on a capable host.

## Request for the Pana platform team

Confirm the supported API, how the SDK advertises it, when its promise settles, its failure codes and the first staging build that supports it. If a platform change is required, provide the host and SDK change links, build identifiers and a test account with disposable installations for failure cases. Desktop can ship through Backstage. The SDK and native launcher require a platform release.

### Proposed SDK interface

```js
await trick.openTrick(installedId)
```

Expose the method on the object returned by `Trick({ id })` only when the host supports native launches. The sole argument is the exact installed ID. Launch the ordinary home screen, including for tricks with no declared deep links. Desktop supplies no URL, credentials, view parameters or account identity.

| SDK outcome | Desktop response |
| --- | --- |
| Resolve once the native launcher has opened the target | Clear the pending action. No dialog or chat. |
| Method absent or rejection with `code` of `unsupported` | Offer the native launcher instructions and **Ask Pana in chat**. Cancel returns focus. |
| Reject with `denied` or `unavailable` | Refresh the library and report unavailability. No card or substitute target. |
| Connection or other failure | Offer **Try again**. Only explicit retry attempts the same ID again. |

Use a rejection for failures. A resolved error object would be treated as success. Settle failed attempts so controls become usable again. Desktop ignores repeat activations during an attempt and discards completions after a session reset. Only choosing **Ask Pana in chat** in the fallback may start a launch card request.

### Host responsibilities

1. Validate the requesting frame and its origin against the active trick session. Reject unrelated or stale senders.
2. Resolve the exact installed ID under the current signed-in account and check current launch access. A stored shortcut or cached listing conveys no permission. Reject missing and revoked targets before navigation.
3. Use the same native launcher as Pana’s own app entry. Establish the target session once, with the correct toolbar and split or expanded presentation. Avoid raw iframe navigation and sidebar automation.
4. Preserve the originating Desktop view and focus through Back or close. Return to the launching control or the nearest surviving list if it disappeared. Prevent late replies or duplicate requests from opening a second target.

## Staging verification

Use an isolated test account with a prepared Desktop library, pins and desk shortcuts. Disable extensions. Verify the installed Desktop revision includes [#10](https://github.com/juanelojga/pana-desktop/pull/10) and the reconnect fix. Compare each target with its native Pana entry to establish the correct toolbar and a harmless interaction demonstrating a usable session.

- [ ] Record the host build, SDK revision, Desktop revision, browser, device, date and confirmed capability signal. Link the platform change or contract.
- [ ] Check the installed manifest for a trick with no declared deep links. The [Design Showcase manifest at c7f4e4a](https://github.com/juanelojga/pana-system-design/blob/c7f4e4ad675303904c252173b8c78768625aefd6/com.juanelojga.design-showcase/manifest.json) qualifies if the installed version matches. Otherwise repeat the matrix with a verified no-link installation.
- [ ] Run each cell below by click, keyboard and touch where supported. Record missing input coverage separately. Include the narrow favorites dock and a layout with the host sidebar hidden.

| Target | All tricks | Search | Favorites | Desk shortcut |
| --- | --- | --- | --- | --- |
| Claude Connector | Pending | Pending | Pending | Pending |
| Design Showcase | Pending | Pending | Pending | Pending |

- [ ] For each activation verify exactly one correct, usable target. Check split and expanded views, toolbar, Back, close and focus on return. Confirm zero confirmation dialogs, chat cards, `request_open` events and `notify` calls using platform test instrumentation.
- [ ] With disposable fixtures, check revoked access and an uninstalled target from a stale shortcut. Confirm the platform rejects mismatched frames and origins in its integration suite. No unrelated target should open.
- [ ] Exercise rapid repeated taps, lost connectivity, explicit retry and a late response after reconnecting to the same account. Verify no unintended navigation or chat in any failure case.
- [ ] Attach redacted evidence and record pass, fail or blocked per case in [Progress](PROGRESS.md#native-launch-verification). Exclude private content, account identifiers, session material and request bodies. Keep #12 open until the real staging build passes.

## Comparison with the sidebar experiment

[Issue #11](https://github.com/juanelojga/pana-desktop/issues/11) tests an extension that matches an installed ID to a visible, enabled sidebar button. It depends on browser extension support, sidebar visibility and markup. #12 calls the SDK and relies on the host’s current access checks and launcher, independent of sidebar markup. Compare the same targets, entry points, inputs, launch counts, return focus and chat activity. Record the two experiments separately. Neither a scripted sidebar click nor a simulated SDK response verifies native staging behavior.

## Reproduce the Desktop checks

From the repository root with the [test prerequisites](../../README.md#check) installed, run `npm ci` and `npm test`. For focused coverage after building the trick, run the following with each installed engine (`chromium`, `firefox`, `webkit`).

```sh
npx playwright test tests/launcher.spec.js tests/responsive.spec.js tests/desks.spec.js \
  --browser=chromium -g '01\.2|01\.4|01 launcher states|02\.1 hold|05\.3–4 duplicate'
```

The [fixture](../../tests/trick.js) uses temporary owner storage and the packaged handlers. The [launch tests](../../tests/launcher.spec.js) observe arguments and outcomes at a simulated SDK boundary. They cannot verify native navigation, the target session or live permissions.
