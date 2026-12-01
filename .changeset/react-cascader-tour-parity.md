---
"@santi020k/lumen-react": minor
---

Add interactive React parity to `Cascader` and `Tour`:

- `Cascader` adds `value`, `defaultValue`, `onValueChange`, `disabled`, and `CascaderOption.disabled` propagation, `usePopover` disclosure and positioning, full column keyboard navigation, focus restoration before `ui:cascader-change` / `onValueChange`, and form `reset` handling.
- `Tour` adds controlled/uncontrolled `open`, `defaultOpen`, `onOpenChange`, `step`, `defaultStep`, `onStepChange`, `prevLabel`, and `label` (`Guided tour` default), preserves `hidden={false}` compatibility, manages target positioning and step focus, handles `Escape` and `[data-ui-tour-open="#id"]` triggers, and restores opener focus on close.
