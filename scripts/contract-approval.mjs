// Shared approval-record validation for the major-release contracts (Lumen 4 and later).
const currentDate = new Date().toISOString().slice(0, 10)
const isNonEmptyString = value => typeof value === 'string' && value.trim().length > 0

const validateStringArray = (value, label) => (
  Array.isArray(value) && value.length > 0 && value.every(isNonEmptyString)
    ? []
    : [`${label} must be a non-empty string array.`]
)

const isCalendarDate = value => {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(value ?? '')) return false

  const date = new Date(`${value}T00:00:00.000Z`)

  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
}

const parseEvidenceUrl = (evidence, label, failures) => {
  let url

  try {
    url = new URL(evidence)
  } catch {
    failures.push(`${label} must be a valid HTTPS URL: ${evidence}`)

    return undefined
  }

  if (url.protocol !== 'https:') failures.push(`${label} must use HTTPS: ${evidence}`)

  if (url.username || url.password) failures.push(`${label} must not embed credentials: ${evidence}`)

  if (url.search) failures.push(`${label} must not use a query string: ${evidence}`)

  if (url.hash) failures.push(`${label} must not use a fragment: ${evidence}`)

  return url
}

const isLumenRepositoryUrl = url => (
  url.hostname.toLowerCase() === 'github.com'
  && url.pathname.toLowerCase().startsWith('/santi020k/lumen/')
)

const isExactRevisionUrl = (url, revision) => (
  isLumenRepositoryUrl(url)
  && /\/(?:blob|commit|commits)\/([\da-f]{40})(?:\/|$)/u.exec(url.pathname)?.[1] === revision
)

const isDecisionRecordUrl = url => (
  isLumenRepositoryUrl(url)
  && /\/(?:actions\/runs|discussions|issues|pull)\/[\w-]+(?:\/|$)/u.test(url.pathname)
)

const validateApprovalEvidence = (evidence, revision) => {
  const failures = [...validateStringArray(evidence, 'approval.evidence')]

  if (!Array.isArray(evidence)) return failures

  if (evidence.length < 2) {
    failures.push('approval.evidence must include exact revision and decision records.')
  }

  const urls = evidence
    .map((entry, index) => parseEvidenceUrl(entry, `approval.evidence[${index}]`, failures))
    .filter(Boolean)

  if (urls.some(url => !isExactRevisionUrl(url, revision) && !isDecisionRecordUrl(url))) {
    failures.push('approval.evidence must use immutable Lumen revision or permanent decision URLs.')
  }

  if (!urls.some(url => isExactRevisionUrl(url, revision))) {
    failures.push('approval.evidence must include the exact reviewed revision.')
  }

  if (!urls.some(isDecisionRecordUrl)) {
    failures.push('approval.evidence must include a permanent decision record.')
  }

  return failures
}

const validateApprovalFields = approval => {
  const failures = []
  const record = approval && typeof approval === 'object' ? approval : {}

  for (const field of ['approver', 'date', 'decision', 'reviewedRevision']) {
    if (!isNonEmptyString(record[field])) failures.push(`approval.${field} must be a non-empty string.`)
  }

  if (!isCalendarDate(record.date)) {
    failures.push('approval.date must be a valid YYYY-MM-DD calendar date.')
  } else if (record.date > currentDate) {
    failures.push('approval.date must not be in the future.')
  }

  if (!/^[\da-f]{40}$/u.test(record.reviewedRevision ?? '')) {
    failures.push('approval.reviewedRevision must be a full lowercase Git revision.')
  }

  failures.push(...validateApprovalEvidence(record.evidence, record.reviewedRevision))

  return failures
}

export const validateContractApproval = contract => {
  if (contract.status === 'approved') return validateApprovalFields(contract.approval)

  return contract.approval === undefined ? [] : ['Draft contract must not contain an approval record.']
}
