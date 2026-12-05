# Verdant Villa: setup guide

This guide walks you through every account and setting your website needs, one step at a time. You don't need any technical knowledge. Do the steps in order and tick them off as you go.

> **Golden rule:** passwords and API keys (long secret codes) are only ever typed into **Render's "Environment" settings**.
> Never paste them into a chat, an email, or a file in the code.

---

## Step 1: What you'll need

| Item | What it's for | Cost |
|---|---|---|
| A **GitHub** account | Where the website's code is kept (the `Verdant` repository) | Free |
| A **Cloudinary** account | Stores your photos and videos and makes them load fast | Free plan is plenty |
| A **Resend** account | Sends you an email for every enquiry | Free (up to 3,000 emails a month) |
| **CallMeBot** | Sends you a WhatsApp message for every enquiry | Free |
| A **Render** account (with a card) | Runs the website and its database | About $13 a month (Starter website $7 + Basic database about $6) |
| A **domain name** | Your web address, e.g. `verdantvilla.in` | About ₹800–1,500 a year |

Set aside about **1–2 hours** for everything.

---

## Step 2: GitHub (where the code lives)

The code is in the GitHub repository **`shreynigam63/Verdant`**. Render reads the code from there.

1. Make sure you can sign in to the GitHub account that owns this repository, or ask its owner to do Step 6 with you.
2. The finished Phase 1 code is merged into the **`main`** branch. Render publishes whatever is on `main`.

---

## Step 3: Cloudinary (photo and video storage)

1. Go to **cloudinary.com** and click **Sign up for free**. Sign up with your email or Google account.
2. If it asks what you'll use it for, choose anything (e.g. "Website images").
3. Once you're in, open **Settings** (the gear icon, bottom-left) → **API Keys**. On some screens it's on the **Dashboard** home page instead.
4. Copy these three values and keep them somewhere safe for Step 6:
   - **Cloud name** (e.g. `dxyz123ab`) → this becomes `CLOUDINARY_CLOUD_NAME`
   - **API Key** (a long number) → `CLOUDINARY_API_KEY`
   - **API Secret** (click the eye icon to show it) → `CLOUDINARY_API_SECRET`

**Your villa photos load automatically.** Your photos are already built into the website. The first time the site starts with these three Cloudinary values in place, it copies them into your Cloudinary account and fills the Gallery (with categories and descriptions). This happens within a few minutes. You can then edit, reorder or delete them in the dashboard. Deleted photos never come back.

**Free plan limits:**
- Each **photo can be up to 10 MB**. The dashboard shrinks bigger photos for you automatically.
- Each **video can be up to 100 MB**. For longer videos, compress them first, for example with the free app *HandBrake* or by exporting at 1080p from your phone. Or upload them to YouTube and paste the link instead.

---

## Step 4: Resend (email alerts)

1. Go to **resend.com** and sign up **using `aksharakhare.career@gmail.com`**. This matters: until you verify your own domain (optional, see below), Resend only lets the website email the address you signed up with.
2. Confirm your email address when Resend sends you a link.
3. In Resend, open **API Keys** → **Create API Key**.
   - **Name:** `Verdant website`
   - **Permission:** *Sending access*
4. Copy the key. It starts with `re_` and is only shown once. This becomes `RESEND_API_KEY`.
5. **A note for later (nothing to click in Resend).** Save your `re_…` key and the email `aksharakhare.career@gmail.com` somewhere safe, such as your phone's notes app. In Step 6, Render shows a list of empty boxes, one for each setting:
   - **`RESEND_API_KEY`**: paste your `re_…` key.
   - **`NOTIFY_EMAIL_TO`**: type `aksharakhare.career@gmail.com`. This is the inbox where enquiry alerts arrive. It must be the same email you signed up to Resend with, or the alerts won't be sent.
   - **`EMAIL_FROM`**: you won't see a box for this, and that's correct. It's the sender name on the alert emails, already set to `Verdant Villa <onboarding@resend.dev>`, so there's nothing to type.

**Optional, after you buy your domain:** in Resend, open **Domains** → **Add Domain** and follow the steps (you add a few DNS records at your domain provider). Then change `EMAIL_FROM` in Render to something like `Verdant Villa <alerts@verdantvilla.in>`, and you can send to any address.

> Check your **Spam** folder for the first alert. If it's there, mark it as *Not spam*.

---

## Step 5: CallMeBot (WhatsApp alerts)

CallMeBot is a free service that sends a WhatsApp message to **your own number**.

