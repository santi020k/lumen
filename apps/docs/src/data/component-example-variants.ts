/** A run of variant copy: plain text, or a code span such as a prop or class name. */
type ComponentExampleVariantText = string | { code: string }

export interface ComponentExampleVariant {
  /** Live example in apps/docs/src/examples, without the `.astro` extension. */
  example: string
  /** Heading id on the component page. */
  id: string
  title: string
  description: readonly ComponentExampleVariantText[]
}

/** Extra live examples shown after a component's main example, each with its own framework code. */
export const componentExampleVariants: Readonly<Partial<Record<string, readonly ComponentExampleVariant[]>>> = {
  CheckboxCard: [
    {
      example: 'CheckboxCardChip',
      id: 'checkbox-card-chip',
      title: 'Chips',
      description: [
        { code: 'variant="chip"' },
        ' shows short labels as pills. Each one keeps its native checkbox, so Tab and Space still work and the fill is never the only state a screen reader gets.'
      ]
    }
  ],
  DataTable: [
    {
      example: 'DataTableStates',
      id: 'data-table-states',
      title: 'Loading and empty states',
      description: [
        { code: 'loading' },
        ' marks the table busy, announces ',
        { code: 'loadingLabel' },
        ' to screen readers, and shows placeholder rows until the first rows arrive. With no rows and no loading, one row shows ',
        { code: 'emptyLabel' },
        '. Astro also takes an ',
        { code: 'empty' },
        ' slot, React an ',
        { code: 'empty' },
        ' node, and Elements an ',
        { code: 'empty-label' },
        ' attribute.'
      ]
    }
  ],
  Form: [
    {
      example: 'FormFieldVariants',
      id: 'form-field-variants',
      title: 'Four looks',
      description: [
        'Set ',
        { code: 'fieldVariant' },
        ' on the form and every field follows, including selects, dates, phone numbers and passwords. Use ',
        { code: 'quiet' },
        ' only for editing content that already exists, because an empty quiet field is hard to find.'
      ]
    },
    {
      example: 'FormLabelPlacement',
      id: 'form-label-placement',
      title: 'Label placement',
      description: [
        { code: 'labelPlacement' },
        ' moves labels inside the frame or beside the field. Labels stay visible while people type, and side labels go back on top in narrow containers.'
      ]
    }
  ],
  RadioCard: [
    {
      example: 'RadioCardTile',
      id: 'radio-card-tile',
      title: 'Tiles',
      description: [
        { code: 'variant="tile"' },
        ' stacks a large icon over the text. Put tiles in a Grid so they line up and wrap on phones.'
      ]
    }
  ],
  SectionHeader: [
    {
      example: 'SectionHeaderInline',
      id: 'section-header-inline',
      title: 'Inline help',
      description: [
        'Set ',
        { code: 'helpMode="inline"' },
        ' for instructions readers may want to keep open. Localize both the toggle label and the explanation.'
      ]
    }
  ],
  Table: [
    {
      example: 'TableCondensed',
      id: 'table-condensed',
      title: 'Condensed columns',
      description: [
        'Use ',
        { code: 'layout="condensed"' },
        ' when a narrow table should stay a table. While the table is narrower than 48rem, ',
        { code: 'TableCell secondary' },
        ' columns step aside, and a ',
        { code: 'ui-table__narrow' },
        ' line in the title cell repeats their values. ',
        { code: 'scrollCue' },
        ' adds a hint while the remaining columns still overflow.'
      ]
    },
    {
      example: 'TableStickyHeader',
      id: 'table-sticky-header',
      title: 'Sticky header and totals',
      description: [
        { code: 'stickyHeader' },
        ' keeps column names in view while rows scroll inside the table, up to ',
        { code: '--ui-table-max-height' },
        ' (32rem by default). ',
        { code: 'data-numeric="true"' },
        ' end-aligns a column with tabular figures, ',
        { code: 'tfoot' },
        ' rows read as totals, and ',
        { code: 'aria-sort' },
        ' on a header shows the order you applied.'
      ]
    }
  ],
  WorldMap: [
    {
      example: 'WorldMapAssemble',
      id: 'world-map-assemble',
      title: 'Assemble the map',
      description: [
        { code: 'animated="assemble"' },
        ' gathers dots into the countries the first time a dotted map is seen, then sends a ripple from each country people choose. The map is complete without JavaScript and with reduced motion.'
      ]
    }
  ]
}

export const componentExampleVariantNames = Object.values(componentExampleVariants).flatMap(variants =>
  (variants ?? []).map(variant => variant.example)
)
