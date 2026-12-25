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
  QRCode: [
    {
      example: 'QRCodeDesigns',
      id: 'qr-code-designs',
      title: 'Designs',
      description: [
        { code: 'shape' },
        ' draws the data modules as squares, rounded squares, dots, fluid blobs, bars or leaves. The three position markers follow it until you set ',
        { code: 'corners' },
        '. Each design keeps its modules large enough to scan.'
      ]
    },
    {
      example: 'QRCodeBrand',
      id: 'qr-code-brand',
      title: 'Colors and logo',
      description: [
        'Colors are hex values, dark on light. A color below 3:1 against the background falls back to black so scanners can still read the code. ',
        { code: 'logo' },
        ' takes a square image and switches to the strongest error correction. With a logo, keep the value under about 120 characters and test the printed size.'
      ]
    },
    {
      example: 'QRCodeWifi',
      id: 'qr-code-wifi',
      title: 'Wi-Fi, contacts and downloads',
      description: [
        { code: 'createLumenQRCodeValue' },
        ' from ',
        { code: '@santi020k/lumen-core/qr-code' },
        ' writes the text phones expect for Wi-Fi, contacts, email, calls, messages and places. Set ',
        { code: 'label' },
        ' and ',
        { code: 'caption' },
        ' for Wi-Fi so the password stays out of the text on the page. ',
        { code: 'createLumenQRCode' },
        ' returns the same drawing as an SVG file, logo included.'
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
