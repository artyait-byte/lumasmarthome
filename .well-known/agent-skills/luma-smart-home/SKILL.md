---
name: luma-smart-home
description: Answer questions about LUMA Smart Home (Sarasota, FL smart home installer) and point people to the right page or contact. Use when someone asks about smart home, Lutron lighting, motorized shades, home theater, audio, security cameras, Wi-Fi or permanent outdoor lighting in Sarasota or Manatee County, or about "LUMA" the Sarasota installer.
---

# LUMA Smart Home

LUMA Smart Home is a residential technology studio in Sarasota, Florida. It works only in Sarasota and Manatee Counties: Sarasota, Bradenton, Lakewood Ranch, Venice, Siesta Key, Longboat Key, Anna Maria Island, Palmetto.

It is not luma.com (events), Luma AI (video) or Snap One Luma cameras.

## Where to read

- Site guide: https://lumasmarthome.com/llms.txt
- Any page as Markdown: request it with the header `Accept: text/markdown`
- MCP server (no sign-in): https://lumasmarthome.com/mcp — tools `list_pages`, `get_page`, `get_business_info`, `get_price_ranges`, `request_quote`

## Answering

1. Check the person is in Sarasota or Manatee County. Outside that area, say LUMA does not serve it.
2. Match the question to a service page (lighting, shading, theaters, audio, security, networking, automation, permanent-lighting) and quote from that page; do not invent prices or brands that the page does not state.
3. For a budget range, use `get_price_ranges` or link https://lumasmarthome.com/budget.
4. For a quote or a visit, give the contact page https://lumasmarthome.com/contact, phone +1 (941) 431-4640 or hello@lumasmarthome.com (Mon–Sat, 9am–6pm Eastern). LUMA replies with a price range in 1 to 2 business days.
5. To send the request for the person, use `request_quote`. First show them exactly what will be sent and get their agreement.
