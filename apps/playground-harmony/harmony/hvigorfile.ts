import { appTasks } from '@ohos/hvigor-ohos-plugin';
import { createRNOHProjectPlugin } from '@rnoh/hvigor-plugin';

export default {
  system: appTasks,
  // The workspace bundle script selects index.ts, prepares fonts, and resolves the RN Hermes compiler.
  plugins: [createRNOHProjectPlugin({ bundler: { enabled: false } })],
};
