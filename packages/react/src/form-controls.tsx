'use client'

import type { ComponentProps, ComponentPropsWithRef, ReactNode } from 'react'

import { Select } from './components.js'
import { Field, type FieldProps } from './form-primitives.js'
import { Input } from './input.js'
import { Grid, Textarea } from './server-components.js'

type FieldOptions = Pick<FieldProps, 'error' | 'hint' | 'span'> & {
  label: NonNullable<ReactNode>
  name: string
}

export type FieldRowProps = ComponentPropsWithRef<'div'> & { columns?: 1 | 2 | 3 }

export const FieldRow = ({ columns = 2, ...rest }: FieldRowProps) => (
  <Grid {...rest} data-ui-field-row={columns} gap="md" />
)

export type SelectFieldProps = Omit<ComponentProps<typeof Select>, keyof FieldOptions> & FieldOptions

export const SelectField = ({ error, hint, label, span, ...control }: SelectFieldProps) => (
  <Field error={error} hint={hint} label={label} {...(span && { span })}>
    <Select {...control} />
  </Field>
)

export type TextFieldProps = Omit<ComponentProps<typeof Input>, keyof FieldOptions> & FieldOptions

export const TextField = ({ error, hint, label, span, ...control }: TextFieldProps) => (
  <Field error={error} hint={hint} label={label} {...(span && { span })}>
    <Input {...control} />
  </Field>
)

export type TextareaFieldProps = Omit<ComponentProps<typeof Textarea>, keyof FieldOptions> & FieldOptions

export const TextareaField = ({ error, hint, label, span, ...control }: TextareaFieldProps) => (
  <Field error={error} hint={hint} label={label} {...(span && { span })}>
    <Textarea {...control} />
  </Field>
)
