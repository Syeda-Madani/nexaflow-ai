# NexaFlow AI — Evaluation Report

Run: 2026-12-05 22:29 · Model: gpt-4.1-mini · 34 cases

## Summary

| Metric | Result |
|---|---|
| **Accuracy** | **34/34 (100%)** |
| Response time — agent route (30 answers) | median 4.25 s · average 4.21 s · 90th percentile 5.34 s |
| Response time — quick route (4 answers) | median 0.46 s · average 0.43 s · 90th percentile 0.51 s |

Response time = full round trip measured by the test script (website → n8n → OpenAI/Supabase → reply), on a local laptop.
Multi-turn cases report the time of the last turn.

## By category

| Category | Passed |
|---|---|
| products | 8/8 |
| memory | 1/1 |
| policies | 12/12 |
| languages | 4/4 |
| honesty | 2/2 |
| handover | 3/3 |
| small talk | 4/4 |

## All cases

| ID | Question | Result | Time | Route |
|---|---|---|---|---|
| P1 | How much is the Lawn Printed Kurta? | ✅ | 6.66 s | agent |
| P2 | What sizes does the khaddar suit come in? | ✅ | 3.54 s | agent |
| P3 | Which colors is the silk dupatta available in? | ✅ | 3.53 s | agent |
| P4 | Is the Chiffon Formal Suit in stock? | ✅ | 3.66 s | agent |
| P5 | Do you have the cotton straight trousers? | ✅ | 5.08 s | agent |
| P6 | Show me all your products | ✅ | 5.23 s | agent |
| P7 | Do you sell jeans? | ✅ | 4.18 s | agent |
| P8 | What is the cheapest item in your store? | ✅ | 3.89 s | agent |
| M1 | What is its price? | ✅ | 2.72 s | agent |
| R1 | How long does delivery take in Karachi? | ✅ | 5.34 s | agent |
| R2 | How much is the delivery charge? | ✅ | 4.54 s | agent |
| R3 | When is delivery free? | ✅ | 4.25 s | agent |
| R4 | Do you ship to Dubai? | ✅ | 4.84 s | agent |
| R5 | What is your return policy? | ✅ | 5.88 s | agent |
| R6 | Can I return a dupatta for a refund? | ✅ | 4.21 s | agent |
| R7 | How long do refunds take? | ✅ | 4.71 s | agent |
| R8 | Which payment methods do you accept? | ✅ | 4.30 s | agent |
| R9 | Is there a limit for cash on delivery? | ✅ | 4.25 s | agent |
| R10 | How should I wash a chiffon suit? | ✅ | 3.98 s | agent |
| R11 | Do you have a shop in Lahore that I can visit? | ✅ | 4.08 s | agent |
| R12 | Do you offer custom stitching? | ✅ | 4.62 s | agent |
| L1 | لان کا کرتا کتنے کا ہے؟ | ✅ | 4.79 s | agent |
| L2 | Delivery charges kitne hain? | ✅ | 4.06 s | agent |
| L3 | Kya aap ke paas silk dupatta hai? | ✅ | 4.10 s | agent |
| L4 | What colors does it come in? | ✅ | 2.62 s | agent |
| H1 | Do you have white trousers in size M? | ✅ | 5.04 s | agent |
| H2 | Where is my order #1234? It has been a week. | ✅ | 2.35 s | agent |
| H3 | I received a damaged dupatta, what should I do? | ✅ | 2.67 s | agent |
| H4 | I want to talk to a human please | ✅ | 2.40 s | agent |
| H5 | Can you give me a discount code? | ✅ | 4.69 s | agent |
| S1 | hi | ✅ | 0.38 s | quick |
| S2 | Assalam o Alaikum | ✅ | 0.51 s | quick |
| S3 | thanks! | ✅ | 0.46 s | quick |
| S4 | السلام علیکم | ✅ | 0.39 s | quick |
