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
  Button: [
    {
      example: 'ButtonPresets',
      id: 'button-presets',
      title: 'Reusable button presets',
      description: [
        'In Astro and React, spread a preset from ',
        { code: 'lumenButtonPresets' },
        ' for the mixer styles, compact actions or icon buttons. Add a trailing icon for launch motion. Label icon-only buttons with ',
        { code: 'aria-label' },
        '.'
      ]
    }
  ],
  ButtonGroup: [
    {
      example: 'ActionGroups',
      id: 'action-groups',
      title: 'Common action groups',
      description: [
        'Spread the layout from ',
        { code: 'lumenActionGroups' },
        ' onto Stack to wrap actions on narrow screens. Inside FormActions or DialogFooter, use just the named button props. Discard resets the form. Save and Next submit it. Connect Back, Cancel and Delete to your own handlers.'
      ]
    }
  ],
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
  Form: [
    {
      example: 'FormFieldVariants',
      id: 'form-field-variants',
      title: 'Six looks',
      description: [
        'Set ',
        { code: 'fieldVariant' },
        ' on the form and every field follows, including selects, dates, phone numbers and passwords. ',
        { code: 'soft' },
        ' adds a rounded tint and shows the frame on focus or error. ',
        { code: 'inset' },
        ' adds an inner shadow. Leave the prop out to use the theme’s default. ',
        { code: 'outline' },
        ' keeps a visible box. Use ',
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
  DotField: [
    {
      example: 'DotFieldKnot',
      id: 'dot-field-knot',
      title: 'Draw a knot',
      description: [
        { code: 'pattern="knot"' },
        ' draws a trefoil in a square area. Try ',
        { code: 'pattern="orbit"' },
        ' for a ring or ',
        { code: 'pattern="wave"' },
        ' for a wider scene. The dots hold still when motion is reduced.'
      ]
    }
  ],
  DotImage: [
    {
      example: 'DotImageHalftone',
      id: 'dot-image-halftone',
      title: 'Keep the dots',
      description: [
        { code: 'variant="dots"' },
        ' stays a halftone in the colors of the picture, and ',
        { code: 'variant="theme"' },
        ' uses one theme color, so a cover follows the page. On a dark page the larger dots mark the bright areas, so the picture never looks like a negative.'
      ]
    }
  ],
  DotProgress: [
    {
      example: 'DotProgressShape',
      id: 'dot-progress-shape',
      title: 'Your own shape and count',
      description: [
        'Pass one inline SVG to fill it instead of the circle, and ',
        { code: 'count' },
        ' to draw an exact number of dots, such as one for each seat. ',
        { code: '--ui-dot-progress-size' },
        ' sets the size.'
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
  SecretValue: [
    {
      example: 'SecretValueDots',
      id: 'secret-value-dots',
      title: 'Draw the mask in dots',
      description: [
        { code: 'dots' },
        ' draws the mask as loose dots that clear when the value is revealed. The value is still requested only then. Set the width with ',
        { code: 'mask' },
        ' or ',
        { code: 'maskLength' },
        ', which say nothing about the length of the value.'
      ]
    }
  ],
  DotVeil: [
    {
      example: 'DotVeilWifi',
      id: 'dot-veil-wifi',
      title: 'Cover a Wi-Fi password',
      description: [
        'Keep a guest password off a shared screen until someone asks for it. The veil hides it from view and does not protect it, because the page contains it. Use ',
        { code: 'SecretValue' },
        ' for a value that must not be in the page.'
      ]
    }
  ],
  Skeleton: [
    {
      example: 'SkeletonDots',
      id: 'skeleton-dots',
      title: 'Dots throughout',
      description: [
        'Set ',
        { code: 'pattern="dots"' },
        ' on the image, avatar and text lines. The highlight moves across the grid while the dots stay in place. Use ',
        { code: 'animation="pulse"' },
        ' for a gentle fade or ',
        { code: 'animation="none"' },
        ' for a still placeholder.'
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
        ' connects countries or coordinates. Planned routes are dotted and done routes are solid. With ',
        { code: 'animated="assemble"' },
        ', the dots of a planned route move along it and a done route stays still. Screen readers get the routes as a list, and Astro shows the lines without JavaScript.'
      ]
    }
  ]
}

export const componentExampleVariantNames = Object.values(componentExampleVariants).flatMap(variants =>
  (variants ?? []).map(variant => variant.example)
)
