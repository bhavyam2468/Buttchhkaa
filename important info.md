# Project Title

This project utilizes Google OAuth for user authentication, supporting both local development and Render deployment environments. This README provides essential configuration details for setting up Google OAuth.

## Google OAuth Setup

To enable Google OAuth for this project, you need to configure your OAuth client in the Google Cloud Console. This involves setting up Authorized JavaScript origins and Redirect URIs for both your local development environment and your production deployment on Render.

### Authorized JavaScript Origins

These are the URLs from which your application can make requests to the Google OAuth 2.0 API.

**For Local Development:**
Add the following URLs to your Authorized JavaScript origins. Localhost is exempt from the HTTPS requirement, so you can use `http://`.

*   `http://localhost:3000` (or your specific development port)
*   `http://localhost:5000`
*   `http://localhost:8080`
*   `http://127.0.0.1:3000`

**For Render Deployment:**
When deploying to Render, add your production URL. It is critical to use `https://` for your Render URL, as Google OAuth requires HTTPS for production domains.

*   `https://your-app-name.onrender.com` (replace with your actual Render URL)

### Redirect URIs

These are the paths to which the OAuth 2.0 server can redirect users after they have granted access to your application.

**Example Configuration:**

In your Google Cloud Console OAuth client settings, your Authorized JavaScript origins should look like this:

```
http://localhost:3000
http://localhost:5000
https://your-chatbot.onrender.com
```

And if you're using redirect URIs (for server-side OAuth flows), add:

```
http://localhost:3000/auth/callback
https://your-chatbot.onrender.com/auth/callback
```

### Using the Same Client ID

You can use the **same Client ID** for both local development and production environments. Google allows you to add multiple origins to a single OAuth client, eliminating the need for separate credentials for different environments.

**Example Client ID:**
`970585056592-ki6pg731avb9nbtj059bad0ruf1acf3p.apps.googleusercontent.com`

When testing locally, the OAuth flow will work with `http://localhost`, and when you deploy to Render, it will automatically work with your `https://` production URL as long as both are registered.
