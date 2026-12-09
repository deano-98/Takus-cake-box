# Analytics setup

The site uses Google Analytics 4 (GA4) for consented behavioural and cake
funnel events, Vercel Web Analytics for traffic, and Vercel Speed Insights for
real-user performance data. Analytics components are mounted once through the
root provider. No analytics database or custom Vercel events are used.

## Configuration

Create a GA4 property and web data stream in Google Analytics, then copy its
measurement ID. It looks like `G-XXXXXXXXXX`; do not use a made-up value.

Add it to the ignored local `.env.local` file:

```dotenv
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX
```

Add the same variable in Vercel under **Project Settings → Environment
Variables** for each environment where GA4 should run, then redeploy. Without a
valid ID, the site continues to work and does not load the GA4 tag.

Visitors are asked to allow or decline optional analytics. Their choice is
stored in local storage and can be changed using **Privacy settings** in the
footer. GA4 and Vercel Analytics/Speed Insights load only after opt-in. The app
does not send customer names, email addresses, phone numbers, delivery
addresses, notes, order references, or WhatsApp message contents to analytics.
Google ad storage and ad personalization consent remain denied.

## Platforms

- **GA4:** page views and custom customer-journey events. GA4 custom events are
  not forwarded to Vercel because Vercel custom-event availability depends on
  the account plan.
- **Vercel Web Analytics:** automatic page-view and traffic reporting after
  opt-in. Enable Web Analytics for the project in Vercel if it is not already
  enabled.
- **Vercel Speed Insights:** real-user performance and Core Web Vitals after
  opt-in. Enable Speed Insights in the Vercel project dashboard.

The Vercel packages do not provide production traffic reports from local
development. GA4 is configured for DebugView outside production builds.

## Events

| GA4 event          | Trigger and useful parameters                                                                                                                                                                |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `page_view`        | Initial route and client-side navigation; admin paths are excluded. Sends the path, title, and a query-free page URL. GA4 automatic page-view tracking must be disabled as described below.  |
| `view_item_list`   | Cake menu is viewed; sends each cake's stable ID, name, flavour, price, quantity, and list position.                                                                                         |
| `select_item`      | A cake card is clicked; sends that cake's item details and menu position.                                                                                                                    |
| `view_item`        | A cake detail page is opened; one event per page visit.                                                                                                                                      |
| `add_to_cart`      | A cake is added from its detail page; sends the item and added quantity.                                                                                                                     |
| `remove_from_cart` | A cake or one of its units is removed from the basket.                                                                                                                                       |
| `view_cart`        | The basket/order page is viewed after the saved basket has loaded.                                                                                                                           |
| `begin_checkout`   | The order page is entered with at least one cake in the basket.                                                                                                                              |
| `generate_lead`    | The order API confirms successful order creation; includes item details and order value, not customer or order identifiers. Failed submissions do not emit it. This is not a purchase event. |
| `select_content`   | Meaningful CTA/navigation clicks, including Order Now, menu/basket navigation, submit-order attempts, and return-to-menu links.                                                              |
| `scroll_depth`     | First crossing of each 25%, 50%, 75%, and 90% scroll threshold per route visit; includes page path and page type.                                                                            |
| `whatsapp_click`   | Footer contact or post-submission WhatsApp link click; does not include the destination number or message.                                                                                   |

Product payloads use the `Cake` catalogue's stable `id`, name, flavour, and
price. The catalogue has no category field, so no category is invented. Admin
routes are excluded from GA4 custom and Vercel Web Analytics events.

## GA4 setup and reports

1. In **Admin → Data streams → your web stream → Enhanced measurement**, turn
   off automatic page views (including page changes based on browser history).
   This app sends route page views itself with GA4's automatic page view
   disabled to avoid duplicates.
2. Register `scroll_percentage`, `page_type`, `element_name`, and
   `element_location` as event-scoped custom dimensions if you want to filter
   or break down reports by them.
3. Use **Reports → Engagement → Events** to compare counts for `view_item`,
   `select_item`, `add_to_cart`, and `generate_lead`.
4. For cake comparisons, use **Explore → Free form**. Add the `Item name` and
   `Item ID` dimensions and `Event count` metric; filter or segment by each of
   `view_item`, `select_item`, `add_to_cart`, and `generate_lead`. Compare the
   counts for the same item ID to see interest, basket additions, and order
   requests. Do not interpret `generate_lead` as a paid sale.
5. To inspect scroll behaviour, use an Exploration with `page_path`,
   `page_type`, and the custom dimension `scroll_percentage`, filtered to
   `scroll_depth`.
6. To test locally, set the real measurement ID, accept analytics in the
   consent prompt, then use **Admin → DebugView** in GA4. Local interactions
   are not sent unless the visitor opts in.

Vercel plan availability and retention can vary. Check the project's current
plan for Web Analytics and Speed Insights access.

## Adding events

Add event names and payload types in `lib/analytics.ts`, and send them through
`trackAnalyticsEvent`. Add tracking at the customer action—not during render.
For item events, use `toAnalyticsItem` with actual catalogue data. Never include
customer input, order references, or WhatsApp message contents.
