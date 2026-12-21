'use client'

import { type FormEvent } from 'react'
import Link from 'next/link'
import { Mail, Phone, User, AlertCircle } from 'lucide-react'
import { CloudflareTurnstile } from '@/components/forms/turnstile'
import { Button } from '@/components/ui/button'
import { BRAND } from '@/lib/constants'
import { buildDefaultSubscribeFormConfig } from 'subscribe-form-config'
import {
  isSubscribeFieldRequired,
  isSubscribeFieldVisible,
  subscribeFieldText,
  type SubscribeFormConfig,
} from 'subscribe-form-config/client'
import { cn } from '@/lib/utils'

export interface SubscribeFormState {
  firstName: string
  setFirstName: (v: string) => void
  lastName: string
  setLastName: (v: string) => void
  email: string
  setEmail: (v: string) => void
  phone: string
  setPhone: (v: string) => void
  cbEmail: boolean
  setCbEmail: (fn: (v: boolean) => boolean) => void
  cbSms: boolean
  setCbSms: (fn: (v: boolean) => boolean) => void
  cbMarketing: boolean
  setCbMarketing: (fn: (v: boolean) => boolean) => void
  cbTerms: boolean
  setCbTerms: (fn: (v: boolean) => boolean) => void
  captchaToken: string | null
  setCaptchaToken: (t: string | null) => void
  errors: Record<string, string>
  clearError: (key: string) => void
  formState: 'idle' | 'submitting' | 'success' | 'error'
  submitLabel?: string
  onSubmit: (e: FormEvent) => void
  /** Remote / Notion-driven visibility + copy. Defaults used when omitted. */
  formConfig?: SubscribeFormConfig
}

function TermsLink() {
  return (
    <Link
      href="/terms"
      target="_blank"
      className="text-primary underline-offset-2 hover:underline"
      onClick={(e) => e.stopPropagation()}
    >
      Terms & Conditions
    </Link>
  )
}

function PrivacyLink() {
  return (
    <Link
      href="/privacy"
      target="_blank"
      className="text-primary underline-offset-2 hover:underline"
      onClick={(e) => e.stopPropagation()}
    >
      Privacy Policy
    </Link>
  )
}

function TermsPrivacyLinks() {
  return (
    <>
      <Link
        href="/terms"
        target="_blank"
        className="text-primary underline-offset-2 hover:underline"
        onClick={(e) => e.stopPropagation()}
      >
        Terms
      </Link>
      {' & '}
      <Link
        href="/privacy"
        target="_blank"
        className="text-primary underline-offset-2 hover:underline"
        onClick={(e) => e.stopPropagation()}
      >
        Privacy
      </Link>
    </>
  )
}

/**
 * A native checkbox drawn in the brand style: a real input, so keyboards, screen readers and opt-in reviewers see it.
 * Toggle only in its onChange: an onClick on the label would fire twice.
 */
function ConsentBox({
  checked,
  onToggle,
  invalid,
  className,
}: {
  checked: boolean
  onToggle: () => void
  invalid?: boolean
  className: string
}) {
  return (
    <span className="relative mt-0.5 flex size-4 shrink-0">
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        aria-invalid={invalid || undefined}
        className={className}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 flex items-center justify-center text-[10px] font-bold leading-none text-primary-foreground opacity-0 peer-checked:opacity-100"
      >
        ✓
      </span>
    </span>
  )
}

