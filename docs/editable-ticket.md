# Editable ticket

Install with the Lumen CLI:

    pnpm exec lumen add editable-ticket --target astro

Example usage after installation:

    ---
    import EditableTicket from "../lumen/editable-ticket.astro"
    ---
    <EditableTicket id="design-session" name="Type After Dark" venue="North Hall"
      dateTime="2026-11-14T19:30:00-05:00" dateLabel="14 Nov · 19:30" />
Import the copied editable-ticket.astro and provide id, name, venue, dateTime (ISO date)
and dateLabel (localized display). Every instance needs a unique id.

The ticket composes two public InlineEdit fields from @santi020k/lumen-astro. InlineEdit owns each
field's keyboard, validation, focus and saved announcement: Edit opens a labelled field, Enter or
Save commits a trimmed, nonempty value of at most 120 characters, and Escape or Cancel restores the
committed value. An invalid value shows its message under the field and keeps focus there.

The recipe keeps the product behavior. Typing previews the draft in the event listing. Opening one
field cancels the other draft. Undo restores the preceding event and focuses Edit event name; it
is unavailable while a field is open. An unchanged save retains undo.

The bubbling ui:event-change event contains detail.value (name and venue) and detail.reason
(save or undo). Drafts emit no events. The application owns permissions, persistence, retries
and validation. Adapt this local editor for asynchronous or shared editing. Disconnecting
cancels drafts; reconnecting retains committed values without duplicate listeners.

The ticket's controller owns both fields, so they carry data-ui-owner and the default Astro
runtime leaves them alone. Translate the labels and the data-error-required and
data-error-too-long messages in the installed source. Without JavaScript both views remain
readable and editing is hidden. This recipe targets Astro. Its script and scoped CSS load only
when imported, with no dependency from base styles or the default runtime.
