# Project notes (updated 1 January 2027)

Read this before changing anything. Edit the existing code; don't rebuild it.

## What Gista is
A phone-friendly website gathering University of Ibadan campus news, linking to the original stories. No original reporting. The test: will students use it and come back?

## Hosting
Live at https://shre-wdx.github.io/Gista/ (GitHub Pages, `main` branch, root). A push updates it in a few minutes. Bump `CACHE` in `sw.js` when files change. https://gista1.netlify.app is an old copy; don't use it.

## Working with the owner
A beginner at coding. Use plain, short, step-by-step instructions, one step at a time, and say whether each is done on phone or laptop. Be direct about weak ideas.

## Design rules
- Three bottom buttons only: Home, Beats, Saved. Account icon at top right (bulb, then Google photo, changeable).
- Major stories get more space than normal ones. Outlet logo beside each story.
- Like, save and share icons on stories.
- Summaries are written by the owner. Don't copy article text.
- Multiple pages. Track usage only with a visible notice.

## Files
- `config.js`: all settings (sheet link, contacts, Clarity ID, Firebase, outlets). Never overwrite the owner's filled-in values.
- `app.js`: stories, search, pages. `account.js`: Google sign-in and sync. `stories.js`: sample stories. `sw.js`: offline support.
- `gista-stories.csv`: Google Sheet template (title, summary, source, date, link, image, category, level, group, keywords). `level` is top, major or normal. `source` must match an outlet name in `config.js`.

## Security
This repository is public. No secret keys, user data or private notes. The Firebase web config is safe here only with these Firestore rules:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}
```

## Status
| Step | Task | Status |
|---|---|---|
| 1 | Open the site on the laptop | Done (earlier version) |
| 2 | Put online | Done (GitHub Pages) |
| 3 | Add contact details | Done |
| 4 | Write summaries | Next |
| 5 | Connect Google Sheet | To do |
| 6 | Google login (Firebase) | To do |
| 7 | Clarity tracking | To do |
| 8 | Share, after confirming the name and asking outlets | To do |

## Next step
Contact details are in `config.js` and on the live site; the owner has not yet confirmed that the WhatsApp and Email buttons work. The owner asked about hiding them in a `.env` file: not possible on a static site. Offered a separate Gmail/spare number or a Google Form instead; no choice made yet. Then step 4: the owner writes the summaries.

## Known gaps
Seen working on the owner's phone and laptop. Not tested with Google login, a real sheet or Clarity. Law Press has no logo or website. Story levels and keywords are guesses.

## Later
- Automatic collection: UIMSA Press has an RSS feed (https://uimsapress.org/feed/); Indy Press likely needs scraping. A scheduled GitHub Action would write a stories file the site reads, so no redeploy is needed. Keep the owner's summaries.
- Search by meaning, then answers that cite the source.
