import type { ComponentType } from 'react'
import { template as externalMessageTemplate } from './external-message'
import { template as appMessageTemplate } from './app-message'
import { template as invoiceTemplate } from './invoice'
import { template as eventReminderTemplate } from './event-reminder'
import { template as secureNoticeTemplate } from './secure-notice'
import { template as contactTemplate } from './contact'
import { template as storageWarningTemplate } from './storage-warning'
import { template as trialReminderTemplate } from './trial-reminder'
import { template as scheduledHoldTemplate } from './scheduled-hold'
import { template as canaryReminderTemplate } from './canary-reminder'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/**
 * Template registry — maps template names to their React Email components.
 * Import and register new templates here after creating them in this directory.
 *
 * Example:
 *   import { template as welcomeTemplate } from './welcome'
 *   // then add to TEMPLATES: 'welcome': welcomeTemplate
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'external-message': externalMessageTemplate,
  'app-message': appMessageTemplate,
  invoice: invoiceTemplate,
  'event-reminder': eventReminderTemplate,
  'secure-notice': secureNoticeTemplate,
  contact: contactTemplate,
  'storage-warning': storageWarningTemplate,
  'trial-reminder': trialReminderTemplate,
  'scheduled-hold': scheduledHoldTemplate,
  'canary-reminder': canaryReminderTemplate,
}
