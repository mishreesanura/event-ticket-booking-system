# MongoDB Atlas setup (step by step)

These instructions configure persistent MongoDB Atlas storage for Eventora. Never send the database username, password, or full connection string in chat or commit them to Git.

## 1. Create your Atlas project and cluster

1. Open [MongoDB Atlas](https://cloud.mongodb.com/) and sign in or create an account.
2. Create a project named **Eventora**.
3. In the project, select **Build a Database**. Choose the free shared tier (M0) if Atlas offers it in your chosen region.
4. Pick a cloud provider and region near your backend and users. Keep the default cluster name or use `eventora-cluster`, then create the cluster. Atlas may take a few minutes to provision it.

## 2. Add a database user

1. In the project, open **Security → Database Access** and choose **Add New Database User**.
2. Use password authentication. Create a unique username and a strong password; store them in a password manager.
3. Grant **Read and write to any database** for this assessment. This lets the app create and update its collections and indexes. Avoid the broader Atlas admin role.
4. Save the user. This is a database user, separate from your Atlas website login.

## 3. Allow network access

1. Open **Security → Network Access → Add IP Address**.
2. For local development, choose **Add Current IP Address**. Add a separate entry for each developer machine that needs access.
3. Avoid `0.0.0.0/0` for routine use; it allows connection attempts from every IP. If your ISP changes your IP, update the allowlist.
4. For deployment, add the backend host's documented outbound IP address. If the hosting provider cannot provide stable outbound IPs, follow its private networking guidance rather than leaving a broad rule enabled.

## 4. Get and configure the connection URI

1. On the cluster page, choose **Connect → Drivers**, select Node.js, and copy the URI. It resembles `mongodb+srv://<username>:<password>@cluster0.example.mongodb.net/?retryWrites=true&w=majority`.
2. In the URI, replace the username/password placeholders with the database user credentials. URL-encode special characters in the password (or generate a password using letters and numbers to avoid encoding issues).
3. Add `/eventora` after the host name and before the `?` query string. The final shape is `mongodb+srv://USERNAME:PASSWORD@HOST/eventora?retryWrites=true&w=majority`.
4. In this repository, copy `backend/.env.example` to `backend/.env` and set `MONGODB_URI` to that full URI. Set `JWT_SECRET` to a fresh random value of at least 32 characters. Do not put either value in the frontend `.env` or source code.

PowerShell commands from the repository root:

```powershell
Copy-Item backend/.env.example backend/.env
notepad backend/.env
```

## 5. Install and check the connection

From the project root, install dependencies and start the backend:

```powershell
npm install
npm run dev -w backend
```

The server connects to MongoDB before opening port 5000. A successful startup prints `Eventora API listening on port 5000`. A failed connection usually means the URI credentials/database name are wrong or your current IP is missing from Network Access. Keep `.env` local; `.gitignore` excludes it.

## 6. Collections, seed data, and indexes

Collections are created when the application first writes documents. The application will add schema indexes when its models are initialized. In Atlas, open **Database → Browse Collections** and select the `eventora` database to inspect them. Load eight sample events using `npm run seed:events -w backend`; the command is safe to rerun and leaves existing records untouched. To provision an administrator, add `ADMIN_EMAIL` and `ADMIN_PASSWORD` to your local `backend/.env`, then run `npm run seed:admin -w backend`. The public registration endpoint always creates a normal user.

## 7. Deployment configuration

In your hosting platform's backend service settings, add `MONGODB_URI` and `JWT_SECRET` as encrypted secrets, then set `NODE_ENV=production`, `FRONTEND_URL` to the deployed frontend origin, and any other variables listed in `backend/.env.example`. Add the backend's outbound IP to Atlas Network Access. Never place the MongoDB URI in a `VITE_*` variable: frontend variables are exposed to browsers. Deploying the API requires valid Atlas network access and secret configuration before startup.
