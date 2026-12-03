---
"@santi020k/lumen-tokens": major
"@santi020k/lumen-react-native": major
---

Replace the default Lumen visual foundation with cool neutral surfaces, graphite primary actions,
violet selection accents and bundled Inter typography; the 6/10/12px corner scale is unchanged.
Theme exports and native foundations share the new defaults; existing named themes retain their own palettes.
Applications using default tokens adopt this appearance automatically on upgrading to v6. Existing
custom theme overrides remain authoritative. React Native custom fonts still require host font
registration; Android keeps its system fallback unless static font weights are registered.
