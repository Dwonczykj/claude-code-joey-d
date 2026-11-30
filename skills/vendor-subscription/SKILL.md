---
name: vendor-subscription
description: Set up a paid subscription to a new vendor or tool (e.g. Asana, Figma, a test account for an integration) through Fyxer finance and Ramp. Use when someone says "I need to buy X", "set up a subscription for X", "my free trial ran out", "get me a licence for X", or "/vendor-subscription".
---

# Vendor subscription

Fyxer pays for tools with a **Ramp vendor card**: one card per tool, set up by finance (currently Harjyot Singh). Finance needs a proper tax invoice for every charge so it can reclaim VAT, and needs to know when to cancel so no tool outlives its use.

## 1. Collect the request

Ask the requester for anything they have not already given. Do not guess amounts or dates.

| Field | Example |
| --- | --- |
| Vendor | Asana |
| **Tier to subscribe to** | Starter |
| Seats | 1 |
| Billing period | Monthly (prefer monthly for anything under a year, so cancelling costs nothing) |
| Why we need it | Build and test the Asana integration |
| **How long we need it** | 3 months, or until 2027-03-01, or "ongoing, review on 2027-06-01" |
| Who owns it | the requester |

"How long" is required. If the requester says "ongoing", ask for a review date (default: 6 months out) so finance has a date to check it is still used. Turn any duration into a calendar date.

### Look up the tier and price in the browser (if allowed)

Offer once: "I can look up <vendor>'s tiers and prices in the browser for you. OK?" On a yes, open the vendor's public pricing page in the built-in browser (search "<vendor> pricing" if you don't know the URL) and read it with page text. List the tiers that fit the need, say whether each has what is needed (e.g. API access, custom fields), and recommend the cheapest that fits. The requester picks the tier.

Only read public pages. Never sign in, start a trial, enter card or company details, or check out; the requester does that with the Ramp card. If the page needs a login, is blocked, or the requester says no, ask them for the tier and price instead.

### Pricing check (always, before drafting)

Work out one figure: what the card will be charged each billing period. Then check it:

1. **Right billing period.** Many pages show "£X per user per month, billed annually" in large type and the monthly-billed price in small type. If billing monthly, use the monthly-billed price. Never put both prices in the request.
2. **Times seats.** Price per seat x seats.
3. **Plus VAT if excluded.** If the page or checkout says prices exclude VAT, add 20% (UK) and say so, e.g. "£11.59 + VAT = £13.91".
4. **Promo prices.** If the price is a discount (e.g. "new customers only", "first year"), say so and give the price it renews at.
5. **Confirm with the requester.** Show the sum in one line and ask them to check it against the checkout page before sending. If they have already seen checkout, their number wins.

## 2. Send the request to finance

Draft this message for the requester to post in the finance thread or DM finance. Only send it on their behalf if they say so.

> Hi Harjyot, could you set up a Ramp vendor card for **<vendor>**?
> • Tier: <tier>, <seats> seat(s), billed <monthly/annually>
> • Why: <reason>
> • Card charge: <currency> <amount> per <month/year> (<incl./excl.> VAT)
> • **Cancel on: <YYYY-MM-DD>** (or: review on <YYYY-MM-DD>, ongoing)
> • Owner: <name>
> Please close the card and cancel the plan on that date unless I ask to extend before then.

## 3. Once the card arrives: set up the account

Walk the requester through these, checking each off:

1. Pay with the Ramp vendor card only. Never a personal card or an old general card.
2. Connect Gmail in Ramp (once per person) so invoices are pulled in on their own.
3. Put Fyxer's billing details on the vendor account (checkout page, or billing / business info in the tool's settings):
   - Company name: Fyxer AI Limited
   - VAT number: GB454457378
   - Address: Chancery House, 53-64 Chancery Lane, London, United Kingdom
4. If the tool does not email invoices to the requester, add `ap@fyxer.com` as a billing contact. A card receipt is not a tax invoice.
5. If the plan auto-renews past the cancel date, turn auto-renew off now where the tool allows it.

If any step can't be done, tell the requester to ping finance.

## 4. Extending or cancelling early

To keep a tool past its cancel date, the owner messages finance with the new date before the old one. To stop sooner, the owner cancels the plan and tells finance to close the card.
