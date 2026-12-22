# ANTAI

Get back to reality.

Static site served by GitHub Pages from the root of `main`. No build step: edit and push.

- `events.js` holds the ticket page link and the calendar. Start here.
- Everything not booked sits in `plans` with a target first and last day. Move it to `events` once it is booked.
- `assets/calendar.ics` is the feed people subscribe to. Keep it in step with `events.js`.
- After changing an image, `style.css` or a script, raise the `?v=` number in the HTML so browsers fetch the new file.
- Add `?from=flyer` (or any short name) to a link to see which one brings people in.
- Signups and visit totals are stored in the `antai` Neon project, tables `signups` and `visits`.
