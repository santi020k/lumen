Most option lists in a product ask for one decision: a plan, a region, an assignee. Lumen gives you three web controls for it, `Select`, `Combobox`, and `NativeSelect`, and they differ in how people find an option, what happens on a phone, and what the form receives. Here is how I choose between them, based on how each one behaves rather than how it looks.

## The short answer

Start with `Select`. It is Lumen's default for product option lists: a styled trigger and listbox that looks the same in every browser and follows your theme, backed by a real `<select>` for the form.

Reach for `Combobox` when people already know the name of what they want and typing is faster than scanning. It is a text input with a filtered listbox.

Keep `NativeSelect` for an explicit requirement to use the browser's or operating system's own picker. It is a styled `<select>` and nothing more, which is exactly its value.

If none of the three fits, look sideways. When a handful of options fit on screen and the choice deserves attention, [RadioGroup](/docs/components/radio-group) or [Segmented](/docs/components/segmented) keeps every option visible. When people may type any value and suggestions only help, [Autocomplete](/docs/components/autocomplete) connects an input to a native `<datalist>`.

The three controls share `options` and `name`, so changing your mind later is a small diff:

```astro
---
import { Combobox, Field, Label, NativeSelect, Select } from '@santi020k/lumen-astro'

const regions = ['US East', 'US West', 'EU Central', 'EU West', 'Asia Pacific']
---

<Field>
  <Label for="region">Region</Label>
  <Select id="region" name="region" options={regions} placeholder="Choose a region" required />
</Field>

<Combobox label="Region" list="region-options" name="region" options={regions} placeholder="Search regions" />

<Field>
  <Label for="region-native">Region</Label>
  <NativeSelect id="region-native" name="region" options={regions} placeholder="Choose a region" />
</Field>
```

## List length and search

Length matters less than how people find the item.

`Select` has typeahead. With the trigger or an option focused, typing jumps to the next enabled option whose label starts with the typed letters, the way a native select does. That suits lists people scan: plans, statuses, a dozen regions. The open list is capped at the smaller of 16rem or half the viewport, and scrolls past that.

`Combobox` filters instead. It hides every option whose label or value does not contain the query, anywhere in the string, ignoring case. Typing "land" in a country list keeps Iceland, Poland, and the Netherlands. When people remember a fragment rather than the first letter, that beats scrolling.

My rule of thumb: if someone has to scroll the open list more than once, or the option they want could plausibly start with several different words, use a Combobox. Otherwise, use a Select.

One caveat before you switch. A Combobox's value is the text in its input. Choosing an option writes that option's value into the field, but nothing stops someone from typing a value that is not in the list. If the submitted value must be one of the options, validate it on the server. If the visible label and the submitted value differ, as with "United Kingdom" and `gb`, use Select: a Combobox would put `gb` in the text field. The React Combobox accepts plain strings only, and its documentation points to Select when labels and values differ.

## Mobile pickers

On a phone, the three controls feel the most different.

`NativeSelect` opens whatever the platform provides, which people already know how to use, and in Astro it needs no Lumen runtime at all. Choose it when the product requires that picker, not as a shortcut around styling the list.

`Select` opens Lumen's listbox in the page, directly below the trigger. Long option labels wrap instead of being cut off, and the list looks like the rest of your interface in both light and dark appearances.

`Combobox` raises the on-screen keyboard as soon as it takes focus, because it is a text input. That leaves less room for the list. It is a fair trade when typing saves a long scroll, and a poor one for a five-item list.

Native apps change the question. The SwiftUI adapter's `LumenPicker` wraps the system `Picker`, the Compose adapter opens a Material dropdown menu, and the React Native adapter renders its own option list. This guide covers the web.

## Forms and progressive enhancement

All three take part in ordinary form submission, and that is the first thing I check in a review.

`NativeSelect` is the `<select>`. Its name, required state, validation, and reset all belong to the browser.

`Select` keeps a native `<select>` in the DOM as the source of truth. In Astro, the server renders that select visible and fully usable, with the custom control hidden. When the `UIPrimitives` runtime, mounted once in your layout from `@santi020k/lumen-astro/runtime`, binds the component, it builds the listbox from the native options, shows the trigger, and visually hides the native select while keeping it for submission. Choosing an option sets the native value and dispatches `input` and `change` from the select, so existing form code keeps working. A form reset updates the trigger text. Inside a Lumen [Form](/docs/components/form), a failed submit on an empty required Select focuses the visible trigger and copies `aria-invalid` onto it. If the runtime never loads, people still have a working select.

In React, `Select` renders the same hidden native select with your `name` and `required`, and reports changes twice: `onChange` receives the native change event, and `onValueChange` receives the new value as a string.

`Combobox` submits its input under that input's `name`, and a form reset restores the default value and closes the list. Without the runtime it is a plain text input: people can still type a value, but the list never opens. That is one more reason to validate on the server.

## Keyboard and screen readers

Each control follows a different pattern, and the difference shows in where keyboard focus goes.

`Select`'s trigger is a button exposed as a combobox with a listbox popup. Enter, Space, or an arrow key opens the list and moves focus onto an option; Home and End jump to the first and last enabled option; Escape closes the list and returns focus to the trigger; tabbing away closes it too. The hidden native select leaves the tab order and the accessibility tree, so a screen reader meets one control instead of two. The trigger takes its accessible name from the `<label>` associated with the native select, and clicking that label focuses the trigger. The open list follows the [WAI-ARIA listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/).

`Combobox` keeps focus in the text field the whole time, as in the list autocomplete with manual selection variant of the [WAI-ARIA combobox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/). Arrow Up and Arrow Down move the active option through `aria-activedescendant`, so assistive technology announces it while the caret stays where it was. Enter commits the active option only while the list is open; with nothing active, Enter submits the form as usual. Home, End, Left, and Right keep editing text, and input-method composition never selects an option. Inside a dialog, Escape closes the list first and leaves the dialog open until the next press.

`NativeSelect` behaves exactly as the browser and assistive technology already expect, because it is the browser's control.

Whichever you pick, the bar does not move: everything works from a keyboard, per WCAG 2.1.1 Keyboard, and the control exposes its name, role, and current value, per 4.1.2 Name, Role, Value. Give every one a visible label.

Before you ship, open each control with only the keyboard, press Escape, submit the form with scripts blocked, and try it on a phone in both appearances. The [Select](/docs/components/select), [Combobox](/docs/components/combobox), and [NativeSelect](/docs/components/native-select) pages have live examples to compare side by side.
