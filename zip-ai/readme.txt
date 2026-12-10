=== ZIP AI – AI Website Builder & AI Agent ===
Contributors: brainstormforce
Tags: ai website builder, website builder, wordpress ai, ai agent, gutenberg
Requires at least: 6.4
Tested up to: 7.0
Requires PHP: 7.4
Stable tag: 0.0.26
License: GPLv2 or later
License URI: https://www.gnu.org/licenses/gpl-2.0.html
Donate link: https://www.paypal.me/BrainstormForce

WordPress AI website builder and AI agent for Astra and block themes. Build sites, pages, layouts, content and images by chatting inside WordPress.

== Description ==

ZIP AI is a **WordPress AI website builder and AI agent** that lets you create, edit, and manage block-based WordPress websites by chatting inside your dashboard.

Describe the website, page, section, or change you want, and ZIP AI can create layouts, copy, imagery, headers, footers, and pages using Gutenberg and Spectra blocks. The result remains editable in the WordPress Block Editor.

= Important: Theme Compatibility =

**ZIP AI currently supports Astra and WordPress Block / Full Site Editing (FSE) themes for its full website-building functionality.**

Astra is currently the only supported classic WordPress theme. Other classic themes such as Divi and traditional or custom classic themes are not currently supported for the full website-building workflow.

ZIP AI can build and edit websites using Astra or a compatible Block / FSE theme.

Please confirm that your site uses Astra or a supported Block / FSE theme before installing and connecting ZIP AI.

= Build WordPress Websites With AI =

Tell ZIP AI what you want to build in plain language. It can help turn your instructions into WordPress pages, sections, content, and visual elements.

Use ZIP AI to:

* Build pages and sections from prompts
* Generate layouts, headlines, copy, and calls to action
* Create supported headers, footers, and site templates
* Add relevant imagery
* Create home, about, service, landing, contact, and FAQ pages
* Refine generated pages through follow-up instructions
* Continue editing with native WordPress blocks

For example, ask ZIP AI to "build a homepage for my bakery," "add a services section," "rewrite this headline," or "create an FAQ section."

= AI Agent for WordPress =

ZIP AI also works as a conversational AI agent inside wp-admin. Describe what you want it to do, review the proposed action, and approve it before a supported change is applied.

For supported operations, ZIP AI uses WordPress tools including the REST API, WP-CLI, and the Abilities API.

= Edit WordPress With AI =

Select a supported block in the WordPress Block Editor and describe the change you want. ZIP AI can help rewrite copy, improve headlines, add sections, update content, refine layouts, and adapt content while preserving the surrounding page structure.

ZIP AI uses Gutenberg and Spectra blocks. It can also use WordPress Global Styles and Spectra design tokens so supported pages can follow your site's colors and typography.

= Site Awareness and Memory =

ZIP AI can use site context including posts, pages, options, metadata, and optional site scanning.

Per-site memory and "Your Instructions" let you provide preferences for later conversations. Stored memory can be reviewed and cleared.

= You're Always in Control =

ZIP AI shows you proposed supported actions and asks for confirmation before applying them. Failed operations are reported rather than marked as successful.

AI-generated content, edits, and command output can contain mistakes or unexpected results. Review each action before approving it.

= Account and SaaS Connection =

ZIP AI is a SaaS-connected plugin and requires a ZipWP account.

After you choose to connect, ZipWP returns a short-lived, single-use token that WordPress verifies server-to-server before storing an access token.

= Code Snippets =

ZIP AI includes a Code Snippets manager for PHP, CSS, JavaScript, and HTML. It is restricted to administrators with the `manage_options` capability, and new snippets are disabled by default.

PHP snippets execute on your site. Validation is not a security sandbox; only run code you trust.