- **Good to know:** it's unofficial and free, so a message can occasionally be delayed. That's why every enquiry is **also emailed to you and always saved in your dashboard**.
- **Upgrade later:** you can switch to Meta's official WhatsApp API whenever you like.

1. On your phone, open the CallMeBot WhatsApp page: **callmebot.com → "Free WhatsApp API"** (search "CallMeBot WhatsApp API" if you can't find it).
2. Follow the instructions there. In short:
   1. Save CallMeBot's phone number (shown on that page) in your contacts.
   2. From **your WhatsApp (9967984948)**, send it the exact activation message the page tells you to send (something like *"I allow callmebot to send me messages"*).
3. Within a couple of minutes you'll get a WhatsApp reply with your **API key** (a number like `1234567`).
4. For Step 6:
   - `CALLMEBOT_PHONE` = `+919967984948`
   - `CALLMEBOT_API_KEY` = the number you received

If no reply arrives within a few minutes, wait an hour and send the activation message again. The page sometimes changes its number, so always copy the number shown there.

---

## Step 6: Render (put the website online)

1. Go to **render.com** and sign up. Choose **Sign up with GitHub** and use the account from Step 2.
2. Add a payment card: **Account settings → Billing**.
3. Click **New +** → **Blueprint**.
4. Connect GitHub if asked, and choose the **`Verdant`** repository (branch **`main`**).
5. Render reads the `render.yaml` file and shows what it will create:
   - **verdant-db**: the database
   - **verdant-villa**: the website
6. Render asks you to fill in these values. Paste them in carefully:

   | Setting | What to type |
   |---|---|
   | `SITE_URL` | For now: `https://verdant-villa.onrender.com` (you'll change it after Step 7) |
   | `ADMIN_EMAIL` | The email you'll log in to the dashboard with |
   | `ADMIN_PASSWORD` | A **long** password (12+ characters, e.g. three random words and a number). Don't reuse another password. |
   | `CLOUDINARY_CLOUD_NAME` | From Step 3 |
   | `CLOUDINARY_API_KEY` | From Step 3 |
   | `CLOUDINARY_API_SECRET` | From Step 3 |
   | `RESEND_API_KEY` | From Step 4 |
   | `NOTIFY_EMAIL_TO` | `aksharakhare.career@gmail.com` |
   | `CALLMEBOT_PHONE` | `+919967984948` |
   | `CALLMEBOT_API_KEY` | From Step 5 |

7. Click **Apply** (or **Create**). The first setup takes about **5–10 minutes**. You can watch the progress in the **Logs** tab.
8. When the website shows **Live**, open its address (shown at the top of the service page, ending in `.onrender.com`).
   - If the name `verdant-villa` was taken, Render adds some letters to it.
   - In that case, update `SITE_URL` to match: **verdant-villa → Environment → edit → Save changes**.
9. Go to **your-address/admin** and log in with your `ADMIN_EMAIL` and `ADMIN_PASSWORD`. 🎉

> Render created two things you never need to type: `DATABASE_URL` (links the website to the database) and `SESSION_SECRET` (keeps your login secure).

---

## Step 7: Your own domain name

1. Buy a domain from a registrar such as **GoDaddy, Hostinger, Namecheap or BigRock**. Good choices: `verdantvilla.in`, `verdantvilla.com` or `verdantvillakarjat.com`.
   - You don't need their hosting, email or website-builder add-ons.
2. In Render, open **verdant-villa → Settings → Custom Domains → Add Custom Domain**.
   - Add `verdantvilla.in`.
   - Also add `www.verdantvilla.in`.
3. Render shows you exactly which **DNS records** to create. Usually that's:
   - a **CNAME** record for `www` pointing to your `.onrender.com` address
   - an **A** record (or ALIAS) for the main domain.
4. Log in to your domain registrar, open **DNS settings / Manage DNS**, and add those records exactly as Render shows them. Delete any old "parked" A records for `@` if Render asks you to.
5. Back in Render, click **Verify**. Changes can take from a few minutes to a few hours. Render adds the padlock (HTTPS) for free.
6. Update `SITE_URL` in **Environment** to `https://verdantvilla.in` (no slash at the end) and save. The site redeploys automatically.
   - If you've connected Airbnb, copy the new calendar link from dashboard → **Calendar** and replace the old one in Airbnb.
7. Put the new address in your **Instagram bio** and on your **Google Business Profile**.

---

## Step 8: First things to do in your dashboard

1. **Overview:** check that every item in the *Setup checklist* has a green tick. Then click **Send me a test alert**. You should get a WhatsApp message and an email within a minute.
2. **Photos & videos:** your villa photos are already here (loaded automatically in Step 3). Check they look right, then:
   - **Upload more photos:** choose a category (Rooms, Pool, Glass Room, Garden, Views), then drag your photos in. You can pick many at once.
   - For each photo, type a short **description** (e.g. "Infinity pool facing the mountains at sunset"). This helps Google and visually-impaired visitors.
   - Tap **★ Use as hero** on your single best photo (or a short video). It fills the whole Home page. The infinity pool with the hills behind it is a great choice.
   - Drag the **⠿** handle to change the order.
   - **Videos tab:** upload a video, or paste a YouTube / Instagram Reel link.
3. **Site settings:** check the text. In particular:
   - fill in **check-in/check-out times** and **house rules** (they're hidden until you do)
   - make sure the amenities list is complete.
4. **Enquiries:** every message from the website appears here, with buttons to WhatsApp, call or email the guest back. Mark each one *Replied* or *Archived* to keep the list tidy.

### Prices, bookings and the Airbnb calendar

**1. Set your prices** (dashboard → **Prices**):
- **Standard prices:** fill in these, then tap **Save prices**:
  - **Weekday night**: Sunday to Thursday nights.
  - **Weekend night**: Friday and Saturday nights.
  - **Minimum stay**.
  - **Guests included in the price**, plus the **extra guest charge** for each guest above that, per night.
  - **Cleaning fee**: once per stay.
  - **Security deposit**: refundable. Guests see it separately, and it isn't added to the total.

  Your **Availability & Prices** page appears on the website as soon as both night prices are saved. The *Book your stay* buttons then lead there.
- **Seasons** (optional): a date range with its own weekday and weekend prices, e.g. *Monsoon* or *Diwali week*. Seasons can't overlap.
- **Special dates** (optional): a price for particular nights, e.g. New Year's Eve. Fill in *Until night* to give several nights the same price at once.
- **Which price wins:** special date → season → standard price.
- **Check before you rely on it:**
  - When you change any price, a **Preview: what changes if you save** box appears under the form. It shows the next 60 nights, with old prices crossed out next to the new ones. Nothing changes on the website until you press Save.
  - Use **Price preview** to see every night's price. Use **Test a stay** to see exactly what a guest would pay.

**2. Connect Airbnb** (dashboard → **Calendar**, bottom of the page). Do both parts once:
- **Airbnb → your website:**
  1. On a computer, open **airbnb.co.in**, then **Calendar**, then choose Verdant Villa.
  2. Open **Availability → Connect calendars** (sometimes called *Sync calendars*), then **Connect to another website**.
  3. Copy the **Airbnb calendar link** shown there.
  4. Paste it into **Airbnb → your website** in the dashboard and tap **Save & sync**. Your Airbnb bookings appear on the calendar in brown.
- **Your website → Airbnb:**
  1. In the dashboard, tap **Copy link** under **Your website → Airbnb**.
  2. In Airbnb, on the same *Connect to another website* screen, paste it into the calendar address box.
  3. Name it `Verdant website` and save.

  Airbnb then blocks the dates you book or block on your website.

**Good to know:**
- **How often each side updates:**
  - Airbnb re-reads your website's calendar only **every few hours**. A guest could book the same dates on Airbnb in that gap, so the calendar warns you about any **double booking** in red.
  - Your website re-checks Airbnb by itself whenever someone opens the Availability page, sends a booking request, or you open the Calendar. You can also tap **Sync now**.
- **If you change your web address** (Step 7), the *Your website → Airbnb* link changes too. Copy it again and replace the old one in Airbnb.

**3. Day to day:**
- **Booking requests:** guests pick dates on the Availability page, see the price and send a request. **No payment is taken online.**
  - You get a WhatsApp message and an email, and the request appears under **Booking requests**.
  - Call or WhatsApp the guest, agree payment, then tap **Confirm booking**. The dates are blocked on your website at once, and on Airbnb at its next check.
  - **Decline** keeps a record without blocking anything.
  - **Cancel booking** frees the dates again.
- **Bookings you take by phone or WhatsApp:** on the **Calendar**, tap the check-in day and then the check-out day. Choose *A booking* or *Blocked*, and tap **Save dates**.
- **Bookings made on Airbnb:** they appear automatically. To change one, change it on Airbnb.

### Offers, promo codes and automatic discounts

Everything is in dashboard → **Offers & discounts**. Offers appear only after your standard prices are set.

**The golden rule:** if a stay qualifies for more than one discount or offer, the guest gets **only the biggest one**. Discounts come off the nightly price only. The cleaning fee, extra guest charge and deposit stay the same.

**1. Offers** (top of the page). Fill in the form and tap **Add offer**:
- **Offer name**: guests see this, e.g. *Monsoon Escape*.
- **Discount**:
  - **% off the nightly price**, e.g. 15%.
  - Or **₹ off the whole stay**, e.g. ₹2,000 off however many nights.
- **On the website from / until**: the offer appears on the first day and disappears by itself after the last day (Indian time). Guests must send their request by the last day.
- **For stays from / to** (optional): only nights between these dates get the discount. Leave empty for any dates.
- **Promo code** (optional):
  - **Empty**: the offer applies to everyone automatically.
  - **With a code**, e.g. `MONSOON15`: guests type the code on the Availability page. You can also share a link that fills the code in for them: `your-website/availability?code=MONSOON15`.
- **Show on the website**:
  - Ticked: the offer shows as a banner on the Home page and on a new **Offers** page.
  - Unticked: the code stays secret, for your Instagram followers or past guests.
- **Banner text and banner photo** (optional): pick any photo from your gallery.

Each offer shows whether it's *Live*, *Starts later*, *Ended* or *Paused*, and how many booking requests it brought in. Tap **Pause** to stop an offer straight away, and **Resume** to bring it back.

**2. Automatic discounts.** Tick a box to switch a discount on, then tap **Save discounts**:
- **Last-minute discount**: e.g. 10% off when check-in is within 3 days. Helps fill empty nights.
- **Long-stay discount**: e.g. 10% off stays of 4 nights or more.
- **High-demand price increase**: e.g. +10% on every free night of a month once fewer than 25% of that month's nights are still free.
- **Lowest price per night**: discounts never take a night below this. Leave 0 for no limit.

**3. Check before you save.** Each form shows a **Preview: what changes if you save** box. **Test a stay** at the bottom of the page lets you try any offer, including secret codes and offers that haven't started yet.

**What guests see:**
- The calendar shows offer prices with the old price crossed out.
- A *Have a promo code?* box.
- The price breakdown shows the discount and *You save ₹…*.
- The booking request in your dashboard shows the code used and the discount, and the WhatsApp alert includes it too.

---

## Step 9: Backups and how to restore

**What happens automatically:** your paid Render database is backed up continuously. Render can restore it to **any moment in the past few days**; how many days depends on your Render workspace plan. This is called *point-in-time recovery*.

Photos and videos are stored in Cloudinary, not in the database, so they're safe even if the database is restored.

**Extra safety (recommended once a month):**
1. In Render, open **verdant-db → Recovery** (sometimes called **Backups**).
2. Click **Create export**. When it's ready, **download** the file and save it to Google Drive.

**How to restore** (only needed if something went badly wrong, for example data was deleted by mistake):
1. Open **verdant-db → Recovery** in Render.
2. Choose **Point-in-time recovery**. Pick a date and time **just before** the problem happened, and confirm.
3. Render creates a **new database** with the data from that moment. Your current database is not touched.
4. Open the new database and copy its **Internal Database URL**.
5. Open **verdant-villa → Environment**, edit `DATABASE_URL`, paste the new URL, and click **Save changes**. The website restarts using the restored data.
6. Check the website and dashboard. Once you're happy, you can delete the old database in Render to stop paying for it.

**To restore from a downloaded export file:** this needs a technical helper. Give them the file and this sentence: *"Restore this Render Postgres export into a new Render Postgres database with `pg_restore`, then point the web service's DATABASE_URL at it."*

Render's buttons are sometimes renamed. If something looks different, their help page *"Postgres backups / recovery"* has the current steps.

---

## Step 10: Everyday changes

- **Change the dashboard password:**
  1. In Render, open **verdant-villa → Environment** and edit `ADMIN_PASSWORD`.
  2. Click **Save changes**. The site restarts in about a minute.
  3. Log in with the new password.
- **Change text, phone numbers or amenities:** use **Site settings** in the dashboard. No code needed.
- **Turn off WhatsApp alerts:** add a setting `WHATSAPP_PROVIDER` with the value `none` in Render's Environment tab.

---

## Step 11: Get ready for later phases (start these early)

Some approvals take time, so it's worth starting now.

### Google Business Profile API (for showing reviews, Phase 4)
Google asks businesses to **apply** for access. Approval can take **days to a few weeks**.
1. Go to **console.cloud.google.com** and sign in with the Google account that **owns** your Business Profile.
2. Create a project called `Verdant Villa Website`. Note the **Project number** (shown on the project's home page).
3. Search for **"Google Business Profile API access request"**. It's a form on Google's developer site, linked from the *Business Profile APIs → Prerequisites* page. Fill it in with:
   - your project number
   - the email of your Business Profile owner account
   - your website address.
4. Make sure your Business Profile is **verified** and lists your website. Google may reject applications for profiles that are new or unverified.
5. Google emails you when access is approved. In Phase 4 I'll add the remaining steps (creating the "OAuth" keys) here.

### Meta / Instagram (for showing your posts, Phase 4)
1. Your Instagram (@verdant_villa_13) is already a Professional account. ✅
2. Go to **developers.facebook.com** and click **Get started** to register as a developer with your Facebook login. It's free.
3. Make sure **two-step verification** is switched on for your Facebook account; Meta requires it.
4. The rest (creating the app and the `INSTAGRAM_APP_ID` / `INSTAGRAM_APP_SECRET` keys) will be added here in Phase 4.

---

## All settings at a glance

| Setting | Phase | Where it comes from | Required? |
|---|---|---|---|
| `DATABASE_URL` | 1 | Render (automatic) | Yes |
| `SESSION_SECRET` | 1 | Render (automatic) | Yes |
| `SITE_URL` | 1 | Your web address, e.g. `https://verdantvilla.in` | Yes |
| `ADMIN_EMAIL` | 1 | You choose | Yes |
| `ADMIN_PASSWORD` | 1 | You choose (12+ characters) | Yes |
| `CLOUDINARY_CLOUD_NAME` | 1 | Cloudinary → Settings → API Keys | Yes, for uploads |
| `CLOUDINARY_API_KEY` | 1 | Cloudinary | Yes, for uploads |
| `CLOUDINARY_API_SECRET` | 1 | Cloudinary | Yes, for uploads |
| `RESEND_API_KEY` | 1 | Resend → API Keys | For email alerts |
| `NOTIFY_EMAIL_TO` | 1 | Your email | For email alerts |
| `EMAIL_FROM` | 1 | `Verdant Villa <onboarding@resend.dev>` until your domain is verified in Resend | For email alerts |
| `CALLMEBOT_PHONE` | 1 | `+919967984948` | For WhatsApp alerts |
| `CALLMEBOT_API_KEY` | 1 | CallMeBot's WhatsApp reply | For WhatsApp alerts |
| `WHATSAPP_PROVIDER` | 1 | `callmebot` (default) or `none` | Optional |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | 4 | Google Cloud (steps added in Phase 4) | Later |
| `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET` | 4 | Meta for Developers (steps added in Phase 4) | Later |
| `META_PIXEL_ID`, `GA_MEASUREMENT_ID`, `GOOGLE_ADS_ID`, `GOOGLE_ADS_CONVERSION_LABEL` | 5 | Meta Events Manager / Google Analytics / Google Ads | Optional |

---

## Troubleshooting

| Problem | What to do |
|---|---|
| "Login isn't set up yet" | `ADMIN_EMAIL` or `ADMIN_PASSWORD` is missing in Render → Environment. |
| "Too many attempts" on login | Wait 15 minutes; this protects your dashboard from guessing. |
| Photo upload fails | Check the three `CLOUDINARY_*` settings for typos or extra spaces. Videos must be under 100 MB. |
| No WhatsApp alert | On the **Overview** page, click **Send me a test alert** and read the message it shows. Usually the CallMeBot API key is wrong, or the activation message needs sending again. |
| No email alert | Check your Spam folder. Make sure you signed up to Resend with the same email as `NOTIFY_EMAIL_TO`. |
| Site shows an error after a change in Render | Open **verdant-villa → Logs**: the newest red lines say what's wrong. Undo your last change, or send the error text to your developer. |
| Domain not working | DNS changes can take a few hours. In Render → Custom Domains, check that it says *Verified*. |
| No *Availability & Prices* page on the website | Fill in both **Weekday night** and **Weekend night** in dashboard → **Prices** and save. |
| "Last sync failed" for Airbnb | Copy the Airbnb calendar link again (Airbnb → Connect calendars), paste it, and tap **Save & sync**. |
| An offer isn't showing on the website | In **Offers & discounts**, check it says *Live* (not *Starts later*, *Ended* or *Paused*) and that **Show on the website** is ticked. Your standard prices must also be set. |
| A guest says their promo code doesn't work | Check the code's offer is *Live*. Codes only work between the offer's first and last day. |
| Airbnb isn't blocking dates booked on the website | Check that the *Your website → Airbnb* link is pasted into Airbnb. Airbnb can take a few hours to pick up changes. |
