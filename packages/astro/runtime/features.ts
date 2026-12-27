import {
  amountFieldScope,
  comboboxScope,
  numberFieldScope,
  ratingScope,
  scrollCueScope,
  shareButtonScope,
  transferScope
} from './scope.js'
import type { LumenRuntimeFeature } from './types.js'

// Keep cleanup and dismissal hooks in the lazy modules so unrelated pages only pay for the lookup.
export const runtimeFeatures: readonly LumenRuntimeFeature[] = [
  {
    name: 'fields',
    selector: '.ui-field, [data-ui-field]',
    load: () => import('./features/fields.js').then(m => ({ init: m.initFields }))
  },
  {
    name: 'forms',
    selector: 'form[data-ui-form]',
    interactionRoot: 'form[data-ui-form]',
    load: () =>
      import('./features/forms.js').then(m => ({
        init: scope => {
          m.initFields(scope)

          m.initForms(scope)
        }
      }))
  },
  {
    name: 'character-count',
    selector: '[data-ui-character-count]',
    load: () => import('./features/character-count.js').then(m => m.runtimeController)
  },
  {
    name: 'password',
    selector: '[data-ui-password-field]',
    load: () =>
      import('./features/password.js').then(m => ({
        init: scope => {
          m.initPasswordFields(scope)
        }
      }))
  },
  {
    name: 'number-field',
    ...numberFieldScope,
    load: () => import('./features/number-field.js').then(m => m.runtimeController)
  },
  {
    name: 'secret-value',
    selector: '[data-ui-secret-value]',
    load: () => import('./features/secret-value.js').then(m => m.runtimeController)
  },
  {
    name: 'inline-edit',
    selector: '[data-ui-inline-edit]',
    load: () => import('./features/inline-edit.js').then(m => m.runtimeController)
  },
  {
    name: 'list-box',
    selector: '[data-ui-list-box]',
    load: () =>
      import('./features/list-box.js').then(m => ({
        init: scope => {
          m.initListBoxes(scope)
        }
      }))
  },
  {
    name: 'disclosures',
    selector: '[data-ui-popover], [data-ui-dropdown-menu], [data-ui-hover-card]',
    load: () => import('./features/disclosures.js').then(m => m.runtimeController)
  },
  {
    name: 'tabs',
    selector: '[data-ui-tabs]',
    load: () => import('./features/tabs.js').then(m => m.runtimeController)
  },
  {
    name: 'roving',
    selector: '[data-ui-menubar], [data-ui-radio-group], [data-ui-toggle-group], [data-ui-toolbar]',
    load: () =>
      import('./features/roving.js').then(m => ({
        init: scope => {
          m.initRovingGroups(scope)
        }
      }))
  },
  {
    name: 'toggles',
    selector: '[data-ui-toggle]',
    load: () =>
      import('./features/toggles.js').then(m => ({
        init: scope => {
          m.initToggles(scope)
        }
      }))
  },
  {
    name: 'heading-anchor',
    selector: '[data-ui-heading-anchor]',
    load: () => import('./features/heading-anchor.js').then(m => m.runtimeController)
  },
  {
    name: 'load-more',
    selector: '[data-ui-load-more]',
    load: () => import('./features/load-more.js').then(m => m.runtimeController)
  },
  {
    name: 'route-progress',
    selector: '[data-ui-route-progress]',
    load: () => import('./features/route-progress.js').then(m => m.runtimeController)
  },
  {
    name: 'reorderable-list',
    selector: '[data-ui-reorderable-list]',
    load: () => import('./features/reorderable-list.js').then(m => m.runtimeController)
  },
  {
    name: 'search-dialog',
    selector: '[data-ui-search-dialog], [data-ui-search-dialog-trigger]',
    load: () => import('./features/search-dialog.js').then(m => m.runtimeController)
  },
  {
    name: 'selection-bar',
    selector: '[data-ui-selection-bar]',
    load: () => import('./features/selection-bar.js').then(m => m.runtimeController)
  },
  {
    name: 'sidebar',
    selector: '[data-ui-sidebar]',
    load: () => import('./features/sidebar.js').then(m => m.runtimeController)
  },
  {
    name: 'banner',
    selector: '[data-ui-banner]',
    load: () => import('./features/banner.js').then(m => m.runtimeController)
  },
  {
    name: 'site-header',
    selector: '[data-ui-site-header]',
    load: () => import('./features/site-header.js').then(m => m.runtimeController)
  },
  {
    name: 'timer',
    selector: '[data-ui-timer]',
    load: () => import('./features/timer.js').then(m => m.runtimeController)
  },
  {
    name: 'swipe-card',
    selector: '[data-ui-swipe-card]',
    load: () => import('./features/swipe-card.js').then(m => m.runtimeController)
  },
  {
    name: 'theme-toggle',
    selector: '[data-ui-theme-toggle]',
    load: () =>
      import('./features/theme-toggle.js').then(m => ({
        init: scope => {
          m.initThemeToggles(scope)
        }
      }))
  },
  {
    name: 'language-toggle',
    selector: '[data-ui-language-toggle]',
    load: () =>
      import('./features/language-toggle.js').then(m => ({
        init: scope => {
          m.initLanguageToggles(scope)
        }
      }))
  },
  {
    name: 'command',
    selector: '[data-ui-command]',
    load: () =>
      import('./features/command.js').then(m => ({
        init: scope => {
          m.initCommand(scope)
        }
      }))
  },
  {
    name: 'combobox',
    ...comboboxScope,
    load: () => import('./controllers/combobox.js').then(m => m.runtimeController)
  },
  {
    name: 'select',
    selector: '[data-ui-select]:not([data-ui-owner])',
    load: () => import('./features/select.js').then(m => m.runtimeController)
  },
  {
    name: 'resizable',
    selector: '[data-ui-resizable]',
    load: () =>
      import('./features/resizable.js').then(m => ({
        init: scope => {
          m.initResizableGroups(scope)
        }
      }))
  },
  {
    name: 'otp',
    selector: '[data-ui-input-otp]',
    load: () =>
      import('./features/otp.js').then(m => ({
        init: scope => {
          m.initInputOtpFields(scope)
        }
      }))
  },
  {
    name: 'voice-recorder',
    selector: '[data-ui-voice-recorder]',
    load: () => import('./controllers/voice-recorder.js').then(m => m.runtimeController)
  },
  {
    name: 'seat-map',
    selector: '[data-ui-seat-map]',
    load: () => import('./controllers/seat-map.js').then(m => m.runtimeController)
  },
  {
    name: 'data-table',
    selector: '[data-ui-datatable]',
    load: () =>
      import('./features/data-table.js').then(m => ({
        init: scope => {
          m.initDataTables(scope)
        }
      }))
  },
  {
    name: 'record-table',
    selector: '[data-ui-record-table]',
    load: () => import('./features/record-table.js').then(m => m.runtimeController)
  },
  {
    name: 'calendar',
    selector: '[data-ui-calendar]',
    load: () =>
      import('./features/calendar.js').then(m => ({
        init: scope => {
          m.initCalendars(scope)
        }
      }))
  },
  {
    name: 'date-picker',
    selector: '[data-ui-date-picker]',
    load: () => import('./features/date-picker.js').then(m => m.runtimeController)
  },
  {
    name: 'amount-field',
    ...amountFieldScope,
    load: () => import('./controllers/amount-field.js').then(m => m.runtimeController)
  },
  {
    name: 'message-scroller',
    selector: '[data-ui-message-scroller]',
    load: () => import('./controllers/message-scroller.js').then(m => m.runtimeController)
  },
  {
    name: 'code',
    selector: '[data-ui-code], [data-ui-code-copy], [data-ui-copy-button]',
    interactionRoot: '[data-ui-code]',
    load: () =>
      import('./features/code.js').then(m => ({
        init: scope => {
          m.initCodeRegions(scope)

          m.initCopyButtons(scope)
        }
      }))
  },
  {
    name: 'scroll-cue',
    ...scrollCueScope,
    load: () => import('./controllers/scroll-cue.js').then(m => m.runtimeController)
  },
  {
    name: 'progress',
    selector: '[data-ui-progress]',
    load: () =>
      import('./controllers/progress.js').then(m => ({
        init: scope => {
          m.initProgress(scope)
        }
      }))
  },
  {
    name: 'carousel',
    selector: '[data-ui-carousel]',
    load: () =>
      import('./features/carousel.js').then(m => ({
        init: scope => {
          m.initCarousel(scope)
        }
      }))
  },
  {
    name: 'schedule',
    selector: '[data-ui-schedule]',
    load: () =>
      import('./features/schedule.js').then(m => ({
        init: scope => {
          m.initSchedules(scope)
        }
      }))
  },
  {
    name: 'kanban',
    selector: '[data-ui-kanban]',
    load: () => import('./features/kanban.js').then(m => m.runtimeController)
  },
  {
    name: 'tree',
    selector: '[role="tree"], [role="treegrid"]',
    load: () =>
      import('./features/tree.js').then(m => ({
        init: scope => {
          m.initTreeCollections(scope)
        }
      }))
  },
  {
    name: 'virtual-list',
    selector: '[data-ui-virtual-list]',
    load: () => import('./features/virtual-list.js').then(m => m.runtimeController)
  },
  {
    name: 'tags',
    selector: '.ui-tag-group, [data-ui-tag-group]',
    load: () =>
      import('./features/tags.js').then(m => ({
        init: scope => {
          m.initTagGroups(scope)
        }
      }))
  },
  {
    name: 'rich-text',
    selector: '[data-ui-rich-text-editor]',
    load: () =>
      import('./features/rich-text.js').then(m => ({
        init: scope => {
          m.initRichTextEditors(scope)
        }
      }))
  },
  {
    name: 'theme-builder',
    selector: '[data-ui-theme-builder]',
    load: () =>
      import('./features/theme-builder.js').then(m => ({
        init: scope => {
          m.initThemeBuilders(scope)
        }
      }))
  },
  {
    name: 'tooltips',
    selector: '.ui-tooltip, [data-ui-tooltip]',
    load: () =>
      import('./features/tooltips.js').then(m => ({
        init: scope => {
          m.initTooltips(scope)
        }
      }))
  },
  {
    name: 'context-menu',
    selector: '[data-ui-context-menu-trigger], [data-ui-context-menu]',
    load: () => import('./features/context-menu.js').then(m => m.runtimeController)
  },
  {
    name: 'date-range',
    selector: '[data-ui-date-range-picker]',
    load: () =>
      import('./features/date-range.js').then(m => ({
        init: scope => {
          m.initDateRangePickers(scope)
        }
      }))
  },
  {
    name: 'glass',
    selector: '[data-ui-glass-track]',
    load: () =>
      import('./features/glass.js').then(m => ({
        init: scope => {
          m.initGlassTracking(scope)
        }
      }))
  },
  {
    name: 'tour',
    selector: '[data-ui-tour]',
    load: () => import('./features/tour.js').then(m => m.runtimeController)
  },
  {
    name: 'rating',
    ...ratingScope,
    load: () =>
      import('./features/rating.js').then(m => ({
        init: scope => {
          m.initRatings(scope)
        }
      }))
  },
  {
    name: 'transfer',
    ...transferScope,
    load: () =>
      import('./features/transfer.js').then(m => ({
        init: scope => {
          m.initTransfers(scope)
        }
      }))
  },
  {
    name: 'mentions',
    selector: '[data-ui-mentions]',
    load: () =>
      import('./features/mentions.js').then(m => ({
        init: scope => {
          m.initMentions(scope)
        }
      }))
  },
  {
    name: 'speed-dial',
    selector: '[data-ui-speed-dial]',
    load: () => import('./features/speed-dial.js').then(m => m.runtimeController)
  },
  {
    name: 'cascader',
    selector: '[data-ui-cascader]',
    load: () =>
      import('./features/cascader.js').then(m => ({
        init: scope => {
          m.initCascaders(scope)
        }
      }))
  },
  {
    name: 'tree-select',
    selector: '[data-ui-tree-select]',
    load: () =>
      import('./features/tree-select.js').then(m => ({
        init: scope => {
          m.initTreeSelects(scope)
        }
      }))
  },
  {
    name: 'media-selection',
    selector: '[data-ui-media-thumbnail]',
    load: () => import('./controllers/media-selection.js').then(m => ({ init: m.initMediaSelectionControllers }))
  },
  {
    name: 'media-viewport',
    selector: '[data-ui-media-viewport]',
    load: () => import('./controllers/media-viewport.js').then(m => ({ init: m.initMediaViewportControllers }))
  },
  {
    name: 'image-comparison',
    selector: '[data-ui-image-comparison]',
    load: () =>
      import('./controllers/image-comparison.js').then(m => ({
        init: scope => {
          m.initImageComparisonControllers(scope)
        }
      }))
  },
  {
    name: 'file-upload',
    selector: '[data-ui-file-upload]',
    load: () =>
      import('./controllers/file-upload.js').then(m => ({
        init: scope => {
          m.initFileUploadControllers(scope)
        }
      }))
  },
  {
    name: 'world-map',
    selector: '[data-ui-world-map]',
    load: () =>
      import('./controllers/world-map.js').then(m => ({
        init: scope => {
          m.initWorldMapControllers(scope)
        }
      }))
  },
  {
    name: 'liquid-button',
    selector: 'button[data-ui-liquid-button]',
    load: () => import('./controllers/liquid-button.js').then(m => m.runtimeController)
  },
  {
    name: 'tab-indicator',
    selector: '[data-ui-tab-indicator]',
    load: () =>
      import('./controllers/tab-indicator.js').then(m => ({
        init: scope => {
          m.initTabIndicatorControllers(scope)
        }
      }))
  },
  {
    name: 'thread',
    selector: '[data-ui-thread]',
    load: () => import('./controllers/thread.js').then(m => m.runtimeController)
  },
  {
    name: 'motion-groups',
    selector: '[data-ui-chart-motion], [data-ui-motion-group]',
    load: () =>
      import('./controllers/motion-groups.js').then(m => ({
        init: scope => {
          m.initMotionGroupControllers(scope)
        }
      }))
  },
  {
    name: 'spotlight',
    selector: '[data-ui-visual-effect="spotlight"]',
    load: () =>
      import('./controllers/spotlight.js').then(m => ({
        init: scope => {
          m.initSpotlightControllers(scope)
        }
      }))
  },
  {
    name: 'ai-surfaces',
    selector:
      '[data-ui-prompt-composer], [data-ui-approval-card], [data-ui-reasoning], [data-ui-message-actions], [data-ui-prompt-suggestions]',
    load: () =>
      import('./controllers/ai-surfaces.js').then(m => ({
        init: scope => {
          m.initAiSurfaceControllers(scope)
        }
      }))
  },
  {
    name: 'charts',
    selector: '[data-ui-chart-interactive]',
    load: () =>
      import('./controllers/charts.js').then(m => ({
        init: scope => {
          m.initChartControllers(scope)
        }
      }))
  },
  {
    name: 'dots',
    selector: '[data-ui-dots]',
    load: () => import('./controllers/dots.js').then(m => m.runtimeController)
  },
  {
    name: 'dot-veil',
    selector: '[data-ui-dot-veil]',
    load: () => import('./controllers/dot-veil.js').then(m => m.runtimeController)
  },
  {
    name: 'motion-toggle',
    selector: '[data-ui-motion-toggle]',
    load: () => import('./controllers/motion-toggle.js').then(m => m.runtimeController)
  },
  {
    name: 'marquee-velocity',
    selector: '[data-ui-marquee-velocity]',
    load: () => import('./controllers/marquee.js').then(m => m.runtimeController)
  },
  {
    name: 'back-to-top',
    selector: '[data-ui-back-to-top]',
    load: () => import('./controllers/back-to-top.js').then(m => m.runtimeController)
  },
  {
    name: 'motion',
    selector:
      '[data-ui-scroll-reveal], [data-ui-reveal-group], [data-ui-split-text][data-trigger="visible"], [data-ui-split-text][data-by="line"], [data-ui-animated-number]',
    load: () => import('./controllers/motion.js').then(m => m.runtimeController)
  },
  {
    name: 'share-links',
    ...shareButtonScope,
    load: () => import('./controllers/share-links.js').then(m => m.runtimeController)
  },
  {
    name: 'attachments',
    selector: '[data-ui-attachment-preview]',
    load: () => import('./controllers/attachments.js').then(m => m.runtimeController)
  },
  {
    name: 'chart-activation',
    selector: '[data-ui-chart-activation]:not([data-ui-chart-adapter="react"]):not([data-ui-chart-adapter="elements"])',
    load: () =>
      import('./controllers/chart-activation.js').then(m => ({
        init: scope => {
          m.initChartActivationControllers(scope)
        }
      }))
  },
  {
    name: 'phone-input',
    selector: '[data-ui-phone-input]',
    load: () =>
      import('./controllers/phone-input.js').then(m => ({
        init: scope => {
          m.initPhoneInputControllers(scope)
        }
      }))
  },
  {
    name: 'dialogs',
    selector:
      '[data-ui-dialog], [data-ui-alert-dialog], [data-ui-drawer], [data-ui-sheet], [data-ui-dialog-trigger], [data-ui-alert-dialog-trigger], [data-ui-drawer-trigger], [data-ui-sheet-trigger], [data-ui-dialog-close], [data-ui-alert-dialog-close], [data-ui-drawer-close], [data-ui-sheet-close]',
    load: () =>
      import('./controllers/dialogs.js').then(m => ({
        init: scope => {
          m.initDialogControllers(scope)
        }
      }))
  },
  {
    name: 'dialog-form',
    selector: 'form[data-ui-dialog-form]',
    load: () => import('./features/dialog-form.js').then(m => m.runtimeController)
  },
  {
    name: 'document-navigation',
    selector: '[data-ui-anchor], [data-ui-scroll-progress]',
    load: () => import('./controllers/document-navigation.js').then(m => m.runtimeController)
  },
  {
    name: 'toast',
    selector: '[data-ui-toast-viewport], [data-ui-toast], .ui-toast',
    load: async () => {
      const toast = await import('./features/toast.js')

      await toast.loadToastStyles()

      return { init: toast.initToasts }
    }
  }
]
