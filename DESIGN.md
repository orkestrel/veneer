# Veneer workbench

Veneer is a developer workbench for trying working Bootstrap compositions and inspecting the complete component and utility reference. The Board is the arrival task. Settings and Records demonstrate editing and comparison without implying a server or an account.

## Visual direction

Use restrained Bootstrap blue, adaptive neutral surfaces, system sans for interface text and the Bootstrap monospace stack for code. Preserve Bootstrap's component geometry, visible focus, and light/dark contracts. The signature is a compact workbench frame with a searchable reference rail and working examples before the specimen inventory.

Use body text at the Bootstrap default, small text for secondary labels, h2 for group titles, and h3 for example titles. Use the Bootstrap spacing scale: gap-2 within controls, gap-3 within groups, and py-4 between tasks. Panels use Bootstrap border-radius and body/tertiary surfaces. Primary actions use btn-primary; secondary actions use btn-outline-secondary with the emphasis foreground extension for dark contrast. Avoid decorative imagery and additional motion.

## Runtime ownership

The built Bootstrap sheet owns --bs-* color, type, border, radius, and component tokens. The built Veneer styles sheet owns interaction state paint. app/browser/styles.css owns only workbench gaps: minimum-inline-size, bounded sidebar/form geometry, empty drag target height, navigation current-location treatment, and global scrollbar appearance. It aliases colors to the existing adaptive Bootstrap tokens rather than defining another palette.

Showcase's ResizeObserver produces --workbench-header on the root from the rendered header height; the stylesheet consumes it for anchor clearance and wide-sidebar height. Bootstrap component engines retain their existing runtime positioning and compensation styles. No authored markup carries inline paint.

## Responsive contract

At 320 and 390 CSS px the navigation is a real modal Offcanvas drawer, Board columns stack, form fields form one reading column, and Records retains a named horizontal comparison scroller. Search, filters, page controls, and bulk actions remain outside the scroller. The page uses ordinary document scrolling.

At Bootstrap lg (992 px), the same navigation becomes a persistent sidebar. Opening the drawer and crossing lg must release its backdrop, focus trap, and body lock. Board columns expand at xl (1200 px), when the remaining main region can fit readable cards. Forms stay bounded independently of the wide comparison table. Long names wrap; native controls and action labels retain their font size.

Visual acceptance requires captured light/dark, 1280/390 states plus focused 320 and lg-boundary readings. Source inspection alone does not establish acceptance.

Settings uses an eight-column form and four-column device explanation from lg, paired fields from md, and stacked actions below sm. Its adaptive tertiary aside explains local storage and receipt behavior. Native digest popup geometry remains platform-owned.
