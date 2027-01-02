# Nextcloud

The configurator as an app in your own Nextcloud. Every project is a file, `Buildplans/<name>.buildplans.json`, and the stock is one,
`Buildplans/stock.json`; both are saved a few seconds after each change. Nothing goes to another site.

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
- **Remove**: `occ app:remove buildplans`; the folder `Buildplans` stays in Files.
- **By hand**: unpack [buildplans.tar.gz](https://github.com/bvweerd/Buildplans/releases/download/nextcloud/buildplans.tar.gz) in the folder for apps
  (`apps` or `custom_apps`) as the user of the web server, and `occ app:enable buildplans`.
- Where you cannot run commands on the server (hosted Nextcloud, the snap) this does not work.

CI puts the package there after every change on main, once all tests are green (the release *nextcloud*). `npm run nextcloud` makes the same one
in `dist/`; `site/nextcloud.sh --package <file>` installs that.

Projects of the public site come along with *Save as a file* there and *Open a file* in the app (both under *Projects*).

## How it works

- **A project is a file**: in Files you can share it, move it, rename it, see its older versions and find it in the trash. Where it is does not matter, its name has
  to end in `.buildplans.json`. The cloud in the head has the list of all of them, also those that others share with you; a click in Files opens one too.
- **Two devices**: the open project follows when nothing was changed here. When both changed it, the app asks; both versions stay, the second as a file of its
  own. A write names the version it replaces (`If-Match`), so nothing is written over.
- **The stock** belongs to all projects, so it is one file. What two devices booked simply comes together. Leave it in its place.
- **Deleting** a project puts its file in the trash of Files. When a file is deleted there, the project stays in the browsers that have it, and the app says so.
- Every half minute, and when you come back to the page, it looks for news.
- **Without a network** work goes on in the browser and is saved later. Logging out of Nextcloud empties the browser's storage, so wait for *Saved* first.
- A session that ended: the page says so, everything stays in the browser, and after logging in again (also in another tab) it goes on.
- When you close the page within a few seconds of a change, the browser asks first. What was not saved is still in this browser, and goes out the next time.
- **In the Nextcloud app of a phone** a project opens from the list of files, and + makes a new one. There the stock stays on the phone, and tasks are not available.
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
at the same moment, the client puts a second file with *conflicted copy* in its name beside it: open that with *Open a file*, and both are joined. Here projects and stock are in that one file.
In other browsers and on a phone: *Save as a file* and *Open a file* by hand.

## Inside

`tools/nextcloud.mjs` puts `nextcloud/` (a page, a frame and the files that web servers do not hand out; no tables) and the site together: the same
code, no fork. The configurator runs in a frame, for its styles; `app/common/host.js` knows where it runs, and `app/common/` keeps the projects ([shared.md](shared.md)) and `app/sync/` the stock: `merge.js` joins,
`sync.js` decides when, `nextcloud.js` talks to WebDAV with the session of the page around it, `diskFile.js` is the file on a computer. `app/tasks/` is the
shopping list: `shopping.js` makes the lines, `ical.js` compares them with the tasks, `lists.js` talks to CalDAV. The folder
`web/` has the version in its name, because browsers keep the files of apps for months.

For a new Nextcloud: raise `max-version` in `nextcloud/appinfo/info.xml` and `VERSION` in `tools/nextcloud-server.sh`, and run `npm run nextcloudtest`.
That installs a real Nextcloud in `tools/out/nextcloud-server` and tries saving, two devices, two people, working without a network, a session
that ends, and the shopping list in the tasks. CI does the same.

**App store**: not now. It asks for an app id of its own, a certificate (a request in `nextcloud/app-certificate-requests`), a package signed with
`occ integrity:sign-app`, and an open licence (AGPL-3.0-or-later or compatible). This repository is *all rights reserved*, so that is for its owner to decide.
