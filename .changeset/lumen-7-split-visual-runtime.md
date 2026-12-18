---
"@santi020k/lumen-astro": patch
---

Load the tab indicator, motion group, spotlight and AI surface behaviors in separate runtime chunks.
A page with an animated `Tabs` indicator no longer downloads the prompt composer, approval card,
reasoning and message action code, and a chat page no longer downloads the motion and spotlight code.
