# No keep rules: R8 removes every LumenIcons property an app never reads, and resource shrinking
# then drops its drawable. Code that calls LumenIconCatalog keeps every icon.
