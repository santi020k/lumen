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
  SeatMap: [
    {
      example: 'SeatMapPlane',
      id: 'seat-map-cabin',
      title: 'Plane or bus cabin',
      description: [
        { code: 'layout="cabin"' },
        ' lines up the aisles and letters the columns. ',
        { code: 'createLumenSeatRows' },
        ' builds the rows from a pattern, with notes, missing seats and tiers. The tiers differ by their mark as well as their color.'
      ]
    },
    {
      example: 'SeatMapTheater',
      id: 'seat-map-theater',
      title: 'Theater around a stage',
      description: [
        { code: 'layout="arc"' },
        ' bends the rows around the stage, with the first row nearest to it. ',
        { code: 'parseLumenSeatPlan' },
        ' reads the same text as ',
        { code: 'plan' },
        ' and can also give rows a tier.'
      ]
    },
    {
      example: 'SeatMapTables',
      id: 'seat-map-tables',
      title: 'Round tables',
      description: [
        { code: 'layout="tables"' },
        ' draws one table per section. Label a table "1" instead of "Table 1", because its spoken name already adds the word.'
      ]
    },
    {
      example: 'SeatMapCapacity',
      id: 'seat-map-capacity',
      title: 'How full a place is',
      description: [
        { code: 'capacity' },
        ' draws one dot per place from the totals alone. The map is read-only, so it has no controls, and Astro needs no JavaScript for it.'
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
    },
    {
      example: 'WorldMapRoutes',
      id: 'world-map-routes',
      title: 'Draw routes',
      description: [
        { code: 'routes' },
        ' connects countries or coordinates. Planned routes are dotted and done routes are solid. Screen readers get them as a list, and Astro needs no JavaScript for them.'
      ]
    }
  ]
}

export const componentExampleVariantNames = Object.values(componentExampleVariants).flatMap(variants =>
  (variants ?? []).map(variant => variant.example)
)
