# Sweety demo recording script (2 minutes 30 seconds)

Keep the browser at 100% zoom. Use a fresh test account and dummy readings. Spoken text appears in quotation marks; actions in brackets are the exact click order.

## 0:00–0:15 — Introduction

“Hi, I’m Bunty. Sweety is a blood glucose tracking app built with React, Vite, Tailwind, Express, Prisma, and PostgreSQL. It supports private accounts, validated readings, reports, and a monthly chart. It is for tracking only, not medical advice.”

## 0:15–0:30 — Register and log in

[Click **Create an account** → click **Name** and type `Demo Walkthrough` → click **Email** and type a fresh test email → click **Password** and type a private demo password → click **Create account** → wait for Dashboard.]

“Each account has its own data. I’m registering a fresh account and Sweety takes me directly to my dashboard.”

[Click **Logout** → click **Email** and enter the just-created email → click **Password** and enter the password → click **Log in**.]

## 0:30–1:05 — Add readings and show validation

[On Dashboard, click **Glucose value (mg/dl)** and type `100` → leave date today and slot Morning → click **Add reading**. Click **Glucose value (mg/dl)** and type `125` → choose **After breakfast** → click **Add reading**. Repeat with value `140` and **After lunch**, then value `130` and **After dinner**.]

“I’ve added one reading for each of the four daily slots.”

[On the quick-add form, leave value empty → click **Add reading**. Type `700` → click **Add reading**. Select the value field, press Ctrl+A, type `120.5` → click **Add reading**. Type `120` → click **Add reading** again without changing the date or slot. Change **Date** to `2999-01-01` → click **Add reading**.]

“The form shows errors for an empty value, a value above 600, a decimal, a duplicate slot, and a future date. The server independently enforces the same rules.”

## 1:05–1:30 — Edit and delete

[Click **Readings** in the top navigation → click **Edit** on the first row → change **Glucose value (mg/dl)** → click **Save changes** → click **Delete** on a different row → click **Delete** in the confirmation dialog.]

“Readings can be edited and removed, and the app asks for confirmation before deleting.”

## 1:30–2:05 — Reports and chart

[Click **Reports** → leave the date set to today → click **Daily** → click **Month-to-date** → wait for the chart to load → click **Previous month**.]

“Reports show the selected day's statistics, month-to-date totals, and the previous calendar month. The chart compares readings across the four slots and leaves missing days connected without inventing values.”

## 2:05–2:20 — Demo account and isolation

[Click **Logout** → click **Email**, type `demo@sweety.app` → click **Password**, type `Demo@1234` → click **Log in** → click **Readings**.]

“The demo account has seeded sample readings. A signed-in user can only access their own readings; another user's reading ID is not exposed.”

## 2:20–2:30 — Tests and history

[Switch to the terminal → show the completed `npm test` result for the client and server → run `git --no-pager log --oneline` and show recent assessment commits.]

“The backend and frontend test suites verify the API and validation flows. Thank you for reviewing Sweety.”
