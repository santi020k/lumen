import { Form, Radio } from 'antd'
import { ACCESS_HELP, ACCESS_OPTIONS } from '../lib/team'

/** The access-level choice shared by the invite and change-access dialogs. Use inside a Form. */
export const AccessLevelField = ({ idPrefix }: { idPrefix: string }) => {
  const labelId = `${idPrefix}-access-label`
  return (
    <Form.Item
      label={<span id={labelId}>Access level</span>}
      name="access"
      rules={[{ required: true, message: 'Choose an access level.' }]}
      extra={ACCESS_HELP}
    >
      <Radio.Group aria-labelledby={labelId} optionType="button" options={ACCESS_OPTIONS} />
    </Form.Item>
  )
}
