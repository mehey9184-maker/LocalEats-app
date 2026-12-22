# LocalEats customer interaction design
Approved 22 December 2026. Polish, never replace the original product layout.

- **Identity:** preserve LocalEats orange and original marks. Use existing brand orange for focus and icons; darker action orange #C2410C with white text for readable primary controls. Green only communicates confirmed/ready state, amber indicates warnings, red indicates errors or destructive actions. Neutral slate for optional/contextual actions.
- **Type:** existing self-hosted Outfit display and Inter body fonts; use 600–700 weights, sentence case, short lines, and aligned tabular prices. No additional font downloads.
- **Spacing:** 16–24px panel insets, 8–16px meaningful gaps, 44px minimum touch actions, smaller-screen wrapping rather than overlapping. Primary and secondary actions visibly distinct, with comparable access to privacy choices.
- **Depth:** quiet 20px card corners, 28px modal corners where appropriate, one restrained two-layer neutral shadow. Respect both light and dark themes.
- **Motion:** brief 160–280ms tactile press and entrances, progress changes on actual checkout stages only, one-time success tick; no decorative perpetual motion added. Reduced-motion preferences suppress decorative animation. Never delay order submission, fake a state, or obscure a required action.
- **Scope:** cart and checkout, welcome, privacy/cookies, rating, pickup action cards and notifications. No merchant redesign, backend, payment, notification service, consent policy, fee, or order-state changes. Verify isolated visuals and regressions before any GitHub main or Vercel release.
