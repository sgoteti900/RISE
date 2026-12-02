# RISE

I coded RISE, a women empowerment mentorship app that helps connect aspiring, young ambitious women with experienced mentors. 

## Deployment
### What stays in this folder

- App server: `server.py`
- Frontend: `*.html`, `styles.css`, `app.js`
- Database: `data/rise.db`

Nothing is using an external database right now.

### Run Locally

From this folder:

```bash
python3 server.py
```

Then open:

```text
http://localhost:8000
```

### How To Get A Public URL

`localhost` only works on your own computer. To let other people use the app, you need to deploy the whole folder to a host that can run Python.

The easiest option for this version of RISE is Render.

#### Fastest Render Setup

1. Put the `RISE` folder in a GitHub repository.
2. Go to [Render](https://render.com) and sign in.
3. Click `New +` then `Web Service`.
4. Connect your GitHub repo.
5. Choose the repo that contains RISE.
6. Set:
   - Runtime: `Python 3`
   - Start Command: `python3 server.py`
7. Click `Create Web Service`.
8. Render will build it and give you a public URL.

### Important Deployment Note

This app uses SQLite, which is fine for demos and small usage. If you redeploy or the host resets storage, the database file may not behave like a permanent production database.

For your demo, this setup is workable.

### Current Scope

- Accounts are stored in SQLite
- Passwords are hashed
- Sessions use cookies
- Profile updates save to the database
- Mentor saves and ratings save to the database

### Files No Longer Needed

Old static-only hosting files were removed because this app is no longer just HTML/CSS/JS:

- `netlify.toml`
- `vercel.json`
- `_redirects`
