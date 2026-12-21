# BorrowBoard Premium verification

Windows, Node.js 26.15.1 and headless Microsoft Edge. Tests used fresh temporary profiles and local file URLs. The test runner uses browser DOM clicks, form submissions and synthetic keyboard and file events, plus direct model assertions for additional state checks.

## Participant guide, section 6
| Step | Observed result |
|---|---|
| 1 | Pass. Created Judge A, Judge B and Judge C. Judge A listed Test Calculator under Electronics. |
| 2 | Pass. Partial search calc matched under Electronics and hid the item under Books. |
| 3 | Pass. Judge B chose four days ahead and saw Request pending. |
| 4 | Pass. Judge A approved the request and the listing showed Lent out. |
| 5 | Pass. Judge C could join the waitlist and could not request it. Available now hid it. |
| 6 | Pass. Judge B saw it in My Stuff under Borrowed. |
| 7 | Pass. Quartz 625 was approved for yesterday and appeared under Overdue for both Judge A and Judge B. The future loan stayed out of this tab. |
| 8 | Pass. Judge A confirmed receipt. The calculator became available, left Judge B's active borrowed list and triggered an availability notice for Judge C. |
| 9 | Pass. Edited name survived reload. Deleted listing remained absent after a second reload. |
| 10 | Pass. Selected identity, user count, overdue loan, inventory counts and dark theme survived refresh. Read state and light preference were also checked after a later reload. |

## Additional checks
- Node lifecycle tests passed for duplicate requests, self-borrowing, competing approvals, owner restrictions, active deletion protection, due today, a late loan and repeated returns.
- Edge checked required fields, a 64-character name with special characters, unauthorized editing, cancellation, decline, competing pending requests and repeated approval. Inventory totals changed correctly through approval, return and deletion.
- Verified opening search with a synthetic Ctrl+K and selecting an item with Enter. Changing the theme in a listing dialog preserved the unfinished name.
- A generated PNG passed input upload, JPEG conversion, save, preview removal and a separate synthetic drop. The initial drop test reused a cleared file list. A new transfer object corrected the test.
- On-time reliability changed from 100% to 50% after one timely and one late return. The completed overdue reminder disappeared.
- Layout checks covered the eight workspace views and listing form at widths 320, 375, 390, 768, 1024, 1366, 1440 and 1920 CSS pixels, with viewport height 950. No page overflow or tested control overflow was detected. Drawer focus and background disabling were checked at narrow widths.
- Reviewed dashboard screenshots, dark analytics, the narrow listing dialog and marketplace. Corrected a sprite-edge artifact. An initial reduced-motion check found an in-flight transition. The revised app ends active animations when the preference changes.
- Final browser runs passed for dist/index.html and BorrowBoard-Premium.html. The runner reported no script exceptions or console errors.

## Toolbar and category revision
The updated Edge tests exercised all five appearance choices, changed themes inside a draft, and confirmed Liquid Glass persisted across reload. The custom category test rejected whitespace, saved a name containing special characters, checked filtering and analytics, edited the category, searched for it and confirmed persistence. Screenshots were reviewed at desktop and narrow sizes. Testing did not rate the subjective smoothness of animations.

The standalone Liquid Glass run passed at all eight widths. An initial fade check missed the closing transition. Waiting for the opening animation to finish before closing verified the 140 ms fade and immediate reopening.

## Scope
These were automated Edge checks. Physical phones, other browser engines, real OS drag gestures, screen readers, full storage quotas, simultaneous writes, remote deployment and a timed live presentation were outside the run. Use one tab for judging. The application keeps its board in browser storage.