export function SubscribeFormBody({
  firstName,
  setFirstName,
  lastName,
  setLastName,
  email,
  setEmail,
  phone,
  setPhone,
  cbEmail,
  setCbEmail,
  cbSms,
  setCbSms,
  cbMarketing,
  setCbMarketing,
  cbTerms,
  setCbTerms,
  setCaptchaToken,
  errors,
  clearError,
  formState,
  submitLabel = `Subscribe to ${BRAND.name}`,
  onSubmit,
  formConfig,
}: SubscribeFormState) {
  const config =
    formConfig ??
    buildDefaultSubscribeFormConfig({
      name: BRAND.name,
      domain: BRAND.domain,
      legalEntity: BRAND.legalEntity,
    })
  const show = (key: Parameters<typeof isSubscribeFieldVisible>[1]) =>
    isSubscribeFieldVisible(config, key)
  const need = (key: Parameters<typeof isSubscribeFieldRequired>[1]) =>
    isSubscribeFieldRequired(config, key)
  const label = (key: Parameters<typeof subscribeFieldText>[1], fallback: string) =>
    subscribeFieldText(config, key, fallback)

  const emailRequired = need('email') || (show('cbEmail') && cbEmail)
  const phoneRequired =
    need('phone') || (show('cbSms') && cbSms) || (show('cbMarketing') && cbMarketing)

  const showNameRow = show('firstName') || show('lastName')
  const showContactRow = show('email') || show('phone')
  const showPrefs =
    show('cbEmail') || show('cbSms') || show('cbMarketing') || show('cbTerms')

  const inputClass = (field: string) =>
    cn(
      'w-full rounded-md border bg-background px-4 py-3 text-sm outline-none transition-colors focus:ring-2 focus:ring-ring/30',
      errors[field] ? 'border-destructive text-destructive' : 'border-border',
    )

  const checkboxClass = (checked: boolean, hasError?: boolean) =>
    cn(
      'peer m-0 size-4 cursor-pointer appearance-none rounded border transition-colors',
      checked
        ? 'border-primary bg-primary text-primary-foreground'
        : hasError
          ? 'border-destructive bg-destructive/10'
          : 'border-border group-hover:border-foreground/30',
    )

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      {showNameRow && (
        <div className="grid gap-4 sm:grid-cols-2">
          {show('firstName') && (
            <div>
              <label className="mb-2 block text-sm font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <User className="size-3.5" /> {label('firstName', 'First name')}
                  {need('firstName') ? (
                    <span className="text-primary">*</span>
                  ) : (
                    <span className="text-xs text-muted-foreground">(optional)</span>
                  )}
                </span>
              </label>
              <input
                type="text"
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value)
                  clearError('firstName')
                }}
                placeholder="First name"
                className={inputClass('firstName')}
                autoComplete="given-name"
              />
              {errors.firstName && (
                <p className="mt-1 text-xs text-destructive">{errors.firstName}</p>
              )}
            </div>
          )}
          {show('lastName') && (
            <div>
              <label className="mb-2 block text-sm font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <User className="size-3.5" /> {label('lastName', 'Last name')}
                  {need('lastName') ? (
                    <span className="text-primary">*</span>
                  ) : (
                    <span className="text-xs text-muted-foreground">(optional)</span>
                  )}
                </span>
              </label>
              <input
                type="text"
                value={lastName}
                onChange={(e) => {
                  setLastName(e.target.value)
                  clearError('lastName')
                }}
                placeholder="Last name"
                className={inputClass('lastName')}
                autoComplete="family-name"
              />
              {errors.lastName && (
                <p className="mt-1 text-xs text-destructive">{errors.lastName}</p>
              )}
            </div>
          )}
        </div>
      )}

      {showContactRow && (
        <div className="grid gap-4 sm:grid-cols-2">
          {show('email') && (
            <div>
              <label className="mb-2 block text-sm font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <Mail className="size-3.5" /> {label('email', 'Email')}
                  {emailRequired ? (
                    <span className="text-primary">*</span>
                  ) : (
                    <span className="text-xs text-muted-foreground">(optional)</span>
                  )}
                </span>
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  clearError('email')
                  clearError('cbEmail')
                }}
                placeholder={`you@${BRAND.domain}`}
                className={inputClass('email')}
                autoComplete="email"
              />
              {errors.email && <p className="mt-1 text-xs text-destructive">{errors.email}</p>}
            </div>
          )}
          {show('phone') && (
            <div>
              <label className="mb-2 block text-sm font-medium">
                <span className="inline-flex items-center gap-1.5">
                  <Phone className="size-3.5" /> {label('phone', 'Phone')}
                  {phoneRequired ? (
                    <span className="text-primary">*</span>
                  ) : (
                    <span className="text-xs text-muted-foreground">(optional)</span>
                  )}
                </span>
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value)
                  clearError('phone')
                  clearError('cbSms')
                  clearError('cbMarketing')
                }}
                placeholder="+1 (555) 000-0000"
                className={inputClass('phone')}
                autoComplete="tel"
              />
              {errors.phone && <p className="mt-1 text-xs text-destructive">{errors.phone}</p>}
            </div>
          )}
        </div>
      )}

      {showPrefs && (
        <div className="space-y-3 border-t border-border pt-5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
            Communication preferences
          </p>

          {show('cbEmail') && (
            <>
              <label className="group flex cursor-pointer items-start gap-3">
                <ConsentBox
                  checked={cbEmail}
                  invalid={!!errors.cbEmail}
                  className={checkboxClass(cbEmail, !!errors.cbEmail)}
                  onToggle={() => {
                    setCbEmail((v) => !v)
                    clearError('cbEmail')
                  }}
                />
                <span
                  className={cn(
                    'text-sm leading-snug',
                    errors.cbEmail && !cbEmail && 'text-destructive',
                  )}
                >
                  {label('cbEmail', 'I consent to receive emails.')} <TermsPrivacyLinks />
                  {need('cbEmail') && <span className="text-destructive"> *</span>}
                </span>
              </label>
              {errors.cbEmail && !cbEmail && (
                <p className="pl-7 text-xs text-destructive">{errors.cbEmail}</p>
              )}
            </>
          )}

          {show('cbSms') && (
            <>
              <label className="group flex cursor-pointer items-start gap-3">
                <ConsentBox
                  checked={cbSms}
                  invalid={!!errors.cbSms}
                  className={checkboxClass(cbSms, !!errors.cbSms)}
                  onToggle={() => {
                    setCbSms((v) => !v)
                    clearError('cbSms')
                  }}
                />
                <span
                  className={cn(
                    'text-sm leading-snug text-muted-foreground',
                    errors.cbSms && !cbSms && 'text-destructive',
                  )}
                >
                  {label('cbSms', 'I consent to receive SMS.')} See details: <TermsPrivacyLinks />
                  {need('cbSms') && <span className="text-destructive"> *</span>}
                </span>
              </label>
              {errors.cbSms && !cbSms && (
                <p className="pl-7 text-xs text-destructive">{errors.cbSms}</p>
              )}
            </>
          )}

          {show('cbMarketing') && (
            <>
              <label className="group flex cursor-pointer items-start gap-3">
                <ConsentBox
                  checked={cbMarketing}
                  invalid={!!errors.cbMarketing}
                  className={checkboxClass(cbMarketing, !!errors.cbMarketing)}
                  onToggle={() => {
                    setCbMarketing((v) => !v)
                    clearError('cbMarketing')
                  }}
                />
                <span
                  className={cn(
                    'text-sm leading-snug text-muted-foreground',
                    errors.cbMarketing && !cbMarketing && 'text-destructive',
                  )}
                >
                  {label(
                    'cbMarketing',
                    'I consent to receive marketing communications and promotions to the phone number provided.',
                  )}{' '}
                  See details: <TermsPrivacyLinks />
                  {need('cbMarketing') && <span className="text-destructive"> *</span>}
                </span>
              </label>
              {errors.cbMarketing && !cbMarketing && (
                <p className="pl-7 text-xs text-destructive">{errors.cbMarketing}</p>
              )}
            </>
          )}

          {show('cbTerms') && (
            <>
              <label className="group flex cursor-pointer items-start gap-3">
                <ConsentBox
                  checked={cbTerms}
                  invalid={!!errors.cbTerms}
                  className={checkboxClass(cbTerms, !!errors.cbTerms)}
                  onToggle={() => {
                    setCbTerms((v) => !v)
                    clearError('cbTerms')
                  }}
                />
                <span
                  className={cn(
                    'text-sm leading-snug',
                    errors.cbTerms && !cbTerms && 'text-destructive',
                  )}
                >
                  {label('cbTerms', 'I accept the Terms & Conditions and Privacy Policy.')}{' '}
                  <TermsLink /> / <PrivacyLink />
                  {need('cbTerms') && <span className="text-destructive"> *</span>}
                </span>
              </label>
              {errors.cbTerms && !cbTerms && (
                <p className="pl-7 text-xs text-destructive">{errors.cbTerms}</p>
              )}
            </>
          )}
        </div>
      )}

      <div>
        <CloudflareTurnstile
          onVerify={(t) => {
            setCaptchaToken(t)
            clearError('captcha')
          }}
          onExpire={() => setCaptchaToken(null)}
          theme="auto"
        />
        {errors.captcha && <p className="mt-1 text-xs text-destructive">{errors.captcha}</p>}
      </div>

      <Button type="submit" disabled={formState === 'submitting'} className="w-full" size="lg">
        {formState === 'submitting' ? 'Subscribing...' : submitLabel}
      </Button>

      {formState === 'error' && (
        <div className="flex items-center gap-2 rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3">
          <AlertCircle className="size-4 shrink-0 text-destructive" />
          <span className="text-sm text-destructive">Something went wrong. Please try again.</span>
        </div>
      )}

      <p className="text-center text-xs text-muted-foreground">
        {BRAND.name} / {BRAND.legalEntity}
      </p>
    </form>
  )
}

