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
- [ ] Paddle subscriptions for Pro ($19) and Premium ($39) — recommended; waiting on the owner to confirm Paddle before the account is created
- [ ] Limit AI reports, comparison and scenarios to Pro, and portfolio analytics to Premium (open to every signed-in user until then, owner's choice)
- [ ] Plan rules are written and tested in `src/lib/plans.ts` (Free saves 3 properties until the owner answers) but not switched on: enforce them in server functions once checkout exists, so nobody is locked out with no way to upgrade
- [ ] Subscription management in Account Settings

## Phase 2 checklist (owner's list, checked 16 Dec 2026)
- [x] AI reports: buy/pass assessment, risks, metric explanations, 10-year projection, saved, incomplete properties handled
- [x] Comparison: side by side, accurate figures, works on phone width
- [x] Portfolio: add/edit/remove owned properties, total value, cash flow, annual expenses, persists
- [x] Scenarios: rent, rate, vacancy, expenses, down payment; original unchanged; save as new property
- [x] General: links, no console errors, phone layout, loading and error messages, no exposed keys
- [ ] Sign in as a second account and confirm it sees none of the owner's data (owner declined the temporary test account; policies in the database are owner-only)
- [ ] Deleting a whole account is not built (properties and reports can be deleted) — owner to decide if wanted before launch
