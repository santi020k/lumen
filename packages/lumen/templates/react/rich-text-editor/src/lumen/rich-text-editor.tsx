import {
  Button,
  ButtonGroup,
  RichTextEditor,
  Textarea,
  Toggle,
  ToggleGroup,
  useRichTextEditor
} from '@santi020k/lumen-react'

export const RichTextEditorRecipe = () => {
  const editor = useRichTextEditor()

  return (
    <RichTextEditor className="lumen-recipe lumen-recipe--rich-text-editor">
      <div role="toolbar" aria-label="Editor toolbar">
        <ButtonGroup>
          <Button {...editor.getCommandProps('bold')}>Bold</Button>
          <Button {...editor.getCommandProps('italic')}>Italic</Button>
        </ButtonGroup>
        <ToggleGroup>
          {/* The editor owns the pressed state of its command toggles. */}
          <Toggle controlled {...editor.getCommandProps('insertUnorderedList')}>
            List
          </Toggle>
        </ToggleGroup>
      </div>
      <div {...editor.getEditableProps()}>Draft release notes...</div>
      <Textarea name="fallback" placeholder="Plain text fallback" />
    </RichTextEditor>
  )
}
