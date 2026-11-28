# Handmade Product Catalog – Project Notes

Static, view-only website to showcase handmade products to customers in Vietnam.

| File                                               | Purpose                                                                    |
| -------------------------------------------------- | -------------------------------------------------------------------------- |
| [01-requirements.md](01-requirements.md)           | Business & functional requirements gathered from the stakeholder interview |
| [02-task-breakdown.md](02-task-breakdown.md)       | Epics → tasks with acceptance criteria and estimates                       |
| [03-dev-feedback-tool.md](03-dev-feedback-tool.md) | Spec for the local-only "click to leave feedback → copy to AI" tool        |
| [04-open-questions.md](04-open-questions.md)       | Items still to confirm before / during build                               |

## Decisions at a glance

- **Type:** online catalog / portfolio (no cart, no checkout, no login, no database)
- **Audience:** Vietnam · **Language:** Vietnamese only · **Currency:** VND
- **Catalog:** < 30 products, rarely changes, edited directly in code
- **Pages:** single Home page with product grid + popup modal gallery
- **Browsing:** category filter, search, sort by price
- **Stack:** Astro (static output), deployed to a free static host
- **Design:** warm craft / handmade feel
- **Timeline:** ~2 weeks
- **Extra:** dev-only UI feedback overlay for AI-assisted iteration
