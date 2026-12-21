import { amountFieldScope, comboboxScope, scrollCueScope, shareButtonScope } from './scope.js'
import type { LumenRuntimeFeature } from './types.js'

export const runtimeFeatures: readonly LumenRuntimeFeature[] = [
  {
    name: 'forms',
    selector: '.ui-field, [data-ui-field], form[data-ui-form]',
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
    load: () =>
      import('./features/character-count.js').then(m => ({
        init: scope => {
          m.initCharacterCounts(scope)
        },
        cleanup: m.cleanupCharacterCounts
      }))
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
    name: 'secret-value',
    selector: '[data-ui-secret-value]',
    load: () =>
      import('./features/secret-value.js').then(m => ({
        init: scope => {
          m.initSecretValues(scope)
        },
        cleanup: m.cleanupSecretValues
      }))
  },
  {
    name: 'inline-edit',
    selector: '[data-ui-inline-edit]',
    load: () =>
      import('./features/inline-edit.js').then(m => ({
        init: scope => {
          m.initInlineEdits(scope)
        },
        cleanup: m.cleanupInlineEdits
      }))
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
    load: () =>
      import('./features/disclosures.js').then(m => ({
        init: scope => {
          m.initDisclosures(scope)
        },
        cleanup: m.cleanupHoverCardTimers,
        outside: {
          selector: '[data-ui-popover], [data-ui-dropdown-menu], [data-ui-hover-card]',
          isOpen: m.isBoundDisclosure,
          close: m.closeDisclosure
        },
        escape: {
          selector: '[data-ui-popover], [data-ui-dropdown-menu], [data-ui-hover-card]',
          isOpen: m.isOpenDisclosure,
          close: root => {
            m.closeDisclosure(root)

            m.focusDisclosureTrigger(root)
          }
        }
      }))
  },
  {
    name: 'tabs',
    selector: '[data-ui-tabs]',
    load: () =>
      import('./features/tabs.js').then(m => ({
        init: scope => {
          m.initTabs(scope)
        },
        cleanup: m.clearTabLayout
      }))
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
    load: () =>
      import('./features/heading-anchor.js').then(m => ({
        init: scope => {
          m.initHeadingAnchors(scope)
        },
        cleanup: m.cleanupHeadingAnchors
      }))
  },
  {
    name: 'load-more',
    selector: '[data-ui-load-more]',
    load: () =>
      import('./features/load-more.js').then(m => ({
        init: scope => {
          m.initLoadMore(scope)
        },
        cleanup: m.cleanupLoadMore
      }))
  },
  {
    name: 'route-progress',
    selector: '[data-ui-route-progress]',
    load: () =>
      import('./features/route-progress.js').then(m => ({
        init: scope => {
          m.initRouteProgress(scope)
        },
        cleanup: m.cleanupRouteProgress
      }))
  },
  {
    name: 'reorderable-list',
    selector: '[data-ui-reorderable-list]',
    load: () =>
      import('./features/reorderable-list.js').then(m => ({
        init: scope => {
          m.initReorderableLists(scope)
        },
        cleanup: m.cleanupReorderableLists
      }))
  },
  {
    name: 'search-dialog',
    selector: '[data-ui-search-dialog], [data-ui-search-dialog-trigger]',
    load: () =>
      import('./features/search-dialog.js').then(m => ({
        init: scope => {
          m.initSearchDialogs(scope)
        },
        cleanup: m.cleanupSearchDialogs
      }))
  },
  {
    name: 'selection-bar',
    selector: '[data-ui-selection-bar]',
    load: () =>
      import('./features/selection-bar.js').then(m => ({
        init: scope => {
          m.initSelectionBars(scope)
        },
        cleanup: m.cleanupSelectionBars
      }))
  },
  {
    name: 'sidebar',
    selector: '[data-ui-sidebar]',
    load: () =>
      import('./features/sidebar.js').then(m => ({
        init: scope => {
          m.initSidebars(scope)
        },
        cleanup: m.cleanupSidebars
      }))
  },
  {
    name: 'banner',
    selector: '[data-ui-banner]',
    load: () => import('./features/banner.js').then(m => ({ init: m.initBanners, cleanup: m.cleanupBanners }))
  },
  {
    name: 'site-header',
    selector: '[data-ui-site-header]',
    load: () =>
      import('./features/site-header.js').then(m => ({
        init: scope => {
          m.initSiteHeaders(scope)
        },
        cleanup: m.cleanupSiteHeaders
      }))
  },
  {
    name: 'timer',
    selector: '[data-ui-timer]',
    load: () =>
      import('./features/timer.js').then(m => ({
        init: scope => {
          m.initTimers(scope)
        },
        cleanup: m.cleanupTimers
      }))
  },
  {
    name: 'swipe-card',
    selector: '[data-ui-swipe-card]',
    load: () =>
      import('./features/swipe-card.js').then(m => ({
        init: scope => {
          m.initSwipeCards(scope)
        },
        cleanup: m.cleanupSwipeCards
      }))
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
    load: () =>
      import('./controllers/combobox.js').then(m => ({
        init: scope => {
          m.initComboboxes(scope)
        },
        cleanup: m.clearComboboxes,
        outside: { selector: comboboxScope.selector, close: m.closeCombobox }
      }))
  },
  {
    name: 'select',
    selector: '[data-ui-select]:not([data-ui-owner])',
    load: () =>
      import('./features/select.js').then(m => ({
        init: scope => {
          m.initSelects(scope)
        },
        outside: { selector: '[data-ui-select][data-ui-bound="true"]', close: m.closeSelect }
      }))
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
    load: () =>
      import('./features/record-table.js').then(m => ({
        init: scope => {
          m.initRecordTables(scope)
        },
        cleanup: m.cleanupRecordTables
      }))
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
    load: () =>
      import('./features/date-picker.js').then(m => ({
        init: scope => {
          m.initDatePickers(scope)
        },
        outside: { selector: '[data-ui-date-picker][data-ui-date-picker-bound="true"]', close: m.closeDatePicker },
        escape: {
          selector: '[data-ui-date-picker][data-ui-date-picker-bound="true"]',
          isOpen: root => root.querySelector('[aria-expanded="true"]') !== null,
          close: m.closeDatePicker
        }
      }))
  },
  {
    name: 'amount-field',
    ...amountFieldScope,
    load: () =>
      import('./controllers/amount-field.js').then(m => ({
        init: scope => {
          m.initAmountFields(scope)
        },
        cleanup: m.cleanupAmountFields
      }))
  },
  {
    name: 'message-scroller',
    selector: '[data-ui-message-scroller]',
    load: () =>
      import('./controllers/message-scroller.js').then(m => ({
        init: scope => {
          m.initMessageFeeds(scope)
        },
        cleanup: m.cleanupMessageFeeds
      }))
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
    load: () =>
      import('./controllers/scroll-cue.js').then(m => ({
        init: scope => {
          m.initScrollCues(scope)
        },
        cleanup: m.clearScrollCues
      }))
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
    load: () =>
      import('./features/kanban.js').then(m => ({
        init: scope => {
          m.initKanbanBoards(scope)
        },
        cleanup: m.cleanupKanbanBoards
      }))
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
    load: () =>
      import('./features/virtual-list.js').then(m => ({
        init: scope => {
          m.initVirtualLists(scope)
        },
        cleanup: m.clearVirtualLists
      }))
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
    load: () =>
      import('./features/context-menu.js').then(m => ({
        init: scope => {
          m.initContextMenus(scope)
        },
        outside: {
          selector: '[data-ui-context-menu][data-ui-context-menu-bound][data-state="open"]',
          close: m.closeContextMenu
        },
        escape: {
          selector: '[data-ui-context-menu][data-ui-context-menu-bound][data-state="open"]',
          close: m.closeContextMenu
        }
      }))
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
    load: () =>
      import('./features/tour.js').then(m => ({
        init: scope => {
          m.initTours(scope)
        },
        cleanup: m.cleanupTours
      }))
  },
  {
    name: 'transfer',
    selector: '[data-ui-transfer]',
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
    load: () =>
      import('./features/speed-dial.js').then(m => ({
        init: scope => {
          m.initSpeedDials(scope)
        },
        outside: { selector: '[data-ui-speed-dial][data-ui-bound="true"][data-state="open"]', close: m.closeSpeedDial },
        escape: { selector: '[data-ui-speed-dial][data-ui-bound="true"][data-state="open"]', close: m.closeSpeedDial }
      }))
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
    name: 'media',
    selector: '[data-ui-media-thumbnail], [data-ui-media-viewport]',
    load: () =>
      import('./controllers/media-workspace.js').then(m => ({
        init: scope => {
          m.initMediaWorkspaceControllers(scope)
        }
      }))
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
    name: 'marquee-velocity',
    selector: '[data-ui-marquee-velocity]',
    load: () =>
      import('./controllers/marquee.js').then(m => ({
        init: scope => {
          m.initMarqueeVelocity(scope)
        },
        cleanup: m.cleanupMarqueeVelocity
      }))
  },
  {
    name: 'back-to-top',
    selector: '[data-ui-back-to-top]',
    load: () =>
      import('./controllers/back-to-top.js').then(m => ({
        init: scope => {
          m.initBackToTopButtons(scope)
        },
        cleanup: m.cleanupBackToTopButtons
      }))
  },
  {
    name: 'motion',
    selector:
      '[data-ui-scroll-reveal], [data-ui-reveal-group], [data-ui-split-text][data-trigger="visible"], [data-ui-split-text][data-by="line"], [data-ui-animated-number]',
    load: () =>
      import('./controllers/motion.js').then(m => ({
        init: scope => {
          m.initMotionControllers(scope)
        },
        cleanup: m.cleanupMotionControllers
      }))
  },
  {
    name: 'share-links',
    ...shareButtonScope,
    load: () =>
      import('./controllers/share-links.js').then(m => ({
        init: scope => {
          m.initShareLinks(scope)
        },
        cleanup: m.cleanupShareLinks
      }))
  },
  {
    name: 'attachments',
    selector: '[data-ui-attachment-preview]',
    load: () =>
      import('./controllers/attachments.js').then(m => ({
        init: scope => {
          m.initAttachmentPreviewControllers(scope)
        },
        cleanup: m.cleanupAttachmentPreviewControllers
      }))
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
    load: () =>
      import('./features/dialog-form.js').then(m => ({
        init: scope => {
          m.initDialogForms(scope)
        },
        cleanup: m.cleanupDialogForms
      }))
  },
  {
    name: 'document-navigation',
    selector: '[data-ui-anchor], [data-ui-scroll-progress]',
    load: () =>
      import('./controllers/document-navigation.js').then(m => ({
        init: scope => {
          m.initDocumentNavigationControllers(scope)
        },
        cleanup: m.cleanupDocumentNavigationControllers
      }))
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
