# No UI library and no AI tooling: the approach text of harness/compare-arms/vanilla.sh.
APPROACH='Do not use any UI component library, CSS framework, or headless/primitive library. Write every component and all CSS yourself (plain CSS files or CSS modules).'
# Nothing to install: the session gets the empty MCP config, no setting sources and no slash commands (run-session.sh defaults).
arm_prep() { :; }
