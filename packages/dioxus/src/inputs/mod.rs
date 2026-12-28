//! Form inputs and choices: option lists, comboboxes, numeric fields, choice groups, and form
//! helpers. Every registry component in the inputs group lives here; see
//! `docs/components/inputs.md` for the reference and renderer notes.

mod amount_field;
mod amount_field_format;
mod autocomplete;
mod character_count;
#[rustfmt::skip]
mod character_count_grapheme_data;
mod character_count_graphemes;
mod checkbox_group;
mod combobox;
mod error_summary;
mod form_layout;
pub(crate) mod form_workflow;
mod inline_edit;
mod input_form;
mod input_form_errors;
mod input_group;
mod input_otp;
mod list_box;
mod mentions;
mod native_select;
mod number_field;
mod number_field_decimal;
pub(crate) mod number_field_host;
mod number_field_locale;
mod password_field;
mod radio_group;
mod search_field;
mod seat_map;
mod segmented;
mod select;
mod select_keyboard;
mod select_option;
mod selection_card;
mod settings_row;
mod slider;
mod tag_group;

pub use amount_field::{AmountField, AmountFieldProps};
pub use amount_field_format::{
    AmountFieldChange, AmountFieldError, AmountFieldOptions, AmountFieldRangeState,
    amount_field_range_state, amount_field_value,
};
pub use autocomplete::{Autocomplete, AutocompleteProps};
pub use character_count::{
    CharacterCount, CharacterCountProps, CharacterCountSnapshot, CharacterCountState,
    CharacterCountTemplate,
};
pub use checkbox_group::{
    CheckboxGroup, CheckboxGroupItem, CheckboxGroupItemProps, CheckboxGroupProps,
};
pub use combobox::{Combobox, ComboboxMode, ComboboxProps};
pub use error_summary::{ErrorSummary, ErrorSummaryProps};
pub use form_layout::{
    ChoiceList, ChoiceListProps, FieldGroup, FieldGroupProps, FormActions, FormActionsProps,
    FormSection, FormSectionProps,
};
pub use form_workflow::{FormFailure, FormFuture, FormResult, FormState, FormValues};
pub use inline_edit::{InlineEdit, InlineEditChangeDetail, InlineEditLabels, InlineEditProps};
pub use input_form::{
    FieldVariant, Form, FormDensity, FormPreset, FormProps, FormStatus, LabelPlacement,
};
pub use input_form_errors::{FormErrors, FormFieldError};
pub use input_group::{InputGroup, InputGroupProps};
pub use input_otp::{
    InputOTP, InputOTPInputMode, InputOTPLengthError, InputOTPProps, input_otp_normalize_numeric,
    input_otp_sanitize,
};
pub use list_box::{ListBox, ListBoxGroup, ListBoxProps};
pub use mentions::{Mentions, MentionsProps};
pub use native_select::{NativeSelect, NativeSelectProps};
pub use number_field::{NumberField, NumberFieldProps};
pub use number_field_decimal::{
    NumberFieldDecimal, NumberFieldDraft, NumberFieldError, NumberFieldOptions,
    NumberFieldStepDirection, number_field_in_bounds, number_field_parse_draft,
    number_field_step_draft,
};
pub use password_field::{PasswordField, PasswordFieldProps};
pub use radio_group::{RadioGroup, RadioGroupItem, RadioGroupItemProps, RadioGroupProps};
pub use search_field::{SearchField, SearchFieldProps};
pub use seat_map::{
    Seat, SeatCapacity, SeatCounts, SeatMap, SeatMapChange, SeatMapLabels, SeatMapLayout,
    SeatMapProps, SeatMapSize, SeatPlanOptions, SeatRow, SeatRowsOptions, SeatSection, SeatStatus,
    SeatTier, SeatTierRange, SeatTierTone, SeatToggleResult, count_seats, create_seat_capacity,
    create_seat_rows, parse_seat_plan, suggest_seats,
};
pub use segmented::{Segmented, SegmentedProps};
pub use select::{Select, SelectProps};
pub use select_option::SelectOption;
pub use selection_card::{
    CheckboxCard, CheckboxCardProps, CheckboxCardVariant, RadioCard, RadioCardProps,
    RadioCardVariant,
};
pub use settings_row::{SettingsRow, SettingsRowControlProps, SettingsRowProps};
pub use slider::{Slider, SliderProps};
pub use tag_group::{TagGroup, TagGroupItem, TagGroupItemProps, TagGroupProps};