Snippet code is stored on your own site and run via a PHP `include` of a plugin-managed file - the plugin never downloads executable code from a remote server to run it. When you test a snippet, it is validated in a separate, short-lived PHP process (PHP's `-l` lint with a time limit) so a syntax error cannot take your site down; this requires `exec()` on your host and is skipped when it is unavailable.

= Built by Brainstorm Force =

ZIP AI is built by Brainstorm Force, the team behind Astra, Spectra, Starter Templates, and other WordPress products.

== External services ==

This plugin connects to external services to provide its AI features. Data is only sent after you explicitly authenticate and start a conversation.

**1. ZIP AI credit server** - `https://credits.zipwp.com`
Used to: route chat messages, manage your account, track AI-usage credits, and run server-side agent logic.
Data sent: chat messages, site structure (page titles, post counts, active plugin names, active theme name, content categories), site identity (title, tagline, language, domain), optional e-commerce summary (product counts, categories, currency), and the results of the WordPress tools the agent runs at your request, which can include post and page content, option values, and command output.
Terms: [Terms of Service](https://store.brainstormforce.com/terms-and-conditions/) - [Privacy Policy](https://store.brainstormforce.com/privacy-policy/)

**2. ZipWP authentication middleware** - `https://app.zipwp.com/auth/`
Used to: authenticate your ZipWP account and issue access tokens to the plugin.
Data sent: email address and OAuth state during the login flow.
Terms: [Terms of Service](https://store.brainstormforce.com/terms-and-conditions/) - [Privacy Policy](https://store.brainstormforce.com/privacy-policy/)

**3. ZipWP API** - `https://api.zipwp.com/api/`
Used to: fetch ZipWP product data (templates, design tokens, block presets) when assembling AI responses.
Data sent: authenticated product-lookup queries.
Terms: [Terms of Service](https://store.brainstormforce.com/terms-and-conditions/) - [Privacy Policy](https://store.brainstormforce.com/privacy-policy/)

**4. Google Gemini (via the credit server)**
Used to: generate AI responses to your chat messages.
Data sent: the text of your chat messages and the site context collected above.
Terms: [Google Terms of Service](https://policies.google.com/terms) - [Google Privacy Policy](https://policies.google.com/privacy)

**5. Anthropic Claude (via the credit server)**
Used to: generate AI responses to your chat messages.
Data sent: the text of your chat messages and the site context collected above.
Terms: [Anthropic Terms of Service](https://www.anthropic.com/legal/consumer-terms) - [Anthropic Privacy Policy](https://www.anthropic.com/legal/privacy)

**6. Unsplash CDN** - `https://images.unsplash.com/`
Used to: fetch the binary of an Unsplash stock photo you have explicitly picked from the in-chat image picker, so the image can be uploaded into your WordPress media library. The Unsplash *search* itself runs through the ZipWP API (see #3 above); only the chosen image's bytes are downloaded directly from the Unsplash CDN.
Data sent: a standard HTTP GET request for the image URL. No personal data, no chat content.
Terms: [Unsplash Terms](https://unsplash.com/terms) - [Unsplash Privacy Policy](https://unsplash.com/privacy)

**7. ZipWP plans and pricing pages** - `https://app.zipwp.com/plans`, `https://app.zipwp.com/credits-pricing`
Used to: show ZipWP's plans, or AI credit packs on a site ZipWP did not create, when you click an upgrade link in the plugin. On a free plan on a site ZipWP created, the plans page also opens when you click Build in the website builder. The page opens in a popup or a browser tab, where you can keep the free plan, buy a plan, or close it.
Data sent: the page address carries a source tag naming the link you clicked and, on a site ZipWP created, that site's ZipWP ID and web address, so the plans page can bring you back to your site. When you are done there, the plans page tells this site whether you kept the free plan or bought one. No chat content and no site content.
Terms: [Terms of Service](https://store.brainstormforce.com/terms-and-conditions/) - [Privacy Policy](https://store.brainstormforce.com/privacy-policy/)

No data leaves your site until you authenticate and send a message. You can clear all stored memory at any time via "Clear Site Memory" in the plugin menu.

== Installation ==

**Important:** ZIP AI currently supports Astra and compatible Block / FSE themes.

= Before You Begin =

Confirm that your site uses Astra or a WordPress Block / Full Site Editing theme. Astra is currently the only supported classic theme; other classic themes such as Divi and traditional/custom classic themes are not currently supported for the full website-building workflow.

= From WordPress =

1. Go to **Plugins > Add New**.
2. Search for **ZIP AI**.
3. Click **Install Now**, then **Activate**.
4. Open ZIP AI and connect your ZipWP account.
5. Start chatting and review proposed actions before approving them.

= Manual Installation =

1. Go to **Plugins > Add New > Upload Plugin**.
2. Upload the ZIP AI plugin ZIP file, install it, and activate it.
3. Confirm your site uses Astra or a compatible Block / FSE theme and connect your ZipWP account.

== Frequently Asked Questions ==

= Can ZIP AI build a complete WordPress website? =

Yes, for sites using Astra or a supported Block / FSE theme. ZIP AI can create pages, layouts, copy, imagery, headers, footers, and site templates.

= Does ZIP AI work with my WordPress theme? =

ZIP AI currently supports Astra and compatible Block / Full Site Editing themes for the full website-building experience. Astra is currently the only supported classic theme. Other classic themes are not currently supported for that workflow.

= I use Astra or another classic theme. Can I use ZIP AI? =

Yes, if you use Astra. Astra is currently the only classic WordPress theme supported for the full website-building workflow. Other classic themes are not currently supported. ZIP AI also supports compatible WordPress Block / FSE themes.

= Do I need an FSE theme to use ZIP AI? =

No. ZIP AI supports Astra as well as compatible WordPress Block / FSE themes. Astra is currently the only supported classic theme.

= Does ZIP AI work with Gutenberg? =

Yes. ZIP AI is designed around the WordPress Block Editor and uses Gutenberg and Spectra blocks for supported building and editing workflows.

= Do I need a ZipWP account? =

Yes. ZIP AI requires a ZipWP account to connect your WordPress website to the services that power its AI features.

= Is ZIP AI an AI agent or a chatbot? =

Both. You communicate with ZIP AI through chat, and for supported tasks it can propose and perform WordPress operations after you approve them.

= Will ZIP AI change my website without asking? =

For supported agent actions, ZIP AI shows the proposed action and asks for confirmation before applying the change.

= Can I use my own AI API key? =

ZIP AI supports Bring Your Own Key (BYOK) as well as plan-based usage where available.

= Can I clear what ZIP AI remembers? =

Yes. You can clear stored site memory from the plugin. Deleting the plugin also removes locally stored plugin data handled by its uninstall process.

= Where do I report security bugs found in this plugin? =

Please report security bugs found in the source code of the ZIP AI plugin through the [Patchstack Vulnerability Disclosure Program](https://patchstack.com/database/vdp/061cc4b0-f0cf-4088-8556-e84ba3872c4e). The Patchstack team will assist you with verification, CVE assignment, and notify the developers of this plugin.

== Screenshots ==

1. Chat with ZIP AI directly inside your WordPress dashboard to build and edit your site.

== Changelog ==

= 0.0.26 - December 10, 2026 =
- Improvement: Your site's pages are planned while you pick a look, so design cards are ready sooner.
- Improvement: The editor assistant changes every matching block in one step and keeps your styling.
- Fix: Editor moves land in the right place, and a copied block gets its own anchor.
- Fix: A two-row header sits over the page's opening section in the HTML editor.
- Fix: Asking the assistant to update one plugin or theme works.

= 0.0.25 - December 2, 2026 =
- New: Connect Claude, ChatGPT, Cursor and other AI apps to all your sites with one hosted address; the old per-site connection's Application Passwords are revoked.
- New: Pick up an unfinished design where you left off.
- Improvement: The Design panel has search, labelled tabs, page backgrounds, eyebrows, highlighted words, your own colours and fonts, and looks drawn as in the wizard.
- Improvement: Tap the mic once to talk, and the editor shows one pop-up at a time.
- Fix: A website build shows its progress card with a row for each page.
- Fix: The design editor shows a slider's slides per view and a library button's new colour.

= 0.0.24 - November 26, 2026 =
- Improvement: A slider you add in chat keeps its slides per view and spacing on tablet and phone.
- Improvement: The design editor can step through a slider's slides.
- Improvement: Sites set up through ZipWP get ZipWP's "your website is ready" email once ZIP AI builds them.
- Fix: After you save a hand edit, the preview shows the saved page, so a slider looks as it will when published.

= 0.0.23 - November 25, 2026 =
- New: Add section builds the new section from your site's design library, in both editors.
- New: Store products can have options like size or color, each with its own price.
- New: Add store products by pasting a price list.
- New: A bar under the chat box shows how full a chat is, with a note where older messages were summarized.
- Improvement: Your site's title, tagline and logo come from WordPress settings, so changing them updates the header and footer.
- Improvement: Every divider, background and hero overlay in the Design panel has a preview picture.

= 0.0.22 - November 20, 2026 =
- New: Products on your site keep its design, with the store's own cart button in your button style.
- Improvement: Adding a page from chat previews it the same way as building your site, in your site's design.
- Improvement: Installing WooCommerce through ZIP AI no longer opens its setup wizard.
- Fix: A section redesign that cannot be placed is reported instead of silently skipped.
- Fix: A long design preference no longer stops design options from showing.

= 0.0.21 - November 18, 2026 =
- New: A Design panel in the page editor, where one change restyles every page and your looks sit in its first tab.
- New: Preview mode in the editor shows the page as a visitor sees it.
- Improvement: Your own OpenRouter key works on ZipWP Pro and Business plans, with an upgrade option on others.
- Fix: Maps and videos show while you edit a page.
- Fix: A design card no longer sticks on "Preview unavailable" after a dropped connection.

= 0.0.20 - November 16, 2026 =
- Fix: This update addresses a security issue. Props to Patchstack for responsibly reporting it to our team. Please make sure you are using the latest version on your website.

= 0.0.19 - November 12, 2026 =
- Fix: A website form refused for credits reopens with your answers kept, ready to submit again.
- Fix: Every brief question is asked in the quiz, starting from a sample answer you can edit.

= 0.0.18 - November 5, 2026 =
- New: Settings and Import pages in the ZIP AI menu, with a slimmer account menu and a warning before leaving unsaved changes.
- New: Custom styles for your own colours and words, tag search for fonts and styles, and style cards showing each style's real look.
- Improvement: The brief goes straight to the Look step once answered, and waits for every must-answer question.
- Improvement: A cleaner loading card while each design builds.
- Fix: Fonts on your published site match the preview exactly, weights and styles included.

= 0.0.17 - November 3, 2026 =
- New: Pick your colours, fonts and style in three quick steps, with palettes found by tag and a live preview of each style.
- New: Countdowns tick while you edit a page, and count in your business's timezone.
- Improvement: The build card names the section it is crafting as it goes.
- Improvement: Close leaves the editor and the preview in one step.
- Fix: The editor stays open and steady during a restyle, with undo held until it ends.
- Fix: The Edit with ZIP AI link no longer shows on page previews.

= 0.0.16 - November 2, 2026 =
- Fix: Security hardening. The site's ZipWP access token no longer reaches the browser.

= 0.0.15 - October 29, 2026 =
- New: ZIP AI has its own admin menu, with Code Snippets inside and starter ideas to ask for one.
- New: Edit any live page with ZIP AI, with short guided tours through the preview, editor and chat.
- Improvement: The brief sheet is grouped into sections, with Redo, and Continue waits for every [bracket].
- Improvement: Skip a single brief question, and a guess you keep counts as your answer.
- Improvement: Photos match the design you pick, and Close editor returns to that design's preview.
- Improvement: The build card shows each stage with a step-by-step percentage.
- Fix: The out-of-credits notice shows up reliably and stays closed once you dismiss it.
- Fix: Snippets made in chat report exactly what was created or updated.
- Fix: A design grid keeps building after a dropped connection or a sleeping tab.
- Fix: Smaller fixes to tooltips, the image popup, ZipWP prompts and loading the ZIP AI screen.

= 0.0.14 - October 12, 2026 =
- New: One clear out-of-credits notice, with an Upgrade plan button, wherever a request is refused.
- Improvement: The colour picker opens on the Hex field, so you can type a colour code straight away.
- Fix: The page editor keeps your edits through reloads, restyles, a second tab or closing the page.
- Fix: Vibe Editor edits apply once, only to the blocks you picked, never to shared patterns.
- Fix: Undo works as expected while typing and after an AI edit.
- Fix: Skip all ends the brief quiz, and an answer we guessed is marked "Our guess".
- Fix: Previews and uploads are locked down, keeping your admin session safe.

= 0.0.13 - October 6, 2026 =
- New: Refine button turns your description into a structured brief; the brief box is now resizable.
- Improvement: The brief quiz asks only what you know, one question at a time, with suggestions filled in, example hints and a title matching your site type.
- Improvement: ZIP AI and Import HTML / ZIP no longer carry a Beta label.
- Fix: The brief no longer leaks skipped answers or sample text into the built site, shifts tiles while you type, or repeats text in a field.
- Fix: Smooth hover effects on cards after their scroll animation.
- Fix: Design cards and the style dock show each design's own name and a preset's label.

= 0.0.12 - September 30, 2026 =
- New: Restyle your whole site's design in any look, right from the vibe editor.
- New: Open the assistant full screen from the Appearance menu.
- Improvement: A smoother website build flow: preview each design, pick one and vibe edit it before you build.
- Improvement: The brief opens instantly, asks what a business like yours needs, and fills itself in.
- Improvement: Hover any build step to see what it is doing and how far along it is.
- Improvement: Bring-your-own AI models default to GPT-6 Luna Pro.
- Fix: Selecting, typing or pasting in the editor no longer changes your design or hides your text.
- Fix: Retry on a failed design preview always retries, or tells you why it can't.
- Fix: The brief sheet no longer flickers, and removing any tile works the first time.
- Fix: Saving Settings > General no longer wipes ZIP AI's settings.
- Fix: Your chosen fonts apply again after you switch themes (needs Spectra 1.0.10).

= 0.0.11 - September 21, 2026 =
- New: Build a website from an editable brief sheet instead of one long description.
- New: Design editor with a pages sidebar and previews, where you can add, delete or restore any page.
- New: Pick a Look draws whole colour palettes for your site.
- New: Lock a colour or type your own, and the palette is drawn around it.
- New: Pick your site fonts and they apply across the whole site.
- Improvement: Design cards paint the whole page, not only the hero.
- Improvement: The build shows the step it is working on rather than a timer.
- Improvement: Previews use your real header and footer, shown at actual size.
- Improvement: Built and imported forms match your site's own styling.
- Fix: "Get more designs" brings you a fresh set, and the grid is sized for the designs coming.
- Fix: Switching pages in the design editor keeps your editing context.
- Fix: Undo and Redo dim while ZIP AI is editing, instead of looking available.
- Fix: Hand edits keep their saved state when the history fills up.
- Fix: Clear all chats now deletes the sessions it says it will.
- Fix: The abilities layer no longer loads on every front-end page view.

= 0.0.10 - August 28, 2026 =
- New: A finished website build is celebrated with confetti and a "View my website" button.
- Improvement: Branded confirm and alert dialogs replace the browser's native pop-ups.
- Fix: Imported pages keep their section spacing instead of collapsing edge to edge.

= 0.0.9 - August 25, 2026 =
- New: Pick a Look keeps every palette you generate per design, applies the whole color set when you switch, and Shuffle always returns fresh options.
- New: Improve a single block inside a section, styled to match the section around it.
- Improvement: UI improvements.
- Fix: Clear Site Memory no longer removes your Personalized Memory.
- Fix: Chat history is no longer cleared when a screen reloads.
- Fix: The chat panel stays draggable on every screen, and its menus stay inside it.
- Fix: Quick edits apply to the block you picked, on the page you have open.
- Fix: Hand-picked brand colors are no longer replaced when the site is built.

= 0.0.8 - August 17, 2026 =
- New: Pick a Look — preview page designs and brand colors, adjust them, and choose before building your site.
- New: Connect ZIP AI with external AI agents using MCP.
- New: Support for SureRank, SureDonation, SureCookie, and SureMembers.
- New: See live progress when making bulk changes.
- New: Move the chat launcher, reset chat settings, and undo the last change.
- New: Update outdated plugins with one click when needed for imports.
- New: Imported headers and footers now work and remain editable on classic themes.
- Improvement: Quick edits now apply to the correct page and location.
- Improvement: Refreshed plugin theme — updated colors, icon, and overall UI.
- Improvement: Stronger MCP security.

= 0.0.7 - July 13, 2026 =
- Improvement: UI improvements.

= 0.0.6 =
- Fix: Issue regarding vendor files autoloading.

= 0.0.5 =
- Public alpha release of ZIP AI.

== Upgrade Notice ==

= 0.0.5 =
Public alpha release of ZIP AI.

== Support ==

* [Support Forum](https://wordpress.org/support/plugin/zip-ai/)
* [Documentation](https://zipwp.com/docs/)
