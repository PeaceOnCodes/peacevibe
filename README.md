# BorrowBoard Premium
Campus lending for TECHX AI 2026 at TEKNOFEST Pakistan 4.0.

## Run offline
Open BorrowBoard-Premium.html in a modern browser. It contains the app, Inter, Lucide, product images and licenses. No installation or network is required. For the editable version open dist/index.html. For static hosting publish dist as the root, with no build command. An optional local preview uses `python -m http.server 8000 --directory dist` at http://localhost:8000.

## Try the lending loop
Use the top-right avatar to add or switch students. List an item, switch to a borrower, then open Explore Items and request it. Past dates are allowed. Switch back to approve in Requests. The owner confirms the return under My Stuff. A waitlist sends an availability notice to everyone waiting. Each new loan still needs approval.

Ctrl+K or Cmd+K opens search outside forms and dialogs. Use arrow keys and Enter. The palette button in the toolbar or a dialog opens Light, Dark, Gradient Orange, Professional Peace and Liquid Glass. Theme selection is saved locally. In the listing form choose Other, then type a category name up to 40 characters or reuse a suggestion. Custom categories on current listings appear in search, filters and analytics. The sidebar profile shows reliability based on completed loans. Analytics counts current listings once each, shows categories, ranks visible items by all recorded approvals and includes recent borrowing records. Dashboard reminders cover overdue loans and the next three days. Due today is current. An unreturned approved loan is overdue only after its local due date.

The glass surfaces use local SVG artwork and CSS backdrop blur. Wider screens in supporting browsers also use a displacement map along the header rim. Pointer reflections respect reduced motion. Reduced transparency or forced colors switch to solid surfaces where these preferences are supported.

## Data and limits
Six fictional students and sixteen items seed an empty board. Data stays in this browser under borrowboard.v1. Theme uses borrowboard.theme. Use the same address, profile and one tab for a demonstration. Direct file paths can have separate browser storage. Opening the standalone copy may therefore start a separate board. To continue an existing board, keep using its original URL. Storage restrictions can make the board session-only. Compressed photos still count toward the browser quota.

This is a selectable-identity demo. There is no secure login, shared server, atomic cross-device locking, email or push service. A stale-tab check guards ordinary sequential edits. For a connected campus deployment, move approval and authorization into database transactions.

## Source and verification
- dist/model.js owns persistence, users, requests, loans, waitlists and reliability.
- dist/app.js renders routes, forms and item actions. dist/workspace.js adds search, motion, analytics, deadlines, notifications and photo handling.
- dist/app.css contains the responsive themes. Inter and Lucide licenses accompany their local assets. The original sample product photography was AI-generated.
- Run `node test.cjs` with Node 22+ for lifecycle checks. On Windows with Edge at its standard Program Files (x86) location, `node browser-test.cjs` runs an isolated browser test. Pass BorrowBoard-Premium.html to check the standalone copy. Tests use temporary Edge profiles and save BB-review screenshots in the Windows temp directory.
- Run `python package.py` from this folder with Python 3.10+ to regenerate and verify both deliverables. This replaces both premium outputs. Edit the files under dist first.
