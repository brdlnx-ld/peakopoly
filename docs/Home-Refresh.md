# Home dashboard refresh

The shift card now leads with cash, net worth, current board position and a single dice action. Break and purchase controls retain their existing actions and validation. Incoming trades and invitations keep a visible attention link. Daily events remain visible; mandatory Advent/daily ordering is unchanged.

Arcade and trading are compact shortcuts. Heist, Family, repossessions, campaign details, Wanted, leaders, results and rules are grouped under More on the floor. Activity is collapsed to three recent entries, with a link to the full feed. An open disclosure stays open during a background rerender.

Screen navigation uses a 180ms fade/slide; dialogs and disclosures use 150ms transitions. No animation delay gates any action. Navigation does not animate on routine state refreshes. New effects honour reduced-motion preferences.

Validation: 198 existing automated checks plus six Home regressions pass. Read-only rendering against the current 14 account snapshots passed 476 screen checks. Visual phone/browser verification remains unverified because local Chromium is unavailable and its download was blocked. No backend or game-state changes.

Version: app 27, CSS 25, PWA cache 28. Test: node --test qa/home.test.mjs (works in root Pages repository and expanded source).