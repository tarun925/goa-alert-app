# Goa Live Alerts (prototype)

A sample app that shows live local alerts for Goa on a map, with a separate interface for each kind of user and a verification step for citizen reports.

**This is a prototype. Every alert, report and fact check in it is invented sample data. It is not an official service.**

## What it shows

The app opens on a start screen. Choose a user to open their app. Public users and field officers get a phone-style app, departments get desktop consoles, and the control room gets a dark wall console. The bar at the top returns to the start screen or switches user directly.

| Role | What the screen does |
| --- | --- |
| Tourist | A "how is it today" status card for the chosen area, an SOS button, alerts, and a hazard report form. No sign-in. |
| Resident | Alerts for saved places, incident reporting, tracking of own reports, and official fact checks. |
| Field officer | Reports assigned for on-site checking (confirm or reject) and open incidents to mark resolved. |
| Desk officer | Incoming citizen reports, confirmed reports ready to publish, a form to publish a new alert, and active alerts. |
| Department nodal officer | Approval of critical alerts and department figures. |
| Control room | Every alert and open report from all departments, escalation, and emergency broadcast. |
| Senior official | A read-only dashboard with no map and no controls. |

### Try the verification flow

1. As **Resident**, open **Report an incident** and send a report.
2. As **Desk officer**, pick the department the report went to and choose **Assign to field officer**.
3. As **Field officer**, choose **Confirm on site** (or **Reject as false**).
4. As **Desk officer**, choose a severity and **Publish alert**. A critical alert goes to the nodal officer first.
5. As **Department nodal officer**, **Approve and publish** the critical alert.
6. Back as **Resident**, the alert is on the map and **My reports** shows the progress.

Nothing a citizen reports is visible to the public until step 4 or 5.

## Run it

There is no build step and nothing to install.

- Open `index.html` in a browser, or
- serve the folder: `python3 -m http.server 8000`, then open `http://localhost:8000`.

An internet connection is needed for the map tiles, the Leaflet library and the fonts. Without map tiles the app draws a simplified outline of Goa instead.

## Put it on GitHub

```bash
git init
git add .
git commit -m "Goa Live Alerts prototype"
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/goa-live-alerts.git
git push -u origin main
```

To get a public demo link, turn on **GitHub Pages** in the repository settings (Settings, Pages, deploy from the `main` branch, root folder).

## Files

```
index.html        start screen and app frame
css/styles.css    layout and the look of each role
js/data.js        sample alerts, reports, areas, departments and templates
js/app.js         state, the seven role views, the map and the workflow actions
```

## What is simulated

- **No server.** All data lives in the browser and is saved in `localStorage`. **Reset demo** restores the sample data.
- **No sign-in.** The role menu stands in for real accounts and permissions.
- **No real feeds.** "Live" alerts arrive from a short built-in list.
- **No photos, phone verification or push notifications.**
- **SOS** shows emergency numbers instead of placing a call.

## Before real use

- A server and database, with real accounts and role-based permissions enforced on the server.
- Feeds or publishing access for each department.
- A production map provider. The public OpenStreetMap tile servers used here are for light use only.
- Phone verification for reporters, photo capture, and push notifications.
- A security audit, a privacy notice and accessibility testing.

## Credits

Map data © OpenStreetMap contributors. Map library: Leaflet.
