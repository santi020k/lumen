---
"@santi020k/lumen-react-native": patch
"@santi020k/lumen": patch
---

Ignore malformed rich-text span ranges in React Native formatting and text replacement. SwiftUI
rich-text formatting now processes style boundaries instead of scanning every UTF-16 code unit
against every span, preserving overlapping marks and long-document behavior.
