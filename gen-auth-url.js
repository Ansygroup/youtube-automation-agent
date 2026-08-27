#!/usr/bin/env node
// Generate the YouTube OAuth URL and write it to /tmp/ytauth_url.txt
// Run this once; the oauth-server.js (already running on :8080) will catch the callback.
const fs = require('fs');
const path = require('path');
const { google } = require('googleapis');

const creds = JSON.parse(fs.readFileSync(path.join(__dirname, 'config', 'credentials.json'), 'utf8'));
const oauth2Client = new google.auth.OAuth2(
  creds.youtube.client_id,
  creds.youtube.client_secret,
  creds.youtube.redirect_uris[0]
);

const scopes = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube',
  'https://www.googleapis.com/auth/youtube.readonly',
  'https://www.googleapis.com/auth/yt-analytics.readonly'
];

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: scopes,
  prompt: 'consent'
});

fs.writeFileSync('/tmp/ytauth_url.txt', authUrl);
console.log('Auth URL written to /tmp/ytauth_url.txt');
console.log(authUrl);
