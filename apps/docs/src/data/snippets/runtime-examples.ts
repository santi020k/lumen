export const runtimeTabsExample = `---
import { Tabs, TabsList, TabsPanel, TabsTrigger } from '@santi020k/lumen-astro'
---

<Tabs initialValue="overview">
  <TabsList aria-label="Workspace view">
    <TabsTrigger value="overview">Overview</TabsTrigger>
    <TabsTrigger value="activity">Activity</TabsTrigger>
  </TabsList>
  <TabsPanel value="overview">
    <p>Your workspace is ready.</p>
  </TabsPanel>
  <TabsPanel value="activity">
    <p>No new activity today.</p>
  </TabsPanel>
</Tabs>`

export const runtimeDialogExample = `---
import { Button, Dialog } from '@santi020k/lumen-astro'
---

<Button data-ui-dialog-trigger="workspace-help">Open workspace help</Button>
<Dialog id="workspace-help" aria-labelledby="workspace-help-title">
  <h2 id="workspace-help-title">Workspace help</h2>
  <p>Keep your team settings in one place.</p>
  <footer>
    <Button data-ui-dialog-close>Close help</Button>
  </footer>
</Dialog>`

export const runtimeDisclosureExample = `---
import { Accordion } from '@santi020k/lumen-astro'
---

<Accordion>
  <details>
    <summary>Does this need JavaScript?</summary>
    <p>Native details can open and close without the runtime.</p>
  </details>
</Accordion>`
