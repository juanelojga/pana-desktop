# Open a Desktop trick through the Pana sidebar

[Issue #11](https://github.com/juanelojga/pana-desktop/issues/11) · [Verification record](../../docs/implementation/PROGRESS.md#sidebar-launch-verification) · [Independent SDK experiment](../../docs/implementation/NATIVE-LAUNCH.md)

This optional Chrome or Edge extension runs on **Pana staging**. It opens installed tricks and supports shared Channels from the Home widget. The extension ships separately from Desktop.

## Open Channels from Home

Use the updated Desktop and extension v0.3.0 or later. Reload the unpacked extension, then reload Pana with the sidebar visible and **Edit apps** off. In **Home → Channels**, select **View all messages**. For shared Channels, the button appears after a successful preview refresh. Opening Channels sends no chat request.

The button identifies whether Channels is installed or shared. The extension receives no preview text or share ID. For a share, it requires exactly one sidebar entry keyed by `collab:<staging host>/com.adolfo.channels` with a matching trick URL. If more than one share is listed, use Pana’s sidebar to choose the right one.

```text
Desktop tile, favorite, desk shortcut or View all messages
    │  trusted click, keyboard activation or tap
    ▼
desktop.js   read data-app or data-launch-channels
    │
relay.js     validate the Desktop frame and address its tab's top frame
    │
sidebar.js   find one matching, visible, enabled data-open-app button
    │  click once
    ▼
Pana         run the usual sidebar action and open the trick
    │
    ▼
← Desktop    reopen the originating Desktop through the same sidebar
```

The host owns access, navigation and the trick session. A dispatched click only establishes that the button was activated. Check the toolbar and interact with the target before counting a launch.

## Install for a staging test

1. Review [manifest.json](extension/manifest.json) and the scripts in [extension/](extension/). Use a fresh, unsynced Chrome or Edge profile. Sign in to [Pana staging](https://stage.dontfuckwithsancho.com) yourself. Use a prepared library with both tricks, favorites and a test desk.
2. **Before installing**, open Desktop and select each trick separately from All tricks. Record the result. If the [#10 fallback](https://github.com/juanelojga/pana-desktop/pull/10) appears, choose **Cancel**. Leave **Ask Pana in chat** untouched.
3. Visit `chrome://extensions` or `edge://extensions`, enable **Developer mode**, choose **Load unpacked** and select the **extension** folder containing the manifest. Keep that directory in place for the trial. After changing the scripts, reload the extension before reloading Pana.
4. Reload staging and open Desktop. Keep the native sidebar visible and leave **Edit apps**. Click Design Showcase in All tricks. Select **← Desktop** at the top left to return, then try Claude Connector.
5. **Roll back** by disabling or removing the extension and reloading staging. Repeat the baseline. Restore the profile's Developer mode setting. No Desktop reinstall is needed.

## Return to Desktop

![Claude Connector toolbar with the return button](../../docs/implementation/evidence/11-claude-return.png)

**← Desktop** reopens the originating Desktop or Preview installation. Pana replaces the previous frame, so Desktop opens its configured start screen. Search text, the previous desk and keyboard focus are not restored. Click, tap or focus **Back to Desktop** and press Enter. If the sidebar is hidden, widen the window first.

The button appears in the native toolbar only for a trick opened through the extension. Closing the trick or switching away removes it. Pana’s own **Close trick** button still dismisses the panel.

## What to verify

- For each target use All tricks, a filtered search result, Favorites and a desk shortcut. Try click, Enter or Space, and touch when available. Include the narrow Favorites dock if the host sidebar can stay visible.
- Compare with opening the target from Pana directly. Check one correct toolbar, a harmless interaction in the loaded trick, Back or close, and return focus. Check for a dialog or chat card. Use event counts from approved test instrumentation for `request_open` and `notify`. Mark missing telemetry unverified.
- Open and dismiss the context menu with right click, Shift+F10 and a long press. Verify zero launches. Leave explicit menu actions to Desktop.
- Check a collapsed sidebar and Edit apps mode. Use the isolated fixture below for missing, duplicate, disabled and hidden buttons. A rejected activation leaves the tile focused and announces a short status. No second launch route is attempted.
- Record browser, installed Desktop bundle, input, view, target, outcome and any sidebar dependency. Crop evidence to public trick labels or use redacted observations. Exclude chat, account details, request bodies and session URLs.

## Reproduce the offline checks

From the repository root, use the [Desktop prerequisites](../../README.md#check) and run

```sh
npm ci
npx playwright install chromium
npm test
npm run test:sidebar
```

The last command also works against the checked-in GUI. It launches temporary Chromium profiles, uses the packaged GUI and real handlers with disposable owner storage, and intercepts page requests locally. The staging-shaped parent, sidebar and SDK are fixtures. No staging sign-in is needed for these tests.

## Boundaries

- The top frame is restricted to the staging host. Only direct Desktop and Desktop Preview frames on a single staging subdomain handle tiles. The worker checks the sender again. No external service, persistent storage, broad tabs permission or page messaging is required.
- This depends on `#desktop button.launch[data-app]` or `#desktop button[data-launch-channels]`, the focused `iframe.app-fullwindow-iframe`, and `#desktop-tricks-list button.desktop-app-button[data-open-app]`. Return uses `.app-fullwindow.visible` and its `.app-fullwindow-chrome` toolbar. Duplicate IDs fail even if one copy is disabled.
- Pana can clear `is-trick-edit` as focus enters the iframe. The relay passes the activation start time so the host script can block a press begun during editing. Timing stays in memory. The extension never reads the launched trick’s contents.
- When a long sidebar has scrolled past the target, the extension scrolls the list to reveal it. The button's center must then be reachable on screen. A clipped, covered or hidden button prevents launch. If the host ignores scripted clicks, use the native sidebar and report the failed case.
- Disable the extension when testing [#12](https://github.com/juanelojga/pana-desktop/issues/12). The extension intercepts eligible clicks before Desktop can call the SDK. SDK launches need no sidebar markup.
