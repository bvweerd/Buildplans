# Nextcloud

The configurator as an app in your own Nextcloud. Projects and stock are one file, `Buildplans/buildplans.json`, saved a few seconds after
each change. Nothing goes to another site.

## Install

For Nextcloud 35 with PHP 8.3 or later, on a server where you may add apps.

On the server itself (over SSH):

```sh
curl -fsSL https://bvweerd.github.io/Buildplans/site/nextcloud.sh | sudo bash
```

That is all: the script finds Nextcloud, also in Docker or Podman, puts the app in the folder for apps and switches it on. After that it is in
the menu of apps. For some people only: *Apps* → the app → *Limit to groups*; an update keeps that.

- **Update**: the same line again. The projects are in Files, not in the folder of the app. When something goes wrong the version you had comes back.
- **Not found**: give the folder with `occ`, `… | sudo bash -s -- /path/to/nextcloud`, or the container, `… | sudo bash -s -- --container <name>`.
- **Remove**: `occ app:remove buildplans`; `Buildplans/buildplans.json` stays in Files.
- **By hand**: unpack [buildplans.tar.gz](https://github.com/bvweerd/Buildplans/releases/download/nextcloud/buildplans.tar.gz) in the folder for apps
  (`apps` or `custom_apps`) as the user of the web server, and `occ app:enable buildplans`.
- Where you cannot run commands on the server (hosted Nextcloud, the snap) this does not work.

CI puts the package there after every change on main, once all tests are green (the release *nextcloud*). `npm run nextcloud` makes the same one
in `tools/out/nextcloud/`; `site/nextcloud.sh --package <file>` installs that.

Projects of the public site come along with *Save a copy* there and *Open a copy* in the app (both under *Projects*).

## How it works

- **One file** for everything, not one for each project: a project is a name and a few sizes, and the stock belongs to all of them. In Files you see
  its older versions and the trash, and it is in the normal backup. Leave it in its place: when it is gone, the app makes a new one from what the browser has.
- **Two devices**: what each of them did is joined. Changes to different projects, and bookings of the stock, simply come together. When both
  changed the sizes of the same project, both versions stay, the second as *name (2)*. A deletion goes along, unless the project was changed
  somewhere else in the meantime. A write names the version it replaces (`If-Match`); when the file has changed, it is read and joined again.
- Every half minute, and when you come back to the page, it looks for news. An open project follows when nothing was changed here.
- **Without a network** work goes on in the browser and is saved later. Logging out of Nextcloud empties the browser's storage, so wait for *Saved* first.
- A session that ended: the page says so, everything stays in the browser, and after logging in again (also in another tab) it goes on.
- When you close the page within a few seconds of a change, the last bit still goes out. Only with a large file (more than 64 kB) the browser asks
  first, as long as it is not saved.
- Several people in one browser each have their own storage. Ticks on the checklist stay on the device, unless the list is in Tasks.
- A file that is damaged, or saved by a newer version, is never written over.
- **Copy link** makes a link to the public site that holds the whole design, so the other needs no account.

## The shopping list in Tasks

*Shopping & costs* → *List in Tasks*, for each project; off until you send it. You choose once: a new list *Buildplans*, or one you have.

- **What is on it**: what still has to be bought, one line for each thing, in the order timber, sheets, hardware, finish: “4 × 45 × 95, 3.6 m”. What
  is in your stock is left out. The project is the category; the kind of wood and an estimate of the price are in the description.
- **It follows the design** as long as that project is open somewhere. What you add to a task yourself (a date, a reminder, a category) stays.
- **A tick goes both ways**: ticked off on a phone is bought here, the next time the project is open. When more is needed afterwards, the line opens again.
- **Into the stock** only when you say so: the page offers what was ticked. Do it once: here, or with the receipt. What was put in the stock before for
  this project, and recent receipts, are shown beside it. On two devices the same line counts once.
- After *I made this design* the tasks stay as they are. *Make it once more* opens the list again, less what is in the stock.
- *Take it out of my tasks* removes what the app put there, and nothing else. When the project is deleted, its open tasks go too.
- It uses CalDAV, so the app Tasks is not needed to use it on a phone (for example through DAVx⁵). To see the list in Nextcloud on the web, install *Tasks* there.

## The receipt scanner

It works as on the public site: the photo stays on the device, and the program that reads it comes from the app itself. The camera is opened by a
file field, so no permission is needed. Mind two things when the web server is set up by hand: it has to hand out `.wasm` files of apps
(Nextcloud's own `.htaccess` and nginx example do), and when it adds a Content-Security-Policy to *every* file, `worker.min.js` needs
`script-src 'self' 'wasm-unsafe-eval'` in it. Nextcloud itself adds none to such files.

## Without the app: a file in a folder that is synchronised

On the public site, in Chrome or Edge on a computer: *Projects* → *Keep them in a new file* (or *Use a file that is there*), in a folder that the
Nextcloud client synchronises. The page keeps that file up to date in the same way, and asks once in a while if it may go on. When two computers save
at the same moment, the client puts a second file with *conflicted copy* in its name beside it: open that with *Open a copy*, and both are joined.
In other browsers and on a phone: *Save a copy* and *Open a copy* by hand.

## Inside

`tools/nextcloud.mjs` puts `nextcloud/` (a page, a frame and the files that web servers do not hand out; no tables) and the site together: the same
code, no fork. The configurator runs in a frame, for its styles; `app/host.js` knows where it runs, and `app/sync/` keeps the file: `merge.js` joins,
`sync.js` decides when, `nextcloud.js` talks to WebDAV with the session of the page around it, `diskFile.js` is the file on a computer. `app/tasks/` is the
shopping list: `shopping.js` makes the lines, `ical.js` compares them with the tasks, `lists.js` talks to CalDAV. The folder
`web/` has the version in its name, because browsers keep the files of apps for months.

For a new Nextcloud: raise `max-version` in `nextcloud/appinfo/info.xml` and `VERSION` in `tools/nextcloud-server.sh`, and run `npm run nextcloudtest`.
That installs a real Nextcloud in `tools/out/nextcloud-server` and tries saving, two devices, two people, working without a network, a session
that ends, and the shopping list in the tasks. CI does the same.

**App store**: not now. It asks for an app id of its own, a certificate (a request in `nextcloud/app-certificate-requests`), a package signed with
`occ integrity:sign-app`, and an open licence (AGPL-3.0-or-later or compatible). This repository is *all rights reserved*, so that is for its owner to decide.
