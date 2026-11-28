import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

const COOKIE_NAME = 'token';
const OAUTH_STATE_COOKIE = 'oauth_state';
const TOKEN_LIFETIME_SECONDS = 7 * 24 * 60 * 60;

export function cookieSettings() {
  const production = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: production,
    sameSite: 'lax',
    path: '/',
    maxAge: TOKEN_LIFETIME_SECONDS * 1000
  };
}

function stateCookieSettings() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 10 * 60 * 1000
  };
}

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be set and contain at least 32 characters.');
  }
  return secret;
}

export function startGithubLogin(req, res) {
  const clientId = process.env.GITHUB_CLIENT_ID;
  const callbackUrl = process.env.GITHUB_CALLBACK_URL;
    console.log('GitHub OAuth configuration:', {
    clientIdExists: Boolean(clientId),
    clientSecretExists: Boolean(process.env.GITHUB_CLIENT_SECRET),
    callbackUrlExists: Boolean(callbackUrl)
  });

  if (!clientId || !process.env.GITHUB_CLIENT_SECRET || !callbackUrl) {
    return res.status(503).send('GitHub OAuth is not configured. Add the GitHub settings to your .env file.');
  }

  const state = crypto.randomBytes(24).toString('hex');
  res.cookie(OAUTH_STATE_COOKIE, state, stateCookieSettings());

  const authorizeUrl = new URL('https://github.com/login/oauth/authorize');
  authorizeUrl.searchParams.set('client_id', clientId);
  authorizeUrl.searchParams.set('redirect_uri', callbackUrl);
  authorizeUrl.searchParams.set('scope', 'read:user');
  authorizeUrl.searchParams.set('state', state);

  return res.redirect(authorizeUrl.toString());
}

export async function finishGithubLogin(req, res) {
  const { code, state } = req.query;
  const savedState = req.cookies[OAUTH_STATE_COOKIE];
  res.clearCookie(OAUTH_STATE_COOKIE, { ...stateCookieSettings(), maxAge: undefined });

  if (!code || !state || !savedState || state !== savedState) {
    return res.redirect('/login?error=oauth_state');
  }

  const clientId = process.env.GITHUB_CLIENT_ID;
  const clientSecret = process.env.GITHUB_CLIENT_SECRET;
  const callbackUrl = process.env.GITHUB_CALLBACK_URL;

  if (!clientId || !clientSecret || !callbackUrl) {
    return res.redirect('/login?error=oauth_config');
  }

  try {
    const tokenResponse = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code: String(code),
        redirect_uri: callbackUrl
      })
    });

    if (!tokenResponse.ok) {
      throw new Error(`GitHub token exchange failed (${tokenResponse.status}).`);
    }

    const tokenData = await tokenResponse.json();
    if (!tokenData.access_token) {
      throw new Error(tokenData.error_description || 'GitHub did not return an access token.');
    }

    const userResponse = await fetch('https://api.github.com/user', {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'AI-Capsule-Assignment'
      }
    });

    if (!userResponse.ok) {
      throw new Error(`GitHub user request failed (${userResponse.status}).`);
    }

    const githubUser = await userResponse.json();
    if (githubUser.id === undefined || githubUser.id === null) {
      throw new Error('GitHub did not return a user ID.');
    }

    const applicationToken = jwt.sign(
      {
        sub: String(githubUser.id),
        login: githubUser.login,
        name: githubUser.name || githubUser.login,
        avatarUrl: githubUser.avatar_url
      },
      getJwtSecret(),
      {
        expiresIn: TOKEN_LIFETIME_SECONDS,
        issuer: 'ai-capsule'
      }
    );

    res.cookie(COOKIE_NAME, applicationToken, cookieSettings());
    const appBaseUrl = process.env.APP_BASE_URL || `${req.protocol}://${req.get('host')}`;
    return res.redirect(new URL('/dashboard', appBaseUrl).toString());
  } catch (error) {
    console.error('GitHub OAuth error:', error.message);
    return res.redirect('/login?error=oauth_failed');
  }
}

export function requireAuth(req, res, next) {
  const applicationToken = req.cookies[COOKIE_NAME];
  if (!applicationToken) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const payload = jwt.verify(applicationToken, getJwtSecret(), {
      issuer: 'ai-capsule'
    });

    if (!payload.sub) {
      return res.status(401).json({ error: 'Invalid authentication token.' });
    }

    req.user = {
      id: String(payload.sub),
      login: payload.login,
      name: payload.name,
      avatarUrl: payload.avatarUrl
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired authentication token.' });
  }
}

export function getCurrentUser(req, res) {
  return res.json({ user: req.user });
}

export function logout(req, res) {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/'
  });
  return res.json({ message: 'Signed out.' });
}
