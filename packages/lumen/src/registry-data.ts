// Generated from registry/lumen.registry.json by `pnpm run sync:registry`. Do not edit directly.
import type { LumenRegistry } from './registry-types.js'

export const lumenRegistry = {
  name: 'lumen',
  version: 1,
  description: 'Astro-first Lumen UI primitives, recipes, tokens, runtime, and AI docs.',
  packages: [
    '@santi020k/lumen-astro',
    '@santi020k/lumen-react',
    '@santi020k/lumen-elements',
    '@santi020k/lumen-core',
    '@santi020k/lumen-react-native',
    '@santi020k/lumen-tokens'
  ],
  items: [
    {
      name: 'notification-bell',
      description: 'Header bell button with unread count badge opening a notification list with mark as read',
      type: 'recipe',
      components: [
        'Alert',
        'Badge',
        'Button',
        'Empty',
        'FloatingBadge',
        'FormattedDate',
        'Icon',
        'Link',
        'Popover',
        'SectionHeader',
        'Spinner',
        'Stack',
        'VisuallyHidden'
      ],
      files: ['apps/docs/src/pages/docs/web/changelog-and-notifications.astro'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Mount the Astro runtime once in the root layout.',
            'Edit the installed notification-bell source; the application supplies snapshots and owns persistence.',
            'Handle read and retry requests explicitly; the recipe never fetches or saves automatically.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react'],
          instructions: [
            'Import the React stylesheet once in the application entry.',
            'Edit the installed notification-bell source; the application supplies snapshots and owns persistence.',
            'Handle read and retry requests explicitly; the recipe never fetches or saves automatically.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Import the Elements stylesheet and register Lumen Elements once in the application entry.',
            'Edit the installed notification-bell source; the application supplies snapshots and owns persistence.',
            'Handle read and retry requests explicitly; the recipe never fetches or saves automatically.'
          ]
        }
      }
    },
    {
      name: 'changelog',
      description: 'Release notes page listing versions newest first with dates and change type badges',
      type: 'recipe',
      components: [
        'Alert',
        'Badge',
        'Button',
        'Empty',
        'FormattedDate',
        'Link',
        'SectionHeader',
        'Spinner',
        'Stack',
        'Timeline'
      ],
      files: ['apps/docs/src/pages/docs/web/changelog-and-notifications.astro'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Mount the Astro runtime once in the root layout.',
            'Edit the installed changelog source; the application supplies snapshots and owns persistence.',
            'Handle retry requests explicitly; release content remains application-owned.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react'],
          instructions: [
            'Import the React stylesheet once in the application entry.',
            'Edit the installed changelog source; the application supplies snapshots and owns persistence.',
            'Handle retry requests explicitly; release content remains application-owned.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Import the Elements stylesheet and register Lumen Elements once in the application entry.',
            'Edit the installed changelog source; the application supplies snapshots and owns persistence.',
            'Handle retry requests explicitly; release content remains application-owned.'
          ]
        }
      }
    },
    {
      name: 'editorial',
      description: 'Astro editorial blocks: cover spread, story cards, testimonials, timeline, video dialog, footer',
      type: 'recipe',
      components: [
        'Avatar',
        'Button',
        'ButtonLink',
        'Callout',
        'Card',
        'Collapsible',
        'Dialog',
        'DialogBody',
        'DialogHeader',
        'DialogTitle',
        'Icon',
        'Link',
        'ThemeToggle',
        'Timeline',
        'Typography'
      ],
      files: ['docs/editorial-recipes.md'],
      dependencies: ['@santi020k/lumen-astro'],
      setup: {
        astro: {
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Install @santi020k/lumen-astro in the application and @santi020k/lumen separately for the CLI.',
            'Keep selective component imports. Mount the runtime once in the root layout.'
          ]
        }
      }
    },
    {
      name: 'share',
      description: 'Share button opening a dialog with copyable link, native share and custom destinations',
      type: 'recipe',
      components: [
        'Button',
        'Collapsible',
        'Dialog',
        'DialogBody',
        'DialogClose',
        'DialogHeader',
        'DialogTitle',
        'Input',
        'Link',
        'ShareLinks'
      ],
      dependencies: ['@santi020k/lumen-astro', '@santi020k/lumen-core'],
      setup: {
        astro: {
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Install @santi020k/lumen-astro and @santi020k/lumen-core in the application and @santi020k/lumen separately for the CLI.',
            'Keep selective component imports. Mount the runtime once in the root layout.'
          ]
        }
      },
      files: ['docs/product-workflow-recipes.md']
    },
    {
      name: 'code-example',
      description: 'Collapsible code sample with a title and a copy button that copies the full source',
      type: 'recipe',
      components: ['Code', 'Collapsible', 'CopyButton'],
      dependencies: ['@santi020k/lumen-astro'],
      setup: {
        astro: {
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Install @santi020k/lumen-astro in the application and @santi020k/lumen separately for the CLI.',
            'Keep selective component imports. Mount the runtime once in the root layout.'
          ]
        }
      },
      files: ['docs/product-workflow-recipes.md']
    },
    {
      name: 'article-reading',
      description: 'Long-form article layout with chapter table of contents, reading progress and skip link',
      type: 'recipe',
      components: ['Anchor', 'Collapsible', 'ScrollProgress', 'SkipLink'],
      files: ['docs/interactive-editorial-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Install the Astro adapter in the application and the Lumen CLI separately for installation.',
            'Use the installed Astro recipe and mount the runtime once in the root layout.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react', 'react', 'react-dom'],
          instructions: [
            'Import the React foundation stylesheet once, then import the installed TSX recipe with its selective component and local CSS.',
            'Keep requests, routing, content, and persistence in the application.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Import the Elements foundation stylesheet once. Insert the installed HTML and import the installed TypeScript module, which registers only required primitives and imports their CSS.',
            'Keep requests, routing, content, and persistence in the application.'
          ]
        }
      }
    },
    {
      name: 'legal-page',
      description: 'Privacy policy or terms page with a heading, optional update line and readable article',
      type: 'recipe',
      components: ['Badge', 'Card'],
      files: ['docs/interactive-editorial-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          instructions: [
            'Import legal-page.astro and legal-page.css in the page layout.',
            'Supply the document and its metadata in the application. The recipe renders the main landmark.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react', 'react', 'react-dom'],
          instructions: [
            'Import the React foundation stylesheet once and render LegalPage with article content as children.',
            'Keep page metadata in the application. The recipe renders the main landmark.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Import the Elements foundation stylesheet and legal-page.ts, then edit legal-page.html.',
            'Keep a single main landmark and replace the example text and date.'
          ]
        }
      }
    },
    {
      name: 'support-feedback',
      description: 'A feedback form with a required message and application-owned POST endpoint',
      type: 'recipe',
      components: ['Button', 'Field', 'FieldError', 'Form', 'Label', 'SectionHeader', 'Textarea'],
      files: ['docs/form-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          instructions: [
            'Render support-feedback.astro with a unique id and your action URL.',
            'Validate the message on the server and return the draft and a field error when delivery fails.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react', 'react', 'react-dom'],
          instructions: [
            'Render SupportFeedback with your action URL and import the foundation stylesheet once.',
            'Validate the message on the server and return the draft and a field error when delivery fails.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Import the foundation stylesheet and support-feedback.ts. Replace the action URL in support-feedback.html.',
            'Validate the message on the server. Keep the draft on failure and call showFeedbackError(form, submittedMessage, error) after registration.'
          ]
        }
      }
    },
    {
      name: 'site-search-dialog',
      description: 'Header search trigger opening a site search dialog with live results and Ctrl+K shortcut',
      type: 'recipe',
      components: ['SearchDialog', 'SearchDialogTrigger'],
      files: ['docs/interactive-editorial-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Install the Astro adapter in the application and the Lumen CLI separately for installation.',
            'Use the installed Astro recipe and mount the runtime once in the root layout.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react', 'react', 'react-dom'],
          instructions: [
            'Import the React foundation stylesheet once, then import the installed TSX recipe with its selective component and local CSS.',
            'Keep requests, routing, content, and persistence in the application.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Import the Elements foundation stylesheet once. Insert the installed HTML and import the installed TypeScript module, which registers only required primitives and imports their CSS.',
            'Keep requests, routing, content, and persistence in the application.'
          ]
        }
      }
    },
    {
      name: 'image-viewer',
      description: 'Image preview that opens a zoom and pan viewer dialog with a link to the original file',
      type: 'recipe',
      components: [
        'Button',
        'ButtonLink',
        'Dialog',
        'DialogBody',
        'DialogClose',
        'DialogHeader',
        'DialogTitle',
        'Link',
        'MediaViewport'
      ],
      files: ['docs/interactive-editorial-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Install the Astro adapter in the application and the Lumen CLI separately for installation.',
            'Use the installed Astro recipe and mount the runtime once in the root layout.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react', 'react', 'react-dom'],
          instructions: [
            'Import the React foundation stylesheet once, then import the installed TSX recipe with its selective component and local CSS.',
            'Keep requests, routing, content, and persistence in the application.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Import the Elements foundation stylesheet once. Insert the installed HTML and import the installed TypeScript module, which registers only required primitives and imports their CSS.',
            'Keep requests, routing, content, and persistence in the application.'
          ]
        }
      }
    },
    {
      name: 'page-header',
      description: 'Top-of-page title with breadcrumbs, description, status badge and action buttons',
      type: 'recipe',
      components: ['Badge', 'Breadcrumb', 'Button', 'Link', 'PageHeader', 'Stack'],
      files: ['docs/consumer-ui-recipes.md']
    },
    {
      name: 'section-header',
      description: 'Section heading with optional item count, description and action buttons',
      type: 'recipe',
      components: ['Button', 'SectionHeader', 'Stack'],
      files: ['docs/consumer-ui-recipes.md']
    },
    {
      name: 'content-flow-header',
      description: 'Page intro block with title, description and primary and secondary action buttons',
      type: 'recipe',
      components: ['Button', 'Stack', 'Typography'],
      files: ['docs/content-flow.md']
    },
    {
      name: 'content-flow-settings',
      description: 'Settings form card with labeled inputs and save and discard buttons',
      type: 'recipe',
      components: [
        'Button',
        'Card',
        'CardHeader',
        'CardTitle',
        'CardDescription',
        'CardContent',
        'CardFooter',
        'Field',
        'FieldError',
        'Form',
        'Input',
        'Label',
        'Stack'
      ],
      files: ['docs/content-flow.md']
    },
    {
      name: 'content-flow-list',
      description: 'Card with a list of team members, each row showing a name and status badge',
      type: 'recipe',
      components: ['Badge', 'Card', 'CardHeader', 'CardTitle', 'CardContent', 'Stack'],
      files: ['docs/content-flow.md']
    },
    {
      name: 'content-flow-actions',
      description: 'Unsaved changes bar with a status message and save and discard buttons',
      type: 'recipe',
      components: ['Button', 'Stack'],
      files: ['docs/content-flow.md']
    },
    {
      name: 'all-components',
      type: 'component-set',
      files: [
        'packages/core/src/components.ts',
        'packages/astro/components',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ]
    },
    {
      name: 'advanced-fields',
      description: 'Form sampler with search, autocomplete, number, time, date range, color and tag inputs',
      type: 'recipe',
      components: [
        'Autocomplete',
        'SearchField',
        'NumberField',
        'TimeField',
        'DateRangePicker',
        'ColorPicker',
        'TagGroup'
      ]
    },
    {
      name: 'error-handling',
      description: 'Error states in one section: page alert, failed load with retry, form errors and toast',
      type: 'recipe',
      components: [
        'Alert',
        'Button',
        'Card',
        'CardContent',
        'CardDescription',
        'CardHeader',
        'CardTitle',
        'ErrorState',
        'ErrorSummary',
        'Field',
        'FieldError',
        'Form',
        'Icon',
        'Illustration',
        'Input',
        'Item',
        'Label',
        'SectionHeader',
        'Toast',
        'ToastViewport'
      ],
      files: ['docs/error-handling.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro', '@santi020k/lumen-core'],
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Mount the public Astro runtime once in the root layout; it validates the invite form in the browser and renders toasts.',
            'Import the installed error-handling.css once in the application layout.',
            "Pass your Astro Action's queryString as action and its result error as inviteError, then replace the retry and Save view stand-ins in the component script with your own requests."
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react'],
          instructions: [
            'Import the adapter foundation, the required component styles, and error-handling.css once in the application.',
            'Pass onRetry, onInvite, and onSaveView; each one maps and reports its own errors and returns only user-safe details.',
            'If the app already renders ToastProvider, export ErrorHandlingSection and render it instead of ErrorHandling.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Use a bundler for the installed module imports and load the adapter stylesheet.',
            'Replace the retry and Save view stand-ins in the closing script with your own requests.',
            'Set the form action to your endpoint and render server validation errors into the hidden error summary.'
          ]
        }
      }
    },
    {
      name: 'scheduler',
      description: 'Calendar with date picker, weekly event schedule grid and a daily agenda list',
      type: 'recipe',
      components: ['Schedule', 'Agenda', 'Calendar', 'DatePicker']
    },
    {
      name: 'context-navigation',
      description: 'Secondary nav bar with a workspace or product switcher that swaps its set of links',
      type: 'recipe',
      components: ['ContextNavigation', 'NavigationMenu', 'NativeSelect', 'Button'],
      files: ['docs/consumer-ui-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          instructions: [
            'Import the installed context-navigation.css once in the application layout.',
            "Render the component below your primary header, pass your workspaces, and mark the current page's link current.",
            'No Lumen runtime is needed. On a page rendered on demand, the no-script Switch button submits ?workspace= to choose the links.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react'],
          instructions: [
            'Import the adapter foundation, the required component styles, and context-navigation.css once in the application.',
            'Render WorkspaceNavigation below your primary header, pass your workspaces, and use onWorkspaceChange to remember the choice.',
            'With server rendering, pass the submitted ?workspace= value as defaultWorkspace so switching works before hydration.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Use a bundler for the installed module imports and load the adapter stylesheet.',
            'Give each workspace an option and a link group whose data-workspace-menu matches the option value; the closing script switches groups.'
          ]
        }
      }
    },
    {
      name: 'data-collections',
      description: 'Collection views sampler: command filter, table, file tree, tree grid, virtual list, pagination',
      type: 'recipe',
      components: ['DataTable', 'Tree', 'TreeGrid', 'VirtualList', 'Pagination', 'Command', 'Input']
    },
    {
      name: 'theme-builder',
      description: 'Brand theme editor with hue slider, live color preview and copyable CSS tokens',
      type: 'recipe',
      components: ['ThemeBuilder', 'ColorPicker', 'Card', 'Button', 'Input', 'Slider', 'Textarea']
    },
    {
      name: 'rich-text-editor',
      description: 'Rich text editor with bold, italic and list toolbar plus a plain text fallback',
      type: 'recipe',
      components: ['RichTextEditor', 'ButtonGroup', 'ToggleGroup', 'Textarea', 'Toggle', 'Button']
    },
    {
      name: 'data-visualization',
      description: 'Metrics overview with KPI stats, sparklines, quota meter, weekly line chart and team bar chart',
      type: 'recipe',
      components: [
        'SectionHeader',
        'StatGroup',
        'Stat',
        'StatLabel',
        'StatValue',
        'StatTrend',
        'StatDescription',
        'Icon',
        'Sparkline',
        'Meter',
        'Card',
        'LineChart',
        'BarChart'
      ],
      files: ['docs/data-visualization.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Mount the public Astro runtime once in the root layout; it adds pointer, tap, and keyboard inspection to the line chart.',
            'Import the installed data-visualization.css once in the application layout.',
            'Pass your own metrics, quota, throughput, and teams props; keep chart values numeric and use null for a missing week.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react'],
          instructions: [
            'Import the adapter foundation, the required component styles, and data-visualization.css once in the application.',
            'Render MetricsOverview with your own metrics, quota, throughput, and teams props; it takes no formatter functions, so a Server Component can render it.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Use a bundler for the installed module imports and load the adapter stylesheet.',
            "Replace the sample values in place, or set each chart's series and each sparkline's values property from your application."
          ]
        }
      }
    },
    {
      name: 'analytics-dashboard',
      description: 'Analytics dashboard with date filters, KPI stats, revenue and channel charts and accounts table',
      type: 'recipe',
      components: [
        'Sidebar',
        'Stat',
        'Sparkline',
        'LineChart',
        'BarChart',
        'DateRangePicker',
        'Table',
        'DataTable',
        'Badge',
        'FilterBar',
        'DatePicker',
        'Field',
        'Label',
        'Select',
        'StatGroup',
        'StatLabel',
        'StatValue',
        'StatTrend',
        'StatDescription',
        'SectionHeader',
        'Avatar',
        'Eyebrow',
        'Button',
        'Icon',
        'Link'
      ]
    },
    {
      name: 'saas-admin',
      description: 'Workspace admin home with member stats, seat usage meter, security checklist and members table',
      type: 'recipe',
      components: [
        'Sidebar',
        'Stat',
        'Alert',
        'SearchField',
        'Table',
        'DataTable',
        'Badge',
        'Meter',
        'Item',
        'Card',
        'StatGroup',
        'StatLabel',
        'StatValue',
        'StatTrend',
        'StatDescription',
        'SectionHeader',
        'Avatar',
        'Eyebrow',
        'Button',
        'Icon',
        'Link'
      ]
    },
    {
      name: 'commerce-dashboard',
      description: 'Store sales dashboard with KPIs, sales and order source charts, fulfillment and orders table',
      type: 'recipe',
      components: [
        'Sidebar',
        'Stat',
        'BarChart',
        'PieChart',
        'Progress',
        'Table',
        'DataTable',
        'Badge',
        'Card',
        'StatGroup',
        'StatLabel',
        'StatValue',
        'StatTrend',
        'StatDescription',
        'SectionHeader',
        'Avatar',
        'Eyebrow',
        'ButtonLink',
        'Icon',
        'Link',
        'Button'
      ]
    },
    {
      name: 'project-workspace',
      description: 'Project tracking dashboard with delivery stats, priority projects table and team activity feed',
      type: 'recipe',
      components: [
        'Sidebar',
        'Stat',
        'Progress',
        'Timeline',
        'Avatar',
        'Table',
        'DataTable',
        'Badge',
        'Item',
        'Card',
        'StatGroup',
        'StatLabel',
        'StatValue',
        'StatTrend',
        'StatDescription',
        'SectionHeader',
        'Eyebrow',
        'Button',
        'ButtonLink',
        'Icon',
        'Link'
      ]
    },
    {
      name: 'auth-onboarding',
      description: 'Workspace setup and email code sign-in with resend, passkey, OAuth and captcha slots',
      type: 'recipe',
      components: [
        'Card',
        'Stepper',
        'Field',
        'Form',
        'FormActions',
        'Label',
        'Input',
        'InputOTP',
        'Alert',
        'Checkbox',
        'Button',
        'Grid',
        'RadioGroup',
        'RadioCard',
        'FieldError',
        'Separator',
        'Eyebrow',
        'Icon'
      ]
    },
    {
      name: 'docs-shell',
      description: 'Documentation layout with header, grouped sidebar nav, breadcrumbs, prev/next and page outline',
      type: 'recipe',
      components: [
        'Anchor',
        'Breadcrumb',
        'Code',
        'Icon',
        'PageNav',
        'Prose',
        'Sidebar',
        'SidebarItem',
        'SidebarTrigger',
        'SiteFooter',
        'SiteHeader',
        'SkipLink',
        'ThemeToggle'
      ],
      files: ['docs/consumer-ui-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Mount the public Astro runtime once in the root layout; it closes the navigation sheet after a link is followed.',
            'Import the installed docs-shell.css once in the application layout.',
            'Wrap each documentation page in the shell and edit its navigation and outline arrays.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react'],
          instructions: [
            'Import the adapter foundation, the required component styles, and docs-shell.css once in the application.',
            'Render page content as children of DocsShell and edit its navigation and outline arrays.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Use a bundler for the installed module imports and load the adapter stylesheet.',
            'Replace the example article inside main with page content and keep one shell per page.'
          ]
        }
      }
    },
    {
      name: 'marketing-shell',
      description: 'Public website layout with collapsing site header, hero, feature cards, footer and back-to-top',
      type: 'recipe',
      components: [
        'BackToTop',
        'ButtonLink',
        'Card',
        'CardDescription',
        'CardHeader',
        'CardTitle',
        'Container',
        'Eyebrow',
        'Hero',
        'Icon',
        'Link',
        'RevealGroup',
        'SectionHeader',
        'SiteFooter',
        'SiteFooterGroup',
        'SiteHeader',
        'SkipLink'
      ],
      files: ['docs/consumer-ui-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Mount the public Astro runtime once in the root layout; it collapses the header menu and shows BackToTop.',
            'Import the installed marketing-shell.css once in the application layout.',
            'Wrap each public page in the shell and edit its header, feature and footer arrays.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react'],
          instructions: [
            'Import the adapter foundation, the required component styles, and marketing-shell.css once in the application.',
            'Render page content as children of MarketingShell and edit its header, feature and footer arrays.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Use a bundler for the installed module imports and load the adapter stylesheet.',
            'Replace the example landing content inside main with page content and keep one shell per page.'
          ]
        }
      }
    },
    {
      name: 'dashboard-shell',
      description: 'App frame with sidebar navigation, a tablet rail, a phone drawer, search and a page header',
      type: 'recipe',
      components: [
        'AppHeader',
        'Avatar',
        'Button',
        'Empty',
        'Icon',
        'Illustration',
        'PageHeader',
        'SearchField',
        'Sidebar',
        'SidebarItem',
        'SidebarTrigger',
        'SkipLink'
      ],
      files: ['docs/consumer-ui-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Mount the public Astro runtime once in the root layout; it closes the navigation sheet after a link is followed.',
            'Import the installed dashboard-shell.css once in the application layout.',
            'Wrap each application view in the shell and edit its navigation array.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react'],
          instructions: [
            'Import the adapter foundation, the required component styles, and dashboard-shell.css once in the application.',
            'Render each view as children of DashboardShell and edit its navigation array.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Use a bundler for the installed module imports and load the adapter stylesheet.',
            'Edit the navigation once in the sidebar, then replace the example content inside main.'
          ]
        }
      }
    },
    {
      name: 'validated-form',
      description: 'Form wrapper with native and custom validation, linked error summary and success message',
      type: 'recipe',
      components: [
        'Form',
        'Field',
        'FieldError',
        'Label',
        'Input',
        'NativeSelect',
        'Textarea',
        'Button',
        'ErrorSummary',
        'AmountField',
        'Alert'
      ],
      files: ['docs/consumer-ui-recipes.md']
    },
    {
      name: 'schema-form',
      description: 'Form validated by a Zod, Valibot or ArkType schema with inline field errors and summary',
      type: 'recipe',
      components: [
        'Form',
        'Field',
        'FieldError',
        'Label',
        'Input',
        'Textarea',
        'CharacterCount',
        'Button',
        'ErrorSummary',
        'Alert'
      ],
      files: ['docs/form-recipes.md']
    },
    {
      name: 'form-dialog',
      description:
        'Modal form dialog with error summary and submit, plus a destructive variant for delete confirmation',
      type: 'recipe',
      components: [
        'Dialog',
        'AlertDialog',
        'DialogHeader',
        'DialogTitle',
        'DialogBody',
        'DialogFooter',
        'DialogForm',
        'DialogClose',
        'Field',
        'FieldError',
        'Label',
        'Input',
        'Button',
        'ErrorSummary'
      ],
      files: ['docs/form-recipes.md']
    },
    {
      name: 'captcha-field',
      description: 'Form field slot for a captcha widget like Turnstile with loading, expired and retry states',
      type: 'recipe',
      components: ['Field', 'FieldError', 'Label', 'Spinner', 'Button', 'Form'],
      files: ['docs/form-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          instructions: [
            'Render captcha-field.astro and call bindCaptchaField from captcha-controller.ts in a page script.',
            'Provide the widget mount function and verify the submitted token on the server.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react', 'react', 'react-dom'],
          instructions: [
            'Render CaptchaFieldRecipe inside a client component with a widget mount function and translated labels.',
            'Import Lumen React styles and verify the submitted token on the server.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Import the Elements foundation stylesheet and insert captcha-field.html with unique IDs.',
            'Call bindCaptchaField from captcha-field.ts with your widget mount function and verify tokens on the server.'
          ]
        }
      }
    },
    {
      name: 'question-form',
      description: 'A form that asks one question at a time, with progress and Back and Next buttons',
      type: 'recipe',
      components: ['Button', 'ChoiceList', 'Form', 'Input', 'Progress', 'RadioCard', 'Textarea'],
      files: ['docs/form-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          instructions: [
            'Render question-form.astro with a unique id and your action URL, then replace the sample questions.',
            'Keep data-question on each question, and validate every answer on the server.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react', 'react', 'react-dom'],
          instructions: [
            'Render QuestionForm with your action URL and import the foundation stylesheet once. Update questionCount when you add or remove a question.',
            'Validate every answer on the server.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Import the foundation stylesheet and question-form.ts. Replace the action URL and the sample questions in question-form.html.',
            'Call bindQuestionForm(form) for forms you add later, and validate every answer on the server.'
          ]
        }
      }
    },
    {
      name: 'sentence-form',
      description: 'A short form written as sentences, with the fields inline in the text',
      type: 'recipe',
      components: ['Button', 'FieldError', 'Form', 'Input', 'NativeSelect'],
      files: ['docs/form-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          instructions: [
            'Render sentence-form.astro with a unique id and your action URL.',
            'Validate on the server and return values and errors when the request fails.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react', 'react', 'react-dom'],
          instructions: [
            'Render SentenceForm with your action URL and import the foundation stylesheet once.',
            'Validate on the server and return values and errors when the request fails.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Import the foundation stylesheet and sentence-form.ts. Replace the action URL in sentence-form.html.',
            'Validate on the server. Keep an aria-label on every field, because the sentence around it is not its name.'
          ]
        }
      }
    },
    {
      name: 'workspace-panels',
      description: 'Resizable workspace with independent scrolling, collapsible details and saved widths',
      type: 'recipe',
      components: ['WorkspacePanel', 'Resizable', 'ScrollArea', 'Button'],
      files: ['docs/consumer-ui-recipes.md']
    },
    {
      name: 'operational-records',
      description: 'Responsive records table and edit dialog, with filters, paste and undo in React',
      type: 'recipe',
      components: ['DataTable', 'DropdownMenu', 'Dialog', 'Button'],
      files: ['docs/consumer-ui-recipes.md']
    },
    {
      name: 'review-workflow',
      description: 'Edit form that shows a before and after change review before confirming and submitting',
      type: 'recipe',
      components: ['Form', 'Field', 'ErrorSummary', 'ChangeSummary', 'Button', 'Alert', 'VisuallyHidden'],
      files: ['docs/consumer-ui-recipes.md']
    },
    {
      name: 'import-review',
      description: 'File import review with blocking issues and warnings, per-record change diffs and confirm',
      type: 'recipe',
      components: ['Alert', 'Badge', 'Button', 'Card', 'ChangeSummary', 'Stack'],
      files: ['docs/consumer-ui-recipes.md']
    },
    {
      name: 'record-workspace',
      description: 'Single record detail view with a facts list and a dated history timeline of events',
      type: 'recipe',
      components: ['Badge', 'Card', 'Descriptions', 'FormattedDate', 'Grid', 'Stack', 'Timeline'],
      files: ['docs/consumer-ui-recipes.md']
    },
    {
      name: 'ai-docs',
      type: 'documentation',
      files: ['llms.txt', 'docs/ai-usage.md', 'docs/feature-roadmap.md']
    },
    {
      name: 'figma-design-to-code',
      type: 'documentation',
      files: ['registry/figma-design-map.json', 'docs/figma-design-to-code.md', 'docs/figma.md']
    },
    {
      name: 'interactive-pricing',
      description: 'Pricing section with monthly or annual toggle and three plan cards with select buttons',
      type: 'recipe',
      components: [
        'Badge',
        'Button',
        'Card',
        'CardDescription',
        'CardFooter',
        'CardHeader',
        'CardTitle',
        'FormattedNumber',
        'Grid',
        'Icon',
        'Segmented',
        'Stack',
        'Typography',
        'VisuallyHidden'
      ],
      files: ['docs/visual-interactions.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Mount the public Astro runtime once in the root layout.',
            'The recipe imports its scoped interactive-pricing.css; edit the plans data at the top of the component.',
            'Listen for ui:plan-select to start checkout; the recipe never navigates or charges.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react'],
          instructions: [
            'Import the adapter foundation and required component styles in the application.',
            'Import the installed TSX recipe and its scoped interactive-pricing.css once in the application.',
            'Handle onSelect({ billing, plan }) to start checkout; the recipe never navigates or charges.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Use a bundler for the installed module imports and load the adapter stylesheet.',
            'The markup links its scoped interactive-pricing.css; keep it beside the HTML or move the link to your document head.',
            'Listen for ui:plan-select to start checkout; the recipe never navigates or charges.'
          ]
        }
      }
    },
    {
      name: 'feature-preview',
      description: 'Feature showcase with stage toggle buttons that swap an animated preview card',
      type: 'recipe',
      components: ['Button', 'Card', 'MotionGroup', 'Stack', 'Typography', 'VisualEffect'],
      files: ['docs/visual-interactions.md']
    },
    {
      name: 'guided-onboarding',
      description: 'Multi-step workspace setup wizard with stepper, name field, review step and done state',
      type: 'recipe',
      components: ['Button', 'Card', 'Field', 'FieldError', 'Form', 'Input', 'Label', 'Stack', 'Typography'],
      files: ['docs/visual-interactions.md']
    },
    {
      name: 'command-center',
      description: 'Searchable command list with keyboard navigation and empty state, like a command palette',
      type: 'recipe',
      components: ['Command', 'Input', 'Typography'],
      files: ['docs/visual-interactions.md']
    },
    {
      name: 'media-workspace',
      description: 'Photo editing layout with image preview, inspector panel, tool rail and reorderable filmstrip',
      type: 'recipe',
      components: [
        'MediaThumbnail',
        'MediaFilmstrip',
        'MediaViewport',
        'ImageComparison',
        'Toolbar',
        'Card',
        'Field',
        'Label',
        'Slider',
        'Badge',
        'Button',
        'Progress',
        'ErrorState',
        'Stack'
      ],
      files: ['docs/studio-media-workspaces.md']
    },
    {
      name: 'feedback-board',
      description: 'Public feedback board with idea submission form, sort select, status badges and voting',
      type: 'recipe',
      components: ['Badge', 'Button', 'Card', 'Input', 'Label', 'Select', 'Textarea'],
      dependencies: ['@santi020k/lumen-astro'],
      files: ['docs/consumer-ui-recipes.md'],
      setup: {
        astro: {
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Mount UIPrimitives once in the application layout.',
            'See consumer-ui-recipes.md for lifecycle and callback setup.'
          ]
        }
      }
    },
    {
      name: 'responsive-navigation',
      description: 'Site header whose links collapse into an off-canvas sheet or dropdown panel on small screens',
      type: 'recipe',
      components: ['SiteHeader'],
      dependencies: ['@santi020k/lumen-astro'],
      files: ['docs/consumer-ui-recipes.md'],
      setup: {
        astro: {
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Mount UIPrimitives once in the application layout.',
            'Pass collapse="sheet" (the default) for an off-canvas menu or collapse="panel" for an inline one. See consumer-ui-recipes.md.'
          ]
        }
      }
    },
    {
      name: 'editable-ticket',
      description: 'Event ticket card with inline-editable event name and venue plus undo',
      type: 'recipe',
      components: ['Button', 'Card', 'InlineEdit'],
      files: ['docs/editable-ticket.md'],
      dependencies: ['@santi020k/lumen-astro', '@santi020k/lumen-core'],
      setup: {
        astro: {
          instructions: [
            'Import the copied Astro component. Each instance requires a unique id. Persist committed ui:event-change values in the application.',
            'The ticket composes two InlineEdit fields and owns their controllers, so the default Astro runtime is not required.'
          ]
        }
      }
    },
    {
      name: 'card-detail',
      description: 'Summary card with a view details button that opens a dialog, bottom drawer or side sheet',
      type: 'recipe',
      components: [
        'Button',
        'Card',
        'Dialog',
        'DialogBody',
        'DialogFooter',
        'DialogHeader',
        'DialogTitle',
        'Sheet',
        'Typography'
      ],
      files: ['docs/visual-product-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Mount the public Astro runtime once in the root layout.',
            'Import the installed scoped stylesheet once in the application layout.',
            'The application owns data, asynchronous actions and state updates; see visual-product-recipes.md.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react'],
          instructions: [
            'Import the adapter foundation and required component styles in the application.',
            'Import the installed TSX recipe and its scoped stylesheet once in the application.',
            'Supply application-owned state and callbacks.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Use a bundler for the installed module imports and load the adapter stylesheet.',
            'Give each recipe instance unique IDs and connect application-owned state.'
          ]
        }
      }
    },
    {
      name: 'metric-card',
      description: 'Single KPI card with animated value, trend badge, sparkline and loading, stale and error states',
      type: 'recipe',
      components: ['AnimatedNumber', 'Badge', 'Button', 'Card', 'Skeleton', 'Sparkline', 'Stat'],
      files: ['docs/visual-product-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Mount the public Astro runtime once in the root layout.',
            'Import the installed scoped stylesheet once in the application layout.',
            'The application owns data, asynchronous actions and state updates; see visual-product-recipes.md.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react'],
          instructions: [
            'Import the adapter foundation and required component styles in the application.',
            'Import the installed TSX recipe and its scoped stylesheet once in the application.',
            'Supply application-owned state and callbacks.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Use a bundler for the installed module imports and load the adapter stylesheet.',
            'Give each recipe instance unique IDs and connect application-owned state.'
          ]
        }
      }
    },
    {
      name: 'task-progress',
      description: 'Background task status card with progress bar, status badge and cancel or retry actions',
      type: 'recipe',
      components: ['Badge', 'Button', 'Card', 'Progress', 'Typography'],
      files: ['docs/visual-product-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          runtime: '@santi020k/lumen-astro/runtime',
          instructions: [
            'Mount the public Astro runtime once in the root layout.',
            'Import the installed scoped stylesheet once in the application layout.',
            'The application owns data, asynchronous actions and state updates; see visual-product-recipes.md.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react'],
          instructions: [
            'Import the adapter foundation and required component styles in the application.',
            'Import the installed TSX recipe and its scoped stylesheet once in the application.',
            'Supply application-owned state and callbacks.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Use a bundler for the installed module imports and load the adapter stylesheet.',
            'Give each recipe instance unique IDs and connect application-owned state.'
          ]
        }
      }
    },
    {
      name: 'records-workbench',
      description: 'Editable data table with saved views, column resize and pinning, and reviewed inline edits',
      type: 'recipe',
      components: ['DataTable', 'Button', 'Field', 'Input', 'ChangeSummary'],
      files: ['docs/workbench-recipes.md'],
      dependencies: ['@santi020k/lumen-react'],
      setup: {
        react: {
          dependencies: ['@santi020k/lumen-react', 'react', 'react-dom'],
          instructions: [
            'Use the installed editable recipe and its setup notes. Keep persistence, network access and authorization application-owned.',
            'Import the matching adapter foundation and the recipe styles once.'
          ]
        }
      }
    },
    {
      name: 'ai-workbench',
      description: 'AI chat interface with streaming replies, reasoning, tool steps, sources, approvals and uploads',
      type: 'recipe',
      components: [
        'PromptComposer',
        'StreamMessage',
        'MessageScroller',
        'ToolActivity',
        'ApprovalCard',
        'SourceCitation',
        'Reasoning',
        'MessageActions',
        'PromptSuggestions'
      ],
      files: ['docs/workbench-recipes.md'],
      dependencies: ['@santi020k/lumen-react'],
      setup: {
        react: {
          dependencies: ['@santi020k/lumen-react', 'react', 'react-dom'],
          instructions: [
            'Use the installed editable recipe and its setup notes. Keep persistence, network access and authorization application-owned.',
            'Import the matching adapter foundation and the recipe styles once.'
          ]
        }
      }
    },
    {
      name: 'collection-movement',
      description: 'Folder tree with move controls and drag handles to reorder items and move them into folders',
      type: 'recipe',
      components: ['Button', 'Card', 'Tree'],
      files: ['docs/workbench-recipes.md'],
      dependencies: ['@santi020k/lumen-react', '@santi020k/lumen-core'],
      setup: {
        react: {
          dependencies: ['@santi020k/lumen-react', 'react', 'react-dom', '@santi020k/lumen-core'],
          instructions: [
            'Use the installed editable recipe and its setup notes. Keep persistence, network access and authorization application-owned.',
            'Import the matching adapter foundation and the recipe styles once.'
          ]
        }
      }
    },
    {
      name: 'recoverable-form',
      description: 'Multi-step project request with optional local drafts, validation and retry',
      type: 'recipe',
      components: [
        'Alert',
        'Button',
        'Card',
        'CardContent',
        'CardDescription',
        'CardHeader',
        'CardTitle',
        'Checkbox',
        'Descriptions',
        'ErrorSummary',
        'Field',
        'FieldError',
        'Form',
        'Input',
        'Label',
        'RadioGroup',
        'Stepper',
        'Textarea'
      ],
      files: ['docs/consumer-ui-recipes.md'],
      setup: {
        react: {
          dependencies: ['@santi020k/lumen-react'],
          instructions: [
            'Import the React foundation once. Replace the sample onCheckName and onSubmit handlers.',
            'Assign a separate draftId per account and form. Limit draftFields to non-sensitive answers.',
            'Use onDirtyChange with your router to guard in-app navigation.'
          ]
        }
      }
    },
    {
      name: 'adaptive-overlay',
      description: 'Button-triggered dialog that is centered on wide screens and a bottom drawer on phones',
      type: 'recipe',
      components: [
        'Button',
        'Dialog',
        'DialogBody',
        'DialogClose',
        'DialogHeader',
        'DialogTitle',
        'Input',
        'Label',
        'Link'
      ],
      files: ['packages/lumen/templates/astro/adaptive-overlay/src/lumen/adaptive-overlay.astro'],
      dependencies: ['@santi020k/lumen-astro'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          instructions: [
            'Use the installed editable recipe and its setup notes. Keep persistence, network access and authorization application-owned.',
            'Import the matching adapter foundation and the recipe styles once.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react', 'react', 'react-dom'],
          instructions: [
            'Use the installed editable recipe and its setup notes. Keep persistence, network access and authorization application-owned.',
            'Import the matching adapter foundation and the recipe styles once.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            'Use the installed editable recipe and its setup notes. Keep persistence, network access and authorization application-owned.',
            'Import the matching adapter foundation and the recipe styles once.'
          ]
        }
      }
    },
    {
      name: 'tauri-ai-workbench',
      description: 'Desktop AI chat for Tauri v2 with a Rust streaming backend, cancel, tool steps and approvals',
      type: 'recipe',
      components: [
        'Alert',
        'ApprovalCard',
        'Badge',
        'Button',
        'Card',
        'Empty',
        'Message',
        'MessageActions',
        'MessageScroller',
        'PromptComposer',
        'PromptSuggestions',
        'Reasoning',
        'SourceCitation',
        'Stack',
        'StreamMessage',
        'ToolActivity'
      ],
      files: ['docs/workbench-recipes.md'],
      dependencies: ['@santi020k/lumen-react', '@tauri-apps/api'],
      setup: {
        react: {
          dependencies: ['@santi020k/lumen-react', '@tauri-apps/api', 'react', 'react-dom'],
          instructions: [
            'Import @santi020k/lumen-react/styles.css once in your Tauri frontend entry and pass { Channel, invoke } from @tauri-apps/api/core to TauriAIWorkbench.',
            'Copy src/lumen/tauri-ai-commands.rs into src-tauri/src/lumen_ai.rs, manage CancellationRegistry, and register the three Tauri commands in generate_handler![...].',
            'Merge src/lumen/tauri-ai-capability.json into src-tauri/capabilities/ and keep filesystem, model credentials, and side effects gated behind explicit approvals in Rust.'
          ]
        }
      }
    },
    {
      name: 'hosted-payment-fields',
      description: 'Theme helper that styles Stripe or other hosted card payment fields to match your app',
      type: 'recipe',
      components: ['Alert', 'Button', 'Card', 'FormattedNumber', 'Separator', 'Stack'],
      files: ['docs/consumer-ui-recipes.md'],
      setup: {
        astro: {
          dependencies: ['@santi020k/lumen-astro'],
          instructions: [
            "Load your payment provider's script and mount its hosted fields yourself. The helper never loads a provider or sees card data.",
            'Pass toStripeAppearance(resolveLumenPaymentTheme(container)) as the Elements appearance, and call elements.update({ appearance }) from observeLumenPaymentTheme when the theme changes.',
            'Resolve the theme in a client script after the Lumen stylesheet loads, and serve custom fonts to the provider from an https URL.'
          ]
        },
        react: {
          dependencies: ['@santi020k/lumen-react'],
          instructions: [
            "Load your payment provider's script and mount its hosted fields yourself. The helper never loads a provider or sees card data.",
            'Pass toStripeAppearance(resolveLumenPaymentTheme(container)) as the Elements appearance, and call elements.update({ appearance }) from observeLumenPaymentTheme when the theme changes.',
            'Resolve the theme in an effect after the Lumen stylesheet loads, and serve custom fonts to the provider from an https URL.'
          ]
        },
        elements: {
          dependencies: ['@santi020k/lumen-elements'],
          instructions: [
            "Load your payment provider's script and mount its hosted fields yourself. The helper never loads a provider or sees card data.",
            'Pass toStripeAppearance(resolveLumenPaymentTheme(container)) as the Elements appearance, and call elements.update({ appearance }) from observeLumenPaymentTheme when the theme changes.',
            'Resolve the theme after defineLumenElements() and the stylesheet load, and serve custom fonts to the provider from an https URL.'
          ]
        }
      }
    }
  ],
  components: [
    {
      name: 'Accordion',
      type: 'component',
      description: 'Stacks collapsible content sections as cards or a compact flush list.',
      category: 'Layout',
      files: ['packages/astro/components/Accordion.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Alert',
      type: 'component',
      description: 'Surfaces contextual status messages.',
      category: 'Feedback',
      files: ['packages/astro/components/Alert.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'AlertDialog',
      type: 'component',
      description: 'Confirms destructive or high-commitment actions.',
      category: 'Overlays',
      files: [
        'packages/astro/components/Button.astro',
        'packages/astro/components/AlertDialog.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Button', 'styles', 'runtime']
    },
    {
      name: 'Agenda',
      type: 'component',
      description: 'Lists upcoming appointments, tasks, or dated events.',
      category: 'Data display',
      files: ['packages/astro/components/Agenda.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'AppHeader',
      type: 'component',
      description: 'Frames an application top bar with a sidebar trigger, title, status, and actions.',
      category: 'Navigation',
      files: ['packages/astro/components/AppHeader.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'AspectRatio',
      type: 'component',
      description: 'Keeps media and embeds in a predictable ratio.',
      category: 'Layout',
      files: ['packages/astro/components/AspectRatio.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Attachment',
      type: 'component',
      description: 'Displays a file attachment with metadata.',
      category: 'Data display',
      files: ['packages/astro/components/Attachment.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'AttachmentList',
      type: 'component',
      description: 'Groups file rows with independent actions.',
      category: 'Data display',
      files: ['packages/astro/components/AttachmentList.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'AttachmentPreview',
      type: 'component',
      description: 'Previews browser-owned images with localized fallback states.',
      category: 'Data display',
      files: ['packages/astro/components/AttachmentPreview.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Autocomplete',
      type: 'component',
      description: 'Captures searchable text connected to suggestions.',
      category: 'Forms',
      files: ['packages/astro/components/Autocomplete.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Avatar',
      type: 'component',
      description: 'Represents a person, team, or entity.',
      category: 'Data display',
      files: ['packages/astro/components/Avatar.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Backdrop',
      type: 'component',
      description: 'Adds a token-aware ambient pattern behind meaningful content.',
      category: 'Brand',
      files: [
        'packages/astro/components/Backdrop.astro',
        'packages/astro/styles/lumen.css',
        'packages/react/src/components.tsx'
      ],
      dependencies: ['styles']
    },
    {
      name: 'BackToTop',
      type: 'component',
      description: 'Returns user to the top of the page.',
      category: 'Navigation',
      files: ['packages/astro/components/BackToTop.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Badge',
      type: 'component',
      description: 'Labels status, type, plan, or count information.',
      category: 'Data display',
      files: ['packages/astro/components/Badge.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Banner',
      type: 'component',
      description: 'Displays a page-wide notice and reserves space above sticky navigation.',
      category: 'Feedback',
      files: [
        'packages/core/src/banner.ts',
        'packages/astro/components/Banner.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'BarChart',
      type: 'component',
      description: 'Compares categorical or discrete-period values with grouped and stacked bars.',
      category: 'Data display',
      files: [
        'packages/astro/components/BarChart.astro',
        'packages/astro/components/Chart.astro',
        'packages/astro/components/ChartDatumActions.astro',
        'packages/astro/runtime/chart-actions.ts',
        'packages/astro/runtime/controllers/chart-activation.ts',
        'packages/astro/runtime/UIPrimitives.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Button', 'Chart', 'styles']
    },
    {
      name: 'Breadcrumb',
      type: 'component',
      description: 'Shows page hierarchy and parent navigation.',
      category: 'Navigation',
      files: ['packages/astro/components/Breadcrumb.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Bubble',
      type: 'component',
      description: 'Frames chat messages and short comments.',
      category: 'Data display',
      files: ['packages/astro/components/Bubble.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Button',
      type: 'component',
      description: 'Triggers primary, secondary, destructive, and quiet actions.',
      category: 'Actions',
      contract: {
        imports: {
          astro: "import Button from '@santi020k/lumen-astro/components/Button.astro'",
          react: "import { Button } from '@santi020k/lumen-react/components/button'",
          elements: "import { defineLumenButton } from '@santi020k/lumen-elements/components/button'"
        },
        usage: {
          astro: '<Button type="submit">Save</Button>',
          react: '<Button type="submit">Save</Button>',
          elements: '<lumen-button>Save</lumen-button>'
        },
        props: [
          {
            name: 'variant',
            type: 'default | destructive | ghost | link | outline | secondary | soft | dashed | raised | wave | iris | orbit | shine | launch',
            default: 'default'
          },
          {
            name: 'shape',
            type: 'pill'
          },
          {
            name: 'size',
            type: 'default | sm | lg | icon',
            default: 'default'
          },
          {
            name: 'tone',
            type: 'danger | success'
          },
          {
            name: 'loading',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'liquid',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'orbit',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'shine',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'launch',
            type: 'boolean',
            default: 'false'
          }
        ],
        composition: [
          'Give icon-only buttons an accessible name.',
          'Mix orbit, shine and launch independently with any button variant.',
          'Put a TextRoll inside the button for a rolling label, and place the launch icon after the label.',
          'Register the custom element with defineLumenButton() before use.',
          'Load UIPrimitives for Astro loading and liquid interactions.'
        ]
      },
      files: ['packages/astro/components/Button.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'ButtonGroup',
      type: 'component',
      description: 'Groups related button actions.',
      category: 'Actions',
      files: [
        'packages/astro/components/Button.astro',
        'packages/astro/components/ButtonGroup.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Button', 'styles']
    },
    {
      name: 'Calendar',
      type: 'component',
      description: 'Presents a calendar surface for date selection.',
      category: 'Forms',
      files: [
        'packages/astro/components/Calendar.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Callout',
      type: 'component',
      description:
        'Highlights an important explanation, caveat, or instruction within page content, with an optional label.',
      category: 'Feedback',
      files: ['packages/astro/components/Callout.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Card',
      type: 'component',
      description: 'Frames a focused item, metric, plan, or form.',
      category: 'Layout',
      files: ['packages/astro/components/Card.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'CardContent',
      type: 'component',
      description: 'Provides the main content region inside a card.',
      category: 'Layout',
      files: ['packages/astro/components/CardContent.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Card', 'styles']
    },
    {
      name: 'CardDescription',
      type: 'component',
      description: 'Adds supporting copy to a card header.',
      category: 'Layout',
      files: ['packages/astro/components/CardDescription.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Card', 'styles']
    },
    {
      name: 'CardFooter',
      type: 'component',
      description: 'Groups actions at the end of a card.',
      category: 'Layout',
      files: ['packages/astro/components/CardFooter.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Card', 'styles']
    },
    {
      name: 'CardHeader',
      type: 'component',
      description: 'Groups introductory content at the start of a card.',
      category: 'Layout',
      files: ['packages/astro/components/CardHeader.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Card', 'styles']
    },
    {
      name: 'CardTitle',
      type: 'component',
      description: 'Provides a semantic card title with a stable styling hook.',
      category: 'Layout',
      files: ['packages/astro/components/CardTitle.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Card', 'styles']
    },
    {
      name: 'Carousel',
      type: 'component',
      description: 'Displays a horizontal sequence of slides.',
      category: 'Layout',
      files: [
        'packages/astro/components/Carousel.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'CharacterCount',
      type: 'component',
      description: 'Shows the characters left for an input or textarea and announces politely only at thresholds.',
      category: 'Forms',
      files: [
        'packages/astro/components/CharacterCount.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Chart',
      type: 'component',
      description: 'Frames metric headers, SVG plots, and captions for lightweight data visualization.',
      category: 'Data display',
      files: ['packages/astro/components/Chart.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Checkbox',
      type: 'component',
      description: 'Captures a binary form value.',
      category: 'Forms',
      files: ['packages/astro/components/Checkbox.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'CheckboxCard',
      type: 'component',
      description:
        'Presents a descriptive checkbox choice with native form behavior and a visible selection indicator.',
      category: 'Forms',
      files: ['packages/astro/components/CheckboxCard.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'CheckboxGroup',
      type: 'component',
      description: 'Groups related checkbox choices under one legend.',
      category: 'Forms',
      files: ['packages/astro/components/CheckboxGroup.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Checkbox', 'styles']
    },
    {
      name: 'Collapsible',
      type: 'component',
      description: 'Shows and hides one optional content region.',
      category: 'Layout',
      files: ['packages/astro/components/Collapsible.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Code',
      type: 'component',
      description: 'Renders inline code and framed code blocks with theme-aware palettes.',
      category: 'Data display',
      files: [
        'packages/astro/components/Code.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'CodeTabs',
      type: 'component',
      description: 'Groups related code examples into accessible, persistent tabs.',
      category: 'Data display',
      files: [
        'packages/astro/components/CodeTabs.astro',
        'packages/astro/components/Code.astro',
        'packages/astro/components/Tabs.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Code', 'Tabs', 'styles', 'runtime']
    },
    {
      name: 'Combobox',
      type: 'component',
      description: 'Combines text entry and option selection.',
      category: 'Forms',
      files: [
        'packages/astro/components/Combobox.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Container',
      type: 'component',
      description: 'Centers page content within responsive gutters and a maximum width.',
      category: 'Layout',
      files: ['packages/astro/components/Container.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'CopyButton',
      type: 'component',
      description: 'Copies arbitrary text or the content of another element with accessible feedback.',
      category: 'Actions',
      contract: {
        imports: {
          astro: "import { CopyButton } from '@santi020k/lumen-astro'"
        },
        usage: {
          astro:
            '<CopyButton value="https://example.com" variant="default">Copy link<span slot="copied">Copied!</span><span slot="error">Try again</span></CopyButton>'
        },
        props: [
          {
            name: 'value',
            type: 'string'
          },
          {
            name: 'target',
            type: 'string'
          },
          {
            name: 'variant',
            type: 'Button variant',
            default: 'outline'
          },
          {
            name: 'size',
            type: 'default | sm | lg | icon',
            default: 'default'
          },
          {
            name: 'resetAfter',
            type: 'number',
            default: '2000'
          },
          {
            name: 'toast',
            type: 'boolean',
            default: 'false'
          }
        ],
        events: ['ui:copy-success', 'ui:copy-error'],
        slots: ['default (idle)', 'copied', 'error'],
        runtime: 'Mount the default export from @santi020k/lumen-astro/runtime once above the component.',
        stylingParts: ['copy-button', 'copy-idle', 'copy-copied', 'copy-error'],
        tokens: ['brand-solid', 'line', 'surface-muted', 'ink']
      },
      files: [
        'packages/astro/components/CopyButton.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Command',
      type: 'component',
      description: 'Builds command palettes and filterable action lists.',
      category: 'Navigation',
      files: [
        'packages/astro/components/Input.astro',
        'packages/astro/components/Command.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Input', 'styles', 'runtime']
    },
    {
      name: 'ContextNavigation',
      type: 'component',
      description: 'Pairs a stable scope selector or identity with horizontally scrollable contextual links.',
      category: 'Navigation',
      files: ['packages/astro/components/ContextNavigation.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['NavigationMenu', 'styles']
    },
    {
      name: 'ContextMenu',
      type: 'component',
      description: 'Provides contextual actions for a selected object.',
      category: 'Overlays',
      files: [
        'packages/astro/components/ContextMenu.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'ColorPicker',
      type: 'component',
      description: 'Captures a color token or brand swatch value.',
      category: 'Forms',
      files: ['packages/astro/components/ColorPicker.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'DataTable',
      type: 'component',
      description: 'Styles dense tabular data and records.',
      category: 'Data display',
      files: [
        'packages/astro/components/DataTable.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DatePicker',
      type: 'component',
      description: 'Provides a styled date input.',
      category: 'Forms',
      files: ['packages/astro/components/DatePicker.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'DateRangePicker',
      type: 'component',
      description: 'Groups start and end date controls for range selection.',
      category: 'Forms',
      files: [
        'packages/astro/components/DatePicker.astro',
        'packages/astro/components/DateRangePicker.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['DatePicker', 'styles']
    },
    {
      name: 'Dialog',
      type: 'component',
      description: 'Presents modal content for focused tasks.',
      category: 'Overlays',
      files: [
        'packages/astro/components/Button.astro',
        'packages/astro/components/Dialog.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Button', 'styles', 'runtime']
    },
    {
      name: 'DialogHeader',
      type: 'component',
      description: 'Groups the dialog title and description.',
      category: 'Overlays',
      files: ['packages/astro/components/DialogHeader.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'DialogTitle',
      type: 'component',
      description: 'Provides a semantic heading for dialog labeling.',
      category: 'Overlays',
      files: ['packages/astro/components/DialogTitle.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'DialogBody',
      type: 'component',
      description: 'Scrolls long task content while keeping actions visible.',
      category: 'Overlays',
      files: ['packages/astro/components/DialogBody.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'DialogFooter',
      type: 'component',
      description: 'Keeps dialog actions outside the scrolling body.',
      category: 'Overlays',
      files: ['packages/astro/components/DialogFooter.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'DialogClose',
      type: 'component',
      description: 'Closes the enclosing dialog through an accessible button.',
      category: 'Overlays',
      files: [
        'packages/astro/components/DialogClose.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/components/Button.astro',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'Button', 'runtime']
    },
    {
      name: 'DialogForm',
      type: 'component',
      description: "Submits a dialog's form, keeps the dialog open on errors, and closes it on success.",
      category: 'Overlays',
      files: [
        'packages/core/src/dialog-form.ts',
        'packages/astro/components/DialogForm.astro',
        'packages/astro/components/Form.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Form', 'styles', 'runtime']
    },
    {
      name: 'Direction',
      type: 'component',
      description: 'Deprecated on the web: set the dir attribute instead. Sets the text direction of a subtree.',
      category: 'Layout',
      files: ['packages/astro/components/Direction.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Drawer',
      type: 'component',
      description: 'Slides in supporting navigation, filters, or task panels.',
      category: 'Overlays',
      files: [
        'packages/astro/components/Button.astro',
        'packages/astro/components/Drawer.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Button', 'styles', 'runtime']
    },
    {
      name: 'DropdownMenu',
      type: 'component',
      description: 'Shows compact actions from a trigger.',
      category: 'Overlays',
      files: [
        'packages/astro/components/Button.astro',
        'packages/astro/components/DropdownMenu.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Button', 'styles', 'runtime']
    },
    {
      name: 'Empty',
      type: 'component',
      description: 'Explains an empty state and next action.',
      category: 'Feedback',
      files: ['packages/astro/components/Empty.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'ErrorState',
      type: 'component',
      description:
        'Explains why primary content is unavailable, including a missing page, and provides an application-owned recovery path.',
      category: 'Feedback',
      files: [
        'packages/core/src/error-state.ts',
        'packages/astro/components/ErrorState.astro',
        'packages/astro/components/Illustration.astro',
        'packages/astro/styles/lumen.css',
        'docs/error-handling.md'
      ],
      dependencies: ['ButtonLink', 'Illustration', 'styles']
    },
    {
      name: 'ErrorSummary',
      type: 'component',
      description: 'Summarizes form errors and links people back to invalid controls.',
      category: 'Forms',
      files: ['packages/astro/components/ErrorSummary.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Eyebrow',
      type: 'component',
      description: 'Small heading or eyebrow text.',
      category: 'Data display',
      files: ['packages/astro/components/Eyebrow.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'FeatureGrid',
      type: 'component',
      description:
        'Lists product features in a responsive grid with an optional icon or index, a title, a description, and a link.',
      category: 'Layout',
      files: [
        'packages/core/src/content-lists.ts',
        'packages/astro/components/FeatureGrid.astro',
        'packages/astro/components/FeatureGridItem.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'Field',
      type: 'component',
      description: 'Groups labels, controls, descriptions, and errors.',
      category: 'Forms',
      files: [
        'packages/astro/components/Input.astro',
        'packages/astro/components/Label.astro',
        'packages/astro/components/FieldError.astro',
        'packages/astro/components/Field.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Input', 'Label', 'styles']
    },
    {
      name: 'FieldError',
      type: 'component',
      description: 'Displays an error connected to a form control.',
      category: 'Forms',
      files: ['packages/astro/components/FieldError.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Field', 'styles']
    },
    {
      name: 'FloatingBadge',
      type: 'component',
      description:
        'Pins a notification count or short label over a corner of its positioned parent, such as an icon button or avatar.',
      category: 'Data display',
      files: ['packages/astro/components/FloatingBadge.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Form',
      type: 'component',
      description: 'Adds consistent validation and submission state to a native form.',
      category: 'Forms',
      files: [
        'packages/astro/components/Form.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'FormattedDate',
      type: 'component',
      description: 'Displays a formatted date.',
      category: 'Data display',
      files: ['packages/astro/components/FormattedDate.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'FormattedNumber',
      type: 'component',
      description:
        'Formats a number, amount, percentage, or measurement with Intl.NumberFormat and keeps the raw value machine-readable.',
      category: 'Data display',
      files: [
        'packages/core/src/status-display.ts',
        'packages/astro/components/FormattedNumber.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'Graphic',
      type: 'component',
      description: 'Frames custom artwork in a token-aware glow, grid, or orbit graphic.',
      category: 'Brand',
      files: [
        'packages/astro/components/Graphic.astro',
        'packages/astro/styles/lumen.css',
        'packages/react/src/components.tsx'
      ],
      dependencies: ['styles']
    },
    {
      name: 'HeadingAnchor',
      type: 'component',
      description: 'Adds a permalink and copy-link control beside a section heading.',
      category: 'Navigation',
      files: [
        'packages/astro/components/HeadingAnchor.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Hero',
      type: 'component',
      description: 'Opens a landing page with an eyebrow, title, description, actions, footnote, and optional media.',
      category: 'Layout',
      files: [
        'packages/core/src/headers.ts',
        'packages/astro/components/Hero.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Eyebrow', 'styles']
    },
    {
      name: 'HoverCard',
      type: 'component',
      description: 'Shows extra context on hover and focus.',
      category: 'Overlays',
      files: [
        'packages/astro/components/HoverCard.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Icon',
      type: 'component',
      description: 'Renders Lucide icons with Lumen sizing and accessibility defaults.',
      category: 'Data display',
      files: ['packages/astro/components/Icon.astro', 'packages/astro/styles/lumen.css', 'packages/core/src/icons.ts'],
      dependencies: ['styles']
    },
    {
      name: 'Image',
      type: 'component',
      description:
        'Displays a responsive image with a chosen fit and corner radius, using Astro, Next.js or browser-native optimization.',
      category: 'Data display',
      files: ['packages/astro/components/Image.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'DeviceFrame',
      type: 'component',
      description:
        'Frames images, HTML, and fixed-viewport iframe demos in detailed iPhone, Pixel, iMac, MacBook Pro, and generic device silhouettes.',
      category: 'Data display',
      files: [
        'packages/astro/components/DeviceFrame.astro',
        'packages/astro/styles/lumen.css',
        'packages/react/src/device-frame.tsx',
        'packages/elements/src/components/device-frame.ts'
      ],
      dependencies: ['styles']
    },
    {
      name: 'ImageComparison',
      type: 'component',
      description: 'Compares two media treatments with an accessible reveal control.',
      category: 'Data display',
      files: ['packages/astro/components/ImageComparison.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'MediaViewport',
      type: 'component',
      description: 'Inspects application-owned media with bounded zoom, pan and keyboard alternatives.',
      category: 'Data display',
      files: [
        'packages/astro/components/MediaViewport.astro',
        'packages/astro/components/Button.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Button', 'styles', 'runtime']
    },
    {
      name: 'MediaThumbnail',
      type: 'component',
      description: 'Selects application-owned media with visible labels and pressed selection.',
      category: 'Data display',
      files: [
        'packages/astro/components/MediaThumbnail.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/components/Button.astro',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'Button', 'runtime']
    },
    {
      name: 'MediaFilmstrip',
      type: 'component',
      description: 'Groups ordered media thumbnails and a localized selection summary.',
      category: 'Data display',
      files: ['packages/astro/components/MediaFilmstrip.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Illustration',
      type: 'component',
      description: 'Renders a built-in semantic empty, success, error, or offline illustration.',
      category: 'Feedback',
      files: [
        'packages/astro/components/Illustration.astro',
        'packages/astro/styles/lumen.css',
        'packages/react/src/components.tsx'
      ],
      dependencies: ['styles']
    },
    {
      name: 'InlineEdit',
      type: 'component',
      description:
        'Edits one value in place: an Edit button swaps the value for a labelled field with Save and Cancel, validates native constraints, and returns focus to Edit.',
      category: 'Forms',
      contract: {
        imports: {
          astro: "import { InlineEdit } from '@santi020k/lumen-astro'"
        },
        usage: {
          astro: '<InlineEdit label="Project name" name="projectName" value="Atlas" required maxLength={80} />'
        },
        props: [
          {
            name: 'label',
            type: 'string',
            required: true
          },
          {
            name: 'value',
            type: 'string',
            default: "''"
          },
          {
            name: 'name',
            type: 'string'
          },
          {
            name: 'required',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'maxLength',
            type: 'number'
          },
          {
            name: 'pattern',
            type: 'string'
          },
          {
            name: 'placeholder',
            type: 'string'
          },
          {
            name: 'multiline',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'headingLevel',
            type: '1 | 2 | 3 | 4 | 5 | 6'
          },
          {
            name: 'labels',
            type: 'Partial<LumenInlineEditLabels>'
          }
        ],
        events: ['ui:inline-edit-change'],
        runtime:
          'Mount the default export from @santi020k/lumen-astro/runtime once above the component. Listen for the cancelable ui:inline-edit-change event and persist detail.value in the application. Call preventDefault() to keep the field open, or detail.revert() to restore the previous value when a later request fails.',
        stylingParts: [
          'inline-edit',
          'inline-edit-view',
          'inline-edit-value',
          'inline-edit-trigger',
          'inline-edit-editor',
          'inline-edit-control',
          'inline-edit-error',
          'inline-edit-actions'
        ],
        tokens: ['ink', 'ink-muted', 'danger']
      },
      files: [
        'packages/core/src/inline-edit.ts',
        'packages/astro/components/InlineEdit.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Button', 'Field', 'FieldError', 'Input', 'Label', 'Textarea', 'styles', 'runtime']
    },
    {
      name: 'Input',
      type: 'component',
      description: 'Captures short text, email, password, search, or numeric values.',
      category: 'Forms',
      files: ['packages/astro/components/Input.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'InputGroup',
      type: 'component',
      description: 'Combines inputs with prefixes, suffixes, or controls.',
      category: 'Forms',
      files: [
        'packages/astro/components/Input.astro',
        'packages/astro/components/InputGroup.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Input', 'styles']
    },
    {
      name: 'InputOTP',
      type: 'component',
      description: 'Collects one-time passcodes and verification codes.',
      category: 'Forms',
      files: [
        'packages/astro/components/InputOTP.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'SeatMap',
      type: 'component',
      description:
        'Picks seats or shows how full a place is: cinema rows, a theater arc, a plane or bus cabin, or round tables, drawn as dots over native checkboxes.',
      category: 'Forms',
      contract: {
        imports: {
          astro: "import { SeatMap } from '@santi020k/lumen-astro'",
          react: "import { SeatMap } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro:
            '<SeatMap label="Choose your seats" name="seats" layout="rows" plan={\'ooo xxoo\\nooo oooo\'} max={4} />',
          react:
            '<SeatMap label="Choose your seats" name="seats" plan={\'ooo xxoo\\nooo oooo\'} max={4} onValueChange={selected => setSeats(selected)} />',
          elements:
            '<lumen-seat-map label="Choose your seats" name="seats" max="4" plan="ooo xxoo&#10;ooo oooo"></lumen-seat-map>'
        },
        props: [
          {
            name: 'label',
            type: 'string',
            required: true
          },
          {
            name: 'sections',
            type: 'readonly LumenSeatSection[]'
          },
          {
            name: 'rows',
            type: 'readonly LumenSeatRow[]'
          },
          {
            name: 'plan',
            type: 'string'
          },
          {
            name: 'capacity',
            type: 'LumenSeatCapacityOptions'
          },
          {
            name: 'layout',
            type: "'rows' | 'arc' | 'cabin' | 'tables'",
            default: "'rows'"
          },
          {
            name: 'tiers',
            type: 'readonly LumenSeatTier[]'
          },
          {
            name: 'name',
            type: 'string'
          },
          {
            name: 'max',
            type: 'number'
          },
          {
            name: 'defaultValue',
            type: 'readonly string[]'
          },
          {
            name: 'readOnly',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'required',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'stage',
            type: 'string | false'
          },
          {
            name: 'showKey',
            type: 'boolean',
            default: 'true'
          },
          {
            name: 'showSummary',
            type: 'boolean',
            default: 'true'
          },
          {
            name: 'size',
            type: "'sm' | 'md' | 'lg'",
            default: "'md'"
          },
          {
            name: 'labels',
            type: 'Partial<LumenSeatMapLabels>'
          }
        ],
        events: ['ui:seat-map-change'],
        runtime:
          'Mount the default export from @santi020k/lumen-astro/runtime once above the component. Seats are native checkboxes that submit under name without it; the runtime adds arrow keys, the maximum, the live summary and the ui:seat-map-change event with detail.selected. Check every seat again on the server before booking it.',
        stylingParts: ['seat-map', 'seat-map-viewport', 'seat-map-plan', 'seat-map-key', 'seat-map-summary'],
        tokens: ['ink', 'ink-soft', 'ink-muted', 'surface', 'line', 'brand', 'brand-solid', 'on-brand', 'accent']
      },
      files: [
        'packages/core/src/seat-map.ts',
        'packages/core/src/seat-map-controller.ts',
        'packages/astro/components/SeatMap.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'InstallCommand',
      type: 'component',
      description:
        'Shows a one-line install or setup command with a copy action that copies the command without its prompt.',
      category: 'Data display',
      files: [
        'packages/astro/components/InstallCommand.astro',
        'packages/react/src/install-command.tsx',
        'packages/elements/src/components/install-command.ts',
        'packages/core/src/terminal.ts',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['CopyButton', 'styles', 'runtime']
    },
    {
      name: 'Item',
      type: 'component',
      description: 'Creates a compact row for lists and search results.',
      category: 'Data display',
      files: ['packages/astro/components/Item.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'KanbanBoard',
      type: 'component',
      description: 'Organizes controlled workflow columns and emits accessible move requests.',
      category: 'Layout',
      files: [
        'packages/astro/components/KanbanBoard.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'KanbanColumn',
      type: 'component',
      description: 'Defines a named destination inside a controlled Kanban board.',
      category: 'Layout',
      files: ['packages/astro/components/KanbanColumn.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Kbd',
      type: 'component',
      description: 'Displays keyboard shortcuts.',
      category: 'Data display',
      files: ['packages/astro/components/Kbd.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Label',
      type: 'component',
      description: 'Labels form controls with consistent spacing.',
      category: 'Forms',
      files: [
        'packages/astro/components/Input.astro',
        'packages/astro/components/Label.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Input', 'styles']
    },
    {
      name: 'Link',
      type: 'component',
      description: 'Styles inline text navigation as a native anchor, with an optional new-tab treatment.',
      category: 'Navigation',
      files: ['packages/astro/components/Link.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'LineChart',
      type: 'component',
      description: 'Shows ordered trends, multiple series, missing-value gaps, areas, markers, and reference values.',
      category: 'Data display',
      files: [
        'packages/astro/components/LineChart.astro',
        'packages/astro/components/Chart.astro',
        'packages/astro/internal/ChartInspection.astro',
        'packages/astro/components/ChartDatumActions.astro',
        'packages/astro/runtime/chart-actions.ts',
        'packages/astro/runtime/controllers/chart-activation.ts',
        'packages/astro/runtime/UIPrimitives.astro',
        'packages/astro/runtime/controllers/charts.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Chart', 'Button', 'styles']
    },
    {
      name: 'ListBox',
      type: 'component',
      description: 'Presents a visible single- or multi-select option list.',
      category: 'Forms',
      files: [
        'packages/astro/components/ListBox.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'LoadMore',
      type: 'component',
      description: 'Requests the next page of a feed with a button or infinite scroll, and announces what was added.',
      category: 'Navigation',
      files: [
        'packages/astro/components/LoadMore.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Marker',
      type: 'component',
      description:
        'Deprecated: use Badge with dot, or StatusDot beside plain text. Shows a colored dot before a short status.',
      category: 'Data display',
      files: ['packages/astro/components/Marker.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Menubar',
      type: 'component',
      description: 'Creates horizontal application menus.',
      category: 'Navigation',
      files: [
        'packages/astro/components/Menubar.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Message',
      type: 'component',
      description: 'Structures a chat, activity, or system message.',
      category: 'Data display',
      files: [
        'packages/astro/components/Avatar.astro',
        'packages/astro/components/Bubble.astro',
        'packages/astro/components/Message.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Avatar', 'Bubble', 'styles']
    },
    {
      name: 'MessageScroller',
      type: 'component',
      description: 'Provides a scrollable message feed.',
      category: 'Layout',
      files: [
        'packages/astro/components/Message.astro',
        'packages/astro/components/MessageScroller.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Message', 'styles']
    },
    {
      name: 'NativeSelect',
      type: 'component',
      description: 'Styles the browser-native select element.',
      category: 'Forms',
      files: ['packages/astro/components/NativeSelect.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'NavigationMenu',
      type: 'component',
      description: 'Builds grouped top-level navigation.',
      category: 'Navigation',
      files: [
        'packages/astro/components/NavigationMenu.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'AmountField',
      type: 'component',
      description: 'Formats localized decimal drafts without losing integer or fraction precision.',
      category: 'Forms',
      files: [
        'packages/astro/components/AmountField.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'NumberField',
      type: 'component',
      description: 'Captures constrained numeric values with optional step buttons.',
      category: 'Forms',
      files: [
        'packages/astro/components/NumberField.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Button', 'styles', 'runtime']
    },
    {
      name: 'PageHeader',
      type: 'component',
      description: 'Heads a page or app view with an eyebrow, title, description, actions, and optional leading tile.',
      category: 'Layout',
      files: [
        'packages/core/src/headers.ts',
        'packages/astro/components/PageHeader.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Eyebrow', 'styles']
    },
    {
      name: 'PageNav',
      type: 'component',
      description: 'Links to the previous and next pages of a series, with optional position text.',
      category: 'Navigation',
      files: ['packages/astro/components/PageNav.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Pagination',
      type: 'component',
      description: 'Moves through paginated records or result sets.',
      category: 'Navigation',
      files: ['packages/astro/components/Pagination.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'PasswordField',
      type: 'component',
      description: 'Combines a password input with guidance, errors, and a visibility toggle.',
      category: 'Forms',
      files: [
        'packages/astro/components/PasswordField.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Button', 'Field', 'FieldError', 'Input', 'Label', 'styles', 'runtime']
    },
    {
      name: 'PhoneInput',
      type: 'component',
      description: 'Combines localized country metadata, calling codes, formatting, validation, and E.164 output.',
      category: 'Forms',
      files: [
        'packages/astro/components/PhoneInput.astro',
        'packages/astro/components/CountryFlag.astro',
        'packages/astro/components/PhoneNumber.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Input', 'NativeSelect', 'styles', 'runtime']
    },
    {
      name: 'PieChart',
      type: 'component',
      description: 'Shows part-to-whole relationships as an accessible donut or pie chart.',
      category: 'Data display',
      files: [
        'packages/astro/components/PieChart.astro',
        'packages/astro/components/Chart.astro',
        'packages/astro/components/ChartDatumActions.astro',
        'packages/astro/runtime/chart-actions.ts',
        'packages/astro/runtime/controllers/chart-activation.ts',
        'packages/astro/runtime/UIPrimitives.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Button', 'Chart', 'styles']
    },
    {
      name: 'Pill',
      type: 'component',
      description: 'A rounded pill badge.',
      category: 'Data display',
      files: ['packages/astro/components/Pill.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Popover',
      type: 'component',
      description: 'Displays lightweight floating content from a trigger.',
      category: 'Overlays',
      files: [
        'packages/astro/components/Button.astro',
        'packages/astro/components/Popover.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Button', 'styles']
    },
    {
      name: 'Progress',
      type: 'component',
      description: 'Shows completion, loading progress, or quota usage.',
      category: 'Feedback',
      files: [
        'packages/astro/components/Progress.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Prose',
      type: 'component',
      description: 'Formats markdown or rich text.',
      category: 'Layout',
      files: ['packages/astro/components/Prose.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'RadioCard',
      type: 'component',
      description: 'Presents a descriptive, mutually exclusive native radio choice with an optional icon and metadata.',
      category: 'Forms',
      files: ['packages/astro/components/RadioCard.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'RadioGroup',
      type: 'component',
      description: 'Groups mutually exclusive options.',
      category: 'Forms',
      files: [
        'packages/astro/components/RadioGroup.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'ReorderableList',
      type: 'component',
      description:
        'Reorders a vertical list by drag handle, keyboard, or Move up and Move down buttons, with announcements.',
      category: 'Data display',
      files: [
        'packages/astro/components/ReorderableList.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Resizable',
      type: 'component',
      description: 'Frames panes that can be resized.',
      category: 'Layout',
      files: [
        'packages/astro/components/Resizable.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'RichTextEditor',
      type: 'component',
      description: 'Frames rich text toolbar and editing compositions.',
      category: 'Forms',
      files: [
        'packages/astro/components/Button.astro',
        'packages/astro/components/ButtonGroup.astro',
        'packages/astro/components/RichTextEditor.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Button', 'ButtonGroup', 'styles', 'runtime']
    },
    {
      name: 'RouteProgress',
      type: 'component',
      description: 'Shows a thin top loading bar during page transitions without flashing on fast page loads.',
      category: 'Feedback',
      files: [
        'packages/astro/components/RouteProgress.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'ScrollArea',
      type: 'component',
      description: 'Provides a styled scroll container.',
      category: 'Layout',
      files: ['packages/astro/components/ScrollArea.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'ScrollProgress',
      type: 'component',
      description: 'Shows how far a reader has progressed through the current document.',
      category: 'Feedback',
      files: [
        'packages/astro/components/ScrollProgress.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Schedule',
      type: 'component',
      description: 'Displays calendar events across day, week, or resource grids.',
      category: 'Data display',
      files: [
        'packages/astro/components/Schedule.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'SearchDialog',
      type: 'component',
      description:
        'Opens a modal site search with live status, keyboard navigation between results, and a retry after a failed request.',
      category: 'Overlays',
      files: [
        'packages/core/src/search-dialog.ts',
        'packages/astro/components/SearchDialog.astro',
        'packages/astro/search-dialog.ts',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: [
        'Button',
        'Dialog',
        'DialogBody',
        'DialogClose',
        'DialogHeader',
        'DialogTitle',
        'Label',
        'SearchField',
        'styles',
        'runtime'
      ]
    },
    {
      name: 'SearchDialogTrigger',
      type: 'component',
      description: 'Links to a search page and, once enhanced, opens a SearchDialog with a Ctrl K or Command K hint.',
      category: 'Overlays',
      files: [
        'packages/core/src/search-dialog.ts',
        'packages/astro/components/SearchDialogTrigger.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Kbd', 'styles', 'runtime']
    },
    {
      name: 'SearchField',
      type: 'component',
      description: 'Captures search queries with native search semantics.',
      category: 'Forms',
      files: ['packages/astro/components/SearchField.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'SectionHeader',
      type: 'component',
      description: 'Heads a section with a title, optional count, description, and actions.',
      category: 'Layout',
      files: [
        'packages/core/src/headers.ts',
        'packages/astro/components/SectionHeader.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Eyebrow', 'styles']
    },
    {
      name: 'Select',
      type: 'component',
      description: 'Creates a custom select control.',
      category: 'Forms',
      files: [
        'packages/astro/components/Select.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'SelectionBar',
      type: 'component',
      description:
        'Floats a bulk-action bar with a pluralized selected count, actions, and a clear button over a multi-select list.',
      category: 'Actions',
      files: [
        'packages/astro/components/SelectionBar.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Separator',
      type: 'component',
      description: 'Separates related content groups.',
      category: 'Layout',
      files: ['packages/astro/components/Separator.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'SettingsRow',
      type: 'component',
      description: 'Pairs a label and description with a control at the end of the row, stacking in narrow containers.',
      category: 'Forms',
      files: [
        'packages/core/src/settings-row.ts',
        'packages/astro/components/SettingsRow.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'Sheet',
      type: 'component',
      description: 'Shows a side sheet for secondary flows.',
      category: 'Overlays',
      files: [
        'packages/astro/components/Button.astro',
        'packages/astro/components/Sheet.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Button', 'styles', 'runtime']
    },
    {
      name: 'Sidebar',
      type: 'component',
      description: 'Builds persistent app navigation that can collapse into an off-canvas sheet on narrow screens.',
      category: 'Navigation',
      files: [
        'packages/core/src/sidebar.ts',
        'packages/astro/components/Sidebar.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'SidebarItem',
      type: 'component',
      description:
        'Links a Sidebar destination with an icon, a two-line label, a count, and current or disabled states.',
      category: 'Navigation',
      files: [
        'packages/core/src/sidebar-item.ts',
        'packages/astro/components/SidebarItem.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'SidebarTrigger',
      type: 'component',
      description: 'Opens or closes a collapsible Sidebar from an app header or from inside the sheet.',
      category: 'Navigation',
      files: [
        'packages/core/src/sidebar.ts',
        'packages/astro/components/SidebarTrigger.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Button', 'styles']
    },
    {
      name: 'SiteFooter',
      type: 'component',
      description:
        'Lays out a website footer with brand, navigation groups, and a bottom row for the colophon and legal links.',
      category: 'Navigation',
      files: ['packages/astro/components/SiteFooter.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'SiteFooterGroup',
      type: 'component',
      description: 'Titles one group of website footer links and lists them, from link data or list items.',
      category: 'Navigation',
      files: [
        'packages/core/src/site-footer.ts',
        'packages/astro/components/SiteFooterGroup.astro',
        'packages/react/src/server-components.tsx',
        'packages/elements/src/components/site-chrome.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'SiteHeader',
      type: 'component',
      description:
        'Builds a public website header whose navigation collapses behind a menu, inline or as a sheet, on narrow widths.',
      category: 'Navigation',
      files: [
        'packages/core/src/site-header.ts',
        'packages/astro/components/SiteHeader.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Skeleton',
      type: 'component',
      description: 'Reserves space during loading states.',
      category: 'Feedback',
      files: ['packages/astro/components/Skeleton.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'SkipLink',
      type: 'component',
      description: 'Skips to main content.',
      category: 'Navigation',
      files: ['packages/astro/components/SkipLink.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Slider',
      type: 'component',
      description: 'Captures numeric values across a bounded range.',
      category: 'Forms',
      files: ['packages/astro/components/Slider.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Sparkline',
      type: 'component',
      description: 'Shows a compact, text-labelled trend beside an existing metric.',
      category: 'Data display',
      files: ['packages/astro/components/Sparkline.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Spinner',
      type: 'component',
      description: 'Indicates short loading states.',
      category: 'Feedback',
      files: ['packages/astro/components/Spinner.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'StatusDot',
      type: 'component',
      description: 'Marks live, healthy, pending, or failing status with a small colored dot.',
      category: 'Feedback',
      files: ['packages/astro/components/StatusDot.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'SwipeCard',
      type: 'component',
      description:
        'Lets people swipe a card toward the start or end to choose one of two actions, with matching buttons and arrow keys.',
      category: 'Actions',
      files: [
        'packages/astro/components/SwipeCard.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Switch',
      type: 'component',
      description: 'Toggles a single setting on or off.',
      category: 'Forms',
      files: ['packages/astro/components/Switch.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Table',
      type: 'component',
      description: 'Styles semantic tables for records and comparisons.',
      category: 'Data display',
      files: [
        'packages/core/src/table.ts',
        'packages/astro/components/Table.astro',
        'packages/astro/components/TableCell.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'Tabs',
      type: 'component',
      description: 'Switches between related panels.',
      category: 'Navigation',
      files: [
        'packages/astro/components/Tabs.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'TagGroup',
      type: 'component',
      description: 'Groups removable or selectable tags.',
      category: 'Forms',
      files: [
        'packages/astro/components/TagGroup.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Terminal',
      type: 'component',
      description:
        'Shows commands and their output in a terminal window, with a decorative prompt and an optional copy action for the commands.',
      category: 'Data display',
      files: [
        'packages/astro/components/Terminal.astro',
        'packages/react/src/terminal.tsx',
        'packages/elements/src/components/terminal.ts',
        'packages/core/src/terminal.ts',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['CopyButton', 'styles', 'runtime']
    },
    {
      name: 'Textarea',
      type: 'component',
      description: 'Captures longer free-form text.',
      category: 'Forms',
      files: ['packages/astro/components/Textarea.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'ThemeBuilder',
      type: 'component',
      description: 'Frames token previews and theme export controls.',
      category: 'Data display',
      files: [
        'packages/astro/components/ThemeBuilder.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'ThemeToggle',
      type: 'component',
      description: 'Toggles the color theme.',
      category: 'Actions',
      contract: {
        imports: {
          astro: "import { ThemeToggle } from '@santi020k/lumen-astro'",
          react: "import { ThemeToggle, useThemeToggle } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<ThemeToggle transition="dots" />',
          react:
            "const { isDark, toggleTheme } = useThemeToggle({ transition: 'dots' }); <ThemeToggle aria-pressed={isDark} onClick={toggleTheme} />",
          elements: '<lumen-theme-toggle transition="dots"></lumen-theme-toggle>'
        },
        props: [
          {
            name: 'lightTheme',
            type: 'string',
            default: 'light'
          },
          {
            name: 'darkTheme',
            type: 'string',
            default: 'dark'
          },
          {
            name: 'storageKey',
            type: 'string',
            default: 'lumen-theme'
          },
          {
            name: 'system',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'transition',
            type: 'circle | dots | none',
            default: 'circle'
          }
        ]
      },
      files: ['packages/astro/components/ThemeToggle.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'TimeField',
      type: 'component',
      description: 'Captures a native time value.',
      category: 'Forms',
      files: ['packages/astro/components/TimeField.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Toast',
      type: 'component',
      description: 'Displays temporary feedback for background actions.',
      category: 'Feedback',
      files: [
        'packages/astro/components/Toast.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'ToastViewport',
      type: 'component',
      description: 'Provides the configurable viewport for transient toast notifications.',
      category: 'Feedback',
      files: [
        'packages/astro/components/ToastViewport.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Toggle',
      type: 'component',
      description: 'Represents an on/off action.',
      category: 'Actions',
      files: [
        'packages/astro/components/Toggle.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'ToggleGroup',
      type: 'component',
      description: 'Groups related toggles.',
      category: 'Actions',
      files: [
        'packages/astro/components/Toggle.astro',
        'packages/astro/components/ToggleGroup.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Toggle', 'styles', 'runtime']
    },
    {
      name: 'Tooltip',
      type: 'component',
      description: 'Adds concise helper text to compact controls.',
      category: 'Overlays',
      files: ['packages/astro/components/Tooltip.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Tree',
      type: 'component',
      description: 'Displays hierarchical navigation or object collections.',
      category: 'Data display',
      files: ['packages/astro/components/Tree.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'TreeGrid',
      type: 'component',
      description: 'Displays hierarchical rows with grid-like columns.',
      category: 'Data display',
      files: ['packages/astro/components/TreeGrid.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Typography',
      type: 'component',
      description: 'Applies Lumen text rhythm to article content.',
      category: 'Data display',
      files: ['packages/astro/components/Typography.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'VirtualList',
      type: 'component',
      description: 'Frames long scrollable collections for virtualization adapters.',
      category: 'Data display',
      files: [
        'packages/astro/components/VirtualList.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'LanguageToggle',
      type: 'component',
      category: 'Actions',
      description: 'Switches the page language from a compact button or a segmented list of translated routes.',
      files: ['packages/astro/components/LanguageToggle.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Particles',
      type: 'component',
      category: 'Layout',
      description: 'Deprecated: use DotField. A field of particles that drift behind content.',
      files: ['packages/astro/components/Particles.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'DotChart',
      type: 'component',
      category: 'Data display',
      description:
        'Shows one dot for each item and packs the dots into groups, up to 2,000 items. A new question sends the same dots to their new groups, and loose dots mark the items that are still open.',
      contract: {
        imports: {
          astro: "import { DotChart } from '@santi020k/lumen-astro'",
          react: "import { DotChart } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotChart label="Replies by city" data={guests} groupBy="city" colorBy="reply" />',
          react: '<DotChart label="Replies by city" data={guests} groupBy="city" colorBy="reply" />',
          elements:
            '<lumen-dot-chart label="Replies by city" group-by="city" color-by="reply" data=\'[{"city":"Lisbon","reply":"Yes"},{"city":"Porto","reply":"No"}]\'></lumen-dot-chart>'
        },
        props: [
          {
            name: 'data',
            type: 'readonly LumenDotChartItem[]',
            required: true
          },
          {
            name: 'label',
            type: 'string',
            required: true
          },
          {
            name: 'groupBy',
            type: 'string'
          },
          {
            name: 'colorBy',
            type: 'string'
          },
          {
            name: 'totalLabel',
            type: 'string',
            default: 'Total'
          },
          {
            name: 'otherLabel',
            type: 'string',
            default: 'Other'
          },
          {
            name: 'pendingLabel',
            type: 'string',
            default: 'Pending'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotChart.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-views.tsx',
        'packages/elements/src/components/dot-views.ts',
        'packages/core/src/dot-chart.ts',
        'packages/core/src/dot-chart-model.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotBorder',
      type: 'component',
      category: 'Layout',
      description: 'Lights a dotted perimeter around content on hover and keyboard focus.',
      contract: {
        imports: {
          astro: "import { DotBorder } from '@santi020k/lumen-astro'",
          react: "import { DotBorder } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotBorder>Explore</DotBorder>',
          react: '<DotBorder>Explore</DotBorder>',
          elements: '<lumen-dot-border>Explore</lumen-dot-border>'
        },
        props: [
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotBorder.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotBurst',
      type: 'component',
      category: 'Feedback',
      description: 'Sends a brief spray of dots from an action when activated.',
      contract: {
        imports: {
          astro: "import { DotBurst } from '@santi020k/lumen-astro'",
          react: "import { DotBurst } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotBurst>Celebrate</DotBurst>',
          react: '<DotBurst>Celebrate</DotBurst>',
          elements: '<lumen-dot-burst>Celebrate</lumen-dot-burst>'
        },
        props: [
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotBurst.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotConstellation',
      type: 'component',
      category: 'Navigation',
      description: 'Groups links or buttons into an interactive map of connected dots.',
      contract: {
        imports: {
          astro: "import { DotConstellation } from '@santi020k/lumen-astro'",
          react: "import { DotConstellation } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro:
            '<DotConstellation><Link data-dot-group="Web" href="/docs/components/button">Button</Link><Link data-dot-group="Web" href="/docs/components/input">Input</Link><Link data-dot-group="Motion" href="/docs/components/dot-field">DotField</Link></DotConstellation>',
          react:
            '<DotConstellation><Link data-dot-group="Web" href="/docs/components/button">Button</Link><Link data-dot-group="Web" href="/docs/components/input">Input</Link><Link data-dot-group="Motion" href="/docs/components/dot-field">DotField</Link></DotConstellation>',
          elements:
            '<lumen-dot-constellation><lumen-link data-dot-group="Web" href="/docs/components/button">Button</lumen-link><lumen-link data-dot-group="Web" href="/docs/components/input">Input</lumen-link><lumen-link data-dot-group="Motion" href="/docs/components/dot-field">DotField</lumen-link></lumen-dot-constellation>'
        },
        props: [
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotConstellation.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotDrawing',
      type: 'component',
      category: 'Forms',
      description: 'Turns a pointer or keyboard sketch into dots and exportable SVG path data.',
      contract: {
        imports: {
          astro: "import { DotDrawing } from '@santi020k/lumen-astro'",
          react: "import { DotDrawing } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro:
            '<DotDrawing label="Sketch with arrows and Space. Delete clears the drawing." value="33445566778899" />',
          react:
            '<DotDrawing label="Sketch with arrows and Space. Delete clears the drawing." value="33445566778899" />',
          elements:
            '<lumen-dot-drawing label="Sketch with arrows and Space. Delete clears the drawing." value="33445566778899"></lumen-dot-drawing>'
        },
        props: [
          {
            name: 'label',
            type: 'string',
            required: true
          },
          {
            name: 'value',
            type: 'string'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotDrawing.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotScroll',
      type: 'component',
      category: 'Data display',
      description: 'Moves dots between SVG outlines as the page scrolls.',
      contract: {
        imports: {
          astro: "import { DotScroll } from '@santi020k/lumen-astro'",
          react: "import { DotScroll } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro:
            '<DotScroll paths="M10 20H90V80H10ZM10 35H90M32 35V80M42 68L55 50L64 59L78 43|M31 7H69Q74 7 74 12V88Q74 93 69 93H31Q26 93 26 88V12Q26 7 31 7ZM40 14H60M42 86H58" />',
          react:
            '<DotScroll paths="M10 20H90V80H10ZM10 35H90M32 35V80M42 68L55 50L64 59L78 43|M31 7H69Q74 7 74 12V88Q74 93 69 93H31Q26 93 26 88V12Q26 7 31 7ZM40 14H60M42 86H58" />',
          elements:
            '<lumen-dot-scroll paths="M10 20H90V80H10ZM10 35H90M32 35V80M42 68L55 50L64 59L78 43|M31 7H69Q74 7 74 12V88Q74 93 69 93H31Q26 93 26 88V12Q26 7 31 7ZM40 14H60M42 86H58"></lumen-dot-scroll>'
        },
        props: [
          {
            name: 'paths',
            type: 'string',
            required: true
          },
          {
            name: 'progress',
            type: 'number'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotScroll.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotCounter',
      type: 'component',
      category: 'Layout',
      description: 'Displays a number that reforms from dots when its value changes.',
      contract: {
        imports: {
          astro: "import { DotCounter } from '@santi020k/lumen-astro'",
          react: "import { DotCounter } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotCounter value={280} />',
          react: '<DotCounter value={280} />',
          elements: '<lumen-dot-counter value="280"></lumen-dot-counter>'
        },
        props: [
          {
            name: 'value',
            type: 'number',
            required: true
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotCounter.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts',
        'packages/core/src/dot-lettering.ts',
        'packages/core/src/dot-scenes.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotDissolve',
      type: 'component',
      category: 'Layout',
      description: 'Scatters a surface into dots on hover or focus and restores it on exit.',
      contract: {
        imports: {
          astro: "import { DotDissolve } from '@santi020k/lumen-astro'",
          react: "import { DotDissolve } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotDissolve><span>Explore Lumen</span></DotDissolve>',
          react: '<DotDissolve><span>Explore Lumen</span></DotDissolve>',
          elements: '<lumen-dot-dissolve><span>Explore Lumen</span></lumen-dot-dissolve>'
        },
        props: [
          {
            name: 'phase',
            type: 'string',
            default: 'none'
          }
        ]
      },
      files: [
        'packages/astro/components/DotDissolve.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts',
        'packages/core/src/dot-lettering.ts',
        'packages/core/src/dot-scenes.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotMagnet',
      type: 'component',
      category: 'Layout',
      description: 'Pulls dotted lettering toward the pointer and scatters it on press.',
      contract: {
        imports: {
          astro: "import { DotMagnet } from '@santi020k/lumen-astro'",
          react: "import { DotMagnet } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotMagnet text="Lumen" />',
          react: '<DotMagnet text="Lumen" />',
          elements: '<lumen-dot-magnet text="Lumen"></lumen-dot-magnet>'
        },
        props: [
          {
            name: 'text',
            type: 'string',
            required: true
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotMagnet.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts',
        'packages/core/src/dot-lettering.ts',
        'packages/core/src/dot-scenes.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotPageTransition',
      type: 'component',
      category: 'Layout',
      description: 'Moves dots between the outgoing and incoming page titles.',
      contract: {
        imports: {
          astro: "import { DotPageTransition } from '@santi020k/lumen-astro'",
          react: "import { DotPageTransition } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotPageTransition text="Guides" from="Docs" />',
          react: '<DotPageTransition text="Guides" from="Docs" />',
          elements: '<lumen-dot-page-transition text="Guides" from="Docs"></lumen-dot-page-transition>'
        },
        props: [
          {
            name: 'text',
            type: 'string',
            required: true
          },
          {
            name: 'from',
            type: 'string',
            default: 'none'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotPageTransition.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts',
        'packages/core/src/dot-lettering.ts',
        'packages/core/src/dot-scenes.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotPoster',
      type: 'component',
      category: 'Layout',
      description: 'Draws a repeatable composition of flowing dot ribbons from a seed.',
      contract: {
        imports: {
          astro: "import { DotPoster } from '@santi020k/lumen-astro'",
          react: "import { DotPoster } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotPoster seed="Aurora" />',
          react: '<DotPoster seed="Aurora" />',
          elements: '<lumen-dot-poster seed="Aurora"></lumen-dot-poster>'
        },
        props: [
          {
            name: 'seed',
            type: 'string',
            required: true
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotPoster.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts',
        'packages/core/src/dot-lettering.ts',
        'packages/core/src/dot-scenes.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotReadingProgress',
      type: 'component',
      category: 'Layout',
      description: 'Lights up a row of dots as the reader moves through a document.',
      contract: {
        imports: {
          astro: "import { DotReadingProgress } from '@santi020k/lumen-astro'",
          react: "import { DotReadingProgress } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotReadingProgress />',
          react: '<DotReadingProgress />',
          elements: '<lumen-dot-reading-progress></lumen-dot-reading-progress>'
        },
        props: [
          {
            name: 'target',
            type: 'string',
            default: 'document'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotReadingProgress.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts',
        'packages/core/src/dot-lettering.ts',
        'packages/core/src/dot-scenes.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotReveal',
      type: 'component',
      category: 'Layout',
      description: 'Assembles visible content through a field of expanding dots.',
      contract: {
        imports: {
          astro: "import { DotReveal } from '@santi020k/lumen-astro'",
          react: "import { DotReveal } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotReveal><span>Explore Lumen</span></DotReveal>',
          react: '<DotReveal><span>Explore Lumen</span></DotReveal>',
          elements: '<lumen-dot-reveal><span>Explore Lumen</span></lumen-dot-reveal>'
        },
        props: [
          {
            name: 'phase',
            type: 'string',
            default: 'none'
          }
        ]
      },
      files: [
        'packages/astro/components/DotReveal.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts',
        'packages/core/src/dot-lettering.ts',
        'packages/core/src/dot-scenes.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotScramble',
      type: 'component',
      category: 'Layout',
      description: 'Resolves a shuffled grid of dotted letters into a readable word.',
      contract: {
        imports: {
          astro: "import { DotScramble } from '@santi020k/lumen-astro'",
          react: "import { DotScramble } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotScramble text="Hello" />',
          react: '<DotScramble text="Hello" />',
          elements: '<lumen-dot-scramble text="Hello"></lumen-dot-scramble>'
        },
        props: [
          {
            name: 'text',
            type: 'string',
            required: true
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotScramble.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts',
        'packages/core/src/dot-lettering.ts',
        'packages/core/src/dot-scenes.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotTicker',
      type: 'component',
      category: 'Layout',
      description: 'Loops a dotted line of text across the available width.',
      contract: {
        imports: {
          astro: "import { DotTicker } from '@santi020k/lumen-astro'",
          react: "import { DotTicker } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotTicker text="Design · Build · Share ·" />',
          react: '<DotTicker text="Design · Build · Share ·" />',
          elements: '<lumen-dot-ticker text="Design · Build · Share ·"></lumen-dot-ticker>'
        },
        props: [
          {
            name: 'text',
            type: 'string',
            required: true
          },
          {
            name: 'speed',
            type: 'number',
            default: '1'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotTicker.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts',
        'packages/core/src/dot-lettering.ts',
        'packages/core/src/dot-scenes.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotTypography',
      type: 'component',
      category: 'Layout',
      description: 'Draws responsive multiline headings in dots using the surrounding font.',
      contract: {
        imports: {
          astro: "import { DotTypography } from '@santi020k/lumen-astro'",
          react: "import { DotTypography } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotTypography text="Hello world" />',
          react: '<DotTypography text="Hello world" />',
          elements: '<lumen-dot-typography text="Hello world"></lumen-dot-typography>'
        },
        props: [
          {
            name: 'text',
            type: 'string',
            required: true
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotTypography.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts',
        'packages/core/src/dot-lettering.ts',
        'packages/core/src/dot-scenes.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotScene',
      type: 'component',
      category: 'Layout',
      description: 'Combines multiple particle layers on one responsive canvas.',
      contract: {
        imports: {
          astro: "import { DotScene } from '@santi020k/lumen-astro'",
          react: "import { DotScene } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotScene />',
          react: '<DotScene />',
          elements: '<lumen-dot-scene></lumen-dot-scene>'
        },
        props: [
          {
            name: 'config',
            type: 'string'
          }
        ]
      },
      files: [
        'packages/astro/components/DotScene.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-studio.ts',
        'packages/core/src/dot-composition.ts',
        'packages/core/src/dot-points.ts',
        'packages/core/src/dot-renderer.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotSequence',
      type: 'component',
      category: 'Layout',
      description: 'Moves particles between a sequence of shapes, words and images.',
      contract: {
        imports: {
          astro: "import { DotSequence } from '@santi020k/lumen-astro'",
          react: "import { DotSequence } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotSequence />',
          react: '<DotSequence />',
          elements: '<lumen-dot-sequence></lumen-dot-sequence>'
        },
        props: [
          {
            name: 'config',
            type: 'string'
          }
        ]
      },
      files: [
        'packages/astro/components/DotSequence.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-studio.ts',
        'packages/core/src/dot-composition.ts',
        'packages/core/src/dot-points.ts',
        'packages/core/src/dot-renderer.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotGeometry',
      type: 'component',
      category: 'Layout',
      description: 'Projects rotating three-dimensional shapes into dots.',
      contract: {
        imports: {
          astro: "import { DotGeometry } from '@santi020k/lumen-astro'",
          react: "import { DotGeometry } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotGeometry />',
          react: '<DotGeometry />',
          elements: '<lumen-dot-geometry></lumen-dot-geometry>'
        },
        props: [
          {
            name: 'config',
            type: 'string'
          }
        ]
      },
      files: [
        'packages/astro/components/DotGeometry.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-studio.ts',
        'packages/core/src/dot-composition.ts',
        'packages/core/src/dot-points.ts',
        'packages/core/src/dot-renderer.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotAudio',
      type: 'component',
      category: 'Layout',
      description: 'Paints a particle wave from audio levels.',
      contract: {
        imports: {
          astro: "import { DotAudio } from '@santi020k/lumen-astro'",
          react: "import { DotAudio } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotAudio />',
          react: '<DotAudio />',
          elements: '<lumen-dot-audio></lumen-dot-audio>'
        },
        props: [
          {
            name: 'config',
            type: 'string'
          }
        ]
      },
      files: [
        'packages/astro/components/DotAudio.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-studio.ts',
        'packages/core/src/dot-composition.ts',
        'packages/core/src/dot-points.ts',
        'packages/core/src/dot-renderer.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotPhysics',
      type: 'component',
      category: 'Layout',
      description: 'Moves particles in response to pointer forces.',
      contract: {
        imports: {
          astro: "import { DotPhysics } from '@santi020k/lumen-astro'",
          react: "import { DotPhysics } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotPhysics />',
          react: '<DotPhysics />',
          elements: '<lumen-dot-physics></lumen-dot-physics>'
        },
        props: [
          {
            name: 'config',
            type: 'string'
          }
        ]
      },
      files: [
        'packages/astro/components/DotPhysics.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-studio.ts',
        'packages/core/src/dot-composition.ts',
        'packages/core/src/dot-points.ts',
        'packages/core/src/dot-renderer.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotIllustration',
      type: 'component',
      category: 'Layout',
      description: 'Draws a reusable dotted illustration.',
      contract: {
        imports: {
          astro: "import { DotIllustration } from '@santi020k/lumen-astro'",
          react: "import { DotIllustration } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotIllustration />',
          react: '<DotIllustration />',
          elements: '<lumen-dot-illustration></lumen-dot-illustration>'
        },
        props: [
          {
            name: 'config',
            type: 'string'
          }
        ]
      },
      files: [
        'packages/astro/components/DotIllustration.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-studio.ts',
        'packages/core/src/dot-composition.ts',
        'packages/core/src/dot-points.ts',
        'packages/core/src/dot-renderer.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotGradient',
      type: 'component',
      category: 'Layout',
      description: 'Blends color stops through a moving dot field.',
      contract: {
        imports: {
          astro: "import { DotGradient } from '@santi020k/lumen-astro'",
          react: "import { DotGradient } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotGradient />',
          react: '<DotGradient />',
          elements: '<lumen-dot-gradient></lumen-dot-gradient>'
        },
        props: [
          {
            name: 'config',
            type: 'string'
          }
        ]
      },
      files: [
        'packages/astro/components/DotGradient.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-studio.ts',
        'packages/core/src/dot-composition.ts',
        'packages/core/src/dot-points.ts',
        'packages/core/src/dot-renderer.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotSignature',
      type: 'component',
      category: 'Layout',
      description: 'Captures handwriting as a dotted trace.',
      contract: {
        imports: {
          astro: "import { DotSignature } from '@santi020k/lumen-astro'",
          react: "import { DotSignature } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotSignature />',
          react: '<DotSignature />',
          elements: '<lumen-dot-signature></lumen-dot-signature>'
        },
        props: [
          {
            name: 'config',
            type: 'string'
          }
        ]
      },
      files: [
        'packages/astro/components/DotSignature.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-studio.ts',
        'packages/core/src/dot-composition.ts',
        'packages/core/src/dot-points.ts',
        'packages/core/src/dot-renderer.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'AnimationTimeline',
      type: 'component',
      category: 'Layout',
      description: 'Arranges draggable scenes along a playback range.',
      contract: {
        imports: {
          astro: "import { AnimationTimeline, Slider, Button } from '@santi020k/lumen-astro'",
          react: "import { AnimationTimeline, Slider, Button } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro:
            '<AnimationTimeline><Slider aria-label="Position" value="25" /><Button data-scene="0">First</Button><Button data-scene="1">Next</Button></AnimationTimeline>',
          react:
            '<AnimationTimeline><Slider aria-label="Position" value="25" /><Button data-scene="0">First</Button><Button data-scene="1">Next</Button></AnimationTimeline>',
          elements: '<lumen-animation-timeline>Editor</lumen-animation-timeline>'
        },
        props: []
      },
      files: [
        'packages/astro/components/AnimationTimeline.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-editor.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'KeyframeEditor',
      type: 'component',
      category: 'Layout',
      description: 'Positions the playback position among property keyframes.',
      contract: {
        imports: {
          astro: "import { KeyframeEditor, Slider, Button } from '@santi020k/lumen-astro'",
          react: "import { KeyframeEditor, Slider, Button } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro:
            '<KeyframeEditor><Slider aria-label="Key position" value="40" /><Button>Start</Button><Button>End</Button></KeyframeEditor>',
          react:
            '<KeyframeEditor><Slider aria-label="Key position" value="40" /><Button>Start</Button><Button>End</Button></KeyframeEditor>',
          elements: '<lumen-keyframe-editor>Editor</lumen-keyframe-editor>'
        },
        props: []
      },
      files: [
        'packages/astro/components/KeyframeEditor.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-editor.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'GradientEditor',
      type: 'component',
      category: 'Layout',
      description: 'Previews a gradient from editable color stops.',
      contract: {
        imports: {
          astro: "import { GradientEditor, ColorPicker } from '@santi020k/lumen-astro'",
          react: "import { GradientEditor, ColorPicker } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro:
            '<GradientEditor><ColorPicker aria-label="Start" value="#9281ff" /><ColorPicker aria-label="End" value="#60efe4" /></GradientEditor>',
          react:
            '<GradientEditor><ColorPicker aria-label="Start" value="#9281ff" /><ColorPicker aria-label="End" value="#60efe4" /></GradientEditor>',
          elements: '<lumen-gradient-editor>Editor</lumen-gradient-editor>'
        },
        props: []
      },
      files: [
        'packages/astro/components/GradientEditor.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-editor.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'CanvasToolbar',
      type: 'component',
      category: 'Layout',
      description: 'Groups canvas actions with arrow key navigation.',
      contract: {
        imports: {
          astro: "import { CanvasToolbar, Button } from '@santi020k/lumen-astro'",
          react: "import { CanvasToolbar, Button } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<CanvasToolbar><Button>Undo</Button><Button>Redo</Button></CanvasToolbar>',
          react: '<CanvasToolbar><Button>Undo</Button><Button>Redo</Button></CanvasToolbar>',
          elements: '<lumen-canvas-toolbar>Editor</lumen-canvas-toolbar>'
        },
        props: []
      },
      files: [
        'packages/astro/components/CanvasToolbar.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-editor.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'PresetGallery',
      type: 'component',
      category: 'Layout',
      description: 'Filters a collection of selectable visual presets.',
      contract: {
        imports: {
          astro: "import { PresetGallery, Input, Button } from '@santi020k/lumen-astro'",
          react: "import { PresetGallery, Input, Button } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro:
            '<PresetGallery><Input type="search" aria-label="Filter presets" /><Button data-preset="sun">Sun</Button><Button data-preset="moon">Moon</Button></PresetGallery>',
          react:
            '<PresetGallery><Input type="search" aria-label="Filter presets" /><Button data-preset="sun">Sun</Button><Button data-preset="moon">Moon</Button></PresetGallery>',
          elements: '<lumen-preset-gallery>Editor</lumen-preset-gallery>'
        },
        props: []
      },
      files: [
        'packages/astro/components/PresetGallery.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-editor.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotSpectrum',
      type: 'component',
      category: 'Layout',
      description: 'Draws a flowing ribbon of dots in a gradient of theme colors.',
      contract: {
        imports: {
          astro: "import { DotSpectrum } from '@santi020k/lumen-astro'",
          react: "import { DotSpectrum } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotSpectrum speed={1} />',
          react: '<DotSpectrum speed={1} />',
          elements: '<lumen-dot-spectrum speed="1"></lumen-dot-spectrum>'
        },
        props: [
          {
            name: 'speed',
            type: 'number',
            default: '1'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotSpectrum.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotTrail',
      type: 'component',
      category: 'Layout',
      description: 'Traces an SVG path with a stream of fading dots.',
      contract: {
        imports: {
          astro: "import { DotTrail } from '@santi020k/lumen-astro'",
          react: "import { DotTrail } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotTrail path="M4 73C19 73 17 15 40 24S56 94 78 52L96 19" />',
          react: '<DotTrail path="M4 73C19 73 17 15 40 24S56 94 78 52L96 19" />',
          elements: '<lumen-dot-trail path="M4 73C19 73 17 15 40 24S56 94 78 52L96 19"></lumen-dot-trail>'
        },
        props: [
          {
            name: 'path',
            type: 'string',
            required: true
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotTrail.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotTransition',
      type: 'component',
      category: 'Layout',
      description: 'Reveals updated content through an expanding pattern of dots.',
      contract: {
        imports: {
          astro: "import { DotTransition } from '@santi020k/lumen-astro'",
          react: "import { DotTransition } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotTransition><p>Project saved</p></DotTransition>',
          react: '<DotTransition><p>Project saved</p></DotTransition>',
          elements: '<lumen-dot-transition><p>Project saved</p></lumen-dot-transition>'
        },
        props: [
          {
            name: 'phase',
            type: 'string'
          }
        ]
      },
      files: [
        'packages/astro/components/DotTransition.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-effects.tsx',
        'packages/elements/src/components/dot-effects.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-effects.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css',
        'packages/core/src/dot-constellation.ts',
        'packages/core/src/dot-drawing.ts',
        'packages/core/src/dot-cells.ts'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotCursor',
      type: 'component',
      category: 'Layout',
      description: 'Draws a short, fading trail behind a mouse or pen inside one region.',
      contract: {
        imports: {
          astro: "import { DotCursor } from '@santi020k/lumen-astro'",
          react: "import { DotCursor } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotCursor>Move your pointer here</DotCursor>',
          react: '<DotCursor>Move your pointer here</DotCursor>',
          elements: '<lumen-dot-cursor>Move your pointer here</lumen-dot-cursor>'
        },
        props: [
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotCursor.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-art.tsx',
        'packages/elements/src/components/dot-art.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-cursor.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotField',
      type: 'component',
      category: 'Layout',
      description: 'Draws a lattice, knot, orbit or wave that follows the pointer and keeps clear of content.',
      contract: {
        imports: {
          astro: "import { DotField } from '@santi020k/lumen-astro'",
          react: "import { DotField } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotField><h1>Every trip, on one map</h1></DotField>',
          react: '<DotField><h1>Every trip, on one map</h1></DotField>',
          elements: '<lumen-dot-field><h1>Every trip, on one map</h1></lumen-dot-field>'
        },
        props: [
          {
            name: 'backdrop',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'calm',
            type: 'boolean',
            default: 'true'
          },
          {
            name: 'density',
            type: 'low | medium | high',
            default: 'medium'
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'true'
          },
          {
            name: 'pattern',
            type: 'lattice | knot | orbit | wave',
            default: 'lattice'
          },
          {
            name: 'speed',
            type: 'number',
            default: '1'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotField.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dots.tsx',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-field.ts',
        'packages/core/src/dot-field-pattern.ts',
        'packages/core/src/dot-regions.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-status-lattice.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotFlow',
      type: 'component',
      category: 'Data display',
      description:
        "Shows where an amount comes from and where it goes as one stream of dots, with each band as wide as its share. Amounts that haven't moved stay loose.",
      contract: {
        imports: {
          astro: "import { DotFlow } from '@santi020k/lumen-astro'",
          react: "import { DotFlow } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotFlow label="July budget" from={income} to={costs} />',
          react: '<DotFlow label="July budget" from={income} to={costs} />',
          elements:
            '<lumen-dot-flow label="July budget" from=\'[{"label":"Salary","value":3200}]\' to=\'[{"label":"Rent","value":1400},{"label":"Travel","value":1800,"status":"pending"}]\'></lumen-dot-flow>'
        },
        props: [
          {
            name: 'from',
            type: 'readonly LumenDotFlowItem[]',
            required: true
          },
          {
            name: 'to',
            type: 'readonly LumenDotFlowItem[]',
            required: true
          },
          {
            name: 'label',
            type: 'string',
            required: true
          },
          {
            name: 'unit',
            type: 'number'
          },
          {
            name: 'fromLabel',
            type: 'string',
            default: 'From'
          },
          {
            name: 'toLabel',
            type: 'string',
            default: 'To'
          },
          {
            name: 'pendingLabel',
            type: 'string',
            default: 'Pending'
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'true'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotFlow.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-views.tsx',
        'packages/elements/src/components/dot-views.ts',
        'packages/core/src/dot-flow.ts',
        'packages/core/src/dot-flow-model.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotGlobe',
      type: 'component',
      category: 'Data display',
      description:
        'Draws a turning globe of dots with routes between countries or coordinates. Done routes are settled lines and planned ones flow as loose dots. People can drag it or use the arrow keys, and screen readers get the routes as a list.',
      contract: {
        imports: {
          astro: "import { DotGlobe } from '@santi020k/lumen-astro'",
          react: "import { DotGlobe } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro:
            "<DotGlobe label=\"Trips\" routes={[{ from: 'CO', to: 'JP', status: 'planned' }]} selected=\"CO-JP\" />",
          react:
            "<DotGlobe label=\"Trips\" routes={[{ from: 'CO', to: 'JP', status: 'planned' }]} selected=\"CO-JP\" />",
          elements:
            '<lumen-dot-globe label="Trips" routes=\'[{"from":"CO","to":"JP","status":"planned"}]\' selected="CO-JP"></lumen-dot-globe>'
        },
        props: [
          {
            name: 'routes',
            type: 'readonly LumenDotGlobeRoute[]',
            required: true
          },
          {
            name: 'label',
            type: 'string',
            required: true
          },
          {
            name: 'selected',
            type: 'string'
          },
          {
            name: 'countryLabels',
            type: 'Readonly<Record<string, string>>'
          },
          {
            name: 'labels',
            type: 'Partial<LumenDotGlobeLabels>'
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'true'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotGlobe.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-views.tsx',
        'packages/elements/src/components/dot-views.ts',
        'packages/core/src/dot-globe.ts',
        'packages/core/src/dot-globe-model.ts',
        'packages/core/src/dot-globe-land.generated.ts',
        'packages/core/src/dot-globe-places.generated.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotImage',
      type: 'component',
      category: 'Media',
      description:
        "Gathers loose dots into a picture while it arrives, then settles into the photo. It can also stay a halftone in the photo's colors or in one theme color.",
      contract: {
        imports: {
          astro: "import { DotImage } from '@santi020k/lumen-astro'",
          react: "import { DotImage } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotImage src="/lisbon.jpg" alt="Rooftops in Lisbon" width={1600} height={900} />',
          react: '<DotImage src="/lisbon.jpg" alt="Rooftops in Lisbon" width={1600} height={900} />',
          elements:
            '<lumen-dot-image src="/lisbon.jpg" alt="Rooftops in Lisbon" width="1600" height="900"></lumen-dot-image>'
        },
        props: [
          {
            name: 'src',
            type: 'string',
            required: true
          },
          {
            name: 'alt',
            type: 'string',
            required: true
          },
          {
            name: 'variant',
            type: 'photo | dots | theme',
            default: 'photo'
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'true'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotImage.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-views.tsx',
        'packages/elements/src/components/dot-views.ts',
        'packages/core/src/dot-image.ts',
        'packages/core/src/dot-image-options.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotMorph',
      type: 'component',
      category: 'Data display',
      description: 'Moves a set of dots between filled SVG paths as the mark changes.',
      contract: {
        imports: {
          astro: "import { DotMorph } from '@santi020k/lumen-astro'",
          react: "import { DotMorph } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotMorph label="Diamond" path="M12 1 23 12 12 23 1 12Z" />',
          react: '<DotMorph label="Diamond" path="M12 1 23 12 12 23 1 12Z" />',
          elements: '<lumen-dot-morph label="Diamond" path="M12 1 23 12 12 23 1 12Z"></lumen-dot-morph>'
        },
        props: [
          {
            name: 'label',
            type: 'string',
            required: true
          },
          {
            name: 'path',
            type: 'string',
            required: true
          },
          {
            name: 'viewBox',
            type: 'string',
            default: '0 0 24 24'
          },
          {
            name: 'count',
            type: 'number',
            default: '640'
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'true'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotMorph.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-art.tsx',
        'packages/elements/src/components/dot-art.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-shape.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotProgress',
      type: 'component',
      category: 'Feedback',
      description:
        'Fills a circle, or any inline SVG shape, with dots as a goal gets closer. Amounts on their way hover above the level as loose dots, and reaching the goal sends a ripple through the shape.',
      contract: {
        imports: {
          astro: "import { DotProgress } from '@santi020k/lumen-astro'",
          react: "import { DotProgress } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotProgress label="Trip savings" value={620} max={1000} pending={80} />',
          react: '<DotProgress label="Trip savings" value={620} max={1000} pending={80} />',
          elements: '<lumen-dot-progress label="Trip savings" value="620" max="1000" pending="80"></lumen-dot-progress>'
        },
        props: [
          {
            name: 'value',
            type: 'number'
          },
          {
            name: 'max',
            type: 'number',
            default: '100'
          },
          {
            name: 'pending',
            type: 'number',
            default: '0'
          },
          {
            name: 'label',
            type: 'string'
          },
          {
            name: 'valueLabel',
            type: 'string'
          },
          {
            name: 'count',
            type: 'number'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotProgress.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-views.tsx',
        'packages/elements/src/components/dot-views.ts',
        'packages/core/src/dot-progress.ts',
        'packages/core/src/dot-progress-model.ts',
        'packages/core/src/dot-shape.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotShape',
      type: 'component',
      category: 'Data display',
      description:
        'Draws short text, a number or an inline SVG mark in dots, optionally with an exact dot count. A new value sends the same dots to the new shape.',
      contract: {
        imports: {
          astro: "import { DotShape } from '@santi020k/lumen-astro'",
          react: "import { DotShape } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotShape text="100" />',
          react: '<DotShape text="100" />',
          elements: '<lumen-dot-shape text="100"></lumen-dot-shape>'
        },
        props: [
          {
            name: 'text',
            type: 'string'
          },
          {
            name: 'label',
            type: 'string'
          },
          {
            name: 'count',
            type: 'number'
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'true'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotShape.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dots.tsx',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-shape.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-status-lattice.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotStatus',
      type: 'component',
      category: 'Feedback',
      description:
        'A small loader made of dots that turn into a check or a cross. CSS animates it, so it works without JavaScript and inside buttons.',
      contract: {
        imports: {
          astro: "import { DotStatus } from '@santi020k/lumen-astro'",
          react: "import { DotStatus } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotStatus status="pending" label="Saving" />',
          react: '<DotStatus status="pending" label="Saving" />',
          elements: '<lumen-dot-status status="pending" label="Saving"></lumen-dot-status>'
        },
        props: [
          {
            name: 'status',
            type: 'pending | success | error',
            default: 'pending'
          },
          {
            name: 'label',
            type: 'string'
          },
          {
            name: 'pattern',
            type: 'ripple | orbit | scan',
            default: 'ripple'
          },
          {
            name: 'size',
            type: 'sm | md | lg',
            default: 'md'
          },
          {
            name: 'tone',
            type: 'semantic | inherit',
            default: 'semantic'
          }
        ]
      },
      files: [
        'packages/astro/components/DotStatus.astro',
        'packages/react/src/dots.tsx',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-status.ts',
        'packages/core/src/dot-status-lattice.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'DotSurface',
      type: 'component',
      category: 'Feedback',
      description:
        'Scatters a card or panel into dots while its content is pending, then settles the dots into the finished content or into the danger color. A label announces each change.',
      contract: {
        imports: {
          astro: "import { DotSurface } from '@santi020k/lumen-astro'",
          react: "import { DotSurface } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotSurface status="pending" label="Adding your card"><Card>Lumen Pay •••• 4821</Card></DotSurface>',
          react: '<DotSurface status={status} label={statusLabel}><Card>Lumen Pay •••• 4821</Card></DotSurface>',
          elements:
            '<lumen-dot-surface status="pending" label="Adding your card"><lumen-card>Lumen Pay •••• 4821</lumen-card></lumen-dot-surface>'
        },
        props: [
          {
            name: 'status',
            type: 'pending | ready | error',
            default: 'pending'
          },
          {
            name: 'label',
            type: 'string'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotSurface.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dots.tsx',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-surface.ts',
        'packages/core/src/dot-regions.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-status-lattice.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotText',
      type: 'component',
      category: 'Data display',
      description: 'Reveals a short word or number in dots while keeping the text selectable.',
      contract: {
        imports: {
          astro: "import { DotText } from '@santi020k/lumen-astro'",
          react: "import { DotText } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotText text="Hello" />',
          react: '<DotText text="Hello" />',
          elements: '<lumen-dot-text text="Hello"></lumen-dot-text>'
        },
        props: [
          {
            name: 'text',
            type: 'string',
            required: true
          },
          {
            name: 'reveal',
            type: 'sweep | rise',
            default: 'sweep'
          },
          {
            name: 'count',
            type: 'number'
          },
          {
            name: 'interactive',
            type: 'boolean',
            default: 'true'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotText.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-art.tsx',
        'packages/elements/src/components/dot-art.ts',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-shape.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'DotVeil',
      type: 'component',
      category: 'Data display',
      description:
        'Covers a spoiler, a code or an answer with loose dots until someone asks for it. The page still contains the content, so it hides from view and does not protect.',
      contract: {
        imports: {
          astro: "import { DotVeil } from '@santi020k/lumen-astro'",
          react: "import { DotVeil } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotVeil label="the ending"><p>The butler did it.</p></DotVeil>',
          react: '<DotVeil label="the ending"><p>The butler did it.</p></DotVeil>',
          elements: '<lumen-dot-veil label="the ending"><p>The butler did it.</p></lumen-dot-veil>'
        },
        props: [
          {
            name: 'label',
            type: 'string'
          },
          {
            name: 'open',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'labels',
            type: 'Partial<LumenDotVeilLabels>'
          },
          {
            name: 'tone',
            type: 'neutral | brand | accent',
            default: 'neutral'
          }
        ],
        events: ['ui:dot-veil-change']
      },
      files: [
        'packages/astro/components/DotVeil.astro',
        'packages/astro/runtime/controllers/dot-veil.ts',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dots.tsx',
        'packages/elements/src/components/dots.ts',
        'packages/core/src/dot-veil.ts',
        'packages/core/src/dot-veil-options.ts',
        'packages/core/src/dot-veil-model.ts',
        'packages/core/src/dot-regions.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/core/src/dot-model.ts',
        'packages/core/src/dot-status-lattice.ts',
        'packages/core/src/dot-options.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Button', 'styles', 'runtime']
    },
    {
      name: 'VoiceRecorder',
      type: 'component',
      category: 'Media',
      description:
        'Record a short voice note, pause, preview it with DotWave and trim the WAV file that a multipart form submits.',
      contract: {
        imports: {
          astro: "import { VoiceRecorder } from '@santi020k/lumen-astro'",
          react: "import { VoiceRecorder } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<VoiceRecorder label="Voice note" name="voice" />',
          react: '<VoiceRecorder label="Voice note" name="voice" />',
          elements: '<lumen-voice-recorder label="Voice note" name="voice"></lumen-voice-recorder>'
        },
        props: [
          {
            name: 'name',
            type: 'string',
            required: true
          },
          {
            name: 'label',
            type: 'string',
            required: true
          },
          {
            name: 'disabled',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'maxSeconds',
            type: 'number',
            default: '120'
          },
          {
            name: 'fallback',
            type: 'string'
          },
          {
            name: 'labels',
            type: 'Partial<LumenVoiceRecorderLabels>'
          },
          {
            name: 'onRecordingChange',
            type: '(detail: LumenVoiceRecorderChangeDetail) => void'
          }
        ],
        events: ['ui:voice-recorder-change'],
        runtime:
          'Mount UIPrimitives once in Astro. Use HTTPS or localhost and provide a text field. Only an explicit press requests microphone access. The recording stays on this device until the host submits it.',
        stylingParts: [
          'voice-recorder',
          'voice-recorder-capture',
          'voice-recorder-meter',
          'voice-recorder-time',
          'voice-recorder-actions',
          'voice-recorder-review',
          'voice-recorder-trim',
          'voice-recorder-status'
        ],
        tokens: ['ink', 'ink-soft', 'surface', 'surface-muted', 'line', 'brand', 'danger']
      },
      files: [
        'packages/core/src/voice-audio.ts',
        'packages/core/src/voice-recorder.ts',
        'packages/astro/components/VoiceRecorder.astro',
        'packages/astro/runtime/controllers/voice-recorder.ts',
        'packages/react/src/voice-recorder.tsx',
        'packages/elements/src/components/voice-recorder.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Button', 'DotWave', 'styles', 'runtime']
    },
    {
      name: 'DotWave',
      type: 'component',
      category: 'Media',
      description:
        "Plays a sound over a wave of dots that settle as you hear them. It has a play button, a position control and the time, and falls back to the browser's own player without JavaScript.",
      contract: {
        imports: {
          astro: "import { DotWave } from '@santi020k/lumen-astro'",
          react: "import { DotWave } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<DotWave label="Rain in the old town" src="/rain.mp3" />',
          react: '<DotWave label="Rain in the old town" src="/rain.mp3" />',
          elements: '<lumen-dot-wave label="Rain in the old town" src="/rain.mp3"></lumen-dot-wave>'
        },
        props: [
          {
            name: 'src',
            type: 'string',
            required: true
          },
          {
            name: 'label',
            type: 'string',
            required: true
          },
          {
            name: 'peaks',
            type: 'readonly number[]'
          },
          {
            name: 'duration',
            type: 'number'
          },
          {
            name: 'preload',
            type: 'none | metadata | auto',
            default: 'metadata'
          },
          {
            name: 'labels',
            type: 'Partial<LumenDotWaveLabels>'
          },
          {
            name: 'tone',
            type: 'brand | accent | neutral',
            default: 'brand'
          }
        ]
      },
      files: [
        'packages/astro/components/DotWave.astro',
        'packages/astro/runtime/controllers/dots.ts',
        'packages/react/src/dot-views.tsx',
        'packages/elements/src/components/dot-views.ts',
        'packages/core/src/dot-wave.ts',
        'packages/core/src/dot-wave-options.ts',
        'packages/core/src/dots.ts',
        'packages/core/src/dot-engine.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'MotionToggle',
      type: 'component',
      category: 'Actions',
      description:
        'Pauses every Lumen animation on the page and remembers the choice. It hides itself when the system already asks for reduced motion.',
      contract: {
        imports: {
          astro: "import { MotionToggle } from '@santi020k/lumen-astro'",
          react: "import { MotionToggle } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<MotionToggle />',
          react: '<MotionToggle />',
          elements: '<lumen-motion-toggle></lumen-motion-toggle>'
        },
        props: [
          {
            name: 'label',
            type: 'string',
            default: 'Pause motion'
          },
          {
            name: 'storageKey',
            type: 'string',
            default: 'lumen-motion'
          }
        ]
      },
      files: [
        'packages/astro/components/MotionToggle.astro',
        'packages/astro/runtime/controllers/motion-toggle.ts',
        'packages/react/src/motion-toggle.tsx',
        'packages/elements/src/components/motion-toggle.ts',
        'packages/core/src/motion-pause.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'ChoiceList',
      type: 'component',
      description: 'Shows checkbox or radio cards as rows in one frame under a shared question.',
      category: 'Forms',
      files: ['packages/astro/components/ChoiceList.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['CheckboxCard', 'RadioCard', 'styles']
    },
    {
      name: 'FieldGroup',
      type: 'component',
      description: 'Joins related fields, such as card number, expiry and code, in one frame.',
      category: 'Forms',
      files: ['packages/astro/components/FieldGroup.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Field', 'styles']
    },
    {
      name: 'FormActions',
      type: 'component',
      description: 'Closes a form with its buttons and an optional announced status, and can stick to the viewport.',
      category: 'Forms',
      files: ['packages/astro/components/FormActions.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Button', 'styles']
    },
    {
      name: 'FormSection',
      type: 'component',
      description: 'Titles a part of a form and sets its description beside the fields when there is room.',
      category: 'Forms',
      files: ['packages/astro/components/FormSection.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Field', 'styles']
    },
    {
      name: 'AnimatedNumber',
      type: 'component',
      category: 'Data display',
      description:
        'Animates a formatted metric while keeping one stable accessible value: a count-up, or an odometer whose digit reels roll into place the first time it is seen.',
      files: [
        'packages/astro/components/AnimatedNumber.astro',
        'packages/astro/runtime/UIPrimitives.astro',
        'packages/astro/styles/lumen.css',
        'packages/react/src/components.tsx'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'RevealGroup',
      type: 'component',
      category: 'Layout',
      description: 'Reveals a group of direct children with tokenized, reduced-motion-aware staggering.',
      contract: {
        imports: {
          astro: "import { RevealGroup } from '@santi020k/lumen-astro'"
        },
        usage: {
          astro: '<RevealGroup as="ul"><li>First</li><li>Second</li></RevealGroup>'
        },
        props: [
          {
            name: 'as',
            type: 'div | ul | ol | section',
            default: 'div'
          },
          {
            name: 'animation',
            type: 'fade | slide-up | scale | curtain | rule',
            default: 'slide-up'
          },
          {
            name: 'distance',
            type: 'sm | md | lg',
            default: 'md'
          },
          {
            name: 'duration',
            type: 'fast | standard | slow | entrance | scene',
            default: 'slow'
          },
          {
            name: 'stagger',
            type: 'number',
            default: '80'
          },
          {
            name: 'once',
            type: 'boolean',
            default: 'true'
          }
        ],
        composition: ['Children remain direct children of the selected semantic root.'],
        runtime: 'Mount the Astro runtime once; content remains readable before JavaScript and with reduced motion.',
        tokens: [
          'motion-duration-fast',
          'motion-duration-standard',
          'motion-duration-slow',
          'motion-duration-entrance',
          'motion-duration-scene',
          'reveal-distance-sm',
          'reveal-distance-md',
          'reveal-distance-lg'
        ]
      },
      files: [
        'packages/astro/components/RevealGroup.astro',
        'packages/astro/runtime/UIPrimitives.astro',
        'packages/astro/styles/lumen.css',
        'packages/react/src/components.tsx'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'ScrollReveal',
      type: 'component',
      category: 'Layout',
      description: 'Animates wrapped content as it first enters the viewport.',
      files: [
        'packages/astro/components/ScrollReveal.astro',
        'packages/astro/runtime/UIPrimitives.astro',
        'packages/astro/styles/lumen.css',
        'packages/react/src/components.tsx'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'SplitText',
      type: 'component',
      category: 'Data display',
      description:
        'Splits a heading or phrase into masked word or character spans for a staggered, reduced-motion-aware reveal.',
      contract: {
        imports: {
          astro: "import { SplitText } from '@santi020k/lumen-astro'"
        },
        usage: {
          astro: '<h1><SplitText text="Ship calm interfaces" trigger="load" /></h1>'
        },
        props: [
          {
            name: 'text',
            type: 'string',
            default: 'required'
          },
          {
            name: 'by',
            type: 'word | char | line',
            default: 'word'
          },
          {
            name: 'as',
            type: 'span | div | p | h1 | h2 | h3 | h4 | h5 | h6',
            default: 'span'
          },
          {
            name: 'trigger',
            type: 'visible | load | none',
            default: 'visible'
          },
          {
            name: 'stagger',
            type: 'number',
            default: '40'
          },
          {
            name: 'maxDelay',
            type: 'number',
            default: 'none'
          },
          {
            name: 'offset',
            type: 'number',
            default: '0'
          },
          {
            name: 'duration',
            type: 'fast | standard | slow | entrance | scene',
            default: 'slow'
          }
        ],
        composition: [
          'Text is split during render; assistive technology reads one visually hidden copy while the split spans are aria-hidden.',
          'Use offset to continue one stagger across several SplitText runs inside the same heading.',
          'Use trigger="none" inside ScrollReveal or RevealGroup to let that reveal drive the words.',
          "maxDelay caps the last item's delay for this run only, so long headings shorten the stagger instead of dragging on; runs that continue one sequence with offset each derive their own step.",
          'by="line" renders words and the runtime staggers each rendered line as one step, regrouping after resizes; without JavaScript the words rise one by one. Pair it with trigger visible or none. Keep a count or badge outside SplitText as a sibling so it is not split.'
        ],
        runtime:
          'Mount the Astro runtime once for trigger="visible" or by="line"; load reveals are CSS-only, and text stays visible before JavaScript and with reduced motion.',
        tokens: [
          'motion-duration-fast',
          'motion-duration-standard',
          'motion-duration-slow',
          'motion-duration-entrance',
          'motion-duration-scene'
        ]
      },
      files: [
        'packages/astro/components/SplitText.astro',
        'packages/astro/runtime/UIPrimitives.astro',
        'packages/astro/styles/lumen.css',
        'packages/react/src/split-text.tsx'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'Stat',
      type: 'component',
      category: 'Data display',
      description:
        'Pairs one prominent metric with a short label, or frames composed StatLabel, StatValue and StatTrend parts.',
      contract: {
        imports: {
          astro: "import { Stat, StatLabel, StatValue } from '@santi020k/lumen-astro'",
          react: "import { Stat, StatLabel, StatValue } from '@santi020k/lumen-react'"
        },
        usage: {
          astro: '<Stat as="article"><StatLabel>Revenue</StatLabel><StatValue>$12,400</StatValue></Stat>',
          react: '<Stat as="article"><StatLabel>Revenue</StatLabel><StatValue>$12,400</StatValue></Stat>'
        },
        props: [
          {
            name: 'as',
            type: 'article | div | section',
            default: 'div'
          },
          {
            name: 'variant',
            type: 'accent | bare | default | glass',
            default: 'default'
          },
          {
            name: 'label',
            type: 'string'
          },
          {
            name: 'value',
            type: 'string'
          }
        ],
        composition: ['Prefer StatLabel, StatValue, StatDescription, StatIcon, and StatTrend for structured content.'],
        stylingParts: ['stat', 'stat-label', 'stat-value', 'stat-description', 'stat-icon', 'stat-trend'],
        tokens: ['surface', 'line', 'ink', 'ink-muted', 'brand-soft']
      },
      files: ['packages/astro/components/Stat.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'StatDescription',
      type: 'component',
      description: 'Adds supporting context to a composed statistic.',
      category: 'Data display',
      files: ['packages/astro/components/StatDescription.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Stat', 'styles']
    },
    {
      name: 'StatGroup',
      type: 'component',
      description: 'Arranges related Stats in a responsive row that wraps on narrow widths, with optional dividers.',
      category: 'Data display',
      files: ['packages/astro/components/StatGroup.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Stat', 'styles']
    },
    {
      name: 'StatIcon',
      type: 'component',
      description: 'Provides an icon region for a composed statistic.',
      category: 'Data display',
      files: ['packages/astro/components/StatIcon.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Stat', 'styles']
    },
    {
      name: 'StatLabel',
      type: 'component',
      description: 'Labels a composed statistic.',
      category: 'Data display',
      files: ['packages/astro/components/StatLabel.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Stat', 'styles']
    },
    {
      name: 'StatTrend',
      type: 'component',
      description: 'Communicates a metric delta with a semantic tone.',
      category: 'Data display',
      files: ['packages/astro/components/StatTrend.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Stat', 'styles']
    },
    {
      name: 'StatValue',
      type: 'component',
      description: 'Displays the prominent value in a composed statistic.',
      category: 'Data display',
      files: ['packages/astro/components/StatValue.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['Stat', 'styles']
    },
    {
      name: 'Stack',
      type: 'component',
      description: 'Arranges children with tokenized direction, spacing, and alignment.',
      category: 'Layout',
      files: ['packages/astro/components/Stack.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Meter',
      type: 'component',
      category: 'Data display',
      description: 'Displays a scalar value within a known range, optionally as one segment per slot for quotas.',
      files: [
        'packages/core/src/status-display.ts',
        'packages/astro/components/Meter.astro',
        'packages/react/src/server-components.tsx'
      ]
    },
    {
      name: 'Note',
      type: 'component',
      category: 'Data display',
      description:
        'Deprecated: use Callout, which takes the same label. Keeps supplementary information beside nearby content.',
      files: ['packages/astro/components/Note.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Rating',
      type: 'component',
      category: 'Data display',
      description: 'Collects or shows a star score within a maximum, with a read-only mode.',
      files: ['packages/astro/components/Rating.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Timeline',
      type: 'component',
      category: 'Data display',
      description: 'Orders milestones or activity events along a chronological track.',
      files: ['packages/astro/components/Timeline.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Timer',
      type: 'component',
      description: 'Shows a live countdown or elapsed time that ticks each second without announcing every tick.',
      category: 'Data display',
      files: [
        'packages/astro/components/Timer.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'AnimatedLogo',
      type: 'component',
      category: 'Brand',
      description: 'Reveals any inline SVG logo with accessible, reduced-motion-aware animation.',
      files: ['packages/astro/components/AnimatedLogo.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'AnimatedPortrait',
      type: 'component',
      category: 'Brand',
      description:
        'Deprecated: compose Image with Badge. Frames one portrait with a fixed ratio and two profile facts.',
      files: ['packages/astro/components/AnimatedPortrait.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'ButtonLink',
      type: 'component',
      category: 'Navigation',
      description: 'A button-styled link.',
      files: ['packages/astro/components/ButtonLink.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'CoverImage',
      type: 'component',
      category: 'Data display',
      description: 'Presents editorial artwork for a card or article header, with optional hover lift and gradient.',
      files: ['packages/astro/components/CoverImage.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'GradientDivider',
      type: 'component',
      category: 'Layout',
      description: 'Separates page sections with a decorative brand-colored gradient line.',
      files: ['packages/astro/components/GradientDivider.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Stepper',
      type: 'component',
      category: 'Navigation',
      description: 'A multi-step progress indicator.',
      files: ['packages/astro/components/Stepper.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Steps',
      type: 'component',
      description:
        'Numbers documentation or quick-start steps in an ordered list, with an optional rail between markers.',
      category: 'Layout',
      files: [
        'packages/core/src/content-lists.ts',
        'packages/astro/components/Steps.astro',
        'packages/astro/components/StepsItem.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'FileUpload',
      type: 'component',
      category: 'Forms',
      description: 'A file upload input with drag-and-drop support.',
      files: ['packages/astro/components/FileUpload.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Tour',
      type: 'component',
      category: 'Overlays',
      description: 'A guided product tour component.',
      files: ['packages/astro/components/Tour.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Anchor',
      type: 'component',
      category: 'Navigation',
      description: 'A side navigation anchor for in-page sections.',
      files: ['packages/astro/components/Anchor.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Segmented',
      type: 'component',
      category: 'Forms',
      description: 'A segmented control for mutually exclusive options.',
      files: ['packages/astro/components/Segmented.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Toolbar',
      type: 'component',
      category: 'Layout',
      description: 'A horizontal toolbar for grouping actions.',
      files: ['packages/astro/components/Toolbar.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Descriptions',
      type: 'component',
      category: 'Data display',
      description: 'A key-value description list component.',
      files: ['packages/astro/components/Descriptions.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'DescriptionItem',
      type: 'component',
      description: 'Composes rich description item content.',
      category: 'Data display',
      files: ['packages/astro/components/DescriptionItem.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'DescriptionTerm',
      type: 'component',
      description: 'Composes rich description term content.',
      category: 'Data display',
      files: ['packages/astro/components/DescriptionTerm.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'DescriptionDetail',
      type: 'component',
      description: 'Composes rich description detail content.',
      category: 'Data display',
      files: ['packages/astro/components/DescriptionDetail.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'Popconfirm',
      type: 'component',
      category: 'Overlays',
      description: 'A confirmation popover for destructive actions.',
      files: ['packages/astro/components/Popconfirm.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Transfer',
      type: 'component',
      category: 'Forms',
      description: 'A dual-panel list for transferring items between sets.',
      files: ['packages/astro/components/Transfer.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Cascader',
      type: 'component',
      category: 'Forms',
      description: 'A cascading selector for hierarchical options.',
      files: ['packages/astro/components/Cascader.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'TreeSelect',
      type: 'component',
      category: 'Forms',
      description: 'A dropdown backed by a hierarchical tree of options.',
      files: ['packages/astro/components/TreeSelect.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Mentions',
      type: 'component',
      category: 'Forms',
      description: 'A textarea with @-mention autocomplete.',
      files: ['packages/astro/components/Mentions.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'QRCode',
      type: 'component',
      category: 'Data display',
      description: 'A scannable QR code with module shapes, colors and a logo.',
      files: ['packages/astro/components/QRCode.astro', 'packages/react/src/qr-code.tsx']
    },
    {
      name: 'Watermark',
      type: 'component',
      category: 'Layout',
      description: 'Overlays a text or image watermark on content.',
      files: ['packages/astro/components/Watermark.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Affix',
      type: 'component',
      category: 'Layout',
      description:
        'Deprecated: use position: sticky in your own CSS. Sticks content to the top or bottom edge while it scrolls.',
      files: ['packages/astro/components/Affix.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'SpeedDial',
      type: 'component',
      category: 'Navigation',
      description: 'A floating action button with expandable sub-actions.',
      files: ['packages/astro/components/SpeedDial.astro', 'packages/react/src/components.tsx']
    },
    {
      name: 'Grid',
      type: 'component',
      category: 'Layout',
      description: 'Arranges content in fixed or responsive tokenized columns.',
      files: ['packages/astro/components/Grid.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'ScatterChart',
      type: 'component',
      category: 'Data display',
      description: 'Shows numeric scatter and bubble relationships with accessible fallback data.',
      files: [
        'packages/astro/components/ScatterChart.astro',
        'packages/astro/components/Chart.astro',
        'packages/astro/components/ChartDatumActions.astro',
        'packages/astro/runtime/chart-actions.ts',
        'packages/astro/runtime/controllers/chart-activation.ts',
        'packages/astro/runtime/UIPrimitives.astro',
        'packages/astro/styles/lumen.css',
        'packages/react/src/components.tsx'
      ],
      dependencies: ['Button', 'Chart', 'styles']
    },
    {
      name: 'Heatmap',
      type: 'component',
      category: 'Data display',
      description: 'Encodes a labeled matrix with the canonical sequential visualization scale.',
      files: [
        'packages/astro/components/Heatmap.astro',
        'packages/astro/components/Chart.astro',
        'packages/astro/components/ChartDatumActions.astro',
        'packages/astro/runtime/chart-actions.ts',
        'packages/astro/runtime/controllers/chart-activation.ts',
        'packages/astro/runtime/UIPrimitives.astro',
        'packages/astro/styles/lumen.css',
        'packages/react/src/components.tsx'
      ],
      dependencies: ['Button', 'Chart', 'styles']
    },
    {
      name: 'RangeChart',
      type: 'component',
      category: 'Data display',
      description: 'Shows ordered low-to-high intervals as a tokenized range band.',
      files: [
        'packages/astro/components/RangeChart.astro',
        'packages/astro/components/Chart.astro',
        'packages/astro/components/ChartDatumActions.astro',
        'packages/astro/runtime/chart-actions.ts',
        'packages/astro/runtime/controllers/chart-activation.ts',
        'packages/astro/runtime/UIPrimitives.astro',
        'packages/astro/styles/lumen.css',
        'packages/react/src/components.tsx'
      ],
      dependencies: ['Button', 'Chart', 'styles']
    },
    {
      name: 'ComboChart',
      type: 'component',
      category: 'Data display',
      description: 'Mixes bars, lines, and areas on one meaningful shared value domain.',
      files: [
        'packages/astro/components/ComboChart.astro',
        'packages/astro/components/Chart.astro',
        'packages/astro/components/ChartDatumActions.astro',
        'packages/astro/runtime/chart-actions.ts',
        'packages/astro/runtime/controllers/chart-activation.ts',
        'packages/astro/runtime/UIPrimitives.astro',
        'packages/astro/styles/lumen.css',
        'packages/react/src/components.tsx'
      ],
      dependencies: ['Button', 'Chart', 'styles']
    },
    {
      name: 'VisuallyHidden',
      type: 'component',
      category: 'Layout',
      description: 'Keeps meaningful content available to assistive technology without displaying it.',
      files: ['packages/astro/components/VisuallyHidden.astro', 'packages/astro/styles/lumen.css'],
      dependencies: ['styles']
    },
    {
      name: 'CalendarHeatmap',
      type: 'component',
      category: 'Data display',
      description: 'Shows daily activity on a date-only calendar with explicit missing observations.',
      files: [
        'packages/astro/components/CalendarHeatmap.astro',
        'packages/astro/components/Chart.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Chart', 'styles']
    },
    {
      name: 'FunnelChart',
      type: 'component',
      category: 'Data display',
      description: 'Compares ordered conversion stages without inferring conversion rates.',
      files: [
        'packages/astro/components/FunnelChart.astro',
        'packages/astro/components/Chart.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Chart', 'styles']
    },
    {
      name: 'BoxPlot',
      type: 'component',
      category: 'Data display',
      description: 'Shows precomputed quartiles, whiskers, medians, and outliers on one numeric scale.',
      files: [
        'packages/astro/components/BoxPlot.astro',
        'packages/astro/components/Chart.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Chart', 'styles']
    },
    {
      name: 'BulletChart',
      type: 'component',
      category: 'Data display',
      description: 'Compares an actual value with a target and optional labeled performance ranges.',
      files: [
        'packages/astro/components/BulletChart.astro',
        'packages/astro/components/Chart.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Chart', 'styles']
    },
    {
      name: 'LollipopChart',
      type: 'component',
      category: 'Data display',
      description: 'Rank categories using a dot and a zero-based stem.',
      files: [
        'packages/astro/components/LollipopChart.astro',
        'packages/astro/internal/ComparisonChart.astro',
        'packages/astro/components/Chart.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Chart', 'styles']
    },
    {
      name: 'DumbbellChart',
      type: 'component',
      category: 'Data display',
      description: 'Compare two measurements per category with connected dots.',
      files: [
        'packages/astro/components/DumbbellChart.astro',
        'packages/astro/internal/ComparisonChart.astro',
        'packages/astro/components/Chart.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Chart', 'styles']
    },
    {
      name: 'Histogram',
      type: 'component',
      category: 'Data display',
      description: 'Shows application-supplied numeric bins using counts or frequency density.',
      files: [
        'packages/astro/components/Histogram.astro',
        'packages/astro/internal/IntervalChart.astro',
        'packages/astro/components/Chart.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Chart', 'styles']
    },
    {
      name: 'WaterfallChart',
      type: 'component',
      category: 'Data display',
      description: 'Explains signed changes and explicit totals with an accessible balance table.',
      files: [
        'packages/astro/components/WaterfallChart.astro',
        'packages/astro/internal/IntervalChart.astro',
        'packages/astro/components/Chart.astro',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['Chart', 'styles']
    },
    {
      name: 'ChangeSummary',
      type: 'component',
      category: 'Data display',
      description: 'Compares explicit current and proposed values with visible changed state.',
      files: [
        'packages/astro/components/ChangeSummary.astro',
        'packages/react/src/change-summary.tsx',
        'packages/elements/src/components/dashboard.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'FilterBar',
      type: 'component',
      category: 'Data display',
      description: 'Composes host-owned dashboard filters, active criteria, and result announcements.',
      files: [
        'packages/astro/components/FilterBar.astro',
        'packages/react/src/dashboard.tsx',
        'packages/elements/src/components/dashboard.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'ChartMotion',
      type: 'component',
      category: 'Data display',
      description: 'Animates decorative stable SVG marks while accessible data updates immediately.',
      files: [
        'packages/astro/components/ChartMotion.astro',
        'packages/react/src/visual-interactions.tsx',
        'packages/elements/src/components/visual-interactions.ts'
      ],
      dependencies: ['styles']
    },
    {
      name: 'Thread',
      type: 'component',
      category: 'Layout',
      description: 'Connects two elements with a line that follows their positions.',
      contract: {
        imports: {
          astro: "import { Thread } from '@santi020k/lumen-astro'",
          react: "import { Thread } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<Thread from="save" to="saved" variant="dotted" />',
          react: '<Thread from="save" to="saved" variant="dotted" />',
          elements: '<lumen-thread from="save" to="saved" variant="dotted"></lumen-thread>'
        },
        props: [
          {
            name: 'from',
            type: 'string',
            required: true
          },
          {
            name: 'to',
            type: 'string',
            required: true
          },
          {
            name: 'variant',
            type: 'solid | dotted | dashed | glow',
            default: 'solid'
          },
          {
            name: 'motion',
            type: 'pulse | flow | none',
            default: 'pulse'
          }
        ]
      },
      files: [
        'packages/astro/components/Thread.astro',
        'packages/astro/runtime/controllers/thread.ts',
        'packages/react/src/thread.tsx',
        'packages/elements/src/components/thread.ts',
        'packages/core/src/thread.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'MotionGroup',
      type: 'component',
      category: 'Interaction',
      description:
        'Animates stable keyed children while preserving application ownership of order, with an optional capped stagger for entering items.',
      files: [
        'packages/astro/components/MotionGroup.astro',
        'packages/react/src/visual-interactions.tsx',
        'packages/elements/src/components/visual-interactions.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'VisualEffect',
      type: 'component',
      category: 'Layout',
      description: 'Optional semantic mesh, aurora, spotlight, grain, border, draw, and depth effects.',
      files: [
        'packages/astro/components/VisualEffect.astro',
        'packages/react/src/visual-interactions.tsx',
        'packages/elements/src/components/visual-interactions.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'ApprovalCard',
      type: 'component',
      category: 'AI',
      description: 'Collects an explicit decision for an application-owned pending request.',
      files: [
        'packages/astro/components/ApprovalCard.astro',
        'packages/react/src/ai-surfaces.tsx',
        'packages/elements/src/components/ai-surfaces.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'PromptComposer',
      type: 'component',
      category: 'AI',
      description: 'Accessible prompt input with submit and stop requests.',
      files: [
        'packages/astro/components/PromptComposer.astro',
        'packages/react/src/ai-surfaces.tsx',
        'packages/elements/src/components/ai-surfaces.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'SourceCitation',
      type: 'component',
      category: 'AI',
      description: 'Named source link restricted to safe web URLs and local paths.',
      files: [
        'packages/astro/components/SourceCitation.astro',
        'packages/react/src/ai-surfaces.tsx',
        'packages/elements/src/components/ai-surfaces.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'Marquee',
      type: 'component',
      category: 'Layout',
      description:
        'Decorative CSS-only scrolling band of short items with a no-JavaScript pause control that rests as a static line under reduced motion. Optional velocity speeds the loop with page scroll and can reverse it while scrolling up.',
      files: [
        'packages/astro/components/Marquee.astro',
        'packages/astro/runtime/controllers/marquee.ts',
        'packages/react/src/marquee.tsx',
        'packages/react/src/marquee-velocity.tsx',
        'packages/elements/src/components/marquee.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'ShareLinks',
      type: 'component',
      category: 'Navigation',
      description: 'Labelled share actions: copy link, optional native share sheet, and encoded platform intent links.',
      files: [
        'packages/astro/components/ShareLinks.astro',
        'packages/astro/runtime/controllers/share-links.ts',
        'packages/react/src/share-links.tsx',
        'packages/elements/src/components/share-links.ts',
        'packages/core/src/share.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'Button', 'CopyButton']
    },
    {
      name: 'Testimonial',
      type: 'component',
      category: 'Data display',
      description: 'Attributed quote figure with a decorative mark, optional source, and author identity caption.',
      files: [
        'packages/astro/components/Testimonial.astro',
        'packages/react/src/testimonial.tsx',
        'packages/elements/src/components/testimonial.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'Avatar']
    },
    {
      name: 'TestimonialGroup',
      type: 'component',
      category: 'Data display',
      description: 'Spotlight or grid layout for testimonials that collapses to one column at narrow widths.',
      files: [
        'packages/astro/components/TestimonialGroup.astro',
        'packages/react/src/testimonial.tsx',
        'packages/elements/src/components/testimonial.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'Testimonial']
    },
    {
      name: 'TextRoll',
      type: 'component',
      category: 'Interaction',
      description:
        'Rolls a short link or button label upward on hover or keyboard focus while assistive technology reads it once.',
      files: [
        'packages/astro/components/TextRoll.astro',
        'packages/react/src/text-roll.tsx',
        'packages/elements/src/components/text-roll.ts',
        'packages/core/src/text-roll.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'Parallax',
      type: 'component',
      category: 'Layout',
      description:
        'Decorative CSS scroll-driven parallax that moves direct children while the root crosses the viewport, with offsets, a constant zoom, and clipping for framed images. It stays static under reduced motion.',
      contract: {
        imports: {
          astro: "import { Image, Parallax } from '@santi020k/lumen-astro'",
          react: "import { Image, Parallax } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro:
            '<Parallax clip from={-3} to={3} zoom={1.08}><Image alt="Team planning around a whiteboard" src={cover} /></Parallax>',
          react:
            '<Parallax clip from={-3} to={3} zoom={1.08}><Image alt="Team planning around a whiteboard" height={800} src="/team.jpg" width={1200} /></Parallax>',
          elements:
            '<lumen-parallax clip from="-3" to="3" zoom="1.08"><lumen-image><img alt="Team planning around a whiteboard" height="800" src="/team.jpg" width="1200"></lumen-image></lumen-parallax>'
        },
        props: [
          {
            name: 'as',
            type: 'div | figure | section',
            default: 'div'
          },
          {
            name: 'from',
            type: 'number',
            default: '-6'
          },
          {
            name: 'to',
            type: 'number',
            default: '6'
          },
          {
            name: 'zoom',
            type: 'number',
            default: '1'
          },
          {
            name: 'clip',
            type: 'boolean',
            default: 'false'
          }
        ],
        composition: [
          "from and to are vertical offsets as percentages of each child's own height, clamped to -50 to 50; zoom is clamped to 1 to 1.5.",
          'Every direct child moves with the individual translate and scale properties, so the observed root never moves. Lumen owns translate, scale, and animation on direct children; wrap a child that already sets them or runs its own animation, such as a ScrollReveal. A figure caption or a nested Parallax root stays put.',
          'For framed photos use clip with a zoom of at least 1 + 2 x the largest offset, for example from={-3} to={3} zoom={1.08}. A column that drifts past copy uses from={0} to={-20}; keep unclipped drift modest because a moving child paints above its neighbors and can cover their links. Zoom tops out at 1.5, so clipped offsets beyond 25 cannot stay covered.',
          'Decorative only: content order, reading order, and focus never change. Keep text readable at every offset.',
          'as is Astro only. The React root is a div, and lumen-parallax is its own root.'
        ],
        runtime:
          'None. A CSS scroll-driven animation on a view timeline named on the root (range cover); children rest in place where scroll-driven animations are unsupported, under the system reduced-motion preference, and inside a data-ui-motion="reduce" ancestor.',
        stylingParts: ['parallax', 'parallax--clip']
      },
      files: [
        'packages/astro/components/Parallax.astro',
        'packages/react/src/scroll-motion.tsx',
        'packages/elements/src/components/scroll-motion.ts',
        'packages/core/src/scroll-motion.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'ViewProgress',
      type: 'component',
      category: 'Layout',
      description:
        'Exposes a registered, non-inherited --ui-view-progress number that runs from 0 to 1 on its own root while it crosses the viewport, for CSS-only scroll-linked styles. It rests at 1 under reduced motion.',
      contract: {
        imports: {
          astro: "import { ViewProgress } from '@santi020k/lumen-astro'",
          react: "import { ViewProgress } from '@santi020k/lumen-react'",
          elements: "import { defineLumenElements } from '@santi020k/lumen-elements/define'"
        },
        usage: {
          astro: '<ViewProgress as="section" class="arc-sheet" range="entry"><h2>Release notes</h2></ViewProgress>',
          react: '<ViewProgress className="arc-sheet" range="entry"><h2>Release notes</h2></ViewProgress>',
          elements: '<lumen-view-progress class="arc-sheet" range="entry"><h2>Release notes</h2></lumen-view-progress>'
        },
        props: [
          {
            name: 'as',
            type: 'div | section | article',
            default: 'div'
          },
          {
            name: 'range',
            type: 'cover | contain | entry | exit',
            default: 'cover'
          }
        ],
        composition: [
          'Style the root itself through class with calc(), for example .arc-sheet { border-start-start-radius: calc((1 - var(--ui-view-progress)) * 4rem); }.',
          '--ui-view-progress is a registered <number> that is not inherited, so a scrubbed frame restyles only that element. A descendant opts in with --ui-view-progress: inherit.',
          'range selects the part of the pass mapped to 0-1; unknown values use cover.',
          'Design the value 1 as the intended static appearance and keep text readable at every value.',
          'as is Astro only. The React root is a div, and lumen-view-progress is its own root.'
        ],
        runtime:
          'None. A CSS scroll-driven animation on view(); --ui-view-progress rests at 1 where scroll-driven animations are unsupported, under the system reduced-motion preference, and inside a data-ui-motion="reduce" ancestor.',
        stylingParts: [
          'view-progress',
          'view-progress--cover',
          'view-progress--contain',
          'view-progress--entry',
          'view-progress--exit'
        ]
      },
      files: [
        'packages/astro/components/ViewProgress.astro',
        'packages/react/src/scroll-motion.tsx',
        'packages/elements/src/components/scroll-motion.ts',
        'packages/core/src/scroll-motion.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'StreamMessage',
      type: 'component',
      category: 'AI',
      description: 'Separates streaming content from concise status announcements.',
      files: [
        'packages/astro/components/StreamMessage.astro',
        'packages/react/src/ai-surfaces.tsx',
        'packages/elements/src/components/ai-surfaces.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'ToolActivity',
      type: 'component',
      category: 'AI',
      description: 'Discloses application-owned tool progress and results.',
      files: [
        'packages/astro/components/ToolActivity.astro',
        'packages/react/src/ai-surfaces.tsx',
        'packages/elements/src/components/ai-surfaces.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    },
    {
      name: 'WorldMap',
      type: 'component',
      description:
        'An interactive dotted or solid world map with highlighted countries and location markers, and an optional entrance that assembles the dotted map.',
      category: 'Data display',
      files: [
        'packages/astro/components/WorldMap.astro',
        'packages/astro/runtime/controllers/world-map.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'SecretValue',
      type: 'component',
      description:
        'Masks a credential or PIN until the user reveals it, loads the value on demand, and offers copy only after reveal.',
      category: 'Data display',
      contract: {
        imports: {
          astro: "import { SecretValue } from '@santi020k/lumen-astro'"
        },
        usage: {
          astro: '<SecretValue id="api-key" label="API key" autoHideAfter={30000} />'
        },
        props: [
          {
            name: 'label',
            type: 'string'
          },
          {
            name: 'mask',
            type: 'string'
          },
          {
            name: 'maskLength',
            type: 'number',
            default: '8'
          },
          {
            name: 'dots',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'labels',
            type: 'Partial<LumenSecretValueLabels>'
          },
          {
            name: 'autoHideAfter',
            type: 'number'
          },
          {
            name: 'cacheOnHide',
            type: 'boolean',
            default: 'false'
          },
          {
            name: 'copy',
            type: 'boolean',
            default: 'true'
          },
          {
            name: 'value',
            type: 'string'
          },
          {
            name: 'embedValue',
            type: 'boolean',
            default: 'false'
          }
        ],
        events: ['ui:secret-value-request', 'ui:secret-value-change'],
        runtime:
          'Mount the default export from @santi020k/lumen-astro/runtime once above the component. Answer ui:secret-value-request with event.detail.respondWith(promise), or opt in to embedValue, which writes the value into page source.',
        stylingParts: [
          'secret-value',
          'secret-value-label',
          'secret-value-display',
          'secret-value-mask',
          'secret-value-text',
          'secret-value-copy',
          'secret-value-error'
        ],
        tokens: ['line', 'surface-muted', 'ink', 'ink-muted', 'danger']
      },
      files: [
        'packages/astro/components/SecretValue.astro',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Button', 'CopyButton', 'Spinner', 'styles', 'runtime']
    },
    {
      name: 'Reasoning',
      type: 'component',
      category: 'AI',
      description: 'Discloses model reasoning that opens while streaming and closes once when the answer arrives.',
      files: [
        'packages/astro/components/Reasoning.astro',
        'packages/react/src/ai-surfaces.tsx',
        'packages/elements/src/components/ai-surfaces.ts',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['styles', 'runtime']
    },
    {
      name: 'MessageActions',
      type: 'component',
      category: 'AI',
      description:
        'Groups copy, retry, and a good or bad rating under a message, with application-owned regeneration and feedback.',
      files: [
        'packages/astro/components/MessageActions.astro',
        'packages/react/src/ai-surfaces.tsx',
        'packages/elements/src/components/ai-surfaces.ts',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Button', 'CopyButton', 'styles', 'runtime']
    },
    {
      name: 'PromptSuggestions',
      type: 'component',
      category: 'AI',
      description: 'Offers starter prompts that fill or submit a PromptComposer.',
      files: [
        'packages/astro/components/PromptSuggestions.astro',
        'packages/react/src/ai-surfaces.tsx',
        'packages/elements/src/components/ai-surfaces.ts',
        'packages/astro/styles/lumen.css',
        'packages/astro/runtime/UIPrimitives.astro'
      ],
      dependencies: ['Button', 'styles', 'runtime']
    },
    {
      name: 'WorkspacePanel',
      type: 'component',
      description: 'Groups a titled header, optional controls, and the content they describe in a named panel.',
      category: 'Layout',
      files: [
        'packages/core/src/headers.ts',
        'packages/astro/components/WorkspacePanel.astro',
        'packages/react/src/server-components.tsx',
        'packages/elements/src/components/workspace-panel.ts',
        'packages/astro/styles/lumen.css'
      ],
      dependencies: ['styles']
    }
  ]
} as const satisfies LumenRegistry
