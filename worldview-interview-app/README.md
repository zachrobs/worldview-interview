# Worldview Interview

A web app where Claude interviews a person out loud about their year and 18 topics, drafts an entry for each, and then writes a report of their strongest views, biggest shifts, and things to follow.

## Files
index.html is the app people see in the browser.
api/chat.js sends questions to Claude using your key.
api/check.js confirms a passcode works.
api/_auth.js holds the passcode check.
package.json is a required label file.

## Settings you add in Vercel
ANTHROPIC_API_KEY is your key from console.anthropic.com.
APP_PASSCODE is one passcode, or several separated by commas, for example maya-2026,dev-2026,sam-2026. Give each person their own so you can remove one later.
ANTHROPIC_MODEL is optional. Leave it out to use the default.

## Notes
Every interview is paid for by your Anthropic account. Watch your usage in the Anthropic console and set a spending limit there.
Nothing a visitor says is stored on your server. Their answers stay in their own browser.
People need Chrome or Edge on a computer for spoken answers. Typing works in any browser.
