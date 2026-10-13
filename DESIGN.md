# Veneer workbench

Veneer is a developer workbench for trying working Bootstrap compositions and inspecting the complete component and utility reference. Overview is the arrival, with the shared Board beneath its opening. Settings and Records demonstrate editing and comparison without implying a server or an account. Workspace demonstrates page-session text documents. Files demonstrates local file admission and resizable, collapsible panes.

## Visual direction

The Overview opening pairs “Bootstrap. Put to work.” display typography with a fixed Bootstrap primary surface and the actual Board beneath it. Focused examples use the full container width. The searchable reference rail belongs to reference destinations. Use adaptive neutral task surfaces, system sans for interface text, and the Bootstrap monospace stack for code. Preserve Bootstrap component geometry, visible focus, and light/dark contracts.

The opening uses display-2, fw-bold, and lh-1. Destination titles use the h2 scale, group titles h5, and card titles h6. Body text keeps the Bootstrap default, with one small layer for supporting text. Use gap-2 within controls, gap-3 within groups, and p-3/p-lg-4 around working stages. Panels use Bootstrap radius and body/tertiary surfaces. Primary task actions use btn-primary; secondary task actions use btn-outline-secondary with an emphasis foreground extension. The opening uses btn-light and btn-outline-light on its fixed primary surface. Avoid decorative imagery and additional motion.

## Runtime ownership

The built Bootstrap sheet owns --bs-* color, type, border, radius, and component tokens. The built Veneer styles sheet owns interaction state paint. app/browser/styles.css owns workbench geometry: minimum inline size, the 19rem drawer, 44rem form and reading bounds, empty drag target height, navigation current-location treatment, feedback reservation, and global scrollbar appearance. The quiet-button extension applies to task stages, example links, and navigation only. Reference specimen descendants receive no application control repaint. Application colors alias the existing adaptive Bootstrap tokens.

Showcase's ResizeObserver produces --workbench-header on the root from the rendered header height; the stylesheet consumes it for anchor clearance and wide-sidebar height. Bootstrap component engines retain their existing runtime positioning and compensation styles. No authored markup carries inline paint.

## Responsive contract

At 320 and 390 CSS px the navigation is a real modal Offcanvas drawer, Board columns stack, form fields form one reading column, and Records retains a named horizontal comparison scroller. Search, filters, page controls, and bulk actions remain outside the scroller. The page uses ordinary document scrolling.

From md, the primary header links appear, and Go to joins the banner row beside Contents; below md the Contents drawer is the route and the banner keeps one row. Suggestion lists open under their field and move above it when the room below is smaller. At Bootstrap lg (992 px), the same navigation becomes a persistent sidebar on reference destinations; examples retain the complete container and Board columns expand. Opening the drawer and crossing lg must release its backdrop, focus trap, and body lock. Forms stay bounded independently of the comparison table. Long names wrap; native controls and action labels retain their font size.

Visual acceptance requires captured light/dark, 1280/390 states, the One Half states in each of those variants, plus focused 320 and lg-boundary readings. Source inspection alone does not establish acceptance.

Settings uses Workspace and Updates groups, an eight-column form and four-column device explanation from lg, paired fields from md, and stacked actions below sm. A short local-device explanation precedes the form. Ordinary feedback reserves a line; email reserves room for the combined model and native messages so validation keeps the first Save click stable. Longer errors expand without clipping. Native digest popup geometry remains platform-owned.

Board uses labelled native checkboxes for selection within one stage, with a visible selection count and Clear selection. Move/Edit remain separate from joined Order and Stage arrow groups; First/Last compact the selected group at an edge. Complete accessible movement names include the card title. Disabled edges remain visible; column counts derive from accepted card arrays. Records shows the stable WK identity under each title, text-bearing status pills, and an always-present Undo control in a separate bulk strip.

Workspace uses a full-width task stage with row g-4, col-12 col-lg-4 document navigation, and col-12 col-lg-8 editing. Navigation precedes the editor below lg; actions stack below sm and wrap from sm. The page scrolls, document names wrap in a navigation region capped at 28rem, and the textarea spans its column without a fixed-height pane. Expand editor changes its 14 rows to 28; Reduce editor restores them. New and Rename use Bootstrap naming modals; Remove names the saved-text consequence and initially focuses Cancel. Selection, dirty recovery, and saved-text search remain visible beside the editing task.

The Files Contents link carries the visible hint Resizable and collapsible panes. Its heading, example link, and #files hash retain the Files name. Workspace has its own #workspace destination.

Files keeps the visible Add files input and local-only explanation before the pane controls. The file list and declared metadata share a bounded 28rem viewport, side by side from md and stacked below md. Only padded content children scroll; the page retains document scrolling. Resize, collapse/restore, and Reset files controls sit outside the collapsing list. Long filenames wrap within their pane. Bootstrap surfaces, borders, radius, typography, and action spacing match the existing task stages; Intake and Splitter operating paint comes from the library sheet. Resize buttons use aria-disabled and Bootstrap's disabled class to preserve their focus at a bound.
