# EstateIQ roadmap

## Stage 1 — MVP (done)
- Landing page, sign-up and login, dashboard, property analyzer, saved properties, basic account settings.

## Stage 2 — AI and advanced features
- [x] AI investment reports page
- [x] Property comparison page
- [x] Scenario analysis
- [x] Portfolio page for owned properties

## Stage 3 — Commercial launch
- [ ] Match hosted password length and character settings to signup rules (owner must set these in More → Users → Settings → Sign in methods → Email).
- [ ] Stripe subscriptions for Pro ($19) and Premium ($39)
- [ ] Limit AI reports, comparison and scenarios to Pro, and portfolio analytics to Premium (open to every signed-in user until then, owner's choice)
- [ ] Free and paid plan limits enforced on the server (needs the owner's numbers for "limited" analyses and saved properties)
- [ ] Subscription management in Account Settings

## Pre-publish checks (asked by owner)
- [ ] Main features work: calculator, saved properties, dashboard (AI reports are Stage 2, not built yet)
- [ ] Signed-out visitors and other users cannot reach someone's properties or account
- [ ] Database row-level security enabled and correct
- [ ] No private keys exposed in the browser