export function validateSubscribeForm({
  firstName,
  lastName,
  email,
  phone,
  cbEmail,
  cbSms,
  cbMarketing,
  cbTerms,
  captchaToken,
  formConfig,
}: {
  firstName: string
  lastName: string
  email: string
  phone: string
  cbEmail: boolean
  cbSms: boolean
  cbMarketing: boolean
  cbTerms: boolean
  captchaToken: string | null
  formConfig?: SubscribeFormConfig
}): Record<string, string> {
  const config =
    formConfig ??
    buildDefaultSubscribeFormConfig({
      name: BRAND.name,
      domain: BRAND.domain,
      legalEntity: BRAND.legalEntity,
    })
  const show = (key: Parameters<typeof isSubscribeFieldVisible>[1]) =>
    isSubscribeFieldVisible(config, key)
  const need = (key: Parameters<typeof isSubscribeFieldRequired>[1]) =>
    isSubscribeFieldRequired(config, key)

  const e: Record<string, string> = {}

  if (need('firstName') && !firstName.trim()) e.firstName = 'First name is required'
  if (need('lastName') && !lastName.trim()) e.lastName = 'Last name is required'

  if (show('email') || show('cbEmail')) {
    if (need('email') && !email.trim()) e.email = 'Email is required'
    if (email.trim() && show('cbEmail') && !cbEmail) {
      e.cbEmail = 'You entered an email — please select email consent above'
    }
    if (show('cbEmail') && cbEmail && !email.trim()) {
      e.email = 'Email is required when email consent is selected'
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      e.email = 'Enter a valid email address'
    }
  }

  if (show('phone') || show('cbSms') || show('cbMarketing')) {
    if (need('phone') && !phone.trim()) e.phone = 'Phone number is required'
    const smsConsentOk =
      (show('cbSms') && cbSms) || (show('cbMarketing') && cbMarketing)
    if (phone.trim() && (show('cbSms') || show('cbMarketing')) && !smsConsentOk) {
      if (show('cbSms') && !show('cbMarketing')) {
        e.cbSms = 'Required when a phone number is provided'
      } else if (show('cbMarketing') && !show('cbSms')) {
        e.cbMarketing = 'Required when a phone number is provided'
      } else {
        e.cbSms = 'Select at least one SMS consent when a phone number is provided'
      }
    }
    if (smsConsentOk && !phone.trim()) {
      e.phone = 'Phone number is required when SMS consent is selected'
    }
  }

  if (need('cbEmail') && !cbEmail) e.cbEmail = 'Email consent is required'
  if (need('cbSms') && !cbSms) e.cbSms = 'SMS consent is required'
  if (need('cbMarketing') && !cbMarketing) e.cbMarketing = 'Marketing consent is required'
  if (need('cbTerms') && !cbTerms) {
    e.cbTerms = 'You must accept the Terms & Conditions and Privacy Policy'
  }
  if (!captchaToken) e.captcha = 'Please complete the security check'
  return e
}
